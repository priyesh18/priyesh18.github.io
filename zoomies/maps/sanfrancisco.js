// San Francisco: Italianate rooftops climbing a hill, the Painted Ladies behind the park at Alamo Square, the Golden Gate
// Bridge to run across, and a timber pier with its sea lions and Alcatraz out in the bay. Lap 1 is a clear, mild day; from
// lap 2 a rosy evening with fog lying low over the bay and the bridge's towers standing out above it. A map is its track plus
// its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("San Francisco",
  seg(sky(5) + `
............??................
..........=======.............
..............................
.....................B........
##############################
##############################
##############################`, "start"),

  // A steep street: the houses climb it one step at a time, then it drops away
  seg(sky(4, 40) + `
................???.....................
........................................
..............########..................
.........#############..................
....##################........B.........
######################....##############
######################....##############
######################....##############`),

  // The park at Alamo Square, at street level, the Painted Ladies across the lawn
  seg(sky(5, 40) + `
..??................................??..
.=====............................=====.
..................fff...................
..........B.................B...........
########################################
########################################
########################################`, "ladies"),

  // Across the gaps by way of a roof deck, up to a higher one
  seg(sky(4) + `
...............??.............
.............======...........
..............................
....====......................
.....................B........
#########...#########...######
#########...#########...######
#########...#########...######`),

  // The Golden Gate Bridge: the long deck, the painters' scaffold round its second tower
  seg(sky(3, 64) + `
..................................................fff...........
................................................=====...........
................................................................
....................???...............??........................
..............................................=========.........
.....B......................B......................B............
################################################################
................................................................
................................................................`, "bridge"),

  seg(sky(4) + `
...................??.........
..............................
..............................
................######........
.....B..........######........
##########...#################
##########...#################
##########...#################`),

  // The pier: a leap between its two halves
  seg(sky(5, 44) + `
....??..............................??......
..=======.........................======....
..................ffff......................
............B..................B............
##################....######################
##################....######################
##################....######################`, "pier"),

  seg(sky(4) + `
............??................
..........======..............
..............................
...######..........=====......
...######...............B.....
############...###############
############...###############
############...###############`),

  seg(sky(5) + `
.......???....................
.....=======..................
..............................
........................B.....
###############....###########
###############....###########
###############....###########`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const LADIES = at("ladies"), BRIDGE = at("bridge"), PIER = at("pier");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const TOWERS = [12, 52]; // the bridge towers' columns, from the bridge's start
rows.decos.push({ kind: "tower", c: BRIDGE.c + TOWERS[0], cols: 2 }); // nothing to draw: it centres the home-screen card on a tower
const WATER = 8.2 * T; // the bay's far shore

// Each run of rooftops is split into whole houses, so a gap or a step never cuts one in half: column -> { k, n, id }.
const HOUSES = [], topOf = (c) => rows.rows.findIndex((r) => r[c] === "#");
const plain = (c) => c < rows.cols && topOf(c) >= 0 && ![LADIES, BRIDGE, PIER].some((d) => on(d, c));
for (let c = 0, id = 0; c < rows.cols; c++) {
  if (HOUSES[c] || !plain(c)) continue;
  let n = 1; while (plain(c + n) && topOf(c + n) === topOf(c)) n++;
  const count = Math.max(1, Math.round(n / 4.5));
  for (let h = 0; h < count; h++, id++) {
    const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count);
    for (let k = from; k < to; k++) HOUSES[c + k] = { k: k - from, n: to - from, id };
  }
}

// ---- sky: a mild, clear day; from lap 2 a rosy evening, the fog lying on the bay
// A bank of fog from x0 to x1: soft humps along its top, drifting by shift. rise(x), 0 to 1, tapers it where it has to end.
function fogBank(ctx, x0, x1, top, bottom, step, shift, color, rise = () => 1) {
  const y = (x, h) => bottom - (bottom - top + h) * rise(x);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x0, bottom);
  for (let k = Math.floor((x0 - shift) / step), first = true; ; k++) {
    const a = Math.max(x0, k * step + shift), b = Math.min(x1, (k + 1) * step + shift);
    if (first) { ctx.lineTo(a, y(a, 0)); first = false; }
    const mid = (a + b) / 2; ctx.quadraticCurveTo(mid, y(mid, 14 + hash(k * 5 + step) * 34), b, y(b, 0));
    if (b >= x1) break;
  }
  ctx.lineTo(x1, bottom); ctx.closePath(); ctx.fill();
}
const hill = (ctx, x, y, half, h) => { ctx.beginPath(); ctx.moveTo(x - half, y); ctx.bezierCurveTo(x - half * 0.5, y, x - half * 0.4, y - h, x, y - h); ctx.bezierCurveTo(x + half * 0.4, y - h, x + half * 0.5, y, x + half, y); ctx.fill(); };
function marin(ctx, camX, viewW, color) { // the headlands across the water
  const step = 330, off = camX * 0.06;
  ctx.fillStyle = color;
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) hill(ctx, k * step - off + 160, WATER, 330, 34 + hash(k * 9 + 2) * 50);
}
function city(ctx, camX, viewW, far, near) { // downtown, Telegraph Hill and Twin Peaks, over and over
  const step = 1500, off = camX * 0.12, base = WATER;
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const x = k * step - off;
    ctx.fillStyle = far;
    for (let n = 0; n < 15; n++) ctx.fillRect(x + 130 + n * 33, base - 34 - hash(n * 7 + 3) * 66 * Math.sin(((n + 1) / 16) * Math.PI) - 20, 27, 130);
    ctx.beginPath(); ctx.moveTo(x + 462, base); ctx.lineTo(x + 462, base - 128); ctx.bezierCurveTo(x + 464, base - 160, x + 496, base - 160, x + 498, base - 128); ctx.lineTo(x + 498, base); ctx.fill(); // the Salesforce Tower, rounded off
    ctx.fillStyle = near; // the Transamerica Pyramid: a long taper, its two wings, the spire
    ctx.beginPath(); ctx.moveTo(x + 278, base); ctx.lineTo(x + 299, base - 152); ctx.lineTo(x + 300, base - 176); ctx.lineTo(x + 301, base - 152); ctx.lineTo(x + 322, base); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 287, base - 60); ctx.lineTo(x + 291, base - 112); ctx.lineTo(x + 309, base - 112); ctx.lineTo(x + 313, base - 60); ctx.fill();
    for (let n = 0; n < 13; n++) if (n !== 4 && n !== 5) ctx.fillRect(x + 110 + n * 42, base - 22 - hash(n * 11 + 1) * 34, 36, 60);
    hill(ctx, x + 820, base, 190, 62); // Telegraph Hill and the Coit Tower: a fluted column, its arched top a little wider
    ctx.fillRect(x + 811, base - 118, 18, 62); ctx.fillRect(x + 809, base - 124, 22, 8); ctx.fillRect(x + 812, base - 136, 16, 14); ctx.fillRect(x + 804, base - 64, 32, 8);
    hill(ctx, x + 1170, base, 230, 74); hill(ctx, x + 1300, base, 230, 80); // Twin Peaks, and the Sutro Tower: three legs, pinched at the waist, three masts
    const sx = x + 1235, sy = base - 62;
    ctx.strokeStyle = near; ctx.lineWidth = 2.6; ctx.beginPath();
    for (const d of [-1, 0, 1]) { ctx.moveTo(sx + d * 15, sy); ctx.lineTo(sx + d * 8, sy - 48); ctx.lineTo(sx + d * 11, sy - 82); ctx.lineTo(sx + d * 11, sy - 104); }
    for (const [h, half] of [[22, 12], [48, 8], [66, 10], [82, 12]]) { ctx.moveTo(sx - half, sy - h); ctx.lineTo(sx + half, sy - h); }
    ctx.stroke();
  }
}

// ---- landmarks, drawn behind the tiles
const LADY = [["#dfe0c8", "#b9bd9f"], ["#e8d2b8", "#c7a988"], ["#c9d6d8", "#9db1b6"], ["#ead9d0", "#c7a9a0"], ["#d3dccb", "#a5b59d"], ["#ece0c0", "#c9b88c"], ["#d5d0dc", "#aba4ba"]]; // body and trim shade
const CREAM = "#f8f3e6";
function lady(ctx, x, base, wd, [body, shade], lit) { // one Queen Anne: steps and a porch, a two-storey bay, a steep decorated gable
  const glass = "#6f8290", win = (wx, wy, w, h, on) => { ctx.fillStyle = CREAM; ctx.fillRect(wx - 2, wy - 3, w + 4, h + 5); ctx.fillStyle = on ? "#f3d59a" : glass; ctx.fillRect(wx, wy, w, h); ctx.fillStyle = CREAM; ctx.fillRect(wx, wy + h / 2 - 0.7, w, 1.4); };
  const eave = base - 4.05 * T, peak = base - 6.1 * T, mid = x + wd / 2;
  ctx.fillStyle = "#8a8088"; ctx.beginPath(); ctx.moveTo(x + 3, eave); ctx.lineTo(mid, peak - 3); ctx.lineTo(x + wd - 3, eave); ctx.fill(); // the slate behind the gable
  ctx.fillStyle = body; ctx.fillRect(x + 3, eave, wd - 6, base - eave);
  ctx.beginPath(); ctx.moveTo(x + 5, eave); ctx.lineTo(mid, peak + 6); ctx.lineTo(x + wd - 5, eave); ctx.fill();
  ctx.fillStyle = shade; ctx.fillRect(x + wd - 7, eave, 4, base - eave); // the side in shade
  // the gable: a shingled band, an arched pair of windows, the sunburst in its point
  ctx.fillRect(x + 12, eave - 7, wd - 24, 3);
  win(mid - 14, eave - 27, 11, 18, lit === 0); win(mid + 3, eave - 27, 11, 18, false);
  ctx.strokeStyle = shade; ctx.lineWidth = 1.4; ctx.beginPath(); for (let k = 1; k < 6; k++) { const a = Math.PI + (k * Math.PI) / 6; ctx.moveTo(mid + Math.cos(a) * 3, peak + 36 + Math.sin(a) * 3); ctx.lineTo(mid + Math.cos(a) * 11, peak + 36 + Math.sin(a) * 13); } ctx.stroke();
  line(ctx, x + 1, eave + 1, mid, peak, CREAM, 4); line(ctx, x + wd - 1, eave + 1, mid, peak, CREAM, 4); // the bargeboards
  line(ctx, mid, peak + 2, mid, peak - 9, CREAM, 2);
  ctx.fillStyle = CREAM; ctx.fillRect(x, eave - 2, wd, 5); ctx.fillStyle = shade; for (let k = 6; k < wd - 4; k += 9) ctx.fillRect(x + k, eave + 3, 3, 4);
  // the slanted bay, two floors of it
  const bx = x + 8, bw = 52, floor = base - 2.15 * T;
  ctx.fillStyle = shade; ctx.fillRect(bx, eave + 8, bw, base - 0.75 * T - eave - 8);
  ctx.fillStyle = body; ctx.fillRect(bx + 13, eave + 8, bw - 26, base - 0.75 * T - eave - 8);
  for (const wy of [eave + 16, floor + 9]) { win(bx + 3, wy, 7, 28, false); win(bx + 18, wy, 16, 28, lit === (wy > floor ? 1 : 2)); win(bx + bw - 10, wy, 7, 28, false); }
  ctx.fillStyle = CREAM; ctx.fillRect(bx - 3, floor - 4, bw + 6, 4); ctx.fillRect(bx - 3, base - 0.78 * T, bw + 6, 4); ctx.fillRect(bx - 3, eave + 7, bw + 6, 3);
  win(x + wd - 31, eave + 16, 13, 26, false);
  // the porch: a little pediment on two posts, the door, the steps down to the street
  const px = x + wd - 44, py = base - 0.8 * T;
  ctx.fillStyle = "#6b5a5c"; ctx.fillRect(px + 13, floor + 14, 14, py - floor - 14);
  ctx.fillStyle = CREAM; ctx.fillRect(px + 2, floor + 7, 36, 5); ctx.fillRect(px + 4, floor + 7, 3, py - floor - 7); ctx.fillRect(px + 33, floor + 7, 3, py - floor - 7);
  ctx.beginPath(); ctx.moveTo(px + 1, floor + 7); ctx.lineTo(px + 20, floor - 4); ctx.lineTo(px + 39, floor + 7); ctx.fill();
  for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? "#d8d0c4" : "#c6bdb2"; ctx.fillRect(px + 6 - k * 1.5, py + k * 5.2, 30 + k * 1.5, 5.4); }
}
function ladiesBack(ctx, x0, twist) {
  ctx.save();
  const wd = 3.45 * T, left = x0 + 7.9 * T;
  for (let k = 0; k < 7; k++) lady(ctx, left + k * wd, 8.15 * T + k * 3, wd, LADY[k], twist && k % 3 === 1 ? k % 2 : -1); // down the hill, each a little lower than the last
  // the lawn in front, trees at either end of the row
  ctx.fillStyle = twist ? "#9aa884" : "#a3b98a"; ctx.beginPath(); ctx.moveTo(x0, 9 * T); ctx.quadraticCurveTo(x0 + 3 * T, 8.1 * T, x0 + 9 * T, 8.12 * T); ctx.lineTo(x0 + 32 * T, 8.6 * T); ctx.quadraticCurveTo(x0 + 37 * T, 8.6 * T, x0 + 40 * T, 9 * T); ctx.fill();
  for (const [c, s] of [[6.3, 1], [33.6, 0.95]]) {
    const x = x0 + c * T, y = 8.6 * T; line(ctx, x, y, x + 3, y - 60 * s, "#8b7566", 6);
    for (const [dx, dy, r] of [[-20, -66, 20], [18, -70, 21], [0, -92, 23]]) ell(ctx, x + dx * s, y + dy * s, r * s * 1.15, r * s * 0.8, twist ? "#7f9178" : "#86a07b", false);
  }
  ctx.restore();
}

const ORANGE = "#c9502f", SHADE = "#a9432b", FAR = "#b9614a"; // International Orange: in the light, in shade, on the far side
const PEAK = 1.5 * T, SAG = 8.15 * T, SPAN = (TOWERS[1] - TOWERS[0]) * T, DX = 40, DY = -5; // DX, DY: how far off the bridge's far side is drawn
const LEVELS = [[0, 13], [0.27, 11.5], [0.52, 10], [0.76, 8.5], [1, 0]]; // up a tower from the deck: where it steps in, and half its width there
const cableY = (d) => { // the main cable's height, d px from the bridge's start
  const [a, b] = TOWERS.map((c) => c * T), end = d < a ? 1.6 * T : 62.4 * T;
  if (d >= a && d <= b) return SAG - (SAG - PEAK) * (((d - a) / SPAN) * 2 - 1) ** 2;
  const u = d < a ? (a - d) / (a - end) : (d - b) / (end - b);
  return PEAK + (8.6 * T - PEAK) * u + 26 * u * (1 - u) * 2;
};
function cable(ctx, x, dy, color, wd, ropes) {
  ctx.strokeStyle = ropes; ctx.lineWidth = 1.1; ctx.beginPath(); // the ropes the deck hangs from
  for (let c = 2.5; c < 62; c += 1.25) if (TOWERS.every((t) => Math.abs(c - t) > 0.6)) { ctx.moveTo(x + c * T, cableY(c * T) + dy); ctx.lineTo(x + c * T, 9 * T + 4); }
  ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x + 1.6 * T, cableY(1.6 * T) + dy);
  for (let c = 2; c <= 62; c += 0.5) ctx.lineTo(x + c * T, cableY(c * T) + dy);
  ctx.lineTo(x + 62.4 * T, cableY(62.4 * T) + dy); ctx.stroke();
}
function leg(ctx, x, dy, face, edge) { // one leg of a tower: stepped in at each strut, fluted, down through the deck to its pier
  const h = 9 * T - PEAK;
  ctx.fillStyle = face; ctx.fillRect(x - 15, 9 * T + dy, 30, 2.5 * T);
  for (let k = 0; k < 4; k++) {
    const [u, half] = LEVELS[k], y = 9 * T - h * LEVELS[k + 1][0] + dy, hh = h * (LEVELS[k + 1][0] - u) + 1;
    ctx.fillStyle = face; ctx.fillRect(x - half, y, half * 2, hh);
    ctx.fillStyle = edge; ctx.fillRect(x + half - 4, y, 4, hh); ctx.fillRect(x - half * 0.35, y + 5, 1.6, hh - 8);
  }
  ctx.fillStyle = face; ctx.fillRect(x - 6, PEAK - 5 + dy, 12, 6); // the saddle the cable runs over
}
const panel = (ctx, pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.fill(); }; // a shape without an outline
function tower(ctx, x) { // seen at a slant, so the portal between its two legs shows
  const h = 9 * T - PEAK;
  ctx.fillStyle = "#b9b4aa"; ctx.fillRect(x - 26, 11.35 * T, DX + 52, T); ctx.fillStyle = "#a29d95"; ctx.fillRect(x - 26, 11.35 * T, DX + 52, 4); // the concrete pier in the water
  leg(ctx, x + DX, DY, FAR, SHADE);
  line(ctx, x + 8, 9.4 * T, x + DX - 8, 11.2 * T, SHADE, 4); line(ctx, x + DX - 8, 9.4 * T, x + 8, 11.2 * T, SHADE, 4); // braced below the deck
  for (const [u, half] of LEVELS.slice(1)) { // the struts: deep panels, their lower corners stepped
    const y = 9 * T - h * u, w0 = half || 8.5;
    panel(ctx, [[x + w0 - 1, y], [x + DX - w0 + 1, y + DY], [x + DX - w0 + 1, y + 22 + DY], [x + DX - w0 - 4, y + 15 + DY], [x + w0 + 4, y + 15], [x + w0 - 1, y + 22]], SHADE);
  }
  leg(ctx, x, 0, ORANGE, SHADE);
}
function pylon(ctx, x, twist) { // the concrete anchorage at either end, an arch through its foot
  ctx.fillStyle = twist ? "#cfc0bb" : "#cfc8ba"; ctx.fillRect(x - 24, 8 * T, 48, 4 * T); ctx.fillRect(x - 28, 7.8 * T, 56, 8); ctx.fillRect(x - 18, 7.5 * T, 36, 12);
  ctx.fillStyle = twist ? "#b5a5a5" : "#b3ab9c"; ctx.fillRect(x + 16, 8.05 * T, 8, 4 * T); ctx.fillRect(x - 3, 8.2 * T, 2, 22); ctx.fillRect(x - 11, 8.2 * T, 2, 22); ctx.fillRect(x + 5, 8.2 * T, 2, 22);
}
function bridgeBack(ctx, x0, now, twist) {
  ctx.save();
  const fog = (top, step, speed, color, ends) => fogBank(ctx, x0, x0 + 64 * T, top, ROWS * T, step, now * speed, color, (x) => { // sinks to the deck where the bridge ends
    const u = Math.max(0, Math.min(1, (x - x0) / ends, (x0 + 64 * T - x) / ends)), low = (3 * T) / (ROWS * T - top);
    return low + (1 - low) * u * u * (3 - 2 * u);
  });
  if (twist) fog(6.6 * T, 150, 0.007, "#e4dce6", 9 * T); // behind it, high enough to swallow the far cable's dip
  cable(ctx, x0 + DX, DY, FAR, 3, "rgba(185,97,74,.3)");
  for (const c of [1.6, 62.4]) pylon(ctx, x0 + c * T, twist);
  for (const c of TOWERS) tower(ctx, x0 + c * T);
  cable(ctx, x0, 0, ORANGE, 4.5, "rgba(201,80,47,.55)");
  if (twist) fog(7.9 * T, 118, 0.012, "rgba(248,242,243,.82)", 6 * T); // and in front of the towers' feet: low, and thin enough to see them through
  ctx.restore();
}
function seaLion(ctx, x, y, s, color, up) { // lying on its float: a fat body to a tail, the neck up or down asleep
  ctx.save(); ctx.translate(x, y); ctx.scale(s, Math.abs(s)); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-14, -11, 2, -13);
  if (up) { ctx.quadraticCurveTo(9, -16, 9, -27); ctx.quadraticCurveTo(12, -34, 18, -31); ctx.lineTo(25, -29); ctx.quadraticCurveTo(25, -25, 19, -25); ctx.quadraticCurveTo(22, -9, 15, 0); }
  else { ctx.quadraticCurveTo(12, -14, 20, -9); ctx.lineTo(29, -4); ctx.quadraticCurveTo(29, 0, 23, 0); }
  ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(16, 1); ctx.lineTo(5, 1); ctx.fill(); ctx.beginPath(); ctx.moveTo(-22, -3); ctx.lineTo(-34, -5); ctx.lineTo(-30, 1); ctx.fill(); ctx.restore();
}
function pierBack(ctx, x0, now, twist) {
  ctx.save();
  // Alcatraz: a cliff-sided rock, the long cellhouse on top, the lighthouse in front of it, the water tower
  const ax = x0 + 21.5 * T, sea = WATER + 6, rock = twist ? "#a3949f" : "#a9a792", grass = twist ? "#97957f" : "#9aa886", wall = twist ? "#d9c8c6" : "#d6d1c2", dim = twist ? "#b3a0a8" : "#b0ab9d";
  ctx.fillStyle = rock; ctx.beginPath(); ctx.moveTo(ax - 196, sea); ctx.lineTo(ax - 182, sea - 20); ctx.lineTo(ax - 140, sea - 31); ctx.lineTo(ax - 88, sea - 50); ctx.lineTo(ax + 92, sea - 50); ctx.lineTo(ax + 136, sea - 33); ctx.lineTo(ax + 176, sea - 25); ctx.lineTo(ax + 192, sea); ctx.fill();
  ctx.fillStyle = grass; ctx.beginPath(); ctx.moveTo(ax - 182, sea - 20); ctx.lineTo(ax - 140, sea - 33); ctx.lineTo(ax - 88, sea - 52); ctx.lineTo(ax + 92, sea - 52); ctx.lineTo(ax + 136, sea - 35); ctx.lineTo(ax + 176, sea - 25); ctx.quadraticCurveTo(ax + 60, sea - 34, ax - 182, sea - 20); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(ax - 72, sea - 82, 138, 32); ctx.fillRect(ax - 40, sea - 88, 74, 8); ctx.fillRect(ax + 128, sea - 52, 34, 26); ctx.fillRect(ax - 160, sea - 44, 30, 20);
  ctx.fillStyle = dim; ctx.fillRect(ax - 72, sea - 82, 138, 2.5); for (let k = 0; k < 13; k++) ctx.fillRect(ax - 65 + k * 10, sea - 74, 4, 15);
  ctx.fillStyle = wall; ctx.beginPath(); ctx.moveTo(ax - 93, sea - 50); ctx.lineTo(ax - 90, sea - 112); ctx.lineTo(ax - 80, sea - 112); ctx.lineTo(ax - 77, sea - 50); ctx.fill(); ctx.fillStyle = dim; ctx.fillRect(ax - 93, sea - 114, 16, 3); ctx.fillRect(ax - 89, sea - 123, 8, 9);
  ctx.strokeStyle = dim; ctx.lineWidth = 1.6; ctx.beginPath(); for (const d of [-7, 0, 7]) { ctx.moveTo(ax + 104 + d, sea - 46); ctx.lineTo(ax + 104 + d * 0.8, sea - 78); } ctx.stroke(); ctx.fillStyle = dim; ctx.fillRect(ax + 96, sea - 92, 16, 14); ctx.beginPath(); ctx.moveTo(ax + 95, sea - 92); ctx.lineTo(ax + 104, sea - 98); ctx.lineTo(ax + 113, sea - 92); ctx.fill();
  if (twist) fogBank(ctx, x0, x0 + 44 * T, 7.75 * T, 8.75 * T, 130, now * 0.007, "rgba(240,232,238,.8)", (x) => Math.max(0, Math.min(1, (x - x0) / (8 * T), (x0 + 44 * T - x) / (8 * T))));
  // the sea lions, on their floats beside the pier
  for (const [c, n] of [[13.8, 2], [25, 3]]) {
    const bob = Math.sin(now / 900 + c) * 1.2, y = 8.55 * T + bob;
    ctx.fillStyle = "#b59d7f"; ctx.fillRect(x0 + c * T - 10, y, n * 56 + 6, 5); ctx.fillStyle = "#8d775f"; ctx.fillRect(x0 + c * T - 10, y + 5, n * 56 + 6, 5);
    for (let k = 0; k < n; k++) seaLion(ctx, x0 + c * T + 22 + k * 54, y, k % 2 ? -0.85 : 0.85, ["#8f6f58", "#a5846a", "#7d6352"][k], (k + n) % 2 === 1);
  }
  ctx.restore();
}

// ---- tiles
const WALLS = [["#e9ddc6", "#d3c3a6"], ["#d5dcd6", "#b7c3bd"], ["#ead0c0", "#d2b09e"], ["#dfd9cf", "#c4bcae"]]; // a few related tones, like Paris
function house(ctx, w, x, y, c, r, lc) { // an Italianate house: flat roof, a deep bracketed cornice, a slanted bay down its front
  const { k, n, id } = HOUSES[lc] ?? { k: 0, n: 1, id: 0 }, [wall, shade] = WALLS[Math.floor(hash(id * 7 + 5) * WALLS.length)];
  let d = 0; while (tile(w, c, r - d - 1) === "#") d++; // floors down from the roof
  ctx.fillStyle = wall; ctx.fillRect(x, y, T, T);
  if (d === 0) {
    ctx.fillStyle = "#77706e"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x, y, T, 1.5);
    ctx.fillStyle = CREAM; ctx.fillRect(x, y + 5, T, 8); ctx.fillStyle = shade; ctx.fillRect(x, y + 13, T, 9);
    ctx.fillStyle = CREAM; for (const bx of [2, 18]) ctx.fillRect(x + bx, y + 13, 4, 9); ctx.fillRect(x, y + 22, T, 2);
  } else {
    const win = (wx, wd) => { ctx.fillStyle = CREAM; ctx.fillRect(wx - 2, y + 2, wd + 4, 24); ctx.fillStyle = w.twist && hash(id * 5 + r + k) > 0.6 ? "#f3d59a" : "#74858f"; ctx.fillRect(wx, y + 4, wd, 20); ctx.fillStyle = CREAM; ctx.fillRect(wx, y + 13, wd, 1.6); };
    if (n > 3 && (k === 1 || k === 2)) { // half of the bay: its slanted side in shade, its front window
      const l = k === 1;
      ctx.fillStyle = shade; ctx.fillRect(l ? x + 2 : x + 20, y, 10, T); win(l ? x + 19 : x + 3, 10);
      ctx.fillStyle = CREAM; ctx.fillRect(l ? x + 2 : x, y + 28, 30, 2.5);
    } else if (k === n - 1 || (n < 4 && k === 1)) win(x + 9, 11);
  }
  if (k === 0) { ctx.fillStyle = "rgba(80,64,60,.28)"; ctx.fillRect(x, y + (d ? 0 : 5), 2.5, T - (d ? 0 : 5)); } // where one house meets the next
}
function chimney(ctx, x, y) { // brick, flaring at the top
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 7, y + T], [x + 7, y + 9], [x + 25, y + 9], [x + 25, y + T]], "#b9735a");
  ctx.fillStyle = "rgba(60,30,30,.22)"; for (const [dx, dy] of [[8, 16], [8, 23], [8, 29]]) ctx.fillRect(x + dx, y + dy, 16, 1.3);
  poly(ctx, [[x + 3, y + 9], [x + 3, y + 2], [x + 29, y + 2], [x + 29, y + 9]], "#cf937a");
}
function redwood(ctx, x, y) { // a roof deck's redwood pergola: the beam and its rafters' ends
  ctx.fillStyle = "#a9694a"; ctx.fillRect(x, y, T, 6); ctx.fillStyle = "#c98a66"; ctx.fillRect(x, y, T, 2);
  ctx.fillStyle = "#8a5239"; for (const dx of [2, 13, 24]) ctx.fillRect(x + dx, y + 6, 6, 5);
}
function canopy(ctx, x, y) { // the pier's blue canvas
  ctx.fillStyle = "#6f97a8"; ctx.fillRect(x, y, T, 10); ctx.fillStyle = "#eef0ea"; ctx.fillRect(x + 11, y, 10, 10); ctx.fillStyle = "#45616e"; ctx.fillRect(x, y, T, 2.5);
}
function park(ctx, x, y, r, lc) { // the park's path, a low stone wall under it
  if (r === 9) { ctx.fillStyle = "#e2d3b4"; ctx.fillRect(x, y, T, 12); ctx.fillStyle = "rgba(90,70,50,.35)"; ctx.fillRect(x, y, T, 2.5); }
  const top = r === 9 ? 12 : 0;
  ctx.fillStyle = "#c3b8a4"; ctx.fillRect(x, y + top, T, T - top);
  ctx.fillStyle = "rgba(70,56,50,.12)"; ctx.fillRect(x, y + (r === 9 ? 12 : 0), T, 2); ctx.fillRect(x, y + (r === 9 ? 22 : 16), T, 1.5); ctx.fillRect(x + ((lc + r) % 2 ? 6 : 20), y + (r === 9 ? 22 : 0), 1.5, r === 9 ? 10 : 16); ctx.fillRect(x + ((lc + r) % 2 ? 22 : 9), y + 16, 1.5, r === 9 ? 0 : 16);
}
function bench(ctx, x, y) { // a park bench, slatted
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const px of [4, 25]) poly(ctx, [[x + px, y + T], [x + px, y + 4], [x + px + 3, y + 4], [x + px + 3, y + T]], "#5c5a60");
  for (const [sy, h] of [[5, 4.5], [11, 4.5], [19, 5]]) poly(ctx, [[x, y + sy], [x + T, y + sy], [x + T, y + sy + h], [x, y + sy + h]], "#7fa06c");
}
function deck(ctx, x, y) { // the roadway: asphalt, the stiffening truss in its orange, a railing
  ctx.fillStyle = "#5d5f66"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#b6b2ac"; ctx.fillRect(x, y, T, 2);
  ctx.fillStyle = ORANGE; ctx.fillRect(x, y + 7, T, 4); ctx.fillRect(x, y + 25, T, 4); ctx.fillRect(x, y + 7, 2.5, 20);
  ctx.strokeStyle = SHADE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 25); ctx.lineTo(x + 16, y + 11); ctx.lineTo(x + T, y + 25); ctx.stroke();
  line(ctx, x, y - 9, x + T, y - 9, FAR, 1.6); for (const dx of [2, 10, 18, 26]) line(ctx, x + dx, y - 9, x + dx, y, FAR, 1.1);
}
function drum(ctx, x, y) { // the painters' drum of International Orange, some of it down the side
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 3, y + T], [x + 3, y + 5], [x + 29, y + 5], [x + 29, y + T]], "#dfe0dc"); ell(ctx, x + 16, y + 5, 13, 4, ORANGE);
  ctx.fillStyle = ORANGE; ctx.fillRect(x + 7, y + 7, 5, 13); ctx.fillRect(x + 12, y + 8, 4, 6); ctx.fillStyle = "rgba(40,40,60,.22)"; ctx.fillRect(x + 4, y + 23, 24, 2);
}
function planks(ctx, x, y, lc) { ctx.fillStyle = "#b98f66"; ctx.fillRect(x, y, T, 6); ctx.fillStyle = "#d3ac82"; ctx.fillRect(x, y, T, 1.8); ctx.fillStyle = "#75706e"; ctx.fillRect(x, y + 6, T, 3); if (lc % 2) { ctx.fillStyle = "rgba(60,40,20,.35)"; ctx.fillRect(x, y, 1.5, 6); } }
function pier(ctx, x, y, r, lc) { // thick planks on timber piles, the bay between them
  const post = lc % 3 === 0;
  if (r === 9) { ctx.fillStyle = "#c3aa8a"; ctx.fillRect(x, y, T, 10); ctx.fillStyle = "#ddc8a8"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "rgba(80,58,40,.35)"; ctx.fillRect(x + 15, y, 1.5, 10); ctx.fillStyle = "#8d755d"; ctx.fillRect(x, y + 10, T, 7); }
  const top = r === 9 ? 17 : 0;
  if (r === 10) { ctx.fillStyle = "#8d755d"; ctx.fillRect(x, y + 8, T, 5); }
  if (post) { ctx.fillStyle = "#7f6953"; ctx.fillRect(x + 10, y + top, 12, T - top); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(x + 11, y + top, 3, T - top); }
}
function crabPot(ctx, x, y) { // a round steel crab pot, its net, an orange float tied on
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x + 1, y + 10, 30, 22, 5); ctx.fillStyle = "#b8c0bd"; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(60,70,80,.55)"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo(x + 3 + k * 7, y + 12); ctx.lineTo(x + 9 + k * 7, y + 30); ctx.moveTo(x + 9 + k * 7, y + 12); ctx.lineTo(x + 3 + k * 7, y + 30); } ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, x + 16, y + 7, 7, 5, "#e08a5a"); line(ctx, x + 16, y + 3, x + 16, y + 11, CREAM, 2.5);
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const d = [LADIES, BRIDGE, PIER].find((d) => on(d, lc));
  if (ch === "#") { if (d === BRIDGE) deck(ctx, x, y); else if (d === PIER) pier(ctx, x, y, r, lc - PIER.c); else if (d) park(ctx, x, y, r, lc); else house(ctx, w, x, y, c, r, lc); }
  else if (ch === "B") (d === BRIDGE ? drum : d === PIER ? crabPot : d ? bench : chimney)(ctx, x, y);
  else if (ch === "=") (d === BRIDGE ? planks : d === PIER ? canopy : redwood)(ctx, x, y, lc);
}

export const SANFRANCISCO = {
  ...rows,
  id: "sanfrancisco",
  blurb: "the Golden Gate Bridge, the Painted Ladies and the pier",
  cover: "tower", // the landmark the home screen shows
  twist: "🌁 The fog rolls in under the Golden Gate!", // what the race says when lap 2 begins
  stars: 23,
  fish: 2700,
  powers: {
    milk: ["Clam Chowder", "🥣", "A 1.5 s trail of spilled clam chowder that slows the cats behind."],
    sits: ["Cable Car", "🚃", "Hop on a cable car: its bell rings, then it rams the cat just ahead."],
    pigeon: ["Wild Parrot", "🦜", "A red-headed parrot flies you over everything for 2 s."],
    catnip: ["Bay Fog", "🌁", "A low bank of bay fog that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH), tw = w.twist;
      if (tw) { g.addColorStop(0, "#8c9ccb"); g.addColorStop(0.4, "#dcb6bf"); g.addColorStop(0.7, "#f7d9b4"); }
      else { g.addColorStop(0, "#93c3d8"); g.addColorStop(0.7, "#eef0e0"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ell(ctx, viewW * 0.22, (tw ? 4.4 : 1.1) * T, 25, 25, tw ? "rgba(255,240,210,.8)" : "rgba(255,252,235,.9)", false);
      marin(ctx, camX, viewW, tw ? "#b7a3b4" : "#b9c4a6");
      // The city. It fades out over the bridge and the pier, which look out on the bay.
      const bay = (BRIDGE.c + PIER.c + PIER.cols) / 2, half = (PIER.c + PIER.cols - BRIDGE.c) / 2;
      const mid = (((camX + viewW / 2 - bay * T) % w.W) + w.W * 1.5) % w.W - w.W / 2; // from the bay's middle, the short way round
      ctx.globalAlpha = Math.max(0, Math.min(1, (Math.abs(mid) / T - half) / 14));
      if (ctx.globalAlpha > 0) city(ctx, camX, viewW, tw ? "#c3aec0" : "#bfd0d3", tw ? "#b09bb3" : "#a9c0c5");
      ctx.globalAlpha = 1;
      ctx.fillStyle = tw ? "#a9a3c2" : "#7fb0bf"; ctx.fillRect(0, WATER, viewW, 12 * T - WATER);
      ctx.fillStyle = "rgba(255,255,255,.28)";
      for (let k = 0; k < 12; k++) { const x = (((hash(k) * (viewW + 60) - camX * (0.3 + 0.05 * (k % 5)) + now / 90) % (viewW + 60)) + viewW + 60) % (viewW + 60) - 40; ctx.fillRect(x, WATER + 10 + (k % 7) * 17, 14 + (k % 5) * 5, 1.8); }
      if (tw) { // the fog on the bay, the hills and towers clear of it
        fogBank(ctx, 0, viewW, 7.3 * T, ROWS * T, 210, now * 0.004 - camX * 0.12, "rgba(238,229,236,.75)");
        fogBank(ctx, 0, viewW, 8.1 * T, ROWS * T, 160, now * 0.008 - camX * 0.2, "rgba(248,241,243,.7)");
      }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "ladies") ladiesBack(ctx, x0, w.twist);
      if (d.kind === "bridge") bridgeBack(ctx, x0, now, w.twist);
      if (d.kind === "pier") pierBack(ctx, x0, now, w.twist);
    },
    tile: drawTile,
    column(ctx, w, c, lc) {
      const x = c * T, bottom = ROWS * T - 22;
      for (let r = 4; r < 9; r++) if (tile(w, c, r) === "=" && (tile(w, c - 1, r) !== "=" || tile(w, c + 1, r) !== "=")) { // a platform stands on a post at each end
        const px = x + (tile(w, c - 1, r) === "=" ? T - 5 : 5); let g = r + 1; while (g < 9 && !"#=".includes(tile(w, c, g))) g++;
        line(ctx, px, r * T + 9, px, g * T, on(BRIDGE, lc) ? "#75706e" : on(PIER, lc) ? "#8a949c" : "#a9694a", 3);
      }
      if (tile(w, c, ROWS - 1) !== "." || on(BRIDGE, lc)) return;
      if (on(PIER, lc)) { // between the pier's halves: a skiff under its canvas cover
        const k = lc - PIER.c - 18; // 0 to 3 along the boat
        ctx.fillStyle = "#6f97a8"; ctx.beginPath(); ctx.moveTo(x, bottom + (k === 0 ? 4 : 0)); ctx.lineTo(x + T, bottom + (k === 3 ? 4 : 0)); ctx.lineTo(x + T, bottom + 8); ctx.lineTo(x, bottom + 8); ctx.fill(); ctx.fillStyle = "#45616e"; ctx.fillRect(x, bottom + 7, T, 2);
        ctx.fillStyle = "#a8745a"; ctx.beginPath(); ctx.moveTo(x, bottom + 9); ctx.lineTo(x + T, bottom + 9); ctx.lineTo(x + (k === 3 ? T - 12 : T), bottom + 22); ctx.lineTo(x + (k === 0 ? 8 : 0), bottom + 22); ctx.fill();
      } else { // between houses: a fruit stand's awning, its crates of oranges
        ctx.fillStyle = "#b3aca2"; ctx.fillRect(x, 10.6 * T, T, 1.4 * T); ctx.fillStyle = "rgba(70,60,60,.14)"; ctx.fillRect(x, 10.6 * T, T, 3);
        ctx.fillStyle = "#b98f66"; ctx.fillRect(x + 3, bottom + 14, 26, 8); for (const dx of [8, 16, 24]) ell(ctx, x + dx, bottom + 14, 4, 4, "#e2a05a", false);
        ctx.fillStyle = "#7d9a80"; ctx.fillRect(x, bottom, T, 9); ctx.fillStyle = CREAM; ctx.fillRect(x + 8, bottom, 8, 9); ctx.fillRect(x + 24, bottom, 8, 9); ctx.fillStyle = "#4f6a57"; ctx.fillRect(x, bottom, T, 2);
      }
    },
    // Power-up reskins: the same rules, San Francisco's look and sound.
    ents: {
      milk(ctx, e) { // spilled chowder: thick and creamy, potato, a clam, a crust of the sourdough bowl
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#f3e2b8", false); ell(ctx, e.x + 9, e.y + 3, 6, 1.4, "#fdf5dc", false);
        ctx.fillStyle = "#e3b95f"; ctx.fillRect(e.x + 4, e.y + 2, 4, 3.5); ctx.fillStyle = "#6f9a55"; for (const [dx, dy] of [[12, 5], [17, 2], [26, 4]]) ctx.fillRect(e.x + dx, e.y + dy, 2.4, 1.4);
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x + 21, e.y + 3, 5.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = "#c07f3f"; ctx.fill(); ctx.stroke();
        ctx.restore();
      },
      catnip(ctx, e, now) { // bay fog: three low banks lying one before another, flat below, billowing on top, sliding slowly
        ctx.save();
        const base = e.y + 16; // about the ground under the cat that let it out
        for (const [k, half, h, drop, top, foot] of [[0, 0.82, 62, 0, "#dbe4f4", "#a3b5d8"], [1, 0.94, 42, 3, "#e8eef9", "#b3c3e2"], [2, 0.8, 24, 6, "#f4f7fd", "#c3d0ea"]]) {
          const x = e.x + Math.sin(now / 1400 + k * 2.1) * 9, w = e.rad * half, y = base + drop, g = ctx.createLinearGradient(0, y - h, 0, y);
          g.addColorStop(0, top); g.addColorStop(1, foot);
          ctx.globalAlpha = Math.min(0.72, e.ttl * 0.4); ctx.fillStyle = g; ctx.beginPath(); // one shape, so its puffs don't show through each other
          ctx.roundRect(x - w, y - 16, w * 2, 16, 8);
          for (let n = 0; n < 7; n++) {
            const u = (n - 3) / 3.6, r = h * (0.5 - 0.24 * u * u) * (0.85 + 0.3 * hash(n * 5 + k * 17)) + 3, px = x + u * w, py = y - Math.max(r, (h - r) * (1 - u * u));
            ctx.moveTo(px + r * 1.25, py); ctx.ellipse(px, py, r * 1.25, r, 0, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a cable car: the closed cabin behind, the open front with the cat at the grip, the raised roof over both
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.fillStyle = "#7c2f35"; ctx.fillRect(-32, -39, 13, 25); ctx.strokeRect(-32, -39, 13, 25); // the cabin and its window
      ctx.fillStyle = "#f6dfa6"; ctx.fillRect(-29.5, -35, 8, 11);
      for (const px of [-2, 28]) line(ctx, px, -14, px, -40, "#d9b56a", 2.2); // brass poles
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-36, -44, 70, 5, 2.5); ctx.fillStyle = "#efe6d0"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-28, -49, 54, 5.5, 2); ctx.fillStyle = "#7c2f35"; ctx.fill(); ctx.stroke(); // the clerestory
      ctx.fillStyle = "#f6dfa6"; for (let k = 0; k < 6; k++) ctx.fillRect(-24 + k * 8.4, -47.4, 5, 2.4);
      for (const wx of [-15, 15]) { ell(ctx, wx, -3.2, 4, 4, "#3a3a42"); line(ctx, wx, -3.2, wx + Math.cos(run) * 3.2, -3.2 + Math.sin(run) * 3.2, "#aaa", 1); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-34, -15, 66, 10, 2); ctx.fillStyle = "#7c2f35"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4b7aa0"; ctx.fillRect(-32, -13.4, 62, 3); ctx.fillStyle = "#e9c877"; ctx.fillRect(-32, -9.6, 62, 1.3);
      ell(ctx, 32, -11, 2.4, 2.4, "#fff6b0");
    },
    fly(ctx, x, y, t) { // a red-masked parakeet: green, its whole face red, a pale hooked bill, a long pointed tail
      const f = Math.sin(t * 15), GREEN = "#5fa83e", DEEP = "#3f8536";
      ctx.save(); ctx.translate(x, y - 1); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      poly(ctx, [[10, -5], [2, -18 - f * 13], [-14, -22 - f * 17], [-7, -4]], DEEP); // the far wing
      poly(ctx, [[-10, -3], [-44, 5], [-40, 9], [-8, 5]], DEEP); line(ctx, -14, 3, -38, 6.6, GREEN, 1.6); // the tail
      for (const fx of [-3, 4]) line(ctx, fx, 5, fx - 1, 13, "#8d7a72", 2.2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-15, 1); ctx.quadraticCurveTo(-4, -12, 12, -13); ctx.lineTo(21, -4); ctx.quadraticCurveTo(12, 10, -4, 8); ctx.quadraticCurveTo(-12, 6, -15, 1); ctx.closePath(); ctx.fillStyle = GREEN; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(25, -14); ctx.quadraticCurveTo(35, -14, 31, -3); ctx.quadraticCurveTo(28, -7, 24, -7); ctx.closePath(); ctx.fillStyle = "#f2dfb8"; ctx.fill(); ctx.stroke(); // the hooked bill
      ell(ctx, 18, -11.5, 9, 8.5, "#d8402f");
      ell(ctx, 20.5, -13, 3.2, 3.2, "#fffaf0", false); ell(ctx, 21, -13, 1.6, 1.8, OUT, false);
      ctx.beginPath(); ctx.moveTo(8, -7); ctx.quadraticCurveTo(-2, -16 - f * 14, -26, -14 - f * 22); ctx.quadraticCurveTo(-18, -2 - f * 6, -7, 2); ctx.closePath(); ctx.fillStyle = "#74bd4c"; ctx.fill(); ctx.stroke(); // the near wing
      line(ctx, 4, -7 - f * 3, -8, -10 - f * 9, "#d8402f", 2.4); // the red at its shoulder
      ctx.restore();
    },
    fx: {
      milk: ["#f3e2b8", "#fdf5dc"],
      catnip: ["#eef3fb", "#d3ddf0", "#b3c3e2"],
      catnipShape: "dot",
      pigeon: ["#5fa83e", "#d8402f", "#a9d886"],
      sits: "CLANG CLANG!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
