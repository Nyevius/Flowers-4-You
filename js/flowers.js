/* ============================================================
   flowers.js — génération procédurale des fleurs (nuages de points 3D)
   Chaque point : position, luminosité, teinte, instant d'apparition,
   sensibilité au balancement, phase, caractère imposé (255 = auto)
   ============================================================ */
(function (Bq) {
  'use strict';
  const { TAU, clamp, lerp, cross, norm } = Bq.u;

  /* État de génération partagé avec bouquet.js */
  const G = (Bq.gen = {
    rnd: Math.random, // générateur pseudo-aléatoire (remplacé par un seedé)
    sp: 0.012,        // espacement des points (unités monde)
    A: null,          // tableaux en cours de remplissage
  });

  function resetCloud() {
    G.A = { x: [], y: [], z: [], sh: [], hue: [], ta: [], sw: [], fp: [], ch: [] };
  }
  function pushPt(x, y, z, sh, hue, ta, sw, fp, ch) {
    const A = G.A;
    A.x.push(x); A.y.push(y); A.z.push(z); A.sh.push(sh); A.hue.push(hue);
    A.ta.push(ta); A.sw.push(sw); A.fp.push(fp); A.ch.push(ch);
  }

  /* ---------- Repère local d'une fleur ---------- */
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

  /* Émet un point en coordonnées locales de la fleur */
  function emit(E, lx, ly, lz, sh, hue, order, ch, sw) {
    const s = E.size;
    lx *= s; ly *= s; lz *= s;
    const f = E.fr;
    pushPt(
      E.p[0] + f.u[0] * lx + f.v[0] * ly + f.w[0] * lz,
      E.p[1] + f.u[1] * lx + f.v[1] * ly + f.w[1] * lz,
      E.p[2] + f.u[2] * lx + f.v[2] * ly + f.w[2] * lz,
      clamp(sh + (G.rnd() - 0.5) * 0.16, 0.05, 1), hue,
      E.t0 + order * E.dur,
      sw === undefined ? 1 : sw,
      E.fp,
      ch === undefined ? 255 : ch
    );
  }

  /* ---------- Profils de largeur des pétales ---------- */
  const shRound = (a) => Math.pow(Math.sin(Math.PI * Math.pow(a, 0.6)), 0.6);
  const shLily  = (a) => Math.pow(Math.sin(Math.PI * Math.pow(a, 0.85)), 0.75);
  const shSlim  = (a) => (1 - 0.6 * a) * Math.min(1, a * 8);
  const shLeaf  = (a) => Math.pow(Math.sin(Math.PI * Math.pow(a, 0.8)), 0.8);

  /* Pétale : surface paramétrée le long d'une courbe (r,y) dont l'angle varie de e0 à e1 */
  function petal(E, o) {
    const step = G.sp / E.size;
    const nA = Math.max(5, Math.ceil(o.L / step));
    const shape = o.shape || shRound;
    let r = o.r0 || 0, y = o.y0 || 0;
    const cp = Math.cos(o.phi), spn = Math.sin(o.phi);
    const cup = o.cup || 0;
    for (let i = 0; i <= nA; i++) {
      const a = i / nA;
      const th = o.e0 + (o.e1 - o.e0) * a;
      if (i > 0) { r += (Math.cos(th) * o.L) / nA; y += (Math.sin(th) * o.L) / nA; }
      let w = o.W * shape(a);
      if (o.ripple) w *= 1 + o.ripple * Math.sin(a * 16 + o.phi * 5);
      if (w < 0.0005) w = 0.0005;
      const nB = Math.max(1, Math.ceil(w / step));
      const nr = -Math.sin(th), ny = Math.cos(th);
      for (let j = -nB; j <= nB; j++) {
        const b = j / nB, t = b * w, off = cup * b * b * w;
        const rr = r + nr * off, yy = y + ny * off;
        let sh = lerp(o.s0, o.s1, a), hue = o.hue;
        if (o.vein && Math.abs(b) < o.vein) { hue = o.veinHue; sh *= 0.9; }
        if (o.tipHue !== undefined && a > o.tipA) hue = o.tipHue;
        sh += 0.12 * Math.abs(b * b * b);
        emit(E, rr * cp - t * spn, yy, rr * spn + t * cp, sh, hue,
             lerp(o.o0, o.o1, a), o.ch, o.swA ? a * 0.6 : undefined);
      }
    }
  }

  /* Filament (étamine) : ligne courbe */
  function strand(E, o) {
    const step = (G.sp / E.size) * 0.8;
    const n = Math.max(4, Math.ceil(o.L / step));
    let r = o.r0 || 0, y = o.y0 || 0;
    const cp = Math.cos(o.phi), spn = Math.sin(o.phi);
    for (let i = 0; i <= n; i++) {
      const a = i / n, th = o.e0 + (o.e1 - o.e0) * a;
      if (i > 0) { r += (Math.cos(th) * o.L) / n; y += (Math.sin(th) * o.L) / n; }
      const tip = a > 0.93;
      emit(E, r * cp, y, r * spn, tip ? 0.95 : o.sh,
           tip && o.tipHue !== undefined ? o.tipHue : o.hue,
           lerp(o.o0, o.o1, a), tip ? 6 : o.ch);
    }
  }

  /* ============================================================
     Les 7 fleurs  (E = repère/échelle/timing, v = variante)
     ============================================================ */

  function rose(E, v) {
    const rings = 6, hue = v ? 1 : 0; // alternance carmin / rose poudré
    for (let k = 0; k < rings; k++) {
      const f = k / (rings - 1), m = k < 2 ? 3 : k < 4 ? 5 : 7;
      for (let p = 0; p < m; p++) {
        petal(E, {
          L: 0.13 + 0.14 * f, W: 0.09 + 0.07 * f,
          e0: lerp(1.3, 0.55, f), e1: lerp(1.6, 0.05, f),
          phi: (p / m) * TAU + k * 0.95 + G.rnd() * 0.25, cup: lerp(0.6, 0.25, f),
          y0: 0.02 - 0.06 * f, hue, s0: 0.28 + 0.12 * f, s1: 0.5 + 0.4 * f,
          o0: f * 0.8, o1: f * 0.8 + 0.2,
        });
      }
    }
  }

  function lily(E) {
    for (let p = 0; p < 6; p++) {
      const outer = p % 2 === 0, o = (p % 2) * 0.25 + p * 0.03;
      petal(E, {
        L: outer ? 0.38 : 0.35, W: outer ? 0.09 : 0.08, e0: 0.6, e1: -0.35,
        phi: (p / 6) * TAU, cup: 0.18, shape: shLily, hue: 2, vein: 0.18, veinHue: 3,
        s0: 0.45, s1: 0.95, o0: o, o1: o + 0.35, ripple: 0.06,
      });
    }
    for (let i = 0; i < 6; i++) {
      strand(E, { L: 0.3, e0: 1.15, e1: 0.1, phi: (i / 6) * TAU + 0.3, hue: 2, sh: 0.6, tipHue: 16, o0: 0.5, o1: 0.8 });
    }
  }

  function carnation(E) {
    const rings = 5;
    for (let k = 0; k < rings; k++) {
      const f = k / (rings - 1), m = 8 + k * 3;
      for (let p = 0; p < m; p++) {
        petal(E, {
          L: 0.15 + 0.06 * f, W: 0.065 + 0.01 * f,
          e0: lerp(1.25, 0.55, f), e1: lerp(1.0, 0.15, f),
          phi: (p / m) * TAU + k * 0.6 + G.rnd() * 0.2, cup: 0.3, ripple: 0.45, shape: shRound,
          hue: 4, tipHue: 3, tipA: 0.78, y0: 0.03 - 0.05 * f,
          s0: 0.3 + 0.15 * f, s1: 0.55 + 0.4 * f, o0: f * 0.8, o1: f * 0.8 + 0.2,
        });
      }
    }
  }

  function tulip(E, v) {
    for (let p = 0; p < 6; p++) {
      const outer = p < 3, phi = outer ? (p / 3) * TAU : (p / 3) * TAU + TAU / 6;
      petal(E, {
        L: outer ? 0.36 : 0.33, W: outer ? 0.135 : 0.125,
        e0: outer ? 1.0 : 1.2, e1: outer ? 1.55 : 1.75, phi, cup: 0.3, shape: shRound,
        hue: v ? 21 : 5, s0: 0.4, s1: 0.95, o0: outer ? 0 : 0.3, o1: outer ? 0.5 : 0.8,
      });
    }
  }

  function spider(E) {
    for (let p = 0; p < 6; p++) {
      petal(E, {
        L: 0.36, W: 0.03, e0: 0.8, e1: -1.5, phi: (p / 6) * TAU + (p % 2) * 0.1, shape: shSlim, ripple: 0.3,
        hue: 6, s0: 0.5, s1: 1.0, o0: p * 0.03, o1: p * 0.03 + 0.3, cup: 0.2,
      });
    }
    for (let i = 0; i < 8; i++) {
      strand(E, { L: 0.62, e0: 1.05, e1: -0.35, phi: (i / 8) * TAU + 0.2, hue: 6, sh: 0.85, tipHue: 16, o0: 0.3, o1: 0.7 });
    }
  }

  function muguet(E) {
    const A_ = (s) => [0.42 * s, 0.34 * s * (1 - 0.85 * s)]; // tige arquée
    const step = G.sp / E.size;
    const nS = Math.ceil(0.55 / step);
    for (let i = 0; i <= nS; i++) {
      const s = i / nS, q = A_(s);
      emit(E, q[0], q[1], 0, 0.6, 8, s * 0.3, undefined, 1);
    }
    for (let i = 0; i < 6; i++) { // clochettes
      const s = 0.28 + 0.12 * i, q = A_(s), side = (i % 2 ? 1 : -1) * 0.025;
      const cx = q[0] + 0.01, cy = q[1] - 0.04, cz = side;
      const nP = Math.ceil(0.04 / step);
      for (let k = 0; k <= nP; k++) {
        const t = k / nP;
        emit(E, lerp(q[0], cx, t), lerp(q[1], cy, t), lerp(0, cz, t), 0.6, 8, 0.2 + i * 0.1);
      }
      const nv = Math.max(4, Math.ceil(0.09 / step));
      for (let a = 1; a <= nv; a++) {
        const v = a / nv, rho = 0.05 * Math.sqrt(v) * (1 + 0.3 * v);
        const n = Math.max(5, Math.ceil((TAU * rho) / step));
        for (let k = 0; k < n; k++) {
          const ang = (k / n) * TAU;
          emit(E, cx + rho * Math.cos(ang), cy - 0.06 * v, cz + rho * Math.sin(ang),
               0.55 + 0.4 * v + 0.1 * Math.cos(ang), 7, 0.3 + i * 0.1 + v * 0.1);
        }
      }
    }
  }

  function orchid(E) {
    const up = Math.PI / 2;
    const mk = (phi, L, W, e0, e1, hue, s0, s1, o, extra) =>
      petal(E, Object.assign({ phi, L, W, e0, e1, hue, s0, s1, o0: o, o1: o + 0.2, shape: shRound, cup: 0.12 }, extra || {}));
    mk(up,       0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.0);               // sépale dorsal
    mk(up + 2.1, 0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.1);
    mk(up - 2.1, 0.24, 0.075, 0.2, 0.0, 9, 0.5, 0.95, 0.1);
    mk(up + 1.25, 0.26, 0.17, 0.15, -0.05, 9, 0.55, 1.0, 0.25, { vein: 0.1, veinHue: 10 }); // pétales latéraux
    mk(up - 1.25, 0.26, 0.17, 0.15, -0.05, 9, 0.55, 1.0, 0.25, { vein: 0.1, veinHue: 10 });
    mk(up + Math.PI, 0.13, 0.06, 0.45, 0.0, 10, 0.6, 1.0, 0.55);            // labelle
    for (let i = 0; i < 50; i++) { // colonne centrale
      const a = G.rnd() * TAU, b = Math.acos(2 * G.rnd() - 1), r = 0.03 * Math.cbrt(G.rnd());
      emit(E, r * Math.sin(b) * Math.cos(a), 0.03 + r * Math.cos(b), r * Math.sin(b) * Math.sin(a), 0.9, 2, 0.6);
    }
  }

  /* Table des fleurs : fonction, échelle, orientation « debout » (muguet, orchidée) */
  Bq.flowers = {
    rose:   { fn: rose,      size: 1.15, upright: false },
    lily:   { fn: lily,      size: 1.15, upright: false },
    carn:   { fn: carnation, size: 1.15, upright: false },
    tulip:  { fn: tulip,     size: 1.2,  upright: false },
    spider: { fn: spider,    size: 1.0,  upright: false },
    muguet: { fn: muguet,    size: 1.2,  upright: true  },
    orchid: { fn: orchid,    size: 1.15, upright: true  },
  };

  Bq.shapes = { shLeaf };
  Bq.petal = petal;
  Bq.gen.resetCloud = resetCloud;
  Bq.gen.pushPt = pushPt;
  Bq.gen.makeFrame = makeFrame;
})(window.Bq);
