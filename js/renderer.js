/* ============================================================
   renderer.js — canvas, grille de caractères, projection 3D, étoiles
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, clamp, mulberry32 } = Bq.u;
  const { LV, PAL, CH, FLICKER } = Bq.pal;
  const { SKY0, SKY_DUR } = Bq.TL;

  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });

  let W = 0, H = 0, cw = 6, chh = 11, cols = 0, rows = 0, S = 300, fs = 10;
  let Dbuf, Cbuf, Hbuf;           // profondeur / couleur / caractère par cellule
  let stars = [];
  let CL = { n: 0 };              // nuage de points du bouquet courant
  let glow = [28, 34, 88];        // couleur du halo derrière le bouquet (propre à la recette)

  const NB = PAL.length * LV;
  const buckets = Array.from({ length: NB }, () => []); // cellules regroupées par couleur

  const CAM = 4.5;                // distance caméra
  const PITCH = 0.3;              // vue légèrement en plongée (rad)
  const PC = Math.cos(PITCH), PS = Math.sin(PITCH);

  /* Recalcule la grille, reconstruit le bouquet et les étoiles (init + resize) */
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

    Dbuf = new Float32Array(cols * rows);
    Cbuf = new Int16Array(cols * rows).fill(-1);
    Hbuf = new Uint8Array(cols * rows);

    const recipe = Bq.recipes[Bq.cfg.bouquet] || Bq.recipes.classic;
    Bq.pal.applyPalette(recipe.palette);
    glow = recipe.glow || [28, 34, 88];
    CL = Bq.buildBouquet(recipe, (cw * 0.85) / S);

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

  /* Dessine une image.
     tb    = temps d'éclosion (s, déjà multiplié par la vitesse) — repart à 0 au « replay »
     T     = temps continu (étoiles qui scintillent, balancement)
     angle = rotation du bouquet (rad), cumulée : ne revient jamais à zéro */
  function render(tb, T, angle) {
    const nC = cols * rows;
    Dbuf.fill(-1e9);
    const sky = clamp((tb - SKY0) / SKY_DUR, 0, 1);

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

    // étoiles (au fond)
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const age = tb - s.ta;
      if (age < 0) continue;
      const b = Math.min(1, age / 1.2) * (0.55 + 0.45 * Math.sin(T * s.f + s.ph));
      const lv = clamp((b * LV) | 0, 0, LV - 1);
      const idx = s.row * cols + s.col;
      Dbuf[idx] = -5e8; Cbuf[idx] = s.hue * LV + lv; Hbuf[idx] = s.ch;
    }

    // bouquet
    const c = Math.cos(angle), sn = Math.sin(angle);
    const cx = W / 2, cy = H / 2;
    const { n, x: X, y: Y, z: Z, sh: SH, hue: HU, ta: TA, sw: SW, fp: FPh, ch: CHv } = CL;
    const sT1 = T * 0.9, sT2 = T * 0.7;
    for (let i = 0; i < n; i++) {
      const age = tb - TA[i];
      if (age < 0) continue;
      let x = X[i], y = Y[i], z = Z[i];
      const w = SW[i];
      if (w > 0) { // balancement léger, plus fort en haut des tiges
        const ph = FPh[i];
        x += Math.sin(sT1 + ph) * 0.028 * w;
        z += Math.cos(sT2 + ph * 1.3) * 0.022 * w;
      }
      const xr = x * c + z * sn, z0 = -x * sn + z * c;
      const yr = y * PC - z0 * PS, zr = y * PS + z0 * PC; // inclinaison caméra
      const p = CAM / (CAM - zr);
      const px = cx + xr * S * p, py = cy - (yr + 0.02) * S * p;
      const col = (px / cw) | 0, row = (py / chh) | 0;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const idx = row * cols + col;
      if (zr <= Dbuf[idx]) continue;
      let b = SH[i] * (0.55 + 0.45 * clamp((zr + 1.2) / 2.4, 0, 1));
      let chI;
      if (age < 0.45) { // apparition : fondu + caractères aléatoires
        b *= age / 0.45;
        chI = age < 0.3 ? FLICKER[(Math.random() * FLICKER.length) | 0] : -1;
      } else chI = -1;
      const lv = clamp((b * LV) | 0, 0, LV - 1);
      if (chI < 0) chI = CHv[i] === 255 ? lv : CHv[i];
      Dbuf[idx] = zr; Cbuf[idx] = HU[i] * LV + lv; Hbuf[idx] = chI;
    }

    // dessin par seaux de couleur (un seul fillStyle par couleur)
    for (let k = 0; k < NB; k++) buckets[k].length = 0;
    for (let idx = 0; idx < nC; idx++) {
      const cc = Cbuf[idx];
      if (cc >= 0) { buckets[cc].push(idx); Cbuf[idx] = -1; }
    }
    for (let k = 0; k < NB; k++) {
      const bk = buckets[k];
      if (!bk.length) continue;
      ctx.fillStyle = PAL[(k / LV) | 0][k % LV];
      for (let q = 0; q < bk.length; q++) {
        const idx = bk[q];
        ctx.fillText(CH[Hbuf[idx]], (idx % cols) * cw, ((idx / cols) | 0) * chh);
      }
    }
  }

  Bq.renderer = { layout, render, pointCount: () => CL.n };
})(window.Bq);
