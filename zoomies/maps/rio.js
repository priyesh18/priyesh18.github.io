// Rio: stepped hillside houses, the Copacabana promenade, the Lapa Arches with the Santa Teresa tram on top, and
// Corcovado and Sugarloaf across the water. Lap 1 is a clear morning; from lap 2 a carnival sunset. A map is its
// track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Rio",
  seg(sky(5) + `
............???...............
...........=======............
..............................
.......................B......
##############################
##############################
##############################`, "start"),

  // Copacabana: the wave mosaic at street level, parasols to hop along
  seg(sky(4, 40) + `
.................fff....................
........??......=====...................
.......=====..............=====.........
........................................
..B.................B.............B.....
########################################
########################################
########################################`, "copa"),

  // the hillside: houses stepping up to the aqueduct
  seg(sky(4) + `
.............??...............
..............................
......................########
...........########...########
...........########...########
########...########...########
########...########...########
########...########...########`),

  // The Lapa Arches: run on the tram line, over the tram stopped on it
  seg(sky(3, 44) + `
..................fff.......................
.......??.......#######...........??........
................#######.....................
############################################
############################################
############################################
############################################
############################################
############################################`, "arches"),

  // and down the other side
  seg(sky(4) + `
..............................
.............??...............
#######.......................
#######..#########............
#######..#########............
#######..#########..##########
#######..#########..##########
#######..#########..##########`),

  // The lagoon path, Corcovado far behind
  seg(sky(4, 40) + `
........................................
.....??.........................??......
....=====......................=====....
........................................
............B..............B............
########################################
########################################
########################################`, "corcovado"),

  seg(sky(4) + `
...............??.............
..............=====...........
...=====......................
..............................
..........................B...
#########...########...#######
#########...########...#######
#########...########...#######`),

  // The Urca sea wall, Sugarloaf across the bay
  seg(sky(4, 40) + `
.....fff................................
....=====........................??.....
................................=====...
........................................
..............B............B............
########################################
########################################
########################################`, "sugarloaf"),

  seg(sky(5) + `
......??......................
..................???.........
.....######.....#######.......
.....######.....#######.......
###########...############..##
###########...############..##
###########...############..##`),

  seg(sky(5) + `
.........??...................
........=====.................
..............................
....................B.........
#############...##############
#############...##############
#############...##############`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const COPA = at("copa"), ARCHES = at("arches"), LAGOON = at("corcovado"), URCA = at("sugarloaf");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const SHORE = 8.2 * T; // every hill stands on this waterline, the sea below it

// ---- sky: rounded granite hills over the sea
function hills(ctx, camX, viewW, para, step, tall, color) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = tall * (0.45 + hash(k * 7 + step) * 0.55), x = k * step - off, half = step * (0.55 + hash(k * 3 + step) * 0.3), lean = (hash(k * 5 + step) - 0.5) * half * 0.6;
    ctx.beginPath(); ctx.moveTo(x - half, SHORE);
    ctx.bezierCurveTo(x - half * 0.55, SHORE - h * 0.2, x + lean - half * 0.5, SHORE - h, x + lean, SHORE - h);
    ctx.bezierCurveTo(x + lean + half * 0.5, SHORE - h, x + half * 0.55, SHORE - h * 0.2, x + half, SHORE); ctx.fill();
  }
}
const PAPER = ["#f2c14e", "#e8806a", "#fff1d6"];
function confetti(ctx, viewW, viewTop, viewH, now) { // a few pieces, behind the track
  for (let k = 0; k < 22; k++) {
    const x = hash(k + 1) * viewW + Math.sin(now / 900 + k) * 14, y = viewTop + ((hash(k * 7 + 3) * viewH + now * 0.03 * (1 + hash(k * 5))) % viewH);
    ctx.save(); ctx.translate(x, y); ctx.rotate(now / 700 + k); ctx.fillStyle = PAPER[k % 3]; ctx.fillRect(-3, -1.5, 6, 3); ctx.restore();
  }
}

// ---- landmarks behind street-level track
function sugarloaf(ctx, x0, twist, now) { // Urca hill, then the taller, steeper Sugarloaf, and the cable car between their tops
  const S = SHORE, ux = x0 + 12 * T, px = x0 + 23.5 * T, rock = twist ? "#8d7480" : "#84908d", dark = twist ? "#78626f" : "#717f7c", green = twist ? "#7f796c" : "#6d9a7c";
  ctx.save();
  const loaf = () => {
    ctx.beginPath(); ctx.moveTo(px - 125, S); ctx.bezierCurveTo(px - 84, S - 30, px - 80, S - 206, px - 14, S - 220);
    ctx.bezierCurveTo(px + 40, S - 226, px + 62, S - 130, px + 84, S - 66); ctx.quadraticCurveTo(px + 105, S - 14, px + 150, S); ctx.closePath();
  };
  loaf(); ctx.fillStyle = rock; ctx.fill();
  ctx.save(); loaf(); ctx.clip();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(px + 4, S - 230); ctx.bezierCurveTo(px + 30, S - 150, px + 24, S - 80, px + 50, S); ctx.lineTo(px + 160, S); ctx.lineTo(px + 160, S - 230); ctx.fill(); // the shaded side
  ctx.strokeStyle = "rgba(40,50,55,.16)"; ctx.lineWidth = 2; // water streaks down the bare granite
  for (const d of [-52, -34, -16, 0]) { ctx.beginPath(); ctx.moveTo(px + d * 0.5 - 6, S - 190); ctx.quadraticCurveTo(px + d - 4, S - 120, px + d * 1.2, S - 50); ctx.stroke(); }
  ctx.fillStyle = green; ell(ctx, px - 12, S - 222, 24, 7, green, false); // scrub on the top
  ctx.beginPath(); ctx.moveTo(px - 130, S); ctx.lineTo(px - 105, S - 44); ctx.bezierCurveTo(px - 50, S - 46, px - 20, S - 20, px + 20, S - 32); ctx.bezierCurveTo(px + 48, S - 40, px + 60, S - 62, px + 90, S - 70); ctx.lineTo(px + 155, S); ctx.fill(); // the forest at its foot
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(ux - 185, S); ctx.bezierCurveTo(ux - 120, S - 34, ux - 95, S - 116, ux - 20, S - 121);
  ctx.bezierCurveTo(ux + 60, S - 126, ux + 90, S - 60, ux + 215, S); ctx.closePath(); ctx.fillStyle = green; ctx.fill();
  ctx.beginPath(); ctx.moveTo(ux + 30, S - 108); ctx.bezierCurveTo(ux + 62, S - 92, ux + 70, S - 60, ux + 104, S - 38); ctx.bezierCurveTo(ux + 60, S - 40, ux + 36, S - 66, ux + 30, S - 108); ctx.fillStyle = rock; ctx.fill(); // its bare flank
  const ax = ux + 6, ay = S - 129, bx = px - 18, by = S - 227, cy = (ay + by) / 2 + 26;
  ctx.fillStyle = "#e9e4d8"; ctx.fillRect(ax - 16, ay - 2, 18, 11); ctx.fillRect(bx - 2, by - 2, 18, 11); // the two stations
  ctx.strokeStyle = "rgba(45,48,60,.75)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, cy, bx, by); ctx.stroke();
  const f = 0.5 + 0.38 * Math.sin(now / 9000), g = 1 - f, gx = g * g * ax + 2 * g * f * (ax + bx) / 2 + f * f * bx, gy = g * g * ay + 2 * g * f * cy + f * f * by;
  line(ctx, gx, gy, gx, gy + 6, "#2d303c", 1.2);
  ctx.beginPath(); ctx.roundRect(gx - 11, gy + 6, 22, 12, 5); ctx.fillStyle = "#f2efe6"; ctx.fill(); ctx.strokeStyle = "#2d303c"; ctx.stroke();
  ctx.fillStyle = "#53707f"; ctx.fillRect(gx - 8, gy + 8.5, 16, 4.5);
  ctx.restore();
}
function corcovado(ctx, x0, twist) { // Corcovado's sharp peak over the forest, Christ the Redeemer small on top
  const S = SHORE, px = x0 + 20 * T, top = S - 196, green = twist ? "#7f796c" : "#6d9a7c", rock = twist ? "#8d7480" : "#84908d";
  ctx.save();
  ctx.beginPath(); ctx.moveTo(px - 330, S); ctx.bezierCurveTo(px - 230, S - 26, px - 190, S - 92, px - 110, S - 104);
  ctx.bezierCurveTo(px - 70, S - 112, px - 44, S - 172, px - 13, top); ctx.lineTo(px + 13, top);
  ctx.bezierCurveTo(px + 38, S - 160, px + 46, S - 92, px + 100, S - 74); ctx.bezierCurveTo(px + 180, S - 60, px + 220, S - 14, px + 320, S); ctx.closePath();
  ctx.fillStyle = green; ctx.fill();
  ctx.beginPath(); ctx.moveTo(px + 4, top + 3); ctx.lineTo(px + 13, top); ctx.bezierCurveTo(px + 38, S - 160, px + 46, S - 92, px + 100, S - 74); ctx.bezierCurveTo(px + 60, S - 62, px + 22, S - 84, px + 4, top + 3); ctx.fillStyle = rock; ctx.fill(); // the sheer granite face
  // the statue: pedestal, robe, level arms with hanging sleeves, head
  const stone = "#f1eee6", shade = "#c9c6bf";
  ctx.fillStyle = shade; ctx.fillRect(px - 11, top - 2, 22, 4); ctx.fillRect(px - 4, top - 10, 8, 9);
  ctx.fillStyle = stone; ctx.beginPath();
  for (const [x, y] of [[-4, -10], [-3.2, -24], [-4, -29], [-17, -30], [-17, -32.5], [-4, -34], [4, -34], [17, -32.5], [17, -30], [4, -29], [3.2, -24], [4, -10]]) ctx.lineTo(px + x, top + y);
  ctx.closePath(); ctx.fill();
  ell(ctx, px, top - 37, 2.3, 3.2, stone, false);
  line(ctx, px + 1.5, top - 27, px + 2, top - 11, shade, 1.2);
  ctx.restore();
}
function palm(ctx, x, y, h) { // a coconut palm: a slim leaning trunk, drooping fronds
  ctx.lineCap = "round"; ctx.strokeStyle = "#8b7359"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2, y - h * 0.5, x + 9, y - h); ctx.stroke();
  ctx.strokeStyle = "#4f7d59"; ctx.lineWidth = 4;
  for (const [dx, dy] of [[-28, 10], [-24, -8], [-8, -19], [12, -18], [26, -6], [28, 11]]) { ctx.beginPath(); ctx.moveTo(x + 9, y - h); ctx.quadraticCurveTo(x + 9 + dx * 0.6, y - h + dy - 9, x + 9 + dx, y - h + dy + 5); ctx.stroke(); }
  ctx.lineCap = "butt";
}
function copacabana(ctx, x0, cols, twist) { // the beach behind, and the promenade's black-and-white waves under the cats
  const x1 = x0 + cols * T, y0 = 9 * T;
  ctx.save();
  ctx.fillStyle = twist ? "#e3bd95" : "#ead9b4"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + 6 * T, y0 - 18, x0 + 14 * T, y0 - 18); ctx.lineTo(x1 - 14 * T, y0 - 18); ctx.quadraticCurveTo(x1 - 6 * T, y0 - 18, x1, y0); ctx.fill();
  for (const c of [5, 15, 23.5, 37]) palm(ctx, x0 + c * T, y0, 78 + (c % 3) * 10);
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, 3 * T); ctx.clip();
  ctx.fillStyle = "#ece7db"; ctx.fillRect(x0, y0, x1 - x0, 3 * T);
  ctx.fillStyle = "#5b5a62";
  for (let b = 0; b < 2; b++) { // the bands swell and thin as they roll, four tiles to a wave
    const y = y0 + 34 + b * 44, wave = (x, lag) => Math.sin(((x - x0) / (4 * T)) * Math.PI * 2 - lag) * 13;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, y - 9 + wave(x, 0));
    for (let x = x1; x >= x0; x -= 8) ctx.lineTo(x, y + 9 + wave(x, 0.7));
    ctx.fill();
  }
  ctx.fillStyle = "#cbc4b5"; ctx.fillRect(x0, y0, x1 - x0, 6); // the kerb
  ctx.restore();
}

// ---- the Lapa Arches: two tiers of white round arches, the tram line along the top
function tram(ctx, x, y, wd, h) { // the open yellow Santa Teresa tram, standing at y
  ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
  for (const wx of [0.24, 0.36, 0.64, 0.76]) ell(ctx, x + wd * wx, y - 5, 5.5, 5.5, "#3a3a42");
  ctx.fillStyle = "#9a7350"; for (let k = 0; k < 6; k++) { const bx = x + 18 + (k * (wd - 16)) / 6; ctx.fillRect(bx, y - 38, 4, 18); ctx.fillRect(bx, y - 27, 17, 6); } // wooden benches, open to the view behind
  ctx.fillStyle = "#e9b93c"; ctx.fillRect(x + 4, y - 21, wd - 8, 11); ctx.strokeRect(x + 4, y - 21, wd - 8, 11);
  ctx.fillStyle = "#f4ecd8"; ctx.fillRect(x + 6, y - 17, wd - 12, 2);
  for (let k = 0; k <= 6; k++) { ctx.fillStyle = "#e9b93c"; ctx.fillRect(x + 6 + (k * (wd - 16)) / 6, y - h + 8, 4, h - 28); }
  for (const ex of [x + 4, x + wd - 16]) { ctx.fillStyle = "#e9b93c"; ctx.fillRect(ex, y - 34, 12, 20); ctx.strokeRect(ex, y - 34, 12, 20); } // the end panels
  ell(ctx, x + wd - 5, y - 27, 3, 3, "#fff3c4");
  ctx.beginPath(); ctx.roundRect(x, y - h, wd, 9, 4); ctx.fillStyle = "#efe6d0"; ctx.fill(); ctx.stroke(); // the roof the cats run on
  ctx.fillStyle = "#5a4636"; ctx.fillRect(x + 2, y - 10, wd - 4, 3); // the running board
  ctx.restore();
}
function arches(ctx, x0, cols, twist) {
  const x1 = x0 + cols * T, top = 6 * T, foot = ROWS * T - 6, mid = 9.1 * T, hw = 20;
  const open = (dx) => { // every arch opening, dx to the side
    for (let x = x0 + T; x < x1; x += 2 * T) for (const [y, spring] of [[mid - 6, top + 22 + hw], [foot, mid + 12 + hw]]) {
      ctx.moveTo(x - hw + dx, y); ctx.lineTo(x - hw + dx, spring); ctx.arc(x + dx, spring, hw, Math.PI, 0); ctx.lineTo(x + hw + dx, y); ctx.closePath();
    }
  };
  ctx.save();
  ctx.fillStyle = twist ? "#d3b3a0" : "#cfd3c6"; ctx.fillRect(x0, 10.8 * T, x1 - x0, 1.2 * T); // the square and the old town behind it, pale
  for (let k = 0; k < cols / 4; k++) { ctx.fillStyle = twist ? "#c39c92" : "#b9c4bc"; const h = 86 + hash(k + 5) * 30; ctx.fillRect(x0 + k * 4 * T, 10.8 * T - h, 4 * T, h); }
  ctx.beginPath(); ctx.rect(x0, top, x1 - x0, foot - top); open(0); ctx.fillStyle = "#f1ede4"; ctx.fill("evenodd");
  ctx.save(); ctx.beginPath(); open(0); ctx.clip(); // the thickness of the wall, seen inside each arch
  ctx.beginPath(); ctx.rect(x0, top, x1 - x0, foot - top); open(-7); ctx.fillStyle = "#c4beb3"; ctx.fill("evenodd"); ctx.restore();
  ctx.fillStyle = "#d8d2c6"; ctx.fillRect(x0, mid - 6, x1 - x0, 4); ctx.fillRect(x0, top + 10, x1 - x0, 3); // ledges
  ctx.fillStyle = "#b5aa97"; ctx.fillRect(x0, foot, x1 - x0, 6); // the square at its foot
  ctx.fillStyle = "#8d877d"; ctx.fillRect(x0, top, x1 - x0, 5); ctx.fillStyle = "#5b5a60"; ctx.fillRect(x0, top, x1 - x0, 2); // the rail
  ctx.strokeStyle = "rgba(90,90,98,.6)"; ctx.lineWidth = 1.2; ctx.beginPath(); // a thin iron railing
  ctx.moveTo(x0, top - 13); ctx.lineTo(x1, top - 13); for (let x = x0 + T / 2; x < x1; x += T) { ctx.moveTo(x, top - 13); ctx.lineTo(x, top); }
  ctx.stroke(); ctx.restore();
  tram(ctx, x0 + 16 * T, top, 7 * T, 2 * T);
}

// ---- tiles
const WALLS = ["#e8dcc4", "#dcb8a2", "#dfc897"]; // cream, clay pink, sand
function house(ctx, x, y, r, lc, above) { // a plastered house: a clay-tiled edge, a few shuttered windows
  const n = Math.floor(lc / 5);
  ctx.fillStyle = WALLS[(n + (hash(n) > 0.5 ? 1 : 0)) % 3]; ctx.fillRect(x, y, T, T);
  if (lc % 5 === 0) { ctx.fillStyle = "rgba(70,40,30,.14)"; ctx.fillRect(x, y, 2, T); }
  if (above !== "#") {
    ctx.fillStyle = "#a8674f"; ctx.fillRect(x, y, T, 8); ctx.fillStyle = "#c08468"; ctx.fillRect(x, y, T, 2.5);
    ctx.fillStyle = "rgba(60,25,15,.2)"; for (let k = 7; k < T; k += 8) ctx.fillRect(x + k, y + 2, 1.5, 6);
  } else if ((lc % 5 === 1 || lc % 5 === 3) && hash(lc * 13 + r) > 0.25) {
    ctx.fillStyle = "#6d8c88"; ctx.fillRect(x + 6, y + 5, 20, 18);
    ctx.fillStyle = "#4a5560"; ctx.fillRect(x + 11, y + 6, 10, 16);
    ctx.fillStyle = "#f4ecdc"; ctx.fillRect(x + 5, y + 23, 22, 2.5);
  }
}
function path(ctx, x, y, r, lc) { // the lagoon path: a strip of grass over packed sand
  ctx.fillStyle = r === 9 ? "#d8c7a4" : "#c4b08b"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#7fa072"; ctx.fillRect(x, y, T, 6); }
  else if (hash(lc * 7 + r) > 0.7) { ctx.fillStyle = "rgba(90,70,40,.15)"; ctx.fillRect(x + 8, y + 12, 12, 3); }
}
function seaWall(ctx, x, y, r, lc) { // Urca's low granite wall by the bay
  ctx.fillStyle = r === 9 ? "#c5beb2" : "#b0a99e"; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(60,55,50,.16)"; ctx.fillRect(x, y + 15, T, 1.5); ctx.fillRect(x, y + T - 1.5, T, 1.5);
  ctx.fillRect(x + (lc % 2 ? 6 : 20), y, 1.5, 15); ctx.fillRect(x + (lc % 2 ? 22 : 10), y + 16, 1.5, 15);
  if (r === 9) { ctx.fillStyle = "#e0dace"; ctx.fillRect(x, y, T, 6); }
}
function waterTank(ctx, x, y) { // the blue water tank on every Rio roof
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 3, y + 8], [x + 29, y + 8], [x + 26, y + T], [x + 6, y + T]], "#5d86a8");
  ctx.beginPath(); ctx.roundRect(x + 1, y + 1, 30, 8, 4); ctx.fillStyle = "#7ba1bf"; ctx.fill(); ctx.stroke();
}
function coconutCart(ctx, x, y) { // a beach seller's box, green coconuts on top
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  for (const dx of [8, 16, 24]) ell(ctx, x + dx, y + 6, 5, 5.5, "#7fa35c");
  poly(ctx, [[x + 2, y + 10], [x + 30, y + 10], [x + 30, y + T], [x + 2, y + T]], "#f1ede4");
  ctx.fillStyle = "#6d8c88"; ctx.fillRect(x + 3, y + 17, 26, 5);
}
function planter(ctx, x, y) { // a stone planter with a clipped shrub
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  ell(ctx, x + 16, y + 10, 12, 9, "#5f8c62");
  poly(ctx, [[x + 2, y + 15], [x + 30, y + 15], [x + 27, y + T], [x + 5, y + T]], "#d3cbbc");
}
function parasol(ctx, x, y, k) { // tile k of a five-wide beach parasol: a shallow canopy on one pole
  const cx = x + (2.5 - k) * T, edge = 2.5 * T;
  if (k === 2) line(ctx, cx, y + 6, cx, 9 * T, "#efe6d2", 4);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, T, 24); ctx.clip();
  ctx.beginPath(); ctx.moveTo(cx - edge, y + 16); ctx.quadraticCurveTo(cx - edge + 10, y, cx - edge + 34, y); ctx.lineTo(cx + edge - 34, y); ctx.quadraticCurveTo(cx + edge - 10, y, cx + edge, y + 16); ctx.closePath();
  ctx.fillStyle = "#e9b93c"; ctx.fill(); ctx.clip();
  ctx.fillStyle = "#f7efdc"; if (k % 2) ctx.fillRect(x, y, T, 24);
  ctx.fillStyle = "rgba(90,60,20,.18)"; ctx.fillRect(x, y + 12, T, 4);
  ctx.restore();
}
function canopy(ctx, w, c, x, y) { // a veranda roof of canvas on two posts, down to whatever it stands on
  const edge = tile(w, c - 1, y / T) !== "=" ? 5 : tile(w, c + 1, y / T) !== "=" ? T - 9 : null;
  if (edge != null) {
    let r = y / T + 1; while (r < ROWS && !"#B".includes(tile(w, c, r))) r++;
    ctx.fillStyle = "#8b7359"; if (r < ROWS) ctx.fillRect(x + edge, y + 6, 4, r * T - y - 6);
  }
  ctx.fillStyle = "#6d8c88"; ctx.fillRect(x, y, T, 10); ctx.fillStyle = "#8faaa5"; ctx.fillRect(x, y, T, 3);
  ctx.fillStyle = "#f1ede4"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 4 + k * 8, y + 10, 4, 0, Math.PI); ctx.fill(); }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (ch === "#") {
    if (on(ARCHES, lc) || on(COPA, lc)) return; // drawn whole, in deco
    if (on(LAGOON, lc)) return path(ctx, x, y, r, lc);
    if (on(URCA, lc)) return seaWall(ctx, x, y, r, lc);
    return house(ctx, x, y, r, lc, tile(w, c, r - 1));
  }
  if (ch === "B") return on(COPA, lc) ? coconutCart(ctx, x, y) : on(LAGOON, lc) || on(URCA, lc) ? planter(ctx, x, y) : waterTank(ctx, x, y);
  if (ch === "=") {
    if (!on(COPA, lc)) return canopy(ctx, w, c, x, y);
    let k = 0; while (tile(w, c - k - 1, r) === "=") k++;
    parasol(ctx, x, y, k);
  }
}

export const RIO = {
  ...rows,
  id: "rio",
  blurb: "the Lapa Arches, Copacabana and Sugarloaf",
  cover: "sugarloaf", // the landmark the home screen shows
  twist: "🎉 Sunset! Carnival is starting", // what the race says when lap 2 begins
  stars: 15,
  fish: 1800,
  powers: {
    sits: ["Yellow Tram", "🚋", "Hop on the little yellow tram: it rings, then rams the cat just ahead."],
    milk: ["Coconut Water", "🥥", "A 1.5 s trail of spilled coconut water that slows the cats behind."],
    catnip: ["Carnival Confetti", "🎉", "A cloud of confetti that makes cats running through it dizzy."],
    pigeon: ["Hang Glider", "🪂", "A hang glider carries you over everything for 2 s."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, SHORE);
      if (w.twist) { g.addColorStop(0, "#9a86b4"); g.addColorStop(0.55, "#eba58c"); g.addColorStop(1, "#ffd9a0"); }
      else { g.addColorStop(0, "#7fb3d9"); g.addColorStop(1, "#d8ebee"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ctx.fillStyle = w.twist ? "rgba(255,232,180,.9)" : "rgba(255,250,225,.85)"; ctx.beginPath(); ctx.arc(viewW * 0.8, (w.twist ? 4.6 : 1.2) * T, w.twist ? 36 : 24, 0, Math.PI * 2); ctx.fill();
      hills(ctx, camX, viewW, 0.12, 210, 120, w.twist ? "#c4949a" : "#a3c4c9");
      hills(ctx, camX, viewW, 0.3, 330, 88, w.twist ? "#a27f88" : "#86b0a4");
      ctx.fillStyle = w.twist ? "#c9959a" : "#79b0c8"; ctx.fillRect(0, SHORE, viewW, viewTop + viewH - SHORE); // the sea
      ctx.fillStyle = w.twist ? "#f0cba4" : "#e6dfc4"; ctx.fillRect(0, SHORE - 1, viewW, 3); // a far beach
      if (w.twist) confetti(ctx, viewW, viewTop, viewH, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "copa") copacabana(ctx, x0, d.cols, w.twist);
      if (d.kind === "arches") arches(ctx, x0, d.cols, w.twist);
      if (d.kind === "corcovado") corcovado(ctx, x0, w.twist);
      if (d.kind === "sugarloaf") sugarloaf(ctx, x0, w.twist, now);
    },
    tile: drawTile,
    column(ctx, w, c, lc) {
      if (tile(w, c, ROWS - 1) !== "." || tile(w, c - 1, ROWS - 1) === ".") return;
      let n = 1; while (tile(w, c + n, ROWS - 1) === ".") n++; // a gap's bouncy hammock, slung wall to wall
      const x = c * T, x1 = x + n * T, y = ROWS * T - 30, m = (x + x1) / 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(m, y + 28, x1, y); ctx.quadraticCurveTo(m, y + 50, x, y); ctx.fillStyle = "#f1ede4"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(m, y + 36, x1, y); ctx.strokeStyle = "#c8755c"; ctx.lineWidth = 3; ctx.stroke();
    },
    // Power-up reskins: the same rules, Rio's look and sound.
    ents: {
      milk(ctx, e) { // spilled coconut water, and the half shell it came from
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#e3f1ea", false); ell(ctx, e.x + 9, e.y + 3, 5, 1.2, "#ffffff", false);
        ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x + 20, e.y - 2, 5.5, 0, Math.PI); ctx.closePath(); ctx.fillStyle = "#7a5638"; ctx.fill(); ctx.stroke();
        ell(ctx, e.x + 20, e.y - 2, 5.5, 1.8, "#fffdf6");
        ctx.restore();
      },
      catnip(ctx, e, now) { // a cloud of paper confetti
        ctx.save(); ctx.globalAlpha = Math.min(0.35, e.ttl * 0.25);
        ell(ctx, e.x, e.y, e.rad * 0.85, e.rad * 0.55, "#fff1d6", false);
        ctx.globalAlpha = Math.min(1, e.ttl * 0.5);
        for (let k = 0; k < 30; k++) {
          const a = now / 900 + k * 2.4, rr = e.rad * (0.15 + 0.7 * hash(k * 3 + 1));
          ctx.save(); ctx.translate(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.6); ctx.rotate(a * 2); ctx.fillStyle = ["#f2c14e", "#d9604f", "#4f9a8a"][k % 3]; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // the little open tram: a roof on posts, yellow sides, the cat on its bench
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      for (const px of [-24, 23]) line(ctx, px, -14, px, -42, "#c99722", 2.6);
      ctx.beginPath(); ctx.roundRect(-30, -47, 60, 6, 3); ctx.fillStyle = "#efe6d0"; ctx.fill(); ctx.stroke();
      for (const wx of [-14, 14]) { ell(ctx, wx, -3.5, 4.4, 4.4, "#3a3a42"); line(ctx, wx, -3.5, wx + Math.cos(run) * 3.6, -3.5 + Math.sin(run) * 3.6, "#aaa", 1); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-28, -16, 56, 11, 2); ctx.fillStyle = "#f2c033"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff6e0"; ctx.fillRect(-26, -12, 52, 2);
      ell(ctx, 28, -13, 2.6, 2.6, "#fff6b0");
    },
    fly(ctx, x, y) { // a hang glider: a wide sail and the control bar the cat holds
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round";
      line(ctx, 1, -14, -6, 12, "#3a3f4a", 1.4); line(ctx, 1, -14, 9, 12, "#3a3f4a", 1.4); line(ctx, -7, 12, 10, 12, "#3a3f4a", 1.8);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      poly(ctx, [[4, -27], [-36, -9], [-18, -12], [0, -10], [18, -13], [36, -12]], "#f2c033"); // the wide delta wing, its trailing edge scalloped
      ctx.fillStyle = "#f7efdc"; ctx.beginPath(); ctx.moveTo(4, -25.5); ctx.lineTo(-10, -12); ctx.lineTo(0, -11); ctx.lineTo(11, -12.5); ctx.fill(); // the pale middle panels
      line(ctx, 4, -27, 0, -10, "rgba(29,21,48,.5)", 1); // the keel
      ctx.restore();
    },
    fx: {
      milk: ["#e3f1ea", "#ffffff"],
      catnip: ["#f2c14e", "#d9604f", "#4f9a8a"],
      catnipShape: "dot",
      pigeon: ["#f2c033", "#f7efdc", "#ffffff"],
      sits: "DING DING!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
