/* ============================================================
   renderer.js: canvas, character grid, 3D projection, and stars
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, clamp, mulberry32 } = Bq.u;
  const { LV, PAL, CH, FLICKER } = Bq.pal;
  const { SKY0, SKY_DUR } = Bq.TL;

  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });

  let W = 0, H = 0, cw = 6, chh = 11, cols = 0, rows = 0, S = 300, fs = 10;
  let depthBuffer, colorBuffer, characterBuffer; // depth, color, and character per cell
  let stars = [];
  let currentCloud = { n: 0 }; // point cloud for the current bouquet
  let glow = [28, 34, 88]; // halo color selected by the bouquet recipe

  const bucketCount = PAL.length * LV;
  const buckets = Array.from({ length: bucketCount }, () => []); // cells grouped by color

  const cameraDistance = 4.5;
  const pitchAngle = 0.3;
  const pitchCosine = Math.cos(pitchAngle), pitchSine = Math.sin(pitchAngle);

  /* Recalculate the grid and rebuild the bouquet and stars after startup or resize */
  function layout() {
    W = canvas.width = Math.max(2, window.innerWidth);
    H = canvas.height = Math.max(2, window.innerHeight);
    fs = Math.max(6, Math.round((H / 108) * Bq.cfg.charScale));
    ctx.font = `${fs}px "Cascadia Mono","Consolas","DejaVu Sans Mono","Courier New",monospace`;
    ctx.textBaseline = 'top';
    cw = ctx.measureText('M').width || fs * 0.6;
    chh = Math.round(fs * 1.15);
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / chh);
    S = Math.min((H * 0.74) / 2.1, (W * 0.86) / 1.9);

    depthBuffer = new Float32Array(cols * rows);
    colorBuffer = new Int16Array(cols * rows).fill(-1);
    characterBuffer = new Uint8Array(cols * rows);

    const recipe = Bq.recipes[Bq.cfg.bouquet] || Bq.recipes.classic;
    Bq.pal.applyPalette(recipe.palette);
    glow = recipe.glow || [28, 34, 88];
    currentCloud = Bq.buildBouquet(recipe, (cw * 0.85) / S);

    const r2 = mulberry32(99);
    stars = [];
    const cnt = Math.floor(cols * rows * 0.011);
    for (let i = 0; i < cnt; i++) {
      const q = r2();
      stars.push({
        col: (r2() * cols) | 0, row: (r2() * rows) | 0,
        ta: SKY0 + r2() * SKY_DUR, ph: r2() * TAU, f: 0.6 + r2() * 1.6,
        hue: 17 + ((r2() * 4) | 0),
        ch: q < 0.55 ? 0 : q < 0.77 ? 3 : q < 0.9 ? 4 : 9,
      });
    }
  }

  /* Draw a frame.
     bloomTime = elapsed bloom time in seconds, multiplied by the speed and reset on replay
     continuousTime = continuous time for stars and swaying
     rotationAngle = accumulated bouquet rotation in radians */
  function render(bloomTime, continuousTime, rotationAngle) {
    const nC = cols * rows;
    depthBuffer.fill(-1e9);
    const sky = clamp((bloomTime - SKY0) / SKY_DUR, 0, 1);

    // fond
    ctx.fillStyle = '#04050c';
    ctx.fillRect(0, 0, W, H);
    if (sky > 0) {
      const g = ctx.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.max(W, H) * 0.7);
      g.addColorStop(0, `rgba(${glow[0]},${glow[1]},${glow[2]},${(0.6 * sky).toFixed(3)})`);
      g.addColorStop(1, 'rgba(4,5,12,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Draw stars in the background
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const age = bloomTime - s.ta;
      if (age < 0) continue;
      const b = Math.min(1, age / 1.2) * (0.55 + 0.45 * Math.sin(continuousTime * s.f + s.ph));
      const lv = clamp((b * LV) | 0, 0, LV - 1);
      const idx = s.row * cols + s.col;
      depthBuffer[idx] = -5e8; colorBuffer[idx] = s.hue * LV + lv; characterBuffer[idx] = s.ch;
    }

    // bouquet
    const c = Math.cos(rotationAngle), sn = Math.sin(rotationAngle);
    const cx = W / 2, cy = H / 2;
    const { n, x: X, y: Y, z: Z, sh: SH, hue: HU, ta: TA, sw: SW, fp: FPh, ch: CHv } = currentCloud;
    const sT1 = continuousTime * 0.9, sT2 = continuousTime * 0.7;
    for (let i = 0; i < n; i++) {
      const age = bloomTime - TA[i];
      if (age < 0) continue;
      let x = X[i], y = Y[i], z = Z[i];
      const w = SW[i];
      if (w > 0) { // gentle sway, stronger near the top of stems
        const ph = FPh[i];
        x += Math.sin(sT1 + ph) * 0.028 * w;
        z += Math.cos(sT2 + ph * 1.3) * 0.022 * w;
      }
      const xr = x * c + z * sn, z0 = -x * sn + z * c;
      const yr = y * pitchCosine - z0 * pitchSine, zr = y * pitchSine + z0 * pitchCosine; // camera tilt
      const p = cameraDistance / (cameraDistance - zr);
      const px = cx + xr * S * p, py = cy - (yr + 0.02) * S * p;
      const col = (px / cw) | 0, row = (py / chh) | 0;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const idx = row * cols + col;
      if (zr <= depthBuffer[idx]) continue;
      let b = SH[i] * (0.55 + 0.45 * clamp((zr + 1.2) / 2.4, 0, 1));
      let chI;
      if (age < 0.45) { // appearance: fade and random characters
        b *= age / 0.45;
        chI = age < 0.3 ? FLICKER[(Math.random() * FLICKER.length) | 0] : -1;
      } else chI = -1;
      const lv = clamp((b * LV) | 0, 0, LV - 1);
      if (chI < 0) chI = CHv[i] === 255 ? lv : CHv[i];
      depthBuffer[idx] = zr; colorBuffer[idx] = HU[i] * LV + lv; characterBuffer[idx] = chI;
    }

    // Draw by color buckets, using one fillStyle per color
    for (let k = 0; k < bucketCount; k++) buckets[k].length = 0;
    for (let idx = 0; idx < nC; idx++) {
      const cc = colorBuffer[idx];
      if (cc >= 0) { buckets[cc].push(idx); colorBuffer[idx] = -1; }
    }
    for (let k = 0; k < bucketCount; k++) {
      const bk = buckets[k];
      if (!bk.length) continue;
      ctx.fillStyle = PAL[(k / LV) | 0][k % LV];
      for (let q = 0; q < bk.length; q++) {
        const idx = bk[q];
        ctx.fillText(CH[characterBuffer[idx]], (idx % cols) * cw, ((idx / cols) | 0) * chh);
      }
    }
  }

  Bq.renderer = { layout, render, pointCount: () => currentCloud.n };
})(window.Bq);
