// The connection to the race server, smoothing for cats that other machines move, and the race messages
// both ways. No DOM here, so test.mjs runs whole online races through it.
import { use, applySnap, snap, coast, BOX_RESPAWN, DT } from "./sim.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname);
// Locally: cd server && npm install && npm run dev (sudoku's race server uses 8787).
export const RACE_URL = local ? `ws://${globalThis.location.hostname}:8788` : "wss://betterrun-race.safal-priyesh.workers.dev";

export function openSocket(path, onMsg, onClose) {
  const ws = new WebSocket(RACE_URL + path);
  ws.onmessage = (e) => { try { onMsg(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  ws.onclose = () => onClose(ws);
  return {
    ws,
    send: (msg) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg)),
    close: () => { ws.onclose = null; ws.close(); },
  };
}

// Other cats: this phone runs them itself with the real physics (sim.js coast), and each network update only
// corrects them, easing in. Updates come over TCP, which stalls for up to a second or more on phones, and
// drawing cats straight from updates made them freeze and then snap.
// bufs[i] holds one cat's newest update { t, s } (t: the sender's race time, ms), `gaps` (how long recent
// updates took, ms, plus the clock difference), the predicted cat `ghost`, and `err`, the correction still
// being eased in.
const HOLD = 1500; // no word for this long: the cat really stopped or left, so stop guessing
const EASE = Math.exp(-DT / 0.1); // corrections fade over ~100 ms

export function feed(buf, s, now, t = now) {
  (buf.gaps ??= []).push(now - t);
  if (buf.gaps.length > 20) buf.gaps.shift();
  buf.last = { t, s };
  buf.fresh = true;
}

// Once per sim step, before step(): move every other cat one step, taking in any new update.
export function stepRemotes(w, me, bufs, now) {
  for (const r of w.runners) {
    const buf = bufs[r.i];
    if (r.i === me || !buf?.last) continue;
    if (buf.ghost && now - buf.seenAt < HOLD && r.done == null) coast(w, buf.ghost); // home: its owner stops sending
    buf.err ??= { x: 0, y: 0 };
    buf.err.x *= EASE; buf.err.y *= EASE;
    if (buf.fresh) {
      buf.fresh = false;
      buf.seenAt = now;
      // The update is from a moment ago: replay it forward to now. The least-delayed recent update sets "now".
      const g = { ...r, mem: {}, prev: { ...r.prev } };
      applySnap(g, buf.last.s);
      const age = now - Math.min(...buf.gaps) - buf.last.t;
      for (let k = Math.min(90, Math.round(age / 1000 / DT)); k > 0; k--) coast(w, g);
      const old = buf.ghost;
      buf.err = old ? { x: old.x + buf.err.x - g.x, y: old.y + buf.err.y - g.y } : { x: 0, y: 0 };
      if (Math.hypot(buf.err.x, buf.err.y) > 400) buf.err = { x: 0, y: 0 }; // a respawn or a swap: jump, don't glide through walls
      buf.ghost = g;
    }
    const g = buf.ghost, jumped = Math.abs(g.x + buf.err.x - r.x) > 400;
    r.px = r.x; r.py = r.y; // where it was last step, for smooth drawing between steps
    applySnap(r, snap(g)); // status flags
    Object.assign(r, { x: g.x + buf.err.x, y: g.y + buf.err.y, vx: g.vx, vy: g.vy });
    if (jumped) { r.px = r.x; r.py = r.y; }
  }
}

// A race message from the server, applied to our world.
export function applyRace(w, me, msg, bufs, now) {
  switch (msg.type) {
    case "p": if (msg.i !== me && bufs[msg.i]) feed(bufs[msg.i], msg.s, now, msg.t); break;
    case "b": for (const [i, ...s] of msg.l) if (i !== me && bufs[i]) feed(bufs[i], s, now, msg.t); break;
    case "used": if (w.runners[msg.i]) use(w, w.runners[msg.i], msg.kind, msg.target, msg.copied); break;
    case "box": if (w.boxes[msg.b]) w.boxes[msg.b].until = w.t + BOX_RESPAWN; break;
    case "item": {
      const r = w.runners[me];
      r.claiming = 0;
      if (msg.kind) { r.held = msg.kind; w.events.push({ type: "pickup", i: me, kind: msg.kind }); }
      break;
    }
    case "ev": if (msg.i !== me) w.events.push({ ...msg.e, i: msg.i }); break;
  }
}

// The server's standings: who's home, in what place.
export function applyStandings(w, slots) {
  slots?.forEach((s, i) => { if (s.done != null && w.runners[i]) Object.assign(w.runners[i], { done: s.done, place: s.place }); });
}

// What our cat did that the server needs to hear about. Call after each step, before the events are cleared.
export function outgoing(w, me, send) {
  for (const e of w.events) {
    if (e.i !== me) continue;
    if (e.type === "claim") send({ type: "claim", b: e.b });
    if (e.type === "fire") send({ type: "use" });
    if (e.type === "finish") send({ type: "finish" });
    if (e.type === "hit" || e.type === "block" || e.type === "fall") send({ type: "ev", e: { type: e.type, kind: e.kind ?? null } });
  }
}
export const posMsg = (w, me) => ({ type: "pos", t: Math.round(w.t * 1000), s: snap(w.runners[me]) });
