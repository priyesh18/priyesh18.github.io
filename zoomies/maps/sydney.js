// Sydney: terrace-house rooftops with iron-lace verandas, the Opera House seen from the quay, a green-and-cream harbour
// ferry and the Harbour Bridge to run across, and the promenade at Bondi. Lap 1 is a bright summer day; from lap 2 a lilac
// evening with a few far-off fireworks. A map is its track plus its look (theme) and its power-up reskins (powers): see
// AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Sydney",
  seg(sky(5) + `
..........???.................
.........=======..............
..............................
.......................B......
##############################
##############################
##############################`, "start"),

  // up over a taller terrace
  seg(sky(5) + `
.....................??.......
...................=====......
....#######...................
....#######..........B........
##############...#############
##############...#############
##############...#############`),

  // The quay at street level, the Opera House across the water
  seg(sky(5, 40) + `
....??..........................fff.....
..======.......................=======..
........................................
...........B..............B.............
########################################
########################################
########################################`, "opera"),

  // A ferry between two wharves: run its upper deck, over the wheelhouses, on or under the canopy
  seg(sky(5, 40) + `
..............??........??..............
..............============..............
.........###................###.........
.........###.......B........###.........
####..############################..####
####..############################..####
####..############################..####`, "ferry"),

  seg(sky(5) + `
........??........??..........
.......=====....======........
..............................
.....B.............B..........
############...########...####
############...########...####
############...########...####`),

  // The Harbour Bridge: the road deck, round the cars, or up on the painters' cradle hung from the arch
  seg(sky(5, 45) + `
.....................fff.....................
..........???......=======.......??..........
.............................................
...............B..............B..............
#############################################
.............................................
.............................................`, "bridge"),

  seg(sky(4) + `
................??............
..............======..........
..............................
.......======.................
...B.............B............
######################...#####
######################...#####
######################...#####`),

  // Bondi: the promenade at street level, the sand and the sea behind it
  seg(sky(5, 40) + `
......??.......................??.......
....=======..................=======....
........................................
..............fff......B..........B.....
########################################
########################################
########################################`, "bondi"),

  seg(sky(5) + `
....??........................
..=======.....................
..................######......
..................######......
###########...################
###########...################
###########...################`),

  seg(sky(5) + `
...........???................
..........======..............
..............................
....B.................B.......
################...###########
################...###########
################...###########`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const OPERA = at("opera"), FERRY = at("ferry"), BRIDGE = at("bridge"), BONDI = at("bondi");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const WATER = 8.1 * T; // the harbour's far shore, all round the city

// Each run of rooftops is split into whole terrace houses, so a gap never cuts one in half: column -> { k, n, id }.
const HOUSES = [];
for (let c = 0, id = 0; c < rows.cols; c++) {
  if (HOUSES[c] || rows.rows[9][c] !== "#" || [OPERA, FERRY, BRIDGE, BONDI].some((d) => on(d, c))) continue;
  let n = 1; while (c + n < rows.cols && rows.rows[9][c + n] === "#" && rows.rows[8][c + n] === "#" === (rows.rows[8][c] === "#") && ![OPERA, FERRY, BRIDGE, BONDI].some((d) => on(d, c + n))) n++;
  const count = Math.max(1, Math.round(n / 4));
  for (let h = 0; h < count; h++, id++) {
    const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count);
    for (let k = from; k < to; k++) HOUSES[c + k] = { k: k - from, n: to - from, id };
  }
}

// ---- sky: a summer day; from lap 2 a lilac and gold evening with slow, far-off fireworks
function cloud(ctx, x, y, s, color) { for (const [dx, dy, rx, ry] of [[0, 0, 34, 9], [-14, -7, 15, 9], [8, -10, 19, 12]]) ell(ctx, x + dx * s, y + dy * s, rx * s, ry * s, color, false); }
function skyline(ctx, camX, viewW, para, step, tallest, color) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 26 + hash(k * 7 + step) ** 1.6 * tallest, x = k * step - off, wd = step * (0.62 + hash(k * 3) * 0.34);
    ctx.fillRect(x, WATER - h, wd, h);
    if (hash(k * 11 + step) > 0.55) ctx.fillRect(x + wd * 0.2, WATER - h - 7, wd * 0.5, 7); // a plant room on the roof
  }
}
function sydneyTower(ctx, camX, viewW, twist) { // the thin shaft, its cables, the gold turret widening upwards, the spire
  const step = 1300, off = camX * 0.12, body = twist ? "#9684b4" : "#8ba8be", gold = twist ? "#d3b184" : "#cdb67e";
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const cx = k * step - off + 620, y = (h) => WATER - h;
    ctx.fillStyle = body; ctx.fillRect(cx - 22, y(62), 44, 62);
    ctx.fillRect(cx - 2.5, y(150), 5, 90);
    ctx.strokeStyle = body; ctx.lineWidth = 0.8; ctx.beginPath(); // the cables, pinched in at the waist
    for (const d of [-13, -7, 7, 13]) { ctx.moveTo(cx + d, y(62)); ctx.lineTo(cx + d * 0.3, y(105)); ctx.lineTo(cx + d * 0.7, y(147)); }
    ctx.stroke();
    ctx.fillStyle = gold;
    for (const [h, a, b, hh] of [[147, 8, 13, 7], [155, 13, 16, 8], [164, 15, 15, 6]]) { ctx.beginPath(); ctx.moveTo(cx - a, y(h)); ctx.lineTo(cx + a, y(h)); ctx.lineTo(cx + b, y(h + hh)); ctx.lineTo(cx - b, y(h + hh)); ctx.fill(); }
    ctx.fillStyle = body; ctx.fillRect(cx - 9, y(175), 18, 5); ctx.fillRect(cx - 4, y(184), 8, 9); ctx.fillRect(cx - 1, y(214), 2, 30);
  }
}
function fireworks(ctx, viewW, now) { // three at a time at most: a slow ring of dots that opens, sinks and fades
  for (let k = 0; k < 3; k++) {
    const life = 6200, n = now + k * 2300, shot = Math.floor(n / life), f = (n % life) / life;
    if (f > 0.75) continue;
    const g = f / 0.75, x = viewW * (0.14 + 0.3 * k + 0.12 * hash(shot * 9 + k)), y = (0.9 + 1.7 * hash(shot * 5 + k)) * T, rad = 12 + 34 * (1 - (1 - g) ** 3);
    ctx.fillStyle = ["#fff2cc", "#f7d2e2", "#fff2cc"][k];
    ctx.globalAlpha = 0.6 * Math.min(1, g * 6) * (1 - g);
    ctx.beginPath();
    for (let s = 0; s < 14; s++) { const a = (s / 14) * Math.PI * 2, r = s % 2 ? rad : rad * 0.6, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r + g * g * 12; ctx.moveTo(px + 1.7, py); ctx.arc(px, py, 1.7, 0, 7); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- landmarks, drawn behind the tiles
// One Opera House shell from the side: a fin whose point hangs out over its open, glazed mouth. dir -1 faces left, 1 right.
function shell(ctx, fx, base, h, len, dir, white, glass) {
  const X = (d) => fx + dir * d, px = h * 0.3; // the point's overhang past the foot
  ctx.fillStyle = glass; ctx.beginPath(); ctx.moveTo(X(px * 0.72), base - h * 0.8); ctx.lineTo(X(px * 0.8), base); ctx.lineTo(X(-len * 0.3), base); ctx.fill();
  ctx.beginPath(); ctx.moveTo(X(0), base); ctx.quadraticCurveTo(X(-h * 0.02), base - h * 0.55, X(px), base - h);
  ctx.bezierCurveTo(X(-len * 0.28), base - h * 0.88, X(-len * 0.8), base - h * 0.5, X(-len), base); ctx.closePath();
  ctx.fillStyle = white; ctx.fill(); ctx.strokeStyle = "rgba(96,104,128,.55)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = "rgba(120,126,146,.25)"; ctx.lineWidth = 0.9; ctx.beginPath(); // the tiles' ribs, fanning up from the foot
  for (const q of [0.25, 0.5, 0.75]) { ctx.moveTo(X(-len * q * 0.35), base); ctx.quadraticCurveTo(X(-len * q * 0.55), base - h * 0.5 * (1 - q * 0.3), X(px - (len + px) * q * 0.72), base - h * (1 - q * q * 0.62)); }
  ctx.stroke();
}
function hall(ctx, x, base, s, white, glass) { // a hall: three shells to the harbour, the second the tallest, and one the other way
  shell(ctx, x + 14.6 * s, base, 3 * s, 3.4 * s, 1, white, glass);
  shell(ctx, x + 2.4 * s, base, 3.9 * s, 4.2 * s, -1, white, glass);
  shell(ctx, x + 5.2 * s, base, 6 * s, 5.8 * s, -1, white, glass);
  shell(ctx, x + 9.4 * s, base, 4.3 * s, 4.6 * s, -1, white, glass);
}
function operaBack(ctx, x0, twist) {
  const water = 8.55 * T, top = 7.35 * T, stone = twist ? "#b99a9c" : "#cbb0a0", dark = twist ? "#a08690" : "#b0968a";
  const white = twist ? "#f3e6e6" : "#f7f5ee", far = twist ? "#ddcbd8" : "#dfe3e4", glass = twist ? "#8b7488" : "#74838f";
  ctx.save();
  hall(ctx, x0 + 13.6 * T, top, 0.84 * T, far, glass); // the smaller hall, on the far side
  hall(ctx, x0 + 9.4 * T, top, T, white, glass);
  // the podium: broad pink granite, its low windows, the great steps at the city end
  ctx.fillStyle = stone; ctx.beginPath(); ctx.moveTo(x0 + 7.6 * T, water); ctx.lineTo(x0 + 8.2 * T, top); ctx.lineTo(x0 + 29.2 * T, top); ctx.lineTo(x0 + 32.6 * T, water); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(x0 + 8 * T, top + 10, 18.6 * T, 3); ctx.fillRect(x0 + 8.6 * T, top + 19, 16 * T, 6); ctx.fillRect(x0 + 7.6 * T, water - 5, 25 * T, 5);
  ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 7; k++) { ctx.moveTo(x0 + 27.4 * T, top + k * 5); ctx.lineTo(x0 + (29.2 + k * 0.44) * T, top + k * 5); } ctx.stroke();
  // the restaurant: its own little group of shells by the steps
  shell(ctx, x0 + 28.3 * T, top, 1.5 * T, 1.7 * T, 1, white, glass); shell(ctx, x0 + 26.1 * T, top, 2 * T, 2.1 * T, -1, white, glass);
  // the quay's railing
  for (let c = 0; c < 40; c += 2) line(ctx, x0 + c * T + 16, 9 * T - 15, x0 + c * T + 16, 9 * T, "#75808c", 1.6);
  line(ctx, x0, 9 * T - 15, x0 + 40 * T, 9 * T - 15, "#75808c", 2); line(ctx, x0, 9 * T - 8, x0 + 40 * T, 9 * T - 8, "rgba(117,128,140,.6)", 1);
  ctx.restore();
}
function ferryBack(ctx, x0) { // the ferry's funnel and masts, standing on the upper deck behind the canopy
  const cx = x0 + 20 * T;
  ctx.save(); ctx.strokeStyle = "rgba(40,50,50,.5)"; ctx.lineWidth = 1.2;
  poly(ctx, [[cx - 24, 9 * T], [cx - 20, 4.1 * T], [cx + 20, 4.1 * T], [cx + 24, 9 * T]], "#ece2c4");
  poly(ctx, [[cx - 20.6, 4.9 * T], [cx - 20, 4.1 * T], [cx + 20, 4.1 * T], [cx + 20.6, 4.9 * T]], "#4f7d66");
  ctx.fillStyle = "#3d4a48"; ctx.fillRect(cx - 21, 4 * T, 42, 5);
  for (const c of [10.5, 29.5]) { line(ctx, x0 + c * T, 7 * T, x0 + c * T, 5 * T, "#8c948f", 2); line(ctx, x0 + c * T - 7, 5.6 * T, x0 + c * T + 7, 5.6 * T, "#8c948f", 1.5); }
  ctx.restore();
}
const SPAN = 15 * T, archLow = (u) => (3.2 + 8 * u * u) * T, archTop = (u) => (2.2 + 6 * (1.5 * u * u - 0.5 * u ** 4)) * T; // u: -1..1 across the arch
function bridgePylon(ctx, x, top, face, edge) { // a granite tower from the water to above the deck: tapering, a cornice, a stepped cap
  ctx.strokeStyle = edge; ctx.lineWidth = 1.2;
  poly(ctx, [[x - 40, 12 * T], [x - 37, 9 * T], [x + 37, 9 * T], [x + 40, 12 * T]], face); // the abutment under the deck
  poly(ctx, [[x - 31, 9 * T], [x - 26, top + 20], [x + 26, top + 20], [x + 31, 9 * T]], face);
  poly(ctx, [[x - 29, top + 20], [x - 29, top + 13], [x + 29, top + 13], [x + 29, top + 20]], face);
  poly(ctx, [[x - 22, top + 13], [x - 20, top], [x + 20, top], [x + 22, top + 13]], face);
  ctx.fillStyle = edge; for (const dx of [-11, 5]) ctx.fillRect(x + dx, top + 32, 6, 34); // tall slits
  ctx.beginPath(); ctx.moveTo(x - 9, 9 * T); ctx.lineTo(x - 9, 7.9 * T); ctx.arc(x, 7.9 * T, 9, Math.PI, 0); ctx.lineTo(x + 9, 9 * T); ctx.fill(); // the walkway's arch
}
function bridgeBack(ctx, x0, twist) { // the arch springs from the pylons' feet, crosses the deck and rises above it; the deck hangs from it
  const cx = x0 + 22.5 * T, steel = twist ? "#7b7195" : "#75848f", face = twist ? "#cdb7b4" : "#d6cab6", farFace = twist ? "#bda9b2" : "#c4bfb3", edge = twist ? "#9d8590" : "#a3977f";
  const X = (u) => cx + u * SPAN, N = 28;
  ctx.save();
  for (const s of [-1, 1]) bridgePylon(ctx, X(s * 0.94), 5.1 * T, farFace, edge); // the far one of each pair
  ctx.strokeStyle = twist ? "rgba(123,113,149,.75)" : "rgba(117,132,143,.75)"; ctx.lineWidth = 1.3; ctx.beginPath(); // hangers down to the deck, posts up to it near the ends
  for (let k = 1; k < N; k++) { const u = (k / N) * 2 - 1; ctx.moveTo(X(u), archLow(u)); ctx.lineTo(X(u), 9 * T + 8); }
  ctx.stroke();
  ctx.strokeStyle = steel; ctx.lineWidth = 1.8; ctx.beginPath(); // the web between the two chords: a post at each panel, diagonals leaning to the crown
  for (let k = 0; k <= N; k++) {
    const u = (k / N) * 2 - 1, v = ((k + 1) / N) * 2 - 1;
    ctx.moveTo(X(u), archTop(u)); ctx.lineTo(X(u), archLow(u));
    if (k < N) { if (k < N / 2) { ctx.moveTo(X(u), archTop(u)); ctx.lineTo(X(v), archLow(v)); } else { ctx.moveTo(X(v), archTop(v)); ctx.lineTo(X(u), archLow(u)); } }
  }
  ctx.stroke();
  for (const [f, wd] of [[archLow, 6], [archTop, 5]]) { ctx.lineWidth = wd; ctx.beginPath(); for (let k = 0; k <= N; k++) { const u = (k / N) * 2 - 1; k ? ctx.lineTo(X(u), f(u)) : ctx.moveTo(X(u), f(u)); } ctx.stroke(); }
  for (const s of [-1, 1]) {
    bridgePylon(ctx, X(s * 1.05), 4.5 * T, face, edge);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.2; poly(ctx, [[X(s * 1.42) - 11, 12 * T], [X(s * 1.42) - 8, 9 * T + 20], [X(s * 1.42) + 8, 9 * T + 20], [X(s * 1.42) + 11, 12 * T]], face); // the approach's pier
  }
  ctx.restore();
}
function bondiBack(ctx, x0, now, twist) { // the bay between its two headlands, the crescent of sand, the lifeguards' tower
  const wide = 40 * T, sea = twist ? "#9a90c0" : "#4fa3bf", sand = twist ? "#e8cfb8" : "#efdfb8", green = twist ? "#8f8a9c" : "#8fae88", rock = twist ? "#b89ca0" : "#cdb591";
  ctx.save();
  ctx.fillStyle = sea; ctx.fillRect(x0, 6.9 * T, wide, 2.1 * T);
  ctx.fillStyle = "rgba(255,255,255,.55)"; // three lines of surf, rolling in slowly
  for (let k = 0; k < 3; k++) { const f = (now / 9000 + k / 3) % 1, y = (7.15 + f * 0.75) * T, half = (6 + 8 * f) * T; ctx.beginPath(); ctx.ellipse(x0 + 20 * T, y, half, 1.2 + 2 * f, 0, 0, 7); ctx.fill(); }
  for (const s of [-1, 1]) { // the headlands: grass over sandstone, a few flats
    const X = (c) => (s < 0 ? x0 + c * T : x0 + wide - c * T);
    ctx.fillStyle = twist ? "#cdbcc6" : "#dcd8cc"; for (const [c, h, wd] of [[-2.6, 0.9, 1.3], [-0.9, 0.7, 1], [0.6, 1, 1.2]]) ctx.fillRect(X(c) - (wd * T) / 2, (6.5 - h) * T, wd * T, 1.3 * T);
    const hill = (top) => { ctx.beginPath(); ctx.moveTo(X(-7.5), 9 * T); ctx.quadraticCurveTo(X(-5), (6.5 + top) * T, X(-1), (6.3 + top) * T); ctx.quadraticCurveTo(X(4), (6.35 + top) * T, X(9), 8.4 * T); ctx.lineTo(X(9), 9 * T); ctx.fill(); };
    ctx.fillStyle = green; hill(0); ctx.fillStyle = rock; hill(0.75);
  }
  ctx.fillStyle = sand; ctx.beginPath(); ctx.moveTo(x0 - T, 9 * T); ctx.quadraticCurveTo(x0 + 8 * T, 8 * T, x0 + 20 * T, 7.95 * T); ctx.quadraticCurveTo(x0 + 32 * T, 8 * T, x0 + wide + T, 9 * T); ctx.fill();
  // the flags to swim between, and two umbrellas
  for (const c of [15.2, 25.6]) { line(ctx, x0 + c * T, 8.5 * T, x0 + c * T, 7.1 * T, "#8a7f74", 1.5); ctx.fillStyle = "#d9705c"; ctx.fillRect(x0 + c * T, 7.1 * T, 16, 6); ctx.fillStyle = "#ecc75f"; ctx.fillRect(x0 + c * T, 7.1 * T + 6, 16, 6); }
  for (const c of [11.6, 28]) { line(ctx, x0 + c * T, 8.6 * T, x0 + c * T, 7.75 * T, "#8a7f74", 1.5); ctx.fillStyle = "#f3efe4"; ctx.beginPath(); ctx.arc(x0 + c * T, 7.95 * T, 17, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#6fa3b8"; ctx.beginPath(); ctx.ellipse(x0 + c * T, 7.95 * T, 6, 17, 0, Math.PI, 0); ctx.fill(); }
  // the tower: a narrow stem, the glazed lookout flaring wider above it, a flat overhanging roof
  const tx = x0 + 20 * T, foot = 8.7 * T, edge = twist ? "#8d7f98" : "#8595a0", wall = twist ? "#eadde0" : "#f2efe6";
  ctx.strokeStyle = edge; ctx.lineWidth = 1.3;
  poly(ctx, [[tx - 25, foot], [tx - 21, 6.7 * T], [tx + 21, 6.7 * T], [tx + 25, foot]], wall);
  ctx.fillStyle = edge; ctx.fillRect(tx - 7, foot - 34, 14, 34);
  poly(ctx, [[tx - 26, 6.75 * T], [tx - 46, 6.1 * T], [tx + 46, 6.1 * T], [tx + 26, 6.75 * T]], "#6fa3b8");
  poly(ctx, [[tx - 46, 6.1 * T], [tx - 52, 4.95 * T], [tx + 52, 4.95 * T], [tx + 46, 6.1 * T]], twist ? "#8a86a8" : "#7fa0ae");
  for (const f of [-1, -0.6, -0.2, 0.2, 0.6, 1]) line(ctx, tx + f * 46, 6.1 * T, tx + f * 52, 4.95 * T, wall, 2.5);
  poly(ctx, [[tx - 60, 4.95 * T], [tx - 56, 4.65 * T], [tx + 56, 4.65 * T], [tx + 60, 4.95 * T]], wall);
  line(ctx, tx + 24, 4.65 * T, tx + 24, 3.5 * T, edge, 1.6); line(ctx, tx + 18, 3.8 * T, tx + 30, 3.8 * T, edge, 1.2);
  ctx.restore();
}

// ---- tiles
const WALLS = ["#eee4d2", "#e2d5c2", "#e8d3c4", "#dcdcd0"]; // a few related tones, like Paris
const LACE = "#fbf8ef", IRON = "#7f9a90";
function lace(ctx, x, y) { // a fringe of cast-iron lace: scallops with a hole in each
  ctx.fillStyle = LACE; ctx.fillRect(x, y, T, 3);
  ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo(x + k * 8, y + 3); ctx.arc(x + k * 8 + 4, y + 3, 4, Math.PI, 0, true); } ctx.fill();
  ctx.fillStyle = "rgba(70,84,92,.55)"; for (let k = 0; k < 4; k++) ctx.fillRect(x + k * 8 + 3, y + 2.5, 2, 2);
}
function terrace(ctx, w, x, y, c, r, lc) { // a terrace house: parapet, then a veranda under its iron roof, then its doors and railing
  const { k, n, id } = HOUSES[lc] ?? { k: 0, n: 1, id: 0 }, wall = WALLS[Math.floor(hash(id * 7 + 3) * WALLS.length)];
  let d = 0; while (tile(w, c, r - d - 1) === "#") d++; // floors down from the roof
  ctx.fillStyle = wall; ctx.fillRect(x, y, T, T);
  if (d === 0) {
    ctx.fillStyle = "#85796b"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x, y, T, 1.5);
    ctx.fillStyle = "rgba(90,74,60,.2)"; ctx.fillRect(x, y + 22, T, 2.5); // the cornice
    if (k > 0 && k < n - 1) ctx.fillRect(x + 9, y + 10, 14, 7); // panels in the parapet
  } else if (d % 2) {
    ctx.fillStyle = IRON; ctx.fillRect(x, y, T, 11); // the veranda's corrugated iron roof
    ctx.fillStyle = "rgba(255,255,255,.18)"; for (let s = 3; s < T; s += 8) ctx.fillRect(x + s, y, 3, 11);
    ctx.fillStyle = "rgba(70,76,92,.28)"; ctx.fillRect(x, y + 11, T, T - 11); // the shade under it
    lace(ctx, x, y + 11);
  } else {
    ctx.fillStyle = "rgba(70,76,92,.28)"; ctx.fillRect(x, y, T, T);
    if (k % 2 === (n > 3 ? 1 : 0)) { ctx.fillStyle = w.twist && hash(id * 5 + r + k) > 0.5 ? "#f6d79a" : "#5d6b7c"; ctx.fillRect(x + 8, y - 8, 16, T); ctx.fillStyle = LACE; ctx.fillRect(x + 15, y - 8, 2, T); }
    ctx.fillStyle = LACE; ctx.fillRect(x, y + 12, T, 2.5); ctx.fillRect(x, y + T - 4, T, 4); // the railing
    for (let s = 3; s < T; s += 8) ctx.fillRect(x + s, y + 12, 2, T - 14);
  }
  if (k === 0) { ctx.fillStyle = "rgba(90,74,60,.35)"; ctx.fillRect(x, y + (d ? 0 : 5), 3, T); } // the party wall
}
function chimney(ctx, x, y) { // a rendered chimney with two terracotta pots
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const px of [8, 18]) poly(ctx, [[x + px, y + 6], [x + px + 1, y - 4], [x + px + 6, y - 4], [x + px + 7, y + 6]], "#c4775a");
  poly(ctx, [[x + 5, y + T], [x + 5, y + 6], [x + 27, y + 6], [x + 27, y + T]], "#cfbfa8");
  poly(ctx, [[x + 2, y + 9], [x + 2, y + 4], [x + 30, y + 4], [x + 30, y + 9]], "#e4d8c4");
}
function verandaRoof(ctx, x, y) {
  ctx.fillStyle = IRON; ctx.fillRect(x, y, T, 9);
  ctx.fillStyle = "rgba(255,255,255,.2)"; for (let s = 3; s < T; s += 8) ctx.fillRect(x + s, y + 2, 3, 7);
  ctx.fillStyle = "#4c625b"; ctx.fillRect(x, y, T, 2);
  lace(ctx, x, y + 9);
}
function shade(ctx, x, y, stripe) { // a canvas shade on poles, on the quay and at the beach
  ctx.fillStyle = "#f6f2e6"; ctx.fillRect(x, y, T, 11);
  ctx.fillStyle = stripe; ctx.fillRect(x + 8, y, 16, 11); ctx.fillStyle = "#4b5f70"; ctx.fillRect(x, y, T, 2);
}
function paving(ctx, x, y, r, lc, top, low) {
  ctx.fillStyle = r === 9 ? top : low; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(60,40,40,.1)"; ctx.fillRect(x + (r % 2 ? 0 : 16), y, 1.5, T); ctx.fillRect(x, y + T - 1.5, T, 1.5);
  if (r === 9) { ctx.fillStyle = "rgba(60,40,40,.3)"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(x, y, T, 1.5); }
}
function planter(ctx, x, y) { // a sandstone planter
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [dx, h] of [[8, 8], [16, 12], [24, 8]]) ell(ctx, x + dx, y + 12 - h / 2, 7, h / 1.5, "#7fa06c");
  poly(ctx, [[x + 3, y + 12], [x + 29, y + 12], [x + 27, y + T], [x + 5, y + T]], "#d9bf94");
}
function cooler(ctx, x, y) { // a cooler box on the promenade
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x, y + 11], [x + T, y + 11], [x + T, y + T], [x, y + T]], "#6fa3b8");
  poly(ctx, [[x - 2, y + 11], [x - 2, y + 4], [x + 34, y + 4], [x + 34, y + 11]], "#f6f2e6");
  ctx.fillStyle = "#f6f2e6"; ctx.fillRect(x + 12, y + 9, 8, 8); line(ctx, x + 5, y + 21, x + 27, y + 21, "#4b7f9c", 2);
}
function car(ctx, x, y) { // a small white car, stopped on the bridge
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x - 4, y + 28], [x - 4, y + 16], [x + 1, y + 14], [x + 7, y + 4], [x + 23, y + 4], [x + 30, y + 14], [x + 37, y + 17], [x + 37, y + 28]], "#e9ecee");
  ctx.fillStyle = "#7d99aa"; ctx.fillRect(x + 7, y + 7, 7, 7); ctx.fillRect(x + 16, y + 7, 7, 7);
  for (const wx of [x + 5, x + 28]) ell(ctx, wx, y + 27.5, 4.5, 4.5, "#3a3a44");
}
function bridgeDeck(ctx, x, y, lc) { // the road deck: asphalt, a steel lattice girder, a railing
  ctx.fillStyle = "#5f6b75"; ctx.fillRect(x, y, T, 8); ctx.fillStyle = "#aab4bb"; ctx.fillRect(x, y, T, 2);
  ctx.fillStyle = "#85939d"; ctx.fillRect(x, y + 8, T, 3); ctx.fillRect(x, y + 20, T, 3);
  ctx.strokeStyle = "#85939d"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + 16, y + 10); ctx.lineTo(x + T, y + 20); ctx.stroke();
  line(ctx, x, y - 9, x + T, y - 9, "#8b98a1", 1.4); line(ctx, x + 4, y - 9, x + 4, y, "#8b98a1", 1.4); line(ctx, x + 20, y - 9, x + 20, y, "#8b98a1", 1.4);
}
function cradle(ctx, x, y) { // the painters' cradle: planks in a steel frame
  ctx.fillStyle = "#b98f5e"; ctx.fillRect(x, y, T, 6); ctx.fillStyle = "#5f6b75"; ctx.fillRect(x, y + 6, T, 3); ctx.fillStyle = "rgba(60,40,20,.35)"; ctx.fillRect(x + 15, y, 1.5, 6); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, y, T, 1.5);
}
const CREAM = "#f1e8cc", GREEN = "#3f7159";
function ferryTile(ctx, x, y, r, k) { // the wharves at either end; between them the ferry
  if (k < 4 || k > 35) {
    if (r === 9) { ctx.fillStyle = "#a88e6e"; ctx.fillRect(x, y, T, 9); ctx.fillStyle = "#c7ae8b"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "#7d674e"; ctx.fillRect(x, y + 9, T, 4); ctx.fillRect(x + 15, y, 1.5, 9); }
    const top = r === 9 ? 13 : 0;
    ctx.fillStyle = "#7d674e"; ctx.fillRect(x + 5, y + top, 7, T - top); ctx.fillRect(x + 22, y + top, 5, T - top); // piles in the water
    return;
  }
  const bow = k === 6 ? -1 : k === 33 ? 1 : 0, X = (d) => (bow < 0 ? x + T - d : x + d); // d: out towards the bow
  if (r < 9) { // a wheelhouse, one at each end: ferries here never turn round
    ctx.fillStyle = CREAM; ctx.fillRect(x, y, T, T);
    if (r === 7) { ctx.fillStyle = "#6b8590"; ctx.fillRect(x + 3, y + 11, T - 6, 15); ctx.fillStyle = GREEN; ctx.fillRect(x - 3, y, T + 6, 6); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x - 3, y, T + 6, 1.5); }
    else { ctx.fillStyle = "rgba(90,80,50,.2)"; ctx.fillRect(x, y + 4, T, 2); if (k === 10 || k === 29) { ctx.fillStyle = GREEN; ctx.fillRect(x + 8, y + 7, 16, T - 7); } }
    return;
  }
  if (r === 9) { // the upper deck and its railing
    ctx.fillStyle = CREAM; ctx.fillRect(x, y, T, T); ctx.fillStyle = "#b9a37c"; ctx.fillRect(x, y, T, 4); ctx.fillStyle = GREEN; ctx.fillRect(x, y + 4, T, 5);
    ctx.fillStyle = "rgba(90,80,50,.2)"; ctx.fillRect(x, y + 18, T, 2);
    line(ctx, x, y - 12, x + T, y - 12, LACE, 1.6); line(ctx, x + 2, y - 12, x + 2, y, LACE, 1.6); line(ctx, x + 18, y - 12, x + 18, y, LACE, 1.2);
  } else if (r === 10) { // the main deck
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.moveTo(X(0), y); ctx.lineTo(X(T), y); ctx.lineTo(X(bow ? T - 2 : T), y + T); ctx.lineTo(X(0), y + T); ctx.fill();
    ctx.fillStyle = "#6b8590"; ctx.fillRect(x + 4, y + 6, T - 8, 13); ctx.fillStyle = GREEN; ctx.fillRect(x, y + T - 7, T, 7);
  } else { // the green hull, cut in under the bow, with foam along the waterline
    ctx.fillStyle = GREEN; ctx.beginPath(); ctx.moveTo(X(0), y); ctx.lineTo(X(T), y); ctx.lineTo(X(bow ? 14 : T), y + 25); ctx.lineTo(X(0), y + 25); ctx.fill();
    ctx.fillStyle = CREAM; ctx.fillRect(bow < 0 ? x + 4 : x, y + 5, bow ? T - 4 : T, 2.5);
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(x, y + 24, T, 2.5);
  }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const at = [OPERA, FERRY, BRIDGE, BONDI].find((d) => on(d, lc));
  if (ch === "#") {
    if (at === FERRY) ferryTile(ctx, x, y, r, lc - FERRY.c);
    else if (at === BRIDGE) bridgeDeck(ctx, x, y, lc);
    else if (at === OPERA) paving(ctx, x, y, r, lc, "#d3bfb2", "#bba698");
    else if (at === BONDI) paving(ctx, x, y, r, lc, "#ddd3be", "#c6baa2");
    else terrace(ctx, w, x, y, c, r, lc);
  } else if (ch === "B") (at === BRIDGE ? car : at === OPERA ? planter : at === BONDI ? cooler : at === FERRY ? locker : chimney)(ctx, x, y);
  else if (ch === "=") {
    if (at === BRIDGE) cradle(ctx, x, y);
    else if (at === FERRY) { ctx.fillStyle = CREAM; ctx.fillRect(x, y, T, 9); ctx.fillStyle = GREEN; ctx.fillRect(x, y, T, 4); }
    else if (at) shade(ctx, x, y, at === BONDI ? "#8fbccb" : "#e2d6c2");
    else verandaRoof(ctx, x, y);
  }
}
function locker(ctx, x, y) { // the ferry's life-jacket locker
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 2, y + T], [x + 2, y + 6], [x + 30, y + 6], [x + 30, y + T]], "#f6f2e6"); poly(ctx, [[x, y + 9], [x, y + 3], [x + T, y + 3], [x + T, y + 9]], GREEN);
  ell(ctx, x + 16, y + 20, 7, 7, "#e08a5a"); ell(ctx, x + 16, y + 20, 3, 3, "#f6f2e6");
}

export const SYDNEY = {
  ...rows,
  id: "sydney",
  blurb: "the Harbour Bridge, the Opera House and Bondi Beach",
  cover: "opera", // the landmark the home screen shows
  twist: "🎆 Evening falls: fireworks over the harbour!", // what the race says when lap 2 begins
  stars: 100,
  fish: 5000,
  powers: {
    milk: ["Mango Smoothie", "🥭", "A 1.5 s trail of spilled mango smoothie that slows the cats behind."],
    sits: ["Surfboard", "🏄", "A surfboard on wheels: it catches a wave, then rams the cat just ahead."],
    pigeon: ["Kangaroo", "🦘", "A kangaroo bounds you over everything for 2 s."],
    catnip: ["Wattle Blossom", "🌼", "A cloud of yellow wattle that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH), tw = w.twist;
      if (tw) { g.addColorStop(0, "#9a8dcb"); g.addColorStop(0.42, "#d3b0d2"); g.addColorStop(0.72, "#f6d7a4"); }
      else { g.addColorStop(0, "#6fb4e2"); g.addColorStop(0.7, "#c6e4ef"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ell(ctx, viewW * 0.8, tw ? 5.6 * T : 0.9 * T, 26, 26, tw ? "rgba(255,240,200,.75)" : "rgba(255,250,225,.85)", false);
      for (let k = 0; k < 3; k++) { const span = viewW + 240, x = (((k * 0.37 + 0.1) * span + now * 0.004 - camX * 0.04) % span + span) % span - 120; cloud(ctx, x, (1.2 + k * 0.9) * T, 1.1 - k * 0.2, tw ? "rgba(255,232,226,.4)" : "rgba(255,255,255,.55)"); }
      if (tw) fireworks(ctx, viewW, now);
      // The city across the harbour. It fades out towards Bondi, which faces the open sea.
      const mid = (((camX + viewW / 2 - (BONDI.c + 20) * T) % w.W) + w.W * 1.5) % w.W - w.W / 2; // from Bondi's middle, the short way round
      ctx.globalAlpha = Math.max(0, Math.min(1, (Math.abs(mid) / T - 20) / 14));
      if (ctx.globalAlpha > 0) {
        skyline(ctx, camX, viewW, 0.08, 46, 120, tw ? "#b9a2c6" : "#adc9da");
        sydneyTower(ctx, camX, viewW, tw);
        skyline(ctx, camX, viewW, 0.16, 62, 78, tw ? "#a892bb" : "#9bbacd");
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = tw ? "#968bb0" : "#8fb0a0"; ctx.fillRect(0, WATER - 9, viewW, 9); // the far shore
      ctx.fillStyle = tw ? "#978fc0" : "#5fa5c6"; ctx.fillRect(0, WATER, viewW, 12 * T - WATER);
      ctx.fillStyle = "rgba(255,255,255,.28)";
      for (let k = 0; k < 14; k++) { const x = (((hash(k) * (viewW + 60) - camX * (0.3 + 0.05 * (k % 5)) + now / 90) % (viewW + 60)) + viewW + 60) % (viewW + 60) - 40; ctx.fillRect(x, WATER + 10 + (k % 7) * 17, 14 + (k % 5) * 5, 1.8); }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "opera") operaBack(ctx, x0, w.twist);
      if (d.kind === "ferry") ferryBack(ctx, x0);
      if (d.kind === "bridge") bridgeBack(ctx, x0, w.twist);
      if (d.kind === "bondi") bondiBack(ctx, x0, now, w.twist);
    },
    tile: drawTile,
    column(ctx, w, c, lc) {
      const x = c * T, bottom = ROWS * T - 22;
      if (on(BRIDGE, lc)) {
        if (tile(w, c, 6) === "=" && (tile(w, c - 1, 6) !== "=" || tile(w, c + 1, 6) !== "=")) { // the cradle's cable, up to the arch
          const px = x + (tile(w, c - 1, 6) === "=" ? T - 4 : 4), u = (px - (c - lc + BRIDGE.c + 22.5) * T) / SPAN;
          line(ctx, px, archLow(u), px, 6 * T, "#5f6b75", 1.8);
        }
        return;
      }
      for (let r = 4; r < 9; r++) if (tile(w, c, r) === "=" && (tile(w, c - 1, r) !== "=" || tile(w, c + 1, r) !== "=")) { // a roof stands on a post at each end
        const px = x + (tile(w, c - 1, r) === "=" ? T - 4 : 4); let g = r + 1; while (g < 9 && tile(w, c, g) !== "#") g++;
        line(ctx, px, r * T + 9, px, g * T, on(FERRY, lc) ? CREAM : on(OPERA, lc) || on(BONDI, lc) ? "#8a949c" : LACE, 2.5);
      }
      if (tile(w, c, ROWS - 1) !== ".") return;
      if (on(FERRY, lc)) { // between wharf and ferry: an orange rubber raft
        ctx.fillStyle = "#e0854f"; ctx.fillRect(x, bottom, T, 12); ctx.fillStyle = "#f6f2e6"; ctx.fillRect(x + 11, bottom, 10, 12); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x, bottom + 2, T, 2);
      } else { // between houses: a trampoline in the back lane
        ctx.fillStyle = "#a9b59a"; ctx.fillRect(x, 10.4 * T, T, 1.6 * T); ctx.fillStyle = "rgba(70,80,60,.18)"; for (let s = 0; s < T; s += 8) ctx.fillRect(x + s, 10.4 * T, 1.5, 1.6 * T); // the lane's paling fence
        line(ctx, x + 16, bottom + 5, x + 16, ROWS * T, "#6d7882", 2.5);
        ctx.fillStyle = "#4b7f9c"; ctx.fillRect(x, bottom, T, 7); ctx.fillStyle = "#34404e"; ctx.fillRect(x, bottom, T, 2.5);
      }
    },
    // Power-up reskins: the same rules, Sydney's look and sound.
    ents: {
      milk(ctx, e) { // spilled mango smoothie: thick and orange, a paler swirl, a cube of mango
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#f5a433", false); ell(ctx, e.x + 9, e.y + 3, 6, 1.4, "#ffd98a", false);
        ctx.fillStyle = "#ffc74f"; ctx.fillRect(e.x + 18, e.y - 1, 5, 5);
        ctx.restore();
      },
      catnip(ctx, e, now) { // wattle: drifting sprigs of fluffy yellow balls
        ctx.save(); ctx.globalAlpha = Math.min(0.4, e.ttl * 0.3);
        ell(ctx, e.x, e.y, e.rad * 0.75, e.rad * 0.5, "#fff0a8", false);
        ctx.globalAlpha = Math.min(0.95, e.ttl * 0.5);
        for (let k = 0; k < 12; k++) {
          const a = now / 800 + (k * Math.PI * 2) / 12, rr = e.rad * (0.22 + 0.45 * hash(k * 3)), x = e.x + Math.cos(a) * rr, y = e.y + Math.sin(a) * rr * 0.6;
          line(ctx, x - 8, y + 5, x + 7, y - 4, "#7f9a62", 1.6);
          for (const [dx, dy, s] of [[-6, -1, 3.4], [0, -4, 4], [2, 3, 3.6], [7, -7, 3]]) ell(ctx, x + dx, y + dy, s, s, (k + s) % 2 > 1 ? "#f7c325" : "#ffd84a", false);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a surfboard on wheels, nose up at the front, a fin at the back
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
      poly(ctx, [[-24, -6], [-30, 2], [-19, -5]], "#4b7f9c"); // the fin
      ctx.beginPath(); ctx.moveTo(-32, -10); ctx.quadraticCurveTo(-4, -15, 22, -13); ctx.quadraticCurveTo(32, -14, 37, -20); ctx.quadraticCurveTo(35, -8, 20, -6); ctx.quadraticCurveTo(-8, -3, -32, -10); ctx.closePath();
      ctx.fillStyle = "#fbf4df"; ctx.fill(); ctx.stroke();
      line(ctx, -26, -9.6, 27, -10.6, "#e0704f", 2.6); // its stripe
      for (const wx of [-14, 15]) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, wx, -3.5, 4, 4, "#3a3a44"); line(ctx, wx, -3.5, wx + Math.cos(run) * 3.2, -3.5 + Math.sin(run) * 3.2, "#bbb", 1); }
    },
    fly(ctx, x, y, t) { // a kangaroo in mid-leap over the cat, its pouch round the cat's back; its hind legs tuck and stretch
      const s = (Math.sin(t * 7) + 1) / 2, FUR = "#c98d5c", DARK = "#a86f43", PALE = "#efd3ae"; // s: 0 tucked, 1 stretched
      ctx.save(); ctx.translate(x, y - s); ctx.scale(0.94, 0.94); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineCap = "round";
      const leg = (dx, fill) => { // shin and long foot, kicking out behind the cat
        const ax = -31 - 8 * s + dx, ay = 5 - 3 * s, fx = ax + 5 - 14 * s, fy = ay + 10 - 3 * s;
        for (const [color, wide] of [[OUT, 2.6], [fill, 0]]) { line(ctx, -19 + dx, -1, ax, ay, color, 4.6 + wide); line(ctx, ax, ay, fx, fy, color, 3.8 + wide); }
        ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      };
      ctx.fillStyle = FUR; ctx.beginPath(); ctx.moveTo(-18, -19); ctx.quadraticCurveTo(-34, -15, -53, -22 + 8 * s); ctx.quadraticCurveTo(-36, -3, -18, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); // the thick tail
      leg(5, DARK);
      ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(-13, 13, -5, 13); ctx.quadraticCurveTo(3, 12, 5, -7); ctx.closePath(); ctx.fillStyle = PALE; ctx.fill(); ctx.stroke(); // the pouch, down to the cat's back
      ctx.beginPath(); ctx.moveTo(-26, -6); ctx.bezierCurveTo(-28, -22, -12, -25, -4, -28); ctx.quadraticCurveTo(4, -31, 7, -40); ctx.lineTo(16, -36); ctx.bezierCurveTo(17, -22, 12, -10, 4, -5); ctx.quadraticCurveTo(-12, 2, -26, -6); ctx.closePath(); ctx.fillStyle = FUR; ctx.fill(); ctx.stroke(); // rump, back, neck and chest
      ctx.save(); ctx.translate(-18, -6); ctx.rotate(0.5 - 0.3 * s); ell(ctx, 0, 0, 10.5, 7.5, FUR); ctx.restore(); // the big haunch
      leg(0, FUR);
      for (const [color, wide] of [[OUT, 4.8], [DARK, 2.6]]) { line(ctx, 10, -19, 15, -13, color, wide); line(ctx, 15, -13, 20, -16, color, wide); } // short arms, folded at the chest
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      for (const [dx, fill] of [[-3, DARK], [2, FUR]]) poly(ctx, [[7 + dx, -38], [-1 + dx, -47], [13 + dx, -41]], fill); // long ears, blown back
      ctx.beginPath(); ctx.moveTo(6, -36); ctx.quadraticCurveTo(7, -43, 14, -42); ctx.quadraticCurveTo(22, -40, 28, -35); ctx.quadraticCurveTo(28, -30, 20, -30); ctx.quadraticCurveTo(9, -29, 6, -36); ctx.closePath(); ctx.fillStyle = FUR; ctx.fill(); ctx.stroke(); // the head and its long muzzle
      ell(ctx, 27, -34.5, 1.8, 1.6, OUT, false); ell(ctx, 15.5, -37, 1.4, 1.6, OUT, false);
      ctx.restore();
    },
    fx: {
      milk: ["#f5a433", "#ffd98a"],
      catnip: ["#f7c325", "#ffd84a", "#fff0a8"],
      catnipShape: "dot",
      pigeon: ["#c98d5c", "#efd3ae", "#ffffff"],
      sits: "SURF'S UP!",
    },
    sounds: { sits: "surf", slow: "slurp" },
  },
};
