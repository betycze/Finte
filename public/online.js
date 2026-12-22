// Online duel by link. The server owns the clock and the result: this file sends the pick and shows what comes back.
{
  const params = new URLSearchParams(location.search), small = t => { $('call').lastChild.textContent = t; }, say2 = t => { $('status').firstChild.textContent = t; };
  const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789x'[b & 31]).join('');
  let code = /^[a-z0-9]{8}$/.test(params.get('d') || '') ? params.get('d') : null;
  let ws = null, key = '', n = 0, due = 0, ended = false, tries = 0, beat = 0, silent = 0, joined = false;

  const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  function connect() {
    clearTimeout(beat);
    if (ws) { ws.onclose = null; ws.close(); }
    const sock = ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/duel/${code}?k=${key}`);
    silent = 0;
    const pulse = () => { if (sock !== ws) return; if (++silent > 3) return lost(); try { sock.send('ping'); } catch { } beat = setTimeout(pulse, 5000); };
    sock.onopen = () => { tries = 0; pulse(); };
    sock.onmessage = e => { silent = 0; if (sock === ws && e.data !== 'pong') on(JSON.parse(e.data)); };
    sock.onclose = e => { if (sock === ws && e.code !== 4000 && e.code !== 4001) lost(); else if (e.code === 4001) stop('This duel is open in another tab.'); };
  }
  function lost() {
    if (ended && phase === 'end') { left(); return; }
    ws.onclose = null; ws.close(); clearTimeout(beat);
    if (phase === 'start') say2('Connecting…'); else hold('Connection lost. Trying again…');
    setTimeout(connect, Math.min(4000, 400 * 2 ** tries++));
  }
  // Nothing more will come: say why and offer the way back.
  function stop(why) {
    ended = true;
    if (phase === 'start') { say2(why); lobby('dead'); } else { setPhase('end'); say('', why); left(); hud(); measure(); }
  }
  const left = () => document.body.classList.add('gone'); // no rematch any more
  // Stand on guard and wait.
  function hold(text) {
    if (phase === 'pick' || phase === 'wait' || phase === 'greet') { wait(text); } else net.note = text;
  }
  function wait(text) {
    document.documentElement.classList.remove('flip'); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    if (phase !== 'wait') { toGuard(); Object.assign(cam, { tx: ground, tz: 1, want: 1 }); scene = null; spark = null; burst = null; freeze = 0; slow = 1; slowLeft = 0; }
    ended = false; picks = [null, null]; net.locked = false; $('count').textContent = '';
    setPhase('wait'); say('', text || ''); hud(); measure();
  }

  const net = {
    note: '', locked: false,
    left: () => (due - performance.now()) / 1000,
    pick(m) { send({ t: 'pick', n, move: m }); },
    // this screen is done with the exchange; the next one starts when both are
    ready() { wait(net.note); send({ t: 'ready', n }); },
    again() { send({ t: 'again' }); $('again').disabled = true; $('again').textContent = 'Waiting for them'; },
  };

  function on(m) {
    if (m.t === 'full') stop('This duel already has two fencers.');
    if (m.t === 'lobby') { joined = true; lobby('open'); say2(m.met ? 'Waiting for them to come back' : 'Waiting for your friend'); }
    if (m.t === 'start') {
      n = m.n; ended = false; net.note = ''; enter(); $('again').disabled = false; $('again').textContent = 'Rematch';
      start(true);
    }
    if (m.t === 'round') {
      enter(true); n = m.n; match = m.state; net.note = ''; net.locked = false; due = performance.now() + m.ms;
      newRound(); if (m.picked) { picks[0] = m.picked; hud(); }
    }
    if (m.t === 'wait') { enter(true); n = m.n; match = m.state; net.ready(); }
    if (m.t === 'locked' && m.n === n) { net.locked = true; hud(); }
    if (m.t === 'reveal') { ended = m.state.winner >= 0; showReveal(m.moves, m.state); }
    if (m.t === 'away') { enter(true); hold('They lost connection. Waiting 30 seconds…'); }
    if (m.t === 'again' && phase === 'end') small('They want a rematch.');
    if (m.t === 'left' || m.t === 'over') {
      if (m.t === 'over') enter(true);
      if (m.t === 'left' || m.alone) left();
      if (phase === 'end') { if (m.t === 'left') small('They left.'); return; }
      if (!m.state) { net.gone = true; return; } // the last exchange is still playing
      match = m.state; if (phase !== 'wait') wait(''); ended = true; finish();
      if (m.t === 'left') say('Won', 'They left the duel.');
    }
  }

  // Into the arena. now = without the salute, after a reload.
  function enter(now) {
    window.net = net; document.body.classList.add('online'); document.body.classList.remove('gone');
    if (now && poster.on) { poster.on = false; if (phase === 'start') toGuard(); }
  }

  // ---------- the scoring box on the poster is the lobby ----------
  function lobby(state) { document.body.dataset.lobby = state; measure(); }
  const link = () => `${location.origin}${location.pathname}?d=${code}`;
  function sit() {
    try { key = sessionStorage.getItem('finte-' + code) || ''; } catch { }
    if (!key) { key = rand(24); try { sessionStorage.setItem('finte-' + code, key); } catch { } }
    $('link').textContent = link(); connect();
  }
  $('friend').onclick = () => {
    wake(); code = rand(8); history.replaceState(null, '', '?d=' + code);
    lobby('open'); say2('Waiting for your friend'); sit();
  };
  $('copy').onclick = async () => {
    const done = t => { $('copy').textContent = t; setTimeout(() => { $('copy').textContent = label; }, 1800); };
    try {
      if (touch && navigator.share) return await navigator.share({ title: 'Finte', text: 'Fence me.', url: link() });
      await navigator.clipboard.writeText(link()); done('Copied');
    } catch (e) { if (e?.name === 'AbortError') return; const r = document.createRange(); r.selectNodeContents($('link')); getSelection().removeAllRanges(); getSelection().addRange(r); done('Copy it here'); }
  };
  $('fight').onclick = () => { wake(); lobby('open'); say2('Connecting…'); sit(); };
  const touch = matchMedia('(pointer: coarse)').matches, label = touch && navigator.share ? 'Send link' : 'Copy link';
  $('copy').textContent = label;
  const home = () => { if (joined || window.net) send({ t: 'leave' }); location.href = location.pathname; };
  $('cancel').onclick = $('leave').onclick = home;

  document.addEventListener('visibilitychange', () => { if (!document.hidden && ws && ws.readyState > 1 && !(ended && phase === 'end') && document.body.dataset.lobby !== 'dead') { tries = 0; connect(); } });

  if (code) {
    let mine = null; try { mine = sessionStorage.getItem('finte-' + code); } catch { }
    if (mine) { lobby('open'); say2('Connecting…'); sit(); } else { lobby('guest'); say2('Your friend is waiting'); }
  }
}
