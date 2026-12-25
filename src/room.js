// What a duel and a team relay share: sockets by seat, stored state, one timer.
import { DurableObject } from 'cloudflare:workers';

export const GRACE = 800;            // extra time on the server, so a pick made at the last moment still arrives
export const SETTLE = 8000;          // longest wait for all screens to finish showing an exchange
export const WAKE = 4000;            // a fencer whose screen has not shown the exchange yet gets this much longer, once
export const LAG = 2500;             // once one side is ready, the other fencer's screen is waited for this long. Its clock starts when it shows the exchange anyway
export const EMPTY = 15 * 60 * 1000; // an empty room is deleted after this
export const swap = a => [a[1], a[0]];
export const kitName = k => /^[a-z]{2,8}$/.test(k || '') ? k : ''; // only a name, the browsers know what it looks like

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  sockets(seat, except) { return this.ctx.getWebSockets('s' + seat).filter(w => w !== except && w.readyState === 1 && !w.deserializeAttachment()?.old); }
  here(seat, except) { return this.sockets(seat, except).length > 0; }
  send(seat, msg) { const t = JSON.stringify(msg); for (const w of this.sockets(seat)) try { w.send(t); } catch { } }
  async save(due) {
    if (due !== undefined) { this.s.due = due; if (due) await this.ctx.storage.setAlarm(due.at); else await this.ctx.storage.deleteAlarm(); }
    await this.ctx.storage.put('s', this.s);
  }

  // ---------- the clock of an exchange ----------
  // It counts from when a fencer's screen really shows the exchange. A phone that hung or a slow connection would
  // otherwise come back to a clock that is nearly over. Both sides always get the same new time.
  // A room says who fences with a screen (live), who is not waited for any more (late) and how to tell everyone (retime).
  openClock(ms) { Object.assign(this.s, { ms, seen: [], until: Date.now() + ms + GRACE + WAKE }); }
  async saw(i) {
    const s = this.s; if (!s.seen || s.seen.includes(i) || !this.live().includes(i)) return;
    s.seen.push(i); this.late(i, false);
    if (s.due.at - Date.now() < s.ms + GRACE - 300) await this.restart(i);
  }
  // The whole time again for someone who has not picked. Someone who only ran out of the old time can pick again too.
  async restart(i) {
    const s = this.s, t = this.live().indexOf(i); if (s.picks[t] && s.picks[t] !== 'none' || !(Date.now() < s.until)) return;
    s.picks = s.picks.map(p => p === 'none' ? null : p);
    await this.save(this.after('reveal', s.ms + GRACE)); this.retime();
  }
  // The time is up. True if it goes on for a fencer who has not seen the exchange yet.
  async overtime() {
    const s = this.s, blind = !s.seen ? [] : this.live().filter((i, t) => i !== null && !s.picks[t] && !s.seen.includes(i) && this.here(i) && !this.late(i));
    if (blind.length && Date.now() < s.until - 100) { await this.save({ kind: 'reveal', at: s.until }); return true; }
    blind.forEach(i => this.late(i, true)); return false;
  }
  // The next exchange comes in ms at the latest.
  async within(ms) { await this.save(this.s.due.at > Date.now() + ms ? this.after('round', ms) : undefined); }
  after(kind, ms) { return { kind, at: Date.now() + ms }; }
}
