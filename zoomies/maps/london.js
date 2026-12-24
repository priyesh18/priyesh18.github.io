// London: brick terraces with chimney pots, a row of parked double-deckers to run along, the Elizabeth Tower and the
// London Eye across the Thames, and Tower Bridge with its high walkways. Lap 1 is a pale morning; from lap 2 it rains
// lightly. A map is its track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("London",
  seg(sky(5) + `
.............???..............
...........=======............
..............................
......B.................B.....
##############################
##############################
##############################`, "start"),

  seg(sky(5) + `
..................??..........
..............................
...............########.......
.......B.......########.......
##########...##############...
##########...##############...
##########...##############...`),

  // The bus stop, at street level: up on the shelter, then along the roofs of three parked double-deckers;
  // a planter between them is the step back up for a cat that falls
  seg(sky(4, 40) + `
...........??................??.........
....................fff.................
.........#######..#######..#######......
..=====..#######..#######..#######......
.........#######BB#######BB#######...B..
########################################
########################################
########################################`, "buses"),

  seg(sky(5) + `
......??.............??.......
....=======.......=======.....
..............................
..............B...............
#######...##########...#######
#######...##########...#######
#######...##########...#######`),

  // The embankment: the Palace of Westminster and the Elizabeth Tower across the river
  seg(sky(5, 44) + `
........???...................fff...........
......=======...............=======.........
............................................
..B..............B.......................B..
############################################
############################################
############################################`, "westminster"),

  seg(sky(5) + `
.............??...............
..............................
..........########............
..........########........B...
#####...#############...######
#####...#############...######
#####...#############...######`),

  // Tower Bridge: along the road deck and over the gap between the bascules, or up by the towers' balconies to the
  // high walkway. The solid rows under the deck are only drawn as river, piers and bascules: they keep the gap a pit.
  seg(sky(3, 48) + `
....................??...fff....................
..................EEEEEEEEEEEE..................
................................................
.............EEEEEE..........EEEEEE.............
.......??.............................??........
....B......................................B....
#######################..#######################
#######################..#######################
#######################..#######################`, "bridge"),

  seg(sky(5) + `
........??....................
......======........======....
..............................
..B..............B............
############...###############
############...###############
############...###############`),

  // The London Eye across the river; a trip boat waits at the gap in the embankment
  seg(sky(5, 36) + `
.....???............................
...=======..........................
................................??..
............B.......................
##########################...#######
##########################...#######
##########################...#######`, "eye"),

  seg(sky(5) + `
...............??.............
..............................
............#######...........
....B.......#######......B....
#######...####################
#######...####################
#######...####################`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const BUSES = at("buses"), WEST = at("westminster"), BRIDGE = at("bridge"), EYE = at("eye");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const BANK = 8.2 * T, STREET = 9 * T; // the far bank of the Thames, and the level the cats run on

const STONE = "#d6c6a1", STONE_DARK = "#b5a37e", SLATE = "#6d7986", GLASS = "#66737f"; // Westminster's limestone, muted
const BLUE = "#6ba3c8", BLUE_DARK = "#4a7fa5", WHITE = "#f3f5f4";
const WATER = "#8aa6b5", WATER_WET = "#8b9ba6";

// ---- sky: a soft pale morning; from lap 2 pearl grey and light rain
function skyline(ctx, camX, viewW, para, step, base, color) { // low terraces, chimneys, a church spire now and then
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 34 + hash(k * 7 + step) * 48, x = k * step - off, wd = step * (0.75 + hash(k) * 0.27), top = base - h;
    ctx.fillRect(x, top, wd, h + 400);
    if (hash(k * 3 + step) > 0.86) { // a steeple
      ctx.fillRect(x + wd / 2 - 7, top - 26, 14, 26);
      ctx.beginPath(); ctx.moveTo(x + wd / 2 - 7, top - 26); ctx.lineTo(x + wd / 2, top - 62); ctx.lineTo(x + wd / 2 + 7, top - 26); ctx.fill();
    } else { // a pitched roof with a chimney at each end
      ctx.beginPath(); ctx.moveTo(x - 2, top); ctx.lineTo(x + 10, top - 13); ctx.lineTo(x + wd - 10, top - 13); ctx.lineTo(x + wd + 2, top); ctx.fill();
      ctx.fillRect(x + 10, top - 22, 9, 14); ctx.fillRect(x + wd - 19, top - 22, 9, 14);
    }
  }
}
function stPauls(ctx, cx, base, c1, c2) { // St Paul's, across the road from the bus stop, clear of the other landmarks: twin west towers, the colonnaded drum, the ribbed dome, lantern and cross
  ctx.fillStyle = c1;
  ctx.fillRect(cx - 88, base - 62, 176, STREET - base + 62);
  for (const s of [-1, 1]) { // a west tower
    const x = cx + s * 72;
    ctx.fillRect(x - 13, base - 92, 26, 34); ctx.fillRect(x - 9, base - 106, 18, 16);
    ctx.beginPath(); ctx.moveTo(x - 9, base - 106); ctx.quadraticCurveTo(x - 7, base - 118, x, base - 128); ctx.quadraticCurveTo(x + 7, base - 118, x + 9, base - 106); ctx.fill();
  }
  ctx.fillRect(cx - 40, base - 78, 80, 18);
  ctx.fillRect(cx - 36, base - 108, 72, 32); // the drum
  ctx.fillRect(cx - 40, base - 111, 80, 5);
  ctx.fillRect(cx - 32, base - 122, 64, 12);
  ctx.beginPath(); ctx.moveTo(cx - 32, base - 121); ctx.bezierCurveTo(cx - 32, base - 152, cx - 14, base - 168, cx, base - 169); ctx.bezierCurveTo(cx + 14, base - 168, cx + 32, base - 152, cx + 32, base - 121); ctx.fill();
  ctx.fillRect(cx - 6, base - 186, 12, 19); ctx.fillRect(cx - 4, base - 193, 8, 8);
  ctx.fillRect(cx - 1, base - 208, 2, 16); ctx.fillRect(cx - 4, base - 204, 8, 2);
  ctx.strokeStyle = c2; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let k = -5; k <= 5; k++) { ctx.moveTo(cx + k * 6.4, base - 80); ctx.lineTo(cx + k * 6.4, base - 105); }
  for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) { ctx.moveTo(cx + f * 32, base - 121); ctx.quadraticCurveTo(cx + f * 30, base - 150, cx + f * 6, base - 167); }
  for (let k = -8; k <= 8; k++) { ctx.moveTo(cx + k * 10, base - 52); ctx.lineTo(cx + k * 10, base - 14); }
  ctx.moveTo(cx - 88, base - 58); ctx.lineTo(cx + 88, base - 58);
  ctx.stroke();
}
function rain(ctx, viewW, viewTop, viewH, now) { // thin and sparse, behind the track
  ctx.strokeStyle = "rgba(247,250,252,.6)"; ctx.lineWidth = 1.1; ctx.beginPath();
  for (let k = 0; k < 55; k++) {
    const x = (hash(k) * viewW * 1.2 + now * 0.03 * (1 + hash(k * 3))) % (viewW * 1.2) - viewW * 0.1, y = viewTop + ((hash(k * 7) * viewH + now * 0.4) % viewH);
    ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12);
  }
  ctx.stroke();
}

// ---- the river bank: scenery behind street-level track
function plane(ctx, x, s = 1) { // a London plane tree
  line(ctx, x, STREET, x, STREET - 34 * s, "#7d7060", 5 * s);
  for (const [dx, dy, r] of [[-15, 42, 17], [14, 44, 18], [0, 60, 20]]) ell(ctx, x + dx * s, STREET - dy * s, r * s, r * 0.85 * s, "#8a9f7c", false);
}
function river(ctx, w, x0, cols, now) { // the Thames, our embankment's parapet and lamps, a tree closing each end
  const wd = cols * T;
  ctx.fillStyle = w.twist ? WATER_WET : WATER; ctx.fillRect(x0, BANK, wd, STREET - BANK);
  ctx.fillStyle = "rgba(255,255,255,.3)"; for (let k = 0; k < 9; k++) ctx.fillRect(x0 + 8 + ((k * 157 + now / 40) % (wd - 40)), BANK + 5 + (k % 3) * 4, 24, 1.5);
}
function parapet(ctx, x0, cols, gap) {
  for (let c = 0; c < cols; c += 1) {
    if (gap && c >= gap[0] && c < gap[1]) continue;
    ctx.fillStyle = "#b9b4a8"; ctx.fillRect(x0 + c * T, STREET - 9, T, 9);
    ctx.fillStyle = "#cbc6ba"; ctx.fillRect(x0 + c * T, STREET - 11, T, 3);
  }
}
function farTrees(ctx, xa, xb) { // the trees along the far bank
  ctx.fillStyle = "#9aab93"; ctx.beginPath();
  for (let x = xa, k = 0; x < xb; x += 24, k++) { ctx.moveTo(x, BANK - 14); ctx.ellipse(x, BANK - 12 - hash(k) * 6, 17, 15, 0, 0, 7); }
  ctx.fill(); ctx.fillRect(xa, BANK - 10, xb - xa, 10);
}
function lamp(ctx, x) { // a cast-iron embankment lamp with its globe
  ctx.fillStyle = "#4a525c"; ctx.fillRect(x - 5, STREET - 15, 10, 15); ctx.fillRect(x - 1.5, STREET - 56, 3, 44); ctx.fillRect(x - 5, STREET - 57, 10, 2.5);
  ctx.strokeStyle = "#4a525c"; ctx.lineWidth = 1; ell(ctx, x, STREET - 63, 6, 6.5, "#f4efdf"); ctx.fillStyle = "#4a525c"; ctx.fillRect(x - 2, STREET - 73, 4, 4);
}
const spike = (ctx, x, y, half, h, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - half, y); ctx.lineTo(x, y - h); ctx.lineTo(x + half, y); ctx.fill(); };

function palace(ctx, xa, xb) { // the river front: bays of tall windows between buttresses, pinnacles, a steep slate roof
  const top = BANK - 66;
  ctx.fillStyle = SLATE; ctx.beginPath(); ctx.moveTo(xa, top); ctx.lineTo(xa + 12, top - 16); ctx.lineTo(xb - 12, top - 16); ctx.lineTo(xb, top); ctx.fill();
  // the Central Tower's spire, behind the roof
  const mx = xa + (xb - xa) * 0.5;
  ctx.fillStyle = STONE_DARK; ctx.fillRect(mx - 15, top - 46, 30, 32); spike(ctx, mx, top - 46, 13, 58, STONE_DARK);
  for (const s of [-15, 15]) spike(ctx, mx + s, top - 40, 4, 22, STONE_DARK);
  ctx.fillStyle = GLASS; for (const s of [-8, 0, 8]) ctx.fillRect(mx + s - 1.5, top - 40, 3, 20);
  // Victoria Tower, at the far end: square and massive, four corner turrets, a flagpole
  const vx = xa + 30, vt = BANK - 196;
  ctx.fillStyle = STONE; ctx.fillRect(vx - 32, vt, 64, BANK - vt);
  ctx.fillStyle = STONE_DARK; for (const y of [vt, vt + 48, vt + 96]) ctx.fillRect(vx - 32, y, 64, 3);
  ctx.fillStyle = GLASS; for (const y of [vt + 10, vt + 58]) for (const s of [-15, 0, 15]) { ctx.fillRect(vx + s - 4, y + 5, 8, 27); spike(ctx, vx + s, y + 5.5, 4, 6, GLASS); }
  for (const s of [-30, 30]) { ctx.fillStyle = STONE_DARK; ctx.fillRect(vx + s - 5, vt - 16, 10, BANK - vt + 16); spike(ctx, vx + s, vt - 16, 6, 18, SLATE); }
  spike(ctx, vx, vt, 20, 14, SLATE); line(ctx, vx, vt - 12, vx, vt - 44, "#7d7060", 1.5);
  // the long front
  ctx.fillStyle = STONE; ctx.fillRect(xa + 62, top, xb - xa - 62, BANK - top);
  ctx.fillStyle = STONE_DARK; ctx.fillRect(xa + 62, top + 30, xb - xa - 62, 2.5); ctx.fillRect(xa + 62, BANK - 7, xb - xa - 62, 7);
  for (let x = xa + 70; x < xb - 4; x += 23) {
    ctx.fillStyle = STONE_DARK; ctx.fillRect(x - 2, top - 7, 4, BANK - top + 7); spike(ctx, x, top - 7, 3, 12, STONE_DARK);
    if (x + 23 < xb) { ctx.fillStyle = GLASS; ctx.fillRect(x + 6, top + 8, 4, 18); ctx.fillRect(x + 13, top + 8, 4, 18); ctx.fillRect(x + 6, top + 38, 4, 16); ctx.fillRect(x + 13, top + 38, 4, 16); }
  }
}
function elizabethTower(ctx, cx) { // Big Ben's tower: the panelled shaft, the clock stage, the belfry, the two-stage iron roof
  const y = (m) => BANK - m * 2.9, gold = "#c9a552"; // 96 m tall
  const box = (m0, m1, half, color) => { ctx.fillStyle = color; ctx.fillRect(cx - half, y(m1), half * 2, y(m0) - y(m1)); };
  box(0, 50, 23, STONE);
  ctx.fillStyle = STONE_DARK; for (const s of [-23, 18]) ctx.fillRect(cx + s, y(50), 5, 50 * 2.9); // corner buttresses
  ctx.fillStyle = "#c2b18b"; for (const s of [-9.5, 6.5]) ctx.fillRect(cx + s, y(49), 3, 47 * 2.9);
  for (const m of [6, 15, 24, 33, 42]) { ctx.fillStyle = STONE_DARK; ctx.fillRect(cx - 23, y(m), 46, 2); ctx.fillStyle = GLASS; for (const s of [-14, 0, 14]) ctx.fillRect(cx + s - 1.5, y(m + 6.4), 3, 14); }
  box(50, 52, 28, STONE_DARK); box(52, 65, 26, STONE); // the clock stage, a little wider than the shaft
  ctx.fillStyle = gold; ctx.fillRect(cx - 19, y(58.5) - 19, 38, 38);
  ctx.fillStyle = "#4f5a66"; ctx.fillRect(cx - 17, y(58.5) - 17, 34, 34);
  ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ell(ctx, cx, y(58.5), 16, 16, "#fbf8ec");
  ctx.strokeStyle = "#3a4450"; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; ctx.moveTo(cx + Math.cos(a) * 12, y(58.5) + Math.sin(a) * 12); ctx.lineTo(cx + Math.cos(a) * 14.5, y(58.5) + Math.sin(a) * 14.5); }
  ctx.stroke();
  line(ctx, cx, y(58.5), cx - 7, y(58.5) - 4, "#2c3540", 2.4); line(ctx, cx, y(58.5), cx + 6, y(58.5) - 11, "#2c3540", 1.8); // ten past ten
  box(65, 66.2, 28, STONE_DARK); box(66.2, 71, 23, STONE); // the belfry's arcade
  ctx.fillStyle = "#59646f"; for (let k = -3; k <= 3; k++) ctx.fillRect(cx + k * 6 - 1.8, y(70.3), 3.6, 11);
  for (const s of [-24, 24]) { ctx.fillStyle = STONE_DARK; ctx.fillRect(cx + s - 2.5, y(71), 5, 17); spike(ctx, cx + s, y(71), 3.5, 14, STONE_DARK); }
  poly2(ctx, [[cx - 23, y(71)], [cx - 11, y(80)], [cx + 11, y(80)], [cx + 23, y(71)]], SLATE);
  ctx.fillStyle = gold; for (const s of [-9, 0, 9]) ctx.fillRect(cx + s - 1.5, y(75), 3, 4);
  box(80, 80.8, 13, gold); box(80.8, 84.5, 10, STONE_DARK); // the lantern stage
  ctx.fillStyle = "#59646f"; for (const s of [-6, 0, 6]) ctx.fillRect(cx + s - 1.3, y(84.2), 2.6, 9);
  poly2(ctx, [[cx - 12, y(84.5)], [cx, y(96)], [cx + 12, y(84.5)]], SLATE);
  line(ctx, cx, y(95), cx, y(98.5), gold, 1.6);
}
const poly2 = (ctx, pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); }; // no outline: scenery stays soft

function londonEye(ctx, cx, now) { // the wheel: a thin double rim, cable spokes, 32 glass capsules outside it, A-frame legs from the hub
  const R = 120, cy = BANK - 14 - R, spin = now / 30000;
  // County Hall behind it: a long low stone front under a steep roof
  ctx.fillStyle = "#c3bba8"; ctx.fillRect(cx - 250, BANK - 44, 500, 44);
  poly2(ctx, [[cx - 254, BANK - 44], [cx - 238, BANK - 62], [cx + 238, BANK - 62], [cx + 254, BANK - 44]], "#a58e7e");
  ctx.fillStyle = "#8f99a1"; for (let x = cx - 240; x < cx + 236; x += 20) { ctx.fillRect(x, BANK - 36, 6, 10); ctx.fillRect(x, BANK - 19, 6, 10); }
  for (const s of [-1, 1]) line(ctx, cx, cy, cx + s * 46, BANK, "#7f909f", 7), line(ctx, cx, cy, cx + s * 46, BANK, "#eef2f4", 4.5);
  ctx.strokeStyle = "rgba(108,126,143,.55)"; ctx.lineWidth = 0.8; ctx.beginPath();
  for (let k = 0; k < 32; k++) { const a = spin + (k * Math.PI) / 16; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 7), cy + Math.sin(a) * (R - 7)); }
  ctx.stroke();
  for (const [r, wd] of [[R, 3], [R - 7, 1.8]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.strokeStyle = "#7f909f"; ctx.lineWidth = wd + 1.6; ctx.stroke(); ctx.strokeStyle = "#f4f7f8"; ctx.lineWidth = wd; ctx.stroke(); }
  ctx.strokeStyle = "#7088a0"; ctx.lineWidth = 1;
  for (let k = 0; k < 32; k++) { const a = spin + (k * Math.PI) / 16; ell(ctx, cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6), 5, 3.6, "#dcebf3"); }
  ctx.strokeStyle = "#7f909f"; ctx.lineWidth = 1.4; ell(ctx, cx, cy, 8, 8, "#eef2f4");
  ctx.fillStyle = "#8f9ba6"; ctx.fillRect(cx - 62, BANK - 5, 124, 5); // the boarding platform
}

// ---- Tower Bridge
function chain(ctx, xa, ya, xb, yb, bow) { // a side span's suspension chain: two curved chords braced together, hangers to the deck
  const P = (t, sag) => [xa + (xb - xa) * t, ya + (yb - ya) * t + 4 * sag * t * (1 - t)], n = Math.round(Math.abs(xb - xa) / 20), pts = [...Array(n + 1).keys()].map((k) => k / n);
  ctx.strokeStyle = WHITE; ctx.lineWidth = 1.6; ctx.beginPath(); // hangers
  for (const t of pts.slice(1)) { const [x, y] = P(t, bow); ctx.moveTo(x, y); ctx.lineTo(x, STREET); }
  ctx.stroke();
  ctx.strokeStyle = WHITE; ctx.lineWidth = 1.5; ctx.beginPath(); // bracing
  pts.forEach((t, k) => { const [x, y] = P(t, k % 2 ? bow : bow * 0.35); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  for (const s of [bow * 0.35, bow]) { ctx.beginPath(); pts.forEach((t, k) => { const [x, y] = P(t, s); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.strokeStyle = BLUE_DARK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.stroke(); }
}
const B_STONE = "#d9cfba", B_DARK = "#b3a88f";
function bridgeWindow(ctx, x, y, wd, h) { ctx.fillStyle = GLASS; ctx.fillRect(x - wd / 2, y, wd, h); spike(ctx, x, y + 0.5, wd / 2, wd * 0.6, GLASS); }
function bridgeTower(ctx, cx) { // Gothic stone: corner turrets, storeys of pointed windows, a gable, the steep slate roof
  const top = 66;
  poly2(ctx, [[cx - 46, top], [cx - 15, 6], [cx + 15, 6], [cx + 46, top]], SLATE); // the roof, its ridge and finial
  ctx.fillStyle = "#c9a552"; ctx.fillRect(cx - 15, 3, 30, 3); spike(ctx, cx, 4, 4, 24, "#c9a552");
  ctx.fillStyle = B_STONE; ctx.fillRect(cx - 50, top, 100, STREET - top);
  poly2(ctx, [[cx - 21, top + 1], [cx, top - 32], [cx + 21, top + 1]], B_STONE); // the gable in front of the roof
  bridgeWindow(ctx, cx, top - 12, 8, 14);
  ctx.fillStyle = B_DARK; for (const y of [top, 122, 186, 240]) ctx.fillRect(cx - 50, y, 100, 4);
  for (const [y, h] of [[86, 26], [146, 26], [216, 20]]) for (const s of [-24, 0, 24]) bridgeWindow(ctx, cx + s, y, 12, h);
  for (const s of [-24, 0, 24]) bridgeWindow(ctx, cx + s, 256, 12, 24);
  for (const s of [-1, 1]) { // the octagonal turrets
    const x = cx + s * 54;
    ctx.fillStyle = B_STONE; ctx.fillRect(x - 10, top - 14, 20, STREET - top + 14);
    ctx.fillStyle = "rgba(120,106,80,.22)"; ctx.fillRect(x + 3, top - 14, 7, STREET - top + 14);
    ctx.fillStyle = B_DARK; for (const y of [top - 16, 122, 186, 240]) ctx.fillRect(x - 12, y, 24, 4);
    spike(ctx, x, top - 16, 11, 34, SLATE); line(ctx, x, top - 48, x, top - 57, "#c9a552", 1.8);
  }
}
function abutment(ctx, cx) { // the smaller gate tower where each side span meets the shore
  ctx.fillStyle = B_STONE; ctx.fillRect(cx - 26, 172, 52, STREET - 172);
  poly2(ctx, [[cx - 22, 172], [cx - 7, 138], [cx + 7, 138], [cx + 22, 172]], SLATE);
  ctx.fillStyle = B_DARK; ctx.fillRect(cx - 28, 170, 56, 4); ctx.fillRect(cx - 26, 226, 52, 3);
  for (const s of [-10, 10]) { bridgeWindow(ctx, cx + s, 192, 9, 22); bridgeWindow(ctx, cx + s, 246, 9, 24); }
  for (const s of [-1, 1]) { ctx.fillStyle = B_STONE; ctx.fillRect(cx + s * 25 - 6, 162, 12, STREET - 162); ctx.fillStyle = B_DARK; ctx.fillRect(cx + s * 25 - 7, 160, 14, 3); spike(ctx, cx + s * 25, 160, 7, 20, SLATE); }
}
function towerBridge(ctx, w, x0, now) { // columns: shore tower 0-1, side span, tower 14-17, walkway 18-29, tower 30-33, side span, shore tower 46-47
  const X = (c) => x0 + c * T, wet = w.twist, floor = ROWS * T;
  ctx.fillStyle = wet ? WATER_WET : WATER; ctx.fillRect(x0, STREET + 16, 48 * T, floor - STREET); // the Thames
  ctx.fillStyle = "rgba(255,255,255,.3)"; for (let k = 0; k < 14; k++) ctx.fillRect(x0 + 6 + ((k * 211 + now / 40) % (48 * T - 40)), STREET + 52 + (k % 4) * 13, 26, 1.5);
  chain(ctx, X(14) + 4, 118, X(5.4), 262, 26); chain(ctx, X(5.4), 262, X(1.7), 176, 10);
  chain(ctx, X(34) - 4, 118, X(42.6), 262, 26); chain(ctx, X(42.6), 262, X(46.3), 176, 10);
  // the high walkway: a blue and white lattice girder between the towers
  const wy = 4 * T;
  ctx.fillStyle = "rgba(214,228,236,.75)"; ctx.fillRect(X(17), wy + 4, 14 * T, 20);
  ctx.strokeStyle = WHITE; ctx.lineWidth = 2; ctx.beginPath();
  for (let c = 17; c < 31; c++) { ctx.moveTo(X(c), wy + 6); ctx.lineTo(X(c + 1), wy + 23); ctx.moveTo(X(c + 1), wy + 6); ctx.lineTo(X(c), wy + 23); }
  ctx.stroke();
  ctx.fillStyle = BLUE_DARK; ctx.fillRect(X(17), wy, 14 * T, 6); ctx.fillRect(X(17), wy + 22, 14 * T, 5);
  ctx.fillStyle = BLUE; ctx.fillRect(X(17), wy + 1.5, 14 * T, 3); ctx.fillRect(X(17), wy + 23, 14 * T, 2.5);
  for (const c of [16, 32]) bridgeTower(ctx, X(c));
  for (const c of [1, 47]) abutment(ctx, X(c));
  for (const c of [13, 29]) { // the towers' balconies, the way up to the walkway
    ctx.fillStyle = "#efe8d8"; ctx.fillRect(X(c), 6 * T, 6 * T, 5); ctx.fillStyle = B_DARK; ctx.fillRect(X(c), 6 * T + 5, 6 * T, 5);
    for (let k = 0; k < 7; k++) poly2(ctx, [[X(c) + 4 + k * 29, 6 * T + 10], [X(c) + 14 + k * 29, 6 * T + 10], [X(c) + 9 + k * 29, 6 * T + 18]], B_DARK); // corbels
  }
  // the piers, then the road deck: level over the side spans, deeper and curved under the bascules
  for (const c of [16, 32]) { ctx.fillStyle = "#b9b09c"; ctx.fillRect(X(c) - 84, STREET + 14, 168, floor); ctx.fillStyle = "#cbc2ae"; ctx.fillRect(X(c) - 90, STREET + 14, 180, 9); ctx.fillStyle = "rgba(0,0,0,.09)"; for (const y of [342, 364, 386]) ctx.fillRect(X(c) - 84, y, 168, 1.5); }
  for (const [a, b] of [[0, 23], [25, 48]]) {
    ctx.fillStyle = BLUE_DARK; ctx.fillRect(X(a), STREET + 7, (b - a) * T, 11);
    ctx.fillStyle = BLUE; ctx.fillRect(X(a), STREET + 8, (b - a) * T, 7);
    ctx.fillStyle = "#e7e3d9"; ctx.fillRect(X(a), STREET, (b - a) * T, 7);
    ctx.fillStyle = WHITE; for (let c = a; c < b; c++) ctx.fillRect(X(c) + 14, STREET + 8, 3, 7);
  }
  for (const s of [-1, 1]) { // a bascule's underside, thinning towards the gap
    ctx.fillStyle = BLUE_DARK; ctx.beginPath(); ctx.moveTo(X(24) + s * 5.3 * T, STREET + 17); ctx.lineTo(X(24) + s * 5.3 * T, STREET + 58); ctx.quadraticCurveTo(X(24) + s * 3 * T, STREET + 24, X(24) + s * T, STREET + 17); ctx.fill();
  }
}
function tripBoat(ctx, x, n) { // a Thames trip boat across an n-tile gap: its canopy is what a cat bounces off
  const y = ROWS * T - 22, wd = n * T;
  ctx.fillStyle = "#34485f"; ctx.beginPath(); ctx.moveTo(x - 2, y + 11); ctx.lineTo(x + wd + 2, y + 11); ctx.lineTo(x + wd - 6, y + 22); ctx.lineTo(x + 6, y + 22); ctx.fill();
  for (let k = 0; k < n * 4; k++) { ctx.fillStyle = k % 2 ? "#f3ecdc" : "#b7413b"; ctx.fillRect(x + k * 8, y, 8, 8); }
  ctx.fillStyle = "#34485f"; ctx.fillRect(x, y, wd, 2);
}

// ---- the parked buses: each stands on the road, 7 tiles long, its roof the track
const RED = "#c23b35", RED_DARK = "#97302d", CREAM = "#f1e6cc";
function doubleDecker(ctx, x) { // facing right: two decks of windows, a cream band, the driver's cab over the engine at the front
  const y = 6 * T, wd = 7 * T, h = 3 * T;
  ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(x, y, wd, h - 9, [9, 12, 4, 4]); ctx.fill();
  ctx.fillStyle = "#d9605a"; ctx.fillRect(x + 8, y + 1, wd - 18, 3); // light on the roof's edge
  ctx.fillStyle = CREAM; ctx.fillRect(x, y + 40, wd, 5);
  ctx.fillStyle = "#4d5a68"; // windows: six a deck, evenly spaced
  for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.roundRect(x + 9 + k * 35, y + 14, 30, 20, 3); ctx.fill(); }
  for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.roundRect(x + 9 + k * 33, y + 50, 28, 18, 3); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x + 184, y + 50); ctx.lineTo(x + 212, y + 50); ctx.lineTo(x + 218, y + 68); ctx.lineTo(x + 184, y + 68); ctx.fill(); // the cab's window
  ctx.fillStyle = "rgba(255,255,255,.22)"; for (let k = 0; k < 6; k++) ctx.fillRect(x + 11 + k * 35, y + 16, 26, 5); for (let k = 0; k < 5; k++) ctx.fillRect(x + 11 + k * 33, y + 52, 24, 5);
  line(ctx, x + 177, y + 46, x + 177, y + h - 10, RED_DARK, 1.5);
  ctx.fillStyle = RED_DARK; ctx.fillRect(x + 2, y + h - 13, wd - 4, 5);
  ctx.strokeStyle = RED_DARK; ctx.lineWidth = 1; ell(ctx, x + wd - 5, y + 77, 3.5, 3.5, "#fbf3cf");
  for (const wx of [x + 48, x + 190]) { ctx.fillStyle = "#6f2523"; ctx.beginPath(); ctx.arc(wx, y + h - 12, 16, Math.PI, 0); ctx.fill(); ell(ctx, wx, y + h - 12, 12, 12, "#2e3138", false); ell(ctx, wx, y + h - 12, 5, 5, "#b9bcc0", false); }
}

// ---- tiles
const BRICK = ["#bd9a78", "#b5916f", "#c3a382"]; // London stock brick: a few related tones
function terrace(ctx, w, x, y, lc, above) { // a brick terrace: a stone parapet to run on, white sash windows
  ctx.fillStyle = BRICK[Math.floor(hash(Math.floor(lc / 5) + 41) * BRICK.length)]; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(90,50,30,.13)";
  for (let k = 0; k < 4; k++) { ctx.fillRect(x, y + k * 8 + 7, T, 1); ctx.fillRect(x + (k % 2 ? 6 : 22), y + k * 8, 1, 7); }
  if (above !== "#") {
    ctx.fillStyle = "#e6dfd0"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#a99c88"; ctx.fillRect(x, y + 7, T, 2.5);
    if (w.twist && hash(lc * 13) > 0.55) { ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillRect(x + 5, y + 1, 18, 1.5); } // wet
  } else if (lc % 5 === 1 || lc % 5 === 3) {
    ctx.fillStyle = "#f1ece1"; ctx.fillRect(x + 7, y + 3, 18, 24); ctx.fillRect(x + 5, y + 26, 22, 3);
    ctx.fillStyle = "#5f6d7c"; ctx.fillRect(x + 9, y + 5, 14, 9); ctx.fillRect(x + 9, y + 16, 14, 9);
    ctx.fillStyle = "#f1ece1"; ctx.fillRect(x + 15.3, y + 5, 1.4, 20);
  } else if (lc % 5 === 0) { ctx.fillStyle = "#6b6259"; ctx.fillRect(x + 1, y, 2.5, T); } // a downpipe between two houses
}
function chimney(ctx, x, y) { // a brick stack with three clay pots
  ctx.fillStyle = "#a57b5d"; ctx.fillRect(x + 2, y + 3, T - 4, T - 3);
  ctx.fillStyle = "rgba(70,35,20,.2)"; for (let k = 11; k < T; k += 7) ctx.fillRect(x + 2, y + k, T - 4, 1.2);
  ctx.fillStyle = "#d9cdb8"; ctx.fillRect(x, y + 2, T, 4);
  for (const k of [4, 12.5, 21]) { ctx.fillStyle = "#c9704a"; ctx.fillRect(x + k + 0.5, y - 8, 6, 10); ctx.fillStyle = "#a9573a"; ctx.fillRect(x + k - 0.5, y - 9, 8, 2.5); }
}
function pillarBox(ctx, x, y) { // a red pillar box
  ctx.fillStyle = "#2f3238"; ctx.fillRect(x + 7, y + 28, 18, 4);
  ctx.fillStyle = RED; ctx.fillRect(x + 8, y + 4, 16, 24); ctx.fillStyle = RED_DARK; ctx.fillRect(x + 19, y + 5, 5, 23);
  ctx.fillStyle = "#cf4a43"; ctx.beginPath(); ctx.ellipse(x + 16, y + 4, 10, 4.5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x + 6, y + 3, 20, 3);
  ctx.fillStyle = "#2b1a1a"; ctx.fillRect(x + 10, y + 10, 11, 2.2); ctx.fillStyle = CREAM; ctx.fillRect(x + 12, y + 15, 6, 6);
}
function planter(ctx, x, y) { // a clipped hedge in a stone trough
  ctx.fillStyle = "#7f9871"; ctx.fillRect(x, y, T, 18); ctx.fillStyle = "#93aa84"; ctx.fillRect(x, y, T, 4);
  ctx.fillStyle = "#b9b4a8"; ctx.fillRect(x, y + 16, T, 16); ctx.fillStyle = "#d3cdbf"; ctx.fillRect(x, y + 14, T, 4);
}
function cab(ctx, x, y) { // a black cab, stopped on the bridge
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x - 6, y + 27], [x - 6, y + 15], [x - 2, y + 4], [x + 19, y + 3], [x + 26, y + 13], [x + 36, y + 15], [x + 38, y + 27]], "#30333b");
  ctx.fillStyle = "#b9ccd8"; ctx.fillRect(x, y + 7, 8, 7); ctx.fillRect(x + 10, y + 7, 9, 7);
  ctx.fillStyle = "#f0b94a"; ctx.fillRect(x + 11, y - 1, 9, 4);
  for (const wx of [x + 3, x + 29]) { ell(ctx, wx, y + 27, 5, 5, "#26272d"); ell(ctx, wx, y + 27, 2, 2, "#b9bcc0", false); }
  ell(ctx, x + 36, y + 19, 1.8, 1.8, "#fff6d0", false);
}
function awning(ctx, x, y) { // bottle-green and cream canvas
  for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? CREAM : "#4f7565"; ctx.fillRect(x + k * 8, y, 8, 9); ctx.beginPath(); ctx.arc(x + k * 8 + 4, y + 9, 4, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = "#35504a"; ctx.fillRect(x, y, T, 2.5);
}
function shelterRoof(ctx, x, y) { ctx.fillStyle = "#4a525c"; ctx.fillRect(x, y, T, 8); ctx.fillStyle = RED; ctx.fillRect(x, y + 2.5, T, 3); }
function promenade(ctx, x, y, r) { // the embankment: paving on a granite wall
  ctx.fillStyle = r === 9 ? "#d3cdbf" : "#b3aea3"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#e9e5da"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(60,50,40,.18)"; ctx.fillRect(x, y + 5, T, 1.5); }
  ctx.fillStyle = "rgba(60,50,40,.12)"; ctx.fillRect(x, y + 30, T, 1.5); ctx.fillRect(x + (r % 2 ? 4 : 20), y + (r === 9 ? 7 : 0), 1.5, T);
}
function road(ctx, x, y, r, lc) { // the street at the bus stop
  ctx.fillStyle = r === 9 ? "#767b82" : "#676c73"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#c9c5bb"; ctx.fillRect(x, y, T, 4); ctx.fillStyle = "#8f9398"; ctx.fillRect(x, y + 4, T, 2); }
  if (r === 10 && lc % 3) { ctx.fillStyle = "#dedbd0"; ctx.fillRect(x, y + 12, T, 3); } // the lane line
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (on(BRIDGE, lc)) return ch === "B" ? cab(ctx, x, y) : undefined; // the bridge itself is drawn whole, in towerBridge
  const quay = on(WEST, lc) || on(EYE, lc), street = on(BUSES, lc);
  if (ch === "#") {
    if (quay) return promenade(ctx, x, y, r);
    if (street) return r < 9 ? undefined : road(ctx, x, y, r, lc); // the buses are drawn whole, in doubleDecker
    return terrace(ctx, w, x, y, lc, tile(w, c, r - 1));
  }
  if (ch === "B" && street && lc < BUSES.c + 34) return planter(ctx, x, y);
  if (ch === "B") return quay || street ? pillarBox(ctx, x, y) : chimney(ctx, x, y);
  if (ch === "=") return street ? shelterRoof(ctx, x, y) : awning(ctx, x, y);
}

export const LONDON = {
  ...rows,
  id: "london",
  blurb: "red buses, Big Ben and Tower Bridge",
  cover: "westminster", // the landmark the home screen shows
  twist: "🌧️ Here comes the rain!", // what the race says when lap 2 begins
  stars: 11,
  fish: 1200,
  powers: {
    sits: ["Red Bus", "🚌", "Hop on a red bus: it dings, then rams the cat just ahead."],
    milk: ["Tea", "🫖", "A 1.5 s trail of spilled tea that slows the cats behind."],
    catnip: ["London Fog", "🌫️", "A bank of fog that makes cats running through it dizzy."],
    pigeon: ["Flying Umbrella", "☂️", "An umbrella carries you over everything for 2 s."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#94a1af"); g.addColorStop(0.55, "#b9c2ca"); g.addColorStop(1, "#d5d9da"); }
      else { g.addColorStop(0, "#92b4cf"); g.addColorStop(0.5, "#c3d2d9"); g.addColorStop(0.8, "#f0d9c0"); g.addColorStop(1, "#f3cfae"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      skyline(ctx, camX, viewW, 0.12, 84, 8.6 * T, w.twist ? "#a9b3bd" : "#adbbc8");
      skyline(ctx, camX, viewW, 0.32, 118, 9.4 * T, w.twist ? "#939fab" : "#93a4b5");
      if (w.twist) rain(ctx, viewW, viewTop, viewH, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      ctx.save();
      if (d.kind === "buses") { stPauls(ctx, x0 + 4.5 * T, STREET - 30, w.twist ? "#98a3ad" : "#a2b0bb", w.twist ? "#828e99" : "#8898a6"); for (const c of [1, 8, 17, 26, 35.5]) plane(ctx, x0 + c * T, 1.1); for (const c of [9, 18, 27]) doubleDecker(ctx, x0 + c * T); }
      if (d.kind === "westminster") {
        river(ctx, w, x0, d.cols, now); farTrees(ctx, x0 + 23 * T, x0 + 43 * T); palace(ctx, x0 + 1.6 * T, x0 + 22 * T); elizabethTower(ctx, x0 + 22 * T);
        parapet(ctx, x0, d.cols); for (const c of [0.6, 43]) plane(ctx, x0 + c * T); for (const c of [14.5, 25.5, 38]) lamp(ctx, x0 + c * T);
      }
      if (d.kind === "eye") {
        river(ctx, w, x0, d.cols, now); londonEye(ctx, x0 + 19 * T, now);
        parapet(ctx, x0, d.cols, [26, 29]); for (const c of [1.2, 34.6]) plane(ctx, x0 + c * T); for (const c of [11.5, 25, 31]) lamp(ctx, x0 + c * T);
        ctx.fillStyle = w.twist ? WATER_WET : WATER; ctx.fillRect(x0 + 26 * T, STREET, 3 * T, 3 * T); // the river again, through the gap
        ctx.fillStyle = "rgba(255,255,255,.3)"; for (const [dx, dy] of [[14, 22], [52, 46], [24, 64]]) ctx.fillRect(x0 + 26 * T + dx, STREET + dy, 24, 1.5);
      }
      if (d.kind === "bridge") towerBridge(ctx, w, x0, now);
      ctx.restore();
    },
    tile: drawTile,
    column(ctx, w, c, lc) {
      const x = c * T, boatAt = lc === BRIDGE.c + 23 ? 2 : lc === EYE.c + 26 ? 3 : 0;
      if (boatAt) tripBoat(ctx, x, boatAt);
      if (tile(w, c, ROWS - 1) === "." && !on(BRIDGE, lc) && !on(EYE, lc)) awning(ctx, x, ROWS * T - 22); // a gap's bouncy shop awning
      for (let r = 5; r < 9; r++) { // posts, so an awning stands on something
        if (tile(w, c, r) !== "=") continue;
        const left = tile(w, c - 1, r) !== "=", right = tile(w, c + 1, r) !== "=";
        if (left || right) { ctx.fillStyle = "#4a525c"; ctx.fillRect(left ? x + 3 : x + T - 6, r * T + 8, 3, (9 - r) * T - 8); }
      }
    },
    // Power-up reskins: the same rules, London's look and sound.
    ents: {
      milk(ctx, e) { // spilled tea with milk
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#a5652f", false); ell(ctx, e.x + 9, e.y + 3, 6, 1.4, "#e3bd8d", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // a bank of fog, drifting
        ctx.save();
        ctx.globalAlpha = Math.min(0.3, e.ttl * 0.2);
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4, d = Math.sqrt((k + 0.5) / 12); // evenly spread puffs, thicker in the middle
          ell(ctx, e.x + Math.cos(a) * d * e.rad * 0.72 + Math.sin(now / 900 + k) * 7, e.y + Math.sin(a) * d * e.rad * 0.42, e.rad * 0.38, e.rad * 0.25, k % 3 ? "#f6f8fa" : "#dfe5eb", false);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a small open-top double-decker, the cat looking out over the upper deck
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-27, -18, 54, 14.5, [2, 4, 2, 2]); ctx.fillStyle = "#d8423b"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.fillRect(-26, -12.4, 52, 1.6);
      ctx.fillStyle = "#3f4b58"; for (let k = 0; k < 6; k++) ctx.fillRect(-24 + k * 8.2, -16.6, 6.4, 3.4); for (let k = 0; k < 5; k++) ctx.fillRect(-24 + k * 8.2, -10, 6.4, 3.4); ctx.fillRect(18, -10, 7, 3.4);
      ell(ctx, 25.5, -7, 1.6, 1.6, "#fff6b0", false);
      for (const wx of [-15, 15]) { ell(ctx, wx, -3.5, 4.4, 4.4, "#26262e"); ell(ctx, wx, -3.5, 1.7, 1.7, "#c8c8c8", false); line(ctx, wx, -3.5, wx + Math.cos(run) * 3.6, -3.5 + Math.sin(run) * 3.6, "#888", 1); }
    },
    fly(ctx, x, y, t) { // an open umbrella, swaying, the cat hanging from its crook handle
      ctx.save(); ctx.translate(x, y + 14); ctx.rotate(Math.sin(t * 3) * 0.12); ctx.translate(0, -14);
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 11); ctx.arc(3, 11, 3, Math.PI, 0, true); ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      const dome = () => { ctx.beginPath(); ctx.moveTo(-25, 0); ctx.bezierCurveTo(-23, -24, 23, -24, 25, 0); for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(18.75 - k * 12.5, -5, 12.5 - k * 12.5, 0); ctx.closePath(); };
      dome(); ctx.fillStyle = "#3f5a8f"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12.5, 0); ctx.quadraticCurveTo(-10, -15, 0, -18); ctx.quadraticCurveTo(10, -15, 12.5, 0); ctx.quadraticCurveTo(6.25, -5, 0, 0); ctx.quadraticCurveTo(-6.25, -5, -12.5, 0); ctx.fillStyle = "#6d8bc4"; ctx.fill();
      dome(); ctx.stroke(); line(ctx, 0, -18, 0, 0, OUT, 0.9); line(ctx, 0, -18, 0, -23, OUT, 2);
      ctx.restore();
    },
    fx: {
      milk: ["#a5652f", "#e3bd8d"],
      catnip: ["#f4f6f8", "#c3ccd6", "#9aa6b4"],
      catnipShape: "dot",
      pigeon: ["#6d8bc4", "#cfe0f2", "#ffffff"],
      sits: "DING DING!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
