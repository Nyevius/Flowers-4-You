/* ============================================================
   main.js — horloges, boucle d'animation, bouton « bloom », Wallpaper Engine
   ============================================================

   Deux horloges indépendantes :
     - tb    : éclosion. Avance jusqu'à la fin de la construction puis n'a plus
               d'effet. Ne repart de 0 que si l'utilisateur clique sur le bouton.
     - T / angle : temps continu et rotation. Ne sont jamais remises à zéro.
*/
(function (Bq) {
  'use strict';
  const cfg = Bq.cfg;
  const R = Bq.renderer;
  const TOTAL = Bq.TL.TOTAL;

  const state = (Bq.state = { T: 0, tb: 0, angle: 0 });

  const btn = document.getElementById('bloom');

  /* ---------- Bouton « see me bloom again? » ---------- */
  function applyButtonCorner() { btn.dataset.corner = cfg.corner; }

  // Visible uniquement une fois l'éclosion terminée (et si l'option est activée)
  function updateButton() {
    const show = cfg.showButton && state.tb >= TOTAL;
    if (btn.classList.contains('visible') !== show) {
      btn.classList.toggle('visible', show);
      btn.tabIndex = show ? 0 : -1;
      btn.setAttribute('aria-hidden', show ? 'false' : 'true');
    }
  }

  function replayBloom() {
    state.tb = 0; // la rotation (angle) et le temps continu (T) ne bougent pas
    updateButton();
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    replayBloom();
    btn.blur();
  });
  // Aucun autre déclencheur : ni clic sur le fond, ni minuteur.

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
    updateButton();
  }

  /* ---------- Wallpaper Engine ---------- */
  window.wallpaperPropertyListener = {
    applyUserProperties(p) {
      if (p.rotspeed)   cfg.rot = p.rotspeed.value;
      if (p.buildspeed) cfg.build = p.buildspeed.value;
      if (p.fps)        cfg.fps = p.fps.value;
      if (p.showbutton) { cfg.showButton = !!p.showbutton.value; updateButton(); }
      if (p.buttoncorner) { cfg.corner = p.buttoncorner.value; applyButtonCorner(); }
      if (p.charscale)  { cfg.charScale = p.charscale.value; R.layout(); }
    },
  };

  window.addEventListener('resize', R.layout);

  /* ---------- Démarrage ---------- */
  applyButtonCorner();
  R.layout();
  if (STILL !== null) {
    state.T = STILL;
    state.tb = STILL;
    state.angle = params.has('angle') ? parseFloat(params.get('angle')) : STILL * cfg.rot;
    R.render(state.tb, state.T, state.angle);
    updateButton();
    window.__ready = true;
  } else {
    requestAnimationFrame(frame);
  }
})(window.Bq);
