// Plays duels against a running `npx wrangler dev --port 8799` and checks the server. Run: node test/online.mjs
import assert from 'node:assert';
import rules from '../public/rules.js';
const { legal, resolve, newMatch } = rules, BASE = process.env.BASE || 'http://localhost:8799';
const id = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function join(code, key = id(24), origin = BASE, kit = '', nick = '') {
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/api/duel/${code}?k=${key}&c=${kit}&n=${encodeURIComponent(nick)}`, { headers: { origin } }), c = { ws, key, got: [], n: 0 };
  ws.onmessage = e => { const m = JSON.parse(e.data); m.at = Date.now(); c.got.push(m); c.on?.(m); };
  ws.onclose = e => { c.closed = e.code; };
  c.send = m => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  c.next = async (t, ms = 5000) => { const end = Date.now() + ms; for (;;) { const i = c.got.findIndex(m => m.t === t); if (i >= 0) return c.got.splice(0, i + 1).pop(); if (Date.now() > end) throw Error(`no ${t}, got ${JSON.stringify(c.got)}`); await sleep(5); } };
  c.open = new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(Error('refused')); });
  return c;
}
async function pair() { const code = id(8), a = join(code); await a.next('lobby'); const b = join(code); await a.next('start'); await b.next('start'); a.send({ t: 'ready', n: 0 }); b.send({ t: 'ready', n: 0 }); return [a, b, code]; }
const rnd = a => a[Math.random() * a.length | 0];

const tests = {
  async 'a jacket somebody made reaches the friend'() { const code = id(8), a = join(code, id(24), BASE, 'xeebb'); await a.next('lobby'); a.send({ t: 'kit', kit: 'xcahd' }); await sleep(100); const b = join(code, id(24), BASE, 'xhgha'); assert.equal((await a.next('start')).kit, 'xhgha'); assert.equal((await b.next('start')).kit, 'xcahd'); a.ws.close(); b.ws.close(); },
  async 'each side is told who the other is and what they wear, also after a change and a reload'() {
    const code = id(8), a = join(code, id(24), BASE, 'cz', 'Radek'); await a.next('lobby'); a.send({ t: 'kit', kit: 'jp' }); a.send({ t: 'nick', nick: 'Řád <i>&"' }); await sleep(100);
    const b = join(code, id(24), BASE, '<b>'); assert.equal((await a.next('start')).kit, ''); const st = await b.next('start'); assert.equal(st.kit, 'jp'); assert.equal(st.nick, 'Řád i');
    a.send({ t: 'ready', n: 0 }); b.send({ t: 'ready', n: 0 }); await b.next('round'); a.ws.close(); b.ws.close(); await sleep(100);
    const b2 = join(code, b.key); await sleep(100); const a2 = join(code, a.key, BASE, 'us'); const r = await b2.next('round', 9000); assert.equal(r.kit, 'us'); await a2.open; a2.ws.close(); b2.ws.close();
  },
  async 'full duel, both screens agree, nothing leaks, rematch'() {
    const [a, b] = await pair(); let sa = newMatch(), n;
    for (;;) {
      const ra = await a.next('round'), rb = await b.next('round'); n = ra.n; assert.equal(ra.ms, 3000); assert.equal(n, rb.n);
      const ma = rnd(legal(ra.state, 0)), mb = rnd(legal(rb.state, 0));
      a.send({ t: 'pick', n, move: ma }); const l = await b.next('locked'); assert.deepEqual(Object.keys(l).sort(), ['at', 'n', 't']);
      a.send({ t: 'pick', n, move: rnd(legal(ra.state, 0)) }); // a second pick is ignored
      b.send({ t: 'pick', n, move: mb });
      const va = await a.next('reveal'), vb = await b.next('reveal');
      assert.deepEqual(va.moves, [ma, mb]); assert.deepEqual(vb.moves, [mb, ma]);
      for (const [r, v] of [[ra, va], [rb, vb]]) { const e = resolve(r.state, v.moves).state; assert.deepEqual(v.state, e); }
      if (va.state.winner >= 0) { assert.equal(va.state.winner, 1 - vb.state.winner); break; }
      a.send({ t: 'ready', n }); b.send({ t: 'ready', n });
    }
    a.send({ t: 'again' }); await b.next('again'); b.send({ t: 'again' }); await a.next('start'); assert.deepEqual((await b.next('start')).n, n); a.send({ t: 'ready', n }); b.send({ t: 'ready', n });
    assert.deepEqual((await a.next('round')).state.score, [0, 0]); a.ws.close(); b.ws.close();
  },
  async 'time runs out, cheating is ignored'() {
    const [a, b] = await pair(), r = await a.next('round');
    for (const m of ['x', '[]', 'null', '{"t":"pick"}', { t: 'pick', n: r.n + 1, move: 'lunge' }, { t: 'pick', n: r.n, move: 'win' }, { t: 'pick', n: r.n, move: '__proto__' }, 'y'.repeat(5000)]) b.send(m);
    b.send({ t: 'seen', n: r.n }); a.send({ t: 'pick', n: r.n, move: 'lunge' });
    const v = await a.next('reveal'); assert.deepEqual(v.moves, ['lunge', 'none']); assert.ok(v.at - r.at > 3500 && v.at - r.at < 4300, v.at - r.at); assert.equal(v.state.score[0], 1);
    a.ws.close(); b.ws.close();
  },
  async 'a screen that shows the exchange late still gets the whole time, and so does the other side'() {
    const [a, b] = await pair(), r = await a.next('round'); await b.next('round'); a.send({ t: 'seen', n: r.n }); await sleep(3000); a.send({ t: 'pick', n: r.n, move: 'none' }); await b.next('locked'); await sleep(2000);
    b.send({ t: 'seen', n: r.n }); const ta = await a.next('time'), tb = await b.next('time'); for (const x of [ta, tb]) { assert.equal(x.ms, 3000); assert.equal(x.picked, null); assert.equal(x.locked, false); }
    a.send({ t: 'pick', n: r.n, move: 'lunge' }); await b.next('locked'); b.send({ t: 'seen', n: r.n }); await sleep(2800); assert.ok(!b.got.length); // once is enough
    b.send({ t: 'pick', n: r.n, move: 'parry' }); assert.deepEqual((await a.next('reveal')).moves, ['lunge', 'parry']); a.ws.close(); b.ws.close();
  },
  async 'a screen that never wakes up is waited for once'() {
    const [a, b] = await pair(); let last = 0; const gaps = [];
    for (let k = 0; k < 3; k++) { const r = await a.next('round', 9000); if (last) gaps.push(r.at - last); a.send({ t: 'seen', n: r.n }); a.send({ t: 'pick', n: r.n, move: 'retreat' }); const v = await a.next('reveal', 9000); gaps.push(v.at - r.at); last = v.at; a.send({ t: 'ready', n: r.n }); }
    assert.ok(gaps[0] > 7000 && gaps[0] < 8600, gaps.join()); assert.ok(gaps[1] < 600 && gaps[2] < 4400 && gaps[3] < 600 && gaps[4] < 4400, gaps.join()); a.ws.close(); b.ws.close();
  },
  async 'third person, bad key, wrong site'() {
    const [a, b, code] = await pair(), c = join(code); await c.next('full');
    await assert.rejects(join(code, 'short').open); await assert.rejects(join(code, id(24), 'https://evil.example').open); a.ws.close(); b.ws.close();
  },
  async 'lost connection voids the exchange, then it goes on'() {
    const [a, b, code] = await pair(), r = await a.next('round'); a.send({ t: 'pick', n: r.n, move: 'lunge' }); await b.next('locked');
    b.ws.close(); await a.next('away'); const b2 = join(code, b.key), r2 = await a.next('round'), q = await b2.next('round'); assert.equal(r2.n, r.n + 1); assert.equal(q.n, r2.n); assert.deepEqual(r2.state.score, [0, 0]);
    const b3 = join(code, b.key); assert.equal((await b3.next('round')).n, r2.n); await sleep(200); assert.ok(!a.got.some(m => m.t === 'away')); // same person in a second socket
    b3.send({ t: 'leave' }); const l = await a.next('left'); assert.equal(l.state.winner, 0); a.ws.close();
  },
  async 'host goes away in the lobby'() {
    const code = id(8), a = join(code); await a.next('lobby'); a.ws.close(); await sleep(200); const b = join(code); assert.equal((await b.next('lobby')).met, true);
    const c = join(code); await c.next('full'); const a2 = join(code, a.key); await a2.next('start'); await b.next('start'); a2.ws.close(); b.ws.close();
  },
  async 'not coming back loses'() {
    const [a, b] = await pair(); await a.next('round'); b.ws.close(); await a.next('away'); const l = await a.next('left', 33000); assert.equal(l.state.winner, 0); a.ws.close();
  },
};
let bad = 0;
await Promise.all(Object.entries(tests).map(([k, f]) => f().then(() => console.log('ok  ', k), e => { bad++; console.log('FAIL', k, e.message.slice(0, 600)); })));
process.exit(bad ? 1 : 0);
