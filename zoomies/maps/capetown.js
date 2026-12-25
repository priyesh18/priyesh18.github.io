// Cape Town: the flat-roofed painted houses of the Bo-Kaap and their steep street, the V&A Waterfront with its red Clock
// Tower, the bathing huts at Muizenberg and the penguins at Boulders. Table Mountain stands behind the city, and gives way
// to False Bay on the far side of the lap. Lap 1 is a clear morning; from lap 2 it's a golden late afternoon and the
// "tablecloth", a white cloud, pours over the mountain's flat top. A map is its track plus its look (theme) and its
// power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Cape Town",
  seg(sky(5) + `
.............???..............
............=======...........
..............................
.....B...................B....
##############################
##############################
##############################`, "start"),

  // The steep street: every house a step above the last, then a drop to the bottom of the next
  seg(sky(4, 36) + `
............................??......
....................................
.....................fff............
....................########........
..........##################........
############################...#####
############################...#####
############################...#####`, "street"),

  seg(sky(4) + `
.................??...........
................======........
..............................
......=====...................
...........................B..
############..################
############..################
############..################`),

  // The Waterfront: the quay at street level, the Clock Tower behind it
  seg(sky(5, 48) + `
......??...................................??...
.....=====...............................=====..
......................fff.......................
............B..........................B........
#############################...################
#############################...################
#############################...################`, "waterfront"),

  // a two-storey house between two lanes
  seg(sky(4) + `
..................??..........
..............................
..............................
..........########............
..........########.......B....
#######...########..##########
#######...########..##########
#######...########..##########`),

  // a terrace one step up, a lane at its end
  seg(sky(5, 36) + `
.........................??.........
....................................
....................................
........#################...........
#########################...########
#########################...########
#########################...########`),

  seg(sky(3) + `
................???...........
...............=======........
..............................
.........??...................
......======..................
....B....................B....
#################...##########
#################...##########
#################...##########`),

  // Muizenberg: the bathing huts on the sand
  seg(sky(5, 42) + `
.....??............................??.....
...=====.........................=====....
..........................................
.B.............................B..........
##########################################
##########################################
##########################################`, "beach"),

  // Boulders: a boardwalk past the penguins
  seg(sky(4, 42) + `
....................???...................
...................======.................
............??............................
.........======..............fff..........
.......B...........................B......
##########################################
##########################################
##########################################`, "boulders"),

  seg(sky(5) + `
.........??...................
........=====....=====........
..............................
.....................fff......
############...##########..###
############...##########..###
############...##########..###`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const STREET = at("street"), FRONT = at("waterfront"), BEACH = at("beach"), ROCKS = at("boulders");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const topRow = (c) => rows.rows.findIndex((r) => r[c] === "#");
const TOWER = FRONT.c + 19; // the Clock Tower's middle, and the cover's
const BAY = BEACH.c + BEACH.cols; // the middle of the False Bay stretch, where Table Mountain is out of sight

// Each run of roofs is split into whole houses, and every gap is a lane (or, on the quay, water) with something bouncy in
// it. All are drawn whole, as landmarks are.
const HOUSES = [], GAPS = [];
for (let c = 0; c < rows.cols; ) {
  const top = topRow(c), place = [FRONT, BEACH, ROCKS].find((d) => on(d, c));
  let n = 1; while (c + n < rows.cols && topRow(c + n) === top && [FRONT, BEACH, ROCKS].find((d) => on(d, c + n)) === place) n++;
  if (top < 0) GAPS.push({ kind: place ? "berth" : "lane", c, cols: n });
  else if (!place) {
    const count = Math.max(1, Math.round(n / 7));
    for (let h = 0; h < count; h++) { const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count); HOUSES.push({ kind: "house", c: c + from, cols: to - from, top, id: HOUSES.length }); }
  }
  c += n;
}

const WHITE = "#fbf6ec", TIMBER = "#b08d6c", SAND = "#ead9b8", GRANITE = "#b9ab9d";
const FAR = 8.4 * T; // the foot of the mountain, and False Bay's horizon

// ---- sky
// Table Mountain seen from the bay, x from its middle and height above its foot: Devil's Peak on its left, Lion's Head and
// Signal Hill on its right.
const PEAK = [[-640, 0], [-575, 24], [-520, 58], [-470, 102], [-440, 124], [-418, 160], [-398, 176], [-376, 172], [-352, 152], [-326, 140], [-306, 131], [-290, 134], [-274, 160], [-262, 176]];
const TOP = [[-250, 190], [-205, 192], [-120, 193], [-62, 193], [-52, 188], [-40, 193], [60, 194], [170, 195], [232, 192]];
const HEAD = [[242, 168], [252, 160], [262, 128], [292, 100], [330, 66], [368, 50], [396, 58], [432, 88], [458, 116], [470, 126], [482, 124], [496, 106], [528, 72], [566, 52], [630, 56], [700, 50], [770, 22], [820, 0]];
const RIDGE = [...PEAK, ...TOP, ...HEAD];
const ridge = (x) => { const k = Math.max(1, RIDGE.findIndex((p) => p[0] >= x)), [x0, h0] = RIDGE[k - 1], [x1, h1] = RIDGE[k]; return h0 + ((h1 - h0) * (x - x0)) / (x1 - x0); };
function mountain(ctx, cx, tw) {
  const rock = tw ? "#b8907f" : "#93a6b1", dim = tw ? "#a57f78" : "#879ba8", slope = tw ? "#b09c7f" : "#a0b3a6", low = tw ? "#bfa988" : "#afbfae";
  const shape = (pts) => { ctx.beginPath(); for (const [x, h] of pts) ctx.lineTo(cx + x, FAR - h); ctx.closePath(); };
  ctx.fillStyle = rock; shape(RIDGE); ctx.fill();
  ctx.save(); shape(RIDGE); ctx.clip();
  // the gullies down its cliffs, Platteklip Gorge the deepest
  ctx.fillStyle = dim;
  for (let x = -236; x < 236; x += 26) { const j = hash(x + 900) * 12, d = 62 + hash(x + 77) * 34; shape([[x + j, 200], [x + j + 9, 200], [x + j + 14, 190 - d], [x + j + 3, 190 - d * 0.7]]); ctx.fill(); }
  shape([[-57, 200], [-45, 200], [-34, 90], [-52, 72], [-60, 110]]); ctx.fill();
  shape([[-398, 180], [-352, 152], [-326, 140], [-306, 131], [-330, 84], [-372, 60], [-384, 120]]); ctx.fill(); // Devil's Peak and Lion's Head turn a side away from the light
  shape([[470, 128], [496, 106], [528, 72], [566, 52], [520, 34], [486, 62], [478, 100]]); ctx.fill();
  if (!tw) { ctx.fillStyle = "rgba(255,255,255,.16)"; shape([[-252, 200], [240, 200], [240, 187], [-60, 185], [-252, 182]]); ctx.fill(); } // light along the top
  // the slopes below the cliffs: fans of scree and fynbos
  const spur = (x, k) => Math.min(104, ridge(Math.max(-640, Math.min(819, x))) * 0.56) * (k % 2 ? 0.94 : 0.8 - hash(k) * 0.12); // up a spur, down into a ravine
  ctx.fillStyle = slope; ctx.beginPath(); ctx.moveTo(cx - 640, FAR);
  for (let x = -640, k = 0; x < 820; x += 48, k++) ctx.quadraticCurveTo(cx + x, FAR - spur(x, k), cx + x + 24, FAR - (spur(x, k) + spur(x + 48, k + 1)) / 2);
  ctx.lineTo(cx + 820, FAR); ctx.fill();
  ctx.fillStyle = low; ctx.beginPath(); ctx.moveTo(cx - 640, FAR); ctx.bezierCurveTo(cx - 420, FAR - 62, cx - 250, FAR - 34, cx - 40, FAR - 44); ctx.bezierCurveTo(cx + 160, FAR - 52, cx + 300, FAR - 26, cx + 440, FAR - 40); ctx.bezierCurveTo(cx + 600, FAR - 44, cx + 700, FAR - 22, cx + 820, FAR); ctx.fill();
  ctx.restore();
}
function tablecloth(ctx, cx, now) { // the cloud: heaped along the flat top, pouring over the edge in long soft falls that thin out down the face
  const L = -262, R = 236, top = FAR - 193, g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "rgba(255,250,241,1)"); g.addColorStop(0.45, "rgba(255,247,236,.72)"); g.addColorStop(1, "rgba(255,243,230,0)");
  const puff = (x, y, rx, ry, a) => { ctx.save(); ctx.translate(cx + x, y); ctx.scale(rx, ry); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore(); };
  for (let k = 0; k < 26; k++) { // the falls: some hardly over the edge, some halfway down, all of them always sliding
    const u = k / 25, deep = (0.35 + hash(k * 13 + 4) * 0.65) * (0.15 + 0.85 * Math.sin(u * Math.PI)), p = (now / 11000 + hash(k * 9)) % 1;
    puff(L + 22 + u * (R - L - 44), top + 6 + deep * 36, 27, 22 + deep * 68, 0.9);
    puff(L + 22 + u * (R - L - 50) + hash(k) * 10, top + 14 + p * deep * 112, 13 + p * 7, 24, 0.75 * Math.sin(p * Math.PI));
  }
  for (let k = 0; k < 17; k++) { // the bank on top: uneven heaps, higher at its middle, rolling slowly
    const u = k / 16, h = 5 + hash(k * 7 + 2) * 13 * Math.sin(u * Math.PI);
    puff(L + 28 + u * (R - L - 56), top + 1 - h * 0.5 + Math.sin(now / 3400 + k * 2) * 1.5, 33, 9 + h * 1.25, 1);
  }
}
function city(ctx, camX, viewW, para, step, tall, color) { // the city bowl: plain flat-topped blocks, low against the mountain
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color; ctx.fillRect(0, FAR - 1, viewW, 12 * T - FAR);
  for (let k = first; k < first + viewW / step + 3; k++) { const h = 7 + hash(k * 7 + step) ** 2 * tall, x = k * step - off; ctx.fillRect(x, FAR - h, step * (0.6 + hash(k * 3) * 0.42), h + 1); }
}
function falseBay(ctx, camX, viewW, tw) { // the Hottentots Holland mountains, a long way off across the water
  for (const [step, h, para, color] of [[260, 46, 0.03, tw ? "#d9b9a4" : "#c0d0d5"], [340, 26, 0.05, tw ? "#cba793" : "#adc2ca"]]) {
    const off = camX * para; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-10, FAR);
    for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 2; k++) { const x = k * step - off, a = h * (0.5 + hash(k * 5 + step) * 0.7); ctx.lineTo(x, FAR - h * 0.35); ctx.lineTo(x + step * 0.28, FAR - a); ctx.lineTo(x + step * 0.42, FAR - a * 0.82); ctx.lineTo(x + step * 0.6, FAR - a * 0.96); }
    ctx.lineTo(viewW + 400, FAR); ctx.fill();
  }
  ctx.fillStyle = tw ? "#8fb0b0" : "#86b9c1"; ctx.fillRect(0, FAR, viewW, 12 * T - FAR);
}

// ---- landmarks, drawn behind the tiles
const arch = (ctx, cx, base, wd, h) => { // a round-headed opening
  ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.lineTo(cx - wd / 2, base - h + wd / 2); ctx.arc(cx, base - h + wd / 2, wd / 2, Math.PI, 0); ctx.lineTo(cx + wd / 2, base); ctx.fill();
};
const PAINT = [["#e3ae9f", "#cb9487"], ["#b0cbbd", "#93b1a2"], ["#ebd5a8", "#d2ba8b"], ["#afc6d2", "#92abb9"]]; // coral, sea green, butter, sky: body and shade
function house(ctx, x, d, tw) { // one of the Bo-Kaap's: a flat parapet with white mouldings, sash windows, a stoep along the front
  const wd = d.cols * T, y = d.top * T, uphill = on(STREET, d.c), foot = uphill ? y + 3 * T : 12 * T, [body, shade] = PAINT[(d.id + (d.id >> 2)) % 4], glass = "#76868f";
  const win = (cx, wy, h, lit) => { ctx.fillStyle = WHITE; ctx.fillRect(cx - 11, wy - 3, 22, h + 6); ctx.fillStyle = lit ? "#f6d48f" : glass; ctx.fillRect(cx - 8, wy, 16, h); ctx.fillStyle = WHITE; ctx.fillRect(cx - 0.7, wy, 1.4, h); ctx.fillRect(cx - 8, wy + h / 2 - 1, 16, 2); ctx.fillStyle = shade; ctx.fillRect(cx - 12, wy + h + 3, 24, 2); };
  const lit = (k) => tw && hash(d.id * 5 + k) > 0.6;
  ctx.fillStyle = body; ctx.fillRect(x, y, wd + 0.6, foot - y);
  ctx.fillStyle = WHITE; ctx.fillRect(x, y, wd, 5); ctx.fillRect(x, y + 14, wd, 5); ctx.fillStyle = shade; ctx.fillRect(x, y + 5, wd, 2); ctx.fillRect(x, y + 19, wd, 2);
  const bays = d.cols < 5 ? 2 : 3, bay = (k) => x + ((k + 0.5) * wd) / bays, door = bays === 3 ? 1 : d.id % 2;
  if (foot - y > 4 * T) { for (let k = 0; k < bays; k++) win(bay(k), y + 30, 25, lit(k + 5)); ctx.fillStyle = WHITE; ctx.fillRect(x, foot - 2.45 * T, wd, 3); }
  const ground = foot - 3 * T;
  for (let k = 0; k < bays; k++) if (k !== door) win(bay(k), ground + 32, 32, lit(k));
  const dx = bay(door); // panelled, with a fanlight
  ctx.fillStyle = WHITE; ctx.fillRect(dx - 12, ground + 29, 24, foot - ground - 40); ctx.fillStyle = lit(9) ? "#f6d48f" : glass; ctx.fillRect(dx - 9, ground + 32, 18, 7); ctx.fillStyle = "#8a7468"; ctx.fillRect(dx - 9, ground + 42, 18, foot - ground - 53); ctx.fillStyle = "rgba(255,255,255,.16)"; for (const px of [-6, 1.5]) ctx.fillRect(dx + px, ground + 46, 4.5, 26);
  // the stoep: a raised step with a low wall at each side of the door
  ctx.fillStyle = "#cfc4b6"; ctx.fillRect(x, foot - 11, wd, 11); ctx.fillStyle = shade; ctx.fillRect(x, foot - 17, dx - 16 - x, 17); ctx.fillRect(dx + 16, foot - 17, x + wd - dx - 16, 17); ctx.fillStyle = WHITE; ctx.fillRect(x, foot - 19, dx - 16 - x, 3); ctx.fillRect(dx + 16, foot - 19, x + wd - dx - 16, 3);
  ctx.fillStyle = "#b5a99b"; ctx.fillRect(dx - 16, foot - 6, 32, 1.5);
  ctx.fillStyle = "rgba(90,70,70,.28)"; ctx.fillRect(x, y + 5, 2, foot - y - 5);
  if (foot < 12 * T) { // up the hill, the street's stone wall under it
    ctx.fillStyle = "#c2b4a3"; ctx.fillRect(x, foot, wd + 0.6, 12 * T - foot); ctx.fillStyle = "rgba(80,62,54,.13)";
    for (let sy = foot + 11, r = 0; sy < 12 * T; sy += 11, r++) { ctx.fillRect(x, sy, wd, 1.5); for (let sx = r % 2 ? 9 : 24; sx < wd; sx += 32) ctx.fillRect(x + sx, sy - 11, 1.5, 11); }
    ctx.fillStyle = "#e2d8c8"; ctx.fillRect(x, foot, wd, 4);
  }
}
function lane(ctx, x, wd, tw) { // a flower seller's stall between the houses: a cat bounces off its canvas
  const y = ROWS * T - 22;
  ctx.fillStyle = tw ? "#c49f88" : "#cabdb0"; ctx.fillRect(x, 9.7 * T, wd, 3 * T); ctx.fillStyle = tw ? "#ad8b7c" : "#b8aa9d"; ctx.fillRect(x, 11.72 * T, wd, 10);
  for (let k = 0, n = Math.floor((wd - 10) / 13); k < n; k++) { // buckets of proteas and daisies under it
    const bx = x + 5 + ((k + 0.5) * (wd - 10)) / n; ctx.fillStyle = "#7f949c"; ctx.fillRect(bx - 4, y + 16, 8, 6);
    for (const [dx, dy] of [[-3.5, 14], [3.5, 14], [0, 11.5]]) ell(ctx, bx + dx, y + dy, 3, 2.8, ["#d98a9c", "#f0cd7a", "#f4ece0"][k % 3], false);
  }
  for (const px of [x + 5, x + wd - 5]) line(ctx, px, y + 4, px, 12 * T, "#8b7a6c", 2);
  ctx.fillStyle = "#7fa38f"; ctx.fillRect(x + 1, y, wd - 2, 8); ctx.fillStyle = WHITE; for (let sx = 9; sx < wd - 6; sx += 16) ctx.fillRect(x + sx, y, 7, 8); ctx.fillStyle = "#5c7d6c"; ctx.fillRect(x + 1, y, wd - 2, 2);
}
const water = (tw) => (tw ? "#86a9ae" : "#7fb2bd");
function berth(ctx, x, wd, now, tw) { // a rubber dinghy tied up at the steps
  const y = ROWS * T - 22 + Math.sin(now / 700) * 1.2;
  ctx.fillStyle = water(tw); ctx.fillRect(x, 9 * T - 1, wd, 3 * T); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x + 8, 10.1 * T, 22, 1.6); ctx.fillRect(x + 50, 10.6 * T, 24, 1.6);
  ctx.fillStyle = "#4e565e"; ctx.fillRect(x + 4, y - 5, 9, 20); ctx.fillRect(x + 6, y - 10, 11, 8); // the outboard
  ctx.beginPath(); ctx.moveTo(x + 18, y); ctx.lineTo(x + wd - 22, y); ctx.quadraticCurveTo(x + wd - 7, y, x + wd - 2, y - 7); ctx.quadraticCurveTo(x + wd - 1, y + 13, x + wd - 20, y + 14); ctx.lineTo(x + 18, y + 14); ctx.arc(x + 18, y + 7, 7, Math.PI / 2, Math.PI * 1.5); ctx.fillStyle = "#e08d62"; ctx.fill();
  ctx.fillStyle = "#f0b48e"; ctx.fillRect(x + 17, y + 2.5, wd - 42, 2.5); ctx.fillStyle = "#8f5a48"; for (const dx of [32, 56]) ctx.fillRect(x + dx, y, 3, 14);
}
function clockTower(ctx, cx, base, s, tw) { // 1882: an octagon, its corners quoined in pale stone, an iron balcony round the upper floor, the clock in a little gabled turret
  const Y = (h) => base - h * s, X = (u) => cx + u * s;
  const red = tw ? "#c9655a" : "#cf6a63", dark = tw ? "#a94f49" : "#b25651", stone = tw ? "#efdcc2" : "#ece6da", shade = tw ? "#cdb49c" : "#c9c2b7", iron = "#5d5a62", roof = tw ? "#9b8f8b" : "#9aa1a4", glass = "#5e6770";
  const trap = (a, b, h0, h1, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X(-a), Y(h0)); ctx.lineTo(X(-b), Y(h1)); ctx.lineTo(X(b), Y(h1)); ctx.lineTo(X(a), Y(h0)); ctx.fill(); };
  const E = 18; // where the front face meets the two slanted ones
  for (const [h0, h1, a] of [[0, 78, 43], [78, 118, 41]]) {
    ctx.fillStyle = red; ctx.fillRect(X(-a), Y(h1), a * 2 * s, (h1 - h0) * s); ctx.fillStyle = dark; ctx.fillRect(X(E), Y(h1), (a - E) * s, (h1 - h0) * s);
    ctx.fillStyle = stone; for (let h = h0, k = 0; h < h1 - 1; h += 6, k++) for (const u of [-a, -E, E, a]) { const q = k % 2 ? 3 : 5; ctx.fillRect(X(u === -a ? u : u === a ? u - q : u - q / 2), Y(h + 5.2), q * s, 5.2 * s); }
  }
  ctx.fillStyle = stone; ctx.fillRect(X(-45), Y(22), 90 * s, 22 * s); ctx.fillStyle = shade; ctx.fillRect(X(E), Y(22), 27 * s, 22 * s); ctx.fillRect(X(-45), Y(23), 90 * s, 2);
  const window = (u, h0, wd, h) => { ctx.fillStyle = stone; arch(ctx, X(u), Y(h0 - 1.5), (wd + 4.5) * s, (h + 4) * s); ctx.fillStyle = glass; arch(ctx, X(u), Y(h0), wd * s, h * s); ctx.fillStyle = stone; ctx.fillRect(X(u) - 0.6, Y(h0 + h * 0.8), 1.2, h * 0.8 * s); };
  for (const [u, wd] of [[-30.5, 7], [-6.5, 8], [6.5, 8], [30.5, 7]]) window(u, 38, wd, 28);
  for (const [u, wd] of [[-30, 7.5], [0, 10], [30, 7.5]]) window(u, 85, wd, 24);
  ctx.fillStyle = glass; arch(ctx, X(0), base, 14 * s, 19 * s); // the door
  // the balcony, on brackets
  ctx.fillStyle = shade; for (let u = -44; u <= 44; u += 11) { ctx.beginPath(); ctx.moveTo(X(u) - 2, Y(76)); ctx.lineTo(X(u) + 2, Y(76)); ctx.lineTo(X(u), Y(69)); ctx.fill(); }
  ctx.fillStyle = stone; ctx.fillRect(X(-50), Y(79), 100 * s, 3.5 * s);
  ctx.fillStyle = iron; ctx.fillRect(X(-50), Y(90), 100 * s, 1.8); ctx.fillRect(X(-50), Y(81), 100 * s, 1.2); for (let u = -50; u <= 50; u += 4) ctx.fillRect(X(u) - 0.5, Y(90), 1, 11 * s);
  // the low roof
  trap(48, 46, 117, 121, stone); trap(47, 13, 121, 142, roof); ctx.fillStyle = "rgba(50,50,70,.16)"; ctx.beginPath(); ctx.moveTo(X(20), Y(121)); ctx.lineTo(X(6), Y(142)); ctx.lineTo(X(13), Y(142)); ctx.lineTo(X(47), Y(121)); ctx.fill();
  // the turret: a clock on each face under its own steep gable
  ctx.fillStyle = red; ctx.fillRect(X(-13), Y(164), 26 * s, 24 * s); ctx.fillStyle = stone; for (const u of [-13, 10]) ctx.fillRect(X(u), Y(164), 3 * s, 24 * s); ctx.fillRect(X(-15), Y(143), 30 * s, 3 * s);
  ctx.fillStyle = "#7d6a68"; ctx.beginPath(); ctx.moveTo(X(-19), Y(160)); ctx.lineTo(X(-15), Y(174)); ctx.lineTo(X(-5), Y(176)); ctx.lineTo(X(0), Y(184)); ctx.lineTo(X(5), Y(176)); ctx.lineTo(X(15), Y(174)); ctx.lineTo(X(19), Y(160)); ctx.fill();
  ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(X(-12), Y(162)); ctx.lineTo(X(0), Y(179)); ctx.lineTo(X(12), Y(162)); ctx.fill();
  line(ctx, X(-15), Y(159), X(0), Y(181), stone, 2.4); line(ctx, X(15), Y(159), X(0), Y(181), stone, 2.4);
  ell(ctx, X(0), Y(156), 9 * s, 9 * s, iron, false); ell(ctx, X(0), Y(156), 7.6 * s, 7.6 * s, "#fffdf4", false); line(ctx, X(0), Y(156), X(0), Y(161.5), OUT, 1.4); line(ctx, X(0), Y(156), X(4), Y(154.5), OUT, 1.4);
  line(ctx, X(0), Y(182), X(0), Y(197), iron, 1.8); ell(ctx, X(0), Y(189), 2, 2, iron, false);
}
function waterfront(ctx, x0, now, tw) {
  const base = 9 * T, wall = tw ? "#ead2b0" : "#ebe3d3", dim = tw ? "#c9a98c" : "#c6bdae", roof = tw ? "#b57d68" : "#b98a78", glass = tw ? "#a08a80" : "#93a0a5", X = (c) => x0 + c * T;
  ctx.save();
  ctx.fillStyle = water(tw); ctx.fillRect(X(24), FAR, 13 * T, base - FAR); // the basin beside the tower, and yachts in it
  ctx.fillStyle = "rgba(255,255,255,.4)"; for (let k = 0; k < 4; k++) ctx.fillRect(X(25 + k * 2.8) + Math.sin(now / 1000 + k) * 6, FAR + 8 + (k % 2) * 5, 20, 1.5);
  for (const [c, h] of [[26.4, 128], [29.7, 108], [32.9, 138]]) {
    const x = X(c), y = 8.82 * T + Math.sin(now / 800 + c) * 1.2;
    line(ctx, x + 4, y - 8, x + 4, y - h, dim, 2.4); line(ctx, x + 4, y - h, x + 36, y - 8, "rgba(120,110,110,.45)", 1); line(ctx, x + 4, y - h, x - 26, y - 8, "rgba(120,110,110,.45)", 1);
    ctx.fillStyle = "#7d95a3"; ctx.beginPath(); ctx.roundRect(x - 24, y - 21, 29, 5, 2.5); ctx.fill(); // the sail, furled along its boom
    ctx.fillStyle = dim; ctx.fillRect(x - 8, y - 14, 24, 7); ctx.fillStyle = WHITE; ctx.beginPath(); ctx.moveTo(x - 27, y - 8); ctx.lineTo(x + 38, y - 9); ctx.quadraticCurveTo(x + 30, y + 5, x + 20, y + 5); ctx.lineTo(x - 22, y + 5); ctx.fill(); ctx.fillStyle = "#7d95a3"; ctx.fillRect(x - 25, y - 4, 57, 2);
  }
  const hall = (a, b, h, gables) => { // a harbour building: two floors, a tin roof, curved Cape gables
    const l = X(a), wd = (b - a) * T, top = base - h;
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(l - 5, top); ctx.lineTo(l + 12, top - 24); ctx.lineTo(l + wd - 12, top - 24); ctx.lineTo(l + wd + 5, top); ctx.fill();
    ctx.fillStyle = wall; ctx.fillRect(l, top, wd, h); ctx.fillStyle = dim; ctx.fillRect(l, top, wd, 2.5); ctx.fillRect(l, base - 41, wd, 2);
    for (const g of gables) { const cx = X(g); ctx.fillStyle = wall; ctx.beginPath(); ctx.moveTo(cx - 34, top + 3); ctx.bezierCurveTo(cx - 32, top - 14, cx - 20, top - 8, cx - 18, top - 24); ctx.bezierCurveTo(cx - 16, top - 42, cx + 16, top - 42, cx + 18, top - 24); ctx.bezierCurveTo(cx + 20, top - 8, cx + 32, top - 14, cx + 34, top + 3); ctx.fill(); ctx.strokeStyle = dim; ctx.lineWidth = 1.6; ctx.stroke(); ell(ctx, cx, top - 17, 5, 5, glass, false); }
    ctx.fillStyle = glass; for (let wx = l + 14; wx < l + wd - 16; wx += 28) { ctx.fillRect(wx, top + 12, 10, 18); arch(ctx, wx + 5, base, 13, 29); }
  };
  hall(0.3, 13.4, 82, [3.2, 10.5]); hall(37, 47.7, 82, [42.35]);
  ctx.fillStyle = tw ? "#c8b193" : "#cfc7b9"; ctx.fillRect(X(13.4), 8.72 * T, 10.8 * T, 10); // the paving the tower stands on
  clockTower(ctx, X(19) + 16, base, 1.12, tw);
  ctx.restore();
}
const surf = (ctx, x0, now) => { ctx.fillStyle = "rgba(255,255,255,.55)"; for (let k = 0; k < 12; k++) ctx.fillRect(x0 + (0.6 + k * 3.45) * T, FAR + 2 + (k % 3) * 4 + Math.sin(now / 1300 + k * 2) * 1.2, 46 + hash(k) * 30, 1.7); };
const HUTS = [["#cf9085", 1], ["#e2c486", 0], ["#8aadb9", 1], ["#98b7a1", 0], ["#cf9085", 0], ["#e2c486", 1], ["#8aadb9", 0]];
function beach(ctx, x0, now, tw) { // the row of bathing huts: a box on short stilts, a steep gable, a white-trimmed door
  const X = (c) => x0 + c * T, sand = tw ? "#e8cda0" : SAND, white = tw ? "#fbecd2" : WHITE;
  surf(ctx, x0, now);
  ctx.fillStyle = sand; ctx.beginPath(); ctx.moveTo(x0, 9 * T); ctx.lineTo(x0, 8.88 * T); ctx.bezierCurveTo(X(5), 8.6 * T, X(7), 8.45 * T, X(12), 8.45 * T); ctx.lineTo(X(31), 8.45 * T); ctx.bezierCurveTo(X(36), 8.45 * T, X(38), 8.7 * T, X(42), 8.88 * T); ctx.lineTo(X(42), 9 * T); ctx.fill();
  HUTS.forEach(([color, stripe], k) => {
    const wd = 56, x = X(12.6) + k * 77, y = 8.35 * T, eave = y - 58, mid = x + wd / 2;
    ctx.fillStyle = "#8f7a66"; for (const dx of [5, 25, 46]) ctx.fillRect(x + dx, y - 1, 5, 10);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, eave); ctx.lineTo(mid, eave - 30); ctx.lineTo(x + wd, eave); ctx.lineTo(x + wd, y); ctx.fill();
    ctx.fillStyle = stripe ? "rgba(255,255,255,.3)" : "rgba(80,50,50,.09)"; for (let sx = 0; sx < wd; sx += 14) ctx.fillRect(x + sx, eave, 7, 58);
    line(ctx, x - 5, eave + 4, mid, eave - 32, white, 5); line(ctx, x + wd + 5, eave + 4, mid, eave - 32, white, 5);
    ctx.fillStyle = white; ctx.fillRect(mid - 13, eave + 9, 26, 49); ctx.fillStyle = HUTS[(k + 2) % 7][0]; ctx.fillRect(mid - 10, eave + 12, 20, 46); ctx.fillStyle = "rgba(60,40,50,.2)"; ctx.fillRect(mid - 0.6, eave + 12, 1.3, 46);
    ctx.fillStyle = white; ctx.fillRect(x - 2, y - 3, wd + 4, 4); ctx.fillStyle = "#b39b80"; ctx.fillRect(mid - 11, y + 1, 22, 3); ctx.fillRect(mid - 13, y + 6, 26, 3);
  });
}
function boulder(ctx, x, y, rx, ry, tw) { // granite, rounded by the sea, resting on the sand
  ctx.fillStyle = tw ? "#b89f8b" : GRANITE; ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.bezierCurveTo(x - rx * 1.12, y - ry * 0.9, x - rx * 0.5, y - ry * 1.05, x - rx * 0.05, y - ry); ctx.bezierCurveTo(x + rx * 0.75, y - ry * 0.98, x + rx * 1.12, y - ry * 0.5, x + rx, y); ctx.fill();
  ctx.fillStyle = tw ? "rgba(255,226,180,.22)" : "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.ellipse(x - rx * 0.28, y - ry * 0.8, rx * 0.42, ry * 0.11, -0.12, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(80,60,66,.13)"; ctx.beginPath(); ctx.moveTo(x + rx, y); ctx.bezierCurveTo(x + rx * 1.1, y - ry * 0.5, x + rx * 0.7, y - ry * 0.92, x + rx * 0.3, y - ry * 0.95); ctx.bezierCurveTo(x + rx * 0.7, y - ry * 0.5, x + rx * 0.5, y - ry * 0.2, x + rx * 0.3, y); ctx.fill();
}
function penguin(ctx, x, y, s, lean = 0) { // an African penguin: one black band round its white front, a pink patch over the eye
  ctx.save(); ctx.translate(x, y); ctx.scale(s, Math.abs(s)); ctx.rotate(lean); const ink = "#4a4c58";
  ctx.fillStyle = ink; ctx.fillRect(-4, -2, 4, 2.5); ctx.fillRect(1.5, -2, 5, 2.5); ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-11, 0); ctx.lineTo(-3, -2); ctx.fill();
  ell(ctx, 0, -13, 7.5, 12, ink, false); ell(ctx, 2.2, -12, 5.6, 10.5, "#fbf7ee", false);
  ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6.4, -4); ctx.quadraticCurveTo(8, -20, 2, -20); ctx.quadraticCurveTo(-2, -19, -1.5, -5); ctx.stroke();
  ell(ctx, 1.5, -26, 5, 5, "#fbf7ee", false); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(1.5, -26, 5.2, Math.PI * 0.98, -0.12); ctx.lineTo(3, -27); ctx.quadraticCurveTo(-1, -29, -1, -23); ctx.lineTo(-3, -21); ctx.fill(); ell(ctx, 3.6, -25.4, 2.7, 2.7, ink, false); // the black face inside a white ring
  ctx.beginPath(); ctx.moveTo(5.4, -27.4); ctx.lineTo(12, -25.2); ctx.lineTo(5.6, -23.8); ctx.fill(); ell(ctx, 3.8, -28, 1.7, 1, "#e39a9c", false);
  ell(ctx, -4.6, -13.5, 2.4, 8, "#3f414c", false); ctx.restore();
}
function boulders(ctx, x0, now, tw) {
  const X = (c) => x0 + c * T, sway = (k) => Math.sin(now / 420 + k) * 0.05;
  surf(ctx, x0, now);
  boulder(ctx, X(27), 8.75 * T, 70, 52, tw); boulder(ctx, X(12), 8.8 * T, 52, 42, tw);
  ctx.fillStyle = tw ? "#e8cda0" : SAND; ctx.beginPath(); ctx.moveTo(x0, 9 * T); ctx.lineTo(x0, 8.88 * T); ctx.bezierCurveTo(X(9), 8.5 * T, X(14), 8.7 * T, X(20), 8.6 * T); ctx.bezierCurveTo(X(30), 8.45 * T, X(36), 8.7 * T, X(42), 8.8 * T); ctx.lineTo(X(42), 9 * T); ctx.fill();
  for (const [c, y, rx, ry] of [[3.4, 8.82, 44, 60], [30.8, 8.84, 82, 84], [38.6, 8.88, 42, 38], [16.8, 8.86, 30, 24]]) boulder(ctx, X(c), y * T, rx, ry, tw);
  penguin(ctx, X(30.2), 6.24 * T, 0.95, sway(1)); // one on lookout
  for (const [c, y, s, k] of [[11.4, 8.85, 1, 0], [12.7, 8.92, -0.95, 2], [20.3, 8.8, 1, 3], [21.9, 8.9, 1.05, 4], [23.1, 8.84, -0.9, 5], [25.7, 8.9, 1, 1.5], [36.6, 8.92, 1, 2.5]]) penguin(ctx, X(c), y * T, s, sway(k));
}

// ---- tiles
function posts(ctx, w, c, r, x, y, color, wide) { // a platform's legs, one at each end
  for (const [side, px] of [[-1, x + 4], [1, x + T - 4]]) if (tile(w, c + side, r) !== "=") {
    let g = r + 1; while (g < ROWS && tile(w, c, g) !== "#") g++;
    if (g < ROWS) line(ctx, px, y + 4, px, g * T, color, wide);
  }
}
function vine(ctx, w, c, r, x, y) { // a pergola on whitewashed posts, a grapevine grown over its beams
  posts(ctx, w, c, r, x, y, "#efe6d8", 5);
  for (const [dx, k] of [[5, 0], [15, 1], [26, 2]]) ell(ctx, x + dx, y + 8 + hash(c * 5 + k) * 3, 6.5, 4.2, k % 2 ? "#8fae7d" : "#7c9d6e", false);
  if (hash(c * 11) > 0.6) for (const [dx, dy] of [[-2, 0], [2, 0], [0, 3.5]]) ell(ctx, x + 18 + dx, y + 14 + dy, 2.2, 2.2, "#8d7696", false);
  ctx.fillStyle = "#a07b5c"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#d2ae8a"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "#7f5f48"; for (const dx of [6, 22]) ctx.fillRect(x + dx, y + 2.5, 3, 4.5);
}
function tent(ctx, w, c, r, x, y, main, dark) { // a stretch tent: taut canvas, pulled down at its corners
  posts(ctx, w, c, r, x, y, "#8b7a6c", 2.5);
  const l = tile(w, c - 1, r) !== "=", e = tile(w, c + 1, r) !== "=";
  ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + T + 0.5, y); ctx.lineTo(x + T + 0.5, y + (e ? 20 : 8)); ctx.quadraticCurveTo(x + 16, y + 8, x, y + (l ? 20 : 8)); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(x, y + 6, T, 1.5); ctx.fillStyle = WHITE; ctx.fillRect(x, y, T, 2.5);
}
function lookout(ctx, w, c, r, x, y) { // the boardwalk's viewing deck, a rail behind the cats
  posts(ctx, w, c, r, x, y, "#94765b", 4);
  line(ctx, x, y - 11, x + T, y - 11, "rgba(148,118,91,.7)", 1.8); line(ctx, x + 16, y - 11, x + 16, y, "rgba(148,118,91,.7)", 1.4);
  ctx.fillStyle = TIMBER; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#dcc3a4"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "#866a51"; ctx.fillRect(x, y + 7, T, 2.5);
}
function chimney(ctx, x, y) { // whitewashed, with a moulded cap
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 6, y + T], [x + 6, y + 10], [x + 26, y + 10], [x + 26, y + T]], "#f3ebdd"); ctx.fillStyle = "rgba(90,70,70,.14)"; ctx.fillRect(x + 20, y + 11, 5, T - 11);
  poly(ctx, [[x + 3, y + 10], [x + 3, y + 5], [x + 29, y + 5], [x + 29, y + 10]], WHITE); poly(ctx, [[x + 9, y + 5], [x + 10, y], [x + 22, y], [x + 23, y + 5]], "#c98570");
}
function crates(ctx, x, y) { // plastic fish crates, stacked
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [dy, dx, fill] of [[21, 0, "#7d9fb2"], [10.5, 2, "#e0b777"], [0, -1, "#7d9fb2"]]) { poly(ctx, [[x + 2 + dx, y + dy], [x + 30 + dx, y + dy], [x + 28 + dx, y + dy + 10.5], [x + 4 + dx, y + dy + 10.5]], fill); ctx.fillStyle = "rgba(50,50,70,.3)"; for (let k = 0; k < 3; k++) ctx.fillRect(x + 7 + dx + k * 7, y + dy + 4.5, 4, 2.5); }
}
function coolBox(ctx, x, y) { // a cool box for the beach, its handle up
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 6, y + 14); ctx.lineTo(x + 8, y + 2); ctx.lineTo(x + 24, y + 2); ctx.lineTo(x + 26, y + 14); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = WHITE; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 2, y + 15], [x + 30, y + 15], [x + 28, y + T], [x + 4, y + T]], "#7fa8b8"); poly(ctx, [[x, y + 9], [x + T, y + 9], [x + T, y + 16], [x, y + 16]], WHITE);
}
function rock(ctx, x, y) { // a granite boulder, a smaller one against it
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 4, y + T); ctx.bezierCurveTo(x - 5, y + 24, x - 2, y + 7, x + 9, y + 1); ctx.bezierCurveTo(x + 20, y - 3, x + 31, y + 6, x + 32, y + 18); ctx.quadraticCurveTo(x + 32, y + 28, x + 28, y + T); ctx.closePath(); ctx.fillStyle = "#b0a297"; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.ellipse(x + 13, y + 8, 8, 4, -0.35, 0, 7); ctx.fill(); line(ctx, x + 22, y + 7, x + 18, y + 17, "rgba(60,44,50,.3)", 1.3);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 15, y + T); ctx.bezierCurveTo(x + 14, y + 22, x + 22, y + 18, x + 28, y + 20); ctx.bezierCurveTo(x + 36, y + 22, x + 35, y + 29, x + 34, y + T); ctx.closePath(); ctx.fillStyle = "#c9bcae"; ctx.fill(); ctx.stroke();
}
function quay(ctx, w, x, y, r, lc) { // the old harbour wall: long blocks of slate-grey stone, the tide at its foot
  ctx.fillStyle = w.twist ? "#ad9d92" : "#aba7a2"; ctx.fillRect(x, y, T + 0.6, T + 0.6); ctx.fillStyle = "rgba(60,54,64,.14)"; ctx.fillRect(x, y + 15, T, 1.5); ctx.fillRect(x, y + T - 1.5, T, 1.5); ctx.fillRect(x + ((lc + r) % 2 ? 6 : 22), y, 1.5, 15); if ((lc + r) % 2) ctx.fillRect(x + 24, y + 16, 1.5, 15);
  if (r === 9) { ctx.fillStyle = "#efe7da"; ctx.fillRect(x, y, T + 0.6, 6); ctx.fillStyle = "rgba(60,54,64,.25)"; ctx.fillRect(x, y + 6, T, 2); }
  if (r === 10 && lc % 8 === 3) { ctx.strokeStyle = "#62616a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 16, y + 8, 9, 0, 7); ctx.stroke(); line(ctx, x + 16, y - 20, x + 16, y - 3, "#d8cbb8", 1.5); } // a tyre hung out as a fender
  if (r === ROWS - 1) { ctx.fillStyle = water(w.twist); ctx.fillRect(x, y + 18, T + 0.6, 14); ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(x, y + 18, T, 1.5); }
}
function promenade(ctx, w, x, y, r, lc) { // a low sea wall, pale plaster panels under a coping
  ctx.fillStyle = w.twist ? "#e2c7a2" : "#e0d3bd"; ctx.fillRect(x, y, T + 0.6, T + 0.6);
  if (r === 9) { ctx.fillStyle = WHITE; ctx.fillRect(x, y, T + 0.6, 7); ctx.fillStyle = "rgba(90,70,60,.22)"; ctx.fillRect(x, y + 7, T, 2); }
  if (lc % 4 === 0) { ctx.fillStyle = "rgba(90,70,60,.14)"; ctx.fillRect(x, y + (r === 9 ? 9 : 0), 2, T); }
  if (r === ROWS - 1) { ctx.fillStyle = w.twist ? "#d3b086" : "#d2bf9d"; ctx.fillRect(x, y + 12, T + 0.6, 20); }
}
function boardwalk(ctx, w, x, y, r, lc) { // planks on short piles over the sand
  ctx.fillStyle = w.twist ? "#e0c496" : "#e3d2b0"; ctx.fillRect(x, y, T + 0.6, T + 0.6);
  if (r > 9 && lc % 4 === 1) { ctx.fillStyle = "#a58a6e"; ctx.fillRect(x + 11, y, 9, r === 10 ? T + 1 : 14); ctx.fillStyle = "rgba(80,60,50,.14)"; if (r === ROWS - 1) ctx.fillRect(x + 4, y + 14, 26, 3); }
  if (r === 9) { ctx.fillStyle = "rgba(80,60,50,.2)"; ctx.fillRect(x, y + 18, T + 0.6, 7); ctx.fillStyle = "#94765b"; ctx.fillRect(x, y + 9, T + 0.6, 9); ctx.fillStyle = "#c4a481"; ctx.fillRect(x, y, T + 0.6, 9); ctx.fillStyle = "#e6d1b3"; ctx.fillRect(x, y, T + 0.6, 3); ctx.fillStyle = "rgba(90,66,48,.4)"; for (const dx of [0, 16]) ctx.fillRect(x + dx, y + 1, 1.5, 8); }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const place = [FRONT, BEACH, ROCKS].find((d) => on(d, lc));
  if (ch === "=") return place === FRONT ? tent(ctx, w, c, r, x, y, "#8aa9b8", "#6b8a9a") : place === BEACH ? tent(ctx, w, c, r, x, y, "#8fb5b3", "#6c9492") : place ? lookout(ctx, w, c, r, x, y) : vine(ctx, w, c, r, x, y);
  if (ch === "B") return (place === FRONT ? crates : place === BEACH ? coolBox : place ? rock : chimney)(ctx, x, y);
  if (ch === "#" && place) (place === FRONT ? quay : place === BEACH ? promenade : boardwalk)(ctx, w, x, y, r, lc); // the houses are drawn whole
}

const petal = (ctx, len, wd) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wd, -len * 0.35, -wd, -len * 0.7, 0, -len); ctx.bezierCurveTo(wd, -len * 0.7, wd, -len * 0.35, 0, 0); };
function protea(ctx, x, y, s, turn) { // a king protea from the side: a goblet of pointed pink bracts round a big downy dome
  const bracts = (n, spread, len, wd, fill, edge) => { for (let k = 0; k < n; k++) { const q = Math.abs(k - (n - 1) / 2) * 2; ctx.save(); ctx.rotate(((k / (n - 1)) * 2 - 1) * spread); petal(ctx, len - q * 0.35, wd); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); } };
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(turn); ctx.translate(0, 13); ctx.lineJoin = "round";
  ctx.fillStyle = "#7d9f73"; ctx.fillRect(-2, -2, 4, 9);
  bracts(11, 1.12, 32, 4.4, "#d9708f", "#a84766");
  ctx.beginPath(); ctx.moveTo(-8, -6); ctx.bezierCurveTo(-13, -20, -6, -27, 0, -28); ctx.bezierCurveTo(6, -27, 13, -20, 8, -6); ctx.closePath(); ctx.fillStyle = "#fdf1e6"; ctx.fill(); ctx.strokeStyle = "#d3a9a6"; ctx.lineWidth = 1; ctx.stroke();
  for (const d of [-4, 0, 4]) line(ctx, d, -12, d * 0.6, -22, "#ecc9c2", 1);
  bracts(7, 0.95, 19, 3.8, "#f2a6b7", "#c25f7d");
  ctx.restore();
}

export const CAPETOWN = {
  ...rows,
  decos: [...rows.decos, { kind: "tower", c: TOWER, cols: 1 }, ...GAPS, ...HOUSES], // "tower" draws nothing: it centres the home-screen card on the Clock Tower
  id: "capetown",
  blurb: "Table Mountain, the Bo-Kaap and the penguins at Boulders",
  cover: "tower", // the landmark the home screen shows
  twist: "☁️ The tablecloth is pouring over Table Mountain!", // what the race says when lap 2 begins
  stars: 33,
  fish: 3900,
  powers: {
    sits: ["Safari Jeep", "🚙", "An open safari jeep: climb in, and it rams the cat just ahead."],
    milk: ["Rooibos Tea", "🍵", "A 1.5 s trail of spilled rooibos tea that slows the cats behind."],
    pigeon: ["Sunbird", "🐦", "A malachite sunbird flies you over everything for 2 s."],
    catnip: ["Protea Petals", "💐", "A whirl of pink proteas that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, FAR), tw = w.twist;
      if (tw) { g.addColorStop(0, "#8fa9c0"); g.addColorStop(0.5, "#e6cfae"); g.addColorStop(1, "#fbdc9c"); }
      else { g.addColorStop(0, "#93c1da"); g.addColorStop(0.6, "#c9e0e6"); g.addColorStop(1, "#f1ebdc"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ell(ctx, viewW * 0.86, (tw ? 2.6 : 0.9) * T, 24, 24, tw ? "rgba(255,236,186,.9)" : "rgba(255,252,236,.85)", false);
      falseBay(ctx, camX, viewW, tw);
      // The one Table Mountain stays behind the city all lap, sliding slowly by; it fades out at False Bay, where it would wrap round.
      const mid = (((camX + viewW / 2 - (BAY * T + w.W / 2)) % w.W) + w.W * 1.5) % w.W - w.W / 2; // from the point opposite the bay, the short way round
      ctx.globalAlpha = Math.max(0, Math.min(1, (w.W / 2 - Math.abs(mid)) / T / 12 - 3.2));
      if (ctx.globalAlpha > 0) {
        const cx = viewW / 2 - 10 - mid * 0.07;
        mountain(ctx, cx, tw); if (tw) tablecloth(ctx, cx, now ?? 0);
        city(ctx, camX, viewW, 0.12, 34, 40, tw ? "#dcc0a0" : "#d3d2c8"); city(ctx, camX, viewW, 0.2, 52, 20, tw ? "#cfab90" : "#c6beb3");
      }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "house") house(ctx, x0, d, w.twist);
      if (d.kind === "lane") lane(ctx, x0, d.cols * T, w.twist);
      if (d.kind === "berth") berth(ctx, x0, d.cols * T, now, w.twist);
      if (d.kind === "waterfront") waterfront(ctx, x0, now, w.twist);
      if (d.kind === "beach") beach(ctx, x0, now, w.twist);
      if (d.kind === "boulders") boulders(ctx, x0, now, w.twist);
    },
    tile: drawTile,
    column() {}, // the bouncy things in the gaps are drawn whole, as decos
    // Power-up reskins: the same rules, Cape Town's look and sound.
    ents: {
      milk(ctx, e) { // rooibos: clear red-brown tea, a slice of lemon in it
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.8, "#8f3517", false); ell(ctx, e.x + 13, e.y + 3.4, 14.5, 3.3, "#c4592a", false); ell(ctx, e.x + 7, e.y + 2.6, 4.5, 1.1, "#f0a56a", false);
        ell(ctx, e.x + 20, e.y + 1.5, 6, 3.1, "#e8b62f", false); ell(ctx, e.x + 20, e.y + 1.2, 4.7, 2.2, "#fff0a6", false); ctx.strokeStyle = "#e8b62f"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(e.x + 15.5, e.y + 1.2); ctx.lineTo(e.x + 24.5, e.y + 1.2); ctx.moveTo(e.x + 17.5, e.y - 0.5); ctx.lineTo(e.x + 22.5, e.y + 2.9); ctx.moveTo(e.x + 22.5, e.y - 0.5); ctx.lineTo(e.x + 17.5, e.y + 2.9); ctx.stroke();
        ctx.restore();
      },
      catnip(ctx, e, now) { // big protea heads wheeling round, loose bracts between them
        ctx.save(); ctx.globalAlpha = Math.min(0.3, e.ttl * 0.3); ell(ctx, e.x, e.y, e.rad * 0.85, e.rad * 0.56, "#f6cfd6", false);
        ctx.globalAlpha = Math.min(1, e.ttl * 0.6);
        for (let k = 0; k < 9; k++) { const a = -now / 800 + k * 0.7, rr = e.rad * (0.3 + (k % 3) * 0.25); ctx.save(); ctx.translate(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.62); ctx.rotate(a * 2); petal(ctx, 13, 3.2); ctx.fillStyle = k % 2 ? "#f0a3b4" : "#d9708f"; ctx.fill(); ctx.restore(); }
        for (let k = 0; k < 6; k++) { const a = now / 1100 + (k * Math.PI) / 3, rr = e.rad * (k % 2 ? 0.7 : 0.36); protea(ctx, e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.62, k % 2 ? 1 : 1.12, Math.sin(now / 700 + k * 2) * 0.4); }
        ctx.restore();
      },
    },
    ride(ctx, run) { // an open game-drive jeep: khaki, a raised bench behind the cat, the windscreen up, a spare wheel and a bull bar
      const KHAKI = "#b3a56f", DARK = "#857a4e"; ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.roundRect(-30, -31, 6, 15, 2.5); ctx.fillStyle = "#8a5f43"; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-29, -20, 15, 6, 2.5); ctx.fill(); ctx.stroke(); // the bench
      ctx.beginPath(); ctx.moveTo(15, -16); ctx.lineTo(19, -31); ctx.lineTo(22, -31); ctx.lineTo(19, -16); ctx.closePath(); ctx.fillStyle = "rgba(190,222,232,.75)"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-31, -5); ctx.lineTo(-31, -17); ctx.lineTo(-10, -17); ctx.lineTo(-7, -13); ctx.lineTo(9, -13); ctx.lineTo(12, -17.5); ctx.lineTo(33, -16.5); ctx.quadraticCurveTo(36, -16, 36, -12); ctx.lineTo(36, -5); ctx.closePath(); ctx.fillStyle = KHAKI; ctx.fill(); ctx.stroke();
      ctx.fillStyle = DARK; ctx.fillRect(-30, -8, 65, 2.5); ctx.fillStyle = "#d8cd9c"; ctx.fillRect(14, -15.5, 19, 1.8); line(ctx, 12, -16, 12, -8, DARK, 1.2); line(ctx, -9, -15, -9, -8, DARK, 1.2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ell(ctx, -33, -13, 3.2, 6, "#3a3a44"); ell(ctx, -33, -13, 1.1, 2.5, "#c9c4b0", false); // the spare
      ell(ctx, 33.5, -11.5, 2.6, 2.6, "#fff3bd"); line(ctx, 39.5, -15, 39.5, -3, OUT, 3.4); line(ctx, 36, -5, 39.5, -5, OUT, 3); line(ctx, 39.5, -14, 39.5, -4, "#c3c7c9", 1.4);
      for (const wx of [-19, 23]) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(wx, -5, 7.8, Math.PI, 0); ctx.fillStyle = DARK; ctx.fill(); ell(ctx, wx, -4.5, 6, 6, "#3a3a44"); ell(ctx, wx, -4.5, 2.8, 2.8, "#d8cd9c", false); line(ctx, wx, -4.5, wx + Math.cos(run) * 5, -4.5 + Math.sin(run) * 5, "#8a8a92", 1.1); }
    },
    fly(ctx, x, y, t) { // a malachite sunbird: metallic green, a long down-curved bill, two long streamers in its tail
      const f = Math.sin(t * 16), GREEN = "#1fa36b", BRIGHT = "#5fdc8f", TEAL = "#157a72", WING = "#2d4450";
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round"; ctx.lineCap = "round";
      const wing = (dx, fill, sheen) => { const up = -16 - f * 13; ctx.beginPath(); ctx.moveTo(8 + dx, -4); ctx.quadraticCurveTo(6 + dx, up - 6, -12 + dx, up - 10); ctx.quadraticCurveTo(-27 + dx, up - 9, -31 + dx, up - 3); ctx.lineTo(-22 + dx, up + 1); ctx.lineTo(-25 + dx, up + 6); ctx.lineTo(-15 + dx, up + 7); ctx.quadraticCurveTo(-12 + dx, -4, -7 + dx, 0); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6 + dx, -4); ctx.quadraticCurveTo(3 + dx, up * 0.7, -8 + dx, up - 3); ctx.quadraticCurveTo(-7 + dx, up * 0.4, -3 + dx, -3); ctx.closePath(); ctx.fillStyle = sheen; ctx.fill(); };
      wing(6, "#24363f", TEAL);
      for (const [dy, len] of [[3, 0], [-1, 5]]) for (const [c, wd] of [[OUT, 3.6], [TEAL, 1.6]]) { ctx.beginPath(); ctx.moveTo(-14, 1); ctx.quadraticCurveTo(-30, 2 + dy, -48 - len, 8 + dy * 2 + f * 2); ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; poly(ctx, [[-10, -4], [-26, 0], [-25, 6], [-9, 6]], TEAL);
      for (const lx of [-3, 6]) line(ctx, lx, 6, lx + 1, 13, OUT, 2.2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-6, -8, 7, -8); ctx.quadraticCurveTo(18, -6, 16, 2); ctx.quadraticCurveTo(8, 11, -4, 8); ctx.closePath(); ctx.fillStyle = GREEN; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(6, 4, 8, 2.2, -0.15, 0, 7); ctx.fillStyle = BRIGHT; ctx.fill();
      ctx.beginPath(); ctx.moveTo(23, -13); ctx.quadraticCurveTo(38, -15, 44, -3); ctx.quadraticCurveTo(36, -10.5, 23, -8.5); ctx.closePath(); ctx.fillStyle = "#2b2b36"; ctx.fill(); ctx.stroke(); // the bill
      ell(ctx, 17, -10, 8.2, 7.8, GREEN); ctx.beginPath(); ctx.ellipse(16, -14, 5, 2.4, -0.2, 0, 7); ctx.fillStyle = BRIGHT; ctx.fill();
      ell(ctx, 19.5, -10.5, 2.3, 2.6, OUT, false); ell(ctx, 20.3, -11.5, 0.9, 0.9, "#fff", false);
      wing(0, WING, GREEN); ell(ctx, 6.5, -3, 3.2, 2.3, "#ffd84a"); // the yellow tuft at its shoulder
      ctx.restore();
    },
    fx: {
      milk: ["#b04a20", "#e08a50"],
      catnip: ["#d9708f", "#f0a3b4", "#fbeee4"],
      pigeon: ["#1fa36b", "#5fdc8f", "#157a72"],
      sits: "LEKKER!", // "great!", as Capetonians say
    },
    sounds: { sits: "honk", slow: "slurp" },
  },
};
