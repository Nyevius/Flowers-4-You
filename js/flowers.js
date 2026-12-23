/* ============================================================
   flowers.js: procedural flower generation (3D point clouds)
   Each point includes position, brightness, tint, appearance time,
   sway sensitivity, phase, and an optional character (255 means automatic).
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, clamp, lerp, cross, norm } = Bq.u;

  /* Shared generation state used by bouquet.js */
  const generator = (Bq.gen = {
    rnd: Math.random, // pseudo-random generator (replaced by a seeded generator)
    sp: 0.012,        // point spacing in world units
    A: null,          // point arrays being filled
  });

  function resetCloud() {
    generator.A = { x: [], y: [], z: [], sh: [], hue: [], ta: [], sw: [], fp: [], ch: [] };
  }
  function pushPoint(x, y, z, brightness, hue, appearanceTime, sway, phase, character) {
    const arrays = generator.A;
    arrays.x.push(x); arrays.y.push(y); arrays.z.push(z); arrays.sh.push(brightness); arrays.hue.push(hue);
    arrays.ta.push(appearanceTime); arrays.sw.push(sway); arrays.fp.push(phase); arrays.ch.push(character);
  }

  /* ---------- Local coordinate frame for a flower ---------- */
  function makeFrame(d, spin, upright) {
    let w;
    if (upright) {
      const dd = d[1];
      w = norm([-d[0] * dd, 1 - d[1] * d[1], -d[2] * dd]);
    } else {
      const ax = Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
      const u0 = norm(cross(ax, d));
      w = cross(d, u0);
    }
    const u = cross(d, w);
    const c = Math.cos(spin), s = Math.sin(spin);
    return {
      u: [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s],
      v: d,
      w: [-u[0] * s + w[0] * c, -u[1] * s + w[1] * c, -u[2] * s + w[2] * c],
    };
  }

  /* Emit a point in local flower coordinates */
  function emit(flower, localX, localY, localZ, brightness, hue, progress, character, sway) {
    const s = flower.size;
    localX *= s; localY *= s; localZ *= s;
    const f = flower.fr;
    pushPoint(
      flower.p[0] + f.u[0] * localX + f.v[0] * localY + f.w[0] * localZ,
      flower.p[1] + f.u[1] * localX + f.v[1] * localY + f.w[1] * localZ,
      flower.p[2] + f.u[2] * localX + f.v[2] * localY + f.w[2] * localZ,
      clamp(brightness + (generator.rnd() - 0.5) * 0.16, 0.05, 1), hue,
      flower.t0 + progress * flower.dur,
      sway === undefined ? 1 : sway,
      flower.fp,
      character === undefined ? 255 : character
    );
  }

  /* ---------- Petal width profiles ---------- */
  const roundPetalProfile = (progress) => Math.pow(Math.sin(Math.PI * Math.pow(progress, 0.6)), 0.6);
  const lilyPetalProfile = (progress) => Math.pow(Math.sin(Math.PI * Math.pow(progress, 0.85)), 0.75);
  const slimPetalProfile = (progress) => (1 - 0.6 * progress) * Math.min(1, progress * 8);
  const leafProfile = (progress) => Math.pow(Math.sin(Math.PI * Math.pow(progress, 0.8)), 0.8);

  /* Petal: surface parameterized along a curve (r,y) with angle varying from e0 to e1 */
  function petal(flower, options) {
    const step = generator.sp / flower.size;
    const nA = Math.max(5, Math.ceil(options.L / step));
    const shape = options.shape || roundPetalProfile;
    let r = options.r0 || 0, y = options.y0 || 0;
    const cp = Math.cos(options.phi), spn = Math.sin(options.phi);
    const cup = options.cup || 0;
    for (let i = 0; i <= nA; i++) {
      const a = i / nA;
      const th = options.e0 + (options.e1 - options.e0) * a;
      if (i > 0) { r += (Math.cos(th) * options.L) / nA; y += (Math.sin(th) * options.L) / nA; }
      let w = options.W * shape(a);
      if (options.ripple) w *= 1 + options.ripple * Math.sin(a * 16 + options.phi * 5);
      if (w < 0.0005) w = 0.0005;
      const nB = Math.max(1, Math.ceil(w / step));
      const nr = -Math.sin(th), ny = Math.cos(th);
      for (let j = -nB; j <= nB; j++) {
        const b = j / nB, t = b * w, off = cup * b * b * w;
        const rr = r + nr * off, yy = y + ny * off;
        let sh = lerp(options.s0, options.s1, a), hue = options.hue;
        if (options.vein && Math.abs(b) < options.vein) { hue = options.veinHue; sh *= 0.9; }
        if (options.tipHue !== undefined && a > options.tipA) hue = options.tipHue;
        sh += 0.12 * Math.abs(b * b * b);
        emit(flower, rr * cp - t * spn, yy, rr * spn + t * cp, sh, hue,
             lerp(options.o0, options.o1, a), options.ch, options.swA ? a * 0.6 : undefined);
      }
    }
  }

  /* Filament (stamen): curved line */
  function strand(flower, options) {
    const step = (generator.sp / flower.size) * 0.8;
    const n = Math.max(4, Math.ceil(options.L / step));
    let r = options.r0 || 0, y = options.y0 || 0;
    const cp = Math.cos(options.phi), spn = Math.sin(options.phi);
    for (let i = 0; i <= n; i++) {
      const a = i / n, th = options.e0 + (options.e1 - options.e0) * a;
      if (i > 0) { r += (Math.cos(th) * options.L) / n; y += (Math.sin(th) * options.L) / n; }
      const tip = a > 0.93;
      emit(flower, r * cp, y, r * spn, tip ? 0.95 : options.sh,
           tip && options.tipHue !== undefined ? options.tipHue : options.hue,
           lerp(options.o0, options.o1, a), tip ? 6 : options.ch);
    }
  }

  /* ============================================================
     The 7 flowers  (E = frame/scale/timing, v = variant)
     ============================================================ */

  function rose(flower, variant) {
    const rings = 6, hue = variant ? 1 : 0; // alternation between carmine and powder pink
    for (let k = 0; k < rings; k++) {
      const f = k / (rings - 1), m = k < 2 ? 3 : k < 4 ? 5 : 7;
      for (let p = 0; p < m; p++) {
        petal(flower, {
          L: 0.13 + 0.14 * f, W: 0.09 + 0.07 * f,
          e0: lerp(1.3, 0.55, f), e1: lerp(1.6, 0.05, f),
          phi: (p / m) * TAU + k * 0.95 + generator.rnd() * 0.25, cup: lerp(0.6, 0.25, f),
          y0: 0.02 - 0.06 * f, hue, s0: 0.28 + 0.12 * f, s1: 0.5 + 0.4 * f,
          o0: f * 0.8, o1: f * 0.8 + 0.2,
        });
      }
    }
  }

  function lily(flower) {
    for (let p = 0; p < 6; p++) {
      const outer = p % 2 === 0, o = (p % 2) * 0.25 + p * 0.03;
      petal(flower, {
        L: outer ? 0.38 : 0.35, W: outer ? 0.09 : 0.08, e0: 0.6, e1: -0.35,
        phi: (p / 6) * TAU, cup: 0.18, shape: lilyPetalProfile, hue: 2, vein: 0.18, veinHue: 3,
        s0: 0.45, s1: 0.95, o0: o, o1: o + 0.35, ripple: 0.06,
      });
    }
    for (let i = 0; i < 6; i++) {
      strand(flower, { L: 0.3, e0: 1.15, e1: 0.1, phi: (i / 6) * TAU + 0.3, hue: 2, sh: 0.6, tipHue: 16, o0: 0.5, o1: 0.8 });
    }
  }

  function carnation(flower) {
    const rings = 5;
    for (let k = 0; k < rings; k++) {
      const f = k / (rings - 1), m = 8 + k * 3;
      for (let p = 0; p < m; p++) {
        petal(flower, {
          L: 0.15 + 0.06 * f, W: 0.065 + 0.01 * f,
          e0: lerp(1.25, 0.55, f), e1: lerp(1.0, 0.15, f),
          phi: (p / m) * TAU + k * 0.6 + generator.rnd() * 0.2, cup: 0.3, ripple: 0.45, shape: roundPetalProfile,
          hue: 4, tipHue: 3, tipA: 0.78, y0: 0.03 - 0.05 * f,
          s0: 0.3 + 0.15 * f, s1: 0.55 + 0.4 * f, o0: f * 0.8, o1: f * 0.8 + 0.2,
        });
      }
    }
  }

  function tulip(flower, variant) {
    for (let p = 0; p < 6; p++) {
      const outer = p < 3, phi = outer ? (p / 3) * TAU : (p / 3) * TAU + TAU / 6;
      petal(flower, {
        L: outer ? 0.36 : 0.33, W: outer ? 0.135 : 0.125,
        e0: outer ? 1.0 : 1.2, e1: outer ? 1.55 : 1.75, phi, cup: 0.3, shape: roundPetalProfile,
        hue: variant ? 21 : 5, s0: 0.4, s1: 0.95, o0: outer ? 0 : 0.3, o1: outer ? 0.5 : 0.8,
      });
    }
  }

  function spider(flower) {
    for (let p = 0; p < 6; p++) {
      petal(flower, {
        L: 0.36, W: 0.03, e0: 0.8, e1: -1.5, phi: (p / 6) * TAU + (p % 2) * 0.1, shape: slimPetalProfile, ripple: 0.3,
        hue: 6, s0: 0.5, s1: 1.0, o0: p * 0.03, o1: p * 0.03 + 0.3, cup: 0.2,
      });
    }
    for (let i = 0; i < 8; i++) {
      strand(flower, { L: 0.62, e0: 1.05, e1: -0.35, phi: (i / 8) * TAU + 0.2, hue: 6, sh: 0.85, tipHue: 16, o0: 0.3, o1: 0.7 });
    }
  }

  function muguet(flower) {
    const curvedStem = (progress) => [0.42 * progress, 0.34 * progress * (1 - 0.85 * progress)]; // curved stem
    const step = generator.sp / flower.size;
    const nS = Math.ceil(0.55 / step);
    for (let i = 0; i <= nS; i++) {
      const s = i / nS, q = curvedStem(s);
      emit(flower, q[0], q[1], 0, 0.6, 8, s * 0.3, undefined, 1);
    }
    for (let i = 0; i < 6; i++) { // bells
      const s = 0.28 + 0.12 * i, q = curvedStem(s), side = (i % 2 ? 1 : -1) * 0.025;
      const cx = q[0] + 0.01, cy = q[1] - 0.04, cz = side;
      const nP = Math.ceil(0.04 / step);
      for (let k = 0; k <= nP; k++) {
        const t = k / nP;
        emit(flower, lerp(q[0], cx, t), lerp(q[1], cy, t), lerp(0, cz, t), 0.6, 8, 0.2 + i * 0.1);
      }
      const nv = Math.max(4, Math.ceil(0.09 / step));
      for (let a = 1; a <= nv; a++) {
        const v = a / nv, rho = 0.05 * Math.sqrt(v) * (1 + 0.3 * v);
        const n = Math.max(5, Math.ceil((TAU * rho) / step));
        for (let k = 0; k < n; k++) {
          const ang = (k / n) * TAU;
          emit(flower, cx + rho * Math.cos(ang), cy - 0.06 * v, cz + rho * Math.sin(ang),
               0.55 + 0.4 * v + 0.1 * Math.cos(ang), 7, 0.3 + i * 0.1 + v * 0.1);
        }
      }
    }
  }

  function orchid(flower) {
    const up = Math.PI / 2;
    const mk = (phi, L, W, e0, e1, hue, s0, s1, o, extra) =>
      petal(flower, Object.assign({ phi, L, W, e0, e1, hue, s0, s1, o0: o, o1: o + 0.2, shape: roundPetalProfile, cup: 0.12 }, extra || {}));
    mk(up,       0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.0);               // dorsal sepal
    mk(up + 2.1, 0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.1);
    mk(up - 2.1, 0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.1);
    mk(up + 1.25, 0.26, 0.17, 0.15, -0.05, 9, 0.55, 1.0, 0.25, { vein: 0.1, veinHue: 10 }); // lateral petals
    mk(up - 1.25, 0.26, 0.17, 0.15, -0.05, 9, 0.55, 1.0, 0.25, { vein: 0.1, veinHue: 10 });
    mk(up + Math.PI, 0.13, 0.06, 0.45, 0.0, 10, 0.6, 1.0, 0.55);            // lip
    for (let i = 0; i < 50; i++) { // central column
      const a = generator.rnd() * TAU, b = Math.acos(2 * generator.rnd() - 1), r = 0.03 * Math.cbrt(generator.rnd());
      emit(flower, r * Math.sin(b) * Math.cos(a), 0.03 + r * Math.cos(b), r * Math.sin(b) * Math.sin(a), 0.9, 2, 0.6);
    }
  }

  /* Flower table: function, scale, upright orientation (lily of the valley, orchid) */
  Bq.flowers = {
    rose:   { fn: rose,      size: 1.15, upright: false },
    lily:   { fn: lily,      size: 1.15, upright: false },
    carn:   { fn: carnation, size: 1.15, upright: false },
    tulip:  { fn: tulip,     size: 1.2,  upright: false },
    spider: { fn: spider,    size: 1.0,  upright: false },
    muguet: { fn: muguet,    size: 1.2,  upright: true  },
    orchid: { fn: orchid,    size: 1.15, upright: true  },
  };

  Bq.shapes = { shLeaf: leafProfile };
  Bq.petal = petal;
  Bq.gen.resetCloud = resetCloud;
  Bq.gen.pushPt = pushPoint;
  Bq.gen.makeFrame = makeFrame;
})(window.Bq);
