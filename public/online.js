// Online duel or team relay by link. The server owns the clock and the result: this file sends the pick and shows what comes back.
{
  let said = ''; // what the box says, in English
  const params = new URLSearchParams(location.search), small = t => { $('call').lastChild.textContent = t; $('call').classList.remove('plain'); }, say2 = t => { said = t; $('status').firstChild.textContent = tr(t); };
  const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789x'[b & 31]).join('');
  let kind = params.has('t') ? 'relay' : 'duel'; // ?d=code is a duel, ?t=code a team relay
  const given = params.get(kind === 'relay' ? 't' : 'd') || '';
  let code = /^[a-z0-9]{8}$/.test(given) ? given : null;
  let ws = null, key = '', n = 0, due = 0, ended = false, tries = 0, beat = 0, silent = 0, joined = false, retry = 0, typing = 0, opening = 0, proof = 0, asked = 0, rtt = 300, since = 0, mine = null, wantGo = false, back = false, contested = 0; // mine: the move already sent, kept until the server has shown it

  const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  function connect() {
    if (!code) return;
    clearTimeout(beat); clearTimeout(retry); clearTimeout(opening); clearTimeout(proof); proof = 0; since = performance.now();
    if (ws) { ws.onclose = null; ws.close(); }
    const sock = ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/${kind}/${code}?k=${key}&c=${myKit}&n=${encodeURIComponent(myNick)}`);
    silent = 0;
    const pulse = () => { if (sock !== ws || sock.readyState !== 1) return; if (++silent > 2) return lost(); ping(); beat = setTimeout(pulse, 1500); };
    opening = setTimeout(() => { if (sock === ws && sock.readyState === 0) lost(); }, 5000); // a phone that changes networks can hang here for a minute
    sock.onopen = () => { tries = 0; pulse(); };
    sock.onmessage = e => { silent = 0; clearTimeout(proof); proof = 0; if (e.data === 'pong' && asked) { rtt = performance.now() - asked; asked = 0; } if (sock === ws && e.data !== 'pong') on(JSON.parse(e.data)); };
    sock.onclose = e => { if (sock !== ws || e.code === 4000) return; if (e.code === 4001 && (contested++ || performance.now() - since > 6000)) stop('This match is open in another tab.'); else if (e.code === 4001) connect(); /* two of this page's own connections overtook each other */ else if (e.code === 4002) connect(); else lost(); };
  }
  const ping = () => { asked = performance.now(); try { ws.send('ping'); } catch { } };
  // A connection can be dead without saying so. When a move goes out or the page wakes up, it has to answer soon.
  function prove() { if (ws?.readyState !== 1) return; ping(); if (!proof) { const sock = ws; proof = setTimeout(() => { proof = 0; if (sock === ws) lost(); }, Math.max(1500, 4 * rtt)); } }
  function lost() {
    if (ended && phase === 'end') { left(); return; }
    ws.onclose = null; ws.close(); clearTimeout(beat); clearTimeout(opening); clearTimeout(proof); proof = 0; clearTimeout(retry); back = true;
    if (phase === 'start') { say2('Connecting…'); if (team) { team.note = tr('Connection lost. Trying again…'); draw(); } } else hold(tr('Connection lost. Trying again…'));
    retry = setTimeout(connect, Math.min(4000, 400 * 2 ** tries++));
  }
  // Nothing more will come: say why and offer the way back.
  function stop(why) {
    if (turn.on) turn.skip();
    ended = true;
    if (phase === 'start') { if (dressing) closeDress(); team = null; document.body.classList.remove('team', 'room'); say2(why); lobby('dead'); } else { setPhase('end'); say('', tr(why)); left(); hud(); measure(); }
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
    fresh: null, idle: 0, note: '', them: '', locked: false, mates: false, hints: [],
    isReady: p => p ? net.locked : team && !team.mine ? net.mates : picks[0] && picks[0] !== 'none',
    // Every frame of an exchange. The clock counts from the first one: a screen that hung has not seen anything yet, and the server hears when it has.
    shown() {
      const f = net.fresh, now = performance.now(); if (!f) return;
      net.fresh = null; if (now - f.at > 250) due = now + f.ms; send({ t: 'seen', n });
    },
    // Nothing moves because somebody else's screen or connection is slow. Say so before it looks like the game froze.
    quiet(dt) {
      net.idle = phase === 'wait' || phase === 'pick' && net.left() <= 0 ? net.idle + dt : 0;
      if (net.idle > .8 && !$('call').textContent.trim()) small(team ? tr('Waiting for the others…') : tr('Waiting for them…'));
    },
    left: () => (due - performance.now()) / 1000,
    pick(m) { if (m === 'none' && team && !team.mine) return; if (m !== 'none' && (!team || team.mine)) mine = { n, m }; send({ t: 'pick', n, move: m }); prove(); },
    // this screen is done with the exchange; the next one starts when both are
    ready(back) { wait(net.note); send({ t: 'ready', n, back }); prove(); },
    again() { if (team) { if (latest) return toLobby(); wantsAgain = true; return send({ t: 'again' }); } send({ t: 'again' }); $('again').disabled = true; $('again').textContent = tr('Waiting for them'); },
  };

  // ---------- the team relay ----------
  // The server says who stands where. The same person keeps the same object, so they can walk on from where they are.
  let latest = null, amReady = false, wantsAgain = false; // latest: the line-up came while the result of the last match is still on screen
  function roster(r) {
    if (!team?.men) { team = newTeam(); team.men = {}; }
    const man = m => Object.assign(team.men[m.id] ??= { id: m.id, up: 0, call: null, from: null, pose: null, foe: 0 }, { name: m.you ? tr('You') : m.name, bot: m.bot, you: m.you, twice: m.twice });
    team.sides = [r.us.map(man), r.them.map(man)]; team.online = lineup;
    const [kit, foeKit] = (r.kits || []).map(k => kitOf(k) ? k : ''); if (kit !== team.kit || foeKit !== team.foeKit) { Object.assign(team, { kit, foeKit }); if (dressing) showPick(); else setLooks(); }
  }
  const lineup = {
    place: k => send({ t: 'place', k }), cross: () => send({ t: 'cross' }), go: () => { wantGo = !amReady; send({ t: 'go', on: wantGo }); prove(); }, third: id => send({ t: 'third', id }),
  };
  function toLobby() {
    const m = latest; latest = null; wantsAgain = false; window.net = null; document.body.classList.remove('online', 'gone', 'cut'); document.documentElement.classList.remove('flip');
    document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    Object.assign(cam, { x: 0, tx: 0, z: 1, tz: 1, want: 1 }); ground = 0; scene = null; spark = null; ended = false; say('', '');
    poster.on = true; poster.cut = 0; setPhase('start'); showRoom(m);
  }
  // A friend's link: the same way in as from the menu. Whatever the server says meanwhile waits for the line-up.
  let coming = null;
  function comeIn(m) {
    coming = m; const before = looks; roster(m.r); const crew = team; crew.shown = crew.sides[1]; setLooks(); crew.looks = looks; team = null; looks = before;
    turn.join(crew, () => { const now = coming; coming = null; team = crew; looks = crew.looks; showRoom(now); });
  }
  function showRoom(m) {
    roster(m.r); team.bout = 0; team.swap = 1; team.shown = team.sides[1]; Object.values(team.men).forEach(x => { x.call = null; x.up = 0; x.from = x.was = null; });
    if (back && wantGo && !m.you) send({ t: 'go', on: true }); else if (!back) wantGo = m.you; back = false; // Ready was lost with the connection
    amReady = m.you; const me = [...m.r.us].find(x => x.you).name;
    team.note = m.people < 2 ? tr('You are {me}. Send the link, or start with bots.', { me }) : m.ready ? tr('You are {me}. {ready} of {people} ready.', { me, ready: m.ready, people: m.people }) : tr('You are {me}. Tap a ? to change teams.', { me });
    const pair = team.sides[0].filter(x => !x.bot && !x.twice), spare = team.sides[0].find(x => x.bot || x.twice), twice = spare?.twice;
    if (twice && !m.ready) team.note = tr('Tap a number to change the order.');
    document.body.classList.toggle('pair', pair.length === 2);
    $('third').innerHTML = pair.length === 2 ? `<span>${tr('Third fencer')}</span>` + [{ id: '', name: tr('Bot'), on: !twice }, ...pair.sort((a, b) => !!b.you - !!a.you).map(x => ({ ...x, on: twice && spare.name === x.name && spare.you === x.you }))].map(x => `<button data-id="${x.id}" aria-pressed="${!!x.on}" ${x.on ? 'class="on"' : ''}>${x.name}</button>`).join('') : '';
    $('ready').textContent = m.people < 2 ? tr('Start') : amReady ? tr('Not yet') : tr('Ready'); $('ready').classList.toggle('on', amReady);
    document.body.classList.add('team', 'room'); burst = null; bits = []; document.body.dataset.lobby = 'team'; lineUp(); measure();
  }
  function onRelay(m) {
    joined = true;
    if (coming) { if (m.t === 'room') { coming = m; return; } turn.skip(); }
    if (m.t === 'room') {
      if (phase === 'start') return team || turn.on || calm || document.documentElement.classList.contains('loading') ? showRoom(m) : comeIn(m);
      if (phase !== 'end') { ended = true; match.winner = Math.max(match.winner, 0); setPhase('end'); } // it ended while this screen was away
      latest = m; if (m.people > 1) small(tr('They are setting a new order.')); if (wantsAgain) toLobby();
      return;
    }
    if (m.t === 'time') return retime(m);
    if (m.t === 'who') { const b = team.bout; roster(m.r); team.bout = b; return hud(); }
    if (m.t === 'call') { const w = team.men[m.id]; if (m.n === n && w && phase === 'pick') { w.call = m.move; sfx.tick(); hud(); } return; }
    if (m.t === 'locked') { if (m.n === n) { if (m.side) net.locked = true; else net.mates = true; hud(); } return; }
    if (m.t === 'start') {
      n = m.n; ended = false; latest = null; net.note = ''; team.shown = [...team.shown]; roster(m.r); team.bout = 0; enter(); return startTeam(false);
    }
    if (m.t === 'round' || m.t === 'wait' || m.t === 'over') { // also the way in for someone who comes late or comes back
      if (m.r) { roster(m.r); team.bout = m.r.bout; }
      document.body.classList.add('team', 'room'); $('again').disabled = false; $('again').textContent = tr('Rematch'); enter(true); team.swap = 1;
    }
    if (m.t === 'round') {
      n = m.n; match = m.state; net.note = ''; net.locked = net.mates = false; net.hints = m.hints; team.span = () => m.span; due = performance.now() + m.ms;
      begin(m);
    }
    if (m.t === 'wait') { n = m.n; match = m.state; net.ready(true); }
    if (m.t === 'reveal') { ended = m.state.winner >= 0 && team.bout === TEAM_GATES.length - 1; showReveal(m.moves, m.state); }
    if (m.t === 'over') { match = m.state; if (phase !== 'end') { if (phase !== 'wait') wait(''); ended = true; finish(); } }
  }

  function begin(m) { net.idle = 0; newRound(); net.fresh = { at: performance.now(), ms: m.ms }; again(m); }
  // The server gives both sides the whole time again, because one screen showed the exchange late.
  function retime(m) {
    if (m.n !== n || phase !== 'pick') return;
    due = performance.now() + m.ms; if (net.fresh) net.fresh = { at: performance.now(), ms: m.ms };
    if (picks[0] === 'none' && !m.picked) picks[0] = null;
    net.locked = m.locked; net.mates = !!m.mates; net.idle = 0; say('', ''); hud();
  }
  // The same exchange once more after a lost connection: the move that was chosen still counts.
  function again(m) {
    if (!m.picked && mine?.n === m.n && legal(match, 0).includes(mine.m) && (!team || team.mine)) { m.picked = mine.m; send({ t: 'pick', n, move: mine.m }); }
    if (m.picked) { picks[0] = m.picked; hud(); }
  }

  function on(m) {
    if ('kit' in m && turn.on) turn.skip(); // the way into the lobby ends before the friend's jacket is put on
    if ('nick' in m) net.them = m.nick;
    if ('kit' in m) { theirKit = kitOf(m.kit) ? m.kit : 'green'; setLooks(); }
    if (m.t === 'full') return stop(kind === 'relay' ? 'All six places are taken.' : 'This duel already has two fencers.');
    if (kind === 'relay') return onRelay(m);
    if (m.t === 'lobby') { joined = true; lobby('open'); say2(m.met ? 'Waiting for them to come back' : 'Waiting for your friend'); }
    if (m.t === 'start') {
      n = m.n; ended = false; net.note = ''; enter(); $('again').disabled = false; $('again').textContent = tr('Rematch');
      start(true);
    }
    if (m.t === 'round') {
      enter(true); n = m.n; match = m.state; net.note = ''; net.locked = false; due = performance.now() + m.ms;
      begin(m);
    }
    if (m.t === 'time') retime(m);
    if (m.t === 'wait') { enter(true); n = m.n; match = m.state; net.ready(true); }
    if (m.t === 'locked' && m.n === n) { net.locked = true; hud(); }
    if (m.t === 'reveal') { ended = m.state.winner >= 0; showReveal(m.moves, m.state); }
    if (m.t === 'away') { enter(true); hold(tr('They lost connection. Waiting 30 seconds…')); }
    if (m.t === 'again' && phase === 'end') small(tr('They want a rematch.'));
    if (m.t === 'left' || m.t === 'over') {
      if (m.t === 'over') enter(true);
      if (m.t === 'left' || m.alone) left();
      if (phase === 'end') { if (m.t === 'left') small(tr('They left.')); return; }
      if (!m.state) { net.gone = true; return; } // the last exchange is still playing
      match = m.state; if (phase !== 'wait') wait(''); ended = true; finish();
      if (m.t === 'left') say(tr('Won'), tr('They left the duel.'));
    }
  }

  // Into the arena. now = without the salute, after a reload.
  function enter(now) {
    if (turn.on) turn.skip();
    if (dressing) closeDress();
    if (choosing && phase === 'start') closePick(); // the friend came while a jacket was being picked
    window.net = net; document.body.classList.add('online'); document.body.classList.remove('gone'); setLooks(); // no shadow any more
    if (now && poster.on) { poster.on = false; document.body.classList.remove('cut'); if (phase === 'start') toGuard(); }
  }

  // ---------- the scoring box on the poster is the lobby ----------
  function lobby(state) { if (state === 'open' && turn.shutting) return; /* the box opens as the lobby in a moment */ if (choosing) { pickFrom = state; return state === 'dead' && closePick(); } document.body.dataset.lobby = state; if (typeof honours !== 'undefined') setLooks(); /* on an invite link this runs before the last scripts, which do it themselves */ measure(); }
  const link = () => `${location.origin}${location.pathname}?${kind === 'relay' ? 't' : 'd'}=${code}`;
  function sit() {
    try { key = sessionStorage.getItem('finte-' + code) || ''; } catch { }
    if (!key) { key = rand(24); try { sessionStorage.setItem('finte-' + code, key); } catch { } }
    $('link').textContent = link(); connect();
  }
  $('friend').onclick = () => {
    wake(); code = rand(8); history.replaceState(null, '', '?d=' + code);
    say2('Waiting for your friend'); turn.fold('open'); sit();
  };
  $('invite').onclick = () => { wake(); kind = 'relay'; code = rand(8); history.replaceState(null, '', '?t=' + code); team.note = tr('Connecting…'); draw(); sit(); };
  $('copy').onclick = async () => {
    const done = t => { $('copy').textContent = t; setTimeout(() => { $('copy').textContent = label(); }, 1800); };
    try {
      if (touch && navigator.share) return await navigator.share({ title: 'Finte', text: kind === 'relay' ? tr('Fence with me.') : tr('Fence me.'), url: link() });
      await navigator.clipboard.writeText(link()); done(tr('Copied'));
    } catch (e) { if (e?.name === 'AbortError') return; if (team) return done(tr('See address bar')); const r = document.createRange(); r.selectNodeContents($('link')); getSelection().removeAllRanges(); getSelection().addRange(r); done(tr('Copy it here')); }
  };
  $('fight').onclick = () => { wake(); if (ws) return; say2('Connecting…'); sit(); };
  const touch = matchMedia('(pointer: coarse)').matches, label = () => touch && navigator.share ? tr('Send link') : tr('Copy link'), relabel = () => { $('copy').textContent = label(); if (said) say2(said); };
  relabel(); language.change(relabel);
  // Out of the room for good, without loading the page again, so the way back to the menu can be shown.
  function forget() {
    if (joined || window.net) send({ t: 'leave' });
    for (const t of [beat, retry, typing, opening, proof]) clearTimeout(t);
    if (ws) { ws.onclose = ws.onmessage = null; ws.close(); }
    ws = code = latest = window.net = null; key = ''; kind = 'duel'; n = tries = 0; ended = joined = amReady = wantsAgain = wantGo = back = false; mine = coming = null; proof = 0; theirKit = 'green';
    Object.assign(net, { note: '', them: '', locked: false, mates: false, hints: [], gone: false }); $('again').disabled = false; $('again').textContent = tr('Rematch');
    document.body.classList.remove('online', 'gone'); history.replaceState(null, '', location.pathname);
  }
  $('leave').onclick = () => {
    if (turn.on) return;
    forget(); team = null; delete document.body.dataset.lobby; document.body.classList.remove('team', 'room', 'pair');
    turn.close();
  };
  $('cancel').onclick = () => {
    if (turn.on) return;
    if (choosing && pickFrom) return turn.back();
    forget(); if (choosing || team || cup) turn.back(); else turn.fold();
  };
  $('third').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); sfx.pick(); lineup.third(b.dataset.id === '' ? null : +b.dataset.id); } };
  const tellNick = () => { clearTimeout(typing); if (joined && phase === 'start') send({ t: 'nick', nick: myNick }); };
  $('nick').value = myNick;
  $('nick').oninput = () => { myNick = cleanNick($('nick').value); keep('finte-nick', myNick); clearTimeout(typing); typing = setTimeout(tellNick, 300); };
  $('nick').onchange = () => { $('nick').value = myNick; tellNick(); };
  $('nick').onkeydown = e => { if (e.key === 'Enter') $('nick').blur(); };
  tellKit = () => send({ t: 'kit', kit: myKit });

  // Back from another app or on another network: do not wait for the next heartbeat to find out.
  const wakeUp = () => {
    if (document.hidden || !ws || ended && phase === 'end' || document.body.dataset.lobby === 'dead') return;
    if (ws.readyState === 1) prove(); else if (ws.readyState > 1) { tries = 0; back = true; connect(); }
  };
  document.addEventListener('visibilitychange', wakeUp); addEventListener('online', wakeUp); addEventListener('pageshow', wakeUp);

  if (code) {
    let mine = null; try { mine = sessionStorage.getItem('finte-' + code); } catch { }
    if (mine) { lobby('open'); say2('Connecting…'); sit(); } else { lobby('guest'); say2(kind === 'relay' ? 'Your friends are waiting' : 'Your friend is waiting'); }
  }
}
