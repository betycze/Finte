// Online duels. Each duel is one Durable Object that owns the clock, the rules and both secret picks.
// A pick never leaves this file before both are in or the time is up.
import { Room, swap, kitName, EMPTY, GRACE, SETTLE, LAG } from './room.js';
import rules from '../public/rules.js';
const { RULES, MOVES, newMatch, legal, resolve, cleanNick } = rules;

const RETURN = 30000; // time to come back after a lost connection
const LOG = 100;      // exchanges to remember. The habits after the match are counted from them, so this is more than any normal match has

export { Relay } from './relay.js';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/api\/(duel|relay)\/([a-z0-9]{8})$/);
    if (!m) return url.pathname.startsWith('/api/') ? new Response('Not found', { status: 404 }) : env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (req.headers.get('Origin') !== url.origin) return new Response('Wrong origin', { status: 403 });
    if (!/^[a-z0-9]{24}$/.test(url.searchParams.get('k') || '')) return new Response('Bad key', { status: 400 });
    const rooms = m[1] === 'duel' ? env.DUEL : env.RELAY;
    return rooms.get(rooms.idFromName(m[2])).fetch(req);
  },
};

// Everyone sees themselves as player 0, on the left.
function viewFor(seat, s) {
  if (!seat) return s;
  return {
    score: swap(s.score), target: s.target, pos: -s.pos || 0, noLunge: swap(s.noLunge), winner: s.winner < 0 ? -1 : 1 - s.winner,
    log: s.log.map(e => ({ moves: swap(e.moves), points: swap(e.points), pushed: e.pushed < 0 ? -1 : 1 - e.pushed })),
  };
}

export class Duel extends Room {
  // Messages that start or restore a picture also say who the opponent is and what they wear.
  send(seat, msg) { super.send(seat, msg.t === 'start' || msg.state ? { ...msg, kit: this.s.kits?.[1 - seat] || '', nick: this.s.nicks?.[1 - seat] || '' } : msg); }
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.s = await ctx.storage.get('s') || { keys: [null, null], phase: 'lobby', n: 0, match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false], due: null };
    });
  }

  live() { return [0, 1]; }
  late(i, on) { const l = this.s.late ??= [false, false]; return on === undefined ? l[i] : l[i] = on; }
  retime() { for (const i of [0, 1]) this.send(i, { t: 'time', n: this.s.n, ms: this.s.ms, picked: this.s.picks[i], locked: !!this.s.picks[1 - i] }); }

  // ---------- joining ----------
  async fetch(req) {
    const query = new URL(req.url).searchParams, key = query.get('k'), s = this.s, [client, server] = Object.values(new WebSocketPair());
    let seat = s.keys.indexOf(key);
    if (seat < 0) seat = s.keys.indexOf(null);
    if (seat < 0 && s.phase !== 'lobby') seat = [0, 1].find(i => !this.here(i)) ?? -1; // back with the link but a new browser tab
    if (seat < 0) { server.accept(); server.send('{"t":"full"}'); server.close(4000, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    for (const w of this.sockets(seat)) { w.serializeAttachment({ seat, old: true }); try { w.close(4001, 'replaced'); } catch { } }
    s.keys[seat] = key; (s.kits ??= ['', ''])[seat] = kitName(query.get('c')); (s.nicks ??= ['', ''])[seat] = cleanNick(query.get('n'));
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
    if (s.phase === 'pick') await this.restart(seat);
    if (s.phase === 'pick') this.send(seat, { t: 'round', n: s.n, state: viewFor(seat, s.match), ms: Math.max(0, s.due.at - Date.now() - GRACE), picked: s.picks[seat] });
    else this.send(seat, { t: 'wait', n: s.n, state: viewFor(seat, s.match) });
  }

  // ---------- the duel ----------
  async begin() {
    Object.assign(this.s, { phase: 'wait', match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false], late: [false, false] });
    await this.save(this.after('round', SETTLE)); // the salute
    for (const i of [0, 1]) this.send(i, { t: 'start', n: this.s.n });
  }
  async round() {
    const s = this.s, ms = RULES.seconds * 1000;
    Object.assign(s, { phase: 'pick', n: s.n + 1, picks: [null, null], ready: [false, false] }); this.openClock(ms);
    await this.save(this.after('reveal', ms + GRACE));
    for (const i of [0, 1]) this.send(i, { t: 'round', n: s.n, state: viewFor(i, s.match), ms });
  }
  // The next exchange starts when both screens are done. One that sleeps is waited for only once.
  async proceed(back) {
    if ([0, 1].every(i => this.s.ready[i] || this.late(i))) return this.round();
    await (back ? this.save() : this.within(LAG)); // back: just reconnected and saw no exchange, so it says nothing about the other screen
  }
  async reveal() {
    const s = this.s, r = resolve(s.match, s.picks.map(p => p || 'none'));
    s.match = r.state; s.match.log = s.match.log.slice(-LOG);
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
    if (m.t === 'ready') this.late(i, false); // the screen is awake again, also when its answer comes too late
    if (m.t === 'seen' && s.phase === 'pick' && m.n === s.n) await this.saw(i);
    else if (m.t === 'pick' && s.phase === 'pick' && m.n === s.n && (!s.picks[i] || s.picks[i] === 'none')) {
      if (m.move !== 'none' && !(MOVES.includes(m.move) && legal(s.match, i).includes(m.move))) return;
      s.picks[i] = m.move;
      if (s.picks[1 - i]) return this.reveal();
      await this.save(); this.send(1 - i, { t: 'locked', n: s.n }); // that they chose, never what
    } else if (m.t === 'ready' && s.phase === 'wait' && m.n === s.n && !s.ready[i]) {
      s.ready[i] = true;
      await this.proceed(m.back);
    } else if (m.t === 'again' && s.phase === 'over' && !s.again[i] && this.here(1 - i)) {
      s.again[i] = true;
      if (s.again[1 - i]) return this.begin();
      await this.save(); this.send(1 - i, { t: 'again' });
    } else if (m.t === 'kit' && s.phase === 'lobby') {
      (s.kits ??= ['', ''])[i] = kitName(m.kit); await this.save();
    } else if (m.t === 'nick' && s.phase === 'lobby') {
      (s.nicks ??= ['', ''])[i] = cleanNick(m.nick); await this.save();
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
    if (due.kind === 'reveal') return await this.overtime() || this.reveal();
    if (due.kind === 'forfeit') { const loser = [0, 1].find(i => !this.here(i)); return loser === undefined ? this.round() : this.forfeit(loser); }
    if (due.kind === 'cleanup' && !this.here(0) && !this.here(1)) {
      await this.ctx.storage.deleteAll();
      this.s = { keys: [null, null], phase: 'lobby', n: 0, match: newMatch(), picks: [null, null], ready: [false, false], again: [false, false], due: null };
    }
  }
}
