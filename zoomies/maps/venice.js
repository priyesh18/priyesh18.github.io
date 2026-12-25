// Venice: palazzi standing in the canals, with altane (wooden roof terraces) and flared chimneys, the Rialto Bridge to
// climb, St Mark's Square, and the Molo with San Giorgio Maggiore across the water. Lap 1 is a hazy morning; from lap 2
// it's acqua alta: the water rises up the walls and walkways go down over the flooded paving. A map is its track plus its
// look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Venice",
  seg(sky(5) + `
.............??...............
...........======.............
..............................
........................B.....
##############################
##############################
##############################`, "start"),

  // narrow canals, close together
  seg(sky(5, 36) + `
...............???..................
.............=======................
....................................
.....B..........................B...
#########..#############..##########
#########..#############..##########
#########..#############..##########`),

  // The Rialto Bridge: up its steps, along the crest under the arcade, down the other side. The solid rows under the
  // steps are drawn as its one arch and the Grand Canal.
  seg(sky(4, 40) + `
..................????..................
............................fff.........
..............############..............
........########################........
...##################################...
########################################
########################################
########################################`, "rialto"),

  seg(sky(4) + `
................??............
...............=====..........
..............................
.....#######..................
.....#######.............B....
#####################..#######
#####################..#######
#####################..#######`),

  // St Mark's Square, the basilica and the Campanile across it
  seg(sky(5, 44) + `
.....??............................fff......
....=====.........................=====.....
............................................
............B...................B...........
############################################
############################################
############################################`, "piazza"),

  // one altana above another
  seg(sky(3) + `
...............???............
..............=======.........
..............................
.....======...................
..............................
.........................B....
###########...################
###########...################
###########...################`),

  // The Molo: gondolas moored along the quay, San Giorgio Maggiore across the basin
  seg(sky(5, 44) + `
......???.......................??..........
.....=====.....................=====........
............................................
.............B...........................B..
####################...#####################
####################...#####################
####################...#####################`, "molo"),

  seg(sky(6) + `
...??................??.......
...........######.............
...........######.............
########..##########..########
########..##########..########
########..##########..########`),

  // a great palazzo, two storeys above its neighbours
  seg(sky(3, 36) + `
...................fff..............
....................................
................#########...........
................#########...........
.........################...........
.........################......B....
####...#############################
####...#############################
####...#############################`),

  seg(sky(5) + `
........??....................
......======..................
..............................
...................B..........
#############..########..#####
#############..########..#####
#############..########..#####`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const RIALTO = at("rialto"), PIAZZA = at("piazza"), MOLO = at("molo");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const paved = (lc) => on(RIALTO, lc) || on(PIAZZA, lc) || on(MOLO, lc);
const topRow = (c) => [5, 6, 7, 8, 9].find((r) => rows.rows[r][c] === "#");

// Each run of roofs is split into whole palazzi, so a canal never cuts one in half: column -> { k, n, id }.
const HOUSES = [];
for (let c = 0, id = 0; c < rows.cols; c++) {
  if (HOUSES[c] || !topRow(c) || paved(c)) continue;
  let n = 1; while (c + n < rows.cols && topRow(c + n) === topRow(c) && !paved(c + n)) n++;
  const count = Math.max(1, Math.round(n / 6));
  for (let h = 0; h < count; h++, id++) {
    const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count);
    for (let k = from; k < to; k++) HOUSES[c + k] = { k: k - from, n: to - from, id };
  }
}
// Every gap is a canal with a boat in it, drawn whole, as a landmark is.
const CANALS = [];
for (let c = 1; c < rows.cols; c++) if (rows.rows[ROWS - 1][c] === "." && rows.rows[ROWS - 1][c - 1] === "#") {
  let n = 1; while (rows.rows[ROWS - 1][c + n] === ".") n++;
  CANALS.push({ kind: "canal", c, cols: n });
}

const STONE = "#efe7d8", SHADE = "#cfc4b3", ROOF = "#b9705a", IVORY = "#f6efe0", GREEN = "#6f9484", WINE = "#a8575a", GOLD = "#d3ac62";
const FAR = 8.5 * T; // the lagoon's far shore
const level = (w) => (w.twist ? 11.05 : 11.65) * T; // the canals' water, against the walls
const lagoon = (w) => (w.twist ? "#6f9ba3" : "#7fb0ab");

// ---- sky: the far shore of low roofs and bell towers, the dome of the Salute among them
function shore(ctx, camX, viewW, para, step, tallest, color) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 16 + hash(k * 7 + step) * tallest, x = k * step - off, wd = step * (1.02 + hash(k * 3) * 0.16);
    ctx.fillRect(x, FAR - h, wd, h);
    ctx.beginPath(); ctx.moveTo(x - 2, FAR - h); ctx.lineTo(x + 9, FAR - h - 7); ctx.lineTo(x + wd - 9, FAR - h - 7); ctx.lineTo(x + wd + 2, FAR - h); ctx.fill();
    if (hash(k * 11 + step) > 0.86) { // a bell tower: a plain shaft, an open belfry, a pointed cap
      const t = 62 + hash(k * 5) * 34, tx = x + wd / 2;
      ctx.fillRect(tx - 5, FAR - t, 10, t); ctx.fillRect(tx - 6.5, FAR - t - 2, 13, 3); ctx.fillRect(tx - 5, FAR - t - 11, 2.5, 10); ctx.fillRect(tx + 2.5, FAR - t - 11, 2.5, 10); ctx.fillRect(tx - 1, FAR - t - 11, 2, 10);
      ctx.beginPath(); ctx.moveTo(tx - 6.5, FAR - t - 11); ctx.lineTo(tx, FAR - t - 28); ctx.lineTo(tx + 6.5, FAR - t - 11); ctx.fill();
    }
  }
}
function salute(ctx, camX, viewW, twist) { // Santa Maria della Salute: an octagon, scrolls round the drum, the great dome, a lesser dome and two turrets behind
  const step = 1700, off = camX * 0.14, wall = twist ? "#a3b1b0" : "#cfd0c6", lead = twist ? "#8b9fa3" : "#aebcbc";
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const cx = k * step - off + 640, y = (h) => FAR - h;
    const dome = (x, h, r, tall) => { ctx.fillStyle = lead; ctx.beginPath(); ctx.ellipse(x, y(h), r, tall, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = wall; ctx.fillRect(x - r * 0.16, y(h + tall + r * 0.36), r * 0.32, r * 0.4); ctx.fillStyle = lead; ctx.beginPath(); ctx.arc(x, y(h + tall + r * 0.34), r * 0.2, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 0.8, y(h + tall + r * 0.85), 1.6, r * 0.4); };
    ctx.fillStyle = wall; ctx.fillRect(cx + 34, y(48), 36, 48); dome(cx + 52, 48, 17, 17);
    for (const dx of [36, 68]) { ctx.fillStyle = wall; ctx.fillRect(cx + dx - 3, y(74), 6, 74); dome(cx + dx, 74, 4, 5); }
    ctx.fillStyle = wall; ctx.fillRect(cx - 38, y(36), 76, 36); ctx.fillRect(cx - 27, y(62), 54, 27);
    for (const d of [-1, 1]) for (const m of [31, 21]) { ctx.beginPath(); ctx.arc(cx + d * m, y(41), 5.5, 0, 7); ctx.fill(); }
    dome(cx, 62, 28, 30);
    ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(cx - 9, FAR); ctx.lineTo(cx - 9, y(18)); ctx.arc(cx, y(18), 9, Math.PI, 0); ctx.lineTo(cx + 9, FAR); ctx.fill(); // its portal
    for (let n = -2; n <= 2; n++) ctx.fillRect(cx + n * 10 - 1.5, y(58), 3, 11);
  }
}

// ---- landmarks, drawn behind the tiles
const arch = (ctx, cx, base, wd, h) => { // a round-headed opening
  ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.lineTo(cx - wd / 2, base - h + wd / 2); ctx.arc(cx, base - h + wd / 2, wd / 2, Math.PI, 0); ctx.lineTo(cx + wd / 2, base); ctx.fill();
};
const ogee = (ctx, cx, base, wd, h) => { // a Venetian Gothic one: it curves in, then up to a point
  const a = wd / 2, s = base - h + wd * 0.95;
  ctx.beginPath(); ctx.moveTo(cx - a, base); ctx.lineTo(cx - a, s); ctx.bezierCurveTo(cx - a, s - wd * 0.5, cx - a * 0.25, s - wd * 0.5, cx, base - h); ctx.bezierCurveTo(cx + a * 0.25, s - wd * 0.5, cx + a, s - wd * 0.5, cx + a, s); ctx.lineTo(cx + a, base); ctx.fill();
};
function gondola(ctx, x, y, s, flip = 1) { // moored or passing, seen from the side, the iron prow at its front
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.fillStyle = "#4b4f5b"; ctx.beginPath(); ctx.moveTo(-58, -19); ctx.quadraticCurveTo(-44, -7, -10, -7); ctx.quadraticCurveTo(32, -7, 52, -17); ctx.quadraticCurveTo(40, 3, 4, 4); ctx.quadraticCurveTo(-44, 4, -58, -19); ctx.fill();
  ctx.fillStyle = WINE; ctx.beginPath(); ctx.roundRect(-12, -13, 7, 8, 2); ctx.fill(); ctx.fillRect(-6, -9, 15, 3);
  ctx.fillStyle = "#c9ced2"; ctx.fillRect(51, -28, 3, 15); ctx.fillRect(51, -28, 7, 3); for (let k = 0; k < 4; k++) ctx.fillRect(54, -23.5 + k * 2.6, 4, 1.3);
  ctx.restore();
}
function mooring(ctx, x, top, base, stripe) { // a striped mooring pole with a gilt cap
  ctx.fillStyle = IVORY; ctx.fillRect(x - 2.5, top, 5, base - top);
  ctx.fillStyle = stripe; for (let y = top + 5; y < base - 3; y += 10) { ctx.beginPath(); ctx.moveTo(x - 2.5, y + 3); ctx.lineTo(x + 2.5, y); ctx.lineTo(x + 2.5, y + 5); ctx.lineTo(x - 2.5, y + 8); ctx.fill(); }
  ell(ctx, x, top - 1, 3.4, 3, GOLD, false);
}
function canal(ctx, w, x, wd, now) { // a side canal: a market boat with a sailcloth awning, moored where a cat would fall
  const y = ROWS * T - 22, mid = x + wd / 2;
  ctx.fillStyle = lagoon(w); ctx.fillRect(x, level(w) - 12, wd, 3 * T);
  ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(x + 6 + ((now / 160) % 14), level(w) - 6, 16, 1.6);
  ctx.fillStyle = "#56736f"; ctx.beginPath(); ctx.moveTo(x + 1, y - 13); ctx.quadraticCurveTo(x + 6, y + 9, x + 16, y + 11); ctx.lineTo(x + wd - 16, y + 11); ctx.quadraticCurveTo(x + wd - 6, y + 9, x + wd - 1, y - 13); ctx.quadraticCurveTo(x + wd - 3, y + 20, x + wd - 16, y + 21); ctx.lineTo(x + 16, y + 21); ctx.quadraticCurveTo(x + 3, y + 20, x + 1, y - 13); ctx.fill();
  ctx.fillStyle = "#d9c08a"; ctx.fillRect(x + 13, y + 10, wd - 26, 2);
  for (const px of [x + 14, x + wd - 14]) line(ctx, px, y + 4, px, y + 11, "#6f5a48", 2);
  const cloth = (color, h) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 9, y + h); ctx.lineTo(x + 9, y + 4); ctx.quadraticCurveTo(mid, y - 5, x + wd - 9, y + 4); ctx.lineTo(x + wd - 9, y + h); ctx.fill(); };
  cloth("#c98a45", 8); cloth("#eebf7c", 4.5);
}

// The Rialto, in tiles from its middle (u): one low stone arch 20 wide, three broad flights of steps a side, and on them
// the arcade of shops, six arches a side climbing to a taller portico at the crest.
const stepTop = (u) => (Math.abs(u) < 6 ? 6 : Math.abs(u) < 12 ? 7 : 8) * T;
function rialto(ctx, w, x0, now) {
  const cx = x0 + 20 * T, X = (u) => cx + u * T, tw = w.twist, stone = tw ? "#dcd8cd" : "#ece3d3", face = tw ? "#cfccc3" : "#e0d6c5", shade = tw ? "#b3b1ad" : "#c8bba9", dim = tw ? "#8f9698" : "#b3a59c";
  const eaves = (u) => (2.75 + Math.max(0, Math.abs(u) - 2) * 0.215) * T;
  ctx.save();
  // the arcade
  for (const d of [-1, 1]) {
    ctx.fillStyle = face; ctx.beginPath(); ctx.moveTo(X(d * 2), eaves(2)); ctx.lineTo(X(d * 14), eaves(14)); for (const [u, r] of [[14, 8.2], [12, 8.2], [12, 7.2], [6, 7.2], [6, 6.2], [2, 6.2]]) ctx.lineTo(X(d * u), r * T); ctx.fill();
    ctx.fillStyle = tw ? "#a2877e" : "#c08d78"; ctx.beginPath(); ctx.moveTo(X(d * 2), eaves(2) - 9); ctx.lineTo(X(d * 13.8), eaves(14) - 9); ctx.lineTo(X(d * 14.3), eaves(14)); ctx.lineTo(X(d * 2), eaves(2)); ctx.fill(); // its tiled roof
    line(ctx, X(d * 2), eaves(2) + 2, X(d * 14.3), eaves(14.3) + 2, stone, 4); line(ctx, X(d * 2), eaves(2) + 5, X(d * 14.2), eaves(14.2) + 5, shade, 1.5);
    for (let b = 0; b < 6; b++) {
      const u = d * (3 + b * 2), foot = stepTop(u);
      ctx.fillStyle = shade; arch(ctx, X(u), foot, 1.5 * T, 2.12 * T); ctx.fillStyle = dim; arch(ctx, X(u), foot, 1.28 * T, 2.0 * T);
      ctx.fillStyle = shade; ctx.fillRect(X(u + d) - 1, eaves(u + d) + 6, 2, stepTop(u) - eaves(u + d) - 6);
    }
  }
  // the portico: a bigger arch, open to the sky behind, under a pediment
  ctx.fillStyle = face; ctx.beginPath(); ctx.rect(X(-2), 2.5 * T, 4 * T, 3.5 * T);
  ctx.moveTo(X(-1.2), 6 * T); ctx.lineTo(X(-1.2), 4.25 * T); ctx.arc(cx, 4.25 * T, 1.2 * T, Math.PI, 0); ctx.lineTo(X(1.2), 6 * T); ctx.closePath(); ctx.fill("evenodd");
  ctx.strokeStyle = shade; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(-1.25), 6 * T); ctx.lineTo(X(-1.25), 4.25 * T); ctx.arc(cx, 4.25 * T, 1.25 * T, Math.PI, 0); ctx.lineTo(X(1.25), 6 * T); ctx.stroke();
  ctx.fillStyle = shade; for (const u of [-1.75, 1.6]) ctx.fillRect(X(u), 2.75 * T, 5, 3.25 * T);
  ctx.fillStyle = stone; ctx.fillRect(X(-2.2), 2.4 * T, 4.4 * T, 9); ctx.beginPath(); ctx.moveTo(X(-2.3), 2.4 * T); ctx.lineTo(cx, 1.5 * T); ctx.lineTo(X(2.3), 2.4 * T); ctx.fill();
  ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(X(-1.6), 2.32 * T); ctx.lineTo(cx, 1.7 * T); ctx.lineTo(X(1.6), 2.32 * T); ctx.fill();
  // the stonework: steps along the top, the arch cut out below
  const R = 12.73 * T, cy = 19.83 * T, a = Math.asin(10 / 12.73);
  ctx.fillStyle = stone; ctx.beginPath(); ctx.moveTo(X(-17), 12 * T); for (const [u, r] of [[-17, 8], [-12, 8], [-12, 7], [-6, 7], [-6, 6], [6, 6], [6, 7], [12, 7], [12, 8], [17, 8], [17, 12], [10, 12]]) ctx.lineTo(X(u), r * T);
  ctx.arc(cx, cy, R, -Math.PI / 2 + a, -Math.PI / 2 - a, true); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R + 17, -Math.PI / 2 - a * 0.985, -Math.PI / 2 + a * 0.985); ctx.stroke(); // the ring of the arch, its wedge stones
  ctx.beginPath(); for (let k = -13; k <= 13; k++) { const q = -Math.PI / 2 + (k / 13) * a * 0.97; ctx.moveTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); ctx.lineTo(cx + Math.cos(q) * (R + 17), cy + Math.sin(q) * (R + 17)); } ctx.lineWidth = 1; ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2 - a, -Math.PI / 2 + a); ctx.stroke();
  // the Grand Canal at its feet, and a gondola coming through
  const water = level(w);
  ctx.fillStyle = lagoon(w); ctx.fillRect(X(-17), water, 34 * T, 12 * T - water); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(X(-17), water, 34 * T, 1.5);
  for (let k = 0; k < 7; k++) ctx.fillRect(X(-9 + k * 2.6) + Math.sin(now / 900 + k) * 6, water + 5 + (k % 2) * 3, 22, 1.4);
  gondola(ctx, X(2.5) + Math.sin(now / 4000) * 20, water + 3 + Math.sin(now / 700), 0.95);
  // each flight: a worn pale edge to run on, the small steps up to the next, a balustrade behind the cats
  for (const [from, to, r] of [[-17, -12, 8], [-12, -6, 7], [-6, 6, 6], [6, 12, 7], [12, 17, 8]]) {
    const y = r * T;
    ctx.fillStyle = shade; ctx.fillRect(X(from), y + 5, (to - from) * T, 2.5); ctx.fillStyle = "#fffaf0"; ctx.fillRect(X(from), y, (to - from) * T, 4);
    ctx.fillStyle = tw ? "#c6c4bd" : "#d8cebe"; for (let px = X(from) + 5; px < X(to) - 3; px += 8) ctx.fillRect(px, y - 12, 3, 12);
    ctx.fillStyle = stone; ctx.fillRect(X(from), y - 14, (to - from) * T, 3.5);
  }
  for (const u of [-17, -12, -6, 6, 12, 17]) { const y = stepTop(Math.abs(u) - 0.5); ctx.fillStyle = shade; for (let k = 1; k < 4; k++) ctx.fillRect(u < 0 ? X(u) : X(u) - 9, y + k * 8, 9, 1.5); }
  ctx.restore();
}

// St Mark's, in metres (s pixels each), the bell tower and the basilica to the same scale.
function campanile(ctx, cx, base, s, twist) { // a plain brick shaft half its height, the stone belfry, a brick block with the lion, the green spire, the gold angel
  const y = (m) => base - m * s, box = (a, b, m0, m1, c) => { ctx.fillStyle = c; ctx.fillRect(cx + a * s, y(m1), (b - a) * s, (m1 - m0) * s); };
  const brick = twist ? "#a97f76" : "#c58d78", dark = twist ? "#987069" : "#b37b68", stone = twist ? "#d5d3ca" : "#ece2d0", spire = twist ? "#7f9f98" : "#94b5a4";
  box(-7, 7, 0, 2, stone); box(-6.2, 6.2, 2, 52, brick);
  for (let k = 0; k < 4; k++) box(-5 + k * 2.7, -3.1 + k * 2.7, 4, 49, dark); // the tall recessed strips
  box(-6.8, 6.8, 52, 53.6, stone); box(-6.2, 6.2, 53.6, 62, stone);
  ctx.fillStyle = twist ? "#5f6f78" : "#87807f"; for (let k = 0; k < 4; k++) arch(ctx, cx + (-4.2 + k * 2.8) * s, y(54.4), 1.9 * s, 6.2 * s);
  box(-6.9, 6.9, 62, 63.4, stone); box(-5.8, 5.8, 63.4, 71, brick); box(-3.4, 3.4, 64.8, 69.6, stone); box(-2.2, 2.2, 66, 68.2, GOLD);
  box(-6.3, 6.3, 71, 72.2, stone);
  ctx.fillStyle = spire; ctx.beginPath(); ctx.moveTo(cx - 5.7 * s, y(72.2)); ctx.lineTo(cx, y(94)); ctx.lineTo(cx + 5.7 * s, y(72.2)); ctx.fill();
  ctx.fillStyle = "rgba(40,60,60,.14)"; ctx.beginPath(); ctx.moveTo(cx + 1.4 * s, y(72.2)); ctx.lineTo(cx, y(94)); ctx.lineTo(cx + 5.7 * s, y(72.2)); ctx.fill(); ctx.fillRect(cx + 3.4 * s, y(52), 2.8 * s, 50 * s);
  ctx.fillStyle = GOLD; ctx.fillRect(cx - 1.2, y(98), 2.4, 4.6 * s); ctx.beginPath(); ctx.moveTo(cx, y(96.4)); ctx.lineTo(cx - 5, y(98.2)); ctx.lineTo(cx - 1, y(95)); ctx.fill(); ell(ctx, cx, y(98.6), 1.7, 1.7, GOLD, false);
}
function basilica(ctx, cx, base, s, twist) { // five deep doorways, five lunettes under leafy gables, and the lead domes with their onion lanterns
  const X = (m) => cx + m * s, Y = (m) => base - m * s;
  const wall = twist ? "#cfcbc2" : "#e6dac7", shade = twist ? "#b1aeaa" : "#cdbda9", dark = twist ? "#6d7980" : "#9a8a86", lead = twist ? "#8a9ba2" : "#a8b4b6", gold = twist ? "#c9ac74" : "#dcbb7c";
  const dome = (m, foot, r) => {
    ctx.fillStyle = shade; ctx.fillRect(X(m - r * 0.9), Y(foot + 2.6), r * 1.8 * s, 4 * s);
    ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(X(m - r), Y(foot + 2.4)); ctx.bezierCurveTo(X(m - r * 1.12), Y(foot + r * 1.25), X(m - r * 0.6), Y(foot + r * 1.7), X(m), Y(foot + r * 1.85)); ctx.bezierCurveTo(X(m + r * 0.6), Y(foot + r * 1.7), X(m + r * 1.12), Y(foot + r * 1.25), X(m + r), Y(foot + 2.4)); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1; for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(X(m + f * r), Y(foot + 2.6)); ctx.quadraticCurveTo(X(m + f * r * 1.1), Y(foot + r * 1.3), X(m), Y(foot + r * 1.8)); ctx.stroke(); }
    const t = foot + r * 1.82;
    ctx.fillStyle = shade; ctx.fillRect(X(m - 0.9), Y(t + 2.4), 1.8 * s, 2.6 * s);
    ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(X(m - 1.2), Y(t + 2.4)); ctx.bezierCurveTo(X(m - 2.4), Y(t + 4.4), X(m - 0.6), Y(t + 4.8), X(m), Y(t + 6.4)); ctx.bezierCurveTo(X(m + 0.6), Y(t + 4.8), X(m + 2.4), Y(t + 4.4), X(m + 1.2), Y(t + 2.4)); ctx.fill();
    line(ctx, X(m), Y(t + 6.2), X(m), Y(t + 9), gold, 1.3); line(ctx, X(m - 0.8), Y(t + 7.8), X(m + 0.8), Y(t + 7.8), gold, 1.1);
  };
  dome(-9.5, 22, 5); dome(9.5, 22, 5); dome(-18.5, 20, 6.2); dome(18.5, 20, 6.2); dome(0, 21.5, 7.4);
  ctx.fillStyle = wall; ctx.fillRect(X(-26), Y(21), 52 * s, 21 * s);
  for (const k of [-2, -1, 0, 1, 2]) { // the upper storey
    const m = k * 10.2, r = k ? 4 : 5, top = k ? 21 : 23;
    ctx.fillStyle = wall; ctx.beginPath(); ctx.moveTo(X(m - r - 1), Y(18)); ctx.bezierCurveTo(X(m - r - 1), Y(top + 2.4), X(m - 1), Y(top + 2), X(m), Y(top + 5.6)); ctx.bezierCurveTo(X(m + 1), Y(top + 2), X(m + r + 1), Y(top + 2.4), X(m + r + 1), Y(18)); ctx.fill();
    ctx.fillStyle = k ? gold : shade; arch(ctx, X(m), Y(15), r * 1.7 * s, (top - 13.6) * s); if (!k) { ctx.fillStyle = dark; arch(ctx, X(m), Y(15), r * 1.35 * s, (top - 14.6) * s); }
    ell(ctx, X(m), Y(top + 6), 1.6, 1.6, gold, false);
  }
  ctx.fillStyle = wall; for (const m of [-25.4, -15.3, -5.6, 5.6, 15.3, 25.4]) { ctx.fillRect(X(m) - 2, Y(23), 4, 5 * s); ctx.beginPath(); ctx.moveTo(X(m) - 3, Y(23)); ctx.lineTo(X(m), Y(27)); ctx.lineTo(X(m) + 3, Y(23)); ctx.fill(); } // pinnacles
  ctx.fillStyle = shade; ctx.fillRect(X(-26.6), Y(14.8), 53.2 * s, 3); ctx.fillStyle = wall; ctx.fillRect(X(-26.6), Y(15.6), 53.2 * s, 3);
  ctx.fillStyle = "#7f9a88"; for (const m of [-3, -1.2, 0.8, 2.6]) { ctx.fillRect(X(m), Y(18), 4.5, 3); ctx.fillRect(X(m) + 3.4, Y(18.8), 2.4, 3.4); ctx.fillRect(X(m), Y(17.4), 1.2, 4); ctx.fillRect(X(m) + 3.4, Y(17.4), 1.2, 4); } // the four bronze horses
  for (const k of [-2, -1, 0, 1, 2]) { // the doorways, each arch within an arch
    const m = k * 10.2, wd = k ? 7.6 : 9, h = k ? 11.4 : 13.6;
    ctx.fillStyle = shade; arch(ctx, X(m), base, wd * s, h * s); ctx.fillStyle = gold; arch(ctx, X(m), base, wd * 0.78 * s, (h - 1.2) * s); ctx.fillStyle = shade; ctx.fillRect(X(m - wd * 0.39), Y(h - 4.8), wd * 0.78 * s, (h - 4.8) * s); ctx.fillStyle = dark; arch(ctx, X(m), base, wd * 0.46 * s, (h - 5.4) * s);
  }
}
function procuratie(ctx, x, bays, base, twist) { // the long arcades round the square
  const wall = twist ? "#c3c3bd" : "#ddd2c0", dim = twist ? "#929c9f" : "#b9aaa0", b = 20, wd = bays * b, H = 58;
  ctx.fillStyle = wall; ctx.fillRect(x, base - H, wd, H);
  ctx.fillStyle = dim; for (let k = 0; k < bays; k++) { const cx = x + (k + 0.5) * b; arch(ctx, cx, base, 13, 21); arch(ctx, cx, base - 27, 6, 11); arch(ctx, cx, base - 42, 6, 11); }
  ctx.fillStyle = "rgba(255,255,255,.4)"; for (const h of [24, 40, H]) ctx.fillRect(x, base - h, wd, 2);
}
function piazza(ctx, x0, twist) {
  const base = 9 * T;
  ctx.save();
  procuratie(ctx, x0, 26, base, twist); procuratie(ctx, x0 + 44 * T - 35 * 20, 35, base, twist);
  basilica(ctx, x0 + 19.4 * T, base, 3.9, twist);
  campanile(ctx, x0 + 27.4 * T, base, 3.12, twist);
  ctx.restore();
}
function molo(ctx, x0, now, twist) { // the basin: San Giorgio Maggiore on its island, and the gondolas along the quay
  const base = FAR, cx = x0 + 22 * T, X = (m) => cx + m * 3, Y = (m) => base - m * 3;
  const white = twist ? "#d3d3cc" : "#f1eadc", brick = twist ? "#a98a83" : "#cc9d88", lead = twist ? "#8a9ba2" : "#a8b4b6", dim = twist ? "#9ca3a4" : "#cbbfb0", roof = twist ? "#9f827b" : "#c08d78";
  const box = (a, b, h0, h1, c) => { ctx.fillStyle = c; ctx.fillRect(X(a), Y(h1), (b - a) * 3, (h1 - h0) * 3); };
  const pediment = (a, b, h, up) => { ctx.beginPath(); ctx.moveTo(X(a), Y(h)); ctx.lineTo(X((a + b) / 2), Y(h + up)); ctx.lineTo(X(b), Y(h)); ctx.fill(); };
  ctx.save();
  // the monastery's long brick wings, the church's nave and dome, the bell tower behind, and the white temple front
  box(-52, -16, 0, 11, brick); box(24, 66, 0, 11, brick); ctx.fillStyle = roof; ctx.fillRect(X(-53), Y(13), 38 * 3, 6); ctx.fillRect(X(23), Y(13), 44 * 3, 6);
  ctx.fillStyle = dim; for (let k = 0; k < 6; k++) { ctx.fillRect(X(-49 + k * 6), Y(8), 5, 9); ctx.fillRect(X(29 + k * 6), Y(8), 5, 9); }
  box(29, 36, 0, 46, brick); box(28.4, 36.6, 46, 47, white); box(29, 36, 47, 54, white); ctx.fillStyle = dim; for (const m of [30.8, 34.2]) arch(ctx, X(m), Y(47.6), 5.5, 16); box(28.4, 36.6, 54, 55, white); ctx.fillStyle = lead; pediment(29, 36, 55, 13); ell(ctx, X(32.5), Y(68.6), 1.6, 1.6, GOLD, false);
  box(-10, 26, 0, 20, brick); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(X(-10), Y(20)); ctx.lineTo(X(-6), Y(26)); ctx.lineTo(X(22), Y(26)); ctx.lineTo(X(27), Y(20)); ctx.fill();
  box(6, 20, 25, 32, white); ctx.fillStyle = dim; for (let k = 0; k < 4; k++) arch(ctx, X(8 + k * 3.4), Y(26.5), 4, 12);
  ctx.fillStyle = lead; ctx.beginPath(); ctx.ellipse(X(13), Y(32), 8 * 3, 9 * 3, 0, Math.PI, 0); ctx.fill(); box(12, 14, 40.5, 45, white); ctx.fillStyle = lead; ctx.beginPath(); ctx.arc(X(13), Y(45), 4, Math.PI, 0); ctx.fill();
  box(-18, 8, 0, 12, white); pediment(-19, 9, 12, 9); box(-11.5, 1.5, 0, 23, white); ctx.fillStyle = dim; ctx.fillRect(X(-12), Y(23), 40.5, 2); ctx.fillStyle = white; pediment(-12.5, 2.5, 23, 6);
  ctx.fillStyle = dim; for (const m of [-9.4, -6.6, -3.4, -0.6]) ctx.fillRect(X(m) - 0.8, Y(21), 1.6, 57); arch(ctx, X(-5), base, 9, 26);
  ctx.fillStyle = dim; ctx.fillRect(X(-56), base - 3, 126 * 3, 4); // the island's own quay
  ctx.fillStyle = "rgba(255,255,255,.35)"; for (let k = 0; k < 9; k++) ctx.fillRect(x0 + (2 + k * 4.7) * T + Math.sin(now / 1100 + k * 2) * 8, base + 4 + (k % 3) * 4, 20, 1.6);
  for (const [c, d] of [[16.6, 0], [27.2, 2], [37.4, 4]]) { const bob = Math.sin(now / 800 + d) * 1.3; mooring(ctx, x0 + (c - 2.3) * T, 7.55 * T, 9 * T, "#7d9db0"); gondola(ctx, x0 + c * T, 8.75 * T + bob, 0.95); mooring(ctx, x0 + (c + 2.2) * T, 7.4 * T, 9 * T, "#7d9db0"); }
  ctx.restore();
}

// ---- tiles
const PLASTER = ["#e3bd9a", "#dba88c", "#ead0ae", "#d9a593"]; // faded ochre and rose, close in tone
function palazzo(ctx, w, x, y, c, r, lc) { // tiles and a stone cornice, pointed windows gathered in the middle, a door onto the water
  const { k, n, id } = HOUSES[lc], wall = PLASTER[(id * 3 + Math.floor(hash(id * 7) * 2)) % 4];
  let d = 0; while (tile(w, c, r - d - 1) === "#") d++; // floors down from the roof
  const mid = (n - 1) / 2, near = Math.abs(k - mid), centre = near < 1, side = n > 4 && (n < 7 ? k === 0 || k === n - 1 : k === 1 || k === n - 2);
  ctx.fillStyle = wall; ctx.fillRect(x, y, T + (k < n - 1 ? 0.6 : 0), r === ROWS - 1 ? level(w) - y : T + 0.6); // a hair over, so no seam shows between tiles
  if (d === 0) {
    ctx.fillStyle = ROOF; ctx.fillRect(x, y, T, 9); ctx.fillStyle = "#9f5c4a"; for (let s = 0; s < T; s += 8) ctx.fillRect(x + s, y + 3, 2, 6);
    ctx.fillStyle = w.twist ? "#f0c9b2" : "#dc9a7c"; ctx.fillRect(x, y, T, 3);
    ctx.fillStyle = STONE; ctx.fillRect(x, y + 9, T, 4); for (let s = 2; s < T; s += 8) ctx.fillRect(x + s, y + 13, 4, 3);
  } else if (r === ROWS - 1) { // the water floor
    ctx.fillStyle = STONE; ctx.fillRect(x, y, T, 2.5);
    if (k === Math.floor(n / 2) && !w.twist) { const cx = x + (n % 2 ? 16 : 0), foot = level(w); ctx.fillStyle = STONE; arch(ctx, cx, foot, 20, 16.5); ctx.fillStyle = "#77706f"; arch(ctx, cx, foot, 14, 13.5); }
  } else if (d % 2) {
    const lit = w.twist && hash(id * 5 + r) > 0.45, glass = lit ? "#f7d79c" : "#7a8088", count = centre ? (n % 2 ? 3 : 2) : side ? 1 : 0, gap = n % 2 ? 9.6 : 14;
    for (let j = 0; j < count; j++) { const cx = x + 16 + (j - (count - 1) / 2) * gap; ctx.fillStyle = STONE; ogee(ctx, cx, y + 27, count === 3 ? 9.6 : 13, 26); ctx.fillStyle = glass; ogee(ctx, cx, y + 27, count === 3 ? 6 : 8, 21); }
    if (centre) { ctx.fillStyle = STONE; ctx.fillRect(x, y + 27, T, 5); ctx.fillStyle = SHADE; ctx.fillRect(x, y + 30.5, T, 1.5); } else if (side) { ctx.fillStyle = STONE; ctx.fillRect(x + 8, y + 27, 16, 2.5); }
  } else if (hash(lc * 13 + r) > 0.8) { ctx.fillStyle = "rgba(176,104,84,.22)"; for (const [dx, dy, wd] of [[6, 10, 12], [3, 14, 18], [8, 18, 11]]) ctx.fillRect(x + dx, y + dy, wd, 3); } // brick where the plaster has gone
  if (k === 0) { ctx.fillStyle = "rgba(110,70,60,.28)"; ctx.fillRect(x, y + (d ? 0 : 13), 2, d ? T : T - 13); }
  if (r === ROWS - 1) { // the canal along its foot, and a mooring pole at some corners
    const top = level(w);
    ctx.fillStyle = "rgba(92,120,96,.4)"; ctx.fillRect(x, top - 4, T, 4); // the tidemark
    ctx.fillStyle = lagoon(w); ctx.fillRect(x, top, T + 0.6, 12 * T - top); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x, top, T, 1.5);
    if (w.twist && centre && hash(id * 5 + 10) > 0.45) { ctx.fillStyle = "rgba(247,215,156,.45)"; ctx.fillRect(x + 6, top + 6, 20, 2); ctx.fillRect(x + 9, top + 11, 14, 2); ctx.fillRect(x + 12, top + 16, 8, 2); } // a lit window's reflection
    if (k === 0 && hash(id * 17) > 0.5) mooring(ctx, x + 2, 10.35 * T, 12 * T, hash(id * 3) > 0.5 ? WINE : "#7d9db0");
  }
}
function chimney(ctx, x, y) { // the Venetian kind: a slim stack that opens out like an upturned bell
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 9, y + T], [x + 9, y + 15], [x + 23, y + 15], [x + 23, y + T]], "#dcb395");
  poly(ctx, [[x + 9, y + 16], [x + 1, y + 3], [x + 31, y + 3], [x + 23, y + 16]], "#c77f66");
  poly(ctx, [[x, y + 4], [x + 1, y], [x + 31, y], [x + 32, y + 4]], "#ecd9c0");
}
function posts(ctx, w, c, r, x, y, color, wide) { // a platform's legs, one at each end
  for (const [side, px] of [[-1, x + 4], [1, x + T - 4]]) if (tile(w, c + side, r) !== "=") {
    let g = r + 1; while (g < ROWS && tile(w, c, g) !== "#") g++;
    if (g < ROWS) line(ctx, px, y + 4, px, g * T, color, wide);
  }
}
function altana(ctx, w, c, r, x, y) { // a wooden terrace over the roofs: planks, a light rail behind the cats
  posts(ctx, w, c, r, x, y, "#97755a", 3);
  line(ctx, x, y - 12, x + T, y - 12, "rgba(151,117,90,.75)", 1.8); line(ctx, x + 16, y - 12, x + 16, y, "rgba(151,117,90,.75)", 1.4);
  ctx.fillStyle = "#b48c69"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#e3c39d"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "#86654c"; ctx.fillRect(x, y + 7, T, 2); ctx.fillRect(x + 15, y + 2.5, 1.5, 4.5);
}
function canopy(ctx, w, c, r, x, y, main) { // a café's awning on the square, the gondoliers' on the quay
  posts(ctx, w, c, r, x, y, "#8f8579", 2);
  ctx.fillStyle = main; ctx.fillRect(x, y, T, 8); ctx.beginPath(); for (let k = 0; k < 2; k++) { ctx.moveTo(x + k * 16, y + 8); ctx.arc(x + k * 16 + 8, y + 8, 8, Math.PI, 0, true); } ctx.fill();
  ctx.fillStyle = main === IVORY ? WINE : IVORY; ctx.fillRect(x, y + 7, T, 1.5); ctx.fillStyle = "#5f5650"; ctx.fillRect(x, y, T, 2);
}
function trestles(ctx, x, y) { // walkway sections stacked up, ready for high water
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const dy of [22, 12, 2]) { for (const dx of [4, 25]) poly(ctx, [[x + dx, y + dy + 4], [x + dx + 3, y + dy + 4], [x + dx + 3, y + dy + 10], [x + dx, y + dy + 10]], "#8f959b"); poly(ctx, [[x, y + dy], [x + T, y + dy], [x + T, y + dy + 4.5], [x, y + dy + 4.5]], "#c79c6e"); }
}
function bollard(ctx, x, y) { // an iron bollard, a mooring rope round it
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 7, y + T], [x + 9, y + 10], [x + 23, y + 10], [x + 25, y + T]], "#7c8890"); ctx.beginPath(); ctx.roundRect(x + 3, y + 1, 26, 10, 5); ctx.fillStyle = "#94a0a7"; ctx.fill(); ctx.stroke();
  for (const dy of [17, 21.5, 26]) { ctx.beginPath(); ctx.roundRect(x + 5, y + dy, 22, 5, 2.5); ctx.fillStyle = "#e0c698"; ctx.fill(); ctx.stroke(); }
}
function paving(ctx, w, x, y, r, lc) { // grey trachyte slabs with a white stone edge; at high water, a walkway over the flood
  const flood = w.twist && !on(RIALTO, lc), top = level(w);
  ctx.fillStyle = flood ? "#9db9b8" : r === 9 ? "#c9c0b4" : "#aea69d"; ctx.fillRect(x, y, T + 0.6, r === ROWS - 1 ? top - y : T + 0.6);
  ctx.fillStyle = flood ? "rgba(70,90,95,.09)" : "rgba(70,60,60,.12)"; if (r < ROWS - 1) { ctx.fillRect(x + (r % 2 ? 4 : 20), y, 1.5, T); ctx.fillRect(x, y + T - 1.5, T, 1.5); }
  if (flood) { // a sheet of water lying over the slabs, with what stands across the square mirrored in it
    const k = on(PIAZZA, lc) && r < 11 ? lc - PIAZZA.c : -1, mirror = k === 27 ? "rgba(169,127,118,.55)" : k > 15 && k < 23 ? "rgba(226,218,204,.3)" : null;
    if (mirror) { ctx.fillStyle = mirror; for (let s = r === 9 ? 13 : 3; s < T; s += 7) ctx.fillRect(x, y + s, T, r === 9 ? 4 : 2.5); }
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x + (lc % 3) * 5, y + 17, 17, 1.6);
  }
  if (r === 9 && flood) { // the walkway: planks on low iron trestles
    if (lc % 3 === 0) { ctx.fillStyle = "#7f868c"; ctx.fillRect(x + 6, y + 6, 3, 9); ctx.fillRect(x + 22, y + 6, 3, 9); }
    ctx.fillStyle = "rgba(50,70,75,.2)"; ctx.fillRect(x, y + 8, T, 4);
    ctx.fillStyle = "#c79c6e"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#f0d3a8"; ctx.fillRect(x, y, T, 2.5); ctx.fillStyle = "#8c6a4b"; ctx.fillRect(x, y + 6, T, 1.5); if (lc % 3 === 2) ctx.fillRect(x + T - 1.5, y, 1.5, 7);
  } else if (r === 9) { ctx.fillStyle = "#f4ede0"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(70,60,60,.18)"; ctx.fillRect(x, y + 5, T, 1.5); }
  if (r === ROWS - 1) { ctx.fillStyle = lagoon(w); ctx.fillRect(x, top, T + 0.6, 12 * T - top); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x, top, T, 1.5); }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (ch === "=") return on(PIAZZA, lc) ? canopy(ctx, w, c, r, x, y, IVORY) : on(MOLO, lc) ? canopy(ctx, w, c, r, x, y, GREEN) : altana(ctx, w, c, r, x, y);
  if (ch === "B") return (on(PIAZZA, lc) ? trestles : on(MOLO, lc) ? bollard : chimney)(ctx, x, y);
  if (ch !== "#") return;
  if (!paved(lc)) return palazzo(ctx, w, x, y, c, r, lc);
  if (on(RIALTO, lc) && lc >= RIALTO.c + 3 && lc < RIALTO.c + 37) return; // the bridge is drawn whole
  paving(ctx, w, x, y, r, lc);
}

function mask(ctx, x, y, s, turn, color, trim) { // a carnival half-mask: almond eyes, a gilt edge, a plume
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  ctx.fillStyle = trim; for (const [dx, dy, a] of [[-3, -10, -0.35], [0, -11.5, 0], [3, -10, 0.35]]) { ctx.beginPath(); ctx.ellipse(dx, dy, 1.8, 5.5, a, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(7, -9, 14, -6); ctx.quadraticCurveTo(13, 5, 5, 5.5); ctx.quadraticCurveTo(2, 5, 0, 1.5); ctx.quadraticCurveTo(-2, 5, -5, 5.5); ctx.quadraticCurveTo(-13, 5, -14, -6); ctx.quadraticCurveTo(-7, -9, 0, -5); ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = trim; ctx.lineWidth = 1.4; ctx.stroke();
  ell(ctx, -6, -1, 3.3, 1.9, OUT, false); ell(ctx, 6, -1, 3.3, 1.9, OUT, false);
  ctx.restore();
}

export const VENICE = {
  ...rows,
  decos: [...CANALS, ...rows.decos],
  id: "venice",
  blurb: "the Rialto Bridge, St Mark's Square and the gondolas",
  cover: "rialto", // the landmark the home screen shows
  twist: "🌊 Acqua alta! The water is rising", // what the race says when lap 2 begins
  stars: 25,
  fish: 3000,
  powers: {
    sits: ["Gondola", "🛶", "A gondola on wheels: hop in, and it rams the cat just ahead."],
    milk: ["Melted Gelato", "🍨", "A 1.5 s trail of melted pistachio and hazelnut gelato that slows the cats behind."],
    pigeon: ["Winged Lion", "🦁", "St Mark's winged lion flies you over everything for 2 s."],
    catnip: ["Carnival Masks", "🎭", "A swirl of carnival masks that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, FAR), tw = w.twist;
      if (tw) { g.addColorStop(0, "#5f8492"); g.addColorStop(0.6, "#a3bcb9"); g.addColorStop(1, "#ecdcb8"); }
      else { g.addColorStop(0, "#a5c8cc"); g.addColorStop(0.6, "#d8e2d6"); g.addColorStop(1, "#f6e8d0"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ell(ctx, viewW * 0.8, (tw ? 5 : 2) * T, 26, 26, tw ? "rgba(255,240,205,.6)" : "rgba(255,250,232,.85)", false);
      for (let k = 0; k < 4; k++) { // long flat clouds
        const span = viewW + 500, x = (((k * 0.29 + 0.1) * span + now * 0.003 - camX * 0.04) % span + span) % span - 250;
        ell(ctx, x, (0.6 + k * 1.1) * T, 120 - k * 14, 5, tw ? "rgba(70,100,112,.22)" : "rgba(255,255,255,.45)", false); ell(ctx, x + 40, (0.6 + k * 1.1) * T - 5, 62, 5, tw ? "rgba(70,100,112,.18)" : "rgba(255,255,255,.4)", false);
      }
      // The far shore fades out at the Molo, which looks across the open basin.
      const mid = (((camX + viewW / 2 - (MOLO.c + 22) * T) % w.W) + w.W * 1.5) % w.W - w.W / 2; // from the Molo's middle, the short way round
      ctx.globalAlpha = Math.max(0, Math.min(1, (Math.abs(mid) / T - 20) / 14));
      if (ctx.globalAlpha > 0) {
        shore(ctx, camX, viewW, 0.08, 54, 30, tw ? "#9db1b0" : "#d3d2c5");
        salute(ctx, camX, viewW, tw);
        shore(ctx, camX, viewW, 0.18, 70, 22, tw ? "#8ea3a4" : "#d5bfae");
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = tw ? "#8fb0b2" : "#a5c7c0"; ctx.fillRect(0, FAR, viewW, 12 * T - FAR);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "canal") canal(ctx, w, x0, d.cols * T, now);
      if (d.kind === "rialto") rialto(ctx, w, x0, now);
      if (d.kind === "piazza") piazza(ctx, x0, w.twist);
      if (d.kind === "molo") molo(ctx, x0, now, w.twist);
    },
    tile: drawTile,
    column(ctx, w, c, lc, now) { // light sliding along the water at the foot of the walls
      if (tile(w, c, ROWS - 1) === "#" && (lc + Math.floor(now / 700)) % 5 === 0 && !(on(RIALTO, lc) && lc >= RIALTO.c + 3 && lc < RIALTO.c + 37)) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(c * T + 6, level(w) + 5, 18, 1.6); }
    },
    // Power-up reskins: the same rules, Venice's look and sound.
    ents: {
      milk(ctx, e) { // melted gelato: pistachio and hazelnut running together, a wafer in it
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 7, e.y + 4, 12, 4.5, "#a9c26b", false); ell(ctx, e.x + 21, e.y + 4, 12, 4.5, "#a8744a", false);
        ell(ctx, e.x + 5, e.y + 3, 5, 1.4, "#d3e29d", false); ell(ctx, e.x + 22, e.y + 3, 5, 1.4, "#d3a273", false);
        ctx.fillStyle = "#e8bf78"; ctx.beginPath(); ctx.moveTo(e.x + 12, e.y + 3); ctx.lineTo(e.x + 9, e.y - 5); ctx.lineTo(e.x + 17, e.y - 3); ctx.fill();
        ctx.restore();
      },
      catnip(ctx, e, now) { // carnival masks turning in a slow swirl of silk ribbon
        ctx.save(); ctx.globalAlpha = Math.min(0.35, e.ttl * 0.3);
        ell(ctx, e.x, e.y, e.rad * 0.8, e.rad * 0.52, "#e9d3df", false);
        ctx.globalAlpha = Math.min(0.7, e.ttl * 0.5); ctx.strokeStyle = "#b98a9f"; ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rad * (0.35 + k * 0.2), e.rad * (0.2 + k * 0.14), 0, now / 700 + k * 2, now / 700 + k * 2 + 1.7); ctx.stroke(); }
        ctx.globalAlpha = Math.min(1, e.ttl * 0.6);
        for (let k = 0; k < 8; k++) {
          const a = now / 1000 + (k * Math.PI) / 4, rr = e.rad * (k % 2 ? 0.7 : 0.38);
          mask(ctx, e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.62, 0.85, Math.sin(now / 600 + k) * 0.35, [IVORY, WINE, "#4f8386", IVORY][k % 4], GOLD);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a gondola on wheels: the long black hull, a red seat behind the cat, the toothed iron at the prow
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-24, -24, 7, 13, 2); ctx.fillStyle = WINE; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-44, -27); ctx.quadraticCurveTo(-34, -13, -12, -12.5); ctx.lineTo(14, -12.5); ctx.quadraticCurveTo(29, -13, 38, -22); ctx.quadraticCurveTo(33, -5, 12, -4.5); ctx.lineTo(-14, -4.5); ctx.quadraticCurveTo(-38, -6, -44, -27); ctx.closePath(); ctx.fillStyle = "#3f4350"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-36, -18.5); ctx.quadraticCurveTo(-28, -11, -12, -10.5); ctx.lineTo(14, -10.5); ctx.quadraticCurveTo(27, -11, 34, -17); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; // the ferro: the doge's cap on top, six teeth below it
      ctx.beginPath(); ctx.moveTo(32, -10); ctx.quadraticCurveTo(38, -18, 36, -36); ctx.quadraticCurveTo(42, -41, 48, -34); ctx.quadraticCurveTo(43, -34, 42, -31);
      for (let k = 0; k < 6; k++) { const y = -30 + k * 3.1; ctx.lineTo(47 - k * 0.5, y); ctx.lineTo(47 - k * 0.5, y + 1.7); ctx.lineTo(41.5 - k * 0.7, y + 1.7); ctx.lineTo(41.3 - k * 0.7, y + 3.1); }
      ctx.closePath(); ctx.fillStyle = "#dbe1e5"; ctx.fill(); ctx.stroke();
      for (const wx of [-15, 14]) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, wx, -3.5, 4, 4, "#c9a45f"); line(ctx, wx - Math.cos(run) * 3.2, -3.5 - Math.sin(run) * 3.2, wx + Math.cos(run) * 3.2, -3.5 + Math.sin(run) * 3.2, "#6b4a2e", 1); }
    },
    fly(ctx, x, y, t) { // the winged lion of St Mark: a golden lion with a kind face, a halo and feathered wings, holding the cat in its paws
      const f = Math.sin(t * 10), FUR = "#e0ad5a", MANE = "#b8742f", LIGHT = "#f6ddb0";
      ctx.save(); ctx.translate(x, y - 2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round"; ctx.lineCap = "round";
      const wing = (dx, fill, tip) => { // three rows of long feathers, swept back
        const up = -20 - f * 9;
        ctx.beginPath(); ctx.moveTo(6 + dx, -4); ctx.quadraticCurveTo(4 + dx, up - 4, -16 + dx, up - 8); ctx.lineTo(-30 + dx, up - 6); ctx.lineTo(-24 + dx, up); ctx.lineTo(-31 + dx, up + 4); ctx.lineTo(-22 + dx, up + 8); ctx.lineTo(-26 + dx, up + 13); ctx.quadraticCurveTo(-14 + dx, up + 14, -8 + dx, -3); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-22 + dx, up); ctx.lineTo(-8 + dx, up + 5); ctx.moveTo(-20 + dx, up + 8); ctx.lineTo(-6 + dx, up + 11); ctx.strokeStyle = tip; ctx.stroke(); ctx.strokeStyle = OUT;
      };
      wing(7, "#d9c08f", "#a98a55");
      for (const [c, wd] of [[OUT, 4.4], [FUR, 2]]) { ctx.beginPath(); ctx.moveTo(-15, -2); ctx.bezierCurveTo(-26, 0, -24, -12, -31, -9); ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ell(ctx, -32, -9, 3.6, 2.9, MANE);
      for (const lx of [-13, 8]) { for (const [c, wd] of [[OUT, 7], [FUR, 4.6]]) line(ctx, lx, 2, lx + 3, 11, c, wd); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ell(ctx, lx + 4.5, 12, 4, 2.8, LIGHT); }
      ctx.beginPath(); ctx.ellipse(-3, 0, 15, 7.5, -0.08, 0, 7); ctx.fillStyle = FUR; ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (let k = 0; k <= 22; k++) { const a = (k / 22) * Math.PI * 2, r = k % 2 ? 10 : 12.2; ctx.lineTo(15 + Math.cos(a) * r, -7 + Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = MANE; ctx.fill(); ctx.stroke(); // the mane
      for (const ex of [9.5, 19.5]) ell(ctx, ex, -14.5, 2.7, 2.7, FUR);
      ell(ctx, 16, -7, 7.6, 7.2, FUR); ell(ctx, 18, -3.8, 4.6, 3.3, LIGHT, false);
      ell(ctx, 13.4, -8.6, 1.2, 1.6, OUT, false); ell(ctx, 19.8, -8.6, 1.2, 1.6, OUT, false); ell(ctx, 18, -5.4, 1.7, 1.2, "#7d4526", false);
      ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(16.3, -3.8, 1.7, 0.1, Math.PI - 0.1); ctx.moveTo(21.4, -3.8); ctx.arc(19.7, -3.8, 1.7, 0.1, Math.PI - 0.1); ctx.stroke(); // its smile
      ctx.beginPath(); ctx.ellipse(14, -22, 8, 2.6, 0, 0, 7); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 1.8; ctx.stroke(); // the halo
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; wing(0, "#fbeccb", "#c9a66a");
      ctx.restore();
    },
    fx: {
      milk: ["#a9c26b", "#d3e29d", "#a8744a"],
      catnip: [WINE, GOLD, "#4f8386", IVORY],
      catnipShape: "shard",
      pigeon: ["#fbeccb", "#e0ad5a", "#ffffff"],
      sits: "OÈ!", // what a gondolier calls at a blind corner
    },
    sounds: { sits: "surf", slow: "slurp" },
  },
};
