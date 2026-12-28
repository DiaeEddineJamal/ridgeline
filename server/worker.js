// Rooms for up to six friends. A room has a code of five letters, and everybody in it hears where the others ride. Nothing is kept once they have left.
// what goes to and fro: small JSON messages with a word in k, and while they race 24 bytes about fifteen times a second (net.js says what is in them), which are passed on unread
import { DurableObject } from 'cloudflare:workers';
const MOST = 6, FEW = 4, ROUNDS = 10, SEATS = 120e3, LEAD = 5500, LATE = 45000, LATER = 20000, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ROADS = ['coast', 'canyon', 'taghazout', 'agadir', 'khenifra', 'peak'], KINDS = ['me', 'nico', 'aicha'];
// only the game itself may ask: the installed app, the game in the browser (dist-web, which this worker also gives out) and the page it is worked on with
const OURS = /^(https:\/\/ridgeline\.ridgeline-game\.workers\.dev|https?:\/\/tauri\.localhost|tauri:\/\/localhost|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
// the snow mountain came with the version that knows six riders: older ones don't have it, and would stand before a map that isn't there. it is four times as long as the first roads
const has = (road, n) => road !== 'peak' || n >= MOST;
const say = (o, status = 200, origin = '*') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': origin, vary: 'origin' } });
const dice = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

// which roads a version of the game has (MAP in net.js). versions from before there were longer roads don't say, and count as 1. two that have different roads can't race each other: the newer one is told why, the older one, which only knows 'none', that there is no such race
// how many riders a version of the game can show (n, MOST in net.js). versions from before there were six don't say, and know four. so with one of those in the room it takes no more than that
const manyOf = url => +url.searchParams.get('n') >= MOST ? MOST : FEW;
const mapOf = url => { const m = +url.searchParams.get('m'); return Number.isInteger(m) && m > 1 && m < 1000 ? m : 1; }, other = m => m > 1 ? 'old' : 'none';

export default {
  async fetch(req, env) {
    // an invitation: /ABCDE opens the game in the browser and goes into that room
    const url = new URL(req.url), friend = /^\/([A-Za-z]{5})\/?$/.exec(url.pathname); if (friend && req.method === 'GET') return new Response(null, { status: 302, headers: { location: '/#join=' + friend[1].toUpperCase(), 'cache-control': 'no-store' } });
    const origin = req.headers.get('origin') || (req.headers.get('sec-fetch-site') === 'same-origin' ? url.origin : '');
    if (!OURS.test(origin)) return new Response('Ridgeline', { status: 403 });
    const [, what, code] = new URL(req.url).pathname.split('/'), room = c => env.ROOMS.get(env.ROOMS.idFromName(c));
    if (what === 'new' && req.method === 'POST') {
      const road = url.searchParams.get('road');
      if (!ROADS.includes(road) || !has(road, manyOf(url))) return say({ error: 'road' }, 400, origin);
      for (let i = 0; i < 5; i++) {
        const c = Array.from({ length: 5 }, () => LETTERS[dice(LETTERS.length)]).join('');
        if (await room(c).open(road, mapOf(url))) return say({ code: c, road }, 200, origin);
      }
      return say({ error: 'busy' }, 503, origin);
    }
    if (!/^[A-Z]{5}$/.test(code || '')) return say({ error: 'none' }, 404, origin);
    if (what === 'room') { const r = await room(code).about(), m = mapOf(url); if (r && (r.m !== m || !has(r.road, manyOf(url)))) return say({ error: other(m) }, 404, origin); return say(r || { error: 'none' }, r ? 200 : 404, origin); }
    if (what === 'join' && req.headers.get('upgrade') === 'websocket') return room(code).fetch(req);
    return say({ error: 'none' }, 404, origin);
  }
};

export class Room extends DurableObject {
  // sockets sleep together with the room. what must outlast that is kept with each of them (serializeAttachment) or in the storage
  get all() { return this.ctx.getWebSockets().filter(w => w.readyState === 1).map(w => [w, w.deserializeAttachment()]).filter(([, a]) => a).sort((a, b) => a[1].since - b[1].since); }
  async open(road, m = 1) {
    if (await this.ctx.storage.get('room')) return false;
    await this.ctx.storage.put('room', { road, m, race: null, round: 0 });
    await this.ctx.storage.setAlarm(Date.now() + 10 * 60e3);
    return true;
  }
  async about() { const r = await this.ctx.storage.get('room'); return r && { road: r.road, m: r.m || 1, riders: this.all.length, most: this.room_(), racing: this.racing(r) }; }
  // how many there is room for, with somebody whose version knows n riders
  room_(n = MOST) { return this.all.reduce((k, [, a]) => Math.min(k, a.n || FEW), n); }
  // how many times round the next race goes. the first in the room chooses it. versions of the game from before there were rounds can't do more than one, so with one of those in the room it stays at that
  rounds(r, l) { return l.every(([, a]) => a.v >= 2) ? r?.rounds || 1 : 1; }
  // nobody waits for the last one longer than this: the longer the road (since map 2 three times as long) and the more rounds, the farther apart they are
  late(r) { return (r.road === 'peak' ? 5 : r.m > 1 ? 3 : 1) * (LATE + LATER * ((r.race.rounds || 1) - 1)); }
  // whether the next race may be on another road: everybody has to have a version of the game that follows there (3 and up)
  roads(l) { return l.every(([, a]) => a.v >= 3); }
  // a race is on until everybody who started has come down or left, or it got too late
  racing(r) { const l = this.all.filter(([, a]) => a.in); return !!r?.race && l.some(([, a]) => !a.time) && !(r.race.first && Date.now() > r.race.first + this.late(r)); }
  async fetch(req) {
    const r = await this.ctx.storage.get('room'), [mine, theirs] = Object.values(new WebSocketPair());
    const no = why => { theirs.accept(); theirs.send(JSON.stringify({ k: 'no', why })); theirs.close(4000, why); return new Response(null, { status: 101, webSocket: mine }); };
    if (!r) return no('none');
    const m = mapOf(new URL(req.url)); if ((r.m || 1) !== m || !has(r.road, manyOf(new URL(req.url)))) return no(other(m));
    // whoever comes back from loading another road takes the seat they had, and with it who is host. SEATS: for so long it is kept for them, and nobody else gets it: out are those who are still to come back. a room from before there were six has only a number for each seat
    const n = manyOf(new URL(req.url)), used = this.all.map(([, a]) => a.id), kept = Object.fromEntries(Object.entries(Date.now() < (r.moved?.until || 0) ? r.moved.seats : {}).map(([i, q]) => [i, typeof q === 'number' ? { since: q, n: FEW } : q])), out = Object.keys(kept).map(Number).filter(i => !used.includes(i));
    const seat = +new URL(req.url).searchParams.get('seat'), mine_ = out.includes(seat), room = out.reduce((k, i) => Math.min(k, kept[i].n), this.room_()), most = Math.min(n, room), taken = [...used, ...out], id = mine_ ? seat : Array.from({ length: most }, (_, i) => i + 1).find(i => !taken.includes(i));
    // whoever knows only four is told to update where there would be room for one more otherwise
    if (!mine_ && (taken.length >= most || !id)) return no(n > most ? 'mixed' : taken.length < room ? 'old' : 'full');
    this.ctx.acceptWebSocket(theirs);
    theirs.serializeAttachment({ id, n, since: mine_ ? kept[seat].since : Date.now(), name: '', who: 'me', wear: {}, here: false, in: false, time: 0, best: 0, last: null });
    return new Response(null, { status: 101, webSocket: mine });
  }
  // everybody is told who is in the room and how it stands
  async tell() {
    const r = await this.ctx.storage.get('room'), l = this.all.filter(([, a]) => a.here), list = l.map(([, a]) => ({ id: a.id, name: a.name, who: a.who, wear: a.wear, v: a.v, in: a.in, time: a.time, best: a.best, last: a.last }));
    for (const [w, a] of l) this.send(w, { k: 'room', you: a.id, host: list[0]?.id, road: r?.road, rounds: r?.rounds || 1, able: this.rounds(r, l), most: this.room_(), roads: this.roads(l), racing: this.racing(r), list });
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
      a.v = Number.isInteger(d.v) && d.v > 1 ? Math.min(d.v, 4) : 1; a.here = true; w.serializeAttachment(a); return this.tell();
    }
    const r = await this.ctx.storage.get('room'); if (!r) return;
    if (d.k === 'rounds') {
      if (this.all.find(([, b]) => b.here)?.[1].id !== a.id || !Number.isInteger(d.n) || d.n < 1 || d.n > ROUNDS || d.n === r.rounds) return;
      r.rounds = d.n; await this.ctx.storage.put('room', r); return this.tell();
    }
    // the first in the room picks another road for the next race. everybody is told, loads it and comes back to their seat
    if (d.k === 'road') {
      const l = this.all.filter(([, b]) => b.here); if (l[0]?.[1].id !== a.id || !ROADS.includes(d.road) || d.road === r.road || this.racing(r) || !this.roads(l) || !l.every(([, b]) => has(d.road, b.n || FEW))) return;
      r.road = d.road; r.race = null; r.moved = { until: now + SEATS, seats: Object.fromEntries(l.map(([, b]) => [b.id, { since: b.since, n: b.n || FEW }])) };
      for (const [o, b] of l) { b.in = false; b.time = b.best = 0; b.last = null; o.serializeAttachment(b); }
      await this.ctx.storage.put('room', r); return this.tell();
    }
    if (d.k === 'go') {
      const l = this.all.filter(([, b]) => b.here); if (l[0]?.[1].id !== a.id || l.length < 2 || this.racing(r)) return;
      // who stands in front changes from race to race
      r.round++; const ids = l.map(([, b]) => b.id), grid = ids.map((_, i) => ids[(i + r.round) % ids.length]); r.race = { at: now + LEAD, first: 0, rounds: this.rounds(r, l) }; await this.ctx.storage.put('room', r);
      for (const [o, b] of l) { b.in = true; b.time = b.best = 0; b.last = null; o.serializeAttachment(b); }
      await this.tell(); const go = { k: 'go', at: r.race.at, ride: 2 + dice(40), salt: dice(1e5), grid, rounds: r.race.rounds }; for (const [o] of l) this.send(o, go); return;
    }
    if (d.k === 'done' && a.in && !a.time && r.race && now > r.race.at + 20e3 * (r.race.rounds || 1)) {
      // best: the quickest round. last: how it went, still to be seen in the room when everybody is back there
      const n = r.race.rounds || 1; a.time = Math.min(999 * n, Math.max(20 * n, +d.t || 999 * n)); a.best = n > 1 && d.best > 5 ? Math.min(a.time, +d.best) : 0; a.last = { t: a.time, best: a.best, n }; w.serializeAttachment(a);
      if (!r.race.first) { r.race.first = now; await this.ctx.storage.put('room', r); await this.ctx.storage.setAlarm(now + this.late(r) + 500); }
      return this.tell();
    }
    if (d.k === 'out') { a.in = false; a.time = a.best = 0; w.serializeAttachment(a); return this.tell(); }
  }
  async webSocketClose(w) { this.tally?.delete(w); w.serializeAttachment(null); try { w.close(); } catch (e) { } await this.tell(); if (!this.all.length) await this.ctx.storage.setAlarm(Date.now() + 3 * 60e3); }
  webSocketError(w) { return this.webSocketClose(w); }
  // empty for a while: the code is free again
  async alarm() { if (this.all.length) { await this.tell(); return this.ctx.storage.setAlarm(Date.now() + 10 * 60e3); } await this.ctx.storage.deleteAll(); }
}
