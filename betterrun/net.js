// The connection to the race server, smoothing for cats that other machines move, and the race messages
// both ways. No DOM here, so test.mjs runs whole online races through it.
import { use, applySnap, snap, BOX_RESPAWN } from "./sim.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname);
// Locally: cd server && npm install && npm run dev (sudoku's race server uses 8787).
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

// buf: [[sentAt, snap], ...] oldest first, on the sender's race clock (ms). snap = [x, y, vx, vy, flags, lap].
// Placing snapshots by when they were sent, not when they arrived, keeps network jitter off the screen.
// buf.lag is how far behind the sender we play back: the smallest delay of the last second (the least-held-up
// packet), so late or bunched packets don't move it, but a real change in the connection does, within a second.
export function feed(buf, s, now, t = now) {
  buf.push([t, s]);
  if (buf.length > 30) buf.shift();
  (buf.gaps ??= []).push(now - t);
  if (buf.gaps.length > 20) buf.gaps.shift();
  buf.target = Math.min(...buf.gaps);
  buf.lag ??= buf.target;
}

// Where a remote cat was at sender time t: slide between the two snapshots around t, or keep it moving for a
// moment if the next one is late (a dropped packet), then hold still.
export function sample(buf, t) {
  if (!buf.length) return null;
  let k = buf.length - 1;
  while (k > 0 && buf[k - 1][0] > t) k--;
  const [t1, b] = buf[k];
  if (k === 0 || t >= t1) {
    const ahead = Math.min(Math.max(0, t - t1), 100) / 1000;
    return [b[0] + b[2] * ahead, b[1] + b[3] * ahead, b[2], b[3], b[4], b[5]];
  }
  const [t0, a] = buf[k - 1], f = (t - t0) / (t1 - t0 || 1);
  if (Math.abs(b[0] - a[0]) > 400) return f < 0.5 ? a : b; // a respawn or a swap: jump, don't slide through walls
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[2], b[3], b[4], b[5]];
}

// Ease buf.lag toward its target by at most 10% of the time passed, so playback speeds up or slows down a
// little instead of jumping. Returns the sender time to draw at now.
function playhead(buf, now) {
  const dt = Math.max(0, now - (buf.playedAt ?? now));
  buf.playedAt = now;
  buf.lag += Math.max(-0.1 * dt, Math.min(0.1 * dt, buf.target - buf.lag));
  return now - buf.lag - DELAY;
}

// Put every other cat where it was DELAY ms ago.
export function placeRemotes(w, me, bufs, now) {
  for (const r of w.runners) {
    if (r.i === me) continue;
    const buf = bufs[r.i];
    const s = buf?.length && sample(buf, playhead(buf, now));
    if (s) { applySnap(r, s); r.px = r.x; r.py = r.y; }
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
