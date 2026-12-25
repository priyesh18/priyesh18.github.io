// Beijing: grey-brick hutong houses round their courtyards, the Hall of Prayer at the Temple of Heaven, a run along the
// top of a vermilion palace wall and over its gate, and a corner tower of the Forbidden City across the moat, with the
// Great Wall far off on the hills. Lap 1 is a clear autumn day; from lap 2 dusk falls and the red lanterns light up. A map
// is its track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Beijing",
  seg(sky(5) + `
...........???................
.........=======..............
..............................
......................B.......
##############################
##############################
##############################`, "start"),

  // courtyard houses, the main halls a step higher than the rest
  seg(sky(5, 36) + `
..............???...................
....................................
....................................
.......######.............########..
##############...###################
##############...###################
##############...###################`),

  // The Temple of Heaven: its park at street level, the Hall of Prayer behind on its three terraces
  seg(sky(5, 44) + `
....???...............................fff...
...=====.............................=====..
............................................
.........B.........................B........
############################################
############################################
############################################`, "temple"),

  // a two-storey teahouse
  seg(sky(4) + `
...............??.............
..............................
..............................
............#########.........
............#########..B......
####...##################...##
####...##################...##
####...##################...##`),

  // The palace wall: along its yellow-tiled top, up over the gate, and down again
  seg(sky(4, 44) + `
....................???.....................
...................................fff......
...............##############...............
...............##############...............
############################################
############################################
############################################
############################################`, "wall"),

  // a grape arbour over a courtyard
  seg(sky(5) + `
.........??.............??....
.....==========...............
..............................
..................B...........
########...#############...###
########...#############...###
########...#############...###`),

  // The moat, and the corner tower of the Forbidden City across it
  seg(sky(5, 44) + `
.....??.............................???.....
...======..........................=======..
............................................
............B..................B............
############################################
############################################
############################################`, "moat"),

  // roofs that climb, one step at a time
  seg(sky(4) + `
...............??.............
..............................
..............................
.............######...........
.......############...........
#########################...##
#########################...##
#########################...##`),

  // one arbour above another
  seg(sky(3, 36) + `
...................???..............
.................=========..........
.........fff........................
.......=======......................
....................................
.............................B......
#####################...############
#####################...############
#####################...############`),

  seg(sky(5) + `
.......??.....................
..............................
..............................
............########..........
#######...####################
#######...####################
#######...####################`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const TEMPLE = at("temple"), WALL = at("wall"), MOAT = at("moat");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const paved = (lc) => on(TEMPLE, lc) || on(MOAT, lc);
const topRow = (c) => [6, 7, 8, 9].find((r) => rows.rows[r][c] === "#");

// Everything built is drawn whole, as the landmarks are: arbours and galleries first, so the houses in front hide their
// feet, then the courtyard in every gap, then each run of roofs as whole houses.
const BUILT = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < rows.cols; c++) if (rows.rows[r][c] === "=" && rows.rows[r][c - 1] !== "=") {
  let n = 1; while (rows.rows[r][c + n] === "=") n++;
  BUILT.push({ kind: paved(c) ? "gallery" : "arbour", c, cols: n, r });
}
for (let c = 0, id = 0; c < rows.cols; c++) {
  let n = 1;
  if (rows.rows[ROWS - 1][c] === ".") { while (rows.rows[ROWS - 1][c + n] === ".") n++; BUILT.push({ kind: "court", c, cols: n }); }
  else if (!paved(c) && !on(WALL, c)) {
    while (c + n < rows.cols && topRow(c + n) === topRow(c) && !paved(c + n) && !on(WALL, c + n)) n++;
    const count = Math.max(1, Math.round(n / 7));
    for (let h = 0; h < count; h++, id++) { const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count); BUILT.push({ kind: "house", c: c + from, cols: to - from, r: topRow(c), id }); }
  }
  c += n - 1;
}

const TILES = (tw) => (tw ? "#7c7f8d" : "#868e92"), RIBS = (tw) => (tw ? "#6b6e7d" : "#737b80"), MARBLE = "#f0ebe0", SHADE = "#cfc8bb", RED = "#a94f41", GOLD = "#dcb464", BLUE = "#51719c", YELLOW = "#d9a94e";
const FLOOR = 9 * T; // the ground of the park and the moat's bank

// ---- shared pieces
// A Chinese roof seen from the front: concave slopes, ribs of round tiles running down to the eave. lift turns its corners
// up; sag bows the eave down instead, for a round roof. e and t are half its width at the eave and at the top.
function roof(ctx, cx, eave, e, top, t, main, rib, { lift = 0, sag = 0, gap = 7 } = {}) {
  const h = eave - top, mid = (s) => [cx + s * (t + (e - t) * 0.36), top + h * 0.66];
  ctx.beginPath(); ctx.moveTo(cx - t, top); ctx.lineTo(cx + t, top); ctx.quadraticCurveTo(...mid(1), cx + e, eave - lift);
  if (lift) { ctx.lineTo(cx + e, eave - lift + 3); ctx.quadraticCurveTo(cx + e * 0.86, eave, cx + e * 0.66, eave); ctx.lineTo(cx - e * 0.66, eave); ctx.quadraticCurveTo(cx - e * 0.86, eave, cx - e, eave - lift + 3); ctx.lineTo(cx - e, eave - lift); }
  else ctx.quadraticCurveTo(cx, eave + sag * 2, cx - e, eave);
  ctx.quadraticCurveTo(...mid(-1), cx - t, top); ctx.closePath();
  ctx.fillStyle = main; ctx.fill();
  ctx.save(); ctx.clip(); ctx.strokeStyle = rib; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let n = Math.floor(e / gap), k = -n; k <= n; k++) { const f = k / n; ctx.moveTo(cx + f * t, top); ctx.quadraticCurveTo(cx + f * (t + (e - t) * 0.36), top + h * 0.66, cx + f * e, eave + sag); }
  ctx.stroke(); ctx.restore();
}
function lantern(ctx, x, y, lit, s = 1) { // a round red paper lantern with gilt caps and a tassel; lit, it glows, but only just past its own edge
  if (lit) { const g = ctx.createRadialGradient(x, y, 3 * s, x, y, 15 * s); g.addColorStop(0, "rgba(255,176,92,.6)"); g.addColorStop(1, "rgba(255,176,92,0)"); ctx.fillStyle = g; ctx.fillRect(x - 15 * s, y - 15 * s, 30 * s, 30 * s); }
  line(ctx, x, y - 9 * s, x, y - 5 * s, "#6b4a3a", 1); line(ctx, x, y + 5 * s, x, y + 10 * s, lit ? "#f0b95e" : "#c79a55", 1.3);
  ell(ctx, x, y, 6.4 * s, 5.4 * s, lit ? "#e8503a" : "#b4483c", false); ell(ctx, x, y, 3 * s, 5.4 * s, lit ? "#ffa45e" : "#c25a4a", false);
  ctx.fillStyle = lit ? "#ffd889" : GOLD; ctx.fillRect(x - 3 * s, y - 6.4 * s, 6 * s, 1.8 * s); ctx.fillRect(x - 3 * s, y + 4.6 * s, 6 * s, 1.8 * s);
}
function lattice(ctx, x, y, wd, h, lit, frame = "#8d5045") { // a papered lattice window
  ctx.fillStyle = frame; ctx.fillRect(x - 1.5, y - 1.5, wd + 3, h + 3);
  ctx.fillStyle = lit ? "#f6d291" : "#ddd3bd"; ctx.fillRect(x, y, wd, h);
  ctx.fillStyle = frame; ctx.globalAlpha = 0.55; for (let k = 5; k < wd - 1; k += 5) ctx.fillRect(x + k, y, 1, h); for (let k = 5; k < h - 1; k += 5) ctx.fillRect(x, y + k, wd, 1); ctx.globalAlpha = 1;
}
const arch = (ctx, cx, base, wd, h) => { ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.lineTo(cx - wd / 2, base - h + wd / 2); ctx.arc(cx, base - h + wd / 2, wd / 2, Math.PI, 0); ctx.lineTo(cx + wd / 2, base); ctx.fill(); };
function cypress(ctx, x, base, h, tw) { // one of the park's old cypresses
  ctx.fillStyle = tw ? "#6f665f" : "#8b7a68"; ctx.fillRect(x - 2.5, base - h * 0.34, 5, h * 0.34);
  ctx.fillStyle = tw ? "#64807a" : "#84a083"; for (const [dx, f, rx] of [[-3, 0.4, 0.2], [4, 0.53, 0.19], [-2, 0.67, 0.16], [1, 0.82, 0.11]]) ell(ctx, x + dx, base - h * f, h * rx, h * 0.17, null, false), ctx.fill();
}
function willow(ctx, x, base, h, tw, now) { // a willow on the moat's bank, its fronds hanging
  ctx.strokeStyle = tw ? "#6b625c" : "#86745f"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x - 5, base - h * 0.4, x + 3, base - h * 0.75); ctx.stroke();
  const leaf = tw ? "#6f8a78" : "#9fb285", sway = Math.sin(now / 1300 + x) * 2.5;
  ctx.fillStyle = leaf; ctx.beginPath(); ctx.ellipse(x + 2, base - h * 0.78, h * 0.34, h * 0.2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = leaf; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath();
  for (let k = -4; k <= 4; k++) { const px = x + 2 + k * h * 0.078, end = base - h * (0.2 + hash(k + 9) * 0.22); ctx.moveTo(px, base - h * 0.78); ctx.quadraticCurveTo(px + k * 1.6, base - h * 0.6, px + k * 1.8 + sway, end); }
  ctx.stroke(); ctx.lineCap = "butt";
}

// ---- sky: hills with the Great Wall along their crest, then the low grey roofs of the old city
const crest = (x) => 6.3 * T - 34 * Math.sin(x / 150) - 20 * Math.sin(x / 67 + 1) - 9 * Math.sin(x / 31 + 2);
function hills(ctx, camX, viewW, tw) {
  const off = camX * 0.05, H = (sx) => crest(sx + off);
  ctx.fillStyle = tw ? "#968ba4" : "#b7c8c4"; ctx.beginPath(); ctx.moveTo(0, 12 * T); for (let x = 0; x <= viewW + 6; x += 6) ctx.lineTo(x, H(x)); ctx.lineTo(viewW + 6, 12 * T); ctx.fill();
  const stone = tw ? "#b7a09c" : "#d2d2c3", dark = tw ? "#98858c" : "#b6bbae"; // the wall follows every rise and dip
  const run = (dy, wd, color, dash) => { ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.setLineDash(dash); ctx.lineDashOffset = off % 6; ctx.beginPath(); for (let x = -6 - (off % 6); x <= viewW + 6; x += 6) ctx.lineTo(x, H(x) + dy); ctx.stroke(); };
  run(-3, 8, stone, []); run(0, 2, dark, []); run(-8, 3, stone, [3, 3]); ctx.setLineDash([]);
  for (let k = Math.floor(off / 250); k < (off + viewW) / 250 + 1; k++) { // watchtowers, square, with two windows
    const x = k * 250 + hash(k) * 90 - off, y = H(x);
    ctx.fillStyle = stone; ctx.fillRect(x - 10, y - 21, 20, 25); ctx.fillRect(x - 12, y - 23, 24, 3); for (let m = 0; m < 4; m++) ctx.fillRect(x - 12 + m * 6.7, y - 27, 4, 5);
    ctx.fillStyle = dark; arch(ctx, x - 4.5, y - 7, 4, 7); arch(ctx, x + 4.5, y - 7, 4, 7);
  }
  const near = camX * 0.09; ctx.fillStyle = tw ? "#8b8099" : "#a6bab3"; ctx.beginPath(); ctx.moveTo(0, 12 * T);
  for (let x = 0; x <= viewW + 10; x += 10) ctx.lineTo(x, 7.6 * T - 16 * Math.sin((x + near) / 190 + 2) - 9 * Math.sin((x + near) / 83));
  ctx.lineTo(viewW + 10, 12 * T); ctx.fill();
}
function oldCity(ctx, camX, viewW, tw) {
  const step = 92, off = camX * 0.2, base = 10 * T, c = tw ? "#7d768b" : "#9aa9a8", tree = tw ? "#74788a" : "#93aa9c";
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const x = k * step - off, h = 44 + hash(k * 7) * 22, wd = step * (1.08 + hash(k * 3) * 0.2);
    if (hash(k * 13) > 0.45) { ctx.fillStyle = tree; ctx.beginPath(); ctx.arc(x + wd * 0.9, base - h - 4, 15 + hash(k) * 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = c; ctx.fillRect(x + 4, base - h, wd - 8, h + 80);
    ctx.beginPath(); ctx.moveTo(x - 4, base - h + 2); ctx.quadraticCurveTo(x + 8, base - h - 2, x + 13, base - h - 13); ctx.lineTo(x + wd - 13, base - h - 13); ctx.quadraticCurveTo(x + wd - 8, base - h - 2, x + wd + 4, base - h + 2); ctx.fill();
    ctx.fillStyle = tw ? "#968fa2" : "#b2bfbc"; ctx.fillRect(x + 11, base - h - 14, wd - 22, 2.5); // the ridge catches the light
  }
}

// ---- landmarks, drawn behind the tiles
function temple(ctx, x0, tw) { // the Hall of Prayer for Good Harvests, in metres (s pixels each): three round roofs of blue tile over red columns, on three marble terraces
  const s = 7, cx = x0 + 22 * T, y = (m) => FLOOR - m * s, box = (h, m0, m1, c) => { ctx.fillStyle = c; ctx.fillRect(cx - h * s, y(m1), h * 2 * s, (m1 - m0) * s); };
  const marble = tw ? "#d9cfcb" : MARBLE, shade = tw ? "#b4a9ad" : SHADE, blue = tw ? "#4a608a" : BLUE, rib = tw ? "#3f537a" : "#456389", red = tw ? "#9a4a45" : "#b05a4b", dark = tw ? "#7f3d3d" : "#914538", band = tw ? "#4f7480" : "#5e8d8a", gold = tw ? "#dcae62" : GOLD;
  ctx.save();
  for (const [c, h] of [[1.5, 88], [4.6, 104], [8.3, 82], [35.6, 84], [39.8, 106], [42.6, 90]]) cypress(ctx, x0 + c * T, FLOOR, h, tw);
  for (const [k, half] of [[0, 43], [1, 36], [2, 29]]) { // the terraces, each with its balustrade
    const m = k * 2;
    box(half, m, m + 1.7, marble); box(half + 0.5, m + 1.5, m + 2, shade); box(half, m, m + 0.35, shade);
    ctx.fillStyle = marble; ctx.fillRect(cx - half * s, y(m + 3), half * 2 * s, 2.5); for (let x = -half * s; x <= half * s; x += 9) ctx.fillRect(cx + x - 1.5, y(m + 3.3), 3, 1.3 * s);
  }
  ctx.fillStyle = marble; ctx.beginPath(); ctx.moveTo(cx - 6.5 * s, FLOOR); ctx.lineTo(cx - 5 * s, y(6)); ctx.lineTo(cx + 5 * s, y(6)); ctx.lineTo(cx + 6.5 * s, FLOOR); ctx.fill(); // the stairs, a carved ramp down the middle
  ctx.fillStyle = shade; for (let m = 0.4; m < 6; m += 0.62) ctx.fillRect(cx - (6.3 - m * 0.24) * s, y(m), (12.6 - m * 0.48) * s, 1.2);
  ctx.fillStyle = marble; ctx.beginPath(); ctx.moveTo(cx - 1.5 * s, FLOOR); ctx.lineTo(cx - 1.2 * s, y(6)); ctx.lineTo(cx + 1.2 * s, y(6)); ctx.lineTo(cx + 1.5 * s, FLOOR); ctx.fill();
  box(12.2, 6, 13, dark); // the round hall: red columns, lattice doors between them, closer together towards the sides
  for (let k = 0; k < 7; k++) { const a = ((k - 3) / 7) * Math.PI, wd = Math.cos(a) * 4.4 * s, x = cx + Math.sin(a) * 12.4 * s; ctx.fillStyle = tw ? "#e9b974" : "#c98a62"; ctx.fillRect(x - wd / 2, y(11.2), wd, 3.1 * s); ctx.fillStyle = red; for (let q = 1; q < 4; q++) ctx.fillRect(x - wd / 2 + (wd * q) / 4 - 0.7, y(11.2), 1.4, 3.1 * s); }
  for (let k = 0; k <= 7; k++) { const x = cx + Math.sin(((k - 3.5) / 7) * Math.PI) * 11.9 * s; ctx.fillStyle = red; ctx.fillRect(x - 2.4, y(13), 4.8, 7 * s); }
  const storey = (half, m0, m1) => { box(half, m0, m1, band); ctx.fillStyle = gold; for (let x = -half + 0.8; x < half; x += 1.7) ctx.fillRect(cx + x * s, y((m0 + m1) / 2) - 1, 5, 2); };
  storey(12.2, 12, 13.2); storey(10.6, 16.6, 19.6); storey(7.8, 23, 25.8);
  const tier = (eave, e, top, t) => { roof(ctx, cx, y(eave), e * s, y(top), t * s, blue, rib, { sag: 3, gap: 6 }); ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - e * s, y(eave)); ctx.quadraticCurveTo(cx, y(eave) + 6, cx + e * s, y(eave)); ctx.stroke(); };
  tier(13.2, 17.5, 17.2, 10.8); tier(19.6, 14, 23.6, 8); tier(25.8, 11, 35, 0.9);
  ctx.fillStyle = tw ? "#3d4f75" : "#3f5c86"; ctx.fillRect(cx - 1.3 * s, y(25.2), 2.6 * s, 2.9 * s); ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 1.3 * s, y(25.2), 2.6 * s, 2.9 * s); // the name board under the top eave
  box(1.3, 34.8, 35.5, gold); box(0.8, 35.5, 36.2, gold); ell(ctx, cx, y(37.1), 1.15 * s, 1.1 * s, gold, false); box(0.35, 38, 38.9, gold); // the gilded finial
  ctx.restore();
}
function gateWall(ctx, x0, tw) { // the vermilion wall under its yellow tiles, a three-arched gate in the middle
  const wd = 44 * T, wall = tw ? "#9c483f" : "#b85f4c", low = tw ? "#87403c" : "#a65344", tiles = tw ? "#c9964e" : YELLOW, rib = tw ? "#ad7f45" : "#c0913f", bright = tw ? "#efc47c" : "#f3d587", green = tw ? "#4f706c" : "#6a9184", stone = tw ? "#c3b7b4" : "#ded6c8";
  const capped = (x, y, w, h) => { // a coping of glazed tiles
    ctx.fillStyle = tiles; ctx.fillRect(x, y, w, h); ctx.fillStyle = rib; for (let k = 4; k < w; k += 8) ctx.fillRect(x + k, y + 5, 2, h - 5);
    ctx.fillStyle = bright; ctx.fillRect(x, y, w, 4.5); ctx.fillStyle = rib; for (let k = 3; k < w; k += 8) { ctx.beginPath(); ctx.arc(x + k + 2, y + h, 3, 0, 7); ctx.fill(); }
  };
  ctx.save();
  for (const [c, h] of [[3, 60], [7.2, 82], [10.8, 66], [31.6, 74], [35.4, 60], [40.6, 84]]) cypress(ctx, x0 + c * T, 8 * T + 24, h + 24, tw);
  ctx.fillStyle = wall; ctx.fillRect(x0, 8 * T, wd, 4 * T); ctx.fillStyle = low; ctx.fillRect(x0, 8 * T + 20, wd, 6); ctx.fillStyle = stone; ctx.fillRect(x0, 12 * T - 18, wd, 18); ctx.fillStyle = "rgba(80,60,60,.16)"; for (let k = 0; k < 44; k += 2) ctx.fillRect(x0 + k * T, 12 * T - 18, 1.5, 18);
  capped(x0, 8 * T, wd, 20);
  const gx = x0 + 15 * T, gw = 14 * T, cx = gx + gw / 2; // the gate, half as high again
  ctx.fillStyle = tw ? "#a54d42" : "#c06752"; ctx.fillRect(gx + 5, 7 * T, gw - 10, 5 * T);
  ctx.fillStyle = green; ctx.fillRect(gx + 5, 7 * T + 4, gw - 10, 13); ctx.fillStyle = tw ? "#d1a660" : GOLD; for (let k = 0; k < 19; k++) ctx.fillRect(gx + 12 + k * 23, 7 * T + 9, 11, 3);
  ctx.fillStyle = stone; ctx.fillRect(gx + 5, 12 * T - 22, gw - 10, 22);
  for (const [dx, aw, ah] of [[-4.5 * T, 58, 94], [0, 72, 110], [4.5 * T, 58, 94]]) { // the archways: marble round red doors with gilt studs
    ctx.fillStyle = stone; arch(ctx, cx + dx, 12 * T, aw + 12, ah + 6); ctx.fillStyle = tw ? "#7c3835" : "#92443a"; arch(ctx, cx + dx, 12 * T, aw, ah);
    ctx.fillStyle = tw ? "#d1a660" : GOLD; for (let r = 0; r < 4; r++) for (const q of [-0.36, -0.22, -0.08, 0.08, 0.22, 0.36]) { ctx.beginPath(); ctx.arc(cx + dx + q * aw, 12 * T - 14 - r * 14, 1.7, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgba(50,20,20,.35)"; ctx.fillRect(cx + dx - 0.8, 12 * T - ah, 1.6, ah);
  }
  roof(ctx, cx, 7 * T + 3, gw / 2 + 9, 6 * T, gw / 2 - 3, tiles, rib, { lift: 6, gap: 8 }); ctx.fillStyle = bright; ctx.fillRect(gx, 6 * T, gw, 5);
  for (const d of [-1, 1]) { ctx.fillStyle = tiles; ctx.beginPath(); ctx.moveTo(cx + d * (gw / 2), 6 * T + 6); ctx.lineTo(cx + d * (gw / 2), 6 * T - 5); ctx.quadraticCurveTo(cx + d * (gw / 2 - 5), 6 * T - 8, cx + d * (gw / 2 - 11), 6 * T); ctx.lineTo(cx + d * (gw / 2 - 11), 6 * T + 6); ctx.fill(); } // the ridge's dragon-tail ends
  for (const c of [2, 5.4, 8.8, 12.2, 31.8, 35.2, 38.6, 42]) lantern(ctx, x0 + c * T, 9.6 * T, tw, 1.15);
  for (const d of [-2.25, 2.25]) lantern(ctx, cx + d * T, 8.7 * T, tw, 1.35);
  ctx.restore();
}
function moat(ctx, x0, tw, now) { // the corner tower on the city wall, both walls running away from us, the moat at their foot
  const s = 8.4, cx = x0 + 21.5 * T, water = 8.15 * T, y = (m) => water - m * s, L = x0 + 0.5 * T, R = x0 + 43.5 * T;
  const tiles = tw ? "#c9964e" : YELLOW, rib = tw ? "#ad7f45" : "#c0913f", red = tw ? "#9a4a45" : "#b05a4b", green = tw ? "#4f706c" : "#6a9184", gold = tw ? "#dcae62" : GOLD, brick = tw ? "#8f8890" : "#b9b5ab", side = tw ? "#7f7985" : "#a6a39b", marble = tw ? "#cfc5c4" : "#e9e3d7";
  const box = (h, m0, m1, c) => { ctx.fillStyle = c; ctx.fillRect(cx - h * s, y(m1), h * 2 * s, (m1 - m0) * s); };
  ctx.save();
  ctx.fillStyle = tw ? "#7d8596" : "#a9c3c0"; ctx.fillRect(x0, water - 14, 44 * T, FLOOR - water + 14); // the moat, still
  for (const [end, c] of [[L, brick], [R, side]]) { // the wall, lower the further off
    const far = 5.2, d = Math.sign(end - cx);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx, y(0)); ctx.lineTo(cx, y(9)); ctx.lineTo(end, y(far + 1)); ctx.lineTo(end, y(1)); ctx.fill();
    for (let f = 0.02; f < 1; f += 0.028) { const x = cx + (end - cx) * f, h = 9 - (8 - far) * f; ctx.fillRect(x - 3.4, y(h + 0.95), 6.8, 1.2 * s); } // battlements
    ctx.strokeStyle = "rgba(70,60,70,.12)"; ctx.lineWidth = 1.2; for (const h of [2.2, 4.4, 6.6]) { ctx.beginPath(); ctx.moveTo(cx, y(h)); ctx.lineTo(cx + d * Math.abs(end - cx), y(1 + (h / 9) * far)); ctx.stroke(); }
  }
  ctx.fillStyle = tw ? "rgba(150,95,85,.3)" : "rgba(225,205,165,.4)"; for (let k = 0; k < 5; k++) ctx.fillRect(cx - (60 - k * 9) + Math.sin(now / 900 + k) * 3, water + 5 + k * 5, 120 - k * 18, 2); // the tower mirrored in it
  ctx.fillStyle = "rgba(255,255,255,.3)"; for (let k = 0; k < 8; k++) ctx.fillRect(x0 + (3 + k * 5) * T + Math.sin(now / 1200 + k * 2) * 8, water + 7 + (k % 3) * 6, 22, 1.4);
  // the tower: a marble foot, red columns, three tiers of yellow eaves, a gable to the front, a gilt finial
  const tier = (eave, e, top, t) => { roof(ctx, cx, y(eave), e * s, y(top), t * s, tiles, rib, { lift: 8, gap: 6 }); ctx.fillStyle = rib; ctx.fillRect(cx - e * 0.66 * s, y(eave) - 1, e * 1.32 * s, 2); };
  const gable = (dx, eave, half, h) => { const x = cx + dx * s; ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(x - half * s * 0.8, y(eave)); ctx.lineTo(x, y(eave + h * 0.92)); ctx.lineTo(x + half * s * 0.8, y(eave)); ctx.fill(); ctx.fillStyle = gold; ell(ctx, x, y(eave + h * 0.36), 2.4, 2.4, gold, false); ctx.strokeStyle = tiles; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(x - half * s, y(eave) - 1); ctx.quadraticCurveTo(x - half * s * 0.35, y(eave + h * 0.45), x, y(eave + h)); ctx.quadraticCurveTo(x + half * s * 0.35, y(eave + h * 0.45), x + half * s, y(eave) - 1); ctx.stroke(); };
  box(9.4, 9, 10.2, marble);
  box(8, 10.2, 14.6, red); for (let k = -4; k < 4; k++) lattice(ctx, cx + (k * 2 + 0.45) * s, y(13.4), 1.1 * s, 2.1 * s, tw, tw ? "#7f3d3d" : "#914538");
  box(8, 14, 15, green); tier(14.8, 11, 17.2, 7);
  box(6.6, 17.2, 18.6, green); tier(18.4, 9, 20.6, 5.6);
  box(5.2, 20.6, 21.8, green); tier(21.6, 7.4, 23.6, 4.8); roof(ctx, cx, y(23.5), 5 * s, y(26.2), 4.4 * s, tiles, rib, { gap: 6 });
  ctx.fillStyle = rib; ctx.fillRect(cx - 4.7 * s, y(26.6), 9.4 * s, 4); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + d * 4.8 * s, y(26.1)); ctx.lineTo(cx + d * 4.9 * s, y(27.4)); ctx.quadraticCurveTo(cx + d * 4.3 * s, y(27.6), cx + d * 3.9 * s, y(26.4)); ctx.fill(); }
  gable(0, 22.6, 2.8, 4); gable(0, 15.4, 2.5, 2.3);
  box(0.75, 26.6, 27.1, gold); ell(ctx, cx, y(27.8), 5.5, 6, gold, false); box(0.2, 28, 29.2, gold);
  for (const [c, h] of [[0.8, 128], [11.2, 92], [33.2, 96], [43.2, 132]]) willow(ctx, x0 + c * T, FLOOR, h, tw, now);
  ctx.restore();
}

// ---- the hutongs
const BRICK = ["#bdb7ac", "#b3aea6", "#c4bcae"]; // grey brick, close in tone
function house(ctx, x, wd, r, id, tw) { // a courtyard house: a grey tiled roof with a run of ridge tiles on top, brick or a red timber front, sometimes the street gate
  const y = r * T, foot = 12 * T - 9, deep = 27, tall = r < 9, twoUp = r === 7, wall = BRICK[Math.floor(hash(id * 7 + 3) * 3)];
  ctx.save();
  ctx.fillStyle = wall; ctx.fillRect(x, y + 12, wd, foot - y - 12); ctx.fillStyle = "rgba(70,60,70,.3)"; ctx.fillRect(x, y + 12, 1.5, foot - y - 12); ctx.fillRect(x + wd - 1.5, y + 12, 1.5, foot - y - 12);
  ctx.fillStyle = "rgba(90,80,80,.13)"; for (let by = y + deep + 10, k = 0; by < foot; by += 9, k++) for (let bx = x + 8 + hash(id + k * 5) * 30; bx < x + wd - 24; bx += 46 + hash(id * 3 + k) * 30) ctx.fillRect(bx, by, 15, 1.4); // a few courses of brick
  const front = (y0, y1, rail) => { // a hall's timber front: red columns, papered lattice between them
    const n = Math.max(3, Math.round((wd - 30) / 56)), b = (wd - 28) / n, h = y1 - y0;
    ctx.fillStyle = tw ? "#8f4840" : "#a75a4c"; ctx.fillRect(x + 14, y0, wd - 28, h);
    for (let k = 0; k < n; k++) lattice(ctx, x + 14 + k * b + 9, y0 + 11, b - 18, h - (rail ? 25 : 27), tw && hash(id * 5 + k + r) > 0.35, tw ? "#74403a" : "#8d5045");
    ctx.fillStyle = tw ? "#567570" : "#76998c"; ctx.fillRect(x + 14, y0, wd - 28, 5.5);
    if (rail) { ctx.fillStyle = tw ? "#567570" : "#76998c"; ctx.fillRect(x + 14, y1 - 11, wd - 28, 2.5); for (let q = x + 18; q < x + wd - 16; q += 8) ctx.fillRect(q, y1 - 11, 2, 11); }
  };
  const tiled = (ty, h) => { // the roof: ribs of round tiles, their ends a dotted line along the eave
    ctx.fillStyle = "rgba(60,50,60,.22)"; ctx.fillRect(x, ty + h, wd, 5);
    ctx.fillStyle = RIBS(tw); ctx.fillRect(x, ty, wd, h); ctx.fillStyle = TILES(tw); ctx.beginPath(); ctx.moveTo(x + 3, ty); ctx.lineTo(x + wd - 3, ty); ctx.quadraticCurveTo(x + wd - 2, ty + h * 0.7, x + wd + 3, ty + h); ctx.lineTo(x - 3, ty + h); ctx.quadraticCurveTo(x + 2, ty + h * 0.7, x + 3, ty); ctx.fill();
    ctx.fillStyle = RIBS(tw); for (let k = 9; k < wd - 4; k += 8) ctx.fillRect(x + k, ty + 5, 2.4, h - 5);
    ctx.fillStyle = "#a4abac"; for (let k = 5; k < wd - 2; k += 8) { ctx.beginPath(); ctx.arc(x + k, ty + h, 2.6, 0, 7); ctx.fill(); }
  };
  if (twoUp) { front(y + 30, y + 82, true); tiled(y + 80, 15); front(y + 99, foot, false); }
  else if (tall) front(y + 32, foot, false);
  else {
    const n = Math.floor(wd / T), door = id % 3 === 1 ? x + wd / 2 : null;
    if (door) { // the street gate: a red double door with brass rings, a green lintel, two steps
      ctx.fillStyle = tw ? "#8a8488" : "#a39d95"; ctx.fillRect(door - 27, foot - 53, 54, 53);
      ctx.fillStyle = tw ? "#567570" : "#76998c"; ctx.fillRect(door - 21, foot - 51, 42, 8); ctx.fillStyle = GOLD; for (const d of [-10, 7]) ctx.fillRect(door + d, foot - 48.5, 3.5, 3.5);
      ctx.fillStyle = tw ? "#93423a" : RED; ctx.fillRect(door - 19, foot - 43, 38, 43); ctx.fillStyle = "rgba(50,20,20,.4)"; ctx.fillRect(door - 0.8, foot - 43, 1.6, 43);
      for (const d of [-5, 5]) ell(ctx, door + d, foot - 21, 2.3, 2.3, GOLD, false);
      ctx.fillStyle = "#d6d0c4"; ctx.fillRect(door - 24, foot - 4, 48, 4);
      for (const d of [-37, 37]) lantern(ctx, door + d, foot - 41, tw, 1.1);
    }
    for (const f of door ? (n > 6 ? [0.12, 0.88] : []) : n > 5 ? [0.27, 0.73] : [0.5]) lattice(ctx, x + wd * f - 12, foot - 45, 24, 19, tw && hash(id * 11 + f * 10) > 0.4); // small high windows onto the lane
  }
  if (tall) for (const f of [0, 1]) lantern(ctx, x + (f ? wd - 14 : 14), twoUp ? y + 112 : y + 50, tw, 1.1);
  tiled(y, deep);
  ctx.fillStyle = TILES(tw); for (const d of [0, 1]) { const ex = d ? x + wd - 1 : x + 1, q = d ? -1 : 1; ctx.beginPath(); ctx.moveTo(ex, y + 5); ctx.lineTo(ex - q * 3, y - 5); ctx.quadraticCurveTo(ex + q * 3, y - 2, ex + q * 11, y); ctx.lineTo(ex + q * 11, y + 5); ctx.fill(); } // the ridge's ends tip up
  ctx.fillStyle = tw ? "#c4c1c2" : "#d2d3cd"; ctx.fillRect(x, y, wd, 4.5); ctx.fillStyle = "rgba(60,60,70,.35)"; ctx.fillRect(x, y + 4.5, wd, 1.4); // the pale ridge the cats run along
  ctx.fillStyle = tw ? "#9d9797" : "#c2bbae"; ctx.fillRect(x, foot, wd, 9); ctx.fillStyle = "rgba(60,50,60,.2)"; ctx.fillRect(x, foot, wd, 1.5); // the lane
  ctx.restore();
}
function court(ctx, x, wd, tw) { // a gap is a courtyard: a low screen wall behind, a great red drum to bounce off
  const y = ROWS * T - 22, mid = x + wd / 2, half = wd / 2 - 8;
  ctx.fillStyle = tw ? "#a8a0a0" : "#c6c0b5"; ctx.fillRect(x, y - 24, wd, 46); ctx.fillStyle = TILES(tw); ctx.fillRect(x, y - 30, wd, 8); ctx.fillStyle = RIBS(tw); for (let k = 4; k < wd; k += 8) ctx.fillRect(x + k, y - 27, 2.4, 5);
  ctx.fillStyle = tw ? "#a5443a" : "#b9503f"; ctx.beginPath(); ctx.moveTo(mid - half + 3, y + 3); ctx.quadraticCurveTo(mid - half - 5, y + 13, mid - half + 4, y + 22); ctx.lineTo(mid + half - 4, y + 22); ctx.quadraticCurveTo(mid + half + 5, y + 13, mid + half - 3, y + 3); ctx.fill();
  ctx.fillStyle = GOLD; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(mid - half + 7 + (k * (half * 2 - 14)) / 8, y + 9.5, 1.7, 0, 7); ctx.fill(); }
  for (const d of [-0.5, 0.5]) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mid + d * half, y + 15.5, 3, 0, 7); ctx.stroke(); }
  ell(ctx, mid, y + 3, half, 5, "#8c3b32", false); ell(ctx, mid, y + 2, half - 1.5, 4, "#f3e6c8", false); // its skin
}
function arbour(ctx, x, wd, y, base, tw) { // a grape arbour in the courtyard behind: poles, crossbars, leaves and a few bunches
  const wood = tw ? "#8a6b58" : "#a68566";
  for (let k = 0, n = Math.max(1, Math.round(wd / 130)); k <= n; k++) line(ctx, x + 5 + (k * (wd - 10)) / n, y + 4, x + 5 + (k * (wd - 10)) / n, base, wood, 4);
  for (let k = 8; k < wd; k += 15) { const h = hash(k + x); ell(ctx, x + k, y + 9 + h * 3, 9.5, 6 + h * 3, k % 2 ? (tw ? "#5f7d6c" : "#8aa676") : (tw ? "#587364" : "#7d9a6d"), false); }
  ctx.fillStyle = tw ? "#6b5a7a" : "#85719a"; for (let k = 30; k < wd - 10; k += 62) for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [-1.5, 6], [1.5, 6], [0, 9.5]]) { ctx.beginPath(); ctx.arc(x + k + dx, y + 16 + dy, 2.7, 0, 7); ctx.fill(); }
  ctx.fillStyle = wood; ctx.fillRect(x, y, wd, 6); ctx.fillStyle = tw ? "#cfae8d" : "#dcbf98"; ctx.fillRect(x, y, wd, 2.5);
}
function gallery(ctx, x, wd, y, tw) { // a painted garden gallery: a grey tiled roof on slim red columns
  const green = tw ? "#567570" : "#76998c", red = tw ? "#93423a" : RED, n = Math.round(wd / 52);
  for (let k = 0; k <= n; k++) { ctx.fillStyle = red; ctx.fillRect(x + 6 + (k * (wd - 16)) / n, y + 20, 4, FLOOR - y - 20); }
  ctx.fillStyle = green; ctx.fillRect(x + 6, y + 21, wd - 12, 7); ctx.fillStyle = GOLD; for (let k = 16; k < wd - 16; k += 20) ctx.fillRect(x + k, y + 23.5, 8, 2);
  ctx.fillStyle = red; ctx.fillRect(x + 6, FLOOR - 14, wd - 12, 2.5); // a low bench rail
  roof(ctx, x + wd / 2, y + 21, wd / 2 + 7, y, wd / 2 - 2, TILES(tw), RIBS(tw), { lift: 5, gap: 8 });
  ctx.fillStyle = tw ? "#c4c1c2" : "#d2d3cd"; ctx.fillRect(x, y, wd, 4.5);
  lantern(ctx, x + wd / 2, y + 38, tw, 1.05);
}

// ---- tiles
function paving(ctx, x, y, r, lc, tw) { // the park's and the bank's grey stone, a pale kerb to run on
  ctx.fillStyle = r === 9 ? (tw ? "#aaa2a3" : "#cbc4b7") : tw ? "#8f888d" : "#b3ada3"; ctx.fillRect(x, y, T + 0.6, T + 0.6);
  ctx.fillStyle = "rgba(70,60,70,.13)"; ctx.fillRect(x, y + T - 1.5, T, 1.5); if ((lc + r) % 2) ctx.fillRect(x, y, 1.5, T);
  if (r === 9) { ctx.fillStyle = tw ? "#dcd3cd" : "#f3eee2"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(70,60,70,.2)"; ctx.fillRect(x, y + 5, T, 1.5); }
}
function coop(ctx, x, y) { // a pigeon coop on the roof: slatted wood, a grey pigeon looking out
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 3, y + T], [x + 3, y + 8], [x + 29, y + 8], [x + 29, y + T]], "#c69c6d"); poly(ctx, [[x, y + 9], [x + 4, y + 2], [x + 28, y + 2], [x + 32, y + 9]], "#8b7564");
  ctx.fillStyle = "#54463f"; ctx.fillRect(x + 7, y + 13, 18, 14);
  ell(ctx, x + 15, y + 23, 6, 4.5, "#a9b2bb", false); ell(ctx, x + 19, y + 18, 3.2, 3.2, "#8693a0", false); ell(ctx, x + 20, y + 17.5, 0.9, 0.9, OUT, false); poly(ctx, [[x + 22, y + 17.5], [x + 25, y + 19], [x + 22, y + 19.5]], "#e0a458");
  ctx.fillStyle = "#a57d55"; ctx.fillRect(x + 5, y + 26, 22, 2.5);
}
function vat(ctx, x, y) { // a great bronze water vat with a lion's-head ring, on a stone foot
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 6, y + T], [x + 8, y + 26], [x + 24, y + 26], [x + 26, y + T]], "#d9d1c4");
  ctx.beginPath(); ctx.moveTo(x + 3, y + 6); ctx.quadraticCurveTo(x - 1, y + 22, x + 9, y + 27); ctx.lineTo(x + 23, y + 27); ctx.quadraticCurveTo(x + 33, y + 22, x + 29, y + 6); ctx.closePath(); ctx.fillStyle = "#c59a52"; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 1, y + 2, 30, 5, 2.5); ctx.fillStyle = "#dfb76c"; ctx.fill(); ctx.stroke();
  ell(ctx, x + 16, y + 14, 3, 3, "#dfb76c"); ctx.beginPath(); ctx.arc(x + 16, y + 19, 3.4, 0, 7); ctx.stroke();
}
function lion(ctx, x, y) { // a stone guardian lion, sitting on its plinth
  const S = "#cfc9be", D = "#aaa398";
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ctx.lineJoin = "round";
  poly(ctx, [[x + 3, y + T], [x + 3, y + 25], [x + 29, y + 25], [x + 29, y + T]], D);
  ell(ctx, x + 5.5, y + 13, 2.8, 4, D); // its tail, curled up behind
  ctx.beginPath(); ctx.moveTo(x + 5, y + 25); ctx.quadraticCurveTo(x + 3, y + 16, x + 11, y + 11); ctx.lineTo(x + 23, y + 12); ctx.lineTo(x + 24, y + 25); ctx.closePath(); ctx.fillStyle = S; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 10, y + 21.5, 5, Math.PI, 0.6); ctx.stroke(); ell(ctx, x + 25, y + 23, 3.4, 2.3, S);
  ctx.beginPath(); for (let k = 0; k <= 9; k++) { const a = (k / 9) * Math.PI * 2, b = a - Math.PI / 9, px = x + 15 + Math.cos(a) * 8, py = y + 7 + Math.sin(a) * 8; k ? ctx.quadraticCurveTo(x + 15 + Math.cos(b) * 12, y + 7 + Math.sin(b) * 12, px, py) : ctx.moveTo(px, py); } ctx.fillStyle = D; ctx.fill(); ctx.stroke(); // the curly mane
  ctx.beginPath(); ctx.moveTo(x + 14, y + 2); ctx.quadraticCurveTo(x + 21, y - 1, x + 23, y + 4); ctx.lineTo(x + 28, y + 5); ctx.quadraticCurveTo(x + 30, y + 8, x + 27, y + 9); ctx.lineTo(x + 24, y + 9.5); ctx.lineTo(x + 27, y + 12); ctx.quadraticCurveTo(x + 21, y + 15, x + 16, y + 12); ctx.closePath(); ctx.fillStyle = S; ctx.fill(); ctx.stroke(); // its face, the mouth open
  ell(ctx, x + 21, y + 5, 1.2, 1.4, OUT, false); ell(ctx, x + 28, y + 5.8, 1.3, 1.1, OUT, false);
}
function drawTile(ctx, w, ch, c, r, x, y, lc) { // the houses, the wall, the arbours and the galleries are drawn whole, as decos
  if (ch === "B") (on(TEMPLE, lc) ? vat : on(MOAT, lc) ? lion : coop)(ctx, x, y);
  if (ch === "#" && paved(lc)) paving(ctx, x, y, r, lc, w.twist);
}

export const BEIJING = {
  ...rows,
  decos: [...rows.decos, ...BUILT],
  id: "beijing",
  blurb: "the hutongs, the Temple of Heaven and a palace wall",
  cover: "temple", // the landmark the home screen shows
  twist: "🏮 Dusk falls: the red lanterns light up!", // what the race says when lap 2 begins
  stars: 38,
  fish: 4500,
  powers: {
    sits: ["Pedal Rickshaw", "🚲", "Hop in a pedal rickshaw: its bell rings, then it rams the cat just ahead."],
    milk: ["Soy Milk", "🥛", "A 1.5 s trail of spilled soy milk and fried dough sticks that slows the cats behind."],
    pigeon: ["Dragon Kite", "🐉", "A long dragon kite flies you over everything for 2 s."],
    catnip: ["Firecracker Smoke", "🧨", "A cloud of firecracker smoke that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, 9 * T), tw = w.twist;
      if (tw) { g.addColorStop(0, "#58698f"); g.addColorStop(0.5, "#a896a8"); g.addColorStop(1, "#f0bd94"); }
      else { g.addColorStop(0, "#9cc4d8"); g.addColorStop(0.6, "#d3e3e0"); g.addColorStop(1, "#f5ead2"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      if (!tw) for (let k = 0; k < 3; k++) { // a few thin high clouds
        const span = viewW + 500, x = (((k * 0.37 + 0.12) * span + now * 0.003 - camX * 0.03) % span + span) % span - 250;
        ell(ctx, x, (0.3 + k * 0.9) * T, 110 - k * 16, 4.5, "rgba(255,255,255,.5)", false); ell(ctx, x + 50, (0.3 + k * 0.9) * T - 5, 56, 4, "rgba(255,255,255,.45)", false);
      }
      hills(ctx, camX, viewW, tw); oldCity(ctx, camX, viewW, tw);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      const wd = d.cols * T, tw = w.twist;
      if (d.kind === "temple") temple(ctx, x0, tw);
      if (d.kind === "wall") gateWall(ctx, x0, tw);
      if (d.kind === "moat") moat(ctx, x0, tw, now);
      if (d.kind === "arbour") arbour(ctx, x0, wd, d.r * T, 11.5 * T, tw);
      if (d.kind === "gallery") gallery(ctx, x0, wd, d.r * T, tw);
      if (d.kind === "court") court(ctx, x0, wd, tw);
      if (d.kind === "house") house(ctx, x0, wd, d.r, d.id, tw);
    },
    tile: drawTile,
    column() {},
    // Power-up reskins: the same rules, Beijing's look and sound.
    ents: {
      milk(ctx, e) { // soy milk, and the youtiao it's served with: two sticks of fried dough, joined down the middle
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18.5, 5, "#d9c69c", false); ell(ctx, e.x + 14, e.y + 3.6, 17.5, 4.3, "#fbf3de", false);
        ctx.translate(e.x + 17, e.y); ctx.scale(0.78, 0.78); ctx.rotate(-0.25); ctx.lineCap = "round";
        for (const [c, wd] of [[OUT, 6.6], ["#d99a45", 4.4]]) for (const dy of [-2, 2]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(-10, dy); ctx.quadraticCurveTo(-5, dy - 1.6, 0, dy); ctx.quadraticCurveTo(5, dy + 1.6, 10, dy); ctx.stroke(); }
        line(ctx, -9, 0, 9, 0, "#a96a28", 1.1); line(ctx, -7, -3, -3, -3.4, "#f2c67c", 1.2); line(ctx, 3, -2.4, 7, -2.6, "#f2c67c", 1.2);
        ctx.restore();
      },
      catnip(ctx, e, now) { // soft grey puffs, scraps of red paper, and the string of firecrackers they came from
        ctx.save();
        for (let k = 0; k < 11; k++) { const a = k * 2.4, rr = Math.sqrt((k + 0.5) / 11) * 0.62, b = Math.sin(now / 500 + k) * 3; const x = e.x + Math.cos(a) * e.rad * rr, y = e.y + Math.sin(a) * e.rad * rr * 0.66 + b, r = e.rad * 0.36, g = ctx.createRadialGradient(x, y, r * 0.35, x, y, r); g.addColorStop(0, k % 3 ? "rgba(240,236,232,1)" : "rgba(212,206,210,1)"); g.addColorStop(1, k % 3 ? "rgba(240,236,232,0)" : "rgba(212,206,210,0)"); ctx.globalAlpha = Math.min(0.55, e.ttl * 0.35); ell(ctx, x, y, r, r, g, false); }
        ctx.globalAlpha = Math.min(1, e.ttl * 0.6); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
        const top = e.y - e.rad * 0.5; line(ctx, e.x, top - 6, e.x, top + 58, "#8a6a48", 1.6); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
        for (let k = 0; k < 6; k++) for (const d of [-1, 1]) { ctx.save(); ctx.translate(e.x, top + k * 9.5); ctx.rotate(d * (0.95 + Math.sin(now / 160 + k) * 0.08)); ctx.fillStyle = "#d8412f"; ctx.fillRect(-2.7, 2, 5.4, 12); ctx.strokeRect(-2.7, 2, 5.4, 12); ctx.fillStyle = "#f3c65a"; ctx.fillRect(-2.2, 3.6, 4.4, 2); ctx.restore(); }
        for (let k = 0; k < 18; k++) { // the paper, drifting down
          const q = (now / 2600 + hash(k * 5)) % 1; ctx.save(); ctx.translate(e.x + (hash(k * 3) - 0.5) * e.rad * 1.5 + Math.sin(now / 400 + k) * 4, e.y + (q - 0.5) * e.rad * 1.05); ctx.rotate(now / 500 + k); ctx.fillStyle = k % 4 ? "#d8412f" : "#ef7a5e"; ctx.fillRect(-3, -1.8, 6, 3.6); ctx.restore();
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a pedal rickshaw: the cat on its bench under the red canopy, two wheels behind, the driver's half in front
      const RIDE = "#c23f33", STEEL = "#4d5563";
      const wheel = (x, y, r) => { ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, x, y, r, r, null); ctx.strokeStyle = "#39404c"; ctx.lineWidth = 2.4; ell(ctx, x, y, r - 1, r - 1, null); for (let k = 0; k < 3; k++) { const a = run + (k * Math.PI) / 3; line(ctx, x - Math.cos(a) * (r - 2), y - Math.sin(a) * (r - 2), x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), "#9aa3ad", 0.9); } };
      for (const px of [-23, 17]) line(ctx, px, -12, px, -42, "#d8b25e", 2.2); // the canopy's poles
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-31, -39); ctx.quadraticCurveTo(-29, -50, -4, -51); ctx.quadraticCurveTo(21, -50, 25, -39); ctx.closePath(); ctx.fillStyle = RIDE; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-31, -39.5); for (let k = 0; k < 8; k++) ctx.quadraticCurveTo(-27.5 + k * 7, -32, -24 + k * 7, -39.5); ctx.closePath(); ctx.fillStyle = "#f0c868"; ctx.fill(); ctx.stroke(); // a gold fringe
      line(ctx, 18, -8, 34, -8, STEEL, 2.6); line(ctx, 41, -7, 36, -27, STEEL, 2.4); line(ctx, 29, -8, 30, -18, STEEL, 2.2); line(ctx, 30, -17, 38, -19, STEEL, 2.2); // the frame, the fork, the saddle post
      line(ctx, 36, -27, 31, -29, STEEL, 2.4); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ell(ctx, 37, -29, 2.3, 2.3, "#ffd84a"); ctx.beginPath(); ctx.roundRect(25, -20.5, 9, 3.4, 1.7); ctx.fillStyle = "#6b4a3a"; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-29, -23); ctx.lineTo(-24, -23); ctx.lineTo(-21, -14); ctx.lineTo(19, -14); ctx.lineTo(17, -5); ctx.lineTo(-24, -5); ctx.closePath(); ctx.fillStyle = RIDE; ctx.fill(); ctx.stroke(); // the bench
      line(ctx, -21, -10, 16, -10, "#f0c868", 1.6);
      wheel(-9, -6.5, 7.5); wheel(41, -6, 7);
    },
    fly(ctx, x, y, t) { // a dragon kite: a carved head, and behind it a long chain of painted discs, each on a feathered cane, all rippling
      const N = 8, P = (k) => [13 - k * 7.6, -7 + Math.sin(t * 7 - k * 0.75) * (2 + k * 0.75) - k * 0.9];
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.lineJoin = "round"; ctx.lineCap = "round";
      line(ctx, 11, -2, 4, 13, "#f7efe0", 1.2); line(ctx, -9, -2, -3, 14, "#f7efe0", 1.2); // the lines the cat holds on by
      for (let k = N - 1; k >= 0; k--) {
        const [px, py] = P(k), r = 7.8 - k * 0.5;
        line(ctx, px + 1.5, py - r - 6, px - 1.5, py + r + 6, "#7a5228", 1.8); ctx.strokeStyle = OUT; ctx.lineWidth = 0.9;
        ell(ctx, px + 1.7, py - r - 6, 1.6, 2.8, "#fff4dc"); ell(ctx, px - 1.7, py + r + 6, 1.6, 2.8, "#fff4dc");
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(px, py, r * 0.74, r, 0.1, 0, 7); ctx.fillStyle = k % 2 ? "#f0b63f" : "#d8412f"; ctx.fill(); ctx.stroke();
        ell(ctx, px, py, r * 0.36, r * 0.5, k % 2 ? "#d8412f" : "#4f9a8f", false);
      }
      const [tx, ty] = P(N - 1); for (const d of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(tx - 3, ty); ctx.quadraticCurveTo(tx - 6, ty + d, tx - 9, ty + d * 1.6 + Math.sin(t * 9 + d) * 2); ctx.strokeStyle = "#d8412f"; ctx.lineWidth = 1.8; ctx.stroke(); }
      const [, hy] = P(0); ctx.translate(20, hy - 1); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; // the head
      for (const [a, b] of [[-3, -20], [3, -21]]) { ctx.beginPath(); ctx.moveTo(a - 1, -8); ctx.quadraticCurveTo(a - 6, -14, b < -20 ? -3 : -10, b); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = "#f0c868"; ctx.lineWidth = 2; ctx.stroke(); } // antlers
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; poly(ctx, [[-4, -8], [-12, -9], [-7, -4], [-13, -1], [-7, 1], [-11, 7], [-3, 6]], "#4f9a8f"); // the mane
      ctx.beginPath(); ctx.moveTo(-5, -9); ctx.quadraticCurveTo(4, -12, 8, -6); ctx.lineTo(17, -6); ctx.quadraticCurveTo(21, -3, 17, 0); ctx.lineTo(7, 1); ctx.lineTo(15, 4); ctx.quadraticCurveTo(12, 9, 2, 8); ctx.quadraticCurveTo(-6, 6, -5, -9); ctx.closePath(); ctx.fillStyle = "#e8503a"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff8ec"; for (const q of [9, 12.5]) { ctx.beginPath(); ctx.moveTo(q, 0.6); ctx.lineTo(q + 2.8, 0.4); ctx.lineTo(q + 1.4, 3); ctx.fill(); }
      ell(ctx, 4, -6, 3.1, 3.1, "#fff8ec"); ell(ctx, 5, -6, 1.4, 1.7, OUT, false); ell(ctx, 16.5, -5, 1.8, 1.5, "#f0b63f");
      ctx.beginPath(); ctx.moveTo(16, -1); ctx.quadraticCurveTo(22, 4, 16, 10 + Math.sin(t * 8) * 2); ctx.strokeStyle = "#f0c868"; ctx.lineWidth = 1.5; ctx.stroke(); // a whisker
      ctx.restore();
    },
    fx: {
      milk: ["#f6ecd2", "#fffaf0", "#d99a45"],
      catnip: ["#d8412f", "#ef7a5e", "#eeeae6"],
      catnipShape: "shard",
      pigeon: ["#d8412f", "#f0b63f", "#fff4dc"],
      sits: "DING-A-LING!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
