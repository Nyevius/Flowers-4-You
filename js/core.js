/* ============================================================
   core.js — espace de noms, réglages, chronologie, utilitaires, palette
   ============================================================ */
window.Bq = window.Bq || {};

(function (Bq) {
  'use strict';

  /* ---------- Réglages (modifiés par les propriétés Wallpaper Engine) ---------- */
  Bq.cfg = {
    bouquet: 'classic', // clé dans Bq.recipes (voir bouquet.js)
    rot: 0.35,          // vitesse de rotation (rad/s)
    build: 1,           // vitesse de l'éclosion
    charScale: 1,       // taille des caractères
    fps: 30,            // images par seconde
  };

  /* ---------- Chronologie de l'éclosion (secondes, avant facteur de vitesse) ---------- */
  Bq.TL = { SKY0: 6.0, SKY_DUR: 4.5, TOTAL: 10.8 };

  /* ---------- Utilitaires ---------- */
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  Bq.u = { TAU, clamp, lerp, cross, norm, mulberry32 };

  /* ---------- Palette ---------- */
  // Index = teinte utilisée par les fleurs (voir flowers.js / bouquet.js)
  const BASES = [
    [205, 30, 60],   // 0  rose carmin
    [244, 140, 165], // 1  rose poudré
    [250, 244, 232], // 2  ivoire (lys)
    [245, 150, 190], // 3  rose tendre
    [240, 100, 130], // 4  corail rosé (œillet)
    [250, 200, 70],  // 5  jaune doré (tulipe)
    [235, 55, 45],   // 6  écarlate (spider lily)
    [245, 248, 250], // 7  blanc (muguet)
    [150, 200, 130], // 8  vert pâle
    [165, 95, 215],  // 9  violet (orchidée)
    [225, 45, 150],  // 10 magenta
    [60, 165, 85],   // 11 feuille
    [75, 145, 75],   // 12 tige
    [225, 190, 135], // 13 kraft
    [230, 110, 150], // 14 ruban
    [240, 240, 255], // 15 gypsophile
    [205, 120, 45],  // 16 étamine
    [200, 220, 255], // 17 étoile bleutée
    [255, 236, 170], // 18 étoile dorée
    [255, 190, 215], // 19 étoile rosée
    [205, 190, 255], // 20 étoile lavande
    [240, 120, 165], // 21 tulipe rose (variante)
  ];
  const LV = 8; // niveaux de luminosité par teinte
  // Rampe de luminosité (LV niveaux) pour une couleur de base
  const ramp = (b) =>
    Array.from({ length: LV }, (_, l) => {
      const f = 0.22 + 0.78 * Math.pow(l / (LV - 1), 0.9);
      let r = b[0] * f, g = b[1] * f, bl = b[2] * f;
      if (l === LV - 1) { r += (255 - r) * 0.18; g += (255 - g) * 0.18; bl += (255 - bl) * 0.18; }
      return `rgb(${r | 0},${g | 0},${bl | 0})`;
    });
  const PAL = BASES.map(ramp);

  // Applique la palette d'un bouquet : { indexTeinte: [r,g,b] } ; null = palette par défaut.
  // Modifie PAL sur place (les autres fichiers gardent la même référence).
  function applyPalette(overrides) {
    for (let i = 0; i < BASES.length; i++) {
      PAL[i] = ramp(overrides && overrides[i] ? overrides[i] : BASES[i]);
    }
  }
  // 0..7 : rampe de luminosité ; 8.. : caractères spéciaux
  const CH = ['.', ':', '-', '+', '*', 'o', '0', '@', '|', "'", '=', '#', '1', '/', '%'];
  const FLICKER = [3, 4, 5, 6, 7, 11, 12, 14]; // caractères qui scintillent à l'apparition

  Bq.pal = { BASES, LV, PAL, CH, FLICKER, applyPalette };
})(window.Bq);
