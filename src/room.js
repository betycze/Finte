// What a duel and a team relay share: sockets by seat, stored state, one timer.
import { DurableObject } from 'cloudflare:workers';

export const GRACE = 800;            // extra time on the server, so a pick made at the last moment still arrives
export const SETTLE = 8000;          // longest wait for all screens to finish showing an exchange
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
  after(kind, ms) { return { kind, at: Date.now() + ms }; }
}
