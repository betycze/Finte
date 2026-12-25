// The sound menu: all of it, the music and the voices, each with its own volume. The slider is an epee: the further the blade is out, the louder.
const soundMenu = (() => {
  const menu = $('mix'), HILT = 30, TIP = 6, STILL = matchMedia('(prefers-reduced-motion: reduce)').matches, NAMED = { sound: 'All sound', music: 'Music', voice: 'Voice' };
  menu.innerHTML = Object.keys(NAMED).map(k => `<div data-of="${k}"><button></button><label><svg aria-hidden="true"><path class="rest"/><path class="grip" d="M2 22H20"/><path class="steel"/><path class="bell" d="M17 11C26 12 30 17 30 22S26 32 17 33Z"/><rect class="tip" width="9" height="12" rx="3"/><text x="${HILT + 18}" y="27"></text></svg><input type="range" min="0" max="100" step="5"></label></div>`).join('');
  const rows = [...menu.children].map(el => ({ el, of: el.dataset.of, button: el.firstChild, track: el.lastChild, input: el.querySelector('input'), at: null, v: 0, bend: 0, bv: 0 }));
  const shown = k => hears[k] ? loud[k] : 0, keep = k => { try { localStorage.setItem('finte-' + k, hears[k] ? 'on' : 'off'); localStorage.setItem(`finte-${k}-level`, loud[k]); } catch { } };
  let drag = null, sample = null;

  function show() {
    $('sound').textContent = hears.sound ? tr('Sound') : tr('Sound off'); document.documentElement.style.setProperty('--sound', $('sound').offsetWidth + 'px'); // the button of the languages stands next to it
    for (const { el, of, button, input } of rows) {
      const on = hears[of], idle = of !== 'sound' && !hears.sound;
      el.className = idle ? 'idle' : on ? '' : 'off'; button.disabled = input.disabled = idle; button.setAttribute('aria-pressed', on);
      input.value = shown(of) * 100; input.setAttribute('aria-valuetext', on ? input.value + ' %' : tr('Off'));
    }
    setLevels();
  }
  // At nothing it is off, and the volume from before waits for the tap on the name that turns it on again.
  function set(k, v) { hears[k] = v > 0; if (v) loud[k] = v; show(); }
  function taste(k) { // let the new volume be heard. The music is its own sample
    if (!hears[k]) return; if (k === 'sound') sfx.clink();
    if (k === 'voice' && !tale && sample instanceof AudioBuffer && audible()) { const src = ac.createBufferSource(); src.buffer = sample; src.connect(speaker('voice')); src.start(); }
  }
  function open(on) {
    menu.hidden = !on; drag = null; $('sound').setAttribute('aria-expanded', on); place(); if (!on) return;
    for (const r of rows) r.at = null; draw(0);
    sample ??= fetch('voice/rise.mp3').then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(b => { sample = b; }).catch(() => { sample = null; });
  }
  function place() { // under the button, or above it when there is no room. The button moves between screens and the menu goes with it
    if (menu.hidden) return;
    const b = $('sound').getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight; if (!b.width) return open(false);
    menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; menu.style.top = (b.bottom + h + 8 > innerHeight ? Math.max(8, b.top - h) : b.bottom) + 'px';
  }
  function draw(dt) {
    for (const r of rows) {
      const end = r.track.clientWidth - TIP, goal = HILT + TIP + shown(r.of) * (end - HILT - TIP), was = r.at ?? goal;
      if (r.at === null || STILL) { r.at = goal; r.v = r.bend = r.bv = 0; }
      else for (let i = 0; i < 4; i++) { // the blade darts out, runs a little over and quivers
        const h = dt / 4; r.v += ((goal - r.at) * 900 - r.v * 44) * h; r.at += r.v * h; r.bv += (-r.bend * 1500 - r.bv * 13 - r.v * 5) * h; r.bend += r.bv * h;
      }
      r.at = Math.min(end + 2, Math.max(HILT + 2, r.at)); r.bend = Math.max(-9, Math.min(9, r.bend));
      const x = r.at, y = 22 + r.bend * (x - HILT) / (end - HILT), m = (HILT + x) / 2, [rest, , steel, , tip] = r.track.firstChild.children;
      if (dt && x === was && Math.abs(r.bend) < .01) continue;
      rest.setAttribute('d', x + 8 < end ? `M${x + 8} 22H${end}` : ''); steel.setAttribute('d', `M${HILT - 4} 19Q${m} 20 ${x} ${y - 1.5}V${y + 1.5}Q${m} 24 ${HILT - 4} 25Z`);
      tip.setAttribute('transform', `translate(${x - 4.5} ${y - 6})`);
    }
  }

  for (const r of rows) {
    const { of, button, track, input } = r;
    const follow = e => { const b = track.getBoundingClientRect(), v = Math.round(clamp01((e.clientX - b.left - HILT - TIP) / (b.width - HILT - TIP * 2)) * 20) / 20; if (v === shown(of)) return; set(of, v); if (of !== 'music') sfx.tick(); };
    button.onclick = () => { wake(); set(of, hears[of] ? 0 : loud[of]); keep(of); taste(of); };
    // Its own dragging, because on an iPhone a plain slider moves only when you hit the thumb.
    track.addEventListener('pointerdown', e => { if (e.button || drag || input.disabled) return; e.preventDefault(); wake(); drag = { of, id: e.pointerId, from: loud[of] }; try { track.setPointerCapture(e.pointerId); } catch { } follow(e); });
    track.addEventListener('pointermove', e => { if (drag?.id === e.pointerId && drag.of === of) follow(e); });
    for (const type of ['pointerup', 'pointercancel']) track.addEventListener(type, e => { if (drag?.id !== e.pointerId || drag.of !== of) return; if (!hears[of]) loud[of] = drag.from; drag = null; keep(of); taste(of); });
    track.addEventListener('click', e => e.preventDefault());
    input.oninput = () => { wake(); set(of, input.value / 100); keep(of); if (of !== 'music') sfx.tick(); };
    input.onchange = () => taste(of);
  }
  $('sound').onclick = () => { wake(); open(menu.hidden); };
  menu.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#sound,#mix')) open(false); });
  function name() { for (const { of, button, track, input } of rows) { button.textContent = tr(NAMED[of]); track.querySelector('text').textContent = tr('Off'); input.setAttribute('aria-label', tr(NAMED[of] + ' volume')); } show(); }
  name(); language.change(name); document.fonts?.ready.then(show); addEventListener('resize', show);
  return { open, tick(dt) { if (menu.hidden) return; place(); draw(dt); } };
})();
