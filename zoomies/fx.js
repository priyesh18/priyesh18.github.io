// Visual-only juice: particles, shockwaves, afterimages, screen shake and flashes.
// Driven by the sim's events and each cat's state; it never changes the race, so it can use Math.random freely.
import { CAT_W, CAT_H, T, powerOf } from "./sim.js";
import { drawCat, hash, shownX } from "./draw.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Effects sit where the cat is drawn (shownX), not at its sim x: past the finish the sim runs on while the cat skids to a stop.
const shown = (w, r) => shownX(w, r, r.x);
// A map's reskin of an effect (theme.fx): particle colours for milk and catnip, the word Sits pops up.
const look = (w, k, dflt) => w.track.theme.fx?.[k] ?? dflt;
const center = (w, r) => [shown(w, r) + CAT_W / 2, r.y + CAT_H / 2];
const font = (size) => `900 ${size}px ui-rounded, system-ui, sans-serif`;

export const createFx = () => ({ parts: [], rings: [], react: [], land: [], trails: [[], [], [], []], shake: 0, flash: null, time: 0 });

// n particles from (x, y). o: speed [min,max], angle (+/- spread), g gravity, drag, life, size [min,max], color (or list), shape.
function burst(fx, x, y, n, o) {
  for (let k = 0; k < n; k++) {
    const a = o.angle != null ? o.angle + rnd(-(o.spread ?? 0.5), o.spread ?? 0.5) : rnd(0, Math.PI * 2), sp = rnd(...o.speed), life = o.life * rnd(0.7, 1.15);
    fx.parts.push({
      x: x + rnd(-(o.jitter ?? 0), o.jitter ?? 0), y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g ?? 0, drag: o.drag ?? 0,
      life, max: life, size: rnd(...o.size), color: Array.isArray(o.color) ? pick(o.color) : o.color, shape: o.shape ?? "dot",
      rot: rnd(0, 6), vr: rnd(-9, 9), text: o.text, delay: o.delay ?? 0,
    });
  }
}
const ring = (fx, x, y, max, color, life = 0.5, width = 5, delay = 0) => fx.rings.push({ x, y, max, color, life, total: life, width, delay });
// A floating label that rides along with cat `follow` as it's drawn, so a running cat doesn't leave it behind.
const pop = (fx, x, y, text, color = "#fff", size = 18, life = 1, follow = null) =>
  fx.parts.push({ x, y, vx: rnd(-10, 10), vy: -55, g: 0, drag: 1.5, life, max: life, size, color, shape: "text", text, rot: 0, vr: 0, delay: 0, follow });
// A label above a cat, for the app's own moments (overtakes, nice jumps).
export const fxPop = (fx, w, r, text, color, size = 22) => pop(fx, shown(w, r) + CAT_W / 2, r.y - 26, text, color, size, 1.1, r.i);
export const fxConfetti = (fx, w, r, n = 60) => burst(fx, shown(w, r) + CAT_W / 2, r.y - 30, n, { speed: [150, 460], angle: -Math.PI / 2, spread: 1.1, g: 500, drag: 0.6, life: 2, size: [4, 8], color: CONFETTI, shape: "shard" });
const flash = (fx, color, life = 0.3) => (fx.flash = { color, life, total: life });
const shake = (fx, n) => (fx.shake = Math.max(fx.shake, n));

const SHARDS = { box: ["#c99a5c", "#d9ad72", "#8a6236"], pot: ["#c4623f", "#e08a5a", "#9b4426"] };
const CONFETTI = ["#ffd23f", "#ff6b6b", "#45a6ff", "#8bd36a", "#f78fb3", "#c9a6ff"];

export function fxEvents(fx, w, me) {
  const meR = w.runners[me];
  for (const e of w.events) {
    const r = e.i != null ? w.runners[e.i] : null, mine = e.i === me;
    if (!r) { if (e.type === "twist") flash(fx, "#ffffff", 0.25); continue; }
    const [x, y] = center(w, r), rx = x - CAT_W / 2;
    if (e.type === "land") {
      fx.land[e.i] = fx.time;
      const hard = e.vy > 750;
      burst(fx, x, r.y + CAT_H, hard ? 10 : 5, { speed: [30, hard ? 140 : 80], angle: Math.PI, spread: 0.5, g: -30, life: 0.4, size: [2, 4], color: "rgba(255,255,255,.7)" });
      burst(fx, x, r.y + CAT_H, hard ? 10 : 5, { speed: [30, hard ? 140 : 80], angle: 0, spread: 0.5, g: -30, life: 0.4, size: [2, 4], color: "rgba(255,255,255,.7)" });
      if (hard && mine) shake(fx, 3);
    }
    if (e.type === "backfire") pop(fx, x, r.y - 30, "OOPS!", "#ff9ec4", 24, 1.2, e.i);
    if (e.type === "jump") burst(fx, x, r.y + CAT_H, 4, { speed: [15, 55], angle: -Math.PI / 2, spread: 1.4, g: -40, life: 0.35, size: [2, 4], color: "rgba(255,255,255,.75)" });

    if (e.type === "pickup") {
      burst(fx, x + 10, y, 12, { speed: [90, 260], g: 1100, life: 0.8, size: [4, 8], color: SHARDS.box, shape: "shard" });
      if (mine) ring(fx, x, y, 46, "#ffd23f", 0.35, 4);
    }

    if (e.type === "use") {
      const k = e.kind, [name, icon] = powerOf(w.track, k);
      pop(fx, x, r.y - 18, mine ? `${icon} ${name}!` : icon, "#fff", mine ? 20 : 22, 1.1, e.i);
      if (mine) flash(fx, "#ffffff", 0.12);
      if (k === "zoomies") {
        ring(fx, x, y, 80, "#ffd23f", 0.35, 7);
        burst(fx, x, y, 20, { speed: [180, 420], drag: 3, life: 0.45, size: [2, 3], color: ["#ffd23f", "#ff8a3c", "#fff"], shape: "spark" });
        if (mine) { flash(fx, "#ffd23f", 0.3); shake(fx, 5); }
      }
      if (k === "nine") { ring(fx, x, y, 70, "#ff8fc0", 0.5, 6); burst(fx, x, y, 12, { speed: [90, 180], drag: 2.5, life: 1, size: [12, 18], color: ["#ff5c9a", "#ff9ec4"], shape: "text", text: "♥" }); }
      if (k === "cucumber") burst(fx, rx - 14, r.y + CAT_H - 6, 10, { speed: [30, 90], g: -30, life: 0.5, size: [4, 7], color: "rgba(255,255,255,.8)" });
      if (k === "milk") burst(fx, rx, r.y + CAT_H - 4, 18, { speed: [80, 230], angle: -Math.PI / 2, spread: 1.2, g: 900, life: 0.7, size: [2, 4], color: look(w, "milk", ["#ffffff", "#f1f4ff"]) });
      if (k === "catnip") { const c = look(w, "catnip", ["#5cb84a", "#8bd36a", "#b8f0a0"]); ring(fx, x, y, 115, c[1], 0.6, 6); burst(fx, x, y, 28, { speed: [40, 230], drag: 1.6, g: -20, life: 1.5, size: [4, 7], color: c, shape: look(w, "catnipShape", "leaf") }); }
      if (k === "pigeon") burst(fx, x, r.y - 30, 12, { speed: [30, 120], drag: 1, g: 70, life: 1.6, size: [4, 7], color: look(w, "pigeon", ["#c3cad6", "#9aa4b4", "#ffffff"]), shape: "feather" });
      if (k === "sits") {
        burst(fx, rx, r.y + CAT_H - 4, 16, { speed: [60, 180], angle: Math.PI, spread: 0.8, drag: 3, g: -30, life: 0.6, size: [5, 10], color: "rgba(235,225,210,.85)" });
        pop(fx, x, r.y - 14, look(w, "sits", "VROOM!"), "#ffe8b0", 16, 0.8, e.i);
      }
      if (k === "yarn") burst(fx, rx + CAT_W, y, 8, { speed: [40, 120], angle: 0, spread: 0.8, drag: 2, life: 0.5, size: [2, 3], color: ["#ff7eb6", "#ffb3d4"] });
    }

    if (e.type === "hit") {
      fx.react[e.i] = { kind: e.kind, t: fx.time };
      if (mine) { shake(fx, 8); flash(fx, "#ff4d6d", 0.22); }
      switch (e.kind) {
        case "scared":
          pop(fx, x, r.y - 22, "!", "#ff4d4d", 34, 0.9, e.i);
          burst(fx, x, r.y, 8, { speed: [60, 140], angle: -Math.PI / 2, spread: 1.2, g: 600, life: 0.6, size: [2, 4], color: "#9fd8ff" });
          ring(fx, x, y, 40, "#ffffff", 0.3, 3);
          break;
        case "slow":
          burst(fx, x, r.y + CAT_H, 22, { speed: [80, 260], angle: -Math.PI / 2, spread: 1.1, g: 900, life: 0.8, size: [2, 5], color: ["#ffffff", "#e8f0ff"] });
          pop(fx, x, r.y - 18, "WHOOPS!", "#e8f0ff", 18, 1, e.i);
          break;
        case "dizzy": pop(fx, x, r.y - 16, "~whoa~", "#b8f0a0", 15, 1, e.i); break;
        case "laser": ring(fx, x - 40, r.y + CAT_H - 3, 30, "#ff2a2a", 0.4, 3); ring(fx, x - 40, r.y + CAT_H - 3, 50, "#ff2a2a", 0.5, 2, 0.1); pop(fx, x, r.y - 16, "RED DOT!!", "#ff6b6b", 15, 1, e.i); break;
        case "pot":
          burst(fx, x, r.y, 14, { speed: [100, 280], angle: -Math.PI / 2, spread: 1.3, g: 1000, life: 0.8, size: [4, 8], color: SHARDS.pot, shape: "shard" });
          burst(fx, x, r.y, 8, { speed: [60, 200], angle: -Math.PI / 2, spread: 1.3, g: 900, life: 0.9, size: [5, 8], color: ["#e64b6b", "#ff9ec4"], shape: "leaf" });
          pop(fx, x, r.y - 20, "BONK!", "#ffd23f", 22, 0.9, e.i);
          if (mine) shake(fx, 12);
          break;
        case "tangled":
          pop(fx, x, r.y - 18, "TANGLED!", "#ff9ec4", 20, 1, e.i);
          burst(fx, x, y, 14, { speed: [60, 180], drag: 2, life: 0.7, size: [3, 5], color: ["#ff7eb6", "#ffb3d4", "#fff"], shape: "shard" });
          break;
        case "bump":
          pop(fx, x, r.y - 18, "POW!", "#ffd23f", 24, 0.8, e.i);
          burst(fx, x, y, 14, { speed: [150, 320], drag: 3, life: 0.35, size: [2, 3], color: ["#ffd23f", "#fff"], shape: "spark" });
          ring(fx, x, y, 45, "#ffd23f", 0.25, 5);
          break;
      }
    }

    if (e.type === "block") {
      ring(fx, x, y, 85, "#ff8fc0", 0.45, 7);
      burst(fx, x, y, 14, { speed: [120, 240], drag: 2.5, life: 0.9, size: [12, 18], color: ["#ff5c9a", "#ff9ec4"], shape: "text", text: "♥" });
      pop(fx, x, r.y - 20, "BLOCKED!", "#ff9ec4", 18, 0.9, e.i);
      if (mine) flash(fx, "#ff8fc0", 0.3);
    }

    if (e.type === "finish") {
      burst(fx, x, r.y - 30, mine ? 80 : 25, { speed: [150, 460], angle: -Math.PI / 2, spread: 1.1, g: 500, drag: 0.6, life: 2.2, size: [4, 8], color: CONFETTI, shape: "shard" });
      if (mine) { flash(fx, "#ffd23f", 0.4); ring(fx, x, y, 140, "#ffd23f", 0.6, 8); }
    }
  }
}

export function fxUpdate(fx, w, dt) {
  fx.time += dt;
  const chance = (rate) => Math.random() < rate * dt;
  for (const r of w.runners) {
    const trail = fx.trails[r.i];
    if (r.dead > 0) { trail.length = 0; continue; }
    const [x, y] = center(w, r), rx = x - CAT_W / 2;
    if (r.zoom > 0 || r.pigeon > 0) { trail.unshift({ x: rx, y: r.y, vy: r.vy, ground: r.ground }); trail.length = Math.min(trail.length, 12); } else trail.length = 0;
    if (r.zoom > 0 && chance(45)) burst(fx, rx, r.y + rnd(4, CAT_H), 1, { speed: [60, 160], angle: Math.PI, spread: 0.2, life: 0.3, size: [2, 3], color: ["#ffd23f", "#ff8a3c", "#ffffff"], shape: "spark" });
    if (r.pigeon > 0 && chance(5)) burst(fx, x, r.y - 30, 1, { speed: [10, 40], g: 60, drag: 1, life: 1.6, size: [4, 7], color: look(w, "pigeon", ["#c3cad6", "#ffffff"]), shape: "feather" });
    if (r.dizzy > 0 && chance(9)) burst(fx, x + rnd(-14, 14), r.y - 6, 1, { speed: [10, 30], g: -40, life: 0.9, size: [10, 14], color: ["#b8f0a0", "#ffd23f", "#f78fb3"], shape: "text", text: pick(["✦", "♪", "✿"]) });
    if (r.slow > 0 && r.ground && chance(14)) burst(fx, x, r.y + CAT_H, 1, { speed: [40, 110], angle: -Math.PI / 2, spread: 0.9, g: 900, life: 0.45, size: [2, 3], color: look(w, "milk", ["#ffffff"])[0] });
    if (r.laser > 0 && chance(25)) burst(fx, rx - 25, r.y + CAT_H - 3, 1, { speed: [20, 80], life: 0.3, size: [1.5, 3], color: "#ff4d4d" });
  }
  for (const e of w.ents) {
    if (e.kind === "catnip" && chance(22)) burst(fx, e.x + rnd(-e.rad, e.rad) * 0.8, e.y + rnd(-e.rad, e.rad) * 0.5, 1, { speed: [5, 25], g: -25, life: 1.2, size: [4, 6], color: look(w, "catnip", ["#5cb84a", "#8bd36a", "#b8f0a0"]), shape: look(w, "catnipShape", "leaf") });
  }

  for (const p of fx.parts) {
    if (p.delay > 0) { p.delay -= dt; continue; }
    const d = Math.max(0, 1 - p.drag * dt);
    if (p.follow != null) { const nx = shown(w, w.runners[p.follow]); if (p.fx != null) p.x += nx - p.fx; p.fx = nx; }
    p.life -= dt; p.vy += p.g * dt; p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  fx.parts = fx.parts.filter((p) => p.life > 0).slice(-700);
  for (const g of fx.rings) g.delay > 0 ? (g.delay -= dt) : (g.life -= dt);
  fx.rings = fx.rings.filter((g) => g.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 35);
  if (fx.flash && (fx.flash.life -= dt) <= 0) fx.flash = null;
}

export const shakeOffset = (fx) => [rnd(-1, 1) * fx.shake, rnd(-1, 1) * fx.shake];

// Where the cat is drawn, not where the sim has it: past the finish the sim runs on while the cat skids to a stop.
const lerpPos = (w, r, alpha) => [shownX(w, r, r.px + (r.x - r.px) * alpha), r.py + (r.y - r.py) * alpha];

// Under the cats: afterimages and glows.
export function fxUnder(ctx, fx, w, alpha, now) {
  for (const r of w.runners) {
    if (r.dead > 0) continue;
    const trail = fx.trails[r.i];
    for (let k = trail.length - 1; k >= 2; k -= 2) {
      ctx.globalAlpha = 0.32 * (1 - k / trail.length);
      drawCat(ctx, r.cat, trail[k].x, trail[k].y, { phase: trail[k].x / 9, ground: trail[k].ground, vy: trail[k].vy, t: now / 1000 });
    }
    ctx.globalAlpha = 1;
    const [x, y] = lerpPos(w, r, alpha);
    if (r.zoom > 0) glow(ctx, x + CAT_W / 2, y + CAT_H / 2, 34 + Math.sin(now / 50) * 4, "255,210,63");
    if (r.shield) glow(ctx, x + CAT_W / 2, y + CAT_H / 2 - 2, 30, "255,140,190");
    if (r.laser > 0) glow(ctx, x - 25 + Math.sin(now / 60) * 8, y + CAT_H - 3, 18, "255,40,40");
  }
}
function glow(ctx, x, y, rad, rgb) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, `rgba(${rgb},.55)`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
}

// Over the cats: orbiting hearts, particles and shockwaves.
export function fxOver(ctx, fx, w, alpha, now) {
  for (const r of w.runners) {
    if (r.dead > 0) continue;
    const [x, y] = lerpPos(w, r, alpha);
    // nine little hearts in orbit, blinking faster as the last 2 s run out (a remote cat only says "shielded")
    const ending = !r.remote && r.shield < 2 && Math.floor(now / (r.shield < 1 ? 70 : 140)) % 2;
    if (r.shield > 0 && !ending) {
      ctx.font = font(9); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ff6fa8";
      for (let k = 0; k < 9; k++) { const a = now / 400 + (k * Math.PI * 2) / 9; ctx.fillText("♥", x + CAT_W / 2 + Math.cos(a) * 24, y + CAT_H / 2 - 2 + Math.sin(a) * 18); }
    }
  }

  for (const p of fx.parts) {
    if (p.delay > 0) continue;
    const a = Math.min(1, p.life / (p.max * 0.35));
    ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
    switch (p.shape) {
      case "dot": ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); break;
      case "spark": ctx.lineWidth = p.size; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke(); break;
      case "shard": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); ctx.restore(); break;
      case "leaf": case "feather":
        ctx.save(); ctx.translate(p.x + (p.shape === "feather" ? Math.sin(p.life * 6) * 6 : 0), p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); break;
      case "text": {
        const grow = Math.min(1, (p.max - p.life) * 10); // pops in with a quick overshoot
        ctx.font = font(p.size * (0.6 + grow * 0.5 - Math.max(0, grow - 0.9))); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineJoin = "round"; ctx.lineWidth = p.size / 5; ctx.strokeStyle = "rgba(29,21,48,.85)"; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
        break;
      }
    }
  }
  ctx.globalAlpha = 1;

  for (const g of fx.rings) {
    if (g.delay > 0) continue;
    const k = 1 - g.life / g.total;
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = g.color; ctx.lineWidth = g.width * (1 - k * 0.6);
    ctx.beginPath(); ctx.arc(g.x, g.y, 6 + g.max * (1 - (1 - k) ** 3), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.textBaseline = "alphabetic";
}

// Whole-screen effects for the player, in CSS pixels.
export function fxScreen(ctx, fx, w, me, cssW, cssH, now) {
  const r = w.runners[me];
  if (r.zoom > 0 || r.pigeon > 0) { // speed lines rushing past
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineCap = "round";
    for (let k = 0; k < 14; k++) {
      const y = cssH * hash(k * 13 + 1), len = 60 + hash(k) * 140, x = cssW - (((now * (1.4 + hash(k + 5))) + hash(k + 2) * cssW * 2) % (cssW * 1.6));
      ctx.lineWidth = 1 + hash(k + 7) * 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
    }
  }
  const vignette = (rgb, strength) => {
    const g = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.35, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
  };
  if (r.laser > 0) vignette("255,30,30", 0.35 + Math.sin(now / 70) * 0.15);
  if (r.dizzy > 0) vignette("140,220,110", 0.45 * Math.min(1, r.dizzy));
  if (r.zoom > 0) vignette("255,200,60", 0.3);

  if (fx.flash) { ctx.globalAlpha = (fx.flash.life / fx.flash.total) * 0.45; ctx.fillStyle = fx.flash.color; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1; }
}
