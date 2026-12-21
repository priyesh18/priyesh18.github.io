// Everything on the canvas is drawn here from shapes: no image files. World units are pixels at 32 px per tile.
import { ROWS } from "./tracks.js";
import { T, CAT_W, CAT_H, LAPS, POWERS, EFFECT, tile, placeOf } from "./sim.js";

const OUT = "#1d1530";
// Each breed: colours and markings (look), its silhouette (body), how it runs (gait), what it does on the start
// line (idle) and at the finish (win). body: len and girth are the body's half-length and half-height, leg is
// the leg length, head the head's radius, ear how much bigger than usual its ears are, tail the tail's width and
// tailLen its length. gait: freq (strides per default stride), stride and bob in px, lift (a front-leg prance in px)
// and waddle (a side roll in radians). All drawing only: every cat is the same 30x26 box in the race.
export const CATS = [
  { name: "Ginger Tabby", fur: "#f08a3c", dark: "#b8561a", chest: "#ffd9b3", eye: "#7ccf4a", look: "stripes",
    body: { len: 13, girth: 7.8, leg: 7, head: 8, ear: 0, tail: 4.5, tailLen: 1 }, gait: { freq: 1, stride: 4, bob: 1.6 }, idle: "stretch", win: "rear" },
  { name: "Black Cat", fur: "#2b2733", dark: "#151219", chest: "#2b2733", eye: "#ffd23f", look: "plain",
    body: { len: 13.5, girth: 6.6, leg: 6.2, head: 7.6, ear: 0.5, tail: 3.5, tailLen: 1.25 }, gait: { freq: 0.9, stride: 4.5, bob: 0.5 }, idle: "flick", win: "blink" },
  { name: "Siamese", fur: "#f4e8d4", dark: "#5b3f30", chest: "#fff7e8", eye: "#45a6ff", look: "points",
    body: { len: 14, girth: 6.4, leg: 8, head: 7.2, ear: 2, tail: 3, tailLen: 1.35, wedge: true }, gait: { freq: 1, stride: 3.5, bob: 1.2, lift: 3 }, idle: "yowl", win: "sing" },
  { name: "Sphynx", fur: "#f0b7a6", dark: "#cf8a78", chest: "#f7ccbe", eye: "#8bd36a", look: "sphynx",
    body: { len: 11.5, girth: 5.8, leg: 9.5, head: 7.6, ear: 5, tail: 2.5, tailLen: 1.1 }, gait: { freq: 1.45, stride: 3, bob: 1 }, idle: "shiver", win: "spin" },
  { name: "Maine Coon", fur: "#8b6a4e", dark: "#4d3826", chest: "#eadbc5", eye: "#e8a531", look: "coon",
    body: { len: 15, girth: 9, leg: 7.5, head: 8.8, ear: 1, tail: 8, tailLen: 1.05 }, gait: { freq: 0.75, stride: 5, bob: 2.6 }, idle: "tall", win: "roar" },
  { name: "Tuxedo", fur: "#24232a", dark: "#111014", chest: "#ffffff", eye: "#9be06a", look: "tuxedo",
    body: { len: 13, girth: 7.6, leg: 7, head: 8, ear: 0, tail: 4.5, tailLen: 1 }, gait: { freq: 1.1, stride: 4, bob: 1.2 }, idle: "groom", win: "bow" },
  { name: "Calico", fur: "#fbf6ee", dark: "#2a2420", chest: "#fbf6ee", eye: "#d4a62a", look: "calico",
    body: { len: 11.5, girth: 7, leg: 6.5, head: 7.6, ear: 0, tail: 4, tailLen: 0.95 }, gait: { freq: 1.2, stride: 3.5, bob: 2 }, idle: "wiggle", win: "strut" },
  { name: "Scottish Fold", fur: "#9ba4ae", dark: "#6a727c", chest: "#d9dee3", eye: "#f2a93b", look: "fold",
    body: { len: 12, girth: 8.6, leg: 5.5, head: 9, ear: 0, tail: 5, tailLen: 0.85 }, gait: { freq: 1.1, stride: 3, bob: 0.8, waddle: 0.07 }, idle: "loaf", win: "buddha" },
];

const ell = (ctx, x, y, rx, ry, fill, stroke = true) => {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
};
const poly = (ctx, pts, fill) => {
  ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
};
const line = (ctx, x1, y1, x2, y2, color, width) => {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
};

// ---- the start and the finish, on screen only. The sim starts all 4 cats on one spot and runs them on past the line.
const SPREAD = [-60, -20, 20, 60];
// For the countdown the cats stand a cat-width apart, then slide together over the first 0.6 s.
export const startSpread = (i, t) => (t < 0 ? 1 : (1 - Math.min(1, t / 0.6)) ** 2) * (SPREAD[i] ?? 0);
const stopAt = (i) => 118 + (SPREAD[i] ?? 0); // px past the finish where a cat comes to rest, each in its own spot
// Where cat r, at sim x, is drawn (and where the camera looks for your cat).
export function shownX(w, r, x) {
  const F = LAPS * w.W, s = stopAt(r.i);
  return x < F ? x + startSpread(r.i, w.t) : F + s * (1 - Math.exp(-(x - F) / s)); // skids to a stop
}
const home = (w, r, x) => x >= LAPS * w.W + stopAt(r.i) * 1.2; // stopped enough for its victory pose

// ---- the rig. Points are relative to the middle of the feet, facing right.
const bodyY = (B) => -(B.leg + 1) - B.girth * 0.67;
// Where a breed's head sits (the HUD centres its little round portraits on it).
export const headOf = (cat) => { const B = CATS[cat].body; return [B.len * 0.77, bodyY(B) - 6 - (B.head - 8) * 0.5]; };

const smooth = (q) => q * q * (3 - 2 * q);
const pulse = (t, period, hold = 0.5) => smooth(Math.min(1, Math.sin(((t % period) / period) * Math.PI) / hold)); // 0 → 1 → 0, holding at the top
const SIT = { legs: "stand", tilt: 0.6, drop: 5 };
// Poses: (t) => params. tilt raises the front about the hips (negative bows), drop lowers the hips, crouch lowers the
// body, paws move the front feet, plant keeps them on the ground, tailUp goes from -1 (low) to 1 (straight up).
const POSES = {
  stretch: (t) => { const q = pulse(t, 2.4); return { legs: "stand", tilt: -0.32 * q, paws: [[7 * q, 0], [10 * q, 0]], tailUp: 0.8 * q, mouth: q * 0.9, eyes: q > 0.5 ? "shut" : "open" }; },
  flick: (t) => ({ legs: "stand", eyes: "half", tailUp: 0.35, wag: Math.sin(t * 1.7) > 0.4 ? Math.sin(t * 17) * 4 : 0 }),
  yowl: (t) => { const q = pulse(t, 1.6, 0.6); return { ...SIT, mouth: q, headTilt: -0.4 * q, tailUp: 0.4 }; },
  sing: (t) => { const q = pulse(t, 1.1, 0.6); return { ...SIT, mouth: q, headTilt: -0.45 * q, tailUp: 1, hop: q * 3 }; },
  shiver: (t) => ({ legs: "stand", crouch: 0.3, shiver: Math.sin(t * 70) * 0.8, tailUp: -0.6, wag: 0 }),
  tall: (t) => ({ ...SIT, tilt: 0.72, headDy: -1, wag: Math.sin(t * 1.5) * 2, eyes: t % 3 < 0.15 ? "shut" : "open" }),
  groom: (t) => { const q = pulse(t, 1.2, 0.4); return { ...SIT, paws: [[0, 0], [1 + q * 2, -12 - q * 2]], headTilt: 0.3 + 0.15 * q, tongue: q, eyes: "half" }; },
  wiggle: (t) => ({ legs: "stand", crouch: 0.75, hipShake: Math.sin(t * 16) * 2, tailUp: -0.15, wag: Math.sin(t * 16) * 2.5 }),
  loaf: (t) => ({ legs: "tuck", crouch: 1, eyes: "shut", tailUp: -1, wag: 0, breathe: Math.sin(t * 2.5) * 0.03 }),
  rear: (t) => { const s = Math.sin(t * 10); return { legs: "stand", tilt: 1.05, plant: false, paws: [[4 + s * 2, -6 + s * 3], [7 - s * 2, -9 - s * 3]], mouth: 0.6, tailUp: 0.8 }; },
  blink: (t) => ({ ...SIT, eyes: t % 2 < 0.5 ? "shut" : "half", tailUp: 0.4, wag: Math.sin(t * 2) * 2 }),
  spin: (t) => ({ legs: "stand", spinX: Math.cos(t * 9), hop: Math.abs(Math.sin(t * 9)) * 6, mouth: 0.4 }),
  roar: (t) => { const q = pulse(t, 1.2, 0.5); return { legs: "stand", tilt: 0.85, plant: false, paws: [[3, -5 - 4 * q], [7, -7 - 4 * q]], mouth: 0.4 + 0.6 * q, tailUp: 0.6, headTilt: -0.25 * q }; },
  bow: (t) => { const q = pulse(t, 1.8, 0.5); return { legs: "stand", tilt: -0.32 * q, paws: [[0, 0], [11 * q, 0]], headTilt: 0.5 * q, tailUp: 1, eyes: q > 0.5 ? "shut" : "open" }; },
  strut: (t) => ({ legs: "walk", tailUp: 1, headTilt: -0.2, eyes: "half", wag: Math.sin(t * 4) * 2 }),
  buddha: (t) => ({ ...SIT, tilt: 1.15, drop: 7, paws: [[4, -6], [6, -6]], mouth: 0.25, eyes: "half", tailUp: -0.8, sway: Math.sin(t * 2) * 0.06 }),
};
export const POSE_NAMES = Object.keys(POSES);
// The moment of each pose a still picture shows (the results screen): mid-spin the Sphynx is edge-on, paper-thin.
const STILL = { spin: 0, bow: 0.9, stretch: 1.2, yowl: 0.8, sing: 0.55, roar: 0.6, groom: 0.6 };
export const stillT = (pose) => STILL[pose] ?? 0.5;

// Where a drawing of cat goes when it must fit a wd x ht box (the menu's cat pickers, the results): measured by
// drawing on a stand-in canvas that only tracks where things land, so long tails and raised paws fit. One scale for
// every breed (so a Maine Coon still looks bigger than a Calico); each is centred and stands on the bottom edge.
// Returns the scale and the cat's (x, y) at that scale.
export function fitCat(cat, wd, ht, st) {
  const box = CATS.map((_, c) => boundsOf(c, st)), [x0, y0, x1, y1] = box[cat], pad = 1;
  const s = Math.min(...box.map(([a, b, c, d]) => Math.min(wd / (c - a + 2 * pad), ht / (d - b + 2 * pad))));
  return { s, x: (wd / s - (x1 - x0)) / 2 - x0, y: ht / s - pad - y1 };
}
export function boundsOf(cat, st) {
  let m = [1, 0, 0, 1, 0, 0], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const stack = [], mul = ([a, b, c, d, e, f]) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const pt = (x, y, r = 0) => { for (const [dx, dy] of [[-r, -r], [r, r], [-r, r], [r, -r]]) { const X = m[0] * (x + dx) + m[2] * (y + dy) + m[4], Y = m[1] * (x + dx) + m[3] * (y + dy) + m[5]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } };
  const api = {
    save: () => stack.push(m), restore: () => (m = stack.pop() ?? m), translate: (x, y) => mul([1, 0, 0, 1, x, y]), scale: (x, y) => mul([x, 0, 0, y, 0, 0]),
    rotate: (a) => mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]), transform: (...a) => mul(a),
    moveTo: (x, y) => pt(x, y, 2.75), lineTo: (x, y) => pt(x, y, 2.75), quadraticCurveTo: (cx, cy, x, y) => { pt((cx + x) / 2, (cy + y) / 2, 5.5); pt(x, y, 5.5); }, // the curve's own reach plus the thickest stroke
    ellipse: (x, y, rx, ry) => pt(x, y, Math.max(rx, ry) + 1), arc: (x, y, r) => pt(x, y, r + 1),
  };
  const ctx = new Proxy(api, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
  drawCat(ctx, cat, 0, 0, st);
  return [x0, y0, x1, y1];
}

// What the cat is doing this frame, from its status (st) and the latest hit reaction (k, rt seconds ago).
function poseOf(C, st, t, k, rt) {
  const air = st.ground === false ? (st.vy < 0 ? "air-up" : "air-down") : null, run = { legs: air ?? "run" };
  if (st.pose) return POSES[st.pose](t);
  if (st.sits) return { legs: "tuck" }; // riding in the box: legs inside, only the wheels below
  if (k === "tangled" && st.stun && !air) { // rolls onto its back and bats at the yarn ball above, hind legs kicking
    const s = Math.sin(t * 38), a = Math.max(0, s) * 6, b = Math.max(0, -s) * 6;
    return { legs: "stand", belly: true, headTilt: Math.PI * 0.85, headDy: 7, plant: false, paws: [[-2 - a * 0.4, a], [-1 - b * 0.4, b]], kick: 2.5, mouth: 0.3, tailUp: -0.3, wag: Math.sin(t * 20) * 3, ball: true };
  }
  if (st.slow && k === "tangled") return { ...run, lookBack: true }; // trots on, eyeing the ball it left behind
  if (st.slow && !air) return { ...run, crouch: 0.3, tilt: -0.28, headDx: 1, headDy: 5, headTilt: 0.55, tongue: (t * 4) % 1 < 0.5 ? 1 : 0.2, stride: 0.5 }; // licking the milk
  if (st.win && !air) return POSES[C.win](t);
  if (st.idle && !air) return POSES[C.idle](t);
  return run;
}

// A cat facing right in its 30x26 box at (x, y). st: phase (run cycle), vy, ground, t and the status effects;
// idle (the countdown), win (at rest past the line) or pose (a pose by name) pick a personality pose.
export function drawCat(ctx, cat, x, y, st = {}) {
  const C = CATS[cat], B = C.body, G = C.gait, t = st.t ?? 0;
  const rt = st.reactT ?? 99, k = st.react;
  const P = poseOf(C, st, t, k, rt);
  const run = (P.legs === "walk" ? t * 7 : st.phase ?? 0) * G.freq, fur = C.fur, dark = C.dark, limb = C.look === "points" ? dark : fur;
  ctx.save();
  ctx.translate(x + CAT_W / 2, y + CAT_H);
  if (st.flip) ctx.scale(-1, 1);
  ctx.lineJoin = ctx.lineCap = "round";
  // Reactions: each hit looks different, so you can tell what got you.
  const spin = (a) => { ctx.translate(0, -CAT_H / 2); ctx.rotate(a); ctx.translate(0, CAT_H / 2); };
  if (st.landT < 0.18) { const q = 1 - st.landT / 0.18; ctx.scale(1 + 0.25 * q, 1 - 0.28 * q); } // squash on landing
  if (k === "scared" && rt < 0.6) spin((rt / 0.6) * Math.PI * 2); // leaps and spins
  else if (k === "bump" && rt < 0.5) spin(-(rt / 0.5) * Math.PI * 2); // tumbles over
  else if (k === "pot" && rt < 1.1) { // flattened like a pancake, then springs back
    const q = rt < 0.8 ? 1 : 1 - (rt - 0.8) / 0.3, wob = rt < 0.8 ? 0 : Math.sin((rt - 0.8) * 40) * 0.2 * q;
    ctx.scale(1 + 0.45 * q, 1 - 0.65 * q + wob);
  } else if (st.stun && k !== "tangled") spin(t * 12);
  if (st.dizzy) spin(Math.sin(t * 4) * 0.28);
  if (st.laser) ctx.translate(0, -Math.abs(Math.sin(t * 10)) * 7); // pouncing at the dot
  const cy = bodyY(B);
  if (P.belly) { ctx.translate(0, 25 + cy - B.girth); spin(Math.PI); } // on its back, the back resting on the ground
  if (P.hop) ctx.translate(0, -P.hop);
  if (P.shiver) ctx.translate(P.shiver, 0);
  if (P.spinX != null) ctx.scale(P.spinX || 0.01, 1);
  if (P.sway) ctx.rotate(P.sway);
  if (P.breathe) ctx.scale(1 + P.breathe, 1 - P.breathe);
  const gait = P.legs === "run" || P.legs === "walk";
  if (gait && G.waddle) spin(Math.sin(run) * G.waddle);
  ctx.translate(0, gait ? -Math.abs(Math.sin(run)) * G.bob : 0);

  if (st.zoom) for (let n = 0; n < 3; n++) line(ctx, -20 - n * 3, -18 + n * 6, -34 - n * 3 - Math.sin(t * 30 + n) * 4, -18 + n * 6, "rgba(255,255,255,.8)", 2);

  // The body hinges at the hips: rot() takes a point of the body to where it is drawn.
  const hipX = -B.len * 0.7, tilt = P.tilt ?? 0, drop = P.drop ?? 0;
  const shift = (P.crouch ?? 0) * (B.leg + 0.5 - B.girth * 0.33) + drop, c = Math.cos(-tilt), s = Math.sin(-tilt);
  const rot = (px, py) => [hipX + (px - hipX) * c - (py - cy) * s, cy + (px - hipX) * s + (py - cy) * c + shift];
  const legTop = cy + B.girth * 0.6, hip = P.hipShake ?? 0;

  // tail
  const u = P.tailUp ?? 0, wag = P.wag ?? Math.sin(t * 7) * 3, L = B.tailLen * (B.len / 13);
  const [bx, by] = rot(-B.len * 0.85, cy - 1), mix = (a, hi, lo) => (u >= 0 ? a + (hi - a) * u : a + (lo - a) * -u);
  const cx1 = bx + hip + L * mix(-11, -4, -9), cy1 = by + L * mix(0, -8, 5) + wag * (1 - u * 0.5);
  const tx = bx + hip + L * mix(-9, -2, -18) + (u > 0 ? wag * u : 0), ty = Math.min(-1, by + L * mix(-13, -19, 7) + wag * (1 - u));
  ctx.beginPath(); ctx.moveTo(bx + hip, by); ctx.quadraticCurveTo(cx1, cy1, tx, ty);
  ctx.strokeStyle = OUT; ctx.lineWidth = B.tail + 3; ctx.stroke();
  ctx.strokeStyle = limb; ctx.lineWidth = B.tail; ctx.stroke();
  if (C.look === "coon" || C.look === "stripes") { ctx.setLineDash([2.5, 3.5]); ctx.strokeStyle = dark; ctx.lineWidth = B.tail - 1.5; ctx.stroke(); ctx.setLineDash([]); } // a ringed tail

  // legs: hind ones from the hips, front ones from the shoulders; a trot on the ground, tucked or stretched in the air
  const swingOf = (lx, ph) => {
    const stride = G.stride * (P.stride ?? 1);
    const kick = P.kick ? Math.sin(t * 25 + ph + lx) * P.kick : 0;
    return kick + (gait ? Math.sin(run + ph) * stride : P.legs === "air-up" ? (lx < 0 ? -5 : 5) : P.legs === "air-down" ? (lx < 0 ? -2 : 3) : 0);
  };
  const leg = (x1, y1, x2, y2) => {
    line(ctx, x1, y1, x2, y2, OUT, 5.5); line(ctx, x1, y1, x2, y2, limb, 3.2);
    if (C.look === "tuxedo") line(ctx, x2, y2 - 1, x2, y2, "#fff", 3.2);
  };
  if (P.legs !== "tuck") {
    for (const [f, ph] of [[-0.69, 0], [-0.38, Math.PI]]) {
      const lx = B.len * f + hip;
      leg(lx, legTop + shift, lx + swingOf(lx, ph) + (drop ? 2 : 0), -1);
    }
    [[0.46, Math.PI], [0.77, 0]].forEach(([f, ph], n) => {
      const [sx, sy] = rot(B.len * f, legTop), [px, py] = P.paws?.[n] ?? [0, 0];
      const lift = gait && G.lift ? -Math.max(0, Math.sin(run + ph)) * G.lift : 0;
      const planted = P.plant ?? tilt < 0.8;
      leg(sx, sy, sx + swingOf(sx, ph) + px, (planted ? -1 : sy + B.leg) + py + lift);
    });
  }

  // body, hinged at the hips
  ctx.save();
  ctx.translate(hipX, cy + shift); ctx.rotate(-tilt); ctx.translate(-hipX, -cy);
  ctx.lineWidth = 1.6; ctx.strokeStyle = OUT;
  ell(ctx, -1, cy, B.len, B.girth, fur);
  const sc = B.len / 13;
  ctx.save(); ctx.beginPath(); ctx.ellipse(-1, cy, B.len - 0.8, B.girth - 0.6, 0, 0, Math.PI * 2); ctx.clip();
  if (C.look === "stripes") for (const f of [-0.69, -0.31, 0.08]) line(ctx, B.len * f, cy - 8, B.len * f + 2, cy + 1, dark, 2.4);
  if (C.look === "calico") { ell(ctx, -7 * sc, cy - 3, 5 * sc, 4, "#e8892f", false); ell(ctx, 3 * sc, cy - 4, 4 * sc, 3.2, "#2a2420", false); ell(ctx, -1, cy + 4, 3, 2.5, "#e8892f", false); }
  if (C.look === "tuxedo" || C.look === "coon") ell(ctx, B.len * 0.62, cy + 4, 6, 5, C.chest, false);
  if (C.look === "sphynx") for (const f of [-0.5, -0.17, 0.17]) { ctx.beginPath(); ctx.arc(B.len * f, cy - 1, 4, Math.PI * 1.2, Math.PI * 1.8); ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  if (C.look === "coon") { // the ruff
    poly(ctx, [[B.len * 0.4, cy - 4], [B.len * 0.5, cy + 2], [B.len * 0.58, cy + 0.5], [B.len * 0.66, cy + 4.5], [B.len * 0.76, cy + 1.5], [B.len * 0.86, cy + 5], [B.len * 0.95, cy - 2]], C.chest);
  }

  // head and ears
  const [hx0, hy0] = headOf(cat), hr = B.head, q = hr / 8;
  ctx.save();
  ctx.translate(hx0 + (P.headDx ?? 0), hy0 + (P.headDy ?? 0)); ctx.rotate((P.headTilt ?? 0) + tilt * 0.85); // the head stays level as the body tilts
  if (P.lookBack) ctx.scale(-1, 1);
  ctx.scale(q, q); ctx.lineWidth = 1.6 / q;
  const earIn = C.look === "points" ? dark : "#f4a3b4", earFur = limb, e = B.ear;
  if (C.look === "fold") {
    poly(ctx, [[-6, -5], [-2, -9], [0, -6]], earFur); poly(ctx, [[1, -7], [5, -10], [6, -5]], earFur);
  } else {
    poly(ctx, [[-7, -4], [-5 - e / 2, -14 - e], [0, -7]], earFur);
    poly(ctx, [[0, -8], [5 + e / 2, -14 - e], [7, -3]], earFur);
    ctx.save(); ctx.lineWidth = 0;
    poly(ctx, [[-5, -6], [-4 - e / 3, -11 - e * 0.7], [-1, -7]], earIn); poly(ctx, [[1.5, -7], [4.5 + e / 3, -11 - e * 0.7], [5.5, -4.5]], earIn);
    ctx.restore();
    if (C.look === "coon") { line(ctx, -5, -14, -6, -18, OUT, 1.2); line(ctx, 5, -14, 6, -18, OUT, 1.2); }
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6 / q;
  if (B.wedge) poly(ctx, [[-8, -3], [-4, -7.5], [4, -6], [10, 1.5], [6, 5], [-6, 5]], fur); // a wedge-shaped head
  else ell(ctx, 0, 0, 8, 7.4, fur);
  if (C.look === "points") ell(ctx, 4, 2, 5, 4.5, dark, false);
  if (C.look === "tuxedo") ell(ctx, 4, 3.5, 4, 3, "#fff", false);
  if (C.look === "calico") ell(ctx, -3, -4, 4, 3, "#e8892f", false);
  if (C.look === "stripes") { line(ctx, -2, -7, -2, -4, dark, 1.6); line(ctx, 1, -7.5, 1, -4.5, dark, 1.6); }

  // face
  const eyes = P.eyes ?? "open";
  if (st.dizzy) {
    ctx.beginPath();
    for (let a = 0; a < 12; a += 0.4) ctx.lineTo(3 + Math.cos(a + t * 8) * a * 0.25, -1 + Math.sin(a + t * 8) * a * 0.25);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
  } else if (st.stun && k !== "tangled") {
    line(ctx, 1, -3, 5, 1, OUT, 1.5); line(ctx, 5, -3, 1, 1, OUT, 1.5);
  } else if (eyes === "shut") {
    ctx.beginPath(); ctx.arc(3.5, -1.5, 2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke();
  } else {
    const h = eyes === "half" ? 0.5 : 1;
    ell(ctx, 3.5, -1 + 1.4 * (1 - h), 2.3, 2.9 * h, C.eye, false);
    ell(ctx, 4, -1 + 1.4 * (1 - h), 0.8, 2.3 * h, "#111", false);
    if (h < 1) line(ctx, 1.2, -1.6, 5.8, -1.6, OUT, 1); else ell(ctx, 3, -2.3, 0.6, 0.6, "#fff", false);
  }
  ctx.lineWidth = 0.8;
  if (P.mouth > 0.05) { ell(ctx, 6.3, 4.4, 2.3, 0.6 + 2.4 * P.mouth, "#5a1830"); ell(ctx, 6.6, 5 + 1.6 * P.mouth, 1.3, 0.7 * P.mouth + 0.3, "#e7708a", false); }
  if (P.tongue > 0.05) ell(ctx, 7.3, 4.2 + 1.6 * P.tongue, 1.3, 0.9 + 1.6 * P.tongue, "#e7708a");
  poly(ctx, [[7, 1.5], [8.6, 1.5], [7.8, 2.6]], "#e7708a");
  line(ctx, 7, 3, 14, 2, "rgba(255,255,255,.75)", 0.7); line(ctx, 7, 4, 14, 5, "rgba(255,255,255,.75)", 0.7);
  ctx.restore(); // head
  ctx.restore(); // body
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;

  if (drop > 2 && P.legs !== "tuck") ell(ctx, hipX + 3, -1 - 4.5, Math.min(7, B.len * 0.45), 4.8, fur); // a haunch, sitting
  if (P.ball) { // the yarn ball it's batting, bouncing just above its paws (the cat is upside down here: +y is up)
    const bx2 = -B.len * 0.45 + Math.sin(t * 19) * 1.5, by2 = B.leg + 3 + Math.abs(Math.sin(t * 9)) * 4;
    ctx.lineWidth = 1.3; ell(ctx, bx2, by2, 5, 5, "#ff7eb6");
    ctx.strokeStyle = "#c2407e"; ctx.lineWidth = 1;
    for (let n = -1; n <= 1; n++) { ctx.beginPath(); ctx.ellipse(bx2, by2, 4.3, 2 + Math.abs(n) * 1.3, t * 3 + n, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  }

  if (st.sits) { // riding a cardboard box on wheels
    ctx.lineWidth = 1.4; poly(ctx, [[-15, -16], [15, -16], [14, -4], [-14, -4]], "#c99a5c"); line(ctx, -15, -16, -20, -21, OUT, 1.4); line(ctx, 15, -16, 20, -21, OUT, 1.4);
    for (const wx of [-9, 9]) { ell(ctx, wx, -3.5, 3.5, 3.5, "#3a3a44"); line(ctx, wx, -3.5, wx + Math.cos(run) * 3, -3.5 + Math.sin(run) * 3, "#bbb", 1); }
  }
  if (st.stun && k !== "tangled") for (let n = 0; n < 3; n++) {
    const a = t * 6 + (n * Math.PI * 2) / 3;
    ctx.fillStyle = "#ffd23f"; ctx.font = "8px sans-serif"; ctx.fillText("★", 6 + Math.cos(a) * 9, -32 + Math.sin(a) * 3);
  }
  if (st.shield) {
    ctx.beginPath(); ctx.arc(0, -14, 21, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,120,170,${0.55 + Math.sin(t * 6) * 0.25})`; ctx.lineWidth = 2.5; ctx.stroke();
  }
  if (k === "tangled" && rt < 0.35) { // wrapped in yarn, then it sits and bats at the ball
    ctx.strokeStyle = "#ff7eb6"; ctx.lineWidth = 1.6;
    for (let n = 0; n < 4; n++) { ctx.beginPath(); ctx.ellipse(-1 + n * 3, -14, 14 - n, 6 + n, 0.5 + n * 0.7 + t * 2, 0, Math.PI * 2); ctx.stroke(); }
  }
  if (st.pigeon) drawPigeon(ctx, 0, -36, t);
  ctx.restore();
}

function drawPigeon(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
  const flap = Math.sin(t * 22) * 7;
  poly(ctx, [[-2, 0], [-14, -4 - flap], [-6, 2]], "#8e98a8");
  ell(ctx, 0, 0, 8, 5, "#a9b2c0");
  ell(ctx, 8, -3, 3.6, 3.4, "#7c8b9c");
  poly(ctx, [[11, -3], [14, -2], [11, -1.5]], "#e8a531");
  poly(ctx, [[2, 0], [10, -6 - flap], [6, 2]], "#8e98a8");
  line(ctx, -2, 4, -2, 12, "#e07a7a", 1.2); line(ctx, 2, 4, 2, 12, "#e07a7a", 1.2);
  ctx.restore();
}

// ---- city
export const hash = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

function skyline(ctx, camX, viewW, para, step, base, color, windows) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 60 + hash(k * 7 + step) * 110, x = k * step - off, wd = step * (0.7 + hash(k) * 0.3);
    ctx.fillStyle = color;
    ctx.fillRect(x, base - h, wd, h + 400);
    ctx.beginPath(); ctx.moveTo(x - 3, base - h); ctx.lineTo(x + 8, base - h - 14); ctx.lineTo(x + wd - 8, base - h - 14); ctx.lineTo(x + wd + 3, base - h); ctx.fill();
    if (hash(k * 3) > 0.8) { ctx.beginPath(); ctx.arc(x + wd / 2, base - h - 12, wd / 3, Math.PI, 0); ctx.fill(); }
    if (windows) for (let wy = base - h + 12; wy < base; wy += 22) for (let wx = x + 6; wx < x + wd - 8; wx += 14) {
      if (hash(k * 131 + wx * 7 + wy) > 0.55) { ctx.fillStyle = "rgba(255,214,140,.55)"; ctx.fillRect(wx, wy, 6, 9); }
    }
  }
}

function eiffel(ctx, cx, baseY) {
  ctx.save(); ctx.strokeStyle = "#6e4526"; ctx.fillStyle = "rgba(122,80,44,.55)"; ctx.lineWidth = 3;
  const H = 9 * T, legW = 7 * T;
  ctx.beginPath();
  ctx.moveTo(cx - legW, baseY); ctx.quadraticCurveTo(cx - legW * 0.35, baseY - H * 0.45, cx - 10, baseY - H);
  ctx.lineTo(cx, baseY - H - 40); ctx.lineTo(cx + 10, baseY - H);
  ctx.quadraticCurveTo(cx + legW * 0.35, baseY - H * 0.45, cx + legW, baseY);
  ctx.lineTo(cx + legW * 0.55, baseY); ctx.quadraticCurveTo(cx, baseY - H * 0.32, cx - legW * 0.55, baseY);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let k = 1; k < 9; k++) { // lattice
    const y = baseY - (H * k) / 9, half = legW * (1 - k / 9.5) * 0.8;
    line(ctx, cx - half, y, cx + half, y, "rgba(110,69,38,.7)", 1.5);
  }
  ctx.restore();
}

function cathedral(ctx, x0) {
  ctx.save(); ctx.fillStyle = "rgba(150,140,128,.75)"; ctx.strokeStyle = "rgba(90,82,74,.9)"; ctx.lineWidth = 2;
  for (const tx of [x0 + 14 * T, x0 + 19 * T]) { ctx.fillRect(tx, 1 * T, 3 * T, 4 * T); ctx.strokeRect(tx, 1 * T, 3 * T, 4 * T); }
  ctx.fillRect(x0 + 17 * T, 3 * T, 2 * T, 2 * T);
  ctx.beginPath(); ctx.arc(x0 + 18 * T, 4 * T, 18, 0, Math.PI * 2); ctx.fillStyle = "rgba(120,90,160,.8)"; ctx.fill(); ctx.stroke();
  ctx.restore();
}

function arc(ctx, x0) {
  ctx.save(); ctx.fillStyle = "rgba(205,190,160,.6)";
  const x = x0 + 20 * T, y = 2 * T, wd = 8 * T, h = 7 * T;
  ctx.beginPath(); ctx.rect(x, y, wd, h); ctx.moveTo(x + wd * 0.3, y + h); ctx.lineTo(x + wd * 0.3, y + h * 0.5);
  ctx.arc(x + wd / 2, y + h * 0.5, wd * 0.2, Math.PI, 0); ctx.lineTo(x + wd * 0.7, y + h); ctx.fill("evenodd");
  ctx.fillStyle = "rgba(170,150,120,.6)"; ctx.fillRect(x - 6, y, wd + 12, 14);
  ctx.restore();
}

// A river boat across the Seine's 3-tile gap: its striped canopy is what a cat bounces off.
function boat(ctx, x) {
  const y = ROWS * T - 22;
  ctx.fillStyle = "#6b4a2b"; ctx.beginPath(); ctx.moveTo(x - 4, y + 10); ctx.lineTo(x + 3 * T + 4, y + 10); ctx.lineTo(x + 3 * T - 6, y + 24); ctx.lineTo(x + 6, y + 24); ctx.fill();
  for (let k = 0; k < 12; k++) { ctx.fillStyle = k % 2 ? "#f6efe3" : "#2f6fd6"; ctx.fillRect(x + k * 8, y, 8, 8); }
  ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x, y, 3 * T, 2);
}

function drawTile(ctx, w, ch, c, r, x, y, stone) {
  const above = tile(w, c, r - 1);
  if (ch === "#") {
    ctx.fillStyle = stone ? "#c8c0b2" : "#eadcc0"; ctx.fillRect(x, y, T, T);
    if (above !== "#") { // mansard roof
      ctx.fillStyle = stone ? "#7d7668" : "#6c7d95"; ctx.fillRect(x, y, T, 11);
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x, y, T, 2);
      if (c % 3 === 0 && !stone) { ctx.fillStyle = "#56677f"; ctx.fillRect(x + 10, y + 3, 12, 8); ctx.fillStyle = "#ffe0a3"; ctx.fillRect(x + 13, y + 5, 6, 6); }
    } else {
      ctx.fillStyle = stone ? "#5d5468" : "#3d4f73";
      if (stone) { ctx.beginPath(); ctx.moveTo(x + 10, y + 26); ctx.lineTo(x + 10, y + 12); ctx.arc(x + 16, y + 12, 6, Math.PI, 0); ctx.lineTo(x + 22, y + 26); ctx.fill(); }
      else {
        ctx.fillRect(x + 10, y + 6, 12, 19);
        ctx.fillStyle = hash(c * 31 + r) > 0.6 ? "#ffd690" : "#5c7199"; ctx.fillRect(x + 12, y + 8, 8, 15);
        ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x + 7, y + 24, 18, 2);
      }
    }
    ctx.fillStyle = "rgba(0,0,0,.06)"; ctx.fillRect(x, y + T - 1, T, 1);
  } else if (ch === "B") {
    ctx.fillStyle = "#c4623f"; ctx.fillRect(x + 4, y, T - 8, T);
    ctx.fillStyle = "rgba(0,0,0,.18)";
    for (let k = 6; k < T; k += 8) ctx.fillRect(x + 4, y + k, T - 8, 1.5);
    if (above !== "B") { ctx.fillStyle = "#e08a5a"; ctx.fillRect(x + 7, y - 6, 7, 7); ctx.fillRect(x + 18, y - 6, 7, 7); ctx.fillStyle = "#9b4426"; ctx.fillRect(x + 2, y, T - 4, 4); }
  } else if (ch === "=") { // café awning
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#f6efe3" : "#d64545"; ctx.fillRect(x + k * 8, y, 8, 9); }
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + k * 8 + 4, y + 9, 4, 0, Math.PI); ctx.fillStyle = k % 2 ? "#f6efe3" : "#d64545"; ctx.fill(); }
    ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x, y, T, 2);
  } else if (ch === "E") { // Eiffel girder
    ctx.fillStyle = "#8a5a34"; ctx.fillRect(x, y, T, 3); ctx.fillRect(x, y + 10, T, 2);
    line(ctx, x, y + 3, x + T / 2, y + 10, "#8a5a34", 1.6); line(ctx, x + T / 2, y + 10, x + T, y + 3, "#8a5a34", 1.6);
  } else if (ch === "z") { // zipline after the clothesline snaps
    line(ctx, x, y + 2, x + T, y + 2, "#6b4a2b", 3);
    ctx.fillStyle = c % 2 ? "#ffd23f" : "#45a6ff"; ctx.beginPath(); ctx.moveTo(x + 8, y + 3); ctx.lineTo(x + 16, y + 3); ctx.lineTo(x + 12, y + 10); ctx.fill();
  }
}

export function drawWorld(ctx, w, me, camX, viewW, alpha, now) {
  const viewTop = -T, viewH = (ROWS + 1) * T;
  // sky and parallax city
  const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
  g.addColorStop(0, w.twist ? "#1f2457" : "#3b3f8f"); g.addColorStop(0.6, w.twist ? "#a35a7e" : "#e27b7b"); g.addColorStop(1, "#ffc48a");
  ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
  ctx.save(); ctx.translate(camX, 0);
  ctx.fillStyle = "rgba(255,236,190,.85)"; ctx.beginPath(); ctx.arc(viewW * 0.78, 2 * T, 34, 0, Math.PI * 2); ctx.fill();
  skyline(ctx, camX, viewW, 0.15, 90, 9 * T, "#6e5a8e", false);
  skyline(ctx, camX, viewW, 0.4, 130, 10 * T, "#53466e", true);
  ctx.restore();

  const W = w.W, lapX = Math.floor(camX / W) * W;
  for (const L of [lapX, lapX + W]) for (const d of w.track.decos) {
    const x0 = L + d.c * T;
    if (x0 > camX + viewW + 8 * T || x0 + d.cols * T < camX - 8 * T) continue;
    if (d.kind === "eiffel") eiffel(ctx, x0 + 17 * T, 9 * T);
    if (d.kind === "cathedral") cathedral(ctx, x0);
    if (d.kind === "arc") arc(ctx, x0);
    if (d.kind === "seine") { ctx.fillStyle = "#3a78b8"; ctx.fillRect(x0 + 14 * T, 10.4 * T, 3 * T, 2 * T); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x0 + 14 * T + ((now / 20) % 30), 10.6 * T, 20, 2); boat(ctx, x0 + 14 * T); }
  }

  // tiles
  const cathedralAt = w.track.decos.find((d) => d.kind === "cathedral"), seineAt = w.track.decos.find((d) => d.kind === "seine");
  for (let c = Math.floor(camX / T) - 1; c <= Math.ceil((camX + viewW) / T); c++) {
    const lc = ((c % w.track.cols) + w.track.cols) % w.track.cols;
    const stone = cathedralAt && lc >= cathedralAt.c + 10 && lc < cathedralAt.c + 22;
    for (let r = 0; r < ROWS; r++) {
      const ch = tile(w, c, r);
      if (ch === ".") continue;
      drawTile(ctx, w, ch, c, r, c * T, r * T, stone);
    }
    const river = seineAt && lc >= seineAt.c + 14 && lc < seineAt.c + 17; // the Seine has a boat instead
    if (tile(w, c, ROWS - 1) === "." && !river) drawTile(ctx, w, "=", c, ROWS - 1, c * T, ROWS * T - 22); // a gap's bouncy awning
    if (lc === 0) { // start / finish line
      for (let k = 0; k < 18; k++) { ctx.fillStyle = k % 2 ? "#111" : "#fff"; ctx.fillRect(c * T + (k % 2) * 5, 4 * T + k * 9.5, 5, 9.5); ctx.fillRect(c * T + ((k + 1) % 2) * 5, 4 * T + k * 9.5, 5, 9.5); }
      ctx.fillStyle = "#d64545"; ctx.fillRect(c * T - 2, 3 * T, 14, 12);
    }
    const raw = w.track.rows[6][lc];
    if (raw === "z" && !w.twist && w.track.rows[6][lc - 1] !== "z") { // lap 1: a clothesline with laundry, strung too high to use
      const n = w.track.rows[6].indexOf("=", lc) - lc, x1 = c * T, x2 = x1 + n * T;
      ctx.beginPath(); ctx.moveTo(x1, 3 * T); ctx.quadraticCurveTo((x1 + x2) / 2, 4 * T, x2, 3 * T); ctx.strokeStyle = "#ddd"; ctx.lineWidth = 1.5; ctx.stroke();
      ["#45a6ff", "#ffd23f", "#f78fb3", "#8bd36a", "#fff"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x1 + (k + 1) * (x2 - x1) / 6 - 7, 3.3 * T + Math.sin(k) * 3, 14, 16); });
    }
  }

  // item boxes (cardboard, naturally)
  for (const L of [lapX, lapX + W]) for (const b of w.boxes) {
    const x = L + b.c * T;
    if (b.until > w.t || x < camX - T || x > camX + viewW) continue;
    const y = b.r * T + 5 + Math.sin(now / 250 + b.c) * 2;
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    poly(ctx, [[x + 4, y + 4], [x + 28, y + 4], [x + 27, y + 24], [x + 5, y + 24]], "#c99a5c");
    poly(ctx, [[x + 4, y + 4], [x + 9, y - 1], [x + 16, y + 4]], "#d9ad72"); poly(ctx, [[x + 16, y + 4], [x + 23, y - 1], [x + 28, y + 4]], "#d9ad72");
    ctx.fillStyle = "#5b3a1a"; ctx.font = "bold 13px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("?", x + 16, y + 20);
  }

  // power-up leftovers
  for (const e of w.ents) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
    if (e.kind === "cucumber") { ell(ctx, e.x + 11, e.y + 8, 11, 5, "#4f9a3a"); ell(ctx, e.x + 6, e.y + 7, 1.5, 1, "#9bd67a", false); ell(ctx, e.x + 14, e.y + 9, 1.5, 1, "#9bd67a", false); }
    if (e.kind === "milk") { ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl); ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#fdfdfb", false); ell(ctx, e.x + 9, e.y + 3, 5, 1.2, "#cfe0ff", false); ctx.restore(); }
    if (e.kind === "yarn") {
      const a = e.x / 8;
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ell(ctx, e.x + 8, e.y + 8, 8, 8, "#ff7eb6");
      ctx.strokeStyle = "#c2407e"; ctx.lineWidth = 1.2;
      for (let n = -1; n <= 1; n++) { ctx.beginPath(); ctx.ellipse(e.x + 8, e.y + 8, 7, 3 + Math.abs(n) * 2, a + n, 0, Math.PI * 2); ctx.stroke(); }
      line(ctx, e.x + 8 - Math.sign(e.vx) * 7, e.y + 14, e.x + 8 - Math.sign(e.vx) * 20, e.y + 15, "#ff7eb6", 1.5); // a trailing thread
    }
    if (e.kind === "catnip") { ctx.save(); ctx.globalAlpha = Math.min(0.45, e.ttl * 0.3); ell(ctx, e.x, e.y, e.rad, e.rad * 0.7, "#7fd36a", false); ctx.restore(); }
    if (e.kind === "pot") { poly(ctx, [[e.x, e.y + 6], [e.x + 18, e.y + 6], [e.x + 15, e.y + 18], [e.x + 3, e.y + 18]], "#c4623f"); ell(ctx, e.x + 9, e.y + 2, 5, 4, "#e64b6b"); }
  }
}

// Cats, the player's last so it's on top. Separate from drawWorld so effects can sit under and over them.
export function drawCats(ctx, w, me, camX, viewW, alpha, now, fx) {
  const order = [...w.runners].sort((a, b) => (a.i === me) - (b.i === me));
  for (const r of order) {
    if (r.dead > 0) continue;
    const simX = r.px + (r.x - r.px) * alpha, x = shownX(w, r, simX), y = r.py + (r.y - r.py) * alpha;
    if (x < camX - 3 * T || x > camX + viewW + T) continue;
    if (r.laser) { // a beam from off-screen down to the dot, so it's clear someone's pointing it at you
      const dx = x - 40 + Math.sin(now / 60) * 8, dy = y + CAT_H - 3;
      line(ctx, dx + 120, dy - 400, dx, dy, "rgba(255,42,42,.35)", 2);
      ell(ctx, dx, dy, 3, 3, "#ff2a2a", false);
      if (r.i === me) {
        ctx.font = "900 12px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round";
        const msg = `MASH JUMP ${r.laserTaps}/3`;
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(29,21,48,.85)"; ctx.strokeText(msg, x + 15, y - 24);
        ctx.fillStyle = "#ff6b6b"; ctx.fillText(msg, x + 15, y - 24);
      }
    }
    ctx.globalAlpha = r.immune > 0 ? 0.75 + 0.25 * Math.sin(now / 45) : 1;
    const react = fx?.react[r.i], landAt = fx?.land[r.i];
    drawCat(ctx, r.cat, x, y, {
      phase: x / 9, ground: r.ground || !!r.sits, vy: r.vy, t: now / 1000, flip: r.vx < -20,
      stun: r.stun > 0, dizzy: r.dizzy > 0, sits: r.sits > 0, shield: r.shield > 0, zoom: r.zoom > 0, pigeon: r.pigeon > 0,
      slow: r.slow > 0, laser: r.laser > 0, idle: w.t < 0, win: home(w, r, simX), react: react?.kind, reactT: react ? fx.time - react.t : 99, landT: landAt != null ? fx.time - landAt : 99,
    });
    ctx.globalAlpha = 1;
    if (r.i === me) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x + 10, y - 16); ctx.lineTo(x + 20, y - 16); ctx.lineTo(x + 15, y - 10); ctx.fill(); }
    else if (w.names?.[r.i]) { // online: who's who
      ctx.font = "800 10px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(29,21,48,.8)"; ctx.strokeText(w.names[r.i], x + 15, y - 12);
      ctx.fillStyle = "#fff"; ctx.fillText(w.names[r.i], x + 15, y - 12);
    }
  }
}

const ordinal = (n) => n + (["th", "st", "nd", "rd"][n] ?? "th");
export const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

// Screen-space overlay in CSS pixels.
// hud: { placeAt, finalLapAt } in ms, from the app, for the bounce and the final-lap sweep.
export function drawHud(ctx, w, me, camX, viewW, scale, cssW, cssH, banners, now, hud = {}) {
  const r = w.runners[me];
  ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
  const text = (s, x, y, size, color = "#fff", align = "left") => {
    ctx.font = `800 ${size}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = align;
    ctx.strokeStyle = "rgba(20,12,40,.8)"; ctx.lineWidth = size / 6; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  const place = r.done != null ? r.place : placeOf(w, r);
  // place badge: gold, silver, bronze or plain, and it bounces when it changes
  const pAge = (now - (hud.placeAt ?? -1e9)) / 1000, bounce = pAge < 0.45 ? 1 + Math.sin((pAge / 0.45) * Math.PI) * 0.4 : 1;
  ctx.save(); ctx.translate(48, 46); ctx.scale(bounce, bounce);
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fillStyle = ["#ffd23f", "#dfe4ec", "#e39a5c"][place - 1] ?? "#4a3f78"; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.font = "900 26px ui-rounded, system-ui, sans-serif";
  ctx.fillStyle = place <= 3 ? "#2a1a00" : "#fff"; ctx.fillText(ordinal(place), 0, 2);
  ctx.restore(); ctx.textBaseline = "top";
  // hits that wear off: a ring around the badge for the time left, dizzy outside slow, with its icon where it ends
  [["dizzy", "#7cf07c", "🌿", 44], ["slow", "#fff8ec", "🥛", 38]].forEach(([k, color, icon, rad]) => {
    if (!(r[k] > 0)) return;
    const end = -Math.PI / 2 + Math.min(1, r[k] / EFFECT[k]) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(48, 46, rad, -Math.PI / 2, end);
    ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.strokeStyle = color; ctx.stroke(); ctx.lineCap = "butt";
    ctx.font = "16px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(icon, 48 + Math.cos(end) * rad, 46 + Math.sin(end) * rad);
    ctx.textBaseline = "top";
  });
  const lap = Math.min(r.lap + 1, LAPS);
  text(lap === LAPS ? "FINAL LAP" : `Lap ${lap}/${LAPS}`, 90, 22, 17, lap === LAPS ? "#ffd23f" : "#fff");
  text(fmt(Math.max(0, r.done ?? w.t)), 90, 44, 15);

  // race progress: one dot per cat
  const bx = cssW * 0.3, bw = cssW * 0.4, by = 22, total = LAPS * w.W;
  ctx.fillStyle = "rgba(20,12,40,.45)"; ctx.fillRect(bx, by - 3, bw, 6);
  ctx.fillStyle = "#fff"; ctx.fillRect(bx + bw / 2 - 1, by - 7, 2, 14);
  for (const o of [...w.runners].sort((a, b) => (a.i === me) - (b.i === me))) { // a little head for each cat, yours on top
    const p = Math.max(0, Math.min(1, (o.done != null ? total : o.x) / total)), px = bx + p * bw, rad = o.i === me ? 12 : 9;
    ctx.save(); ctx.beginPath(); ctx.arc(px, by, rad, 0, Math.PI * 2); ctx.fillStyle = "#2a2150"; ctx.fill(); ctx.clip();
    const [hx, hy] = headOf(o.cat); ctx.translate(px, by + 2); ctx.scale(rad / 10, rad / 10); drawCat(ctx, o.cat, -CAT_W / 2 - hx, -CAT_H - hy, { phase: 0 });
    ctx.restore();
    ctx.beginPath(); ctx.arc(px, by, rad, 0, Math.PI * 2); ctx.lineWidth = o.i === me ? 3 : 1.5; ctx.strokeStyle = o.i === me ? "#fff" : OUT; ctx.stroke();
  }

  // cats off screen: an arrow at the edge
  for (const o of w.runners) {
    if (o.i === me || o.dead > 0) continue;
    const sx = (o.x - camX) * scale, sy = Math.max(70, Math.min(cssH - 40, (o.y + T) * scale));
    if (sx > -20 && sx < cssW) continue;
    const right = sx >= cssW, ax = right ? cssW - 14 : 14, d = right ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(ax + d * 8, sy); ctx.lineTo(ax - d * 6, sy - 9); ctx.lineTo(ax - d * 6, sy + 9); ctx.closePath();
    ctx.fillStyle = CATS[o.cat].fur; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
  }

  const big = (s, sc, rot, color, alpha = 1) => { // pops in at sc, settles to 1
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cssW / 2, cssH * 0.34); ctx.rotate(rot); ctx.scale(sc, sc); ctx.textBaseline = "middle";
    text(s, 0, 0, 96, color, "center"); ctx.restore(); ctx.textBaseline = "top";
  };
  if (w.t < 0) { const f = Math.ceil(-w.t) + w.t, q = Math.max(0, 1 - f * 4); big(String(Math.ceil(-w.t)), 1 + q, q * 0.3, "#ffd23f"); }
  else if (w.t < 0.8) big("GO!", 1 + w.t * 0.8, 0, "#7cf07c", 1 - w.t / 0.8);

  const fl = (now - (hud.finalLapAt ?? -1e9)) / 1000;
  if (fl < 1.8) { // FINAL LAP sweeps in, holds, and sweeps out
    const x = fl < 0.35 ? cssW * (1.5 - (fl / 0.35)) : fl < 1.45 ? cssW / 2 : cssW * (0.5 - (fl - 1.45) / 0.35);
    ctx.save(); ctx.translate(x - cssW / 2, 0); ctx.textBaseline = "middle"; text("FINAL LAP!", cssW / 2, cssH * 0.3, 60, "#ffd23f", "center"); ctx.restore(); ctx.textBaseline = "top";
  }

  banners.forEach((b, k) => { // pops in with an overshoot
    const age = now - (b.until - 1800), sc = age < 160 ? 0.5 + (age / 160) * 0.7 : age < 260 ? 1.2 - ((age - 160) / 100) * 0.2 : 1;
    ctx.save(); ctx.globalAlpha = Math.min(1, (b.until - now) / 300); ctx.translate(cssW / 2, 52 + k * 28); ctx.scale(sc, sc);
    text(b.text, 0, 0, 19, b.color ?? "#fff", "center"); ctx.restore();
  });

  ctx.textBaseline = "alphabetic";
}

export const POWER_LABEL = (k) => (k ? `${POWERS[k][1]} ${POWERS[k][0]}` : "");
