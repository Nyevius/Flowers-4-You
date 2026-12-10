/* ============================================================
   main.js — horloges, boucle d'animation, propriétés Wallpaper Engine
   ============================================================

   Deux horloges indépendantes :
     - tb    : éclosion. Avance jusqu'à la fin de la construction puis n'a plus
               d'effet. Ne repart de 0 que sur demande (propriété « replaybloom »)
               ou quand on change de bouquet.
     - T / angle : temps continu et rotation. Ne sont jamais remises à zéro.
*/
(function (Bq) {
  'use strict';
  const cfg = Bq.cfg;
  const R = Bq.renderer;
  const TOTAL = Bq.TL.TOTAL;

  const state = (Bq.state = { T: 0, tb: 0, angle: 0 });

  function replayBloom() {
    state.tb = 0; // la rotation (angle) et le temps continu (T) ne bougent pas
  }
  Bq.replayBloom = replayBloom;

  /* ---------- Boucle ---------- */
  const params = new URLSearchParams(location.search);
  // ?still=14 : image figée (tests / captures). &angle=1.2 pour fixer l'angle.
  const STILL = params.has('still') ? parseFloat(params.get('still')) : null;

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dtMs = now - last;
    if (dtMs < 1000 / cfg.fps - 1) return;
    last = now;
    const dt = Math.min(dtMs / 1000, 0.1); // évite les sauts après une mise en veille
    state.T += dt;
    state.angle += dt * cfg.rot;
    if (state.tb < TOTAL) state.tb = Math.min(TOTAL, state.tb + dt * cfg.build);
    R.render(state.tb, state.T, state.angle);
  }

  /* ---------- Wallpaper Engine ---------- */
  // « replaybloom » est une case à cocher utilisée comme déclencheur : chaque fois que
  // l'utilisateur la coche ou la décoche, l'éclosion est rejouée. La toute première
  // valeur reçue (au chargement) est ignorée.
  let replayKnown = false, replayLast = false;

  window.wallpaperPropertyListener = {
    applyUserProperties(p) {
      if (p.bouquet && p.bouquet.value !== cfg.bouquet && Bq.recipes[p.bouquet.value]) {
        cfg.bouquet = p.bouquet.value;
        R.layout();     // reconstruit le bouquet + applique sa palette
        replayBloom();  // et rejoue l'éclosion du nouveau bouquet
      }
      if (p.rotspeed)   cfg.rot = p.rotspeed.value;
      if (p.buildspeed) cfg.build = p.buildspeed.value;
      if (p.fps)        cfg.fps = p.fps.value;
      if (p.charscale)  { cfg.charScale = p.charscale.value; R.layout(); }
      if (p.replaybloom) {
        const v = !!p.replaybloom.value;
        if (replayKnown && v !== replayLast) replayBloom();
        replayLast = v;
        replayKnown = true;
      }
    },
  };

  window.addEventListener('resize', R.layout);

  /* ---------- Démarrage ---------- */
  if (params.has('bouquet') && Bq.recipes[params.get('bouquet')]) cfg.bouquet = params.get('bouquet'); // ?bouquet=romantic (tests)
  R.layout();
  if (STILL !== null) {
    state.T = STILL;
    state.tb = STILL;
    state.angle = params.has('angle') ? parseFloat(params.get('angle')) : STILL * cfg.rot;
    R.render(state.tb, state.T, state.angle);
    window.__ready = true;
  } else {
    requestAnimationFrame(frame);
  }
})(window.Bq);
