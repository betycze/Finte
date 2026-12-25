// Plays team relays against a running `npx wrangler dev --port 8799` and checks the server. Run: node test/relay.mjs
import assert from 'node:assert';
import rules from '../public/rules.js';
const { legal, resolve } = rules, BASE = process.env.BASE || 'http://localhost:8799';
const id = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = a => a[Math.random() * a.length | 0];
function join(code, key = id(24), nick = '', kit = '') {
  const c = { key, all: [], room: null, last: null };
  c.connect = () => {
    const ws = c.ws = new WebSocket(`${BASE.replace('http', 'ws')}/api/relay/${code}?k=${key}&c=${kit}&n=${encodeURIComponent(nick)}`, { headers: { origin: BASE } });
    ws.onmessage = e => { const m = JSON.parse(e.data); m.at = Date.now(); c.all.push(m); if (m.t === 'room') c.room = m; if (m.r) c.r = m.r; if (m.state) c.last = m; c.on?.(m); };
    ws.onclose = e => { c.closed = e.code; if (e.code === 4002) c.connect(); };
  };
  c.send = m => c.ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  c.until = async (f, ms = 6000) => { const end = Date.now() + ms; for (;;) { const m = c.all.find(f); if (m) return m; if (Date.now() > end) throw Error('timeout ' + f + JSON.stringify(c.all.slice(-3))); await sleep(5); } };
  c.when = async (f, ms = 6000) => { const end = Date.now() + ms; while (!f()) { if (Date.now() > end) throw Error('timeout ' + f + JSON.stringify(c.all.slice(-3))); await sleep(5); } };
  c.me = () => c.r.us.findIndex(m => m.you);
  c.fencing = () => c.r.us[c.r.bout].you;
  c.connect(); return c;
}
// Plays by itself: picks or calls at random, and is always ready for more.
const auto = c => { c.on = m => {
  if (m.t === 'start') c.send({ t: 'ready', n: m.n });
  if (m.t === 'round') { const mate = m.r.us[m.r.bout]; c.sent = null; if (mate.you || Math.random() < .5) c.send({ t: 'pick', n: m.n, move: c.sent = rnd(legal(m.state, 0)) }); }
  if (m.t === 'reveal' || m.t === 'wait') c.send({ t: 'ready', n: m.n });
}; return c; };
const bye = (...c) => c.forEach(x => x.ws.close());

const tests = {
  async 'four people, two bots: a full match, both sides agree, nothing leaks'() {
    const code = id(8), p = []; for (let i = 0; i < 4; i++) { p.push(join(code)); await p[i].when(() => p[i].room); }
    await p[0].when(() => p[0].room.people === 4); assert.equal(p[3].r.them.filter(m => !m.bot).length, 3); // three on one team, the fourth on the other
    const secret = p[0].r.us.map(m => m.id).join(); p[0].send({ t: 'place', k: (p[0].me() + 1) % 3 }); await p[0].when(() => p[0].r.us.map(m => m.id).join() !== secret);
    for (const m of p[3].all) if (m.t === 'room') { const ids = m.r.them.map(x => x.id); assert.deepEqual(ids, [...ids].sort()); assert.equal(m.r.them.some(x => x.you), false); }
    const order = p[0].r.us.map(m => m.id); p.forEach(auto); p.forEach(c => c.send({ t: 'go', on: true }));
    const st = await p[3].until(m => m.t === 'start'); assert.deepEqual(st.r.them.map(m => m.id), order);
    const over = c => c.all.find(m => m.t === 'reveal' && Math.max(...m.state.score) === 15);
    await p[0].when(() => p.every(over), 60000);
    const A = p[0].all.filter(m => m.t === 'reveal'), B = p[3].all.filter(m => m.t === 'reveal'); assert.equal(A.length, B.length);
    let score = [0, 0], gate = 5;
    A.forEach((a, i) => {
      const b = B[i], ra = p[0].all.find(m => m.t === 'round' && m.n === a.n); assert.deepEqual(a.moves, [...b.moves].reverse()); assert.deepEqual(a.state.score, [...b.state.score].reverse());
      assert.equal(ra.state.target, gate); assert.deepEqual(ra.state.score, score); assert.deepEqual(resolve(ra.state, a.moves).state.score, a.state.score);
      score = a.state.score; if (Math.max(...score) === gate) gate += 5;
    });
    assert.equal(gate, 20);
    for (const c of p) for (const m of c.all) { // before a reveal only: that a side is ready, and advice to its own fencer
      if (m.t === 'locked') assert.deepEqual(Object.keys(m).sort(), ['at', 'n', 'side', 't']);
      if (m.t === 'call') { const r = c.all.find(x => x.t === 'round' && x.n === m.n); assert.ok(r.r.us[r.r.bout].you && r.r.us.some(x => x.id === m.id)); }
      if (m.t === 'round') { assert.equal(m.picked, null); if (!m.r.us[m.r.bout].you) assert.deepEqual(m.hints, []); m.hints.forEach(h => assert.ok(m.r.us.find(x => x.id === h.id).bot)); }
    }
    assert.ok(p.slice(0, 3).some(c => c.all.some(m => m.t === 'call')));
    p[1].send({ t: 'again' }); const back = p[2]; back.room = null; await back.when(() => back.room); assert.equal(back.room.ready, 0); bye(...p);
  },
  async 'a bot fences alone: a call for it is ignored and nobody waits for one'() {
    const c = join(id(8)); await c.when(() => c.room); c.send({ t: 'place', k: 2 }); await c.when(() => c.me() === 2); c.send({ t: 'third', id: 0 }); c.send({ t: 'go', on: true });
    const s = await c.until(m => m.t === 'start'); assert.equal(s.r.us.filter(m => m.you).length, 1); c.send({ t: 'ready', n: s.n });
    for (let n = s.n, k = 0; k < 3; k++) {
      const r = await c.until(m => m.t === 'round' && m.n > n); assert.equal(r.span, .5); n = r.n; c.send({ t: 'pick', n, move: rnd(legal(r.state, 0)) });
      const v = await c.until(m => m.t === 'reveal' && m.n === n); assert.ok(v.at - r.at > 400 && v.at - r.at < 1500); assert.ok(!v.moves.includes('none')); c.send({ t: 'ready', n });
    }
    assert.ok(!c.all.some(m => m.t === 'locked' || m.t === 'call')); bye(c);
  },
  async 'two friends: one takes the third bout, both set the order, nicks are clean'() {
    const code = id(8), a = join(code, id(24), ' Rad<b>ek '); await a.when(() => a.room); const b = join(code, id(24), 'Max'); await a.when(() => a.room.people === 2); await b.when(() => b.room);
    const names = c => c.r.us.map(m => m.name).join(), seat = c => c.r.us.find(m => m.you && !m.twice).id, B = seat(b), at = c => c.r.us.findIndex(m => m.id === B);
    assert.ok(names(b).includes('Radbek') && names(b).includes('Max')); assert.equal(b.r.us.concat(b.r.them).filter(m => m.name === 'Max').length, 1);
    a.send({ t: 'third', id: 5 }); a.send({ t: 'third', id: 'x' }); a.send({ t: 'third', id: seat(a) }); await b.when(() => b.r.us.filter(m => m.name === 'Radbek').length === 2); assert.equal(a.r.us.filter(m => m.you).length, 2);
    const seen = new Set([at(a)]); for (let k = 0; k < 2; k++) { const o = at(a); a.send({ t: 'place', k: o }); await a.when(() => at(a) !== o); seen.add(at(a)); } assert.equal(seen.size, 3); // every order
    b.send({ t: 'place', k: 1 }); await a.when(() => at(a) === 1); b.send({ t: 'nick', nick: 'Dana' }); await a.when(() => names(a) === 'Radbek,Dana,Radbek');
    auto(a); auto(b); a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true }); await a.when(() => a.all.some(m => m.t === 'reveal' && Math.max(...m.state.score) === 15), 60000);
    for (const c of [a, b]) for (const m of c.all) if (m.t === 'round') { assert.equal(m.r.us[m.r.bout].you, (m.r.bout === 1) === (c === b)); assert.equal(m.span, 3); assert.deepEqual(m.hints, []); }
    const bad = a.all.filter(m => m.t === 'reveal' && m.moves[0] === 'none'); assert.equal(bad.length, 0);
    a.send({ t: 'again' }); a.room = null; await a.when(() => a.room); const x = join(code); await x.when(() => x.room); await a.when(() => a.r.us.filter(m => !m.bot).length === 3); assert.equal(a.r.us.filter(m => m.you).length, 1); // a third friend gets that place
    bye(a, b, x);
  },
  async 'the one with two bouts leaves: bots take both, and gives them back on return'() {
    const code = id(8), a = auto(join(code)); await a.when(() => a.room); const b = auto(join(code)); await b.when(() => b.room && b.room.people === 2); const A = a.r.us.find(m => m.you).id;
    b.send({ t: 'third', id: A }); await a.when(() => a.r.us.filter(m => m.you).length === 2); a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true }); await b.until(m => m.t === 'round');
    a.ws.close(); await b.when(() => b.r.us.filter(m => m.bot).length === 2); a.connect(); await b.when(() => b.r.us.every(m => !m.bot)); assert.equal(b.r.us.filter(m => m.you).length, 1); bye(a, b);
  },
  async 'cheating is ignored, no pick is a hesitation'() {
    const c = join(id(8)); await c.when(() => c.room); c.send({ t: 'place', k: 0 }); await c.when(() => c.me() === 0); c.send({ t: 'go', on: true });
    const s = await c.until(m => m.t === 'start'); c.send({ t: 'ready', n: s.n }); const r = await c.until(m => m.t === 'round'); assert.equal(r.hints.length, 2); c.send({ t: 'seen', n: r.n });
    for (const m of ['x', '[]', 'null', { t: 'pick', n: r.n + 1, move: 'lunge' }, { t: 'pick', n: r.n, move: 'win' }, { t: 'place', k: 1 }, { t: 'cross' }, { t: 'again' }, { t: 'go', on: true }, 'y'.repeat(900)]) c.send(m);
    const v = await c.until(m => m.t === 'reveal'); assert.equal(v.moves[0], 'none'); assert.ok(v.at - r.at > 3500); bye(c);
  },
  async 'a friend crosses to the other team, a late friend takes a bot, leaving gives the place to a bot'() {
    const code = id(8), a = join(code); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); assert.equal(b.r.us.filter(m => !m.bot).length, 2);
    b.all.length = 0; b.send({ t: 'cross' }); await b.when(() => b.room && b.r.them.some(m => !m.bot)); assert.equal(b.r.us.filter(m => !m.bot).length, 1);
    await a.when(() => a.room.people === 2); auto(a); auto(b); a.send({ t: 'go', on: true }); await sleep(200); assert.ok(!a.all.some(m => m.t === 'start')); b.send({ t: 'go', on: true });
    await a.until(m => m.t === 'round'); const c = auto(join(code)); const first = await c.until(m => m.t === 'round' || m.t === 'wait'); assert.equal(first.r.us.filter(m => m.bot).length, 1);
    await a.when(() => a.r.us.filter(m => !m.bot).length === 2); c.send({ t: 'leave' }); await a.when(() => a.r.us.filter(m => !m.bot).length === 1);
    const n = a.last.n; await a.until(m => m.t === 'reveal' && m.n > n + 1, 12000); // it goes on
    b.ws.close(); await a.when(() => a.r.them.every(m => m.bot)); b.connect(); await a.when(() => a.r.them.some(m => !m.bot)); bye(a, b);
  },
  async 'a team wears one jacket, the first one in brings it, anyone in it changes it, the others see it'() {
    const code = id(8), a = join(code, id(24), '', 'cz'); await a.when(() => a.room); assert.deepEqual(a.r.kits, ['cz', '']);
    const b = join(code, id(24), '', 'se'); await b.when(() => b.room); assert.deepEqual(b.r.kits, ['cz', '']);
    b.send({ t: 'kit', kit: 'jp' }); await a.when(() => a.r.kits[0] === 'jp'); for (const kit of ['<b>', '', 7, null]) b.send({ t: 'kit', kit });
    b.send({ t: 'cross' }); await b.when(() => b.r.kits.join() === 'se,jp'); await a.when(() => a.r.kits.join() === 'jp,se'); // alone there, so their own
    a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true }); const s = await b.until(m => m.t === 'start'); assert.deepEqual(s.r.kits, ['se', 'jp']);
    b.send({ t: 'kit', kit: 'us' }); a.ws.close(); await b.when(() => b.r.them.every(m => m.bot)); assert.deepEqual(b.r.kits, ['se', 'jp']); bye(b);
  },
  async 'a lost connection does not lose the turn: back in time you still pick, away for good a bot does it'() {
    const code = id(8), a = join(code); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); b.send({ t: 'cross' }); await b.when(() => b.r?.them.some(m => !m.bot) && b.r.us.filter(m => !m.bot).length === 1);
    for (const c of [a, b]) { c.send({ t: 'place', k: 0 }); await c.when(() => c.me() === 0); c.send({ t: 'go', on: true }); }
    const s = await a.until(m => m.t === 'start'); for (const c of [a, b]) c.send({ t: 'ready', n: s.n });
    const r = await a.until(m => m.t === 'round'), rb = await b.until(m => m.t === 'round'); b.send({ t: 'pick', n: r.n, move: 'parry' }); await sleep(100); a.ws.close(); await sleep(700); assert.ok(!b.all.some(m => m.t === 'reveal'));
    a.all.length = 0; a.connect(); const again = await a.until(m => m.t === 'round'); assert.equal(again.n, r.n); assert.ok(again.ms === 3000 && again.r.us[0].you); a.send({ t: 'pick', n: r.n, move: 'feint' });
    const v = await a.until(m => m.t === 'reveal'); assert.deepEqual(v.moves, ['feint', 'parry']); for (const c of [a, b]) c.send({ t: 'ready', n: r.n });
    const r2 = await b.until(m => m.t === 'round' && m.n > r.n); b.send({ t: 'pick', n: r2.n, move: 'parry' }); await sleep(100); a.ws.close(); const v2 = await b.until(m => m.t === 'reveal' && m.n === r2.n); assert.ok(v2.at - r2.at > 3000); assert.notEqual(v2.moves[1], 'none'); bye(b);
  },
  async 'Ready waits a while for a friend who lost the connection'() {
    const code = id(8), a = join(code); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); a.send({ t: 'go', on: true }); await a.when(() => a.room.ready === 1);
    b.ws.close(); await a.when(() => a.room.people === 1); await sleep(1000); assert.ok(!a.all.some(m => m.t === 'start')); b.connect(); await a.when(() => a.room.people === 2); b.ws.close();
    const t = Date.now(); await a.until(m => m.t === 'start', 10000); assert.ok(Date.now() - t > 7000); bye(a);
  },
  async 'a fencer whose screen shows the exchange late gets the whole time'() {
    const code = id(8), a = join(code); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); b.room = null; b.send({ t: 'cross' }); await b.when(() => b.room);
    for (const c of [a, b]) { c.send({ t: 'place', k: 0 }); await c.when(() => c.me() === 0); } a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true });
    for (const c of [a, b]) c.send({ t: 'ready', n: (await c.until(m => m.t === 'start')).n });
    const r = await a.until(m => m.t === 'round'); await b.until(m => m.t === 'round'); a.send({ t: 'seen', n: r.n }); a.send({ t: 'pick', n: r.n, move: 'lunge' }); await sleep(5000); b.send({ t: 'seen', n: r.n });
    const t = await b.until(m => m.t === 'time'), u = await a.until(m => m.t === 'time'); assert.deepEqual([t.ms, t.picked, t.locked, u.picked], [3000, null, true, 'lunge']); assert.ok(!JSON.stringify(t).includes('lunge'));
    await sleep(2800); b.send({ t: 'pick', n: r.n, move: 'parry' }); assert.deepEqual((await a.until(m => m.t === 'reveal')).moves, ['lunge', 'parry']); bye(a, b);
  },
  async 'someone who only watches does not hold up the fencers'() {
    const code = id(8), a = auto(join(code)); await a.when(() => a.room); const b = join(code); await b.when(() => b.room);
    a.send({ t: 'place', k: 0 }); await a.when(() => a.me() === 0); b.on = m => { if (m.t === 'start') b.send({ t: 'ready', n: m.n }); }; a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true });
    const v = await a.until(m => m.t === 'reveal', 11000), r = await a.until(m => m.t === 'round' && m.n > v.n); assert.ok(r.at - v.at < 1000, r.at - v.at); bye(a, b);
  },
  async 'back on their own turn after a bot stepped in, they fence it themselves'() {
    const code = id(8), a = auto(join(code)); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); b.room = null; b.send({ t: 'cross' }); await b.when(() => b.room);
    for (const c of [a, b]) { c.send({ t: 'place', k: 0 }); await c.when(() => c.me() === 0); } b.on = m => { if (m.t === 'start') setTimeout(() => b.ws.close(), 200); }; a.on = m => { if (m.t === 'start') setTimeout(() => a.send({ t: 'ready', n: m.n }), 600); };
    a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true }); const r = await a.until(m => m.t === 'round', 11000); assert.ok(r.r.them[0].bot); b.on = null; b.connect();
    const q = await b.until(m => m.t === 'round'); assert.deepEqual([q.n, q.ms, q.r.us[0].you], [r.n, 3000, true]); a.send({ t: 'pick', n: r.n, move: 'lunge' }); await sleep(800); b.send({ t: 'pick', n: r.n, move: 'parry' });
    assert.deepEqual((await a.until(m => m.t === 'reveal')).moves, ['lunge', 'parry']); bye(a, b);
  },
  async 'a sleeping screen is waited for once'() {
    const code = id(8), a = auto(join(code)); await a.when(() => a.room); const b = join(code); await b.when(() => b.room); a.send({ t: 'go', on: true }); b.send({ t: 'go', on: true });
    const r = await a.until(m => m.t === 'round', 11000), v = await a.until(m => m.t === 'reveal' && m.n === r.n, 9000), r2 = await a.until(m => m.t === 'round' && m.n > r.n); assert.ok(r2.at - v.at < 1000); bye(a, b);
  },
  async 'the seventh person is told it is full'() {
    const code = id(8), p = []; for (let i = 0; i < 6; i++) { p.push(join(code)); await p[i].when(() => p[i].room); }
    const x = join(code); await x.until(m => m.t === 'full'); bye(...p);
  },
};
const res = await Promise.all(Object.entries(tests).map(async ([name, f]) => { try { await f(); console.log('ok  ', name); return true; } catch (e) { console.log('FAIL', name, '\n', e.stack.split('\n').slice(0, 5).join('\n').slice(0, 900)); return false; } }));
process.exit(res.every(Boolean) ? 0 : 1);
