// Mexico City: the flat-roofed painted houses of Coyoacan with water tanks on their roofs, the Angel of Independence on
// its stepped base, the Palacio de Bellas Artes, and Xochimilco, where the track drops onto the trajineras. The volcanoes
// stand far behind. Lap 1 is a clear morning; lap 2 is dusk on the Day of the Dead: marigold garlands and candles. A map is
// its track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Mexico City",
  seg(sky(5) + `
.................???..........
................=====.........
..............................
..........................B...
##############################
##############################
##############################`, "start"),

  // a taller house, then a lane with a market stall in it
  seg(sky(5, 34) + `
...................???............
..................======..........
......########....................
......########..............B.....
##################...#############
##################...#############
##################...#############`),

  // The Angel of Independence: up the steps of its base, round the column, down again
  seg(sky(6, 40) + `
................??....??................
...............##########..fff..........
..........####################..........
########################################
########################################
########################################`, "angel"),

  seg(sky(5, 32) + `
..........fff...................
................................
.........#####..........??......
...B.....###########............
#######..###########..##########
#######..###########..##########
#######..###########..##########`),

  // The Palacio de Bellas Artes across its square
  seg(sky(5, 46) + `
.....??................................??.....
...======............................=====....
..............................................
..........B......................B............
##############################################
##############################################
##############################################`, "bellasartes"),

  // roofs on two levels, a terrace on the higher one
  seg(sky(3, 36) + `
................??..................
..............=======...............
....................................
....................................
..........############..............
.....####################.......B...
#########################...########
#########################...########
#########################...########`),

  // Xochimilco: down onto the trajineras, along their decks or over their roofs, across a chinampa and up the far quay
  seg(sky(6, 62) + `
.........??.........................???.......................
.....==========....===========....==========..................
....................................................??........
####...................fff................................####
################..#############..############...##############
################..#############..############...##############`, "xochimilco"),

  seg(sky(6) + `
..........??.......fff........
................########......
.........#####..########......
######...#####..########..####
######...#####..########..####
######...#####..########..####`),

  seg(sky(5, 36) + `
......???...........................
....=======.........................
....................######..........
............B.......######..........
##############..##############..####
##############..##############..####
##############..##############..####`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const ANGEL = at("angel"), PALACE = at("bellasartes"), CANAL = at("xochimilco");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const paved = (lc) => on(ANGEL, lc) || on(PALACE, lc) || on(CANAL, lc);
const topRow = (c) => [5, 6, 7, 8, 9].find((r) => rows.rows[r][c] === "#");

// Each run of roofs is split into whole houses, and every lane between them has a market stall: all drawn whole, as landmarks are.
const HOUSES = [], STALLS = [];
for (let c = 0, id = 0; c < rows.cols; ) {
  let n = 1;
  if (paved(c)) { c++; continue; }
  while (c + n < rows.cols && topRow(c + n) === topRow(c) && !paved(c + n)) n++;
  if (!topRow(c)) STALLS.push({ kind: "stall", c, cols: n });
  else {
    const count = Math.max(1, Math.round(n / 7));
    for (let h = 0; h < count; h++, id++) { const from = Math.round((h * n) / count); HOUSES.push({ kind: "house", c: c + from, cols: Math.round(((h + 1) * n) / count) - from, top: topRow(c), id }); }
  }
  c += n;
}
const BOATS = [[4, 12, "LUPITA"], [18, 13, "MARGARITA"], [33, 12, "CARMELITA"]], CHINAMPA = [48, 10]; // Xochimilco, in tiles from its start

const WALLS = [["#dba386", "#bd8068"], ["#e8c797", "#c99a70"], ["#d9a096", "#b87d74"], ["#eed6b2", "#cfa27c"]]; // each wall and the darker band along its foot
const LIME = "#fbf1df", STONE = "#e9dcc8", TEZONTLE = "#b8958a", IRON = "#5d5560", GOLD = "#d9ad58", ROSE = "#cf6f8c", LEAF = "#7f9a6b", WATER = "#86aba0";
const PETALS = ["#e8892b", "#f2a93b", "#f7c255"]; // marigolds
const GROUND = 9 * T, FOOT = 12 * T;

// ---- lap 2: marigolds and candles
function flowers(ctx, pts, r = 2.8) { // marigold heads at these points
  PETALS.forEach((color, n) => {
    ctx.fillStyle = color; ctx.beginPath();
    pts.forEach(([x, y], k) => { if (k % 3 === n) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } });
    ctx.fill();
  });
}
function garland(ctx, x0, x1, y, sag = 9, step = 64) { // swags of marigolds, the same length each
  const n = Math.max(1, Math.round((x1 - x0) / step)), wd = (x1 - x0) / n, pts = [];
  for (let k = 0; k < n; k++) for (let j = 0; j < 12; j++) { const u = j / 12; pts.push([x0 + (k + u) * wd, y + 4 * sag * u * (1 - u)]); }
  flowers(ctx, pts);
}
const petals = (ctx, x0, x1, y) => { // loose petals lying along an edge
  const pts = []; for (let x = x0 + 4, k = Math.floor(x0 / T); x < x1 - 2; x += 8, k++) if (hash(k * 7) > 0.5) pts.push([x + hash(k) * 4, y]);
  flowers(ctx, pts, 1.6);
};
function candle(ctx, x, y, s = 1) { // a small candle in a glass, its foot at y
  for (const g of [15, 10, 6]) ell(ctx, x, y - 8 * s, g * s, g * s, "rgba(255,206,120,.13)", false);
  ctx.fillStyle = "#f6dfb6"; ctx.fillRect(x - 2.5 * s, y - 7 * s, 5 * s, 7 * s); ctx.fillStyle = "#c98a5a"; ctx.fillRect(x - 2.5 * s, y - 2.5 * s, 5 * s, 2.5 * s);
  ell(ctx, x, y - 10 * s, 1.6 * s, 2.8 * s, "#ffc552", false);
}

// ---- sky: Iztaccihuatl and Popocatepetl, then the city with the Torre Latinoamericana
function volcanoes(ctx, camX, viewW, tw, now) {
  const step = 2100, off = camX * 0.05, rock = tw ? "#9585a6" : "#aebcc9", snow = tw ? "#dcc3cc" : "#eef1ef", base = 9.5 * T;
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const x = k * step - off + 90;
    const shape = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([px, py], n) => (n ? ctx.lineTo(x + px, base - py) : ctx.moveTo(x + px, base - py))); ctx.fill(); };
    // Iztaccihuatl, the sleeping woman: her head, breast, knees and feet along the ridge
    shape([[-60, 0], [30, 70], [70, 112], [92, 126], [110, 121], [124, 108], [142, 112], [168, 142], [188, 148], [212, 136], [244, 116], [276, 112], [300, 120], [318, 114], [344, 92], [370, 90], [388, 78], [440, 40], [540, 0]], rock);
    shape([[78, 115], [92, 126], [110, 121], [124, 108], [142, 112], [168, 142], [188, 148], [212, 136], [244, 116], [276, 112], [300, 120], [318, 114], [330, 102], [306, 108], [286, 101], [262, 106], [240, 104], [222, 118], [204, 122], [190, 132], [176, 124], [160, 122], [144, 102], [124, 99], [106, 111], [92, 112]], snow);
    // Popocatepetl, an even cone with a thread of steam
    ctx.fillStyle = rock; ctx.beginPath(); ctx.moveTo(x + 420, base); ctx.quadraticCurveTo(x + 560, base - 62, x + 622, base - 172); ctx.lineTo(x + 634, base - 167); ctx.lineTo(x + 648, base - 174); ctx.quadraticCurveTo(x + 710, base - 62, x + 860, base); ctx.fill();
    shape([[601, 138], [622, 172], [634, 167], [648, 174], [668, 138], [658, 128], [650, 137], [640, 118], [630, 134], [620, 124], [612, 136]], snow);
    ctx.fillStyle = tw ? "rgba(240,215,215,.35)" : "rgba(255,255,255,.55)";
    for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.ellipse(x + 637 + j * 13 + Math.sin(now / 2500 + j) * 2, base - 180 - j * 6, 7 + j * 3.6, 5 + j * 1.6, -0.2, 0, 7); ctx.fill(); }
  }
}
function city(ctx, camX, viewW, para, step, tallest, color, church) { // flat roofs to the horizon, here and there a church
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 20 + hash(k * 7 + step) * tallest, x = k * step - off, wd = step * (0.8 + hash(k * 3) * 0.3);
    ctx.fillRect(x, GROUND - h, wd, h + 120); if (hash(k * 5) > 0.5) ctx.fillRect(x + wd * 0.6, GROUND - h - 7, 10, 8);
    if (church && (k % 9 + 9) % 9 === 4) { // a parish church: two square bell towers in stages with a low front between them, its dome behind
      const cx = x + wd / 2, y = GROUND - 46; ctx.fillRect(cx - 24, y, 62, 70); ctx.beginPath(); ctx.arc(cx + 26, y, 11, Math.PI, 0); ctx.fill();
      for (const d of [-24, 0]) { ctx.fillRect(cx + d, y - 16, 14, 18); ctx.fillRect(cx + d + 2.5, y - 27, 9, 12); ctx.fillRect(cx + d - 1, y - 17, 16, 2); ctx.beginPath(); ctx.moveTo(cx + d + 2, y - 27); ctx.lineTo(cx + d + 7, y - 37); ctx.lineTo(cx + d + 12, y - 27); ctx.fill(); }
    }
  }
}
function latino(ctx, camX, viewW, tw) { // the Torre Latinoamericana: a slim glass tower on two setbacks, its lookout and its tall mast
  const step = 1500, off = camX * 0.16, glass = tw ? "#8f86a8" : "#a9bcc6", band = tw ? "#a79bb8" : "#c0ced3";
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const cx = k * step - off + 700, box = (a, h0, h1) => { ctx.fillStyle = glass; ctx.fillRect(cx - a, GROUND - h1, a * 2, h1 - h0); ctx.fillStyle = band; for (let h = h0 + 5; h < h1 - 2; h += 6) ctx.fillRect(cx - a + 2, GROUND - h, a * 2 - 4, 1.6); };
    box(29, -60, 52); box(18, 52, 158); box(13, 158, 174); box(7, 174, 184);
    ctx.fillStyle = glass; ctx.fillRect(cx - 20, GROUND - 160, 40, 3); ctx.fillRect(cx - 3, GROUND - 200, 6, 17); ctx.fillRect(cx - 1.2, GROUND - 238, 2.4, 40);
  }
}

// ---- landmarks and houses, drawn behind the tiles
const arch = (ctx, cx, base, wd, h) => { // a round-headed opening
  ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.lineTo(cx - wd / 2, base - h + wd / 2); ctx.arc(cx, base - h + wd / 2, wd / 2, Math.PI, 0); ctx.lineTo(cx + wd / 2, base); ctx.fill();
};
function trees(ctx, x0, x1, base, color, tall) { // a soft row of round tree tops
  ctx.fillStyle = color; ctx.beginPath();
  for (let x = x0, k = 0; x < x1; x += 34, k++) { const h = tall * (0.7 + hash(k * 13 + 5) * 0.5); ctx.moveTo(x + 24, base - h); ctx.ellipse(x, base - h, 24, 17, 0, 0, 7); ctx.rect(x - 2, base - h, 4, h); }
  ctx.fill();
}

function house(ctx, w, d, x) { // lime-washed cornice, tall windows behind iron grilles, one wooden door, a darker band along the foot
  const { id, cols, top } = d, wd = cols * T, y = top * T, [wall, band] = WALLS[(id * 3 + Math.floor(hash(id * 7) * 2)) % 4], tw = w.twist;
  ctx.fillStyle = wall; ctx.fillRect(x, y, wd + 0.6, FOOT - y);
  ctx.fillStyle = band; ctx.fillRect(x, FOOT - 24, wd + 0.6, 18); ctx.fillStyle = "#c9b9a6"; ctx.fillRect(x, FOOT - 6, wd + 0.6, 6);
  ctx.fillStyle = "rgba(90,50,40,.2)"; ctx.fillRect(x, y + 12, wd, 2); ctx.fillRect(x, y + 12, 1.5, FOOT - y - 18);
  ctx.fillStyle = band; ctx.fillRect(x, y + 5, wd + 0.6, 7); ctx.fillStyle = LIME; ctx.fillRect(x, y, wd + 0.6, 5);
  const window = (cx, foot, h, lit) => {
    ctx.fillStyle = LIME; ctx.fillRect(cx - 12, foot - h - 4, 24, h + 6); ctx.fillStyle = lit ? "#f8d08a" : "#7c7f8b"; ctx.fillRect(cx - 8, foot - h, 16, h);
    ctx.fillStyle = IRON; for (const dx of [-4.5, -0.6, 3.3]) ctx.fillRect(cx + dx, foot - h, 1.2, h); ctx.fillRect(cx - 8, foot - h * 0.55, 16, 1.2);
    ctx.fillStyle = STONE; ctx.fillRect(cx - 14, foot + 1, 28, 3.5);
    if (tw && lit) candle(ctx, cx, foot + 1, 0.8);
  };
  const door = 1 + Math.floor(hash(id * 19) * (cols - 2)), sx = (k) => x + (k + 0.5) * T;
  for (let k = cols % 2; k < cols; k++) if (Math.abs(k - door) % 2 === 0 && k !== door && k > 0 && k < cols - 1) window(sx(k), FOOT - 36, 36, tw && hash(id * 5 + k) > 0.45);
  if (top < 8) for (let k = 1; k < cols - 1; k++) if (Math.abs(k - door) % 2 === 0) window(sx(k), y + 60, 32, tw && hash(id * 3 + k) > 0.55);
  ctx.fillStyle = LIME; arch(ctx, sx(door), FOOT - 6, 32, 56); ctx.fillStyle = "#9a6a4c"; arch(ctx, sx(door), FOOT - 6, 24, 51);
  ctx.fillStyle = "#7f543c"; ctx.fillRect(sx(door) - 0.8, FOOT - 56, 1.6, 50); ctx.fillRect(sx(door) - 12, FOOT - 42, 24, 1.5);
  if (tw) { garland(ctx, x + 3, x + wd - 3, y + 14, 8); petals(ctx, x, x + wd, y + 2.5); candle(ctx, sx(door) - 21, FOOT - 5); candle(ctx, sx(door) + 21, FOOT - 5); }
  else if (hash(id * 23) > 0.6) { // bougainvillea hanging over one corner
    const s = hash(id * 29) > 0.5 ? [x + 2, 1] : [x + wd - 2, -1];
    for (let k = 0; k < 11; k++) ell(ctx, s[0] + s[1] * (3 + hash(k * 3 + id) * 30), y + 12 + hash(k * 7 + id) * (28 - k * 1.5), 5, 4.2, k % 4 ? (k % 2 ? "#c9758f" : "#d98ba0") : LEAF, false);
  }
}
function stall(ctx, x, wd) { // a market stall in the lane: its taut pink tarpaulin is what a cat bounces off
  const y = FOOT - 20, mid = x + wd / 2;
  ctx.fillStyle = "#8d7468"; ctx.fillRect(x + 6, y + 2, 2.5, 20); ctx.fillRect(x + wd - 8.5, y + 2, 2.5, 20);
  ctx.fillStyle = "#a97b58"; ctx.fillRect(x + 11, y + 13, wd - 22, 8); for (let k = 0, px = x + 16; px < x + wd - 14; px += 9, k++) ell(ctx, px, y + 12, 4.5, 4.5, k % 2 ? "#e2a14f" : "#a9b573", false);
  const cloth = (h, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.quadraticCurveTo(mid, y + 5, x + wd - 1, y); ctx.lineTo(x + wd - 1, y + h); ctx.quadraticCurveTo(mid, y + h + 5, x + 1, y + h); ctx.fill(); };
  cloth(8, ROSE); cloth(3, "#ecb3c1");
}

function angel(ctx, x0, tw) { // El Angel: a stepped round base, a square pedestal with seated figures, the fluted column, the gilt angel holding up a laurel crown
  const cx = x0 + 20 * T, step = 7 * T, stone = tw ? "#d9c6bd" : "#ece2d2", shade = tw ? "#b99f9d" : "#cfc0ac", bronze = tw ? "#77706f" : "#8a8d80", gold = tw ? "#f0be62" : GOLD;
  trees(ctx, x0 + 0.6 * T, x0 + 39.6 * T, GROUND, tw ? "#83866f" : "#a3b596", 44);
  // the base, whose steps are the track
  for (const [half, r] of [[10, 8], [5, 7]]) {
    const y = r * T, h = GROUND - y;
    ctx.fillStyle = stone; ctx.fillRect(cx - half * T, y, half * 2 * T, h); ctx.fillStyle = shade; for (let k = 11; k < h; k += 10) ctx.fillRect(cx - half * T, y + k, half * 2 * T, 1.6);
    ctx.fillStyle = shade; ctx.fillRect(cx - half * T, y + 5, half * 2 * T, 2); ctx.fillStyle = "#fffaf0"; ctx.fillRect(cx - half * T, y, half * 2 * T, 5);
  }
  const box = (a, y0, y1, c) => { ctx.fillStyle = c; ctx.fillRect(cx - a, step - y1, a * 2, y1 - y0); };
  box(36, 0, 8, shade); box(33, 8, 12, stone); box(23, 12, 46, stone); box(15, 18, 40, shade); box(26, 46, 51, shade); box(24, 51, 54, stone);
  for (const s of [-1, 1]) { // the seated bronze figures at the corners
    const bx = cx + s * 29; ctx.fillStyle = bronze; ctx.beginPath(); ctx.moveTo(bx - 6, step - 12); ctx.lineTo(bx - 5, step - 25); ctx.quadraticCurveTo(bx, step - 32, bx + 5, step - 25); ctx.lineTo(bx + 6, step - 12); ctx.fill(); ell(ctx, bx, step - 32, 3, 3.4, bronze, false);
  }
  box(11, 54, 58, shade); box(8.5, 58, 62, stone);
  ctx.fillStyle = stone; ctx.beginPath(); ctx.moveTo(cx - 7.5, step - 62); ctx.lineTo(cx - 6, step - 158); ctx.lineTo(cx + 6, step - 158); ctx.lineTo(cx + 7.5, step - 62); ctx.fill();
  ctx.fillStyle = shade; for (const dx of [-3.6, -0.6, 2.6]) ctx.fillRect(cx + dx, step - 157, 1.2, 95); for (const h of [84, 108, 132]) ctx.fillRect(cx - 7.4, step - h, 14.8, 2.5);
  ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(cx - 6, step - 157); ctx.lineTo(cx - 11, step - 167); ctx.lineTo(cx + 11, step - 167); ctx.lineTo(cx + 6, step - 157); ctx.fill(); box(12, 167, 170, stone); box(6, 170, 176, stone);
  // the angel, 7 m of gilt bronze on one toe
  ctx.save(); ctx.translate(cx, step - 176); ctx.scale(1.12, 1.12); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const deep = tw ? "#cf9749" : "#bd9449";
  for (const d of [-1, 1]) { ctx.fillStyle = deep; ctx.beginPath(); ctx.moveTo(d * 2, -29); ctx.quadraticCurveTo(d * 10, -36, d * 17, -47); ctx.quadraticCurveTo(d * 20, -33, d * 15, -20); ctx.quadraticCurveTo(d * 12, -14, d * 9, -12); ctx.quadraticCurveTo(d * 8, -20, d * 2, -24); ctx.fill(); } // tall wings, folded back
  line(ctx, -3, -29, -10, -25, gold, 2.6); line(ctx, -10, -25, -14, -29, gold, 2.2); ell(ctx, -14.5, -30.5, 1.7, 1.7, gold, false); // the broken chain in one hand
  line(ctx, 3, -30, 6, -39, gold, 2.6); line(ctx, 6, -39, 7, -48, gold, 2.2); ctx.strokeStyle = gold; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(7.4, -52, 3.6, 0, 7); ctx.stroke(); // the laurel crown in the other
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(-4.4, -31); ctx.quadraticCurveTo(-2, -23, -3, -20); ctx.quadraticCurveTo(-6.5, -11, -7, -5); ctx.lineTo(-1.5, -7); ctx.lineTo(-0.5, 0); ctx.lineTo(1.6, 0); ctx.lineTo(3, -7); ctx.lineTo(6.5, -4); ctx.quadraticCurveTo(5.5, -13, 3, -20); ctx.quadraticCurveTo(2, -23, 4.4, -31); ctx.fill();
  line(ctx, 0.6, -18, 0.2, -8, deep, 1); line(ctx, -2.6, -21, 2.6, -21, deep, 1);
  ell(ctx, 0, -35.5, 3, 3.6, gold, false); ctx.fillRect(-1.4, -33, 2.8, 3);
  ctx.restore();
  if (tw) {
    garland(ctx, cx - 26, cx + 26, step - 44, 7, 26); garland(ctx, cx - 10 * T + 4, cx - 5 * T, 8 * T + 9, 8, 52); garland(ctx, cx + 5 * T, cx + 10 * T - 4, 8 * T + 9, 8, 52); garland(ctx, cx - 5 * T + 4, cx + 5 * T - 4, step + 9, 8, 52);
    for (const u of [-4.3, -3.4, -2.5, 2.5, 3.4, 4.3]) candle(ctx, cx + u * T, step); for (const u of [-9, -7.5, 7.5, 9]) candle(ctx, cx + u * T, 8 * T);
  }
}

// The Palacio de Bellas Artes, in metres (s pixels each) from the middle of its front.
function palace(ctx, x0, tw) {
  const s = 4.7, cx = x0 + 22 * T, X = (m) => cx + m * s, Y = (m) => GROUND - m * s;
  const marble = tw ? "#ecd8c4" : "#f5eee2", shade = tw ? "#cbb0a6" : "#d8ccbc", dim = tw ? "#a88c8d" : "#b3a79f", glow = tw ? "#f6cd8c" : "#98999d";
  const box = (a, b, h0, h1, c) => { ctx.fillStyle = c; ctx.fillRect(X(a), Y(h1), (b - a) * s, (h1 - h0) * s); };
  const dome = (m, foot, r, h, ribs, power = 1) => { // tiles running from orange at the foot to yellow at the crown, between marble ribs
    const g = ctx.createLinearGradient(0, Y(foot), 0, Y(foot + h));
    g.addColorStop(0, tw ? "#c9703f" : "#d67f49"); g.addColorStop(0.5, tw ? "#d98f47" : "#e3a053"); g.addColorStop(1, tw ? "#e5b75f" : "#efcb74");
    const side = (f) => { ctx.moveTo(X(m + f * r), Y(foot)); ctx.bezierCurveTo(X(m + f * r * power), Y(foot + h * 0.62), X(m + f * r * 0.62), Y(foot + h * 0.93), X(m + f * r * 0.14), Y(foot + h)); };
    ctx.fillStyle = g; ctx.beginPath(); side(-1); ctx.lineTo(X(m + r * 0.14), Y(foot + h)); ctx.bezierCurveTo(X(m + r * 0.62), Y(foot + h * 0.93), X(m + r * power), Y(foot + h * 0.62), X(m + r), Y(foot)); ctx.fill();
    ctx.strokeStyle = marble; ctx.lineWidth = 1.8; ctx.beginPath(); for (const f of ribs) side(f); ctx.stroke();
  };
  trees(ctx, x0 + 0.6 * T, X(-55), GROUND, tw ? "#83866f" : "#a3b596", 48); trees(ctx, X(58), x0 + 45.6 * T, GROUND, tw ? "#83866f" : "#a3b596", 48);
  // the domes: the great one on its drum over a tiled skirt, a lower one on each side
  for (const m of [-24, 24]) { box(m - 10, m + 10, 20, 26, shade); dome(m, 26, 9.5, 9, [-1, -0.4, 0.4, 1]); box(m - 1.6, m + 1.6, 34.6, 36.4, marble); }
  box(-19, 19, 22, 27, shade); dome(0, 27, 18, 13, [-1, -0.62, -0.22, 0.22, 0.62, 1], 0.95);
  box(-11.5, 11.5, 33.5, 38, marble); ctx.fillStyle = dim; for (let k = -3; k <= 3; k++) arch(ctx, X(k * 3), Y(34.2), 1.6 * s, 3.1 * s); box(-12.3, 12.3, 38, 39, shade);
  dome(0, 39, 11.3, 11, [-1, -0.55, 0, 0.55, 1], 1.02);
  box(-2.4, 2.4, 49.6, 51.2, marble); box(-1.5, 1.5, 51.2, 53, shade);
  ctx.fillStyle = tw ? "#8a6f66" : "#97857a"; ctx.beginPath(); ctx.moveTo(X(0), Y(53)); ctx.lineTo(X(-3), Y(56.4)); ctx.lineTo(X(-0.6), Y(55.4)); ctx.lineTo(X(0), Y(57)); ctx.lineTo(X(0.6), Y(55.4)); ctx.lineTo(X(3), Y(56.4)); ctx.fill(); // the eagle on top
  // the marble front: long wings with columns, a pavilion at each end
  box(-54, 54, 0, 20, marble); box(-55, 55, 19.4, 20.8, shade); box(-54, 54, 20.8, 22.4, marble);
  for (const d of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const m = d * (21 + k * 5.6); box(m - 1.3, m + 1.3, 1.5, 6.4, dim); box(m - 1.5, m + 1.5, 9.6, 17.4, tw && k % 2 ? glow : dim); }
    for (let k = 0; k < 5; k++) { const m = d * (18.2 + k * 5.6); box(m - 0.6, m + 0.6, 9, 18.4, shade); }
    const a = d * 47.5; box(a - 6.8, a + 6.8, 0, 24, marble); box(a - 7.4, a + 7.4, 23.2, 24.6, shade); ctx.fillStyle = shade; arch(ctx, X(a), Y(8.6), 9 * s, 12 * s); ctx.fillStyle = glow; arch(ctx, X(a), Y(8.6), 7 * s, 10.8 * s); box(a - 1.6, a + 1.6, 0, 6.2, dim);
  }
  box(-54, 54, 7.6, 8.8, shade); box(-55, 55, 0, 1.4, shade);
  // the great portal: a broad curved gable over one deep arch and three doors, a pair of columns on each side
  ctx.fillStyle = marble; ctx.beginPath(); ctx.moveTo(X(-16), Y(0)); ctx.lineTo(X(-16), Y(24)); ctx.quadraticCurveTo(X(-11), Y(24.6), X(-9.5), Y(27.4)); ctx.quadraticCurveTo(X(0), Y(34.6), X(9.5), Y(27.4)); ctx.quadraticCurveTo(X(11), Y(24.6), X(16), Y(24)); ctx.lineTo(X(16), Y(0)); ctx.fill();
  ctx.strokeStyle = shade; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(-16), Y(23.6)); ctx.quadraticCurveTo(X(-11), Y(24), X(-9.4), Y(26.6)); ctx.quadraticCurveTo(X(0), Y(33.6), X(9.4), Y(26.6)); ctx.quadraticCurveTo(X(11), Y(24), X(16), Y(23.6)); ctx.stroke();
  ctx.fillStyle = shade; arch(ctx, cx, Y(0), 19.6 * s, 25 * s); ctx.fillStyle = glow; arch(ctx, cx, Y(0), 16.6 * s, 23.4 * s);
  ctx.strokeStyle = marble; ctx.lineWidth = 1.6; ctx.beginPath(); for (const a of [0.25, 0.5, 0.75]) { ctx.moveTo(cx, Y(15)); ctx.lineTo(cx - Math.cos(a * Math.PI) * 8.3 * s, Y(15) - Math.sin(a * Math.PI) * 8.3 * s); } ctx.moveTo(cx - 4 * s, Y(15)); ctx.arc(cx, Y(15), 4 * s, Math.PI, 0); ctx.stroke();
  box(-8.3, 8.3, 11.6, 15, marble); box(-8.3, 8.3, 11.6, 12.4, shade);
  for (const m of [-5.6, 0, 5.6]) box(m - 1.8, m + 1.8, 0, 9.4, dim); for (const m of [-2.8, 2.8, -8, 8]) box(m - 0.8, m + 0.8, 0, 11.6, marble);
  for (const d of [-1, 1]) for (const m of [11.6, 14]) { box(d * m - 0.8, d * m + 0.8, 0, 19, shade); box(d * m - 0.45, d * m + 0.2, 1, 18.4, marble); }
  if (tw) { garland(ctx, X(-54), X(-16), Y(7.6), 8, 44); garland(ctx, X(16), X(54), Y(7.6), 8, 44); for (const m of [-52, -40, -33, -26, -19, 19, 26, 33, 40, 52]) candle(ctx, X(m), GROUND); }
}

// Xochimilco: the far bank with its tall thin willows, the boats, the garden island. The canal lies below the quays.
function portada(ctx, cx, base, half, h, tw, name) { // a trajinera's painted arch, its name among flowers
  const spring = base - h + half * 0.8;
  for (const d of [-1, 1]) { ctx.fillStyle = name ? "#b9704f" : tw ? "#a67d72" : "#b99a88"; ctx.fillRect(cx + d * half * 0.86 - 2, spring, 4, base - spring); }
  ctx.fillStyle = name ? (tw ? "#e39a3d" : "#ecbf62") : tw ? "#cf9a62" : "#d9c690"; ctx.beginPath(); ctx.moveTo(cx - half, spring + half * 0.42); ctx.lineTo(cx - half, spring); ctx.ellipse(cx, spring, half, half * 0.8, 0, Math.PI, 0); ctx.lineTo(cx + half, spring + half * 0.42); ctx.quadraticCurveTo(cx, spring - half * 0.02, cx - half, spring + half * 0.42); ctx.fill();
  ctx.strokeStyle = name ? (tw ? "#c9703f" : ROSE) : tw ? "#b5806a" : "#c9a093"; ctx.lineWidth = half * 0.09; ctx.beginPath(); ctx.moveTo(cx - half, spring + half * 0.4); ctx.lineTo(cx - half, spring); ctx.ellipse(cx, spring, half, half * 0.8, 0, Math.PI, 0); ctx.lineTo(cx + half, spring + half * 0.4); ctx.stroke();
  const ring = []; for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * Math.PI; ring.push([cx + Math.cos(a) * half * 0.82, spring + Math.sin(a) * half * 0.6]); }
  if (tw && name) flowers(ctx, ring, half * 0.13); else ring.forEach(([x, y], k) => ell(ctx, x, y, half * 0.11, half * 0.11, name ? (k % 2 ? LEAF : ROSE) : tw ? "#dcb173" : k % 2 ? "#a9b596" : "#c9a093", false));
  if (name) { ctx.fillStyle = "#8d4a44"; ctx.font = `900 ${name.length > 7 ? 9.5 : 12}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.fillText(name, cx, spring + 1); }
}
function trajinera(ctx, x, wd, name, k, now, tw) { // side on: a flat hull turned up at both ends, a long roof on posts, the painted arch at the bow
  const deck = 10 * T, roof = 7 * T, hull = ["#b9705a", "#c98f55", "#8f9a72"][k];
  for (let n = 0; n < 5; n++) { const px = x + T + 10 + (n * (wd - 3.6 * T)) / 4; ctx.fillStyle = "#b08a63"; ctx.fillRect(px, roof + 6, 3.5, deck - roof - 6); }
  portada(ctx, x + wd - 1.5 * T, deck, 1.35 * T, 4.5 * T, tw, name);
  // the roof: a pale top edge to run on, a painted board along its side
  const x1 = x + T, w1 = wd - 2 * T;
  ctx.fillStyle = k === 1 ? ROSE : "#dba04e"; ctx.fillRect(x1, roof + 4, w1, 9); ctx.fillStyle = k === 1 ? "#f0c9c9" : "#f3dba6"; ctx.beginPath(); for (let px = x1 + 8; px < x1 + w1 - 4; px += 16) { ctx.moveTo(px + 3, roof + 8.5); ctx.arc(px, roof + 8.5, 3, 0, 7); } ctx.fill();
  ctx.fillStyle = "rgba(70,40,40,.2)"; ctx.fillRect(x1, roof + 13, w1, 2); ctx.fillStyle = "#fff6e2"; ctx.fillRect(x1, roof, w1, 4.5);
  if (tw) garland(ctx, x1 + 2, x1 + w1 - 2.4 * T, roof + 15, 9, 54);
  ctx.fillStyle = hull; ctx.beginPath(); ctx.moveTo(x, deck); ctx.lineTo(x + wd, deck); ctx.lineTo(x + wd - 14, deck + 34); ctx.lineTo(x + 14, deck + 34); ctx.fill();
  ctx.fillStyle = "#f3dba6"; ctx.fillRect(x + 6, deck + 11, wd - 12, 3); ctx.fillStyle = "rgba(60,40,40,.14)"; ctx.fillRect(x + 9, deck + 21, wd - 18, 1.5);
  ctx.fillStyle = "#fbe6c0"; ctx.fillRect(x, deck, wd, 5); ctx.fillStyle = "rgba(70,40,40,.25)"; ctx.fillRect(x, deck + 5, wd, 1.5);
  if (tw) petals(ctx, x, x + wd, deck + 2.5);
}
function canoe(ctx, x, wd, now, tw) { // a flower seller's canoe between the boats: the heap of blooms is what a cat bounces off
  const y = FOOT - 20 + Math.sin(now / 700) * 0.8, pts = [];
  for (let k = 0; k * 6 < wd - 18; k++) for (let j = 0; j < 2; j++) pts.push([x + 11 + k * 6 + j * 3, y + 3 - j * 4 - Math.sin(((k + 0.5) * 6 / (wd - 18)) * Math.PI) * 4]);
  if (tw) flowers(ctx, pts, 4.2); else pts.forEach(([px, py], k) => ell(ctx, px, py, 4.2, 4, ["#d98ba0", "#f3e3d0", ROSE, LEAF][k % 4], false));
  ctx.fillStyle = "#94694d"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + wd / 2, y + 11, x + wd, y); ctx.lineTo(x + wd - 9, y + 16); ctx.lineTo(x + 9, y + 16); ctx.fill();
}
function xochimilco(ctx, x0, now, tw) {
  const X = (c) => x0 + c * T, bank = GROUND + 7, wd = CANAL.cols * T, water = tw ? "#94899f" : WATER;
  ctx.fillStyle = tw ? "#7f8272" : "#9fb491"; ctx.beginPath(); // the willows, ahuejotes, slim as poplars, along a low green bank
  for (let k = 0; k < 39; k++) { const x = X(1.1 + k * 1.555), h = 62 + hash(k * 17) * 62, r = 8 + hash(k * 5) * 5; if (hash(k * 31) > 0.3) { ctx.moveTo(x + r, bank - h * 0.52); ctx.ellipse(x, bank - h * 0.52, r, h * 0.5, 0, 0, 7); } ctx.moveTo(x + 32, bank - 7); ctx.ellipse(x, bank - 7, 32, 13, 0, 0, 7); }
  ctx.fill();
  ctx.fillStyle = water; ctx.fillRect(x0, bank, wd, FOOT - bank); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x0, bank, wd, 1.5);
  for (let k = 0; k < 14; k++) ctx.fillRect(X(4.6 + k * 3.8) + Math.sin(now / 1100 + k * 2) * 8, bank + 6 + (k % 3) * 5, 20, 1.5);
  for (const [k, c] of [47, 49.9, 55.6].entries()) { // more of them, bows on, across the canal
    const cx = X(c + 1), y = GROUND + 17; ctx.fillStyle = (tw ? ["#a67d72", "#a08a6c", "#a67d72"] : ["#bb9a8a", "#b9ab86", "#bb9a8a"])[k]; ctx.beginPath(); ctx.moveTo(cx - 34, y - 13); ctx.lineTo(cx + 34, y - 13); ctx.lineTo(cx + 27, y + 2); ctx.lineTo(cx - 27, y + 2); ctx.fill();
    portada(ctx, cx, y - 12, 33, 78, tw);
  }
  BOATS.forEach(([c, n, name], k) => trajinera(ctx, X(c), n * T, name, k, now, tw));
  // the chinampa: a garden island held by stakes, in rows of flowers (marigolds in autumn)
  const [c, n] = CHINAMPA, y = 10 * T, pts = [];
  ctx.fillStyle = "#94745c"; ctx.fillRect(X(c), y, n * T, 40); ctx.fillStyle = "#7c5f4c"; for (let px = X(c) + 5; px < X(c + n) - 2; px += 13) ctx.fillRect(px, y + 9, 4, 34);
  for (let px = X(c) + 6; px < X(c + n) - 3; px += 9) pts.push([px, y - 5 - hash(Math.floor(px - x0)) * 4]);
  ctx.fillStyle = tw ? "#75795c" : LEAF; ctx.fillRect(X(c), y - 5, n * T, 7); if (tw) flowers(ctx, pts, 4); else pts.forEach(([px, py], k) => ell(ctx, px, py, 3.4, 3.2, k % 3 ? "#b9c49a" : "#e0a3ae", false));
  ctx.fillStyle = "#c9d09c"; ctx.fillRect(X(c), y, n * T, 5);
  // the canal in front of the hulls
  ctx.fillStyle = water; ctx.fillRect(X(4), y + 31, 54 * T, FOOT - y - 31); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(X(4), y + 31, 54 * T, 1.5);
  for (let k = 0; k < 14; k++) ctx.fillRect(X(5 + k * 3.8) + Math.sin(now / 900 + k) * 7, y + 40 + (k % 3) * 6, 24, 1.6);
  for (const [c, n] of [[16, 2], [31, 2], [45, 3]]) canoe(ctx, X(c), n * T, now + c * 300, tw);
  if (tw) { ctx.fillStyle = "rgba(250,200,120,.4)"; for (const [bc, bn] of BOATS) for (const u of [2, bn - 2]) for (let j = 0; j < 3; j++) ctx.fillRect(X(bc + u) - 11 + j * 3, y + 38 + j * 7, 22 - j * 6, 2); for (const [bc, bn] of BOATS) { candle(ctx, X(bc) + 16, y); candle(ctx, X(bc + bn) - 6, y); } }
}

// ---- tiles
function tank(ctx, x, y) { // a tinaco, the ribbed water tank on every roof
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(x + 2, y + T); ctx.lineTo(x + 2, y + 11); ctx.quadraticCurveTo(x + 3, y + 5, x + 11, y + 4); ctx.lineTo(x + 21, y + 4); ctx.quadraticCurveTo(x + 29, y + 5, x + 30, y + 11); ctx.lineTo(x + 30, y + T); ctx.closePath(); ctx.fillStyle = "#cdb99c"; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(90,70,60,.3)"; for (const dy of [13, 19, 25]) ctx.fillRect(x + 2.6, y + dy, T - 5.2, 2);
  ctx.beginPath(); ctx.roundRect(x + 9, y, 14, 5, 2); ctx.fillStyle = "#8d7a70"; ctx.fill(); ctx.stroke();
}
function agave(ctx, x, y, tw) { // a stone planter with an agave; marigolds round it on lap 2
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [a, h] of [[-13, 11], [13, 11], [-7, 18], [7, 18], [0, 20]]) poly(ctx, [[x + 16 + a * 0.4 - 4.5, y + 21], [x + 16 + a, y + 20 - h], [x + 16 + a * 0.4 + 4.5, y + 21]], "#9fbd9f");
  poly(ctx, [[x + 2, y + 18], [x + 30, y + 18], [x + 27, y + T], [x + 5, y + T]], "#d9c4ae"); ctx.fillStyle = "#c0a68f"; ctx.fillRect(x + 4, y + 23, 24, 2);
  if (tw) flowers(ctx, [4, 9, 14, 19, 24, 28].map((dx) => [x + dx, y + 17.5]), 3.2);
}
function posts(ctx, w, c, r, x, y, color, wide) { // a platform's legs, one at each end
  for (const [side, px] of [[-1, x + 4], [1, x + T - 4]]) if (tile(w, c + side, r) !== "=") {
    let g = r + 1; while (g < ROWS && tile(w, c, g) !== "#") g++;
    if (g < ROWS) line(ctx, px, y + 4, px, g * T, color, wide);
  }
}
function pergola(ctx, w, c, r, x, y, lc) { // a roof terrace's wooden pergola, bougainvillea grown over it
  posts(ctx, w, c, r, x, y, "#9a7356", 3.5);
  ctx.fillStyle = "#9a7356"; for (const dx of [4, 20]) ctx.fillRect(x + dx, y + 6, 6, 6);
  ctx.fillStyle = "#b98d68"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#f0d3aa"; ctx.fillRect(x, y, T, 3);
  if (w.twist) garland(ctx, x, x + T, y + 9, 6, 32);
  else for (let k = 0; k < 5; k++) if (hash(lc * 5 + k) > 0.35) ell(ctx, x + 2 + k * 7, y + 9 + hash(lc * 7 + k) * 8, 5, 4.2, k === 2 ? LEAF : k % 2 ? "#c9758f" : "#d98ba0", false);
}
function awning(ctx, w, c, r, x, y) { // a stall on the square under a pink tarpaulin
  posts(ctx, w, c, r, x, y, "#8d7468", 2.2);
  ctx.fillStyle = ROSE; ctx.fillRect(x, y, T, 8); ctx.beginPath(); for (let k = 0; k < 2; k++) { ctx.moveTo(x + k * 16, y + 8); ctx.arc(x + k * 16 + 8, y + 8, 8, Math.PI, 0, true); } ctx.fill();
  ctx.fillStyle = "#f4cdd4"; ctx.fillRect(x, y, T, 3.5);
  if (w.twist) garland(ctx, x, x + T, y + 14, 4, 32);
}
function paving(ctx, w, x, y, r, lc) { // pale stone slabs over red tezontle, the city's volcanic stone
  ctx.fillStyle = r === 9 ? STONE : TEZONTLE; ctx.fillRect(x, y, T + 0.6, T + 0.6);
  ctx.fillStyle = r === 9 ? "rgba(90,60,50,.12)" : "rgba(80,40,40,.13)"; ctx.fillRect(x + (r % 2 ? 6 : 22), y, 1.5, T); ctx.fillRect(x, y + T - 1.5, T, 1.5);
  if (tile(w, Math.floor(x / T), r - 1) !== "#") { ctx.fillStyle = "#fffaf0"; ctx.fillRect(x, y, T + 0.6, 5); ctx.fillStyle = "rgba(90,60,50,.18)"; ctx.fillRect(x, y + 5, T, 1.5); if (w.twist) petals(ctx, x, x + T, y + 2.5); }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (on(CANAL, lc) && (ch === "=" || (lc >= CANAL.c + 4 && lc < CANAL.c + 58))) return; // the boats and the island are drawn whole
  if (ch === "=") return on(PALACE, lc) ? awning(ctx, w, c, r, x, y) : pergola(ctx, w, c, r, x, y, lc);
  if (ch === "B") return paved(lc) ? agave(ctx, x, y, w.twist) : tank(ctx, x, y);
  if (ch === "#" && paved(lc) && r >= 9) paving(ctx, w, x, y, r, lc); // houses and the Angel's base are drawn whole
}

function papel(ctx, x, y, s, turn, color, flap = 0) { // one sheet of papel picado: a fringed edge, a flower and diamonds cut out of it
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.transform(1, flap, 0, 1, 0, 0); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(12, 15); for (let k = 0; k < 6; k++) { ctx.lineTo(10 - k * 4, 19); ctx.lineTo(8 - k * 4, 15); } ctx.closePath();
  const hole = (hx, hy, rx, ry) => { ctx.moveTo(hx, hy - ry); ctx.lineTo(hx - rx, hy); ctx.lineTo(hx, hy + ry); ctx.lineTo(hx + rx, hy); ctx.closePath(); };
  for (const [dx, dy] of [[0, -3.4], [0, 3.4]]) hole(dx, 7.5 + dy, 1.5, 2.4); for (const dx of [-3.4, 3.4]) hole(dx, 7.5, 2.4, 1.5);
  for (const dx of [-8.6, 8.6]) for (const dy of [4, 11]) hole(dx, dy, 1.5, 2);
  ctx.fillStyle = color; ctx.fill("evenodd");
  ctx.restore();
}
function monarch(ctx, x, y, s, t, back) { // a monarch butterfly from the side: orange wings, black veins and edges, white spots
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t));
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = "round"; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
  for (const [side, fill] of [[1, back], ["", "#f08a2c"]]) {
    ctx.save(); if (side) ctx.translate(5, -1); ctx.scale(1, f);
    ctx.beginPath(); ctx.moveTo(1, -1); ctx.bezierCurveTo(-4, -8, -9, -8, -13, -3); ctx.bezierCurveTo(-13, 3, -6, 5, 1, 1); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1, -1); ctx.bezierCurveTo(2, -12, -4, -20, -14, -22); ctx.bezierCurveTo(-17, -16, -13, -7, 1, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!side) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(-11, -13); ctx.moveTo(0, -3); ctx.lineTo(-6, -17); ctx.moveTo(0, 0); ctx.lineTo(-10, -1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14, -22); ctx.bezierCurveTo(-17, -16, -13, -9, -9, -7); ctx.lineTo(-11, -13); ctx.lineTo(-10, -18); ctx.closePath(); ctx.fillStyle = OUT; ctx.fill(); for (const [px, py] of [[-13.5, -18.5], [-13.4, -14.5], [-11.6, -10.8]]) ell(ctx, px, py, 0.9, 1, "#fff", false); }
    ctx.restore();
  }
  ctx.lineCap = "round"; line(ctx, -4, 2.5, 4, -2, OUT, 3); line(ctx, 4, -3, 9, -8, OUT, 0.9); line(ctx, 4, -3, 10, -5, OUT, 0.9);
  ctx.restore();
}

export const MEXICOCITY = {
  ...rows,
  decos: [...HOUSES, ...STALLS, ...rows.decos],
  id: "mexicocity",
  blurb: "Bellas Artes, the Angel and the boats of Xochimilco",
  cover: "bellasartes", // the landmark the home screen shows
  twist: "🏵️ Day of the Dead: marigolds and candles light the way", // what the race says when lap 2 begins
  stars: 30,
  fish: 3600,
  powers: {
    sits: ["Trajinera", "🚣", "A painted Xochimilco boat on wheels: hop in, and it rams the cat just ahead."],
    milk: ["Horchata", "🥛", "A 1.5 s trail of spilled horchata that slows the cats behind."],
    pigeon: ["Monarch Butterflies", "🦋", "Monarch butterflies carry you over everything for 2 s."],
    catnip: ["Papel Picado", "🪅", "A flutter of cut-paper bunting that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, GROUND), tw = w.twist;
      if (tw) { g.addColorStop(0, "#77719f"); g.addColorStop(0.5, "#c79aa8"); g.addColorStop(1, "#f8cd9c"); }
      else { g.addColorStop(0, "#93c0d2"); g.addColorStop(0.55, "#cfe1dd"); g.addColorStop(1, "#f8e6cb"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ell(ctx, viewW * 0.84, (tw ? 4.6 : 1.4) * T, 25, 25, tw ? "rgba(255,226,170,.75)" : "rgba(255,249,228,.9)", false);
      volcanoes(ctx, camX, viewW, tw, now);
      // The city fades out at Xochimilco, which looks across the gardens to the volcanoes.
      const mid = (((camX + viewW / 2 - (CANAL.c + CANAL.cols / 2) * T) % w.W) + w.W * 1.5) % w.W - w.W / 2; // from the canal's middle, the short way round
      ctx.globalAlpha = Math.max(0, Math.min(1, (Math.abs(mid) / T - 26) / 14));
      if (ctx.globalAlpha > 0) {
        city(ctx, camX, viewW, 0.1, 46, 26, tw ? "#a78fa8" : "#c3cfd0", false);
        latino(ctx, camX, viewW, tw);
        city(ctx, camX, viewW, 0.22, 74, 24, tw ? "#a5858f" : "#d9c9b6", true);
      }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "house") house(ctx, w, d, x0);
      if (d.kind === "stall") stall(ctx, x0, d.cols * T);
      if (d.kind === "angel") angel(ctx, x0, w.twist);
      if (d.kind === "bellasartes") palace(ctx, x0, w.twist);
      if (d.kind === "xochimilco") xochimilco(ctx, x0, now, w.twist);
    },
    tile: drawTile,
    column() {}, // nothing to add: stalls, canoes and garlands are drawn with the landmarks
    // Power-up reskins: the same rules, Mexico City's look and sound.
    ents: {
      milk(ctx, e) { // horchata: rice milk, a dusting of cinnamon and a cinnamon stick
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.8, "#c9a27c", false); ell(ctx, e.x + 14, e.y + 3.4, 17, 4.2, "#f8ead2", false);
        ctx.fillStyle = "#b3713f"; for (const [dx, dy] of [[4, 3], [8, 5], [12, 2], [23, 5], [26, 3], [20, 2]]) ctx.fillRect(e.x + dx, e.y + dy, 1.8, 1.4);
        line(ctx, e.x + 10, e.y + 4, e.x + 21, e.y - 3, "#7d4526", 4.4); line(ctx, e.x + 10.5, e.y + 3.2, e.x + 20.5, e.y - 3.2, "#b8763f", 1.8);
        ctx.restore();
      },
      catnip(ctx, e, now) { // strings of papel picado rippling across, loose sheets turning round them
        const COLORS = ["#d9588a", "#f2a93b", "#3f9c96", "#8c6bb0"], at = (row, u) => [e.x + (u - 0.5) * e.rad * 1.75, e.y - e.rad * 0.42 + row * e.rad * 0.42 + Math.sin(u * Math.PI) * 13 + Math.sin(now / 260 + u * 7 + row * 2) * 3];
        ctx.save(); ctx.globalAlpha = Math.min(0.3, e.ttl * 0.3);
        ell(ctx, e.x, e.y, e.rad * 0.95, e.rad * 0.62, "#fbe3ea", false);
        ctx.globalAlpha = Math.min(1, e.ttl * 0.6);
        for (let row = 0; row < 2; row++) {
          ctx.beginPath(); for (let k = 0; k <= 12; k++) { const [x, y] = at(row, k / 12); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = "#8d7468"; ctx.lineWidth = 1.4; ctx.stroke();
          for (let k = 0; k < 6; k++) { const [x, y] = at(row, (k + 0.5) / 6); papel(ctx, x, y, 1.05, Math.sin(now / 240 + k * 1.4 + row) * 0.16, COLORS[(k + row * 2) % 4], Math.sin(now / 200 + k) * 0.12); }
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a trajinera on wheels: the flat painted hull, the flowered arch over its bow
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      for (const px of [25, 46]) poly(ctx, [[px - 1.6, -30], [px + 1.6, -30], [px + 1.6, -13], [px - 1.6, -13]], "#c4764f");
      ctx.beginPath(); ctx.moveTo(21, -26); ctx.lineTo(21, -34); ctx.ellipse(35.5, -34, 14.5, 13, 0, Math.PI, 0); ctx.lineTo(50, -26); ctx.quadraticCurveTo(35.5, -37, 21, -26); ctx.closePath(); ctx.fillStyle = "#ffd05a"; ctx.fill(); ctx.stroke();
      for (let k = 0; k < 5; k++) { const a = Math.PI * (1.08 + k * 0.21); ell(ctx, 35.5 + Math.cos(a) * 10.6, -33.5 + Math.sin(a) * 8.6, 2.5, 2.5, k % 2 ? "#5fa36a" : "#e0527f", false); }
      poly(ctx, [[-32, -17], [52, -17], [44, -4.5], [-25, -4.5]], "#d9587f"); poly(ctx, [[-32, -17], [52, -17], [50, -13.5], [-30, -13.5]], "#ffd05a");
      ctx.fillStyle = "#fbe6c0"; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-19 + k * 11.5, -9, 1.9, 0, 7); ctx.fill(); }
      for (const wx of [-15, 30]) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, wx, -3.5, 4, 4, "#c9a45f"); line(ctx, wx - Math.cos(run) * 3.2, -3.5 - Math.sin(run) * 3.2, wx + Math.cos(run) * 3.2, -3.5 + Math.sin(run) * 3.2, "#6b4a2e", 1); }
    },
    fly(ctx, x, y, t) { // three monarchs carrying the cat by fine threads
      ctx.save(); ctx.translate(x, y); ctx.lineCap = "round";
      const FLOCK = [[-20, -4, 0.92, 0], [-1, -13, 1, 2.1], [20, -5, 0.92, 1.1]];
      const pos = ([bx, by, , p]) => [bx, by + Math.sin(t * 6 + p) * 2];
      for (const b of FLOCK) { const [bx, by] = pos(b); line(ctx, bx, by, bx * 0.35, 16, "rgba(29,21,48,.7)", 1); }
      for (const b of FLOCK) { const [bx, by] = pos(b); monarch(ctx, bx + 4, by, b[2], t * 13 + b[3], "#d96f1c"); }
      ctx.restore();
    },
    fx: {
      milk: ["#f8ead2", "#e8d0ac", "#b8763f"],
      catnip: ["#d9588a", "#f2a93b", "#3f9c96", "#8c6bb0"],
      catnipShape: "shard",
      pigeon: ["#f08a2c", "#ffc06a", "#2b2230"],
      sits: "¡ÓRALE!", // let's go!
    },
    sounds: { sits: "surf", slow: "slurp" },
  },
};
