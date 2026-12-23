/* ============================================================
   core.js: namespace, settings, bloom timeline, utilities, and palette
   ============================================================ */
window.Bq = window.Bq || {};

(function (Bq) {
  'use strict';

  /* ---------- Settings (modified by Wallpaper Engine properties) ---------- */
  Bq.cfg = {
    bouquet: 'classic', // key in Bq.recipes (see bouquet.js)
    rot: 0.35,          // rotation speed in radians per second
    build: 1,           // bloom speed
    charScale: 1,       // character size
    fps: 30,            // frames per second
  };

  /* ---------- Bloom timeline (seconds before the speed factor) ---------- */
  Bq.TL = { SKY0: 6.0, SKY_DUR: 4.5, TOTAL: 10.8 };

  /* ---------- Utilities ---------- */
  const TAU = Math.PI * 2;
  const clamp = (value, minimum, maximum) => (value < minimum ? minimum : value > maximum ? maximum : value);
  const lerp = (start, end, progress) => start + (end - start) * progress;
  const cross = (first, second) => [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
  const norm = (vector) => {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  };
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }
  Bq.u = { TAU, clamp, lerp, cross, norm, mulberry32 };

  /* ---------- Palette ---------- */
  // Index is the color tint used by flowers (see flowers.js and bouquet.js)
  const BASES = [
    [205, 30, 60],   // 0  rose carmin
    [244, 140, 165], // 1  powder pink rose
    [250, 244, 232], // 2  ivoire (lys)
    [245, 150, 190], // 3  rose tendre
    [240, 100, 130], // 4  rosy coral (carnation)
    [250, 200, 70],  // 5  golden yellow (tulip)
    [235, 55, 45],   // 6  scarlet (spider lily)
    [245, 248, 250], // 7  blanc (muguet)
    [150, 200, 130], // 8  pale green
    [165, 95, 215],  // 9  purple (orchid)
    [225, 45, 150],  // 10 magenta
    [60, 165, 85],   // 11 feuille
    [75, 145, 75],   // 12 tige
    [225, 190, 135], // 13 kraft
    [230, 110, 150], // 14 ruban
    [240, 240, 255], // 15 gypsophile
    [205, 120, 45],  // 16 stamen
    [200, 220, 255], // 17 bluish star
    [255, 236, 170], // 18 golden star
    [255, 190, 215], // 19 pink star
    [205, 190, 255], // 20 lavender star
    [240, 120, 165], // 21 tulipe rose (variante)
  ];
  const LIGHT_LEVELS = 8; // brightness levels per tint
  // Brightness ramp (LIGHT_LEVELS levels) for a base color
  const ramp = (baseColor) =>
    Array.from({ length: LIGHT_LEVELS }, (_, level) => {
      const factor = 0.22 + 0.78 * Math.pow(level / (LIGHT_LEVELS - 1), 0.9);
      let red = baseColor[0] * factor, green = baseColor[1] * factor, blue = baseColor[2] * factor;
      if (level === LIGHT_LEVELS - 1) { red += (255 - red) * 0.18; green += (255 - green) * 0.18; blue += (255 - blue) * 0.18; }
      return `rgb(${red | 0},${green | 0},${blue | 0})`;
    });
  const PALETTE = BASES.map(ramp);

  // Apply a bouquet palette: { tintIndex: [r,g,b] }; null uses the default palette.
  // Update PALETTE in place because the other files share this reference.
  function applyPalette(overrides) {
    for (let index = 0; index < BASES.length; index++) {
      PALETTE[index] = ramp(overrides && overrides[index] ? overrides[index] : BASES[index]);
    }
  }
  // 0..7: brightness ramp; 8..: special characters
  const CHARACTERS = ['.', ':', '-', '+', '*', 'o', '0', '@', '|', "'", '=', '#', '1', '/', '%'];
  const FLICKER_CHARACTERS = [3, 4, 5, 6, 7, 11, 12, 14]; // characters that flicker during appearance

  Bq.pal = { BASES, LV: LIGHT_LEVELS, PAL: PALETTE, CH: CHARACTERS, FLICKER: FLICKER_CHARACTERS, applyPalette };
})(window.Bq);
