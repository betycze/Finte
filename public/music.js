// Menu music. It plays on the start poster and fades out on the way into a match. The score is in tools/music.cjs.
const music = (() => {
  const LEVEL = .65, EDGE = .25, LOOP = 32 * 3 * 60 / 126; // 32 bars of three beats at 126 a minute; the file is a bit longer at both ends
  let tune = null, now = null;
  const wanted = () => phase === 'start' && !entrance.on && !finale.covers && hears.sound && hears.music && !document.hidden && (!document.documentElement.classList.contains('loading') || document.documentElement.classList.contains('entering')); // it starts as you go through the point
  function play() {
    const t = ac.currentTime, src = ac.createBufferSource(), door = ac.createBiquadFilter(), vol = ac.createGain();
    src.buffer = tune; src.loop = true; src.loopStart = EDGE; src.loopEnd = EDGE + LOOP; door.type = 'lowpass'; door.frequency.value = 18000; vol.gain.setValueAtTime(0, t); vol.gain.linearRampToValueAtTime(LEVEL, t + .25);
    src.connect(door).connect(vol).connect(speaker('music')); src.start(t + .08, .5); now = { src, door, vol };
  }
  // As if a door closed behind you: the highs go first, then the rest.
  function leave(secs) {
    const t = ac.currentTime, { src, door, vol } = now; now = null;
    vol.gain.cancelScheduledValues(t); vol.gain.setTargetAtTime(0, t, secs / 4); door.frequency.setTargetAtTime(250, t, secs / 5); src.stop(t + secs * 1.6);
  }
  function update() { // called on every frame
    if (!tune || ac?.state !== 'running') return;
    if (wanted() && !now) play(); else if (now && !wanted()) leave(phase === 'start' && !entrance.on ? .3 : 2);
  }
  // Browsers allow sound only after the first tap or key, so the music starts with it. Coming back from a match it may start by itself.
  addEventListener('load', async () => {
    try { const file = await (await fetch('menu.mp3')).arrayBuffer(); tune = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(file); wake(); } catch { } // no music is no reason to stop the game
  });
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { if (phase === 'start' || ac && ac.state !== 'running') wake(); unstick(); }, true);
  document.addEventListener('visibilitychange', update);
  return { update };
})();
