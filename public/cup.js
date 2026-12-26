// Tournament: you and the five bots. Three rounds, everybody fences three of the other five, the best four go on to a semifinal. Its losers fence for third place, its winners for the title. Every bout is to five.
// The bots share out their habits anew for each tournament and keep them until its end, so what you learn about one early pays off when you meet again.
// The whole tournament is `who`, `habits` and the list of bouts; everything else is counted from them. It stays on the device until it is over.
const tournament = (() => {
  // Places in `who`, three bouts a round. With these pairs two wins are always enough for the best four, and without a win you are always out.
  const ROUNDS = [[[0, 1], [3, 4], [2, 5]], [[1, 2], [4, 5], [0, 3]], [[2, 0], [5, 3], [1, 4]]];
  const WORDS = ['one', 'two', 'three'], PLACES = ['', '', '', '', 'Fifth', 'Sixth'], YOU = -1;
  const nameOf = id => id === YOU ? 'You' : FENCERS[id].name, kitFor = id => id === YOU ? KITS[myKit] : against(KITS[myKit], KITS[FENCERS[id].kit]);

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
    const { who, habits, bouts } = data; // a bout: [stage, one, other, touches, touches]. Stages 0 to 2 are the rounds, 3 the semifinals, 4 the third place, 5 the final, 6 is over
    const at = n => bouts.filter(b => b[0] === n), winner = b => b[3] > b[4] ? b[1] : b[2], loser = b => b[3] > b[4] ? b[2] : b[1], of = (id, n) => at(n).find(b => b[1] === id || b[2] === id);
    const stage = () => bouts.length < 9 ? Math.floor(bouts.length / 3) : bouts.length < 11 ? 3 : bouts.length - 7;
    function table() {
      const rows = who.map(id => ({ id, wins: 0, hits: 0, got: 0 })), row = id => rows.find(r => r.id === id);
      for (const b of bouts) if (b[0] < 3) for (const [me, my, their] of [[b[1], b[3], b[4]], [b[2], b[4], b[3]]]) { const r = row(me); r.hits += my; r.got += their; r.wins += my > their; }
      return rows.sort((a, b) => b.wins - a.wins || (b.hits - b.got) - (a.hits - a.got) || b.hits - a.hits || who.indexOf(a.id) - who.indexOf(b.id));
    }
    function pairs(n) {
      if (n < 3) return ROUNDS[n].map(p => p.map(i => who[i]));
      if (n === 3) { const t = table().map(r => r.id); return [[t[0], t[3]], [t[1], t[2]]]; }
      return n < 6 ? [at(3).map(n === 4 ? loser : winner)] : [];
    }
    const next = () => { const p = pairs(stage()).find(p => p.includes(YOU)); return p ? p.find(id => id !== YOU) : null; };
    const store = () => { if (next() === null) try { localStorage.removeItem('finte-cup'); } catch { } else keep('finte-cup', JSON.stringify(data)); };
    function record([my, their]) { // your bout is over, and so are the others of this round
      const play = mine => { const n = stage(); for (const [a, b] of pairs(n)) bouts.push([n, a, b, ...mine && a === YOU ? [my, their] : mine && b === YOU ? [their, my] : simulate(habits, a, b)]); };
      play(true); goOn(); store();
    }
    function goOn() { while ((stage() === 4 || stage() === 5) && next() === null) { const n = stage(), [a, b] = pairs(n)[0]; bouts.push([n, a, b, ...simulate(habits, a, b)]); } } // the bout for third place or the final, without you
    goOn(); // saved before there was a bout for third place
    const last = id => bouts.findLast(b => b.includes(YOU, 1) && b.slice(1, 3).includes(id) && b.slice(1, 3).includes(YOU));

    // ---------- what the screen says ----------
    const order = () => [winner(at(5)[0]), loser(at(5)[0]), winner(at(4)[0]), loser(at(4)[0])]; // when it is over
    const kind = () => stage() === 6 ? order()[3] === YOU ? 'fourth' : 'podium' : next() === null ? 'out' : ['table', 'table', 'table', 'semi', 'third', 'final'][stage()];
    function words() {
      const n = stage(), foe = next(), t = table(), i = t.findIndex(r => r.id === YOU), me = t[i], k = kind();
      if (k === 'podium') {
        const n = order().indexOf(YOU), won = bouts.filter(b => winner(b) === YOU).length;
        return [['Champion', 'Second place', 'Third place'][n], n ? `${nameOf(order()[0])} takes the title.` : `Five bouts, ${WORDS[won - 1] || ['four', 'five'][won - 4]} wins.`];
      }
      if (k === 'fourth') return ['Fourth place', 'One bout short of a medal.'];
      if (k === 'out') { // how many more touches of your own would have done it
        const d = r => r.hits - r.got, four = t[3], more = d(four) - d(me) + (me.hits + d(four) - d(me) > four.hits ? 0 : 1);
        return ['Out', PLACES[i] + (me.wins < four.wins ? '. The top four go through.' : more === 1 ? '. One touch short.' : ', on touches.')];
      }
      if (k === 'table') return ['Round ' + WORDS[n], n === 0 ? 'Three bouts each. The top four go through.' : me.wins > 1 ? `You are through. ${nameOf(foe)} is next.` : me.wins ? `Beat ${nameOf(foe)} and you are through.` : n === 2 ? `Beat ${nameOf(foe)} or you are out.` : `Next: ${nameOf(foe)}.`];
      const b = last(foe), [my, their] = b ? b[1] === YOU ? [b[3], b[4]] : [b[4], b[3]] : [];
      return [k === 'semi' ? 'Semifinal' : k === 'third' ? 'Third place' : 'Final', b ? (my > their ? `You beat it ${my}–${their}` : `It beat you ${their}–${my}`) + ` in round ${WORDS[b[0]]}. Its habits are the same.` : k === 'semi' ? 'Two bouts to the title.' : `You have not met yet. One bout ${k === 'third' ? 'for the medal' : 'to the title'}.`];
    }
    const lamp = id => `<i style='background-image:${swatch(kitFor(id), 60, 42)}'></i>`;
    function show() {
      const el = $('cup'), k = kind(), t = table(); el.dataset.kind = k; el.setAttribute('aria-label', words().join('. '));
      const card = id => `<div class="card${id === YOU ? ' me' : ''}"><b style='background-image:${id === YOU ? portrait(KITS[myKit]) : portrait(kitFor(id))}'></b><span>${nameOf(id)}<small>Seed ${t.findIndex(r => r.id === id) + 1}</small></span></div>`;
      const pair = p => `<div class="pair${p.includes(YOU) ? ' on' : ''}">${[...p].sort((a, b) => (b === YOU) - (a === YOU)).map(card).join('')}</div>`;
      el.innerHTML = k === 'table' || k === 'out' ? `<table><tr><th></th><th></th><th></th><th>Wins</th><th>Touches</th><th>+/−</th></tr>${t.map((r, i) => `<tr class="${r.id === YOU ? 'me' : ''}${i > 3 ? ' low' : ''}"><td>${i + 1}</td><td>${lamp(r.id)}</td><td>${nameOf(r.id)}</td><td>${r.wins}</td><td>${r.hits}–${r.got}</td><td>${r.hits > r.got ? '+' : r.hits < r.got ? '−' : ''}${Math.abs(r.hits - r.got)}</td></tr>`).join('')}</table>`
        : k === 'semi' ? [...pairs(3)].sort((a, b) => b.includes(YOU) - a.includes(YOU)).map(pair).join('<div class="last">Final</div>') : '';
      document.body.classList.toggle('over', next() === null);
      $('bout').textContent = next() === null ? 'New tournament' : 'Fight'; $('cancel').textContent = 'Menu';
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
      if ((k === 'final' || k === 'third') && !wide) z = Math.min(z, (free - u * 5) / 400);
      poster.x = x; poster.base = base = Math.max(.12, z);
    }
    function draw() { // instead of the logo
      if (!bill) return; const { title, lines, s, y, u, left, edge } = bill, x = left ? edge : W / 2;
      ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = left ? 'left' : 'center';
      ctx.font = `400 ${s}px "Ehmcke Federfraktur"`; ctx.fillText(title, x, y);
      ctx.font = `700 ${u}px Archivo, "Helvetica Neue", Arial, sans-serif`; lines.forEach((l, i) => ctx.fillText(l, x + (left ? 2 : 0), y + u * (1.75 + i * 1.35)));
      const wide = W > H, z = poster.base; if (kind() === 'final' || kind() === 'third') for (const [id, d] of [[YOU, -1], [next(), 1]]) { // who they met on the way
        const b = of(id, 3), other = b[1] === id ? b[2] : b[1], fx = W / 2 + d * (GAP / 2 + (wide ? 150 : 0)) * z, fy = floor - (wide ? 250 * z : 400 * z + u * 2.4);
        ctx.textAlign = !wide ? 'center' : d < 0 ? 'right' : 'left'; ctx.font = `700 ${u * 1.3}px Archivo, sans-serif`; ctx.fillText(nameOf(id), fx, fy);
        ctx.font = `500 ${u * .9}px Archivo, sans-serif`; ctx.fillText(`${kind() === 'final' ? 'Beat' : 'Lost to'} ${nameOf(other).replace('The ', '')} ${Math.max(b[3], b[4])}–${Math.min(b[3], b[4])}`, fx, fy + u * 1.5);
      }
    }
    function figure(id, x, y, z, face, pose) {
      const p = { ...pose, hy: pose.hy + (calm ? 0 : Math.sin(clock * 2.2 + x) * 2.5) }, h = handOf(p), q = tipOf(p); ctx.save(); ctx.translate(x, y); ctx.scale(z * face, -z);
      ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(p.x + h[0], h[1]); ctx.lineTo(...q); ctx.stroke();
      drawFencer(ctx, p, { ...dress(kitFor(id), face), gap: INK }); ctx.restore();
    }
    function people() { // when it is over: the podium, or you on your knee
      if (kind() === 'out' || kind() === 'fourth') return figure(YOU, W / 2 + poster.x, floor, Math.min(poster.base * 1.1, (floor - 20) / 420), 1, POSES.kneel);
      if (kind() !== 'podium' || !bill) return;
      const bw = Math.min((W - 24) / 3.1, H * .3), free = floor - bill.top, z = Math.min(free * .72 / 610, bw / 250), h1 = Math.min(free - z * 610, bw * .72), n = Math.min(bw * .3, h1 * .5), u = Math.max(11, Math.min(bw * .105, 20)), r = Math.min(free * .5, 265 * z);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, floor); ctx.clip(); ctx.fillStyle = '#d6caff'; ctx.beginPath(); ctx.arc(W / 2, floor - h1 - 250 * z, r, 0, 7); ctx.fill(); // the light is behind them, so nobody sees a face
      ctx.fillStyle = ctx.strokeStyle = '#8d76dd'; ctx.lineCap = 'round'; ctx.lineWidth = 15 * z; const many = Math.ceil(W / 2 / (62 * z)) + 1;
      for (let i = -many; i <= many; i++) { const j = Math.abs(i * i * 7 + i), x = W / 2 + (i * 62 + j * 37 % 23) * z, y = floor - h1 * .9 - (130 - j * 53 % 34 + (calm ? 0 : Math.abs(Math.sin(clock * 4 + i * 1.3)) * 9)) * z, q = (24 + j * 29 % 9) * z;
        ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill(); ctx.fillRect(x - 38 * z, y + 26 * z, 76 * z, 110 * z); if (i % 2 === 0) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + s * 24 * z, y + 60 * z); ctx.lineTo(x + s * (34 + j % 9) * z, y - (52 + j % 31) * z); } ctx.stroke(); } }
      ctx.fillRect(0, floor - h1 * .9 - 35 * z, W, h1); ctx.restore();
      order().slice(0, 3).forEach((id, i) => {
        const x = W / 2 + [0, -1, 1][i] * bw * 1.03, h = h1 * [1, .86, .74][i], me = id === YOU, out = i === 2 ? 1 : -1, down = s => [[s * 72, 236], [s * 78, 182], [s * 96, 20]], breath = calm ? 0 : Math.sin(clock * 2.2 + i * 2) * 2; // out: the hand with the mask
        ctx.fillStyle = INK; ctx.fillRect(x - bw / 2, floor - h, bw, h + 1); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = me ? LILAC : i ? '#a9a3b8' : BONE;
        ctx.font = `700 ${u}px Archivo, sans-serif`; ctx.fillText(nameOf(id).replace('The ', ''), x, floor - u * .75);
        const size = Math.min(n, (h - u * 1.9) * .95); if (size > 12) { ctx.font = `400 ${size}px "Ehmcke Federfraktur"`; ctx.fillText(i + 1, x, floor - u * 2.1); }
        finale.facing(ctx, kitFor(id), x, floor - h, z, { bare: true, hair: hairOf(id), medal: i + 1, gap: INK, holds: [out, out * 20, -6, out * -.2], hands: { [out]: [[out * 84, 228], [out * 72, 176]], [-out]: i ? down(-out) : [[90, 338 + breath], [108, 400 + breath * 1.5], [150, 600 + breath * 2]] } });
      });
    }

    // ---------- after the last bouts ----------
    const hairOf = id => id + 1;
    let due = false; // the medals wait behind Continue
    const medals = () => ({ top: order().slice(0, 3).map(id => ({ kit: kitFor(id), hair: hairOf(id) })), mine: order().indexOf(YOU) }), podium = () => turn.close('cup', true);
    function film(first) { // your bout has just ended. first: it earned an order, which comes before the medals
      due = kind() === 'podium'; if (!due || calm || order()[2] === YOU) return; // after the bout for third place you read the result first, like after any other
      const won = order()[0] === YOU, foe = order()[won ? 1 : 0], who = { me: kitFor(YOU), foe: kitFor(foe), beaten: outside(foe), ...medals() };
      due = first; finale.play(first ? ['short'] : [won ? 'won' : 'lost', 'medals'], who, match.log.at(-1).moves, first ? null : podium);
    }
    function onward() { if (!due || calm) return turn.close('cup'); due = false; finale.play(['medals'], { me: kitFor(YOU), ...medals() }, null, podium); }

    function cast() { // for the way to the final: the one you beat last comes first
      const foe = next(); return { two: [YOU, foe].map(kitFor), names: [YOU, foe].map(nameOf), beaten: outside(foe) };
    }
    function outside(foe) { // the kits of the four who are not in your final
      const last = [YOU, foe].map(id => loser(of(id, 3))); return [...last, ...who.filter(id => id !== YOU && id !== foe && !last.includes(id))].map(kitFor);
    }

    // ---------- in and out ----------
    function open() {
      if (stage() === 3 || stage() === 5) entrance.load();
      if (stage() > 2) finale.load();
      document.body.dataset.lobby = 'cup'; document.body.classList.add('cup'); picked = true;
      fencers.forEach(f => { f.q = []; f.tw = { from: { ...f.shown || f.pose }, to: POSES.guard, t0: 0, dur: .3 }; }); duel.t = 0; duel.rest = 1; burst = null; bits = [];
      setLooks(); show(); measure(); $('bout').focus({ preventScroll: true });
    }
    function hide() { delete document.body.dataset.lobby; document.body.classList.remove('over'); $('cancel').textContent = 'Cancel'; $('cup').textContent = ''; } // the poster is gone
    return { habits, cast, film, onward, table, record, words, open, hide, layout, draw, people, store, next, bouts, get kind() { return kind(); }, get over() { return next() === null; } };
  }

  const valid = d => d && Array.isArray(d.who) && [...d.who].sort().join() === '-1,0,1,2,3,4' && Array.isArray(d.habits) && d.habits.length === 5 && d.habits.every(h => ['hit', 'scored', 'quiet'].every(s => h[s]?.every(m => MOVES.includes(m)))) && Array.isArray(d.bouts) && [0, 3, 6, 9, 11, 12].includes(d.bouts.length);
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
  $('onward').onclick = () => { wake(); cup.onward(); };
  $('leave').addEventListener('click', () => { if (!turn.on) stop(); }, true); // Menu after a bout. The tournament waits on the device
  return { enter, close, simulate, mixHabits, make };
})();
