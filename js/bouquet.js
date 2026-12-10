/* ============================================================
   bouquet.js — recettes de bouquets + assemblage (papier, tiges, fleurs,
   feuilles, gypsophile) en un nuage de points prêt pour le rendu
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, lerp, norm, mulberry32 } = Bq.u;
  const G = Bq.gen;

  /* ---------- Recettes ----------
     Pour ajouter un bouquet : une entrée ici + une option dans project.json
     (propriété « bouquet », même clé).
       order      fleurs, de la plus centrale vers l'extérieur
       dome       demi-angle du dôme de fleurs (rad)
       scale      échelle des fleurs (moins de fleurs => plus grosses)
       sizes      échelle supplémentaire par type, ex. { spider: 0.8 }
       alt        types de fleurs dont la couleur alterne (rose : carmin/poudré, tulip : jaune/rose)
       palette    { indexTeinte: [r,g,b] } (voir core.js), null = défaut
       glow       couleur [r,g,b] du halo derrière le bouquet */
  Bq.recipes = {
    classic: {
      seed: 7,
      order: ['rose', 'lily', 'carn', 'tulip', 'rose', 'orchid', 'spider', 'carn',
              'rose', 'muguet', 'lily', 'orchid', 'tulip', 'carn', 'spider', 'muguet'],
      dome: 0.62, scale: 1, leaves: 10, gypsophile: 36, alt: ['rose'],
      palette: null, glow: [28, 34, 88],
    },

    // Rose, œillet, orchidée — tons bordeaux, rose poudré et mauve
    romantic: {
      seed: 21,
      order: ['rose', 'carn', 'orchid', 'rose', 'carn', 'rose', 'orchid', 'carn', 'rose'],
      dome: 0.78, scale: 1.05, leaves: 8, gypsophile: 40, alt: ['rose'],
      palette: {
        0: [222, 36, 72], 1: [250, 172, 196], 2: [252, 238, 238], 3: [238, 100, 158],
        4: [252, 214, 226], 9: [168, 108, 226], 10: [226, 60, 150],
        13: [236, 205, 200], 14: [205, 50, 95], 15: [250, 240, 250],
        17: [255, 205, 225], 18: [255, 225, 200], 19: [255, 170, 205], 20: [225, 190, 255],
      },
      glow: [64, 22, 58],
    },

    // Tulipe, muguet, lys — jaune beurre, rose tendre, blanc et vert frais
    spring: {
      seed: 33,
      order: ['tulip', 'lily', 'muguet', 'tulip', 'lily', 'muguet', 'tulip', 'lily', 'muguet'],
      dome: 0.8, scale: 1.05, sizes: { muguet: 1.3 }, leaves: 12, gypsophile: 14, alt: ['tulip'],
      palette: {
        2: [252, 247, 228], 3: [255, 190, 150], 5: [252, 206, 78], 21: [244, 128, 150],
        7: [248, 252, 250], 8: [175, 215, 140], 11: [92, 178, 86], 12: [110, 168, 88],
        13: [236, 218, 172], 14: [247, 226, 120], 16: [220, 140, 50],
        17: [205, 238, 255], 18: [255, 240, 170], 19: [255, 214, 190], 20: [196, 250, 220],
      },
      glow: [18, 58, 70],
    },

    // Spider lily, lys, orchidée — rouge vif, blanc pur et violet profond
    night: {
      seed: 45,
      order: ['orchid', 'spider', 'lily', 'orchid', 'spider', 'lily', 'orchid', 'spider', 'lily'],
      dome: 0.8, scale: 1.0, sizes: { spider: 0.75, orchid: 1.35 }, leaves: 8, gypsophile: 10, alt: [],
      palette: {
        2: [250, 250, 255], 3: [255, 190, 210], 6: [235, 45, 55], 9: [150, 90, 230],
        10: [215, 50, 170], 11: [38, 130, 100], 12: [48, 120, 90], 13: [176, 128, 168],
        14: [220, 40, 70], 15: [220, 225, 255], 16: [240, 170, 60],
        17: [215, 228, 255], 18: [255, 228, 150], 19: [255, 170, 185], 20: [190, 170, 255],
      },
      glow: [46, 18, 72],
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
    const altCount = {};
    for (let n = 0; n < N; n++) {
      const th = TH * Math.sqrt((n + 0.5) / N), az = n * 2.39996; // spirale de Fibonacci sur le dôme
      const R = 1.28 - 0.18 * (th / TH) + (rnd() - 0.5) * 0.12;
      const rad = [Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az)];
      const pos = [FP[0] + rad[0] * R, FP[1] + rad[1] * R, FP[2] + rad[2] * R];
      const d = norm([rad[0] * 0.85, rad[1] * 0.85 + 0.15, rad[2] * 0.85]);
      const type = Bq.flowers[order[n]];
      // décalage d'apparition : la dernière fleur démarre toujours au même moment (≈1,8 s),
      // quel que soit le nombre de fleurs, pour garder la chronologie (ciel étoilé, bouton)
      const base = 0.15 + n * (1.65 / Math.max(1, N - 1));
      buildStem(pos, base, n * 1.7);
      const E = {
        p: pos, fr: G.makeFrame(d, rnd() * TAU, type.upright), size: type.size * (recipe.scale || 1) * ((recipe.sizes && recipe.sizes[order[n]]) || 1),
        t0: base + 1.5, dur: 1.9, fp: n * 1.7,
      };
      const key = order[n];
      const alt = recipe.alt && recipe.alt.indexOf(key) >= 0;
      altCount[key] = altCount[key] || 0;
      type.fn(E, alt ? altCount[key]++ % 2 : 0); // variante de couleur une fois sur deux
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
