// The connection to the race server, smoothing for cats that other machines move, and the race messages
// both ways. No DOM here, so test.mjs runs whole online races through it.
import { use, applySnap, snap, coast, credit, AIMED, BOX_RESPAWN, DT } from "./sim.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname);
// Locally: cd server && npm install && npm run dev (sudoku's race server uses 8787).
export const RACE_URL = local ? `ws://${globalThis.location.hostname}:8788` : "wss://zoomies-race.app-priyesh.workers.dev";

// Usage stats (server/stats.js): the live game only. Nobody waits for it, and a failure is nobody's problem.
export const countPlay = (play) => { if (!local) fetch(`${RACE_URL.replace(/^ws/, "http")}/play`, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify(play) }).catch(() => {}); };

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

// Other cats. Updates come over TCP, which on phones bunches them and stalls for a second or more, so cats drawn
// straight from updates froze and snapped. Instead this phone runs every other cat with the real physics (sim.js
// coast), from its newest update forward, and each new update or jump eases in as a correction:
// - Bots ("b", the server runs them): their jumps are guessed with their own jump logic, which is what they do.
// - People ("p", their phone runs them): their phone sends every jump press the moment it happens, so up to the
//   newest word from them their real presses are replayed. Only the short stretch not heard yet is guessed.
// Both are drawn at the sender's time as of "now minus their quickest recent delay", so close to the present.
// bufs[i] holds one cat's state: `last` (newest update { t, s }, t: the sender's race time, ms), `presses` (a
// person's jump press times), `heard` (the newest sender time any word from them covers), `gaps` (how late recent
// words were, plus the clock difference), `lag` (the delay drawn at, eased), the physics copy `ghost`, and `err`,
// the correction still being eased in.
const HOLD = 1500; // no word for this long: the cat really stopped or left, so stop guessing
const EASE = Math.exp(-DT / 0.1); // corrections fade over ~100 ms...
// ...but add at most 4 px a step, so big ones glide, and stop when too small to see.
const fade = (e) => (Math.abs(e) < 0.05 ? 0 : Math.abs(e * (1 - EASE)) > 4 ? e - Math.sign(e) * 4 : e * EASE);
const STEP = DT * 1000; // one sim step, ms
// The delay to draw at: the quickest word of the last 10 s. It eases 100 ms a second at most (see stepRemotes), so
// when that quickest word drops out of the window the cat's speed never visibly jumps.
const lagFor = (gaps) => Math.min(...gaps);

function heardFrom(buf, now, t) {
  (buf.gaps ??= []).push(now - t);
  if (buf.gaps.length > 200) buf.gaps.shift();
  buf.lagWant = lagFor(buf.gaps);
  buf.seenAt = now;
  buf.fresh = true;
}

export function feed(buf, s, now, t = now, kind = "b") {
  if (kind !== buf.mode) buf.ghost = null; // a person who left: the server's bot takes over their cat
  buf.mode = kind;
  buf.presses ??= [];
  buf.last = { t, s };
  if (kind === "p") buf.heard = Math.max(buf.heard ?? -Infinity, t);
  heardFrom(buf, now, t);
}

// A person pressed jump at their race time t (ms).
export function feedPress(buf, now, t) {
  if (!Number.isFinite(t) || buf.mode === "b") return;
  (buf.presses ??= []).push(t);
  buf.heard = Math.max(buf.heard ?? -Infinity, t);
  heardFrom(buf, now, t);
}

// This step's jump input for a ghost at sender time t: the real one if we've heard that far, else a guess (undefined).
// Times are rounded to the ms, so a step within half a step of what we've heard counts as heard.
const inputAt = (buf, t) => (buf.mode === "p" && t < buf.heard + STEP / 2 ? buf.presses.some((p) => Math.abs(p - t) < STEP / 2) : undefined);

// A physics copy of cat r from its newest update, run forward to sender time `to`.
function ghostFrom(w, r, buf, to) {
  const { s, t } = buf.last, g = { ...r, mem: {}, prev: { ...r.prev }, at: t };
  applySnap(g, s);
  if (buf.presses) buf.presses = buf.presses.filter((p) => p > t - 200); // older ones are in the update already
  const early = buf.mode === "p" && buf.presses.findLast((p) => p <= t && p > t - 100); // pressed in the air just before:
  g.buffer = early ? 0.1 - (t - early) / 1000 : 0; // it still jumps on landing
  for (let k = Math.min(90, Math.round((to - t) / STEP)); k > 0; k--) coastGhost(w, g, buf);
  return g;
}
function coastGhost(w, g, buf) {
  g.at += STEP;
  coast(w, g, inputAt(buf, g.at));
}

// Once per sim step, before step(): move every other cat one step, taking in any new updates.
export function stepRemotes(w, me, bufs, now) {
  for (const r of w.runners) {
    const buf = bufs[r.i];
    if (r.i === me || !buf?.last) continue;
    const running = now - buf.seenAt < HOLD && r.done == null; // home: its owner stops sending
    if (buf.ghost && running) coastGhost(w, buf.ghost, buf);
    buf.err ??= { x: 0, y: 0 };
    buf.err.x = fade(buf.err.x); buf.err.y = fade(buf.err.y);
    buf.lag = buf.lag == null ? buf.lagWant : buf.lag + Math.max(-0.1 * STEP, Math.min(0.1 * STEP, buf.lagWant - buf.lag));
    if (buf.fresh || !buf.ghost) { // new word from a moment ago: replay from the newest update forward to now
      buf.fresh = false;
      const g = ghostFrom(w, r, buf, now - buf.lag), old = buf.ghost;
      if (old) buf.err = { x: old.x + buf.err.x - g.x, y: old.y + buf.err.y - g.y };
      else if (r.px != null && r.x) buf.err = { x: r.x + r.vx * DT - g.x, y: r.y + r.vy * DT - g.y }; // carry on from where it's drawn
      if (Math.hypot(buf.err.x, buf.err.y) > 400) buf.err = { x: 0, y: 0 }; // a respawn or a swap: jump there
      buf.ghost = g;
    }
    const g = buf.ghost, x = g.x + buf.err.x, y = g.y + buf.err.y, jumped = Math.abs(x - r.x) > 400;
    r.px = r.x; r.py = r.y; // where it was last step, for smooth drawing between steps
    applySnap(r, snap(g)); // status flags
    Object.assign(r, { x, y, vx: g.vx, vy: g.vy });
    if (jumped) { r.px = r.x; r.py = r.y; }
  }
}

// Clock sync with the room. samples: [{ sent, recv, server }] from pings (sent, recv: this phone's clock; server:
// the room's clock when it answered). The quickest round trips say the most, so the room's clock minus ours is the
// median over the three quickest, assuming each trip took half the round trip.
export function clockOffset(samples) {
  const best = [...samples].sort((a, b) => a.recv - a.sent - (b.recv - b.sent)).slice(0, 3);
  const offs = best.map((p) => p.server - (p.sent + p.recv) / 2).sort((a, b) => a - b);
  return offs.length ? offs[Math.floor(offs.length / 2)] : null;
}
// The room's race time (s) on this phone's clock `now` (ms).
export const raceClock = (offset, startAt, now) => (offset == null || startAt == null ? null : (now + offset - startAt) / 1000);
// Keep our race clock on the room's: returns the new step accumulator. In the countdown nothing moves, so go straight
// there. Far behind (a throttled tab): catch up at once, at most 3 s a frame. Otherwise nudge by at most 1 ms a
// frame, so our own cat's speed barely changes.
export function steer(t, want, acc) {
  if (want == null) return acc;
  const d = want - (t + acc);
  return acc + (t < 0 ? d : d > 0.25 ? Math.min(d, 3) : Math.max(-0.001, Math.min(0.001, d * 0.1)));
}

// A race message from the server, applied to our world.
export function applyRace(w, me, msg, bufs, now) {
  switch (msg.type) {
    case "p": if (msg.i !== me && bufs[msg.i]) { feed(bufs[msg.i], msg.s, now, msg.t, "p"); logArrival(bufs, msg.i, msg.t, now); } break;
    case "j": if (msg.i !== me && bufs[msg.i]) feedPress(bufs[msg.i], now, msg.t); break;
    case "b": for (const [i, ...s] of msg.l) if (i !== me && bufs[i]) feed(bufs[i], s, now, msg.t, "b"); logArrival(bufs, "b", msg.t, now); break;
    case "used":
      if (msg.i === me && !AIMED.has(msg.kind)) break; // we used it the moment we fired (an older server still echoes it)
      if (w.runners[msg.i]) use(w, w.runners[msg.i], msg.kind, msg.target);
      break;
    case "box": if (w.boxes[msg.b]) w.boxes[msg.b].until = w.t + BOX_RESPAWN; break;
    case "item": {
      const r = w.runners[me];
      r.claiming = 0;
      if (msg.kind) { r.held = msg.kind; w.events.push({ type: "pickup", i: me, kind: msg.kind }); }
      break;
    }
    case "ev":
      if (msg.i === me) break;
      w.events.push({ ...msg.e, i: msg.i });
      if (msg.e.type === "hit" && msg.e.by === me) credit(w.runners[me], msg.e.use ?? null); // our power-up got them, on their machine
      break;
  }
}

// Delivery timings, so tools/replay.mjs can measure what an unreliable transport (UDP) would change on real networks.
// Per sender (a person's slot, or "b" for the server's bot updates): [sender time, arrival] of each position update.
function logArrival(bufs, key, t, now) {
  if (Number.isFinite(t) && Number.isFinite(now)) ((bufs.arrivals ??= {})[key] ??= []).push([t, now]);
}
export const TRACE_LEN = 1000; // updates a trace message holds (50 s): 2 bytes each, so ~2.7 KB of base64, under the room's 4000
// The race's timings as anonymous `trace` messages: no names, ids or positions. Each update is 2 bytes: how long
// after the last one it was sent (in sim steps, so a sender's throttled tab shows), and how late it arrived compared
// with that sender's quickest (8 ms units, up to 2 s). Clock offsets cancel out: only differences are kept.
export function traceMsgs(bufs, net = null) {
  const out = [];
  for (const [key, list] of Object.entries(bufs.arrivals ?? {})) {
    const min = Math.min(...list.map(([t, at]) => at - t));
    for (let k = 0; k < list.length; k += TRACE_LEN) {
      const part = list.slice(k, k + TRACE_LEN), bytes = [];
      part.forEach(([t, at], j) => bytes.push(j ? Math.min(255, Math.max(0, Math.round((t - part[j - 1][0]) / STEP))) : 0, Math.min(255, Math.round((at - t - min) / 8))));
      if (part.length > 20) out.push({ type: "trace", k: key === "b" ? "b" : "p", net, d: btoa(String.fromCharCode(...bytes)) });
    }
  }
  return out;
}

// (Re)joined mid-race: pick our cat up where the room has it. fresh: the page was just loaded, so take the room's clock too.
// Nobody knows when we were last hit meanwhile, so the count to Untouchable starts again.
export function rejoin(w, me, msg, fresh) {
  const r = w.runners[me];
  applySnap(r, msg.snaps[me]); r.px = r.x; r.py = r.y;
  if (fresh) Object.assign(w, { t: msg.t, twist: msg.twist });
  r.held = msg.held; r.hitAt = w.t;
}

// The server's standings: who's home, in what place.
export function applyStandings(w, slots) {
  slots?.forEach((s, i) => { if (s.done != null && w.runners[i]) Object.assign(w.runners[i], { done: s.done, place: s.place }); });
}

// What our cat did that the server needs to hear about. Call after each step (before its position goes out, so a
// jump is never heard after a later position); each event is sent once, however often this is called.
export function outgoing(w, me, send) {
  for (const e of w.events) {
    if (e.i !== me || e.sent) continue;
    e.sent = true;
    if (e.type === "press") send({ type: "jump", t: e.t });
    if (e.type === "claim") send({ type: "claim", b: e.b });
    if (e.type === "fire") send({ type: "use", ...(e.local && { local: true }) });
    if (e.type === "finish") send({ type: "finish" });
    if (e.type === "hit" || e.type === "block") send({ type: "ev", e: { type: e.type, kind: e.kind ?? null, ...(e.by != null && { by: e.by }), ...(e.use != null && { use: e.use }) } });
  }
}
export const posMsg = (w, me) => ({ type: "pos", t: Math.round(w.t * 1000), s: snap(w.runners[me]) });
