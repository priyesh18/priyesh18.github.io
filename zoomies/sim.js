// Race rules, no DOM and no clock: the app and the race server call step() 60 times a second.
// Positions are in world pixels; x never wraps (lap = floor(x / W)), only tile lookups do.
// Online, each machine simulates only its own cats; the rest are `remote`: positions come from the network
// and they're never hit here (each cat's own machine decides what hits it, so a dodge on your screen is a dodge).
import { ROWS } from "./tracks.js";

export const T = 32, DT = 1 / 60, LAPS = 2, MIN_LAPS = 2, MAX_LAPS = 4, CAT_W = 30, CAT_H = 26;
export const RUN = 260, GRAV = 2000, JUMP_V = 700, MAX_FALL = 900;
const BOUNCE = 900; // the awning at the bottom of a gap throws a cat this fast back up, clear of the roofs
export const BOX_RESPAWN = 0.5; // short, so the cats right behind get one too

// How long hits last, in seconds: the sim, the HUD's timer ring and the How to play tips all read these.
export const EFFECT = { laser: 2, dizzy: 3.75, slow: 2.5 };

// name, icon, and the tip the How to play guide shows
// What a power-up is called on this map: a map may reskin one (same rules, its own name, icon and tip).
export const powerOf = (track, kind) => track.powers?.[kind] ?? POWERS[kind];

export const POWERS = {
  zoomies: ["Zoomies", "⚡", "A burst of speed for 3 s."],
  nine: ["Nine Lives", "💗", "Blocks the next hit, for up to 8 s."],
  cucumber: ["Cucumber", "🥒", "Dropped behind you: cats who hit it leap in fright."],
  milk: ["Spilled Milk", "🥛", "A 1.5 s trail of milk that slows the cats behind."],
  knock: ["Knock It Off", "🪴", "A flower pot falls on the cat just ahead."],
  laser: ["Laser Pointer", "🔴", `The leader runs backwards after a red dot for ${EFFECT.laser} s. Tap JUMP 3× to break free.`],
  catnip: ["Catnip Cloud", "🌿", "A cloud that makes cats running through it dizzy."],
  yarn: ["Yarn Ball", "🧶", "Rolls ahead and tangles a cat. Bounces off walls!"],
  pigeon: ["Pigeon Ride", "🐦", "A pigeon flies you over everything for 2 s."],
  sits: ["If I Fits I Sits", "📦", "A box on wheels that rams the cat ahead."],
};

// Solo races pause when you can't see them (tab hidden, phone in portrait). Online races can't: others keep racing.
export const autoPauses = (net, hidden, portrait) => !net && (hidden || portrait);
// Item odds by place (1st..4th): the leader mostly gets defence, the back of the pack gets the strong stuff.
export const ODDS = [
  { cucumber: 30, milk: 25, yarn: 20, nine: 10, catnip: 10, zoomies: 5 }, // the leader: traps for those behind, few shields, and a yarn ball that can trip them
  { knock: 24, cucumber: 12, milk: 12, zoomies: 12, laser: 10, nine: 10, catnip: 10, yarn: 10 },
  { zoomies: 20, pigeon: 20, laser: 20, sits: 20, knock: 15, yarn: 5 },
  { pigeon: 30, zoomies: 25, sits: 20, laser: 20, knock: 5 },
];

export const SHIELD = 8; // Nine Lives fades after this many seconds

// Countdown timers on each runner, in seconds.
const TIMERS = ["shield", "stun", "dizzy", "slow", "laser", "zoom", "milk", "milkTick", "immune", "sits", "coyote", "buffer"];

export function rand(w) { // mulberry32, state kept in the world so a race replays exactly from its seed
  let t = (w.rng = (w.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// laps: how many laps this race runs (MIN_LAPS..MAX_LAPS), LAPS unless the player or the room host picked another.
// level: how well the bots play, 0 (clumsy) to 1 (smart), past 1 also a little faster; BOT_LEVEL is online's (see botInput).
export const BOT_LEVEL = 0.5;
export function newWorld(track, cats, seed = 1, player = 0, laps = LAPS, level = BOT_LEVEL) {
  const boxes = [], fish = [];
  track.rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === "?") boxes.push({ c, r, until: 0 }); if (ch === "f") fish.push({ c, r }); }));
  const x = 3 * T, y = 9 * T - CAT_H;
  return {
    track, laps, level, W: track.cols * T, boxes, fish, t: -3, rng: seed >>> 0 || 1, twist: false, finished: 0,
    player, nextId: 1, ents: [], events: [], net: false,
    runners: cats.map((cat, i) => ({
      i, cat, bot: i !== player, x, y, px: x, py: y, vx: 0, vy: 0, ground: true, prev: {}, held: null,
      pigeon: 0, pigeonExtra: 0, laserTaps: 0, sitsTarget: null, dead: 0, runVx: 0, lap: 0, lapStart: 0, laps: [], done: null, place: 0, landed: [], uses: 0, fishLap: false,
      onZip: false, mem: {}, remote: false, claiming: 0, fish: 0, ate: [], ...Object.fromEntries(TIMERS.map((k) => [k, 0])),
    })),
  };
}

// ---- tiles
export function tile(w, c, r) {
  if (r < 0 || r >= ROWS) return ".";
  const cols = w.track.cols;
  c = ((c % cols) + cols) % cols;
  const ch = w.track.rows[r][c];
  return ch === "?" || ch === "f" || (ch === "z" && !w.twist) ? "." : ch;
}
const solid = (ch) => ch === "#" || ch === "B";
const oneWay = (ch) => ch === "=" || ch === "E" || ch === "z";
export const standable = (ch) => solid(ch) || oneWay(ch);

function overlapsSolid(w, x, y) {
  for (let r = Math.floor(y / T); r <= Math.floor((y + CAT_H - 0.01) / T); r++)
    for (let c = Math.floor(x / T); c <= Math.floor((x + CAT_W - 0.01) / T); c++) if (solid(tile(w, c, r))) return true;
  return false;
}
function groundBelow(w, r) {
  const c = Math.floor((r.x + CAT_W / 2) / T);
  for (let row = Math.max(0, Math.floor((r.y + CAT_H) / T)); row < ROWS; row++) if (standable(tile(w, c, row))) return true;
  return false;
}

// ---- who's where. Progress is just x, so "ahead" works across laps.
const racing = (r) => !r.done && r.dead <= 0;
export const placeOf = (w, r) => 1 + w.runners.filter((o) => o !== r && (o.done != null ? r.done == null || o.done < r.done : r.done == null && o.x > r.x)).length;
const ahead = (w, r) => w.runners.filter((o) => o !== r && racing(o) && o.x > r.x).sort((a, b) => a.x - b.x)[0];
const leader = (w, r) => w.runners.filter((o) => o !== r && racing(o)).sort((a, b) => b.x - a.x)[0];
const touching = (a, x, y, wd, ht) => a.x < x + wd && a.x + CAT_W > x && a.y < y + ht && a.y + CAT_H > y;
const ev = (w, e) => w.events.push(e);

export function roll(w, r) {
  const odds = ODDS[Math.min(placeOf(w, r), 4) - 1];
  let n = rand(w) * Object.values(odds).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(odds)) if ((n -= v) < 0) return k;
  return "zoomies";
}

// ---- end of race: a medal for the place (1st gold, 2nd silver, 3rd bronze, 4th none) and three stars.
export const medal = (place) => ["gold", "silver", "bronze"][place - 1] ?? null;
// The race's three stars: Winner (1st), Troublemaker (ATTACKS_A_LAP of your power-ups land per lap raced: one use counts
// once, however many cats it caught), Fish hunter (FISH_A_LAP fish on one lap).
export const ATTACKS_A_LAP = 1, FISH_A_LAP = 6;
export const STARS = [["Winner", "finish 1st"], ["Troublemaker", `${ATTACKS_A_LAP} attack lands a lap`], ["Fish hunter", `${FISH_A_LAP} fish in a lap`]];
// place: online the server's, since this phone can't tell who crossed the line first.
export const stars = (r, laps, place) => [place === 1, r.landed.length >= ATTACKS_A_LAP * laps, r.fishLap];

// Applies an attack unless the cat is shielded or just got hit. Returns whether it landed.
// by: the cat whose power-up did it, credited with the hit (for the stars); hitting yourself earns nothing.
// use: which of by's power-up uses it was (runner.uses at the time), so one milk trail through three cats counts once.
export function hit(w, r, kind, by = null, use = null) {
  if (r.remote || r.dead > 0 || r.done != null || r.immune > 0) return false;
  if (r.shield > 0) { r.shield = 0; r.immune = 1; ev(w, { type: "block", i: r.i }); return false; }
  switch (kind) {
    case "bump": Object.assign(r, { stun: 0.55, vy: -320, vx: 60, ground: false }); break;
    case "scared": Object.assign(r, { stun: 1.1, vy: -520, vx: -200, ground: false }); break;
    case "pot": Object.assign(r, { stun: 1.4, vx: 0 }); break;
    case "tangled": Object.assign(r, { stun: 1.25, slow: 1.9, vx: 0 }); break;
    case "dizzy": r.dizzy = EFFECT.dizzy; break;
    case "slow": r.slow = EFFECT.slow; break;
    case "laser": Object.assign(r, { laser: EFFECT.laser, laserTaps: 0 }); break;
  }
  r.immune = 0.6;
  ev(w, { type: "hit", i: r.i, kind, by, use });
  if (by != null && by !== r.i && w.runners[by]) credit(w.runners[by], use);
  return true;
}

// An attacker's landed uses, each once.
export const credit = (a, use) => { if (!a.landed.includes(use)) a.landed.push(use); };

// The cat a targeted power-up goes after. Online the server picks it, so every machine agrees.
// Power-ups that need a target. Online the server picks it, so these wait for the server; the rest act at once.
export const AIMED = new Set(["laser", "sits", "knock"]);
export const targetOf = (w, r, kind) => (kind === "laser" ? leader(w, r) : kind === "sits" || kind === "knock" ? ahead(w, r) : null);

// target: a runner index, null for none, or undefined to pick here.
export function use(w, r, kind, target) {
  if (!POWERS[kind]) kind = "zoomies"; // a power-up this version doesn't know (an older server's Copycat)
  const o = target === undefined ? targetOf(w, r, kind) : target == null ? null : w.runners[target];
  ev(w, { type: "use", i: r.i, kind, target: o ? o.i : null });
  const n = ++r.uses, ent = (e) => w.ents.push({ id: w.nextId++, owner: r.i, use: n, ...e });
  switch (kind) {
    case "zoomies": Object.assign(r, { zoom: 3, zoomUse: n }); break;
    case "nine": r.shield = SHIELD; break;
    case "pigeon": Object.assign(r, { pigeon: 2, pigeonExtra: 0, vy: 0, ground: false }); break;
    case "milk": Object.assign(r, { milk: 1.5, milkTick: 0, milkUse: n }); break;
    case "cucumber": ent({ kind, x: r.x - 26, y: r.y + CAT_H - 14, w: 22, h: 14, vy: 0, ttl: 25 }); break;
    case "catnip": ent({ kind, x: r.x + CAT_W / 2, y: r.y + CAT_H / 2, rad: 110, ttl: 4 }); break;
    case "laser": if (o) hit(w, o, "laser", r.i, n); break;
    // Rolls ahead and bounces off walls: fire it at a chimney and it comes back for you.
    case "yarn": ent({ kind, x: r.x + CAT_W + 2, y: r.y + CAT_H - 16, w: 16, h: 16, vx: Math.max(r.vx, 0) + 380, vy: 0, bounced: false, ttl: 4 }); break;
    // A box on wheels: rolls fast and hops gaps by itself until it catches the cat ahead (4s at most), or a short burst if nobody's ahead.
    case "sits": Object.assign(r, { sits: o ? 4 : 1.2, sitsTarget: o ? o.i : null, sitsUse: n }); break;
    case "knock": if (o) ent({ kind: "pot", target: o.i, x: o.x + 6, y: -40, w: 18, h: 18, vy: 0, ttl: 3 }); break;
  }
}

// ---- one tick
export function step(w, inputs) {
  w.t += DT;
  if (w.t < 0) return; // countdown
  if (!w.twist && w.runners.some((r) => r.x >= w.W)) { w.twist = true; ev(w, { type: "twist" }); }
  for (const r of w.runners) r.remote ? spill(w, r, true) : control(w, r, inputs[r.i] ?? {});
  for (const r of w.runners) if (!r.remote) move(w, r);
  entities(w);
  contacts(w);
  for (const r of w.runners) if (!r.remote) laps(w, r);
}

// Spilled Milk leaves puddles on every machine, so the cat behind slips on its own screen.
function spill(w, r, remote) {
  if (remote) for (const k of ["milk", "milkTick"]) if (r[k] > 0) r[k] = Math.max(0, r[k] - DT);
  if (r.milk > 0 && r.ground && r.milkTick <= 0) {
    r.milkTick = 0.1;
    w.ents.push({ id: w.nextId++, owner: r.i, use: r.milkUse, kind: "milk", x: r.x, y: r.y + CAT_H - 6, w: 28, h: 6, ttl: 4 });
  }
}

function control(w, r, inp) {
  const was = r.prev, pressed = (k) => inp[k] && !was[k];
  r.prev = { jump: !!inp.jump, fire: !!inp.fire };
  if (r.dead > 0) return;
  for (const k of TIMERS) if (r[k] > 0) r[k] = Math.max(0, r[k] - DT);
  if (r.pigeon > 0 && (r.pigeon -= DT) <= 0) {
    if (!groundBelow(w, r) && r.pigeonExtra < 1) { r.pigeon = DT; r.pigeonExtra += DT; } // don't drop a cat into a pit
    else { r.pigeon = 0; while (overlapsSolid(w, r.x, r.y) && r.y > -T) r.y -= 2; }
  }

  if (r.sits > 0 && r.sitsTarget != null) {
    const o = w.runners[r.sitsTarget];
    if (!racing(o) || r.x >= o.x) r.sits = 0; // caught up
  }
  if (r.sits > 0 && r.ground && autoJump(w, r)) r.buffer = 0.1;

  if (pressed("fire") && r.held && r.done == null) {
    const k = r.held;
    r.held = null;
    if (!w.net) use(w, r, k);
    else if (AIMED.has(k)) ev(w, { type: "fire", i: r.i }); // the server picks the target and tells everyone, us included
    else { use(w, r, k); ev(w, { type: "fire", i: r.i, local: true }); } // no target: act now, the server tells the rest
  }

  if (pressed("jump")) {
    if (w.net && !r.remote && !r.bot) ev(w, { type: "press", i: r.i, t: Math.round(w.t * 1000) }); // other phones replay it
    if (r.laser > 0) { if (++r.laserTaps >= 3) r.laser = 0; } // mash jump to stop chasing the dot
    else r.buffer = 0.1;
  }
  if (r.ground) r.coyote = 0.08;
  const free = !r.stun && !r.laser && !r.pigeon;
  if (free && r.buffer > 0 && (r.ground || r.coyote > 0)) {
    Object.assign(r, { vy: -JUMP_V, ground: false, coyote: 0, buffer: 0 });
    ev(w, { type: "jump", i: r.i });
  }

  let target = RUN;
  const people = r.bot ? w.runners.filter((o) => !o.bot && o.done == null) : [];
  if (people.length) { // subtle catch-up toward the people racing, so races stay close; a good player still wins comfortably
    const x = people.reduce((a, o) => a + o.x, 0) / people.length;
    target *= 0.97 + 0.03 * smart(w) + Math.max(-1, Math.min(1, (x - r.x) / 1500)) * 0.07;
  }
  if (r.zoom) target *= 1.55;
  if (r.pigeon) target *= 1.35;
  if (r.sits) target *= 1.7;
  if (r.onZip) target *= 1.3;
  if (r.dizzy) target *= 0.5;
  if (r.slow) target *= 0.55;
  if (r.laser) target = -0.55 * RUN;
  if (r.stun) target = 0;
  const k = r.stun ? 2 : r.ground ? (r.slow ? 2.5 : 10) : 3;
  r.vx += (target - r.vx) * Math.min(1, k * DT);

  if (!r.remote) spill(w, r, false); // a remote cat's puddles come from step(), once
}

function move(w, r) {
  r.px = r.x; r.py = r.y;
  if (r.dead > 0) return;
  if (r.pigeon > 0) {
    const cruise = 4 * T - CAT_H - 6;
    r.y += Math.max(-220 * DT, Math.min(220 * DT, cruise - r.y));
    r.x += r.vx * DT;
    r.vy = 0;
    return;
  }
  r.vy = Math.min(r.vy + GRAV * DT, MAX_FALL);

  r.x += r.vx * DT;
  const r0 = Math.floor(r.y / T), r1 = Math.floor((r.y + CAT_H - 0.01) / T);
  if (r.vx > 0) {
    const c = Math.floor((r.x + CAT_W - 0.01) / T);
    for (let row = r0; row <= r1; row++) if (solid(tile(w, c, row))) { r.x = c * T - CAT_W; r.vx = 0; break; }
  } else if (r.vx < 0) {
    const c = Math.floor(r.x / T);
    for (let row = r0; row <= r1; row++) if (solid(tile(w, c, row))) { r.x = (c + 1) * T; r.vx = 0; break; }
  }

  const prevBottom = r.y + CAT_H;
  r.y += r.vy * DT;
  const wasGround = r.ground;
  r.ground = false;
  const c0 = Math.floor(r.x / T), c1 = Math.floor((r.x + CAT_W - 0.01) / T);
  if (r.vy >= 0) {
    const row = Math.floor((r.y + CAT_H) / T);
    for (let c = c0; c <= c1; c++) {
      const ch = tile(w, c, row);
      if (solid(ch) || (oneWay(ch) && prevBottom <= row * T + 0.5)) { r.y = row * T - CAT_H; if (!wasGround) ev(w, { type: "land", i: r.i, vy: r.vy }); r.vy = 0; r.ground = true; break; }
    }
  } else {
    const row = Math.floor(r.y / T);
    for (let c = c0; c <= c1; c++) if (solid(tile(w, c, row))) { r.y = (row + 1) * T; r.vy = 0; break; }
  }

  const under = tile(w, Math.floor((r.x + CAT_W / 2) / T), Math.floor((r.y + CAT_H) / T));
  r.onZip = r.ground && under === "z";
  if (r.ground) r.runVx = r.vx;
  if (r.vy > 0 && r.y + CAT_H >= ROWS * T - 16) { // missed a jump: the awning in the gap bounces it back out, at its old speed, and always forwards (a red dot can walk it in backwards)
    Object.assign(r, { vy: -BOUNCE, vx: r.stun || r.laser ? r.vx : Math.max(r.runVx, RUN / 2) });
    ev(w, { type: "bounce", i: r.i });
  }
}

const TRAPS = new Set(["cucumber", "milk", "catnip"]); // left lying on the track (the pot is aimed at one cat; yarn has its bounce)
function entities(w) {
  const others = (e) => w.runners.filter((r) => (r.i !== e.owner || e.armed) && racing(r));
  for (const e of w.ents) {
    e.ttl -= DT;
    // Your own trap gets you too, once you've been well clear of it: not as you drop it, nor when a network correction nudges you back.
    if (TRAPS.has(e.kind) && Math.abs(w.runners[e.owner].x - e.x) > (e.rad ?? 0) + 2 * T) e.armed = true;
    switch (e.kind) {
      case "cucumber": {
        e.vy = Math.min(e.vy + GRAV * DT, MAX_FALL);
        const ny = e.y + e.vy * DT, row = Math.floor((ny + e.h) / T), c = Math.floor((e.x + e.w / 2) / T);
        if (e.vy > 0 && standable(tile(w, c, row)) && e.y + e.h <= row * T + 0.5) { e.y = row * T - e.h; e.vy = 0; } else e.y = ny;
        if (e.y > ROWS * T) e.ttl = 0;
        for (const r of others(e)) if (touching(r, e.x, e.y, e.w, e.h)) { hit(w, r, "scared", e.owner, e.use); e.ttl = 0; break; }
        break;
      }
      case "yarn": {
        e.vy = Math.min(e.vy + GRAV * DT, MAX_FALL);
        const ny = e.y + e.vy * DT, row = Math.floor((ny + e.h) / T), c = Math.floor((e.x + e.w / 2) / T);
        if (e.vy > 0 && standable(tile(w, c, row)) && e.y + e.h <= row * T + 0.5) { e.y = row * T - e.h; e.vy = 0; } else e.y = ny;
        const nx = e.x + e.vx * DT, front = Math.floor((e.vx > 0 ? nx + e.w : nx) / T);
        if (solid(tile(w, front, Math.floor((e.y + e.h / 2) / T)))) { e.vx *= -0.85; e.bounced = true; } else e.x = nx;
        if (e.y > ROWS * T) e.ttl = 0;
        for (const r of w.runners) {
          if (!racing(r) || (r.i === e.owner && !e.bounced) || !touching(r, e.x, e.y, e.w, e.h)) continue;
          if (hit(w, r, "tangled", e.owner, e.use) && r.i === e.owner) ev(w, { type: "backfire", i: r.i });
          e.ttl = 0; break;
        }
        break;
      }
      case "milk":
        for (const r of others(e)) if (r.ground && touching(r, e.x, e.y, e.w, e.h)) { if (r.slow > 0) r.slow = Math.max(r.slow, EFFECT.slow); else hit(w, r, "slow", e.owner, e.use); }
        break;
      case "catnip":
        for (const r of others(e)) if (!r.dizzy && Math.hypot(r.x + CAT_W / 2 - e.x, r.y + CAT_H / 2 - e.y) < e.rad) hit(w, r, "dizzy", e.owner, e.use);
        break;
      case "pot": {
        const o = w.runners[e.target];
        if (e.y < o.y - 70) e.x = o.x + 6 + o.vx * 0.08; // follows its cat, then drops straight: a last-moment jump can dodge it
        e.vy = Math.min(e.vy + GRAV * DT, MAX_FALL);
        e.y += e.vy * DT;
        if (solid(tile(w, Math.floor((e.x + e.w / 2) / T), Math.floor((e.y + e.h) / T)))) e.ttl = 0;
        for (const r of others(e)) if (touching(r, e.x, e.y, e.w, e.h)) { hit(w, r, "pot", e.owner, e.use); e.ttl = 0; break; }
        break;
      }
    }
  }
  w.ents = w.ents.filter((e) => e.ttl > 0);
}

function contacts(w) {
  const W = w.W;
  for (const r of w.runners) {
    if (!racing(r)) continue;
    if (r.claiming > 0 && (r.claiming -= DT) <= 0) r.claiming = 0; // the server never answered; let it try again
    if (!r.held && !r.remote && !r.claiming) {
      const lx = ((r.x % W) + W) % W;
      w.boxes.forEach((b, k) => {
        if (r.held || r.claiming || b.until > w.t || !touching({ x: lx, y: r.y }, b.c * T + 4, b.r * T + 4, T - 8, T - 8)) return;
        b.until = w.t + BOX_RESPAWN;
        if (w.net) { r.claiming = 1; ev(w, { type: "claim", i: r.i, b: k }); return; } // two cats can touch it at once: the server decides
        r.held = roll(w, r);
        ev(w, { type: "pickup", i: r.i, kind: r.held, b: k });
      });
    }
    // Fish: every cat has its own, one of each a lap (ate empties each lap), counted on the cat's own phone.
    if (!r.remote) {
      const lx = ((r.x % W) + W) % W;
      w.fish.forEach((f, k) => {
        if (r.ate.includes(k) || !touching({ x: lx, y: r.y }, f.c * T + 6, f.r * T + 6, T - 12, T - 12)) return;
        r.ate.push(k); r.fish++;
        ev(w, { type: "fish", i: r.i });
      });
    }
    // Zoomies and the box bump whoever they run into.
    if (r.zoom > 0 || r.sits > 0) for (const o of w.runners) if (o !== r && racing(o) && touching(o, r.x, r.y, CAT_W, CAT_H)) hit(w, o, "bump", r.i, r.zoom > 0 ? r.zoomUse : r.sitsUse);
  }
}

// A lap's end: did it have enough fish for Fish hunter?
function lapDone(w, r) {
  if (r.ate.length >= FISH_A_LAP) r.fishLap = true;
  r.ate = [];
}

function laps(w, r) {
  if (r.done != null) return;
  const lap = Math.floor(r.x / w.W);
  if (lap > r.lap) { lapDone(w, r); r.laps.push(w.t - r.lapStart); r.lapStart = w.t; r.lap = lap; }
  if (r.x >= w.laps * w.W) { r.done = w.t; r.place = ++w.finished; ev(w, { type: "finish", i: r.i }); }
}

// A gap or wall just ahead: bots and the wheeled box both jump it.
function autoJump(w, r) {
  const c = Math.floor((r.x + CAT_W + Math.max(r.vx, 120) * 0.14) / T), feet = Math.floor((r.y + CAT_H + 1) / T);
  if (!standable(tile(w, c, feet))) return true;
  for (let row = Math.floor(r.y / T); row < feet; row++) if (solid(tile(w, c, row))) return true;
  return false;
}

// ---- bots: jump at gaps and walls ahead, fire after a short random wait. Memory lives on the runner.
// Below BOT_LEVEL they mistime jumps, more the lower it is; above it they dodge more and time their power-ups.
const clumsy = (w) => Math.max(0, 1 - w.level / BOT_LEVEL), smart = (w) => Math.max(0, (w.level - BOT_LEVEL) / (1 - BOT_LEVEL));
const MISTIMED = 0.65, LATE = 0.5; // at level 0: the share of jumps that come late, and by how many seconds
export function botInput(w, i) {
  const r = w.runners[i], m = r.mem;
  if (!r.held) m.fireAt = null;
  else if (m.fireAt == null) {
    m.fireAt = w.t + 0.6 + rand(w) * 2.4;
    m.heldAt = w.t;
    m.timed = smart(w) > 0 && rand(w) < smart(w); // will it wait for the right moment with this one?
  }
  const fire = !!r.held && (m.timed ? goodMoment(w, r, w.t - m.heldAt) : w.t >= m.fireAt);
  const dodge = () => { // jump a cucumber or puddle: half the time, always when smart
    let jump = false;
    for (const e of w.ents) {
      if ((e.kind !== "cucumber" && e.kind !== "milk") || (e.owner === i && !e.armed) || e.x < r.x || e.x - r.x > 60) continue;
      if (!(e.id in (m.seen ??= {}))) m.seen[e.id] = rand(w) < 0.5 + 0.5 * smart(w);
      if (m.seen[e.id] && Math.abs(e.y + e.h - (r.y + CAT_H)) < 8) jump = true;
    }
    return jump;
  };
  const jump = jumpAhead(w, r, dodge);
  if (jump && !m.jumping && clumsy(w) > 0) m.lateUntil = rand(w) < MISTIMED * clumsy(w) ? w.t + LATE : 0;
  m.jumping = jump;
  return { jump: jump && !(m.lateUntil > w.t), fire };
}

// Is now a good time for the power-up it holds? Traps wait for a cat close behind, yarn for one close ahead (5 s at
// most); the rest go at once, but a slowed or dizzy cat waits it out (3 s at most).
function goodMoment(w, r, age) {
  if (age < 0.25 || r.stun || r.laser) return false;
  const near = (lo, hi) => w.runners.some((o) => o !== r && racing(o) && o.x - r.x > lo && o.x - r.x < hi);
  if (TRAPS.has(r.held)) return age > 5 || (r.ground && near(-420, -40));
  if (r.held === "yarn") return age > 5 || near(40, 450);
  return r.held === "nine" || age > 3 || !(r.slow || r.dizzy);
}

// Jump at gaps and walls ahead, holding a moment before the next fresh press; mash on the laser. Bots use it, and so does
// a phone guessing what another machine's cat is doing between its updates.
function jumpAhead(w, r, also = () => false) {
  const m = r.mem;
  if (r.laser > 0) return Math.floor(w.t * 8) % 2 === 0;
  if (m.hold > 0) { m.hold -= DT; return m.hold > 0; } // let go for a frame so the next jump is a fresh press
  if (!r.ground) return false;
  const ahead = autoJump(w, r), dodge = also(); // both always run: dodge() draws from the race's random numbers
  if (ahead || dodge) m.hold = 0.3;
  return ahead || dodge;
}

// One step of a cat that another machine runs, so it keeps moving between network updates. No events: the
// owner's machine reports what really happened. jump: the owner's real input this step if known, else a guess.
export function coast(w, r, jump) {
  if (r.dead > 0 || r.done != null) return; // wait for an update to say where it came back
  const events = w.events;
  w.events = [];
  control(w, r, { jump: jump ?? jumpAhead(w, r) });
  move(w, r);
  w.events = events;
}

export const inputsFor = (w, playerInput) => w.runners.map((r) => (r.bot ? botInput(w, r.i) : playerInput));

// ---- network snapshots of one cat: [x, y, vx, vy, flags, lap]. Status timers travel as on/off flags.
const FLAGS = ["stun", "dizzy", "sits", "shield", "zoom", "pigeon", "laser", "slow", "immune", "dead", "ground"];
export const snap = (r) => [Math.round(r.x), Math.round(r.y), Math.round(r.vx), Math.round(r.vy), FLAGS.reduce((f, k, n) => (r[k] > 0 || r[k] === true ? f | (1 << n) : f), 0), r.lap];
export function applySnap(r, [x, y, vx, vy, f, lap]) {
  Object.assign(r, { x, y, vx, vy, lap });
  FLAGS.forEach((k, n) => { const on = (f >> n) & 1; r[k] = k === "ground" ? !!on : on ? Math.max(r[k], DT) || DT : 0; });
}
// Online worlds: the given runners are simulated elsewhere.
export function makeRemote(w, indices) {
  for (const i of indices) Object.assign(w.runners[i], { remote: true, bot: false });
  return w;
}
