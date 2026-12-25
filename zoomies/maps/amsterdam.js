// Amsterdam: brick quays with flower stalls, the gabled canal houses standing behind them, two houseboats to run along,
// the Magere Brug with its balance beams, a hump of a brick bridge and De Gooyer's windmill. Lap 1 is a soft spring
// morning; from lap 2 it's King's Day: orange bunting, flags out, boats full of orange. A map is its track plus its look
// (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Amsterdam",
  seg(sky(5, 36) + `
.....................??........??...
...................======...........
....................................
...........B...................B....
####################################
####################################
####################################`, "houses"),

  // from a flower stall up to a pallet hanging from the hoisting beams, then a side canal
  seg(sky(3, 40) + `
...................fff..................
.................EEEEEEEE...............
.......???..............................
......=======...........................
........................................
..................................B.....
############################...#########
############################...#########
############################...#########`, "houses"),

  // Two houseboats: up on the barge's deckhouse, across to the ark's flat roof, back to the quay
  seg(sky(5, 50) + `
..........??....................???...............
..................................................
......###########............#############........
......###########............#############........
##..##################..####################..####
##..##################..####################..####
##..##################..####################..####`, "houseboats"),

  seg(sky(5, 36) + `
............??......................
....................................
....................................
...B................................
##########..###############..#######
##########..###############..#######
##########..###############..#######`, "houses"),

  // The Magere Brug: the deck, or up along its two balance beams and over the gap where they meet. The solid rows
  // under the deck are drawn as its spans and the Amstel.
  seg(sky(5, 48) + `
.............???...............fff..............
............EEEEEEEEEEE..EEEEEEEEEEE............
................................................
................................................
################################################
################################################
################################################`, "brug"),

  seg(sky(4, 40) + `
.........................??.............
..................??.EEEEEEEE...........
........................................
.......======...........................
........................fff.....B.......
##################...###################
##################...###################
##################...###################`, "houses"),

  // De Gooyer, open sky round it
  seg(sky(5, 44) + `
.....???.......??...................??......
....======.........................======...
............................................
..............B................B............
############################################
############################################
############################################`, "mill"),

  // A brick bridge over a canal: a step up, bikes along its railing
  seg(sky(6, 40) + `
..............???.......................
........................................
............################............
########################################
########################################
########################################`, "hump"),

  seg(sky(5, 34) + `
.......??.............fff.........
....................=======.......
..................................
..............B...................
#######...########################
#######...########################
#######...########################`, "houses"),
);

const base = 9 * T, FAR = 8.55 * T, WATER = 10.55 * T; // the street, the far shore, the canal against the quay
const CREAM = "#f0e9dc", ORANGE = "#f08a35", GREEN = "#557a68", FRAME = "#dfd3c4", IRON = "#59656b", WOOD = "#a98563";
const water = (tw) => (tw ? "#7fa3b3" : "#859fa8");
const at = (kind) => rows.decos.find((d) => d.kind === kind);
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const BRUG = at("brug");

// Runs of one tile along a row, within a landmark's columns: [from, to) counted from its first column.
const runs = (d, r, ch) => {
  const out = [];
  for (let c = 0; c < d.cols; c++) if (rows.rows[r][d.c + c] === ch) { if (out.at(-1)?.[1] === c) out.at(-1)[1]++; else out.push([c, c + 1]); }
  return out;
};
// Whole houses along the quay between the side canals, each with its own gable, never cut by the water.
const GABLES = ["step", "neck", "bell", "neck", "step", "bell"], BRICK = ["#bc9786", "#ae8d7f", "#c6ab97", "#b5958c", "#a49185"];
let id = 0;
for (const d of rows.decos) {
  d.quay = runs(d, 9, "#"); d.canals = runs(d, 9, "."); d.houses = []; d.elms = [];
  d.hung = d.kind === "houses" ? [4, 5].flatMap((r) => runs(d, r, "E").map((e) => [...e, r])) : []; // pallets: from, to, row
  const stand = d.kind === "houses" ? d.quay : d.kind === "hump" ? [[0, 8.5], [31.5, 40]] : [];
  for (const [a, b] of stand) {
    const n = Math.max(1, Math.round((b - a) / 3.7)), wd = (b - a) / n;
    for (let k = 0; k < n; k++, id++) {
      const mid = a + (k + 0.5) * wd, hung = d.hung.find(([p, q]) => mid > p && mid < q);
      if (n > 5 && k === (n >> 1)) { d.elms.push(mid * T); continue; } // a gap in a long row, an elm in it
      d.houses.push({ x: (mid - wd / 2) * T, wd: wd * T, id, gable: GABLES[id % 6], wall: BRICK[(id * 2) % 5], h: (hung ? 9.4 - hung[2] : 3.7 + hash(id * 9 + 4) * 0.9) * T, hung });
    }
  }
}

// ---- sky: big Dutch clouds over a far row of gables, the Westerkerk's tower among them
function cloud(ctx, x, y, s, color) { // flat underneath, heaped on top
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - 78 * s, y);
  for (const [dx, dy, r] of [[-56, -8, 20], [-26, -20, 28], [12, -26, 32], [46, -12, 24], [70, -4, 13]]) { ctx.moveTo(x + (dx + r) * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, Math.PI, 0); ctx.rect(x + (dx - r) * s, y + (dy - 0.5) * s, 2 * r * s, (0.5 - dy) * s); }
  ctx.rect(x - 76 * s, y - 9 * s, 159 * s, 9 * s); ctx.fill();
}
function skyline(ctx, camX, viewW, para, step, tall, color) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color; ctx.beginPath();
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = tall * (0.6 + hash(k * 7 + step) * 0.4), x = k * step - off, y = FAR - h, wd = step + 0.6, m = x + wd / 2, kind = hash(k * 3 + step);
    ctx.rect(x, y, wd, h);
    if (kind < 0.35) for (let s = 0; s < 3; s++) ctx.rect(x + 5 + s * 5, y - 5 - s * 5, wd - 10 - s * 10, 6);
    else if (kind < 0.65) { ctx.rect(m - 6, y - 17, 12, 18); ctx.moveTo(m - 8, y - 16); ctx.lineTo(m, y - 22); ctx.lineTo(m + 8, y - 16); }
    else { ctx.moveTo(x + 2, y + 1); ctx.bezierCurveTo(x + 5, y - 9, m - 8, y - 5, m - 7, y - 14); ctx.quadraticCurveTo(m, y - 22, m + 7, y - 14); ctx.bezierCurveTo(m + 8, y - 5, x + wd - 5, y - 9, x + wd - 2, y + 1); }
  }
  ctx.fill();
}
function wester(ctx, camX, viewW, tw) { // the Westertoren: a brick shaft, tiers of pale stone and lead that step in, the blue imperial crown
  const step = 1500, off = camX * 0.13, s = 2.15, brick = tw ? "#b9a29b" : "#b5a5a1", stone = tw ? "#dcdad3" : "#d3d2ce", dim = tw ? "#a5a8ad" : "#a3a6aa", crown = tw ? "#6d93b8" : "#7893ae";
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const cx = k * step - off + 760, box = (hw, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(cx - hw * s, FAR - b * s, hw * 2 * s, (b - a) * s); };
    ctx.fillStyle = brick; ctx.fillRect(cx - 52 * s, FAR - 20 * s, 48 * s, 20 * s); // the church behind
    ctx.fillStyle = dim; ctx.beginPath(); ctx.moveTo(cx - 54 * s, FAR - 20 * s); ctx.lineTo(cx - 48 * s, FAR - 31 * s); ctx.lineTo(cx, FAR - 31 * s); ctx.lineTo(cx, FAR - 20 * s); ctx.fill();
    box(5.6, 0, 40, brick); box(1.5, 27, 36, dim); box(1.5, 12, 21, dim); box(6.4, 39, 41, stone);
    box(4.9, 41, 52, stone); box(1.7, 42, 50, dim); box(5.7, 52, 53.4, stone); for (const d of [-1, 1]) { ctx.fillStyle = stone; ctx.fillRect(cx + d * 5 * s - 1.5, FAR - 56 * s, 3, 6); }
    box(3.9, 53, 63, stone); ell(ctx, cx, FAR - 58.5 * s, 5, 5, dim, false); ell(ctx, cx, FAR - 58.5 * s, 3.6, 3.6, "#e9dfc3", false); box(4.6, 63, 64.2, stone);
    box(2.9, 64, 72, stone); box(1, 65, 70.5, dim); box(3.5, 72, 73, stone);
    ctx.fillStyle = crown; ctx.beginPath(); ctx.moveTo(cx - 2.6 * s, FAR - 73 * s); ctx.bezierCurveTo(cx - 5 * s, FAR - 78 * s, cx - 2.4 * s, FAR - 80.5 * s, cx, FAR - 81 * s); ctx.bezierCurveTo(cx + 2.4 * s, FAR - 80.5 * s, cx + 5 * s, FAR - 78 * s, cx + 2.6 * s, FAR - 73 * s); ctx.fill();
    ctx.fillStyle = "#d8bd7d"; ctx.fillRect(cx - 2.9 * s, FAR - 74 * s, 5.8 * s, 2.5); ell(ctx, cx, FAR - 82 * s, 2.3, 2.3, "#d8bd7d", false); ctx.fillRect(cx - 0.7, FAR - 88 * s, 1.4, 12);
  }
}

// ---- the street: houses, trees, bikes, flags
function gablePath(ctx, kind, x, y, wd) { // from the eaves at the left, over the top, to the eaves at the right; returns its height
  const m = x + wd / 2, L = x + 3, R = x + wd - 3;
  ctx.beginPath(); ctx.moveTo(L, y);
  if (kind === "step") {
    const n = 4, run = (wd / 2 - 16) / n;
    for (let k = 0; k < n; k++) { ctx.lineTo(L + k * run, y - (k + 1) * 11); ctx.lineTo(L + (k + 1) * run, y - (k + 1) * 11); }
    ctx.lineTo(L + n * run, y - 56); ctx.lineTo(R - n * run, y - 56);
    for (let k = n - 1; k >= 0; k--) { ctx.lineTo(R - (k + 1) * run, y - (k + 1) * 11); ctx.lineTo(R - k * run, y - (k + 1) * 11); }
    ctx.lineTo(R, y); return 56;
  }
  if (kind === "neck") { ctx.lineTo(m - 25, y); ctx.lineTo(m - 25, y - 50); ctx.lineTo(m + 25, y - 50); ctx.lineTo(m + 25, y); ctx.lineTo(R, y); return 50; }
  ctx.bezierCurveTo(L + 5, y - 24, m - 25, y - 14, m - 23, y - 48); ctx.quadraticCurveTo(m, y - 66, m + 23, y - 48); ctx.bezierCurveTo(m + 25, y - 14, R - 5, y - 24, R, y); return 56;
}
function house(ctx, x0, { x, wd, h, id, gable, wall }) {
  const X = x0 + x, m = X + wd / 2, y = base - h, cols = 2;
  ctx.fillStyle = wall; ctx.fillRect(X, y, wd + 0.5, h);
  if (gable === "neck") { // white scrolls either side of the neck
    ctx.fillStyle = CREAM;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(m + d * 25, y); ctx.lineTo(m + d * 25, y - 40); ctx.quadraticCurveTo(m + d * 29, y - 12, m + d * 40, y - 11); ctx.quadraticCurveTo(m + d * 48, y - 9, m + d * 46, y); ctx.fill(); }
  }
  const top = gablePath(ctx, gable, X, y + 0.5, wd);
  ctx.fillStyle = wall; ctx.fill(); ctx.strokeStyle = CREAM; ctx.lineWidth = 3; ctx.stroke();
  if (gable === "neck") { ctx.fillStyle = CREAM; ctx.beginPath(); ctx.moveTo(m - 30, y - 49); ctx.quadraticCurveTo(m, y - 74, m + 30, y - 49); ctx.fill(); }
  // the hoisting beam, its hook, and the loft door below it
  ctx.fillStyle = "#77706b"; ctx.fillRect(m - 7, y - 21, 14, 22); ctx.fillStyle = FRAME; ctx.fillRect(m - 9, y + 1, 18, 2);
  ctx.fillStyle = "#5e4f49"; ctx.fillRect(m - 3.5, y - top + 15, 7, 8); ctx.fillRect(m - 0.8, y - top + 23, 1.6, 6);
  ctx.fillStyle = "rgba(70,45,40,.16)"; ctx.fillRect(X + wd - 2, y, 2.5, h);
  const gap = wd / cols, floors = Math.floor((h - 52) / 42);
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) { // tall sashes, one cross bar each
    const wx = X + gap * (k + 0.5) - 9, wy = y + 12 + f * 42;
    ctx.fillStyle = FRAME; ctx.fillRect(wx - 2, wy - 2, 22, 31); ctx.fillStyle = "#7f8488"; ctx.fillRect(wx, wy, 18, 27); ctx.fillStyle = FRAME; ctx.fillRect(wx, wy + 11, 18, 1.6); ctx.fillRect(wx + 8.2, wy, 1.6, 27);
  }
  // the ground floor, plain: a door up its step
  ctx.fillStyle = FRAME; ctx.fillRect(X, base - 47 - (id % 3) * 3, wd, 2.5);
  const dx = X + wd * (id % 2 ? 0.27 : 0.73); ctx.fillStyle = FRAME; ctx.fillRect(dx - 12, base - 41, 24, 41); ctx.fillStyle = id % 3 ? "#66786f" : "#7b6660"; ctx.fillRect(dx - 9, base - 30, 18, 30); ctx.fillStyle = "#8b9092"; ctx.fillRect(dx - 9, base - 38, 18, 6);
}
function elm(ctx, x, foot, s, tw) { // an elm: a slim trunk, forking, under a loose tall crown
  const leaf = tw ? "#8fa878" : "#8ba081", light = tw ? "#a6bb8a" : "#9fb091";
  line(ctx, x, foot, x, foot - 74 * s, "#7a6b60", 6 * s); line(ctx, x, foot - 50 * s, x - 18 * s, foot - 86 * s, "#7a6b60", 3.5 * s); line(ctx, x, foot - 58 * s, x + 17 * s, foot - 90 * s, "#7a6b60", 3.5 * s);
  for (const [dx, dy, r] of [[-26, -92, 21], [25, -96, 22], [-12, -116, 25], [15, -122, 23], [0, -96, 24]]) ell(ctx, x + dx * s, foot + dy * s, r * s, r * 0.88 * s, leaf, false);
  for (const [dx, dy, r] of [[-16, -124, 13], [12, -129, 12], [-30, -98, 9]]) ell(ctx, x + dx * s, foot + dy * s, r * s, r * 0.7 * s, light, false);
}
function bike(ctx, x, foot, color) { // a Dutch city bike, high handlebars, seen side-on
  ctx.strokeStyle = color; ctx.lineWidth = 1.7; const y = foot - 10;
  for (const d of [-14, 14]) { ctx.beginPath(); ctx.arc(x + d, y, 9, 0, 7); ctx.stroke(); }
  ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 2, y); ctx.lineTo(x - 7, y - 17); ctx.lineTo(x - 14, y); ctx.moveTo(x - 2, y); ctx.quadraticCurveTo(x + 5, y - 6, x + 9, y - 14); ctx.moveTo(x + 14, y); ctx.lineTo(x + 8, y - 20); ctx.lineTo(x + 2, y - 21); ctx.stroke();
  ctx.fillStyle = color; ctx.fillRect(x - 12, y - 19, 10, 3);
}
function railing(ctx, a, b, foot, color) {
  ctx.fillStyle = color; ctx.fillRect(a, foot - 23, b - a, 2.5); ctx.fillRect(a, foot - 12, b - a, 1.5);
  for (let x = a; x <= b - 2; x += (b - a - 2.5) / Math.round((b - a) / 30)) ctx.fillRect(x, foot - 23, 2.5, 23);
}
function flag(ctx, x, y, d, now) { // red, white and blue on a slanting pole, the orange streamer above it
  const tx = x + d * 25, ty = y - 27, wave = Math.sin(now / 500 + x) * 2;
  line(ctx, x, y, tx, ty, CREAM, 2.4);
  ["#c25a55", "#f6f1e8", "#4f6d9c"].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(tx, ty + 2 + k * 7); ctx.quadraticCurveTo(tx + d * 16, ty + k * 7 + wave, tx + d * 33, ty + 4 + k * 7 + wave); ctx.lineTo(tx + d * 33, ty + 11 + k * 7 + wave); ctx.quadraticCurveTo(tx + d * 16, ty + 7 + k * 7 + wave, tx, ty + 9 + k * 7); ctx.fill(); });
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.bezierCurveTo(tx + d * 14, ty - 8 + wave, tx + d * 26, ty + 5, tx + d * 42, ty - 4 - wave); ctx.stroke();
}
function bunting(ctx, x1, y1, x2, y2, sag) {
  const X = (t) => x1 + (x2 - x1) * t, Y = (t) => y1 + (y2 - y1) * t + 4 * sag * t * (1 - t), n = Math.round((x2 - x1) / 17);
  ctx.strokeStyle = CREAM; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2); ctx.stroke();
  ctx.fillStyle = ORANGE; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; ctx.beginPath(); ctx.moveTo(X(t) - 5, Y(t)); ctx.lineTo(X(t) + 5, Y(t)); ctx.lineTo(X(t), Y(t) + 11); ctx.fill(); }
}

// ---- the water's edge
function quay(ctx, a, b, left, right) { // brown brick under a bluestone edge, iron rings to tie up to
  ctx.fillStyle = "#94715f"; ctx.fillRect(a, base, b - a + 0.6, WATER - base);
  ctx.fillStyle = "rgba(60,35,30,.15)"; for (let r = 0; r < 4; r++) ctx.fillRect(a, base + 18 + r * 9, b - a, 1.3);
  for (let x = Math.ceil(a / 48) * 48; x < b - 8; x += 48) { ctx.fillRect(x, base + 9, 1.3, 9); ctx.fillRect(x + 24, base + 18, 1.3, 9); ctx.fillRect(x, base + 27, 1.3, 9); }
  ctx.fillStyle = "#e9e3d8"; ctx.fillRect(a, base, b - a + 0.6, 6); ctx.fillStyle = "#b5b0aa"; ctx.fillRect(a, base + 6, b - a + 0.6, 3);
  ctx.fillStyle = "#69645a"; ctx.fillRect(a, WATER - 5, b - a + 0.6, 5);
  ctx.fillStyle = "#c2b7ab"; if (left) ctx.fillRect(a, base + 9, 6, WATER - base - 14); if (right) ctx.fillRect(b - 6, base + 9, 6, WATER - base - 14);
}
function sloop(ctx, x, y, tw, d = 1) { // an open canal boat; on King's Day it's full of orange balloons
  ctx.save(); ctx.translate(x, y); ctx.scale(d, 1);
  if (tw) { for (const [bx, by, r] of [[-26, -13, 7], [-14, -17, 8], [-1, -14, 7.5], [11, -18, 8], [22, -13, 6.5]]) { ell(ctx, bx, by, r, r * 1.1, ORANGE, false); ell(ctx, bx - r * 0.3, by - r * 0.4, r * 0.25, r * 0.35, "#ffc48c", false); } }
  else { ctx.fillStyle = CREAM; ctx.fillRect(-20, -11, 9, 5); ctx.fillRect(4, -11, 9, 5); }
  ctx.fillStyle = "#4d626a"; ctx.beginPath(); ctx.moveTo(-42, -9); ctx.lineTo(34, -9); ctx.quadraticCurveTo(43, -10, 49, -14); ctx.quadraticCurveTo(44, 4, 32, 5); ctx.lineTo(-37, 5); ctx.fill();
  ctx.strokeStyle = "#d9c9a8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-42, -9); ctx.lineTo(34, -9); ctx.quadraticCurveTo(43, -10, 49, -14); ctx.stroke();
  ctx.restore();
}
function bouncer(ctx, x, wd, tw) { // the boat a cat falls into: a dinghy under a tight canvas cover, or on King's Day a load of balloons
  const y = ROWS * T - 22, mid = x + wd / 2;
  if (tw) { const n = Math.round(wd / 15); for (let k = 0; k < n; k++) { const bx = x + 10 + (k * (wd - 20)) / (n - 1); ell(ctx, bx, y + 4 - (k % 2) * 3, 8.5, 9, ORANGE, false); ell(ctx, bx - 2.5, y + 0.5 - (k % 2) * 3, 2, 3, "#ffc48c", false); } }
  else { ctx.fillStyle = "#7197ad"; ctx.beginPath(); ctx.moveTo(x + 4, y + 9); ctx.quadraticCurveTo(mid, y - 13, x + wd - 4, y + 9); ctx.fill(); line(ctx, x + 10, y + 5.5, x + wd - 10, y + 5.5, "#c9dbe2", 1.5); }
  ctx.fillStyle = "#6f5647"; ctx.beginPath(); ctx.moveTo(x + 2, y + 7); ctx.lineTo(x + wd - 2, y + 7); ctx.quadraticCurveTo(x + wd - 6, y + 20, x + wd - 16, y + 20); ctx.lineTo(x + 16, y + 20); ctx.quadraticCurveTo(x + 6, y + 20, x + 2, y + 7); ctx.fill();
  ctx.fillStyle = "#d9c9a8"; ctx.fillRect(x + 2, y + 7, wd - 4, 2.5);
}
function ripples(ctx, x0, cols, now) {
  ctx.fillStyle = "rgba(255,255,255,.3)";
  for (let k = 0; k < cols / 4; k++) ctx.fillRect(x0 + (k * 4 + 0.6) * T + Math.sin(now / 1000 + k * 2) * 8, WATER + 12 + (k % 3) * 11, 20, 1.6);
}

function houses(ctx, w, d, x0, now) {
  const tw = w.twist, last = d.houses.length - 1;
  d.houses.forEach((o) => house(ctx, x0, o));
  for (const o of d.houses) if (o.hung) for (const s of [-24, 24]) { // the ropes of a hanging pallet, from the beam above it
    const m = x0 + o.x + o.wd / 2;
    line(ctx, m, base - o.h - 26, m + s, o.hung[2] * T + 2, "#e4d6b8", 1.8);
  }
  for (const x of d.elms) elm(ctx, x0 + x, base, 1.05, tw);
  if (tw) d.houses.forEach((o, k) => {
    const n = d.houses[k + 1], x = x0 + o.x + o.wd / 2;
    if (n && k % 2 === 0 && !o.hung && !n.hung) bunting(ctx, x, base - o.h - 27, x0 + n.x + n.wd / 2, base - n.h - 27, 20); // from hook to hook
    const c = d.c + Math.floor((o.x + o.wd / 2) / T);
    if (!o.hung && (k % 4 === 1 || (k === last && k < 2)) && !/[=?]/.test(rows.rows[5].slice(c - 1, c + 4) + rows.rows[6].slice(c - 1, c + 4))) flag(ctx, x0 + o.x + o.wd / 2, base - o.h + 54, 1, now);
  });
}
function street(ctx, w, d, x0, now) { // the quay, its canals, and what floats on them
  const tw = w.twist;
  for (const [a, b] of d.quay) quay(ctx, x0 + a * T, x0 + b * T, a > 0, b < d.cols);
  ripples(ctx, x0, d.cols, now);
  for (const [a, b] of d.canals) bouncer(ctx, x0 + a * T, (b - a) * T, tw);
}

function houseboats(ctx, w, x0, now) {
  const tw = w.twist, X = (c) => x0 + c * T, roof = 7 * T, deck = base;
  const windows = (from, n, gap, y, wd, h, frame) => { for (let k = 0; k < n; k++) { const wx = X(from) + k * gap; ctx.fillStyle = frame; ctx.fillRect(wx - 2.5, y - 2.5, wd + 5, h + 5); ctx.fillStyle = "#75878e"; ctx.fillRect(wx, y, wd, h); ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fillRect(wx, y, wd * 0.35, h); } };
  // an old sailing barge, lived in: the round-bowed iron hull, a low deckhouse
  ctx.fillStyle = "#e7ddcb"; ctx.fillRect(X(6), roof, 11 * T, 2 * T); ctx.fillStyle = "#6f8a7d"; ctx.fillRect(X(6), deck - 15, 11 * T, 15);
  windows(6.7, 3, 62, roof + 17, 32, 23, "#6f8a7d"); windows(14.2, 1, 0, roof + 17, 50, 23, "#6f8a7d"); ctx.fillStyle = "#7d6353"; ctx.fillRect(X(12.6), roof + 15, 25, 49);
  ctx.fillStyle = "#46585f"; ctx.beginPath(); ctx.moveTo(X(4), deck); ctx.lineTo(X(22), deck); ctx.quadraticCurveTo(X(22), WATER + 6, X(20.8), WATER + 18); ctx.lineTo(X(5), WATER + 18); ctx.quadraticCurveTo(X(4), WATER + 4, X(4), deck); ctx.fill();
  ctx.fillStyle = "#e9e3d8"; ctx.fillRect(X(4), deck, 18 * T, 5); ctx.fillStyle = "#a9665a"; ctx.fillRect(X(4.7), WATER + 5, 16.6 * T, 5);
  ctx.fillStyle = "#8d6c50"; ctx.beginPath(); ctx.moveTo(X(18.6), deck + 7); ctx.quadraticCurveTo(X(17.4), deck + 30, X(18.4), WATER + 9); ctx.quadraticCurveTo(X(20), WATER, X(19.6), deck + 7); ctx.fill(); // its leeboard
  // an ark: a flat-roofed wooden house on a concrete float
  ctx.fillStyle = "#8d9f98"; ctx.fillRect(X(29), roof, 13 * T, 2 * T); ctx.fillStyle = "rgba(50,70,65,.13)"; for (let k = 1; k < 26; k++) ctx.fillRect(X(29) + k * 16, roof, 1.3, 2 * T);
  windows(30, 2, 86, roof + 15, 62, 30, CREAM); windows(38.2, 1, 0, roof + 15, 92, 30, CREAM); ctx.fillStyle = CREAM; ctx.fillRect(X(35.7), roof + 14, 30, 50); ctx.fillStyle = "#a7705c"; ctx.fillRect(X(35.7) + 3, roof + 17, 24, 47);
  ctx.fillStyle = "#a5a39c"; ctx.fillRect(X(24), deck, 20 * T, WATER + 14 - deck); ctx.fillStyle = "#e9e3d8"; ctx.fillRect(X(24), deck, 20 * T, 5); ctx.fillStyle = "#87867f"; ctx.fillRect(X(24), deck + 5, 20 * T, 3);
  for (const c of [25, 26.6, 42.6]) { ctx.fillStyle = "#a96f58"; ctx.fillRect(X(c), deck - 11, 18, 11); for (const [dx, dy] of [[3, -15], [9, -20], [15, -15]]) ell(ctx, X(c) + dx, deck + dy, 6, 6, "#7f9a78", false); } // pots on its deck
  // the roofs: a pale edge to run on
  for (const [a, b] of [[6, 17], [29, 42]]) { ctx.fillStyle = "#fbf6ec"; ctx.fillRect(X(a) - 3, roof, (b - a) * T + 6, 5); ctx.fillStyle = "#6d746f"; ctx.fillRect(X(a) - 3, roof + 5, (b - a) * T + 6, 4); }
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(X(5), WATER + 18, 15.5 * T, 1.6); ctx.fillRect(X(24), WATER + 14, 20 * T, 1.6);
  if (tw) { bunting(ctx, X(6), roof + 9, X(17), roof + 9, 5); flag(ctx, X(43.2), deck - 2, 1, now); }
}

// The Magere Brug, in tiles from its middle (u): white timber, a hinged leaf either side of the middle, and over each
// its gate with the balance beam lying level on top, chains down to the leaf's end.
function brug(ctx, w, x0, now) {
  const tw = w.twist, cx = x0 + 24 * T, X = (u) => cx + u * T, WHITE = "#fbf7ee", SHADE = "#cfd0cc", DIM = "#a9b0b1", beam = 6 * T;
  // the railing, behind the cats
  ctx.fillStyle = "#e3e2dc"; ctx.fillRect(X(-20), base - 22, 40 * T, 3); for (let k = 0; k < 40; k++) { ctx.fillRect(X(-20 + k), base - 22, 3, 22); line(ctx, X(-20 + k) + 3, base - 2, X(-19 + k), base - 19, "#d5d6d1", 1.3); }
  // piers in the water, the timber arches between them
  for (const [u, wd] of [[-16.5, 0.7], [-12, 0.7], [-7, 1.3], [7, 1.3], [12, 0.7], [16.5, 0.7]]) {
    ctx.fillStyle = DIM; ctx.fillRect(X(u - wd / 2), base + 8, wd * T, WATER + 14 - base - 8); ctx.fillStyle = SHADE; ctx.fillRect(X(u - wd / 2), base + 8, wd * T * 0.6, WATER + 14 - base - 8);
    ctx.fillStyle = "#8d7a6c"; ctx.fillRect(X(u - wd / 2) - 3, WATER + 8, wd * T + 6, 7);
  }
  for (const [a, b] of [[-20, -16.5], [-16.5, -12], [-12, -7], [7, 12], [12, 16.5], [16.5, 20]]) { ctx.fillStyle = SHADE; ctx.beginPath(); ctx.moveTo(X(a), base + 6); ctx.lineTo(X(b), base + 6); ctx.lineTo(X(b), base + 34); ctx.quadraticCurveTo(X((a + b) / 2), base + 4, X(a), base + 34); ctx.fill(); }
  for (const d of [-1, 1]) { line(ctx, X(d * 6.6), base + 34, X(d * 4), base + 9, SHADE, 4); }
  // the gates
  for (const d of [-1, 1]) {
    line(ctx, X(d * 9.6), base, X(d * 7.3), beam + 22, SHADE, 5);
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.moveTo(X(d * 7) - 11, base); ctx.lineTo(X(d * 7) - 7, beam + 8); ctx.lineTo(X(d * 7) + 7, beam + 8); ctx.lineTo(X(d * 7) + 11, base); ctx.fill();
    ctx.fillStyle = SHADE; ctx.beginPath(); ctx.moveTo(X(d * 7) + 3, base); ctx.lineTo(X(d * 7) + 2, beam + 8); ctx.lineTo(X(d * 7) + 7, beam + 8); ctx.lineTo(X(d * 7) + 11, base); ctx.fill();
    ctx.fillRect(X(d * 7) - 12, base - 26, 24, 4); ctx.fillRect(X(d * 7) - 11, beam + 17, 22, 5);
    for (const u of [1.35, 1.6]) line(ctx, X(d * u), beam + 8, X(d * u), base, "#8f979a", 1.6); // the chains
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.moveTo(X(d), beam); ctx.lineTo(X(d * 12), beam); ctx.lineTo(X(d * 12), beam + 15); ctx.lineTo(X(d * 7), beam + 15); ctx.lineTo(X(d), beam + 9); ctx.fill();
    ctx.fillStyle = SHADE; ctx.beginPath(); ctx.moveTo(X(d), beam + 6); ctx.lineTo(X(d * 7), beam + 11); ctx.lineTo(X(d * 12), beam + 11); ctx.lineTo(X(d * 12), beam + 15); ctx.lineTo(X(d * 7), beam + 15); ctx.lineTo(X(d), beam + 9); ctx.fill();
    ctx.fillStyle = WHITE; ctx.fillRect(Math.min(X(d * 9.8), X(d * 12)), beam, 2.2 * T, 23); ctx.fillStyle = SHADE; ctx.fillRect(Math.min(X(d * 9.8), X(d * 12)), beam + 19, 2.2 * T, 4); // the counterweight
    if (tw) { bunting(ctx, Math.min(X(d * 1.8), X(d * 6.6)), beam + 13, Math.max(X(d * 1.8), X(d * 6.6)), beam + 13, 8); }
  }
  // the deck
  ctx.fillStyle = WHITE; ctx.fillRect(X(-20), base, 40 * T, 9); ctx.fillStyle = DIM; ctx.fillRect(X(-20), base + 9, 40 * T, 2.5); ctx.fillRect(cx - 1, base, 2, 9);
  for (const [a, b] of [[-24, -20], [20, 24]]) quay(ctx, X(a), X(b), a > 0, b < 0);
  ripples(ctx, x0, 48, now);
  sloop(ctx, X(1.5) + Math.sin(now / 5000) * 40, WATER + 24 + Math.sin(now / 700), tw);
}

function mill(ctx, w, x0, now) { // De Gooyer, in metres: the stone foot, the gallery, the tall eight-sided timber body, the cap and four long sails
  const tw = w.twist, s = 8.4, cx = x0 + 22.5 * T, X = (m) => cx + m * s, Y = (m) => base - m * s;
  const body = tw ? "#a08d7c" : "#998b7f", light = tw ? "#b3a08d" : "#aa9d90", dark = "#7f7267";
  const quad = (a, b, c, d, y0, y1, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(X(a), Y(y0)); ctx.lineTo(X(b), Y(y0)); ctx.lineTo(X(d), Y(y1)); ctx.lineTo(X(c), Y(y1)); ctx.fill(); };
  // the brick bathhouse beside it, now a brewery, and elms
  ctx.fillStyle = "#b99686"; ctx.fillRect(X(-24), Y(6.4), 17 * s, 6.4 * s); ctx.fillStyle = "#96867f"; ctx.beginPath(); ctx.moveTo(X(-24.8), Y(6.3)); ctx.lineTo(X(-22.5), Y(9)); ctx.lineTo(X(-8.5), Y(9)); ctx.lineTo(X(-6.2), Y(6.3)); ctx.fill();
  for (let k = 0; k < 4; k++) { ctx.fillStyle = FRAME; ctx.fillRect(X(-22.4 + k * 4), Y(4.8), 17, 23); ctx.fillStyle = "#7f8488"; ctx.fillRect(X(-22.4 + k * 4) + 2, Y(4.8) + 2, 13, 19); }
  elm(ctx, x0 + 2.2 * T, base, 1.1, tw); elm(ctx, x0 + 32.5 * T, base, 1.15, tw); elm(ctx, x0 + 42.3 * T, base, 1, tw);
  quad(-5.6, 5.6, -5.2, 5.2, 0, 6, "#b98f7c"); quad(1.9, 5.6, 1.8, 5.2, 0, 6, "#a98272"); ctx.fillStyle = FRAME; ctx.fillRect(X(-1.4), Y(3.6), 2.8 * s, 3.6 * s); ctx.fillStyle = GREEN; ctx.fillRect(X(-1), Y(3.2), 2 * s, 3.2 * s);
  quad(-4.6, 4.6, -2.7, 2.7, 6, 18, body); quad(-4.6, -1.7, -2.7, -1, 6, 18, light); quad(1.7, 4.6, 1, 2.7, 6, 18, dark);
  for (const [m, h] of [[0, 8.6], [0, 13]]) { ctx.fillStyle = FRAME; ctx.fillRect(X(m) - 6, Y(h + 1.9), 12, 16); ctx.fillStyle = "#6f7579"; ctx.fillRect(X(m) - 4, Y(h + 1.9) + 2, 8, 12); }
  for (const d of [-1, 1]) line(ctx, X(d * 4.9), Y(4.2), X(d * 7.4), Y(6), dark, 2.4); // the gallery, its struts and rail
  ctx.fillStyle = "#efe6d6"; ctx.fillRect(X(-7.8), Y(6.4), 15.6 * s, 4); ctx.fillRect(X(-7.8), Y(7.7), 15.6 * s, 2); for (let k = 0; k <= 10; k++) ctx.fillRect(X(-7.8 + k * 1.54), Y(7.7), 1.6, 12);
  ctx.fillStyle = "#7d6a5e"; ctx.beginPath(); ctx.moveTo(X(-3.2), Y(17.9)); ctx.quadraticCurveTo(X(-3.1), Y(21.6), X(0), Y(22)); ctx.quadraticCurveTo(X(3.1), Y(21.6), X(3.2), Y(17.9)); ctx.fill();
  if (tw) bunting(ctx, X(-7.6), Y(6), X(7.6), Y(6), 5);
  ctx.save(); ctx.translate(X(0), Y(19.6)); ctx.rotate(now / 9000 + 0.42); // the sails, lattice on the trailing side of each stock
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2); ctx.fillStyle = "rgba(233,222,203,.8)"; ctx.fillRect(2, -12.4 * s, 13, 9.8 * s);
    ctx.fillStyle = "#8b6f5d"; ctx.fillRect(-1.8, -12.6 * s, 3.6, 12.6 * s); ctx.fillRect(14, -12.4 * s, 1.5, 9.8 * s); for (let r = 0; r <= 8; r++) ctx.fillRect(1, (-12.4 + r * 1.225) * s, 14, 1.2);
  }
  ell(ctx, 0, 0, 5, 5, "#6d5b50", false); ctx.restore();
  if (tw) flag(ctx, X(5.2), Y(3.4), 1, now);
}

function hump(ctx, w, d, x0, now) { // a brick bridge, its arch over the canal, an iron railing with bikes against it
  const X = (c) => x0 + c * T, top = 8 * T, cx = X(20), R = 8.52 * T, cy = 17.14 * T, a = Math.asin(5.4 / 8.52);
  houses(ctx, w, d, x0, now);
  elm(ctx, X(10.2), base, 1.05, w.twist); elm(ctx, X(30.2), base, 1.05, w.twist);
  street(ctx, w, d, x0, now);
  railing(ctx, X(12) + 3, X(28) - 3, top, IRON);
  for (const [c, color] of [[18.4, "#5f6a70"], [22, "#5f6a70"], [25.2, "#7c5f58"]]) bike(ctx, X(c), top, color);
  for (const c of [12.6, 27.4]) { line(ctx, X(c), top, X(c), top - 58, IRON, 3); ctx.fillStyle = "#f3e6bd"; ctx.beginPath(); ctx.moveTo(X(c) - 5, top - 58); ctx.lineTo(X(c) - 7, top - 72); ctx.lineTo(X(c) + 7, top - 72); ctx.lineTo(X(c) + 5, top - 58); ctx.fill(); ctx.fillStyle = IRON; ctx.beginPath(); ctx.moveTo(X(c) - 9, top - 72); ctx.lineTo(X(c), top - 80); ctx.lineTo(X(c) + 9, top - 72); ctx.fill(); }
  ctx.fillStyle = "#a87f6b"; ctx.fillRect(X(12), top, 16 * T, WATER - top);
  ctx.fillStyle = "rgba(60,35,30,.13)"; for (let r = 0; r < 7; r++) ctx.fillRect(X(12), top + 18 + r * 9, 16 * T, 1.3);
  ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2 - a, -Math.PI / 2 + a); ctx.closePath(); ctx.fillStyle = w.twist ? "#5f7f8c" : "#647d86"; ctx.fill(); // through the arch
  ctx.strokeStyle = "#e2d8ca"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, R + 4, -Math.PI / 2 - a, -Math.PI / 2 + a); ctx.stroke();
  ctx.strokeStyle = "rgba(90,70,60,.35)"; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = -9; k <= 9; k++) { const q = -Math.PI / 2 + (k / 9.5) * a; ctx.moveTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); ctx.lineTo(cx + Math.cos(q) * (R + 8.5), cy + Math.sin(q) * (R + 8.5)); } ctx.stroke();
  ctx.fillStyle = "#e2d8ca"; for (const x of [X(12), X(28) - 9]) ctx.fillRect(x, top + 8, 9, WATER - top - 8);
  ctx.fillStyle = "#f1ebe0"; ctx.fillRect(X(12) - 3, top, 16 * T + 6, 6); ctx.fillStyle = "#b5b0aa"; ctx.fillRect(X(12) - 3, top + 6, 16 * T + 6, 3);
  if (w.twist) bunting(ctx, X(12.4), top + 11, X(27.6), top + 11, 4);
  sloop(ctx, X(20) + Math.sin(now / 5000) * 50, WATER + 26 + Math.sin(now / 700), w.twist);
}

// ---- tiles
const TULIPS = ["#d9685f", "#e8b94f", "#f3ece2", "#a87aa8"];
function stall(ctx, w, c, r, x, y, lc) { // a flower stall: a canvas roof on poles, buckets of tulips below
  const [L, R] = [-1, 1].map((d) => tile(w, c + d, r) !== "=");
  if (L) line(ctx, x + 4, y + 4, x + 4, base, "#7d8a84", 2.5); if (R) line(ctx, x + T - 4, y + 4, x + T - 4, base, "#7d8a84", 2.5);
  if (!L && !R) { // the bucket, and a bunch in it
    const color = TULIPS[(lc * 3 + (lc >> 2)) % 4];
    for (const [dx, h] of [[8, 24], [16, 28], [24, 24]]) { line(ctx, x + 16 + (dx - 16) * 0.5, base - 10, x + dx, base - h, "#7f9a78", 1.6); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + dx - 4, base - h - 5); ctx.lineTo(x + dx - 1.8, base - h - 2.5); ctx.lineTo(x + dx, base - h - 6); ctx.lineTo(x + dx + 1.8, base - h - 2.5); ctx.lineTo(x + dx + 4, base - h - 5); ctx.quadraticCurveTo(x + dx + 4.5, base - h + 4, x + dx, base - h + 4); ctx.quadraticCurveTo(x + dx - 4.5, base - h + 4, x + dx - 4, base - h - 5); ctx.fill(); }
    ctx.fillStyle = "#8b979b"; ctx.beginPath(); ctx.moveTo(x + 7, base - 14); ctx.lineTo(x + 25, base - 14); ctx.lineTo(x + 22, base); ctx.lineTo(x + 10, base); ctx.fill();
  }
  ctx.fillStyle = "#faf5ea"; ctx.fillRect(x - (L ? 3 : 0), y, T + (L ? 3 : 0) + (R ? 3 : 0), 8);
  ctx.fillStyle = GREEN; ctx.fillRect(x - (L ? 3 : 0), y + 7, T + (L ? 3 : 0) + (R ? 3 : 0), 3); ctx.beginPath(); for (let k = 0; k < 2; k++) { ctx.moveTo(x + k * 16, y + 10); ctx.lineTo(x + k * 16 + 8, y + 16); ctx.lineTo(x + k * 16 + 16, y + 10); } ctx.fill();
}
function pallet(ctx, x, y) { // planks, hoisted up the front of a house
  ctx.fillStyle = "#7d6048"; ctx.fillRect(x + 3, y + 7, 7, 6); ctx.fillRect(x + 22, y + 7, 7, 6);
  ctx.fillStyle = WOOD; ctx.fillRect(x, y, T, 8); ctx.fillStyle = "#f0d9b5"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "#7d6048"; ctx.fillRect(x + 15.5, y + 3, 1.3, 5);
}
function posts(ctx, x, y) { // Amsterdammertjes: the city's cast-iron posts, three crosses on each
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const px of [x + 8, x + 24]) {
    poly(ctx, [[px - 6.5, y + T], [px - 5, y + 5], [px + 5, y + 5], [px + 6.5, y + T]], "#8f5148");
    ctx.beginPath(); ctx.roundRect(px - 5.5, y, 11, 6, [5, 5, 1.5, 1.5]); ctx.fillStyle = "#a8645a"; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#f6ead8"; ctx.beginPath(); for (const dy of [10, 14.5, 19]) { ctx.moveTo(px - 1.6, y + dy - 1.6); ctx.lineTo(px + 1.6, y + dy + 1.6); ctx.moveTo(px + 1.6, y + dy - 1.6); ctx.lineTo(px - 1.6, y + dy + 1.6); } ctx.stroke(); ctx.strokeStyle = OUT;
  }
}

function tulip(ctx, x, y, s, turn, color, light) { // a whole flower head: three pointed petals closed into a cup, a bit of stem and a leaf
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); ctx.lineJoin = "round";
  line(ctx, 0, 7, 0, 17, "#4f8a55", 2.4); ctx.fillStyle = "#5f9a62"; ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(9, 14, 9, 4); ctx.quadraticCurveTo(2, 8, 0, 17); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-7.5, -9); ctx.quadraticCurveTo(-3, -7, 0, -3); ctx.quadraticCurveTo(3, -7, 7.5, -9); ctx.bezierCurveTo(10, 2, 7, 8, 0, 8); ctx.bezierCurveTo(-7, 8, -10, 2, -7.5, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(0, -11); ctx.bezierCurveTo(6.5, -4, 5, 4, 0, 7.5); ctx.bezierCurveTo(-5, 4, -6.5, -4, 0, -11); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export const AMSTERDAM = {
  ...rows,
  id: "amsterdam",
  blurb: "canal houses, houseboats and the Magere Brug",
  cover: "brug", // the landmark the home screen shows
  twist: "👑 King's Day! The canals turn orange", // what the race says when lap 2 begins
  stars: 35,
  fish: 4200,
  powers: {
    sits: ["Cargo Bike", "🚲", "Hop in the box of a cargo bike: it rams the cat just ahead."],
    milk: ["Chocolate Milk", "🍫", "A 1.5 s trail of chocolate milk and whipped cream that slows the cats behind."],
    pigeon: ["Stork", "🪶", "A stork flies you over everything for 2 s."],
    catnip: ["Tulip Swirl", "🌷", "A swirl of tulips that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, FAR), tw = w.twist;
      if (tw) { g.addColorStop(0, "#8fbad6"); g.addColorStop(0.6, "#c5dce6"); g.addColorStop(1, "#f3eddd"); }
      else { g.addColorStop(0, "#a9b8c8"); g.addColorStop(0.6, "#ced5da"); g.addColorStop(1, "#ece6dc"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      for (let k = 0; k < 4; k++) {
        const span = viewW + 500, x = (((k * 0.27 + 0.12) * span + now * 0.004 - camX * 0.05) % span + span) % span - 250;
        cloud(ctx, x, (1.5 + ((k * 1.7) % 3)) * T, 1.15 - (k % 3) * 0.25, tw ? "rgba(255,255,255,.62)" : "rgba(244,244,242,.5)");
      }
      skyline(ctx, camX, viewW, 0.08, 38, 58, tw ? "#c6ccd0" : "#bfc5ca");
      wester(ctx, camX, viewW, tw);
      skyline(ctx, camX, viewW, 0.2, 46, 46, tw ? "#c0b5ae" : "#b9b1ae");
      ctx.fillStyle = water(tw); ctx.fillRect(0, FAR, viewW, 12 * T - FAR); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(0, FAR, viewW, 1.6);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "brug") return brug(ctx, w, x0, now);
      if (d.kind === "hump") return hump(ctx, w, d, x0, now);
      if (d.kind === "houses") houses(ctx, w, d, x0, now);
      if (d.kind === "mill") mill(ctx, w, x0, now);
      if (d.kind === "houseboats") {
        for (const [a, b] of [[0, 2], [46, 50]]) quay(ctx, x0 + a * T, x0 + b * T, a > 0, a === 0);
        ripples(ctx, x0, d.cols, now); houseboats(ctx, w, x0, now);
        for (const [a, b] of d.canals) bouncer(ctx, x0 + a * T, (b - a) * T, w.twist);
        return;
      }
      street(ctx, w, d, x0, now);
      if (d.kind === "houses") {
        const [a, b] = d.quay.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p)); // moored along the longest stretch
        sloop(ctx, x0 + ((a + b) / 2) * T + Math.sin(now / 6000) * 24, WATER + 25 + Math.sin(now / 700 + d.c), w.twist, d.c % 4 ? 1 : -1);
      }
    },
    tile(ctx, w, ch, c, r, x, y, lc) { // the ground is drawn whole, with its landmark
      if (ch === "=") stall(ctx, w, c, r, x, y, lc);
      if (ch === "E" && !on(BRUG, lc)) pallet(ctx, x, y);
      if (ch === "B") posts(ctx, x, y);
    },
    column() {},
    // Power-up reskins: the same rules, Amsterdam's look and sound.
    ents: {
      milk(ctx, e) { // chocolate milk, pale and creamy, a dollop of whipped cream afloat in it
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 19, 4.8, "#a9744f", false); ell(ctx, e.x + 14, e.y + 3, 16, 3.2, "#c99a72", false);
        ctx.strokeStyle = "#b9a48f"; ctx.lineWidth = 1; ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.moveTo(e.x + 5, e.y + 3); ctx.bezierCurveTo(e.x + 2, e.y - 2, e.x + 7, e.y - 4, e.x + 9, e.y - 4); ctx.bezierCurveTo(e.x + 9, e.y - 8, e.x + 14, e.y - 9, e.x + 16, e.y - 12); ctx.bezierCurveTo(e.x + 19, e.y - 8, e.x + 20, e.y - 6, e.x + 19, e.y - 4); ctx.bezierCurveTo(e.x + 24, e.y - 3, e.x + 25, e.y + 1, e.x + 23, e.y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
        line(ctx, e.x + 9, e.y - 3.5, e.x + 19, e.y - 1.5, "#dccdb9", 1.2); ctx.fillStyle = "#7a4a30"; for (const [dx, dy] of [[12, -5], [16, -7], [18, -3]]) ctx.fillRect(e.x + dx, e.y + dy, 1.8, 1.4);
        ctx.restore();
      },
      catnip(ctx, e, now) { // tulips, whole heads turning in a slow swirl with loose petals between
        ctx.save(); ctx.globalAlpha = Math.min(0.35, e.ttl * 0.3);
        ell(ctx, e.x, e.y, e.rad * 0.82, e.rad * 0.54, "#e6e2b8", false);
        ctx.globalAlpha = Math.min(1, e.ttl * 0.6);
        for (let k = 0; k < 10; k++) { const a = now / 800 + k * 0.63, rr = e.rad * (0.5 + (k % 3) * 0.15); ctx.save(); ctx.translate(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.62); ctx.rotate(a * 2); ell(ctx, 0, 0, 2.6, 5.5, ["#e8574c", "#f5b82e", "#8d5bb0"][k % 3], false); ctx.restore(); }
        for (let k = 0; k < 7; k++) {
          const a = now / 1000 + (k * Math.PI * 2) / 7, rr = e.rad * (k % 2 ? 0.42 : 0.72);
          tulip(ctx, e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.6, 1.05, Math.sin(now / 600 + k) * 0.4, ...[["#d8483f", "#ef6a5c"], ["#e6a41f", "#ffd04f"], ["#7f4fa3", "#a678c6"]][k % 3]);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a bakfiets: the wooden box low between the wheels, the saddle and handlebars behind it, no one pedalling
      const wheel = (x, r) => { ctx.strokeStyle = OUT; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(x, -r, r - 1, 0, 7); ctx.stroke(); ctx.strokeStyle = "#cfd6da"; ctx.lineWidth = 0.9; for (let k = 0; k < 3; k++) { const a = run + (k * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * (r - 2.5), -r - Math.sin(a) * (r - 2.5)); ctx.lineTo(x + Math.cos(a) * (r - 2.5), -r + Math.sin(a) * (r - 2.5)); ctx.stroke(); } };
      const pipe = (pts) => { for (const [c, wd] of [[OUT, 4.6], ["#4f8a72", 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); } };
      wheel(-37, 9); wheel(29, 7);
      pipe([[-37, -9], [-25, -7], [-32, -23]]); pipe([[-25, -7], [-18, -20]]); pipe([[-25, -7], [-16, -5], [20, -5]]); pipe([[18, -14], [25, -15], [29, -7]]); pipe([[-18, -10], [-20, -31], [-27, -32]]);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-39, -27, 13, 4.5, 2.2); ctx.fillStyle = "#6b4a36"; ctx.fill(); ctx.stroke(); ell(ctx, -25, -7, 2.8, 2.8, "#cfd6da");
      ctx.lineWidth = 1.4; poly(ctx, [[-18, -13], [21, -13], [17, -3], [-15, -3]], "#c99258"); line(ctx, -16, -8, 18.5, -8, "#8f6238", 1.2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; poly(ctx, [[-20, -15.5], [23, -15.5], [23, -12.5], [-20, -12.5]], "#e6bb84");
    },
    fly(ctx, x, y, t) { // a white stork: black flight feathers, a long red bill, long red legs holding on to the cat
      const f = Math.sin(t * 9) * 9, RED = "#e2553f";
      ctx.save(); ctx.translate(x, y - 3); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round"; ctx.lineCap = "round";
      const wing = (dx, white) => {
        ctx.beginPath(); ctx.moveTo(-8 + dx, 0); ctx.lineTo(-27 + dx, -17 - f); ctx.lineTo(-21 + dx, -19 - f); ctx.lineTo(-23 + dx, -25 - f); ctx.lineTo(-16 + dx, -24 - f); ctx.lineTo(-15 + dx, -30 - f); ctx.lineTo(-7 + dx, -26 - f); ctx.lineTo(8 + dx, -2); ctx.closePath(); ctx.fillStyle = "#2f2f3a"; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-5 + dx, 0); ctx.lineTo(-13 + dx, -13 - f * 0.6); ctx.quadraticCurveTo(-7 + dx, -20 - f * 0.8, -4 + dx, -20 - f * 0.8); ctx.quadraticCurveTo(7 + dx, -12 - f * 0.4, 9 + dx, -1); ctx.closePath(); ctx.fillStyle = white; ctx.fill(); ctx.stroke();
      };
      wing(7, "#d5d9de");
      for (const lx of [-6, -1]) for (const [c, wd] of [[OUT, 3.4], [RED, 1.7]]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(lx, 4); ctx.lineTo(lx - 2, 10); ctx.lineTo(lx + 2, 16); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      poly(ctx, [[-11, -2], [-23, -1], [-21, 3], [-10, 5]], "#2f2f3a"); // its tail end
      ctx.beginPath(); ctx.moveTo(-14, 1); ctx.quadraticCurveTo(-6, -8, 7, -5); ctx.quadraticCurveTo(14, -6, 17, -13); ctx.quadraticCurveTo(20, -19, 26, -16); ctx.quadraticCurveTo(29, -12, 24, -9.5); ctx.quadraticCurveTo(18, 4, 6, 6); ctx.quadraticCurveTo(-6, 8, -14, 1); ctx.closePath(); ctx.fillStyle = "#fffdf6"; ctx.fill(); ctx.stroke();
      poly(ctx, [[26.5, -15], [46, -8.5], [25.5, -10.5]], RED); ell(ctx, 23.5, -13.8, 1.3, 1.5, OUT, false);
      wing(0, "#fffdf6");
      ctx.restore();
    },
    fx: {
      milk: ["#c99a72", "#fffaf0", "#a9744f"],
      catnip: ["#e8574c", "#f5b82e", "#8d5bb0"],
      catnipShape: "leaf",
      pigeon: ["#fffdf6", "#2f2f3a", "#ffffff"],
      sits: "TRING TRING!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
