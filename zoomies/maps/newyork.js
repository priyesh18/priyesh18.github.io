// New York: brownstone rooftops with water tanks, a tenement's fire escapes to climb, the Brooklyn Bridge over the East
// River, the elevated subway's silver cars to run along, the Empire State Building and the Statue of Liberty behind. Lap 1
// is a golden early-autumn afternoon; from lap 2 the first snow falls. A map is its track plus its look (theme) and its
// power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile, standable } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("New York",
  seg(sky(5) + `
.............???..............
...........=======............
..............................
......................B.......
##############################
##############################
##############################`, "start"),

  // A street of brick tenements: up one fire escape, across to the next
  seg(sky(3, 36) + `
.................fff................
...............EEEEEEEEE............
.......??..................??.......
.....EEEEEEEE............EEEEEEE....
....................................
.............B..................B...
####################################
####################################
####################################`, "tenements"),

  // The water tower: its lid is reached from the canopy, not from the roof
  seg(sky(4) + `
................fff...........
...............EEEE...........
.........??...................
........=====.................
..B...........................
####...################...####
####...################...####
####...################...####`, "tank"),

  // The Brooklyn Bridge, over the East River: two halves, a tower in the middle of each
  seg(sky(6, 26) + `
.....??...................
..........................
....................B.....
##########################
..........................
..........................`, "bridge"),
  seg(sky(6, 26) + `
...................??.....
..........................
......B................B..
##########################
..........................
..........................`, "bridge"),

  seg(sky(5) + `
..............??..............
..............................
............#####.............
............#####..........B..
####################...#######
####################...#######
####################...#######`),

  // The elevated subway: along the roofs of three silver cars
  seg(sky(5, 42) + `
......??............fff............??.....
..........................................
.############..############..############.
.############..############..############.
##########################################
##########################################
##########################################`, "el"),

  // An avenue at street level, the Empire State Building at its end
  seg(sky(5, 36) + `
......??.................??.........
....======.............======.......
....................................
............B...................B...
####################################
####################################
####################################`, "empire"),

  seg(sky(5) + `
................??............
..............................
..............................
..............#######.........
########...############...####
########...############...####
########...############...####`),

  // The harbour promenade, the Statue of Liberty on its island across the water
  seg(sky(5, 36) + `
.........................??.........
.......................======.......
....................................
......B...........B.................
####################################
####################################
####################################`, "liberty"),

  seg(sky(5) + `
.......??.....................
.....======........??.........
..............................
.......................B......
#############...##############
#############...##############
#############...##############`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const TENE = at("tenements"), BRIDGE = at("bridge"), EL = at("el"), EMPIRE = at("empire"), LIB = at("liberty");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const onBridge = (lc) => lc >= BRIDGE.c && lc < BRIDGE.c + 2 * BRIDGE.cols;
const plain = (lc) => !onBridge(lc) && ![TENE, EL, EMPIRE, LIB].some((d) => on(d, lc)); // the brownstone stretches
const SNOW = "#f3f6fa";

// ---- sky: a golden afternoon; from lap 2 the first snow
function skyline(ctx, camX, viewW, para, step, base, color, lit) { // stepped Art Deco towers, a mast on a few
  const off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const tall = hash(k * 5 + step) > 0.6, h = (tall ? 150 : 65) + hash(k * 7 + step) * 70, x = k * step - off, wd = step * (tall ? 0.66 : 0.88), y = base - h;
    ctx.fillStyle = color; ctx.fillRect(x, y, wd, h + 400);
    if (tall) {
      ctx.fillRect(x + wd * 0.15, y - 16, wd * 0.7, 17); ctx.fillRect(x + wd * 0.3, y - 28, wd * 0.4, 13);
      if (hash(k * 11) > 0.5) ctx.fillRect(x + wd / 2 - 1.5, y - 52, 3, 25);
    } else if (hash(k * 3) > 0.5) ctx.fillRect(x + wd * 0.2, y - 10, wd * 0.5, 11);
    if (lit) for (let wy = y + 12; wy < base; wy += 16) for (let wx = x + 7; wx < x + wd - 8; wx += 11)
      if (hash(k * 131 + Math.round(wx - x) * 7 + Math.round(wy)) > 0.86) { ctx.fillStyle = "rgba(255,236,190,.4)"; ctx.fillRect(wx, wy, 4, 7); }
  }
}
function snowfall(ctx, viewW, viewTop, viewH, now) { // thin, and behind the track
  ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath();
  for (let k = 0; k < 45; k++) {
    const x = (hash(k) * viewW + Math.sin(now / 900 + k) * 14 + viewW) % viewW, y = viewTop + ((hash(k * 7) * viewH + now * 0.035 * (1 + hash(k * 5))) % viewH), s = 1.3 + hash(k * 3) * 1.3;
    ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, Math.PI * 2);
  }
  ctx.fill();
}

// ---- landmarks, drawn behind the tiles
function tree(ctx, x, base, s, snow) { // a street tree turning gold
  line(ctx, x, base, x, base - 26 * s, "#6b5344", 4 * s);
  for (const [dx, dy, r] of [[-11, -30, 13], [11, -31, 13], [0, -42, 15]]) ell(ctx, x + dx * s, base + dy * s, r * s, r * 0.85 * s, dx ? "#c9994f" : "#d6aa5e", false);
  if (snow) for (const [dx, dy, r] of [[-13, -38, 8], [13, -39, 8], [0, -52, 10]]) ell(ctx, x + dx * s, base + dy * s, r * s, 3.4 * s, SNOW, false);
}
function tenements(ctx, x0, snow) { // three brick tenements, windows level with the fire escapes, a cornice on each
  const base = 9 * T;
  for (const [c0, c1, top, brick] of [[0, 14, 1.7, "#c39d89"], [14, 24, 0.7, "#b9917f"], [24, 36, 1.9, "#c9a794"]]) {
    const x = x0 + c0 * T, wd = (c1 - c0) * T, y = top * T;
    ctx.fillStyle = brick; ctx.fillRect(x, y, wd, base - y);
    ctx.fillStyle = "#86695f"; ctx.fillRect(x, y, wd, 9); ctx.fillStyle = "#745a52"; ctx.fillRect(x, y + 9, wd, 3);
    for (let bx = x + 8; bx < x + wd - 8; bx += 24) ctx.fillRect(bx, y + 9, 5, 7); // the cornice's brackets
    if (snow) { ctx.fillStyle = SNOW; ctx.fillRect(x, y - 4, wd, 5); }
    for (const floor of [2, 4, 6]) for (let c = c0 + 1; c < c1 - 1; c += 2) {
      const wx = x0 + c * T + 8, wy = floor * T - 38;
      if (wy < y + 18) continue;
      ctx.fillStyle = "#dccbb8"; ctx.fillRect(wx - 3, wy - 4, 24, 4); ctx.fillRect(wx - 3, wy + 27, 24, 3);
      ctx.fillStyle = hash(c * 17 + floor) > 0.92 ? "#f0d9a2" : "#6b6877"; ctx.fillRect(wx, wy, 18, 27);
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(wx, wy + 13, 18, 1.5);
    }
    ctx.fillStyle = "#8b7168"; ctx.fillRect(x, 6.55 * T, wd, 5); // the ground floor: a front door and wide shop windows
    for (let c = c0 + 1; c < c1 - 3; c += 4) {
      const wx = x0 + c * T;
      ctx.fillStyle = "#7d7985"; ctx.fillRect(wx, 7.1 * T, 2 * T, 1.3 * T);
      ctx.fillStyle = "#5f4a45"; ctx.fillRect(wx + 2.5 * T, 7.1 * T, 24, 1.9 * T);
      ctx.fillStyle = "#a9a3a8"; ctx.fillRect(wx + 2.5 * T + 5, 7.3 * T, 14, 18);
    }
  }
}
function waterTower(ctx, x0, snow) { // a cedar tank on a steel frame standing on the roof: staves, iron hoops, a conical lid
  const x = x0 + 15 * T, wd = 4 * T, top = 5 * T, bot = 7.5 * T, base = 9 * T, cx = x + wd / 2;
  for (const lx of [x + 14, x + wd - 14]) line(ctx, lx, bot, lx, base, "#5d5a63", 5);
  line(ctx, x + 14, bot, x + wd - 14, base, "#5d5a63", 2); line(ctx, x + wd - 14, bot, x + 14, base, "#5d5a63", 2);
  ctx.fillStyle = "#5d5a63"; ctx.fillRect(x + 2, bot - 1, wd - 4, 6);
  ctx.fillStyle = "#a5836a"; ctx.fillRect(x + 6, top, wd - 12, bot - top);
  ctx.fillStyle = "rgba(60,40,30,.16)"; for (let s = 14; s < wd - 8; s += 9) ctx.fillRect(x + s, top, 1.5, bot - top);
  ctx.fillStyle = "rgba(60,40,30,.14)"; ctx.fillRect(x + wd - 30, top, 24, bot - top);
  ctx.fillStyle = "#6a5a55"; for (const f of [0.2, 0.42, 0.62, 0.79, 0.93]) ctx.fillRect(x + 5, top + f * (bot - top), wd - 10, 2);
  ctx.fillStyle = snow ? SNOW : "#83716a"; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(cx, top - 34); ctx.lineTo(x + wd, top); ctx.fill();
  ctx.fillStyle = "rgba(40,30,40,.12)"; ctx.beginPath(); ctx.moveTo(cx, top - 34); ctx.lineTo(x + wd, top); ctx.lineTo(cx + 14, top); ctx.fill();
  ell(ctx, cx, top - 35, 3, 3, "#6a5a55", false);
}
// Half of the Brooklyn Bridge: a granite tower with twin pointed arches, its main cables falling to both ends of the
// segment, stays fanning from the tower top and hangers dropping from the cable. first: the half whose outer end is on the left.
function bridge(ctx, x0, first, snow) {
  const cx = x0 + 13 * T, deck = 9 * T, top = 0.75 * T, H = 86, reach = 13 * T - H + 4;
  for (const s of [-1, 1]) {
    const low = (s < 0) === first ? deck - 4 : deck - 30, edge = cx + s * (H - 4), y = (u) => low - (low - top - 6) * (1 - u) ** 2;
    ctx.strokeStyle = "rgba(92,80,88,.5)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let d = 18; d < reach; d += 18) { ctx.moveTo(edge + s * d, y(d / reach)); ctx.lineTo(edge + s * d, deck); }
    for (let d = 36; d < reach * 0.8; d += 36) { ctx.moveTo(edge, top + 10); ctx.lineTo(edge + s * d, deck); }
    ctx.stroke();
    ctx.strokeStyle = "#75666c"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(edge, y(0));
    for (let k = 1; k <= 20; k++) ctx.lineTo(edge + s * reach * (k / 20), y(k / 20));
    ctx.stroke();
  }
  const spring = top + 3.7 * T, tip = top + 2 * T;
  ctx.fillStyle = "#c2ae97"; ctx.beginPath(); ctx.rect(cx - H, top, 2 * H, deck - top);
  for (const ax of [cx - 37, cx + 37]) { // the arches are open: the sky shows through
    ctx.moveTo(ax - 25, deck); ctx.lineTo(ax - 25, spring); ctx.quadraticCurveTo(ax - 23, tip + 22, ax, tip); ctx.quadraticCurveTo(ax + 23, tip + 22, ax + 25, spring); ctx.lineTo(ax + 25, deck); ctx.closePath();
  }
  ctx.fill("evenodd");
  ctx.fillRect(cx - H, deck, 2 * H, 2 * T); // solid below the walkway, down to its footing in the river
  ctx.strokeStyle = "#8f7d6d"; ctx.lineWidth = 2; // the arches' moulding
  for (const ax of [cx - 37, cx + 37]) { ctx.beginPath(); ctx.moveTo(ax - 25, deck); ctx.lineTo(ax - 25, spring); ctx.quadraticCurveTo(ax - 23, tip + 22, ax, tip); ctx.quadraticCurveTo(ax + 23, tip + 22, ax + 25, spring); ctx.lineTo(ax + 25, deck); ctx.stroke(); }
  ctx.fillStyle = "#d0bea8"; for (const bx of [cx - H - 4, cx - 7, cx + H - 10]) ctx.fillRect(bx, top + 34, 14, deck - top - 34); // the buttresses
  ctx.fillStyle = "rgba(80,62,52,.13)"; // courses of stone
  for (let y = top + 44; y < deck; y += 15) { ctx.fillRect(cx - H - 4, y, 28, 1.5); ctx.fillRect(cx - 12, y, 24, 1.5); ctx.fillRect(cx + H - 24, y, 28, 1.5); }
  ctx.fillStyle = "#ad9984"; ctx.fillRect(cx - H - 5, top + 28, 2 * H + 10, 6); // two cornices at the top
  ctx.fillStyle = "#d0bea8"; ctx.fillRect(cx - H - 8, top, 2 * H + 16, 12); ctx.fillStyle = "#ad9984"; ctx.fillRect(cx - H - 5, top + 12, 2 * H + 10, 4);
  if (snow) { ctx.fillStyle = SNOW; ctx.fillRect(cx - H - 8, top - 4, 2 * H + 16, 6); ctx.fillRect(cx - H - 5, top + 25, 2 * H + 10, 4); }
}
function empire(ctx, x0, snow) { // the Empire State Building closing the avenue: five-storey base, setbacks, the long shaft, the mooring mast, the antenna
  const base = 9 * T, cx = x0 + 17 * T;
  for (const [c, wd, h, col] of [[0, 5, 5.2, "#b3a8a6"], [5, 5.5, 3.9, "#beb3ab"], [22.5, 6, 4.3, "#b3a8a6"], [28.5, 7.5, 5.5, "#beb3ab"]]) { // the avenue's lower blocks, either side
    const x = x0 + c * T, y = base - h * T;
    ctx.fillStyle = col; ctx.fillRect(x, y, wd * T, h * T);
    ctx.fillStyle = "#958a8b"; ctx.fillRect(x, y, wd * T, 5); if (snow) { ctx.fillStyle = SNOW; ctx.fillRect(x, y - 3, wd * T, 5); }
    ctx.fillStyle = "rgba(90,84,104,.35)"; for (let wy = y + 16; wy < base - 40; wy += 24) for (let wx = x + 10; wx < x + wd * T - 12; wx += 20) ctx.fillRect(wx, wy, 8, 13);
  }
  // [half width, bottom, top], in px above the street
  const tiers = [[56, 0, 20], [43, 20, 62], [36, 62, 86], [29, 86, 200], [24, 200, 217], [18, 217, 229]];
  for (const [h, lo, hi] of tiers) {
    ctx.fillStyle = "#d9cdb9"; ctx.fillRect(cx - h, base - hi, 2 * h, hi - lo);
    ctx.fillStyle = "#a59da6"; for (let k = -h + 5; k < h - 4; k += 6) ctx.fillRect(cx + k, base - hi + 5, 2.5, hi - lo - 5); // the window strips run straight up
    ctx.fillStyle = "rgba(70,55,70,.13)"; ctx.fillRect(cx + h * 0.55, base - hi, h * 0.45, hi - lo); // the shaded side
    ctx.fillStyle = snow ? SNOW : "#ece3d2"; ctx.fillRect(cx - h, base - hi - (snow ? 1 : 0), 2 * h, 3);
  }
  ctx.fillStyle = "#cfc3b0"; ctx.fillRect(cx - 9, base - 262, 18, 34); // the mast, winged at its foot
  ctx.beginPath(); ctx.moveTo(cx - 14, base - 229); ctx.lineTo(cx - 9, base - 246); ctx.lineTo(cx + 9, base - 246); ctx.lineTo(cx + 14, base - 229); ctx.fill();
  ctx.fillStyle = "#8f8894"; ctx.fillRect(cx - 4, base - 258, 8, 26);
  ctx.fillStyle = "#bdb2a6"; ctx.beginPath(); ctx.moveTo(cx - 9, base - 262); ctx.quadraticCurveTo(cx - 7, base - 272, cx, base - 274); ctx.quadraticCurveTo(cx + 7, base - 272, cx + 9, base - 262); ctx.fill();
  line(ctx, cx, base - 273, cx, base - 296, "#8f8894", 3); line(ctx, cx, base - 296, cx, base - 312, "#8f8894", 1.5);
  ctx.fillStyle = "#6f6670"; for (const dx of [-14, 0, 14]) ctx.fillRect(cx + dx - 4, base - 14, 8, 14); // the entrance
  tree(ctx, x0 + 11.5 * T, base, 0.9, snow); tree(ctx, x0 + 21.7 * T, base, 0.9, snow);
}
function liberty(ctx, x0, cols, now, snow) { // the harbour, and the statue on her star-shaped fort
  const sea = 7.7 * T, cx = x0 + 13 * T;
  ctx.fillStyle = snow ? "#8399ae" : "#7fa3bb"; ctx.fillRect(x0, sea, cols * T, 9 * T - sea);
  ctx.fillStyle = "rgba(255,255,255,.35)"; for (let k = 0; k < 9; k++) ctx.fillRect(x0 + ((k * 131 + now / 40) % (cols * T - 26)), sea + 10 + (k % 3) * 10, 26, 1.5);
  ctx.save(); ctx.translate(cx, sea + 3); ctx.scale(1.3, 1.3);
  ell(ctx, 0, 0, 92, 5, snow ? "#dfe6ea" : "#8f9a6a", false); // the island
  for (let k = -5; k <= 5; k++) if (Math.abs(k) > 2) { ell(ctx, k * 15, -5, 10, 6, k % 2 ? "#a99a62" : "#9a9563", false); if (snow) ell(ctx, k * 15, -9, 8, 2, SNOW, false); }
  ctx.fillStyle = "#b0a79b"; ctx.beginPath(); ctx.moveTo(-44, 1); ctx.lineTo(-38, -12); ctx.lineTo(38, -12); ctx.lineTo(44, 1); ctx.fill(); // the fort
  ctx.fillStyle = "#9a9187"; ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(0, -12); ctx.lineTo(14, 2); ctx.fill(); // one of its points, towards us
  ctx.fillStyle = "#cbbfac"; ctx.fillRect(-23, -18, 46, 7); // the pedestal: a stepped foot, a tapering shaft with a loggia, a cornice
  ctx.beginPath(); ctx.moveTo(-18, -18); ctx.lineTo(-14, -52); ctx.lineTo(14, -52); ctx.lineTo(18, -18); ctx.fill();
  ctx.fillStyle = "#b5a895"; ctx.fillRect(-18, -29, 36, 2.5); ctx.fillRect(-17, -54, 34, 4);
  ctx.fillStyle = "#857a72"; for (const dx of [-8, -2, 4]) ctx.fillRect(dx, -45, 4, 13);
  if (snow) { ctx.fillStyle = SNOW; ctx.fillRect(-38, -13.5, 76, 2.5); ctx.fillRect(-17, -55, 34, 2); }
  ctx.translate(0, -54); // the statue, from her feet up
  const cu = "#7fae9c", dk = "#5f8f80", lt = "#9cc5b3";
  ctx.lineCap = "round";
  line(ctx, -6, -51, -11, -62, cu, 6.5); line(ctx, -11, -62, -11.5, -74, cu, 4.5); // her right arm, held up
  ctx.fillStyle = cu; ctx.beginPath(); // the robe: wide at the hem, one knee forward
  ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-12, -22, -9, -36); ctx.quadraticCurveTo(-11, -47, -8, -52); ctx.quadraticCurveTo(0, -57, 8, -52);
  ctx.quadraticCurveTo(13, -44, 11, -32); ctx.quadraticCurveTo(12, -14, 13, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dk; ctx.lineWidth = 1.1; ctx.beginPath(); // its folds, and the sash across her
  for (const [a, b] of [[-8, -6], [-3, -2], [2, 1], [7, 5]]) { ctx.moveTo(a, -1); ctx.quadraticCurveTo(a - 1, -18, b, -31); }
  ctx.moveTo(-8, -34); ctx.lineTo(8, -49); ctx.moveTo(-8, -29); ctx.quadraticCurveTo(2, -31, 9, -40); ctx.stroke();
  ctx.save(); ctx.translate(11, -39); ctx.rotate(0.2); ctx.fillStyle = lt; ctx.fillRect(-4, -8, 7.5, 14); ctx.strokeRect(-4, -8, 7.5, 14); ctx.restore(); // the tablet in her left arm
  ctx.fillStyle = cu; ctx.fillRect(-2.5, -58, 5, 5);
  ell(ctx, 0, -61.5, 5.6, 5.6, dk, false); ell(ctx, 0, -60, 4.2, 5, lt, false); // her hair and face
  for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.4; line(ctx, Math.cos(a) * 6, -63 + Math.sin(a) * 4, Math.cos(a) * 13, -63 + Math.sin(a) * 11, cu, 1); } // the crown's seven rays
  ctx.fillStyle = cu; ctx.beginPath(); ctx.ellipse(0, -64, 6.6, 4, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-6.6, -64.4, 13.2, 1.8); // the diadem
  ctx.fillStyle = dk; ctx.fillRect(-15, -77, 7, 2.4); ctx.fillRect(-13, -75, 3, 4); // the torch's balcony
  ell(ctx, -11.5, -81, 2.7, 4.4, "#e8b84e", false); // the gilded flame
  ctx.restore();
  for (const [c, s] of [[0.2, 1.5], [1.9, 1.15], [cols - 1.9, 1.15], [cols - 0.2, 1.5]]) tree(ctx, x0 + c * T, 9 * T, s, snow); // the park's trees, where the water's edge would show
  ctx.fillStyle = "#4f5560"; ctx.fillRect(x0, 9 * T - 19, cols * T, 2.5); ctx.fillRect(x0, 9 * T - 6, cols * T, 1.5); // the promenade's railing
  for (let k = 0; k <= cols * 2; k++) ctx.fillRect(x0 + k * 16 - 1, 9 * T - 18, k % 6 ? 1.2 : 3, 18);
}

// ---- tiles
function snowCap(ctx, x, y, lc) { // fresh snow on top of whatever the cats run on
  ctx.fillStyle = SNOW; ctx.fillRect(x, y - 1, T, 5); ell(ctx, x + 8, y + 4, 8, 1.5 + hash(lc) * 2, SNOW, false); ell(ctx, x + 24, y + 4, 8, 1.5 + hash(lc + 500) * 2, SNOW, false);
}
const BROWN = ["#b08a74", "#a8816c", "#b8947e"]; // brownstone, a few related tones
function brownstone(ctx, w, x, y, c, r, lc, above) {
  const wall = (d) => plain(lc + d) && tile(w, c + d, r) === "#" && tile(w, c + d, r - 1) === "#";
  const house = Math.floor(lc / 5), k = lc % 5;
  ctx.fillStyle = BROWN[Math.floor(hash(house + 29) * BROWN.length)]; ctx.fillRect(x, y, T, T);
  if (above !== "#") { // the flat roof's edge: a heavy cornice on brackets
    ctx.fillStyle = "#6f5449"; ctx.fillRect(x, y, T, 9); ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x, y, T, 1.5);
    ctx.fillStyle = "#5f473e"; for (const b of [4, 20]) ctx.fillRect(x + b, y + 9, 6, 6);
    return;
  }
  ctx.fillStyle = "#d3bca6"; ctx.fillRect(x + 7, y + 3, 18, 4); ctx.fillRect(x + 7, y + 26, 18, 2.5); // a lintel and a sill
  ctx.fillStyle = hash(c * 17 + r * 3) > 0.9 ? "#f2d9a0" : "#554f60"; ctx.fillRect(x + 9, y + 7, 14, 19);
  ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x + 9, y + 16, 14, 1.5);
  if (k === 0) { ctx.fillStyle = "rgba(60,40,30,.25)"; ctx.fillRect(x, y, 1.5, T); } // where the next house starts
  if (hash(house * 7 + 3) > 0.6 && ((k === 2 && wall(1)) || (k === 3 && wall(-1)))) { // a fire escape down the front
    ctx.fillStyle = "#3f3a42"; ctx.fillRect(x, y + 27, T, 3); ctx.fillRect(x, y + 17, T, 1.5);
    for (let b = 2; b < T; b += 8) ctx.fillRect(x + b, y + 17, 1.2, 10);
    if (k === 2) line(ctx, x + 4, y + 27, x + T, y - 2, "#3f3a42", 2);
  }
}
function street(ctx, x, y, r, lc) { // the pavement, its kerb, the road with a yellow line
  if (r === 9) {
    ctx.fillStyle = "#c3bdb3"; ctx.fillRect(x, y, T, T); ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(x + 15, y, 1.5, 24);
    ctx.fillStyle = "#dcd7cd"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "#98938c"; ctx.fillRect(x, y + 24, T, 8);
  } else {
    ctx.fillStyle = "#676771"; ctx.fillRect(x, y, T, T);
    if (r === 11 && lc % 4 < 2) { ctx.fillStyle = "#d9b65a"; ctx.fillRect(x, y + 4, T, 4); }
  }
}
function promenade(ctx, x, y, r) { // the harbour front: stone paving on a granite wall
  ctx.fillStyle = r === 9 ? "#c9c4ba" : "#a19c96"; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(x + (r % 2 ? 0 : 16), y, 1.5, T); ctx.fillRect(x, y + T - 2, T, 2);
  if (r === 9) { ctx.fillStyle = "#e0dbd1"; ctx.fillRect(x, y, T, 4); }
}
function deck(ctx, x, y, lc) { // the bridge's plank walkway over its steel truss, a low railing
  ctx.fillStyle = "#a98a70"; ctx.fillRect(x, y, T, 9); ctx.fillStyle = "rgba(50,35,30,.3)"; for (const s of [7, 15, 23, 31]) ctx.fillRect(x + s, y, 1, 9);
  ctx.fillStyle = "#7c6c6a"; ctx.fillRect(x, y + 9, T, 4); ctx.fillRect(x, y + 27, T, 4);
  line(ctx, x, y + 28, x + 16, y + 12, "#7c6c6a", 2); line(ctx, x + 16, y + 12, x + T, y + 28, "#7c6c6a", 2);
  line(ctx, x, y - 9, x + T, y - 9, "#7c6c6a", 1.5); if (lc % 2) line(ctx, x + 2, y - 9, x + 2, y, "#7c6c6a", 1.5);
}
function car(ctx, x, y, r, lc) { // a stainless-steel subway car: dark windows, sliding doors, ribbed sides, a flat face at the front
  const k = (lc - EL.c - 1) % 14, front = lc === EL.c + 41 - 1;
  ctx.fillStyle = "#cfd4da"; ctx.fillRect(x, y, T, T);
  if (r === 7) { // the roof the cats run on, then the windows
    ctx.fillStyle = "#a4abb5"; ctx.fillRect(x, y, T, 6); ctx.fillStyle = "#e6e9ed"; ctx.fillRect(x, y, T, 1.5);
    if (k % 4 === 2) { ctx.fillStyle = "#8d949f"; ctx.fillRect(x + 4, y - 3, 24, 3); } // a roof vent
    ctx.fillStyle = "#454b5a"; if (k % 4 !== 1) ctx.fillRect(x + 3, y + 13, T - 6, 17);
  } else {
    ctx.fillStyle = "#aeb5be"; for (const s of [6, 11, 16, 21]) ctx.fillRect(x, y + s, T, 1.5); // the ribs
    ctx.fillStyle = "#4a4c56"; ctx.fillRect(x, y + 25, T, 7); // the underframe and its wheels
    if (k === 1 || k === 2 || k === 9 || k === 10) ell(ctx, x + 16, y + 27, 5, 5, "#33343c", false);
  }
  if (k % 4 === 1) { // a pair of doors, both rows high
    ctx.fillStyle = "#bcc3cb"; ctx.fillRect(x + 3, r === 7 ? y + 9 : y, 26, r === 7 ? T - 9 : 25);
    if (r === 7) { ctx.fillStyle = "#454b5a"; ctx.fillRect(x + 6, y + 13, 8, 17); ctx.fillRect(x + 18, y + 13, 8, 17); }
    ctx.fillStyle = "#878e99"; ctx.fillRect(x + 15.5, r === 7 ? y + 9 : y, 1.2, r === 7 ? T - 9 : 25);
  }
  if (front) { // the cab end, seen edge-on
    ctx.fillStyle = "#33363f"; ctx.fillRect(x + 22, r === 7 ? y + 8 : y, 10, r === 7 ? T - 8 : 25);
    if (r === 7) ell(ctx, x + 11, y + 21, 5, 5, "#e2a23c", false); else ell(ctx, x + 28, y + 15, 2.6, 2.6, "#fff3c4", false); // the line's plain disc; a headlight
  }
  if (k === 0) line(ctx, x + 0.6, y, x + 0.6, y + (r === 7 ? T : T - 4), OUT, 1.2);
  if (k === 11) line(ctx, x + T - 0.6, y, x + T - 0.6, y + (r === 7 ? T : T - 4), OUT, 1.2);
}
function elevated(ctx, x, y, r, lc) { // the El's steel: rails on sleepers, a riveted girder, columns down to the street
  const steel = "#7f8d88", dark = "#66736f", k = (lc - EL.c) % 7;
  if (r === 9) {
    ctx.fillStyle = "#b9bec4"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "#3f3f47"; ctx.fillRect(x, y + 3, T, 5); ctx.fillStyle = "#77645a"; ctx.fillRect(x, y + 3, 12, 5); ctx.fillRect(x + 16, y + 3, 12, 5);
    ctx.fillStyle = steel; ctx.fillRect(x, y + 8, T, 24); ctx.fillStyle = dark; ctx.fillRect(x, y + 8, T, 3); ctx.fillRect(x, y + 28, T, 4); ctx.fillRect(x + 15, y + 11, 2, 17);
    return;
  }
  if (k === 3) { ctx.fillStyle = steel; ctx.fillRect(x + 8, y, 16, T); ctx.fillStyle = dark; ctx.fillRect(x + 8, y, 3, T); ctx.fillRect(x + 21, y, 3, T); }
  if (r === 10 && k === 2) line(ctx, x + 8, y, x + T + 8, y + 26, dark, 4); // knee braces
  if (r === 10 && k === 4) line(ctx, x + 24, y, x - 8, y + 26, dark, 4);
  if (r === 11) { ctx.fillStyle = "#676771"; ctx.fillRect(x, y + 18, T, 14); ctx.fillStyle = "#98938c"; ctx.fillRect(x, y + 15, T, 3); }
}
function canopy(ctx, w, x, y, c, r) { // a dark green canvas canopy with a cream edge, on two poles
  for (const [dc, px] of [[-1, x + 5], [1, x + T - 5]]) if (tile(w, c + dc, r) !== "=") {
    let g = r + 1; while (g < ROWS && !standable(tile(w, c, g))) g++;
    line(ctx, px, y + 6, px, g * T, "#6b6460", 2.5);
  }
  ctx.fillStyle = "#3f7a62"; ctx.fillRect(x, y, T, 9); for (const s of [4, 12, 20, 28]) ell(ctx, x + s, y + 9, 4, 4, "#3f7a62", false);
  ctx.fillStyle = "#efe6d2"; ctx.fillRect(x, y + 6, T, 2); ctx.fillStyle = "#2c5746"; ctx.fillRect(x, y, T, 2);
}
function fireEscape(ctx, w, x, y, c, r) { // an iron landing on the tenement wall: grating, railing, brackets, a drop ladder
  const iron = "#3f3a42", first = tile(w, c - 1, r) !== "E", last = tile(w, c + 1, r) !== "E";
  ctx.fillStyle = iron; ctx.fillRect(x, y, T, 5); ctx.fillRect(x, y - 17, T, 2);
  for (let b = 3; b < T; b += 8) ctx.fillRect(x + b, y - 16, 1.2, 16);
  if (first || last) { ctx.fillRect(first ? x : x + T - 2.5, y - 17, 2.5, 17); line(ctx, first ? x + 3 : x + T - 3, y + 18, first ? x + 20 : x + T - 20, y + 4, iron, 2); }
  if (last) { ctx.fillRect(x + 4, y + 5, 2, 50); ctx.fillRect(x + 18, y + 5, 2, 50); for (let s = 12; s < 54; s += 8) ctx.fillRect(x + 4, y + s, 15, 1.5); }
}
function tank(ctx, x, y, snow) { // a small rooftop water tank: legs, staves, a conical lid
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  ctx.fillStyle = "#5d5a63"; for (const s of [6, 23]) ctx.fillRect(x + s, y + 24, 3, 8);
  poly(ctx, [[x + 3, y + 3], [x + 29, y + 3], [x + 29, y + 25], [x + 3, y + 25]], "#a5836a");
  ctx.fillStyle = "#6a5a55"; for (const s of [9, 15, 21]) ctx.fillRect(x + 3, y + s, 26, 1.5);
  poly(ctx, [[x + 1, y + 4], [x + 16, y - 8], [x + 31, y + 4]], snow ? SNOW : "#83716a");
}
function mailbox(ctx, x, y, snow) { // a blue street mailbox with its rounded top
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  ctx.fillStyle = "#2f4a78"; ctx.fillRect(x + 6, y + 27, 4, 5); ctx.fillRect(x + 22, y + 27, 4, 5);
  ctx.beginPath(); ctx.moveTo(x + 4, y + 28); ctx.lineTo(x + 4, y + 12); ctx.quadraticCurveTo(x + 4, y + 1, x + 16, y + 1); ctx.quadraticCurveTo(x + 28, y + 1, x + 28, y + 12); ctx.lineTo(x + 28, y + 28); ctx.closePath();
  ctx.fillStyle = "#4a6da3"; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#2f4a78"; ctx.fillRect(x + 9, y + 9, 14, 3); ctx.fillStyle = "#e9edf3"; ctx.fillRect(x + 10, y + 17, 12, 5);
  if (snow) ell(ctx, x + 16, y + 2, 9, 2.5, SNOW, false);
}
function cart(ctx, x, y, snow) { // a hot-dog cart on the bridge's walkway
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 1, y + 6], [x + 31, y + 6], [x + 31, y + 25], [x + 1, y + 25]], "#d5d9de");
  ctx.fillStyle = "#c06a4c"; ctx.fillRect(x + 2, y + 12, 28, 6); ctx.fillStyle = "#e9c15c"; ctx.fillRect(x + 2, y + 14, 28, 2);
  poly(ctx, [[x, y + 1], [x + 32, y + 1], [x + 32, y + 6], [x, y + 6]], snow ? SNOW : "#9aa1ab");
  for (const wx of [x + 8, x + 24]) { ell(ctx, wx, y + 26, 5.5, 5.5, "#3a3a44"); ell(ctx, wx, y + 26, 2, 2, "#c8c8c8", false); }
}
function viewer(ctx, x, y, snow) { // the promenade's coin binoculars on their post
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 9, y + 32], [x + 12, y + 16], [x + 20, y + 16], [x + 23, y + 32]], "#7d8794");
  poly(ctx, [[x + 3, y + 5], [x + 8, y + 1], [x + 25, y + 1], [x + 29, y + 5], [x + 29, y + 13], [x + 22, y + 18], [x + 10, y + 18], [x + 3, y + 13]], "#b4bcc6");
  ell(ctx, x + 11, y + 9, 4, 4, "#454b5a"); ell(ctx, x + 21, y + 9, 4, 4, "#454b5a");
  if (snow) ell(ctx, x + 16, y + 1, 9, 2.2, SNOW, false);
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const above = tile(w, c, r - 1), snow = w.twist;
  if (ch === "#") {
    if (onBridge(lc)) deck(ctx, x, y, lc);
    else if (on(EL, lc)) r < 9 ? car(ctx, x, y, r, lc) : elevated(ctx, x, y, r, lc);
    else if (on(LIB, lc)) promenade(ctx, x, y, r);
    else if (on(TENE, lc) || on(EMPIRE, lc)) street(ctx, x, y, r, lc);
    else brownstone(ctx, w, x, y, c, r, lc, above);
    if (snow && !standable(above)) snowCap(ctx, x, y, lc);
  } else if (ch === "B") (onBridge(lc) ? cart : on(LIB, lc) ? viewer : on(TENE, lc) || on(EMPIRE, lc) ? mailbox : tank)(ctx, x, y, snow);
  else if (ch === "=") { canopy(ctx, w, x, y, c, r); if (snow) snowCap(ctx, x, y, lc); }
  else if (ch === "E") {
    if (on(TENE, lc)) { fireEscape(ctx, w, x, y, c, r); if (snow) { ctx.fillStyle = SNOW; ctx.fillRect(x, y - 1, T, 3); } }
    else { ctx.fillStyle = snow ? SNOW : "#6a5a55"; ctx.fillRect(x, y, T, 5); } // the water tower's rim
  }
}

export const NEWYORK = {
  ...rows,
  id: "newyork",
  blurb: "fire escapes, the El and the Brooklyn Bridge",
  cover: "bridge", // the landmark the home screen shows
  twist: "❄️ The first snow is falling!", // what the race says when lap 2 begins
  stars: 25,
  fish: 1250,
  powers: {
    sits: ["Yellow Cab", "🚕", "Hop in a yellow cab: it honks, then rams the cat just ahead."],
    milk: ["Soda", "🥤", "A 1.5 s trail of spilled soda that slows the cats behind."],
    catnip: ["Manhole Steam", "♨️", "A cloud of steam that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#8397b0"); g.addColorStop(0.6, "#b4c2d1"); g.addColorStop(1, "#d3dbe4"); }
      else { g.addColorStop(0, "#6c9cc8"); g.addColorStop(0.36, "#b4cbd0"); g.addColorStop(0.68, "#f3d6a0"); g.addColorStop(1, "#ecb878"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      if (!w.twist) ell(ctx, viewW * 0.8, 3.4 * T, 26, 26, "rgba(255,243,212,.9)", false);
      // The harbour is open water: the skyline fades out on the way to it.
      const W = rows.cols * T, away = Math.abs((((camX + viewW / 2) % W) + W) % W - (LIB.c + LIB.cols / 2) * T);
      ctx.globalAlpha = Math.max(0, Math.min(1, away / (14 * T) - 0.9));
      if (ctx.globalAlpha > 0) {
        skyline(ctx, camX, viewW, 0.15, 74, 9.2 * T, w.twist ? "#a3b1c2" : "#c3b6b8", false);
        skyline(ctx, camX, viewW, 0.35, 108, 10 * T, w.twist ? "#8b9ab0" : "#a898a6", true);
      }
      ctx.globalAlpha = 1;
      if (w.twist) snowfall(ctx, viewW, viewTop, viewH, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "tenements") tenements(ctx, x0, w.twist);
      if (d.kind === "tank") waterTower(ctx, x0, w.twist);
      if (d.kind === "bridge") bridge(ctx, x0, d.c === BRIDGE.c, w.twist);
      if (d.kind === "empire") empire(ctx, x0, w.twist);
      if (d.kind === "liberty") liberty(ctx, x0, d.cols, now, w.twist);
    },
    tile: drawTile,
    column(ctx, w, c, lc, now) {
      const x = c * T;
      if (onBridge(lc)) { // the East River under the bridge, and the towers' stone feet in it
        const k = (lc - BRIDGE.c) % BRIDGE.cols, y = 10 * T;
        if (k >= 10 && k < 16) { ctx.fillStyle = "#b3a08a"; ctx.fillRect(x, y, T, 2 * T); ctx.fillStyle = "rgba(80,62,52,.14)"; for (const s of [14, 30, 46]) ctx.fillRect(x, y + s, T, 1.5); }
        ctx.fillStyle = w.twist ? "#71889f" : "#6791ad"; ctx.fillRect(x, y + (k >= 10 && k < 16 ? 44 : 22), T, 2 * T);
        ctx.fillStyle = "rgba(255,255,255,.3)"; if ((lc + Math.floor(now / 500)) % 5 === 0) ctx.fillRect(x + 6, 11.6 * T, 18, 1.5);
        return;
      }
      const j = lc - EL.c - 1;
      if (j % 14 > 11 && j > 0 && j < 40) line(ctx, x, 8.7 * T, x + T, 8.7 * T, "#4a4c56", 3); // the coupling between the cars
      if (tile(w, c, ROWS - 1) !== ".") return;
      let a = c, b = c + 1; // a gap's bouncy hot-dog umbrella, as wide as the gap
      while (tile(w, a - 1, ROWS - 1) === ".") a--;
      while (tile(w, b, ROWS - 1) === ".") b++;
      for (let s = 0; s < 4; s++) {
        const px = x + s * 8, top = (q) => ROWS * T - 24 + 12 * ((q - a * T) / ((b - a) * T) * 2 - 1) ** 2;
        ctx.fillStyle = ((px / 16) | 0) % 2 ? "#e3b94f" : "#4a6da3";
        ctx.beginPath(); ctx.moveTo(px, top(px)); ctx.lineTo(px + 8, top(px + 8)); ctx.lineTo(px + 8, ROWS * T - 7); ctx.lineTo(px, ROWS * T - 7); ctx.fill();
      }
    },
    // Power-up reskins: the same rules, New York's look and sound.
    ents: {
      milk(ctx, e) { // spilled soda, fizzing
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#7a4326", false); ell(ctx, e.x + 9, e.y + 3, 6, 1.3, "#b9794c", false);
        for (const [dx, dy, s] of [[4, 1, 1.8], [15, -1, 2.2], [22, 2, 1.6]]) ell(ctx, e.x + dx, e.y + dy, s, s, "#f1dcc4", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // steam from a manhole: soft grey-white puffs, rising
        ctx.save();
        const a = Math.min(1, e.ttl * 0.6);
        for (let k = 0; k < 9; k++) {
          const f = (now / 2600 + hash(k * 3)) % 1, px = e.x + (hash(k * 7) - 0.5) * e.rad * 1.3 + Math.sin(now / 700 + k) * 6, py = e.y + e.rad * (0.35 - f * 0.95), s = e.rad * (0.2 + 0.2 * f);
          ctx.globalAlpha = a * 0.55 * Math.sin(f * Math.PI);
          ell(ctx, px, py + 3, s, s * 0.8, "#aab4c4", false); ell(ctx, px, py, s * 0.9, s * 0.7, "#f6f8fb", false);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a yellow cab: the cat in the open window, a roof light, a checkered stripe
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      line(ctx, -19, -15, -15, -41, "#e0a81e", 3); line(ctx, 21, -16, 14, -41, "#e0a81e", 3); // the pillars
      ctx.beginPath(); ctx.roundRect(-18, -45, 35, 5, 2.5); ctx.fillStyle = "#ffc933"; ctx.fill(); ctx.stroke(); // the roof
      ctx.beginPath(); ctx.roundRect(-6, -50, 12, 5, 1.5); ctx.fillStyle = "#fff6d8"; ctx.fill(); ctx.stroke(); // its light
      ctx.beginPath(); ctx.moveTo(-29, -4); ctx.lineTo(-29, -13); ctx.quadraticCurveTo(-28, -16, -20, -16); ctx.lineTo(20, -16); ctx.quadraticCurveTo(31, -15, 32, -10); ctx.lineTo(32, -4); ctx.closePath(); // the body
      ctx.fillStyle = "#ffc933"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#26262e"; for (let k = 0; k < 11; k++) ctx.fillRect(-26 + k * 5, k % 2 ? -10 : -12.5, 2.5, 2.5);
      ell(ctx, 30, -9.5, 2.2, 2.2, "#fff6b0"); ctx.fillStyle = "#c9ced6"; ctx.fillRect(28, -5.5, 6, 2.5); // headlight, bumper
      for (const wx of [-17, 19]) { ell(ctx, wx, -3.5, 5, 5, "#26262e"); ell(ctx, wx, -3.5, 2, 2, "#c8c8c8", false); line(ctx, wx, -3.5, wx + Math.cos(run) * 4, -3.5 + Math.sin(run) * 4, "#888", 1); }
    },
    fx: {
      milk: ["#7a4326", "#b9794c", "#f1dcc4"],
      catnip: ["#ffffff", "#dfe5ee", "#c3ccda"],
      catnipShape: "dot",
      sits: "HONK HONK!",
    },
    sounds: { sits: "honk", slow: "slurp" },
  },
};
