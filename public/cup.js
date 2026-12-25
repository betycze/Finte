// Tournament: you and the five bots. Three rounds, everybody fences three of the other five, the best four go on to a semifinal and a final. Every bout is to five.
// The bots share out their habits anew for each tournament and keep them until its end, so what you learn about one early pays off when you meet again.
// The whole tournament is `who`, `habits` and the list of bouts; everything else is counted from them. It stays on the device until it is over.
const tournament = (() => {
  // Places in `who`, three bouts a round. With these pairs two wins are always enough for the best four, and without a win you are always out.
  const ROUNDS = [[[0, 1], [3, 4], [2, 5]], [[1, 2], [4, 5], [0, 3]], [[2, 0], [5, 3], [1, 4]]];
  const WORDS = ['one', 'two', 'three'], PLACES = ['', '', '', '', 'Fifth', 'Sixth'], YOU = -1;
  const nameOf = id => id === YOU ? tr('You') : tr(FENCERS[id].name), kitFor = id => id === YOU ? KITS[myKit] : against(KITS[myKit], KITS[FENCERS[id].kit]);

  // Each situation is dealt out separately. Nobody may answer two situations with the same move, or one look would be enough.
  function mixHabits() {
    for (;;) {
      const cols = ['hit', 'scored', 'quiet'].map(s => [s, shuffle(FOES.map(f => f[s]))]), all = FOES.map((_, i) => Object.fromEntries(cols.map(([s, list]) => [s, list[i]])));
      if (all.every(h => new Set(Object.values(h).map(m => m[0])).size === 3)) return all;
    }
  }
  function simulate(habits, a, b) { // two bots, out of sight
    let s = newMatch();
    while (s.winner < 0) s = resolve(s, [botMove(habits[a], s, 0, legal(s, 0)), botMove(habits[b], s, 1, legal(s, 1))]).state;
    return s.score;
  }

  function make(data) {
    const { who, habits, bouts } = data; // a bout: [stage, one, other, touches, touches]. Stages 0 to 2 are the rounds, 3 the semifinals, 4 the final
    const at = n => bouts.filter(b => b[0] === n), winner = b => b[3] > b[4] ? b[1] : b[2], of = (id, n) => at(n).find(b => b[1] === id || b[2] === id);
    const stage = () => bouts.length < 9 ? Math.floor(bouts.length / 3) : bouts.length < 11 ? 3 : bouts.length < 12 ? 4 : 5;
    function table() {
      const rows = who.map(id => ({ id, wins: 0, hits: 0, got: 0 })), row = id => rows.find(r => r.id === id);
      for (const b of bouts) if (b[0] < 3) for (const [me, my, their] of [[b[1], b[3], b[4]], [b[2], b[4], b[3]]]) { const r = row(me); r.hits += my; r.got += their; r.wins += my > their; }
      return rows.sort((a, b) => b.wins - a.wins || (b.hits - b.got) - (a.hits - a.got) || b.hits - a.hits || who.indexOf(a.id) - who.indexOf(b.id));
    }
    function pairs(n) {
      if (n < 3) return ROUNDS[n].map(p => p.map(i => who[i]));
      if (n === 3) { const t = table().map(r => r.id); return [[t[0], t[3]], [t[1], t[2]]]; }
      return n === 4 ? [at(3).map(winner)] : [];
    }
    const next = () => { const p = pairs(stage()).find(p => p.includes(YOU)); return p ? p.find(id => id !== YOU) : null; };
    const store = () => { if (next() === null) try { localStorage.removeItem('finte-cup'); } catch { } else keep('finte-cup', JSON.stringify(data)); };
    function record([my, their]) { // your bout is over, and so are the others of this round
      const play = mine => { const n = stage(); for (const [a, b] of pairs(n)) bouts.push([n, a, b, ...mine && a === YOU ? [my, their] : mine && b === YOU ? [their, my] : simulate(habits, a, b)]); };
      play(true); if (stage() === 4 && next() === null) play(); // the final goes on without you, so there is a winner for the podium
      store();
    }
    const last = id => bouts.findLast(b => b.includes(YOU, 1) && b.slice(1, 3).includes(id) && b.slice(1, 3).includes(YOU));

    // ---------- what the screen says ----------
    const kind = () => stage() === 5 ? 'podium' : next() === null ? 'out' : ['table', 'table', 'table', 'semi', 'final'][stage()];
    function words() {
      const n = stage(), foe = next(), t = table(), i = t.findIndex(r => r.id === YOU), me = t[i], k = kind();
      if (k === 'podium') {
        const final = at(4)[0], fought = bouts.filter(b => b[1] === YOU || b[2] === YOU), won = fought.filter(b => winner(b) === YOU).length;
        return [winner(final) === YOU ? tr('Champion') : of(YOU, 4) ? tr('Second') : tr('Third'), winner(final) === YOU ? tr(`Five bouts, ${won === 5 ? 'five' : won === 4 ? 'four' : 'three'} wins.`) : tr('{name} takes the title.', { name: nameOf(winner(final)) })];
      }
      if (k === 'out') { // how many more touches of your own would have done it
        const d = r => r.hits - r.got, four = t[3], more = d(four) - d(me) + (me.hits + d(four) - d(me) > four.hits ? 0 : 1);
        return [tr('Out'), tr(PLACES[i] + (me.wins < four.wins ? '. The top four go through.' : more === 1 ? '. One touch short.' : ', on touches.'))];
      }
      if (k === 'table') return [tr('Round ' + WORDS[n]), tr(n === 0 ? 'Three bouts each. The top four go through.' : me.wins > 1 ? 'You are through. {name} is next.' : me.wins ? 'Beat {name} and you are through.' : n === 2 ? 'Beat {name} or you are out.' : 'Next: {name}.', { name: nameOf(foe) })];
      const b = last(foe), [my, their] = b ? b[1] === YOU ? [b[3], b[4]] : [b[4], b[3]] : [];
      return [k === 'semi' ? tr('Semifinal') : tr('Final'), b ? tr(`${my > their ? 'You beat it' : 'It beat you'} {score} in round ${WORDS[b[0]]}. Its habits are the same.`, { score: `${Math.max(my, their)}–${Math.min(my, their)}` }) : k === 'semi' ? tr('Two bouts to the title.') : tr('You have not met yet. One bout to the title.')];
    }
    const lamp = id => `<i style='background-image:${swatch(kitFor(id), 60, 42)}'></i>`;
    function show() {
      const el = $('cup'), k = kind(), t = table(); el.dataset.kind = k; el.setAttribute('aria-label', words().join('. '));
      const card = id => `<div class="card${id === YOU ? ' me' : ''}"><b style='background-image:${id === YOU ? portrait(KITS[myKit]) : portrait(kitFor(id))}'></b><span>${nameOf(id)}<small>${tr('Seed {n}', { n: t.findIndex(r => r.id === id) + 1 })}</small></span></div>`;
      const pair = p => `<div class="pair${p.includes(YOU) ? ' on' : ''}">${[...p].sort((a, b) => (b === YOU) - (a === YOU)).map(card).join('')}</div>`;
      el.innerHTML = k === 'table' || k === 'out' ? `<table><tr><th></th><th></th><th></th><th>${tr('Wins')}</th><th>${tr('Touches')}</th><th>+/−</th></tr>${t.map((r, i) => `<tr class="${r.id === YOU ? 'me' : ''}${i > 3 ? ' low' : ''}"><td>${i + 1}</td><td>${lamp(r.id)}</td><td>${nameOf(r.id)}</td><td>${r.wins}</td><td>${r.hits}–${r.got}</td><td>${r.hits > r.got ? '+' : r.hits < r.got ? '−' : ''}${Math.abs(r.hits - r.got)}</td></tr>`).join('')}</table>`
        : k === 'semi' ? [...pairs(3)].sort((a, b) => b.includes(YOU) - a.includes(YOU)).map(pair).join(`<div class="last">${tr('Final')}</div>`) : '';
      document.body.classList.toggle('over', next() === null);
      $('bout').textContent = next() === null ? tr('New tournament') : tr('Fight'); $('cancel').textContent = tr('Menu');
    }

    // ---------- the poster ----------
    let bill = null; // sizes of the title and the podium
    function layout() {
      const wide = W > H, k = kind(), el = $('cup'), small = H < 480, edge = Math.max(16, W * .04), [title, line] = words();
      const s = wide ? Math.min(H * .112, W * .062) : Math.min(W * .15, H * .078), y = wide ? Math.max(s * .95, H * .132) : Math.max(48 + s * .62, H * .116), u = wide ? Math.max(small ? 14 : 16, s * .27) : Math.max(14, Math.min(18, s * .3));
      ctx.font = `700 ${u}px Archivo, "Helvetica Neue", Arial, sans-serif`;
      const left = wide && (k === 'table' || k === 'out'), room = left ? W * .5 : W - 24, lines = ctx.measureText(line).width > room && line.includes('. ') ? line.split(/(?<=\.) /) : [line];
      const top = y + u * (1.75 + (lines.length - 1) * 1.35) + (small ? 6 : wide ? u * .9 : 12), free = floor - top; bill = { title, lines, s, y, u, left, edge, top };
      let x = 0, z = Math.min(H * .42 / 380, W / 1000), low = top; // where the fencers stand and how big they are
      if (left) {
        const rh = Math.min(66, (free - (small ? 8 : 22)) / 7.1), w = Math.min(W * .5, rh * 14.5); el.style.cssText = `left:${edge}px;top:${top}px;width:${w}px;--rh:${rh}px`;
        x = (edge + w + W) / 2 - W / 2; z = Math.min(z, (W - edge - w - 12) / 890);
      } else if (k === 'table' || k === 'out') {
        const rh = Math.min(42, (free - Math.max(96, H * .16)) / 7.1), w = Math.min(W - 24, 520); el.style.cssText = `left:${(W - w) / 2}px;top:${top}px;width:${w}px;--rh:${rh}px`; low = top + rh * 7.1;
      } else if (k === 'semi') {
        if (wide) { const ch = Math.min(96, (free - 30) / (small ? 3.1 : 2.5)), w = Math.min(W - 2 * edge, ch * 15); el.style.cssText = `left:${(W - w) / 2}px;top:${top}px;width:${w}px;--ch:${ch}px`; low = top + ch * 1.9; z = Math.min(z, (W - 2 * ch * 3.5 - 2 * edge) / 800); }
        else { const ch = Math.min(60, (free - Math.max(96, H * .16)) / 4.7), w = Math.min(W - 24, 480); el.style.cssText = `left:${(W - w) / 2}px;top:${top}px;width:${w}px;--ch:${ch}px`; low = top + ch * 4.7; }
      } else el.style.cssText = 'display:none';
      if (!wide || k === 'semi') z = Math.min(z, (floor - low - 6) / 400, W / 860); else if (!left) z = Math.min(z, (free - 4) / 400);
      if (k === 'final' && !wide) z = Math.min(z, (free - u * 5) / 400);
      poster.x = x; poster.base = base = Math.max(.12, z);
    }
    function draw() { // instead of the logo
      if (!bill) return; const { title, lines, s, y, u, left, edge } = bill, x = left ? edge : W / 2;
      ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = left ? 'left' : 'center';
      fitFont(title, s, left ? W * .6 : W - 24, true); ctx.fillText(title, x, y);
      ctx.font = `700 ${u}px Archivo, "Helvetica Neue", Arial, sans-serif`; lines.forEach((l, i) => ctx.fillText(l, x + (left ? 2 : 0), y + u * (1.75 + i * 1.35)));
      const wide = W > H, z = poster.base; if (kind() === 'final') for (const [id, d] of [[YOU, -1], [next(), 1]]) { // who they beat on the way
        const b = of(id, 3), other = b[1] === id ? b[2] : b[1], fx = W / 2 + d * (GAP / 2 + (wide ? 150 : 0)) * z, fy = floor - (wide ? 250 * z : 400 * z + u * 2.4);
        ctx.textAlign = !wide ? 'center' : d < 0 ? 'right' : 'left'; ctx.font = `700 ${u * 1.3}px Archivo, sans-serif`; ctx.fillText(nameOf(id), fx, fy);
        ctx.font = `500 ${u * .9}px Archivo, sans-serif`; ctx.fillText(tr('Beat {name} {score}', { name: nameOf(other), score: `${Math.max(b[3], b[4])}–${Math.min(b[3], b[4])}` }), fx, fy + u * 1.5);
      }
    }
    function figure(id, x, y, z, face, pose) {
      const p = { ...pose, hy: pose.hy + (calm ? 0 : Math.sin(clock * 2.2 + x) * 2.5) }, h = handOf(p), q = tipOf(p); ctx.save(); ctx.translate(x, y); ctx.scale(z * face, -z);
      ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(p.x + h[0], h[1]); ctx.lineTo(...q); ctx.stroke();
      drawFencer(ctx, p, { ...dress(kitFor(id), face), gap: INK }); ctx.restore();
    }
    const PROUD = { ...POSES.salute, ax: 70, ay: 60, bl: 80 };
    function people() { // when it is over: the podium, or you on your knee
      if (kind() === 'out') return figure(YOU, W / 2 + poster.x, floor, Math.min(poster.base * 1.1, (floor - 20) / 420), 1, POSES.kneel);
      if (kind() !== 'podium' || !bill) return;
      const final = at(4)[0], first = winner(final), second = first === final[1] ? final[2] : final[1], thirds = at(3).map(b => winner(b) === b[1] ? b[2] : b[1]).sort((a, b) => (b === YOU) - (a === YOU));
      const bw = Math.min((W - 24) / 4.1, H * .3), free = floor - bill.top, z = Math.min(free * .72 / 590, bw / 270), h1 = Math.min(free - z * 590, bw * .72), n = Math.min(bw * .3, h1 * .5), u = Math.max(11, Math.min(bw * .105, 20));
      [[thirds[0], 3], [first, 1], [second, 2], [thirds[1], 3]].forEach(([id, place], i) => {
        const x = W / 2 + (i - 1.5) * bw * 1.03, h = h1 * [0, 1, .86, .74][place], me = id === YOU;
        ctx.fillStyle = INK; ctx.fillRect(x - bw / 2, floor - h, bw, h + 1); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = me ? LILAC : place === 1 ? BONE : '#a9a3b8';
        ctx.font = `700 ${u}px Archivo, sans-serif`; ctx.fillText(id === YOU ? tr('You') : tr(FENCERS[id].name.slice(4)), x, floor - u * .75);
        const size = Math.min(n, (h - u * 1.9) * .95); if (size > 12) { ctx.font = `400 ${size}px "Ehmcke Federfraktur"`; ctx.fillText(place, x, floor - u * 2.1); }
        figure(id, x, floor - h, z * (place === 1 ? 1 : .93), i < 2 ? 1 : -1, place === 1 ? PROUD : POSES.salute);
      });
    }

    function cast() { // for the way to the final: the one you beat last comes first
      const foe = next(), out = id => { const b = of(id, 3); return b[1] === id ? b[2] : b[1]; }, last = [out(YOU), out(foe)];
      return { two: [YOU, foe].map(kitFor), names: [YOU, foe].map(nameOf), beaten: [...last, ...who.filter(id => id !== YOU && id !== foe && !last.includes(id))].map(kitFor) };
    }

    // ---------- in and out ----------
    function open() {
      if (stage() === 3 || stage() === 4) entrance.load();
      document.body.dataset.lobby = 'cup'; document.body.classList.add('cup'); picked = true;
      fencers.forEach(f => { f.q = []; f.tw = { from: { ...f.shown || f.pose }, to: POSES.guard, t0: 0, dur: .3 }; }); duel.t = 0; duel.rest = 1; burst = null; bits = [];
      setLooks(); show(); measure(); $('bout').focus({ preventScroll: true });
    }
    function hide() { delete document.body.dataset.lobby; document.body.classList.remove('over'); $('cancel').textContent = tr('Cancel'); $('cup').textContent = ''; } // the poster is gone
    return { habits, cast, table, record, words, open, hide, layout, draw, people, store, next, bouts, get kind() { return kind(); }, get over() { return next() === null; } };
  }

  const valid = d => d && Array.isArray(d.who) && [...d.who].sort().join() === '-1,0,1,2,3,4' && Array.isArray(d.habits) && d.habits.length === 5 && d.habits.every(h => ['hit', 'scored', 'quiet'].every(s => h[s]?.every(m => MOVES.includes(m)))) && Array.isArray(d.bouts) && [0, 3, 6, 9, 11].includes(d.bouts.length);
  function saved() { try { const d = JSON.parse(localStorage.getItem('finte-cup')); return valid(d) ? make(d) : null; } catch { return null; } }
  const fresh = () => make({ who: shuffle([YOU, 0, 1, 2, 3, 4]), habits: mixHabits(), bouts: [] });
  function enter() { const c = saved(); return c && !c.over ? c : fresh(); }
  function stop() { if (!cup) return; cup.hide(); cup = null; poster.x = 0; document.body.classList.remove('cup'); }
  function close() { // back to the logo
    stop(); duel.t = 0; duel.by = 1; duel.hit = true; fencers.forEach(f => { f.q = []; f.tw = null; f.pose = { ...POSES.guard }; }); setLooks(); measure();
  }

  function ringside() { // behind the film of the way to the final. They have saluted there, so the clock starts when it is gone
    poster.on = false; cup.hide(); start(true); say('', '');
    fencers.forEach(f => { f.q = []; f.pose = { ...POSES.guard }; f.tw = null; }); greeting = [[.9, newRound]];
  }
  $('tourney').onclick = () => { wake(); turn.cup(); };
  $('bout').onclick = () => {
    if (turn.on) return; wake();
    if (cup.over) { cup = fresh(); cup.open(); return turn.deal(); }
    foe = cup.next(); if (cup.kind === 'final' && !calm) return entrance.play(cup.cast(), ringside); start(true);
  };
  $('onward').onclick = () => { wake(); turn.close('cup'); };
  $('leave').addEventListener('click', () => { if (!turn.on) stop(); }, true); // Menu after a bout. The tournament waits on the device
  return { enter, close, simulate, mixHabits, make };
})();
