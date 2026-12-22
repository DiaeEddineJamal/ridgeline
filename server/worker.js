// Rooms for up to four friends. A room has a code of five letters, and everybody in it hears where the others ride. Nothing is kept once they have left.
// what goes to and fro: small JSON messages with a word in k, and while they race 24 bytes about fifteen times a second (net.js says what is in them), which are passed on unread
import { DurableObject } from 'cloudflare:workers';
const MOST = 4, LEAD = 5500, LATE = 45000, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ROADS = ['coast', 'canyon'], KINDS = ['me', 'nico', 'aicha'];
// only the game itself may ask: the installed app, the game in the browser (dist-web, which this worker also gives out) and the page it is worked on with
const OURS = /^(https:\/\/ridgeline\.ridgeline-game\.workers\.dev|https?:\/\/tauri\.localhost|tauri:\/\/localhost|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const say = (o, status = 200, origin = '*') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': origin, vary: 'origin' } });
const dice = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

export default {
  async fetch(req, env) {
    // an invitation: /ABCDE opens the game in the browser and goes into that room
    const url = new URL(req.url), friend = /^\/([A-Za-z]{5})\/?$/.exec(url.pathname); if (friend && req.method === 'GET') return new Response(null, { status: 302, headers: { location: '/#join=' + friend[1].toUpperCase(), 'cache-control': 'no-store' } });
    const origin = req.headers.get('origin') || (req.headers.get('sec-fetch-site') === 'same-origin' ? url.origin : '');
    if (!OURS.test(origin)) return new Response('Ridgeline', { status: 403 });
    const [, what, code] = new URL(req.url).pathname.split('/'), room = c => env.ROOMS.get(env.ROOMS.idFromName(c));
    if (what === 'new' && req.method === 'POST') {
      const road = new URL(req.url).searchParams.get('road');
      if (!ROADS.includes(road)) return say({ error: 'road' }, 400, origin);
      for (let i = 0; i < 5; i++) {
        const c = Array.from({ length: 5 }, () => LETTERS[dice(LETTERS.length)]).join('');
        if (await room(c).open(road)) return say({ code: c, road }, 200, origin);
      }
      return say({ error: 'busy' }, 503, origin);
    }
    if (!/^[A-Z]{5}$/.test(code || '')) return say({ error: 'none' }, 404, origin);
    if (what === 'room') { const r = await room(code).about(); return say(r || { error: 'none' }, r ? 200 : 404, origin); }
    if (what === 'join' && req.headers.get('upgrade') === 'websocket') return room(code).fetch(req);
    return say({ error: 'none' }, 404, origin);
  }
};

export class Room extends DurableObject {
  // sockets sleep together with the room. what must outlast that is kept with each of them (serializeAttachment) or in the storage
  get all() { return this.ctx.getWebSockets().filter(w => w.readyState === 1).map(w => [w, w.deserializeAttachment()]).filter(([, a]) => a).sort((a, b) => a[1].since - b[1].since); }
  async open(road) {
    if (await this.ctx.storage.get('room')) return false;
    await this.ctx.storage.put('room', { road, race: null, round: 0 });
    await this.ctx.storage.setAlarm(Date.now() + 10 * 60e3);
    return true;
  }
  async about() { const r = await this.ctx.storage.get('room'); return r && { road: r.road, riders: this.all.length, most: MOST, racing: this.racing(r) }; }
  // a race is on until everybody who started has come down or left. nobody waits for the last one longer than LATE
  racing(r) { const l = this.all.filter(([, a]) => a.in); return !!r?.race && l.some(([, a]) => !a.time) && !(r.race.first && Date.now() > r.race.first + LATE); }
  async fetch() {
    const r = await this.ctx.storage.get('room'), [mine, theirs] = Object.values(new WebSocketPair());
    const no = why => { theirs.accept(); theirs.send(JSON.stringify({ k: 'no', why })); theirs.close(4000, why); return new Response(null, { status: 101, webSocket: mine }); };
    if (!r) return no('none');
    const used = this.all.map(([, a]) => a.id), id = [1, 2, 3, 4].find(i => !used.includes(i));
    if (used.length >= MOST || !id) return no('full');
    this.ctx.acceptWebSocket(theirs);
    theirs.serializeAttachment({ id, since: Date.now(), name: '', who: 'me', wear: {}, here: false, in: false, time: 0 });
    return new Response(null, { status: 101, webSocket: mine });
  }
  // everybody is told who is in the room and how it stands
  async tell() {
    const r = await this.ctx.storage.get('room'), l = this.all.filter(([, a]) => a.here), list = l.map(([, a]) => ({ id: a.id, name: a.name, who: a.who, wear: a.wear, in: a.in, time: a.time }));
    for (const [w, a] of l) this.send(w, { k: 'room', you: a.id, host: list[0]?.id, road: r?.road, racing: this.racing(r), list });
  }
  send(w, o) { try { w.send(typeof o === 'string' || o instanceof ArrayBuffer ? o : JSON.stringify(o)); } catch (e) { } }
  async webSocketMessage(w, m) {
    const a = w.deserializeAttachment(); if (!a) return;
    // nobody gets to flood the room
    const T = this.tally ??= new Map(), q = T.get(w) || { t: 0, n: 0 }, now = Date.now(); if (now - q.t > 1000) { q.t = now; q.n = 0; } T.set(w, q); if (++q.n > 60) { if (q.n > 400) w.close(4001, 'flood'); return; }
    if (typeof m !== 'string') { if (m.byteLength !== 24 || !a.in) return; new Uint8Array(m)[3] = a.id; for (const [o, b] of this.all) if (o !== w && b.here) this.send(o, m); return; }
    if (m.length > 600) return; let d; try { d = JSON.parse(m); } catch (e) { return; } if (!d || typeof d !== 'object') return;
    if (d.k === 'ping') return this.send(w, { k: 'pong', t: +d.t || 0, now });
    if (d.k === 'me') {
      a.name = String(d.name || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) || 'Rider'; a.who = KINDS.includes(d.who) ? d.who : 'me'; a.wear = {};
      for (const k of ['shirt', 'sleeves', 'trousers', 'helmet', 'wheels']) if (Number.isInteger(d.wear?.[k]) && d.wear[k] >= 0 && d.wear[k] < 20) a.wear[k] = d.wear[k];
      a.here = true; w.serializeAttachment(a); return this.tell();
    }
    const r = await this.ctx.storage.get('room'); if (!r) return;
    if (d.k === 'go') {
      const l = this.all.filter(([, b]) => b.here); if (l[0]?.[1].id !== a.id || l.length < 2 || this.racing(r)) return;
      // who stands in front changes from race to race
      r.round++; const ids = l.map(([, b]) => b.id), grid = ids.map((_, i) => ids[(i + r.round) % ids.length]); r.race = { at: now + LEAD, first: 0 }; await this.ctx.storage.put('room', r);
      for (const [o, b] of l) { b.in = true; b.time = 0; o.serializeAttachment(b); }
      await this.tell(); const go = { k: 'go', at: r.race.at, ride: 2 + dice(40), salt: dice(1e5), grid }; for (const [o] of l) this.send(o, go); return;
    }
    if (d.k === 'done' && a.in && !a.time && r.race && now > r.race.at + 20e3) {
      a.time = Math.min(999, Math.max(20, +d.t || 999)); w.serializeAttachment(a);
      if (!r.race.first) { r.race.first = now; await this.ctx.storage.put('room', r); await this.ctx.storage.setAlarm(now + LATE + 500); }
      return this.tell();
    }
    if (d.k === 'out') { a.in = false; a.time = 0; w.serializeAttachment(a); return this.tell(); }
  }
  async webSocketClose(w) { this.tally?.delete(w); w.serializeAttachment(null); try { w.close(); } catch (e) { } await this.tell(); if (!this.all.length) await this.ctx.storage.setAlarm(Date.now() + 3 * 60e3); }
  webSocketError(w) { return this.webSocketClose(w); }
  // empty for a while: the code is free again
  async alarm() { if (this.all.length) { await this.tell(); return this.ctx.storage.setAlarm(Date.now() + 10 * 60e3); } await this.ctx.storage.deleteAll(); }
}
