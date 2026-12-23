/* ============================================================
   bouquet.js: bouquet recipes and assembly (paper, stems, flowers,
   leaves, and baby's breath) as a point cloud ready for rendering.
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, lerp, norm, mulberry32 } = Bq.u;
  const generator = Bq.gen;

  // Bouquet recipes
  Bq.recipes = {
    classic: {
      seed: 7,
      order: ['rose', 'lily', 'carn', 'tulip', 'rose', 'orchid', 'spider', 'carn',
              'rose', 'muguet', 'lily', 'orchid', 'tulip', 'carn', 'spider', 'muguet'],
      dome: 0.62, scale: 1, leaves: 10, gypsophile: 36, alt: ['rose'],
      palette: null, glow: [28, 34, 88],
    },

    // Rose, carnation, orchid - burgundy, powder pink, and mauve tones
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

    // Tulip, lily of the valley, lily - butter yellow, tender pink, white, and fresh green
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

    // Spider lily, lily, orchid - bright red, pure white, and deep violet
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

  const stemConvergence = [0, -0.8, 0]; // convergence point of the stems 0.35 + 0.35 * random(), 12, t0 + progress * 1.4, progress * progress, phase, 8
  const quadraticBezier = (start, middle, end, progress) => (1 - progress) * (1 - progress) * start + 2 * (1 - progress) * progress * middle + progress * progress * end;

  function buildStem(position, t0, phase) {
    const random = generator.rnd, pointSpacing = generator.sp;
    const start = [stemConvergence[0] + (random() - 0.5) * 0.06, stemConvergence[1] + (random() - 0.5) * 0.05, stemConvergence[2] + (random() - 0.5) * 0.06];
    const middle = [lerp(start[0], position[0], 0.5) + (random() - 0.5) * 0.12, lerp(start[1], position[1], 0.5),
               lerp(start[2], position[2], 0.5) + (random() - 0.5) * 0.12];
    const length = Math.hypot(position[0] - start[0], position[1] - start[1], position[2] - start[2]);
    const segmentCount = Math.ceil(length / (pointSpacing * 0.9));
    for (let segment = 0; segment <= segmentCount; segment++) {
      const progress = segment / segmentCount;
      generator.pushPt(quadraticBezier(start[0], middle[0], position[0], progress), quadraticBezier(start[1], middle[1], position[1], progress), quadraticBezier(start[2], middle[2], position[2], progress),
               0.35 + 0.35 * random(), 12, t0 + progress * 1.4, progress * progress, phase, 8);
    }
  }

  function buildPaper() {
    const pointSpacing = generator.sp;
    const y0 = -1.12, y1 = -0.38;
    const heightSteps = Math.ceil((y1 - y0) / pointSpacing);
    for (let heightIndex = 0; heightIndex <= heightSteps; heightIndex++) {
      const heightRatio = heightIndex / heightSteps, y = lerp(y0, y1, heightRatio);
      for (const ring of [1, 0]) {
        if (ring === 0 && heightIndex !== heightSteps) continue; // ring 0 = upper tapered edge
        const base = 0.03 + 0.60 * Math.pow(heightRatio, 1.1);
        const n = Math.max(6, Math.ceil((TAU * base * 1.1) / pointSpacing));
        for (let k = 0; k < n; k++) {
          const ph = (k / n) * TAU;
          const r = base * (1 + 0.07 * Math.sin(ph * 6 + heightRatio * 2) * heightRatio) * (ring === 0 ? 1.05 : 1);
          const sh = 0.42 + 0.38 * Math.abs(Math.sin(ph * 3 + heightRatio * 1.5)) + 0.1 * Math.cos(ph);
          generator.pushPt(r * Math.cos(ph), y + (ring === 0 ? 0.01 * Math.sin(ph * 9) : 0), r * Math.sin(ph),
                   sh, 13, heightRatio * 1.4, 0, 0, 255);
        }
      }
    }
    for (const hh of [0.46, 0.5]) { // ribbon
      const y = lerp(y0, y1, hh), base = (0.03 + 0.60 * Math.pow(hh, 1.1)) * 1.035;
      const n = Math.ceil((TAU * base) / pointSpacing);
      for (let k = 0; k < n; k++) {
        const ph = (k / n) * TAU;
        generator.pushPt(base * Math.cos(ph), y, base * Math.sin(ph), 0.7 + 0.3 * Math.sin(ph * 2), 14, 1.5 + hh * 0.3, 0, 0, 10);
      }
    }
  }

  /* Constructs the point cloud of a recipe.
     sp = spacing of the points in world units (depends on the size of the characters). */
  Bq.buildBouquet = function (recipe, pointSpacing) {
    generator.rnd = mulberry32(recipe.seed);
    generator.sp = pointSpacing;
    generator.resetCloud();
    const random = generator.rnd;

    buildPaper();

    const flowerOrder = recipe.order;
    const flowerCount = flowerOrder.length;
    const domeAngle = recipe.dome;
    const alternateColorCounts = {};
    for (let flowerIndex = 0; flowerIndex < flowerCount; flowerIndex++) {
      const theta = domeAngle * Math.sqrt((flowerIndex + 0.5) / flowerCount);
      const azimuth = flowerIndex * 2.39996;
      const radius = 1.28 - 0.18 * (theta / domeAngle) + (random() - 0.5) * 0.12;
      const radialDirection = [Math.sin(theta) * Math.cos(azimuth), Math.cos(theta), Math.sin(theta) * Math.sin(azimuth)];
      const position = [stemConvergence[0] + radialDirection[0] * radius, stemConvergence[1] + radialDirection[1] * radius, stemConvergence[2] + radialDirection[2] * radius];
      const direction = norm([radialDirection[0] * 0.85, radialDirection[1] * 0.85 + 0.15, radialDirection[2] * 0.85]);
      const flowerType = Bq.flowers[flowerOrder[flowerIndex]];
      // appearance offset: the last flower always starts at the same time (≈1.8 s),
      // regardless of the number of flowers, to maintain the chronology (starry sky, bud)
      const startTime = 0.15 + flowerIndex * (1.65 / Math.max(1, flowerCount - 1));
      buildStem(position, startTime, flowerIndex * 1.7);
      const flower = {
        p: position, fr: generator.makeFrame(direction, random() * TAU, flowerType.upright), size: flowerType.size * (recipe.scale || 1) * ((recipe.sizes && recipe.sizes[flowerOrder[flowerIndex]]) || 1),
        t0: startTime + 1.5, dur: 1.9, fp: flowerIndex * 1.7,
      };
      const flowerKey = flowerOrder[flowerIndex];
      const alternatesColor = recipe.alt && recipe.alt.indexOf(flowerKey) >= 0;
      alternateColorCounts[flowerKey] = alternateColorCounts[flowerKey] || 0;
      flowerType.fn(flower, alternatesColor ? alternateColorCounts[flowerKey]++ % 2 : 0);
    }

    // leaves
    const leafFrame = { u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
    for (let leafIndex = 0; leafIndex < recipe.leaves; leafIndex++) {
      const azimuth = (leafIndex / recipe.leaves) * TAU + random() * 0.3;
      const innerRadius = 0.2;
      const leaf = { p: [innerRadius * Math.cos(azimuth), -0.5, innerRadius * Math.sin(azimuth)], fr: leafFrame, size: 1, t0: 0.8 + random() * 2.2, dur: 1.2, fp: leafIndex };
      Bq.petal(leaf, {
        L: 0.75 + 0.25 * random(), W: 0.07 + 0.03 * random(), e0: 1.2, e1: -0.2, phi: azimuth, cup: 0.3,
        shape: Bq.shapes.shLeaf, hue: 11, s0: 0.3, s1: 0.8, o0: 0, o1: 1, swA: true,
      });
    }

    // baby's breath
    for (let clusterIndex = 0; clusterIndex < recipe.gypsophile; clusterIndex++) {
      const theta = (domeAngle + 0.1) * Math.sqrt(random());
      const azimuth = random() * TAU;
      const radius = 1.3 + random() * 0.15;
      const center = [stemConvergence[0] + Math.sin(theta) * Math.cos(azimuth) * radius, stemConvergence[1] + Math.cos(theta) * radius, stemConvergence[2] + Math.sin(theta) * Math.sin(azimuth) * radius];
      const startTime = 3.5 + random() * 2.2;
      for (let particleIndex = 0; particleIndex < 16; particleIndex++) {
        const longitude = random() * TAU;
        const latitude = Math.acos(2 * random() - 1);
        const particleRadius = 0.06 * Math.cbrt(random());
        generator.pushPt(center[0] + particleRadius * Math.sin(latitude) * Math.cos(longitude), center[1] + particleRadius * Math.cos(latitude), center[2] + particleRadius * Math.sin(latitude) * Math.sin(longitude),
                 0.6 + 0.4 * random(), 15, startTime + random() * 0.4, 1, clusterIndex, random() < 0.5 ? 4 : 5);
      }
    }

    // Convert to typed arrays for fast access in the rendering loop
    const cloudArrays = generator.A;
    const cloud = {
      n: cloudArrays.x.length,
      x: Float32Array.from(cloudArrays.x), y: Float32Array.from(cloudArrays.y), z: Float32Array.from(cloudArrays.z),
      sh: Float32Array.from(cloudArrays.sh), hue: Uint8Array.from(cloudArrays.hue), ta: Float32Array.from(cloudArrays.ta),
      sw: Float32Array.from(cloudArrays.sw), fp: Float32Array.from(cloudArrays.fp), ch: Uint8Array.from(cloudArrays.ch),
    };
    generator.A = null;
    return cloud;
  };
})(window.Bq);
