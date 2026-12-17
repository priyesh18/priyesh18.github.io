// The connection to the race server, smoothing for cats that other machines move, and the race messages
// both ways. No DOM here, so test.mjs runs whole online races through it.
import { use, applySnap, snap, BOX_RESPAWN } from "./sim.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname);
// Locally: cd server && npx wrangler dev --port 8788 (sudoku's race server uses 8787).
export const RACE_URL = local ? `ws://${globalThis.location.hostname}:8788` : "wss://betterrun-race.safal-priyesh.workers.dev";
export const DELAY = 100; // other cats are drawn this far in the past, so there are two snapshots to slide between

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

// buf: [[receivedAt, snap], ...] oldest first. snap = [x, y, vx, vy, flags, lap].
export function feed(buf, s, now) {
  buf.push([now, s]);
  if (buf.length > 30) buf.shift();
}

// Where a remote cat was at time t: slide between the two snapshots around t, or keep it moving for a moment if
// the next one is late (a dropped packet), then hold still.
export function sample(buf, t) {
  if (!buf.length) return null;
  let k = buf.length - 1;
  while (k > 0 && buf[k - 1][0] > t) k--;
  const [t1, b] = buf[k];
  if (k === 0 || t >= t1) {
    const ahead = Math.min(Math.max(0, t - t1), 250) / 1000;
    return [b[0] + b[2] * ahead, b[1], b[2], b[3], b[4], b[5]];
  }
  const [t0, a] = buf[k - 1], f = (t - t0) / (t1 - t0 || 1);
  if (Math.abs(b[0] - a[0]) > 400) return f < 0.5 ? a : b; // a respawn or a swap: jump, don't slide through walls
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[2], b[3], b[4], b[5]];
}

// Put every other cat where it was DELAY ms ago.
export function placeRemotes(w, me, bufs, now) {
  for (const r of w.runners) {
    if (r.i === me) continue;
    const s = sample(bufs[r.i], now - DELAY);
    if (s) { applySnap(r, s); r.px = r.x; r.py = r.y; }
  }
}

// A race message from the server, applied to our world.
export function applyRace(w, me, msg, bufs, now) {
  switch (msg.type) {
    case "p": if (msg.i !== me && bufs[msg.i]) feed(bufs[msg.i], msg.s, now); break;
    case "b": for (const [i, ...s] of msg.l) if (i !== me && bufs[i]) feed(bufs[i], s, now); break;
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
export const posMsg = (w, me) => ({ type: "pos", s: snap(w.runners[me]) });
