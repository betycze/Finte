// Online duels. Each duel is one Durable Object that owns the clock, the rules and both secret picks.
// A pick never leaves this file before both are in or the time is up.
import { DurableObject } from 'cloudflare:workers';
import rules from '../public/rules.js';
const { RULES, MOVES, newMatch, legal, resolve } = rules;

const GRACE = 800;            // extra time on the server, so a pick made at the last moment still arrives
const SETTLE = 8000;          // longest wait for both screens to finish showing an exchange
const RETURN = 30000;         // time to come back after a lost connection
const EMPTY = 15 * 60 * 1000; // an empty duel is deleted after this

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/api\/duel\/([a-z0-9]{8})$/);
    if (!m) return url.pathname.startsWith('/api/') ? new Response('Not found', { status: 404 }) : env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (req.headers.get('Origin') !== url.origin) return new Response('Wrong origin', { status: 403 });
    if (!/^[a-z0-9]{24}$/.test(url.searchParams.get('k') || '')) return new Response('Bad key', { status: 400 });
    return env.DUEL.get(env.DUEL.idFromName(m[1])).fetch(req);
  },
};

// Everyone sees themselves as player 0, on the left.
const swap = a => [a[1], a[0]];
function viewFor(seat, s) {
  if (!seat) return s;
  return {
    score: swap(s.score), target: s.target, pos: -s.pos || 0, noLunge: swap(s.noLunge), winner: s.winner < 0 ? -1 : 1 - s.winner,
    log: s.log.map(e => ({ moves: swap(e.moves), points: swap(e.points), pushed: e.pushed < 0 ? -1 : 1 - e.pushed })),
  };
}

export class Duel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.s = await ctx.storage.get('s') || { keys: [null, null], phase: 'lobby', n: 0, match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false], due: null };
    });
  }

  // ---------- helpers ----------
  sockets(seat, except) { return this.ctx.getWebSockets('s' + seat).filter(w => w !== except && w.readyState === 1 && !w.deserializeAttachment()?.old); }
  here(seat, except) { return this.sockets(seat, except).length > 0; }
  send(seat, msg) { const t = JSON.stringify(msg); for (const w of this.sockets(seat)) try { w.send(t); } catch { } }
  async save(due) {
    if (due !== undefined) { this.s.due = due; if (due) await this.ctx.storage.setAlarm(due.at); else await this.ctx.storage.deleteAlarm(); }
    await this.ctx.storage.put('s', this.s);
  }
  after(kind, ms) { return { kind, at: Date.now() + ms }; }

  // ---------- joining ----------
  async fetch(req) {
    const key = new URL(req.url).searchParams.get('k'), s = this.s, [client, server] = Object.values(new WebSocketPair());
    let seat = s.keys.indexOf(key);
    if (seat < 0) seat = s.keys.indexOf(null);
    if (seat < 0 && s.phase !== 'lobby') seat = [0, 1].find(i => !this.here(i)) ?? -1; // back with the link but a new browser tab
    if (seat < 0) { server.accept(); server.send('{"t":"full"}'); server.close(4000, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    for (const w of this.sockets(seat)) { w.serializeAttachment({ seat, old: true }); try { w.close(4001, 'replaced'); } catch { } }
    s.keys[seat] = key;
    this.ctx.acceptWebSocket(server, ['s' + seat]); server.serializeAttachment({ seat });
    await this.joined(seat);
    return new Response(null, { status: 101, webSocket: client });
  }

  async joined(seat) {
    const s = this.s, both = this.here(0) && this.here(1);
    if (s.phase === 'lobby') {
      if (both) return this.begin();
      await this.save(null); return this.send(seat, { t: 'lobby', met: !!s.keys[1 - seat] });
    }
    if (s.phase === 'over') { await this.save(null); return this.send(seat, { t: 'over', state: viewFor(seat, s.match), alone: !both }); }
    if (s.phase === 'pause') {
      if (both) return this.round();
      await this.save(this.after('forfeit', RETURN)); return this.send(seat, { t: 'away' });
    }
    await this.save();
    if (s.phase === 'pick') this.send(seat, { t: 'round', n: s.n, state: viewFor(seat, s.match), ms: Math.max(0, s.due.at - Date.now() - GRACE), picked: s.picks[seat] });
    else this.send(seat, { t: 'wait', n: s.n, state: viewFor(seat, s.match) });
  }

  // ---------- the duel ----------
  async begin() {
    Object.assign(this.s, { phase: 'wait', match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false] });
    await this.save(this.after('round', SETTLE)); // the salute
    for (const i of [0, 1]) this.send(i, { t: 'start', n: this.s.n });
  }
  async round() {
    const s = this.s, ms = RULES.seconds * 1000;
    Object.assign(s, { phase: 'pick', n: s.n + 1, picks: [null, null], ready: [false, false] });
    await this.save(this.after('reveal', ms + GRACE));
    for (const i of [0, 1]) this.send(i, { t: 'round', n: s.n, state: viewFor(i, s.match), ms });
  }
  async reveal() {
    const s = this.s, r = resolve(s.match, s.picks.map(p => p || 'none'));
    s.match = r.state; s.match.log = s.match.log.slice(-8);
    s.phase = s.match.winner < 0 ? 'wait' : 'over';
    await this.save(s.phase === 'wait' ? this.after('round', SETTLE) : null);
    for (const i of [0, 1]) this.send(i, { t: 'reveal', n: s.n, moves: i ? swap(r.moves) : r.moves, state: viewFor(i, s.match) });
  }

  async webSocketMessage(ws, text) {
    const at = ws.deserializeAttachment(), s = this.s;
    if (!at || at.old || typeof text !== 'string' || text.length > 200) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const i = at.seat;
    if (m.t === 'pick' && s.phase === 'pick' && m.n === s.n && !s.picks[i]) {
      if (m.move !== 'none' && !(MOVES.includes(m.move) && legal(s.match, i).includes(m.move))) return;
      s.picks[i] = m.move;
      if (s.picks[1 - i]) return this.reveal();
      await this.save(); this.send(1 - i, { t: 'locked', n: s.n }); // that they chose, never what
    } else if (m.t === 'ready' && s.phase === 'wait' && m.n === s.n && !s.ready[i]) {
      s.ready[i] = true;
      if (s.ready[1 - i]) return this.round();
      await this.save();
    } else if (m.t === 'again' && s.phase === 'over' && !s.again[i] && this.here(1 - i)) {
      s.again[i] = true;
      if (s.again[1 - i]) return this.begin();
      await this.save(); this.send(1 - i, { t: 'again' });
    } else if (m.t === 'leave') {
      if (['wait', 'pick', 'pause'].includes(s.phase)) await this.forfeit(i);
      ws.close(1000, 'bye');
    }
  }

  // ---------- leaving ----------
  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) {
    const at = ws.deserializeAttachment(), s = this.s;
    if (!at || at.old) return;
    ws.serializeAttachment({ ...at, old: true });
    if (this.here(at.seat)) return;
    const other = this.here(1 - at.seat);
    if (s.phase === 'over') { s.again = [false, false]; if (other) this.send(1 - at.seat, { t: 'left', state: null }); }
    if (s.phase === 'pick' || s.phase === 'wait') { // the exchange is void and starts again when they return
      s.phase = 'pause'; s.picks = [null, null];
      this.send(1 - at.seat, { t: 'away' });
    }
    await this.save(!other ? this.after('cleanup', EMPTY) : s.phase === 'pause' ? this.after('forfeit', RETURN) : null);
  }
  async forfeit(loser) {
    const s = this.s; s.match.winner = 1 - loser; s.phase = 'over'; s.again = [false, false];
    await this.save(null); this.send(1 - loser, { t: 'left', state: viewFor(1 - loser, s.match) });
  }

  async alarm() {
    const s = this.s, due = s.due;
    if (!due) return;
    if (due.at > Date.now() + 20) return this.ctx.storage.setAlarm(due.at);
    if (due.kind === 'round') return this.round();
    if (due.kind === 'reveal') return this.reveal();
    if (due.kind === 'forfeit') { const loser = [0, 1].find(i => !this.here(i)); return loser === undefined ? this.round() : this.forfeit(loser); }
    if (due.kind === 'cleanup' && !this.here(0) && !this.here(1)) {
      await this.ctx.storage.deleteAll();
      this.s = { keys: [null, null], phase: 'lobby', n: 0, match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false], due: null };
    }
  }
}
