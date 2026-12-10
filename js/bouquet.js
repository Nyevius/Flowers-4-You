/* ============================================================
   bouquet.js — recettes de bouquets + assemblage (papier, tiges, fleurs,
   feuilles, gypsophile) en un nuage de points prêt pour le rendu
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, lerp, norm, mulberry32 } = Bq.u;
  const G = Bq.gen;

  /* ---------- Recettes ----------
     Pour ajouter un bouquet (choix Wallpaper Engine plus tard) : une entrée ici,
     avec une liste `order` plus courte, puis cfg.bouquet = 'sa-clé'. */
  Bq.recipes = {
    classic: {
      seed: 7,
      order: ['rose', 'lily', 'carn', 'tulip', 'rose', 'orchid', 'spider', 'carn',
              'rose', 'muguet', 'lily', 'orchid', 'tulip', 'carn', 'spider', 'muguet'],
      dome: 0.62,      // demi-angle du dôme de fleurs (rad)
      leaves: 10,
      gypsophile: 36,
    },
  };

  const FP = [0, -0.8, 0]; // point de convergence des tiges
  const bez = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

  function buildStem(pos, t0, fp) {
    const rnd = G.rnd, sp = G.sp;
    const P0 = [FP[0] + (rnd() - 0.5) * 0.06, FP[1] + (rnd() - 0.5) * 0.05, FP[2] + (rnd() - 0.5) * 0.06];
    const M = [lerp(P0[0], pos[0], 0.5) + (rnd() - 0.5) * 0.12, lerp(P0[1], pos[1], 0.5),
               lerp(P0[2], pos[2], 0.5) + (rnd() - 0.5) * 0.12];
    const len = Math.hypot(pos[0] - P0[0], pos[1] - P0[1], pos[2] - P0[2]);
    const n = Math.ceil(len / (sp * 0.9));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      G.pushPt(bez(P0[0], M[0], pos[0], t), bez(P0[1], M[1], pos[1], t), bez(P0[2], M[2], pos[2], t),
               0.35 + 0.35 * rnd(), 12, t0 + t * 1.4, t * t, fp, 8);
    }
  }

  function buildPaper() {
    const sp = G.sp;
    const y0 = -1.12, y1 = -0.38;
    const nH = Math.ceil((y1 - y0) / sp);
    for (let i = 0; i <= nH; i++) {
      const h = i / nH, y = lerp(y0, y1, h);
      for (const ring of [1, 0]) {
        if (ring === 0 && i !== nH) continue; // ring 0 = bord supérieur évasé
        const base = 0.03 + 0.60 * Math.pow(h, 1.1);
        const n = Math.max(6, Math.ceil((TAU * base * 1.1) / sp));
        for (let k = 0; k < n; k++) {
          const ph = (k / n) * TAU;
          const r = base * (1 + 0.07 * Math.sin(ph * 6 + h * 2) * h) * (ring === 0 ? 1.05 : 1);
          const sh = 0.42 + 0.38 * Math.abs(Math.sin(ph * 3 + h * 1.5)) + 0.1 * Math.cos(ph);
          G.pushPt(r * Math.cos(ph), y + (ring === 0 ? 0.01 * Math.sin(ph * 9) : 0), r * Math.sin(ph),
                   sh, 13, h * 1.4, 0, 0, 255);
        }
      }
    }
    for (const hh of [0.46, 0.5]) { // ruban
      const y = lerp(y0, y1, hh), base = (0.03 + 0.60 * Math.pow(hh, 1.1)) * 1.035;
      const n = Math.ceil((TAU * base) / sp);
      for (let k = 0; k < n; k++) {
        const ph = (k / n) * TAU;
        G.pushPt(base * Math.cos(ph), y, base * Math.sin(ph), 0.7 + 0.3 * Math.sin(ph * 2), 14, 1.5 + hh * 0.3, 0, 0, 10);
      }
    }
  }

  /* Construit le nuage de points d'une recette.
     sp = espacement des points en unités monde (dépend de la taille des caractères). */
  Bq.buildBouquet = function (recipe, sp) {
    G.rnd = mulberry32(recipe.seed);
    G.sp = sp;
    G.resetCloud();
    const rnd = G.rnd;

    buildPaper();

    const order = recipe.order, N = order.length, TH = recipe.dome;
    let roseCount = 0;
    for (let n = 0; n < N; n++) {
      const th = TH * Math.sqrt((n + 0.5) / N), az = n * 2.39996; // spirale de Fibonacci sur le dôme
      const R = 1.28 - 0.18 * (th / TH) + (rnd() - 0.5) * 0.12;
      const rad = [Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az)];
      const pos = [FP[0] + rad[0] * R, FP[1] + rad[1] * R, FP[2] + rad[2] * R];
      const d = norm([rad[0] * 0.85, rad[1] * 0.85 + 0.15, rad[2] * 0.85]);
      const type = Bq.flowers[order[n]];
      const base = 0.15 + n * 0.11; // décalage d'apparition
      buildStem(pos, base, n * 1.7);
      const E = {
        p: pos, fr: G.makeFrame(d, rnd() * TAU, type.upright), size: type.size,
        t0: base + 1.5, dur: 1.9, fp: n * 1.7,
      };
      if (order[n] === 'rose') { type.fn(E, roseCount % 2); roseCount++; }
      else type.fn(E);
    }

    // feuilles
    const frY = { u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
    for (let i = 0; i < recipe.leaves; i++) {
      const az = (i / recipe.leaves) * TAU + rnd() * 0.3, r0 = 0.2;
      const E = { p: [r0 * Math.cos(az), -0.5, r0 * Math.sin(az)], fr: frY, size: 1, t0: 0.8 + rnd() * 2.2, dur: 1.2, fp: i };
      Bq.petal(E, {
        L: 0.75 + 0.25 * rnd(), W: 0.07 + 0.03 * rnd(), e0: 1.2, e1: -0.2, phi: az, cup: 0.3,
        shape: Bq.shapes.shLeaf, hue: 11, s0: 0.3, s1: 0.8, o0: 0, o1: 1, swA: true,
      });
    }

    // gypsophile
    for (let i = 0; i < recipe.gypsophile; i++) {
      const th = (TH + 0.1) * Math.sqrt(rnd()), az = rnd() * TAU, R = 1.3 + rnd() * 0.15;
      const c = [FP[0] + Math.sin(th) * Math.cos(az) * R, FP[1] + Math.cos(th) * R, FP[2] + Math.sin(th) * Math.sin(az) * R];
      const t0 = 3.5 + rnd() * 2.2;
      for (let k = 0; k < 16; k++) {
        const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1), r = 0.06 * Math.cbrt(rnd());
        G.pushPt(c[0] + r * Math.sin(b) * Math.cos(a), c[1] + r * Math.cos(b), c[2] + r * Math.sin(b) * Math.sin(a),
                 0.6 + 0.4 * rnd(), 15, t0 + rnd() * 0.4, 1, i, rnd() < 0.5 ? 4 : 5);
      }
    }

    // conversion en tableaux typés (accès rapide dans la boucle de rendu)
    const A = G.A;
    const cloud = {
      n: A.x.length,
      x: Float32Array.from(A.x), y: Float32Array.from(A.y), z: Float32Array.from(A.z),
      sh: Float32Array.from(A.sh), hue: Uint8Array.from(A.hue), ta: Float32Array.from(A.ta),
      sw: Float32Array.from(A.sw), fp: Float32Array.from(A.fp), ch: Uint8Array.from(A.ch),
    };
    G.A = null;
    return cloud;
  };
})(window.Bq);
