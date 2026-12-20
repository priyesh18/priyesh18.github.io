// Everything on the canvas is drawn here from shapes: no image files. World units are pixels at 32 px per tile.
import { ROWS } from "./tracks.js";
import { T, CAT_W, CAT_H, LAPS, POWERS, EFFECT, TAUNTS, tile, placeOf } from "./sim.js";

const OUT = "#1d1530";
export const CATS = [
  { name: "Ginger Tabby", fur: "#f08a3c", dark: "#b8561a", chest: "#ffd9b3", eye: "#7ccf4a", look: "stripes" },
  { name: "Black Cat", fur: "#2b2733", dark: "#151219", chest: "#2b2733", eye: "#ffd23f", look: "plain" },
  { name: "Siamese", fur: "#f4e8d4", dark: "#5b3f30", chest: "#fff7e8", eye: "#45a6ff", look: "points" },
  { name: "Sphynx", fur: "#f0b7a6", dark: "#cf8a78", chest: "#f7ccbe", eye: "#8bd36a", look: "sphynx" },
  { name: "Maine Coon", fur: "#8b6a4e", dark: "#4d3826", chest: "#eadbc5", eye: "#e8a531", look: "coon" },
  { name: "Tuxedo", fur: "#24232a", dark: "#111014", chest: "#ffffff", eye: "#9be06a", look: "tuxedo" },
  { name: "Calico", fur: "#fbf6ee", dark: "#2a2420", chest: "#fbf6ee", eye: "#d4a62a", look: "calico" },
  { name: "Scottish Fold", fur: "#9ba4ae", dark: "#6a727c", chest: "#d9dee3", eye: "#f2a93b", look: "fold" },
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

// A cat facing right in its 30x26 box at (x, y). st: phase (run cycle), vy, ground, t and the status effects.
export function drawCat(ctx, cat, x, y, st = {}) {
  const C = CATS[cat], t = st.t ?? 0, run = st.phase ?? 0;
  ctx.save();
  ctx.translate(x + CAT_W / 2, y + CAT_H);
  if (st.flip) ctx.scale(-1, 1);
  ctx.lineJoin = ctx.lineCap = "round";
  // Reactions: each hit looks different, so you can tell what got you.
  const rt = st.reactT ?? 99, k = st.react;
  const spin = (a) => { ctx.translate(0, -CAT_H / 2); ctx.rotate(a); ctx.translate(0, CAT_H / 2); };
  if (st.landT < 0.18) { const q = 1 - st.landT / 0.18; ctx.scale(1 + 0.25 * q, 1 - 0.28 * q); } // squash on landing
  if (k === "scared" && rt < 0.6) spin((rt / 0.6) * Math.PI * 2); // leaps and spins
  else if (k === "bump" && rt < 0.5) spin(-(rt / 0.5) * Math.PI * 2); // tumbles over
  else if (k === "pot" && rt < 1.1) { // flattened like a pancake, then springs back
    const q = rt < 0.8 ? 1 : 1 - (rt - 0.8) / 0.3, wob = rt < 0.8 ? 0 : Math.sin((rt - 0.8) * 40) * 0.2 * q;
    ctx.scale(1 + 0.45 * q, 1 - 0.65 * q + wob);
  } else if (k === "slow" && st.slow) { ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.rotate(Math.sin(t * 18) * 0.18); } // skids and wobbles
  else if (k === "tangled" && rt < 1) ctx.translate(Math.sin(t * 50) * 1.5, 0); // struggling
  else if (st.stun) spin(t * 12);
  if (st.dizzy) { ctx.translate(0, -CAT_H / 2); ctx.rotate(Math.sin(t * 4) * 0.28); ctx.translate(0, CAT_H / 2); }
  if (st.laser) ctx.translate(0, -Math.abs(Math.sin(t * 10)) * 7); // pouncing at the dot
  const air = st.ground === false ? (st.vy < 0 ? "up" : "down") : null;
  ctx.translate(0, air ? 0 : -Math.abs(Math.sin(run)) * 1.5);
  const fur = C.fur, dark = C.dark;

  if (st.zoom) for (let k = 0; k < 3; k++) line(ctx, -20 - k * 3, -18 + k * 6, -34 - k * 3 - Math.sin(t * 30 + k) * 4, -18 + k * 6, "rgba(255,255,255,.8)", 2);

  // tail
  const tailW = C.look === "coon" ? 7 : C.look === "sphynx" ? 2.5 : 4.5, wag = Math.sin(t * 7) * 3;
  ctx.beginPath(); ctx.moveTo(-11, -14); ctx.quadraticCurveTo(-22, -14 + wag, -20, -27 + wag);
  ctx.strokeStyle = OUT; ctx.lineWidth = tailW + 3; ctx.stroke();
  ctx.strokeStyle = C.look === "points" ? dark : fur; ctx.lineWidth = tailW; ctx.stroke();

  // legs: a trot on the ground, tucked or stretched in the air
  const legs = [[-9, 0], [-5, Math.PI], [6, Math.PI], [10, 0]];
  for (const [lx, ph] of legs) {
    const flail = k === "slow" && st.slow ? Math.sin(t * 30 + ph) * 6 : 0;
    const swing = flail ? flail : air === "up" ? (lx < 0 ? -5 : 5) : air === "down" ? (lx < 0 ? -2 : 3) : Math.sin(run + ph) * 4;
    line(ctx, lx, -8, lx + swing, -1, OUT, 5.5);
    line(ctx, lx, -8, lx + swing, -1, C.look === "points" ? dark : fur, 3.2);
    if (C.look === "tuxedo") line(ctx, lx + swing, -2, lx + swing, -1, "#fff", 3.2);
  }

  // body
  ctx.lineWidth = 1.6; ctx.strokeStyle = OUT;
  ell(ctx, -1, -13, 13, C.look === "coon" ? 8.5 : 7.5, fur);
  ctx.save(); ctx.beginPath(); ctx.ellipse(-1, -13, 12.2, 7, 0, 0, Math.PI * 2); ctx.clip();
  if (C.look === "stripes") for (const sx of [-9, -4, 1]) line(ctx, sx, -21, sx + 2, -12, dark, 2.4);
  if (C.look === "calico") { ell(ctx, -7, -16, 5, 4, "#e8892f", false); ell(ctx, 3, -17, 4, 3.2, "#2a2420", false); ell(ctx, -1, -9, 3, 2.5, "#e8892f", false); }
  if (C.look === "tuxedo" || C.look === "coon") ell(ctx, 8, -9, 6, 5, C.chest, false);
  if (C.look === "sphynx") for (const sx of [-6, -2, 2]) { ctx.beginPath(); ctx.arc(sx, -14, 4, Math.PI * 1.2, Math.PI * 1.8); ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;

  // head and ears
  const hx = 10, hy = -19, hr = C.look === "fold" ? 8.5 : 8;
  const earIn = C.look === "points" ? dark : "#f4a3b4", earFur = C.look === "points" ? dark : fur;
  if (C.look === "fold") {
    poly(ctx, [[4, -24], [8, -28], [10, -25]], earFur); poly(ctx, [[11, -26], [15, -29], [16, -24]], earFur);
  } else {
    const big = C.look === "sphynx" ? 3 : 0;
    poly(ctx, [[3, -23], [5 - big / 2, -33 - big], [10, -26]], earFur);
    poly(ctx, [[10, -27], [15 + big / 2, -33 - big], [17, -22]], earFur);
    ctx.lineWidth = 0;
    poly(ctx, [[5, -25], [6, -30], [9, -26]], earIn); poly(ctx, [[11.5, -26], [14.5, -30], [15.5, -23.5]], earIn);
    ctx.lineWidth = 1.6;
    if (C.look === "coon") { line(ctx, 5, -33, 4, -37, OUT, 1.2); line(ctx, 15, -33, 16, -37, OUT, 1.2); }
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  ell(ctx, hx, hy, hr, hr * 0.92, fur);
  if (C.look === "points") ell(ctx, 14, -17, 5, 4.5, dark, false);
  if (C.look === "tuxedo") ell(ctx, 14, -15.5, 4, 3, "#fff", false);
  if (C.look === "calico") ell(ctx, 7, -23, 4, 3, "#e8892f", false);
  if (C.look === "stripes") { line(ctx, 8, -26, 8, -23, dark, 1.6); line(ctx, 11, -26.5, 11, -23.5, dark, 1.6); }

  // face
  if (st.dizzy) {
    ctx.beginPath();
    for (let a = 0; a < 12; a += 0.4) ctx.lineTo(13 + Math.cos(a + t * 8) * a * 0.25, -20 + Math.sin(a + t * 8) * a * 0.25);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
  } else if (st.stun) {
    line(ctx, 11, -22, 15, -18, OUT, 1.5); line(ctx, 15, -22, 11, -18, OUT, 1.5);
  } else {
    ell(ctx, 13.5, -20, 2.3, 2.9, C.eye, false);
    ell(ctx, 14, -20, 0.8, 2.3, "#111", false);
    ell(ctx, 13, -21.3, 0.6, 0.6, "#fff", false);
  }
  poly(ctx, [[17, -17.5], [18.6, -17.5], [17.8, -16.4]], "#e7708a");
  ctx.lineWidth = 0.7;
  line(ctx, 17, -16, 24, -17, "rgba(255,255,255,.75)", 0.7); line(ctx, 17, -15, 24, -14, "rgba(255,255,255,.75)", 0.7);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;

  if (st.sits) { // riding a cardboard box on wheels
    ctx.lineWidth = 1.4; poly(ctx, [[-15, -16], [15, -16], [14, -4], [-14, -4]], "#c99a5c"); line(ctx, -15, -16, -20, -21, OUT, 1.4); line(ctx, 15, -16, 20, -21, OUT, 1.4);
    for (const wx of [-9, 9]) { ell(ctx, wx, -3.5, 3.5, 3.5, "#3a3a44"); line(ctx, wx, -3.5, wx + Math.cos(run) * 3, -3.5 + Math.sin(run) * 3, "#bbb", 1); }
  }
  if (st.stun) for (let k = 0; k < 3; k++) {
    const a = t * 6 + (k * Math.PI * 2) / 3;
    ctx.fillStyle = "#ffd23f"; ctx.font = "8px sans-serif"; ctx.fillText("★", 6 + Math.cos(a) * 9, -32 + Math.sin(a) * 3);
  }
  if (st.shield) {
    ctx.beginPath(); ctx.arc(0, -14, 21, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,120,170,${0.55 + Math.sin(t * 6) * 0.25})`; ctx.lineWidth = 2.5; ctx.stroke();
  }
  if (k === "tangled" && rt < 1.5) { // wrapped in yarn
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
    const x = r.px + (r.x - r.px) * alpha, y = r.py + (r.y - r.py) * alpha;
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
      slow: r.slow > 0, laser: r.laser > 0, react: react?.kind, reactT: react ? fx.time - react.t : 99, landT: landAt != null ? fx.time - landAt : 99,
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
    ctx.translate(px, by + 2); ctx.scale(rad / 10, rad / 10); drawCat(ctx, o.cat, -25, -7, { phase: 0 });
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

  (hud.taunts ?? []).forEach((t, k) => t.until > now && drawTaunt(ctx, t, 16, 96 + k * 160, now, text));
  ctx.textBaseline = "alphabetic";
}

// A meme taunt card at (x, y), 170x150 CSS px: the cat in the meme's pose (our own drawing) and its catchphrase.
export function drawTaunt(ctx, tn, x, y, now, text) {
  const age = (now - tn.start) / 1000, a = age, C = CATS[tn.cat], fur = C.fur;
  const sc = age < 0.16 ? 0.5 + (age / 0.16) * 0.7 : age < 0.26 ? 1.2 - ((age - 0.16) / 0.1) * 0.2 : 1; // pops in like a banner
  ctx.save();
  ctx.globalAlpha = Math.min(1, (tn.until - now) / 300);
  ctx.translate(x + 85, y + 75); ctx.scale(sc, sc); ctx.rotate(-0.04);
  ctx.beginPath(); ctx.roundRect(-85, -75, 170, 150, 14); ctx.fillStyle = "rgba(20,12,40,.82)"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.roundRect(-82, -72, 164, 144, 12); ctx.clip();
  ctx.translate(-8, 22); ctx.scale(2.6, 2.6); // origin: the cat's feet, in drawCat's own units
  ctx.lineJoin = ctx.lineCap = "round"; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  const cat = (st = {}) => { drawCat(ctx, tn.cat, -CAT_W / 2, -CAT_H, { t: a, ...st }); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; };
  const eyePatch = () => ell(ctx, 13.5, -20.5, 3.2, 3.4, C.look === "points" ? C.dark : fur, false);
  switch (tn.id) {
    case "hehe": // evil snicker: shoulders shaking, eyes squeezed, paw over the mouth
      ctx.translate(Math.sin(a * 45) * 0.7, 0); cat(); eyePatch();
      line(ctx, 11.5, -19.5, 13.5, -21.8, OUT, 1.4); line(ctx, 13.5, -21.8, 15.5, -19.5, OUT, 1.4);
      ell(ctx, 17.5, -14.5, 3.6, 3, fur);
      break;
    case "vroom": { // reckless driver: a tiny red car, tilted, speed lines behind
      ctx.rotate(-0.06 + Math.sin(a * 20) * 0.03); ctx.translate(0, -Math.abs(Math.sin(a * 14)) * 1.5);
      for (let k = 0; k < 3; k++) line(ctx, -26 - k * 4 - ((a * 120) % 10), -14 + k * 5, -40 - k * 4 - ((a * 120) % 10), -14 + k * 5, "rgba(255,255,255,.8)", 1.5);
      cat();
      ctx.lineWidth = 1.4; poly(ctx, [[-22, -12], [8, -12], [12, -17], [22, -17], [26, -10], [26, -1], [-22, -1]], "#e63946");
      line(ctx, 12, -17, 18, -27, "#9fd8ff", 2); // windscreen
      for (const wx of [-13, 17]) { ell(ctx, wx, -0.5, 4.5, 4.5, "#2a2a33"); ell(ctx, wx, -0.5, 1.6, 1.6, "#bbb", false); }
      break;
    }
    case "huh": // head tilt, eyes wide, a question mark
      ctx.translate(0, -CAT_H / 2); ctx.rotate(-0.22 + Math.sin(a * 3) * 0.04); ctx.translate(0, CAT_H / 2);
      cat(); ell(ctx, 13.5, -20.5, 3, 3.5, "#fff"); ell(ctx, 14, -20.5, 1.2, 1.2, "#111", false);
      ctx.fillStyle = "#ffd23f"; ctx.font = "900 12px system-ui"; ctx.fillText("?", 20, -24 - Math.sin(a * 6) * 1.5);
      break;
    case "sob": // crying, but a brave thumbs up
      cat(); ell(ctx, 13.5, -20.5, 3, 3.4, "#bfe8ff");
      for (let k = 0; k < 3; k++) { const d = (a * 30 + k * 6) % 18; ell(ctx, 13 + k * 0.6, -17 + d, 1, 1.4, "#6ec8ff", false); }
      ell(ctx, 22, -11, 3.4, 3, fur); line(ctx, 22, -13, 22, -18, OUT, 3.6); line(ctx, 22, -13, 22, -18, fur, 2);
      break;
    case "spin": // spinning on the spot, round and round
      ctx.scale(Math.cos(a * 14) || 0.01, 1); cat();
      break;
    case "chipi": // dancing side to side, paws in the air
      ctx.translate(Math.sin(a * 11) * 4, -Math.abs(Math.sin(a * 11)) * 2);
      cat();
      for (const [x0, x1] of [[3, -1 + Math.sin(a * 22) * 2], [12, 20 + Math.sin(a * 22 + 1) * 2]]) { line(ctx, x0, -14, x1, -30, OUT, 5); line(ctx, x0, -14, x1, -30, fur, 3); }
      break;
    case "pop": { // mouth snapping open and shut
      const open = Math.floor(a * 7) % 2 === 0;
      ctx.translate(0, open ? -1 : 0); cat();
      ell(ctx, 17, -14.5, open ? 3.2 : 1.6, open ? 4 : 0.7, "#3a1020");
      break;
    }
    case "no": // deadpan: flat eyes, flat mouth, slowly zooming in
      ctx.scale(1 + a * 0.06, 1 + a * 0.06); cat(); eyePatch();
      line(ctx, 11.5, -20.5, 15.8, -20.5, OUT, 1.6); line(ctx, 15.5, -13.5, 19.5, -14, OUT, 1.2);
      break;
    case "ceiling": // peeking down from a hole in the ceiling
      ctx.fillStyle = "#5a4a3a"; ctx.fillRect(-40, -38, 80, 10);
      ctx.save(); ctx.translate(0, -28 + Math.min(1, a * 2) * 6); ctx.scale(1, -1); cat({ phase: 0 }); ctx.restore();
      break;
    case "keyboard": { // playing them off on a little keyboard
      cat();
      ctx.lineWidth = 1.2; poly(ctx, [[-4, -9], [30, -9], [32, -2], [-6, -2]], "#f4f4f8");
      for (let k = 0; k < 6; k++) line(ctx, -2 + k * 5.5, -8, -3 + k * 5.5, -3, "#2a2a33", 1);
      const hit = Math.floor(a * 8) % 2;
      for (const [px, up] of [[14, hit], [22, 1 - hit]]) ell(ctx, px, -10 - up * 2.5, 2.8, 2.2, fur);
      break;
    }
    default: cat();
  }
  ctx.restore();
  ctx.textBaseline = "middle";
  const cap = TAUNTS[tn.id] ?? "";
  text(cap, 0, 56, cap.length > 14 ? 12 : 19, "#ffd23f", "center");
  ctx.restore();
}

export const POWER_LABEL = (k) => (k ? `${POWERS[k][1]} ${POWERS[k][0]}` : "");
