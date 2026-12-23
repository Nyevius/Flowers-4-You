/* ============================================================
   main.js: clocks, animation loop, and Wallpaper Engine properties
   ============================================================

   Independent clocks:
     - tb    : bloomTime. Advances until construction finishes and then has no further effect.
               Resets to 0 only on request (property « replaybloom ») or when changing bouquet.
     - T / angle : continuousTime and rotationAngle. They are never reset to zero.
*/
(function (Bq) {
  'use strict';
  const config = Bq.cfg;
  const renderer = Bq.renderer;
  const totalTime = Bq.TL.TOTAL;

  const animationState = (Bq.state = { T: 0, tb: 0, angle: 0 });

  function replayBloom() {
    animationState.tb = 0; // rotation and continuous time do not change
  }
  Bq.replayBloom = replayBloom;

  /* Animation loop */
  const urlParameters = new URLSearchParams(location.search);
  const fixedTime = urlParameters.has('still') ? parseFloat(urlParameters.get('still')) : null;

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsedMilliseconds = now - last;
    if (elapsedMilliseconds < 1000 / config.fps - 1) return;
    last = now;
    const elapsedSeconds = Math.min(elapsedMilliseconds / 1000, 0.1); // avoid jumps after sleep
    animationState.T += elapsedSeconds;
    animationState.angle += elapsedSeconds * config.rot;
    if (animationState.tb < totalTime) animationState.tb = Math.min(totalTime, animationState.tb + elapsedSeconds * config.build);
    renderer.render(animationState.tb, animationState.T, animationState.angle);
  }

  /* Wallpaper Engine */
  // replaybloom is a checkbox used as a trigger. Checking or unchecking it
  // restarts the bloom. The first value received during startup is ignored.
  let replayWasReceived = false, previousReplayValue = false;

  window.wallpaperPropertyListener = {
    applyUserProperties(properties) {
      if (properties.bouquet && properties.bouquet.value !== config.bouquet && Bq.recipes[properties.bouquet.value]) {
        config.bouquet = properties.bouquet.value;
        renderer.layout();     // rebuild the bouquet and apply its palette
        replayBloom();         // replay the bloom for the new bouquet
      }
      if (properties.rotspeed) config.rot = properties.rotspeed.value;
      if (properties.buildspeed) config.build = properties.buildspeed.value;
      if (properties.fps) config.fps = properties.fps.value;
      if (properties.charscale) { config.charScale = properties.charscale.value; renderer.layout(); }
      if (properties.replaybloom) {
        const replayValue = !!properties.replaybloom.value;
        if (replayWasReceived && replayValue !== previousReplayValue) replayBloom();
        previousReplayValue = replayValue;
        replayWasReceived = true;
      }
    },
  };

  window.addEventListener('resize', renderer.layout);

  /* Startup */
  if (urlParameters.has('bouquet') && Bq.recipes[urlParameters.get('bouquet')]) config.bouquet = urlParameters.get('bouquet'); // ?bouquet=romantic (tests)
  renderer.layout();
  if (fixedTime !== null) {
    animationState.T = fixedTime;
    animationState.tb = fixedTime;
    animationState.angle = urlParameters.has('angle') ? parseFloat(urlParameters.get('angle')) : fixedTime * config.rot;
    renderer.render(animationState.tb, animationState.T, animationState.angle);
    window.__ready = true;
  } else {
    requestAnimationFrame(frame);
  }
})(window.Bq);
