// Online team relay, three against three. Six seats, and a bot fences for every seat without a person in it,
// so nobody waits for a full team or for a lost connection.
// Secrets kept here: the other team's order until the start, and every pick and call until the reveal.
import { Room, swap, EMPTY, GRACE, SETTLE } from './room.js';
import rules from '../public/rules.js';
import bots from '../public/bot.js';
const { RULES, MOVES, TEAM_GATES, newMatch, legal, resolve } = rules, { FOES, botMove, advise } = bots;

const HANDOVER = 16000; // like SETTLE, with the walk and the next salute
const WATCH = 2;        // seconds for a bout between two bots
const NAMES = ['Ada', 'Max', 'Leo', 'Nia', 'Tom', 'Zoe'];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fresh = () => {
  const styles = shuffle(NAMES.map((_, i) => i % FOES.length));
  return {
    seats: NAMES.map((name, i) => ({ name, style: styles[i], key: null, ready: false, late: false })),
    order: [shuffle([0, 1, 2]), shuffle([3, 4, 5])], // seats of each team in the order they fence
    phase: 'lobby', n: 0, bout: 0, match: newMatch(), picks: [null, null], due: null,
  };
};

export class Relay extends Room {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('s') || fresh(); });
  }

  // ---------- who is who ----------
  side(i) { return i < 3 ? 0 : 1; }
  person(i) { return !!this.s.seats[i].key && this.here(i); }
  people() { return this.s.seats.map((_, i) => i).filter(i => this.person(i)); }
  fencer(t) { return this.s.order[t][this.s.bout]; }
  tell(make) { for (const i of this.people()) { const m = make(i, this.side(i)); if (m) this.send(i, m); } }
  // Everyone sees their own team first, on the left.
  roster(i) {
    const s = this.s, t = this.side(i), man = id => ({ id, name: s.seats[id].name, bot: !this.person(id), you: id === i });
    return { us: s.order[t].map(man), them: (s.phase === 'lobby' ? [...s.order[1 - t]].sort() : s.order[1 - t]).map(man), bout: s.bout };
  }
  view(t, match = this.s.match) {
    const s = { ...match, log: match.log.slice(-8) };
    return t ? {
      ...s, score: swap(s.score), pos: -s.pos || 0, noLunge: swap(s.noLunge), winner: s.winner < 0 ? -1 : 1 - s.winner,
      log: s.log.map(e => ({ moves: swap(e.moves), points: swap(e.points), pushed: e.pushed < 0 ? -1 : 1 - e.pushed })),
    } : s;
  }
  lobby(i) { const p = this.people(); return { t: 'room', r: this.roster(i), people: p.length, ready: p.filter(k => this.s.seats[k].ready).length, you: this.s.seats[i].ready }; }

  // ---------- joining ----------
  async fetch(req) {
    const key = new URL(req.url).searchParams.get('k'), s = this.s, [client, server] = Object.values(new WebSocketPair());
    let i = s.seats.findIndex(x => x.key === key);
    if (i < 0) i = this.free(0) ?? this.free(1) ?? -1; // friends start on one team; anyone can cross over in the lobby
    if (i < 0) { server.accept(); server.send('{"t":"full"}'); server.close(4000, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    for (const w of this.sockets(i)) { w.serializeAttachment({ seat: i, old: true }); try { w.close(4001, 'replaced'); } catch { } }
    this.sit(i, key);
    this.ctx.acceptWebSocket(server, ['s' + i]); server.serializeAttachment({ seat: i });
    await this.joined(i);
    return new Response(null, { status: 101, webSocket: client });
  }
  // A seat nobody ever took, or else one whose owner is away.
  free(t) { const o = shuffle([...this.s.order[t]]); return o.find(i => !this.s.seats[i].key) ?? o.find(i => !this.here(i)); }
  sit(i, key) { Object.assign(this.s.seats[i], { key, ready: false, late: false }); }

  async joined(i) {
    const s = this.s, t = this.side(i);
    if (s.phase === 'lobby') { await this.save(null); return this.tell(k => this.lobby(k)); }
    if (s.phase === 'over') { await this.save(null); this.send(i, { t: 'over', r: this.roster(i), state: this.view(t) }); }
    else if (s.phase === 'idle') return this.round();
    else {
      await this.save();
      if (s.phase === 'pick') this.send(i, this.roundFor(i, Math.max(0, s.due.at - Date.now() - GRACE)));
      else this.send(i, { t: 'wait', n: s.n, r: this.roster(i), state: this.view(t) });
    }
    this.who();
  }
  who() { this.tell(i => ({ t: 'who', r: this.roster(i) })); }

  // ---------- the match ----------
  async begin() {
    const s = this.s;
    Object.assign(s, { phase: 'wait', bout: 0, match: newMatch([0, 0], TEAM_GATES[0]), picks: [null, null] });
    s.seats.forEach(x => { x.ready = x.late = false; });
    await this.save(this.after('round', SETTLE)); // the salute
    this.tell(i => ({ t: 'start', n: s.n, r: this.roster(i) }));
  }
  roundFor(i, ms) {
    const s = this.s, t = this.side(i), mine = this.fencer(t) === i;
    // The bots on the bench advise a person. They know only what everybody has seen.
    const hints = mine ? s.order[t].filter(k => k !== i && !this.person(k)).map(id => ({ id, move: advise(s.match, t, legal(s.match, t)) })) : [];
    return { t: 'round', n: s.n, r: this.roster(i), state: this.view(t), ms, span: s.span, hints, picked: mine ? s.picks[t] : null };
  }
  async round() {
    const s = this.s; s.span = [0, 1].some(t => this.person(this.fencer(t))) ? RULES.seconds : WATCH;
    Object.assign(s, { phase: 'pick', n: s.n + 1, picks: [null, null] }); s.seats.forEach(x => { x.ready = false; });
    await this.save(this.after('reveal', s.span * 1000 + GRACE));
    this.tell(i => this.roundFor(i, s.span * 1000));
  }
  // A side is settled once its pick is in, or when no person on it could still make or call one.
  settled(t) { return !!this.s.picks[t] || !this.s.order[t].some(i => this.person(i)); }
  async check() { if (this.s.phase === 'pick' && this.settled(0) && this.settled(1)) await this.reveal(); }
  async reveal() {
    const s = this.s, picks = [0, 1].map(t => s.picks[t] || (this.person(this.fencer(t)) ? 'none' : botMove(s.seats[this.fencer(t)].style, s.match, t, legal(s.match, t))));
    const r = resolve(s.match, picks), shown = r.state; s.match = r.state;
    const ended = shown.winner >= 0, over = ended && s.bout === TEAM_GATES.length - 1;
    s.phase = over ? 'over' : 'wait';
    if (ended && !over) { s.bout++; s.match = newMatch([...shown.score], TEAM_GATES[s.bout]); }
    await this.save(over ? null : this.after('round', ended ? HANDOVER : SETTLE));
    this.tell((i, t) => ({ t: 'reveal', n: s.n, moves: t ? swap(r.moves) : r.moves, state: this.view(t, shown) }));
  }

  // The next exchange starts when every screen is done. Someone whose screen sleeps is waited for only once.
  async proceed() {
    const s = this.s, p = this.people();
    if (s.phase === 'wait' && p.length && p.every(i => s.seats[i].ready || s.seats[i].late)) return this.round();
    await this.save();
  }

  async webSocketMessage(ws, text) {
    const at = ws.deserializeAttachment(), s = this.s;
    if (!at || at.old || typeof text !== 'string' || text.length > 200) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const i = at.seat, t = this.side(i), me = s.seats[i];
    if (m.t === 'pick' && s.phase === 'pick' && m.n === s.n && !s.picks[t]) {
      const f = this.fencer(t), can = MOVES.includes(m.move) && legal(s.match, t).includes(m.move);
      if (f !== i && this.person(f)) { if (can) this.send(f, { t: 'call', n: s.n, id: i, move: m.move }); return; } // advice, only for your own fencer
      if (!can && !(m.move === 'none' && f === i)) return;
      s.picks[t] = m.move; // your own pick, or the call a bot on your team obeys
      if (this.settled(1 - t)) return this.reveal();
      await this.save(); this.tell((k, side) => ({ t: 'locked', n: s.n, side: side === t ? 0 : 1 })); // that they chose, never what
    } else if (m.t === 'ready' && s.phase === 'wait' && m.n === s.n && !me.ready) {
      me.ready = true; me.late = false; await this.proceed();
    } else if (s.phase === 'lobby' && m.t === 'place' && [0, 1, 2].includes(m.k)) { // whoever stood there takes yours
      const o = s.order[t], from = o.indexOf(i); [o[from], o[m.k]] = [o[m.k], o[from]]; me.ready = false;
      await this.save(); this.tell(k => this.lobby(k));
    } else if (s.phase === 'lobby' && m.t === 'cross') {
      const to = this.free(1 - t); if (to === undefined) return;
      const key = me.key; this.sit(i, null); this.sit(to, key); await this.save(this.people().length ? null : this.after('cleanup', EMPTY));
      ws.serializeAttachment({ seat: i, old: true }); ws.close(4002, 'moved'); // a socket's seat is fixed, so it comes back for the new one
      this.tell(k => this.lobby(k));
    } else if (s.phase === 'lobby' && m.t === 'go') {
      me.ready = !!m.on; await this.lobbyChanged();
    } else if (m.t === 'again' && s.phase === 'over') { // back to the line-up, everyone sets a new order
      s.phase = 'lobby'; s.seats.forEach(x => { x.ready = false; });
      s.order.forEach(o => { if (!o.some(k => this.person(k))) shuffle(o); });
      await this.save(null); this.tell(k => this.lobby(k));
    } else if (m.t === 'leave') { me.key = null; ws.close(1000, 'bye'); await this.gone(ws); }
  }
  async lobbyChanged() {
    const p = this.people();
    if (p.length && p.every(i => this.s.seats[i].ready)) return this.begin();
    await this.save(); this.tell(k => this.lobby(k));
  }

  // ---------- leaving ----------
  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) {
    const at = ws.deserializeAttachment(), s = this.s;
    if (!at || at.old) return;
    ws.serializeAttachment({ ...at, old: true });
    if (this.here(at.seat)) return;
    s.seats[at.seat].ready = false;
    if (!this.people().length) {
      if (s.phase === 'pick' || s.phase === 'wait') { s.phase = 'idle'; s.picks = [null, null]; }
      return this.save(this.after('cleanup', EMPTY));
    }
    if (s.phase === 'lobby') return this.lobbyChanged();
    await this.save(); this.who(); // a bot takes over at once
    if (s.phase === 'wait') await this.proceed(); else await this.check();
  }

  async alarm() {
    const s = this.s, due = s.due;
    if (!due) return;
    if (due.at > Date.now() + 20) return this.ctx.storage.setAlarm(due.at);
    if (due.kind === 'round' && s.phase === 'wait') { for (const i of this.people()) if (!s.seats[i].ready) s.seats[i].late = true; return this.round(); }
    if (due.kind === 'reveal' && s.phase === 'pick') return this.reveal();
    if (due.kind === 'cleanup' && !this.people().length) { await this.ctx.storage.deleteAll(); this.s = fresh(); }
  }
}
