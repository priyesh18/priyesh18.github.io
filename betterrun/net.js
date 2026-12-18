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

// Other cats. Updates come over TCP, which on phones bunches them and stalls for a second or more, so cats drawn
// straight from updates froze and snapped. Two kinds, by who runs the cat:
// - Bots ("b", the server runs them): this phone runs them too, with the real physics and their own jump logic
//   (sim.js coast), so it guesses them right; each update replays forward to now and eases in as a correction.
// - People ("p", their phone runs them): their jumps can't be guessed, so they're drawn a moment in the past,
//   sliding between real updates: exactly the path they ran. Only in a stall does physics keep them going.
// bufs[i] holds one cat's updates: [[t, s], ...] for a person (t: the sender's race time, ms), `last` (the newest),
// `gaps` (how long recent updates took plus the clock difference, ms), the physics copy `ghost` while it's being
// run, and `err`, the correction still being eased in.
const HOLD = 1500; // no word for this long: the cat really stopped or left, so stop guessing
const EASE = Math.exp(-DT / 0.1); // corrections fade over ~100 ms...
// ...but add at most 4 px a step, so big ones glide, and stop when too small to see.
const fade = (e) => (Math.abs(e) < 0.05 ? 0 : Math.abs(e * (1 - EASE)) > 4 ? e - Math.sign(e) * 4 : e * EASE);
// People are drawn this far behind: one send interval plus how late most (90%) recent updates were, so there's
// nearly always a real update to slide to. 100-300 ms, eased so their speed never visibly jumps.
const behindFor = (gaps) => { const late = gaps.map((g) => g - Math.min(...gaps)).sort((a, b) => a - b); return Math.max(100, Math.min(300, 50 + late[Math.floor(late.length * 0.9)])); };

export function feed(buf, s, now, t = now, kind = "b") {
  (buf.gaps ??= []).push(now - t);
  if (buf.gaps.length > 60) buf.gaps.shift(); // the last 3 s
  if (kind === "p") {
    if (buf.length && t <= buf[buf.length - 1][0]) return; // older than what we have: never on TCP, but keep the order safe
    buf.push([t, s]);
    if (buf.length > 30) buf.shift();
  }
  if (kind !== buf.mode) buf.ghost = null; // a person who left: the server's bot takes over their cat
  buf.mode = kind;
  buf.last = { t, s };
  buf.seenAt = now;
  buf.fresh = true;
}

// Where a person's cat was at sender time t, between the updates around it (or the nearest end).
function between(buf, t) {
  let k = buf.length - 1;
  while (k > 0 && buf[k - 1][0] > t) k--;
  const [t1, b] = buf[k];
  if (k === 0 || t >= t1) return b;
  const [t0, a] = buf[k - 1], f = (t - t0) / (t1 - t0 || 1);
  if (Math.abs(b[0] - a[0]) > 400) return f < 0.5 ? a : b; // a respawn or a swap: jump, don't slide through walls
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[2], b[3], b[4], b[5]];
}

// A physics copy of cat r from update s, run forward `ms`.
function ghostFrom(w, r, s, ms) {
  const g = { ...r, mem: {}, prev: { ...r.prev } };
  applySnap(g, s);
  for (let k = Math.min(90, Math.round(ms / 1000 / DT)); k > 0; k--) coast(w, g);
  return g;
}

// Once per sim step, before step(): move every other cat one step, taking in any new updates.
export function stepRemotes(w, me, bufs, now) {
  for (const r of w.runners) {
    const buf = bufs[r.i];
    if (r.i === me || !buf?.last) continue;
    const running = now - buf.seenAt < HOLD && r.done == null; // home: its owner stops sending
    if (buf.ghost && running) coast(w, buf.ghost);
    buf.err ??= { x: 0, y: 0 };
    buf.err.x = fade(buf.err.x); buf.err.y = fade(buf.err.y);
    const lag = Math.min(...buf.gaps); // the least-delayed recent update: the sender's clock as seen from here
    const fresh = buf.fresh;
    buf.fresh = false;
    // Switching what the cat follows: carry on from where it's drawn, and ease the difference away.
    const ease = (x, y) => {
      buf.err = { x: r.x + r.vx * DT - x, y: r.y + r.vy * DT - y };
      if (Math.hypot(buf.err.x, buf.err.y) > 400) buf.err = { x: 0, y: 0 }; // a respawn or a swap: jump there
    };
    let s;
    if (buf.mode === "p") {
      const want = behindFor(buf.gaps);
      buf.behind = buf.behind == null ? want : buf.behind + Math.max(-0.1 * DT * 1000, Math.min(0.1 * DT * 1000, want - buf.behind));
      const t = now - lag - buf.behind, newest = buf[buf.length - 1];
      if (t <= newest[0]) {
        s = between(buf, t);
        if (buf.ghost) { buf.ghost = null; ease(s[0], s[1]); } // updates caught up after a stall
      } else {
        if (!buf.ghost || fresh) { // a stall: run it on from the newest update
          const g = ghostFrom(w, r, newest[1], t - newest[0]);
          if (r.px != null) ease(g.x, g.y);
          buf.ghost = g;
        }
        s = snap(buf.ghost);
      }
    } else {
      if (fresh || !buf.ghost) { // the update is from a moment ago: replay it forward to now
        const g = ghostFrom(w, r, buf.last.s, now - lag - buf.last.t), old = buf.ghost;
        if (old) {
          buf.err = { x: old.x + buf.err.x - g.x, y: old.y + buf.err.y - g.y };
          if (Math.hypot(buf.err.x, buf.err.y) > 400) buf.err = { x: 0, y: 0 };
        } else if (r.px != null && r.x) ease(g.x, g.y);
        buf.ghost = g;
      }
    }
    const g = buf.mode === "p" && !buf.ghost ? null : buf.ghost;
    const x = (g ? g.x : s[0]) + buf.err.x, y = (g ? g.y : s[1]) + buf.err.y, jumped = Math.abs(x - r.x) > 400;
    r.px = r.x; r.py = r.y; // where it was last step, for smooth drawing between steps
    applySnap(r, g ? snap(g) : s); // status flags
    Object.assign(r, { x, y }, g ? { vx: g.vx, vy: g.vy } : {});
    if (jumped) { r.px = r.x; r.py = r.y; }
  }
}

// A race message from the server, applied to our world.
export function applyRace(w, me, msg, bufs, now) {
  switch (msg.type) {
    case "p": if (msg.i !== me && bufs[msg.i]) feed(bufs[msg.i], msg.s, now, msg.t, "p"); break;
    case "b": for (const [i, ...s] of msg.l) if (i !== me && bufs[i]) feed(bufs[i], s, now, msg.t, "b"); break;
    case "used": if (w.runners[msg.i]) use(w, w.runners[msg.i], msg.kind, msg.target); break;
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
      if (msg.e.type === "hit" && msg.e.by === me) w.runners[me].landed++; // our power-up got them, on their machine
      break;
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
    if (e.type === "hit" || e.type === "block" || e.type === "fall") send({ type: "ev", e: { type: e.type, kind: e.kind ?? null, ...(e.by != null && { by: e.by }) } });
  }
}
export const posMsg = (w, me) => ({ type: "pos", t: Math.round(w.t * 1000), s: snap(w.runners[me]) });
