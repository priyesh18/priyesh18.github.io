// Istanbul: Beyoglu's tiled roofs, the square under the Galata Tower, the Galata Bridge with Hagia Sophia across the
// water, bazaar awnings to climb and a Bosphorus ferry. Lap 1 is a peach early evening; from lap 2 a pale misty dawn
// with a few gulls. A map is its track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Istanbul",
  seg(sky(5) + `
.............???..............
...........========...........
..............................
.......................B......
##############################
##############################
##############################`, "start"),

  // Beyoglu climbs its hill: a house a storey higher, then down to the next street
  seg(sky(5) + `
...................??.........
.................======.......
.....#######..................
.....#######...........B......
##############...#############
##############...#############
##############...#############`),

  // Galata square at street level, the tower rising behind it
  seg(sky(5, 36) + `
......??.....................??.....
....======.................======...
....................................
............B..........B............
####################################
####################################
####################################`, "galata"),

  // two storeys of roofs
  seg(sky(4) + `
..............??..............
.............=====............
..............................
..........########............
.....#############............
######################...#####
######################...#####
######################...#####`),

  // The Galata Bridge: the road deck, round the anglers' crates
  seg(sky(6, 44) + `
..........???..................??...........
.....................fff....................
......B...............B...............B.....
############################################
............................................
............................................`, "bridge"),

  // The bazaar: awnings to climb, fish on the high one
  seg(sky(3, 36) + `
..............fff...................
.............=======................
......??................???.........
....=======...........=======.......
....................................
...........B....................B...
####################################
####################################
####################################`, "bazaar"),

  seg(sky(5) + `
............??................
..........======..............
...................#######....
...B...............#######....
#######...######..############
#######...######..############
#######...######..############`),

  // A Bosphorus ferry at the quay: along its upper deck, over the cabin by the funnel
  seg(sky(6, 40) + `
..............??.fff....................
.............##########.................
.............##########......B..........
######..#########################..#####
######..#########################..#####
######..#########################..#####`, "ferry"),

  seg(sky(5) + `
.....???..........??..........
....======......======........
..............................
..........B...............B...
############...###############
############...###############
############...###############`),

  seg(sky(4) + `
...................??.........
.................======.......
..............................
...........#####..............
...........########......B....
#####...######################
#####...######################
#####...######################`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const GALATA = at("galata"), BRIDGE = at("bridge"), BAZAAR = at("bazaar"), FERRY = at("ferry");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const aboard = (lc) => lc >= FERRY.c + 8 && lc < FERRY.c + 33;
const open = (lc) => lc >= BRIDGE.c + 18 && lc < BRIDGE.c + 26; // the bridge's opening span, no restaurants under it

const LEAD = "#8b97a3", ROOF = "#b8694c", CREAM = "#f4ead8", RED = "#b04a40", TEAL = "#4f8f90", WATER = "#5c94ac";

// ---- sky: hills of low houses
function hills(ctx, camX, viewW, para, base, amp, hill, wall, roof) {
  const off = camX * para, y = (wx) => base - amp * (0.5 + 0.3 * Math.sin(wx / 210) + 0.2 * Math.sin(wx / 83 + 2));
  ctx.fillStyle = hill; ctx.beginPath(); ctx.moveTo(0, 12 * T);
  for (let sx = 0; sx <= viewW + 20; sx += 20) ctx.lineTo(sx, y(sx + off));
  ctx.lineTo(viewW + 20, 12 * T); ctx.fill();
  const step = 34, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) for (let row = 0; row < 2; row++) {
    const n = k * 7 + row * 1009 + Math.round(para * 100);
    if (hash(n) < 0.42) continue; // trees and gardens between the houses
    const wx = k * step + hash(n * 3) * 10 + row * 15, wd = 17 + hash(n * 5) * 9, h = 10 + hash(n * 11) * 7, hy = y(wx) + row * 34 + 5, x = wx - off;
    ctx.fillStyle = wall; ctx.fillRect(x, hy - h, wd, h + 6);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 2, hy - h); ctx.lineTo(x + wd / 2, hy - h - 6); ctx.lineTo(x + wd + 2, hy - h); ctx.fill();
  }
}
function gulls(ctx, viewW, now) { // a few gulls, far off
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const x = (hash(k * 5 + 1) * viewW * 1.2 + now * (0.012 + 0.01 * hash(k))) % (viewW * 1.2) - viewW * 0.1, y = (0.3 + hash(k * 9 + 4) * 3.2) * T + Math.sin(now / 900 + k) * 6, f = Math.sin(now / 260 + k * 2) * 3;
    ctx.beginPath(); ctx.moveTo(x - 10, y - 3 - f); ctx.quadraticCurveTo(x - 4, y - 5, x, y); ctx.quadraticCurveTo(x + 4, y - 5, x + 10, y - 3 - f); ctx.stroke();
  }
}

// ---- landmarks, drawn behind the tiles
const arch = (ctx, cx, base, wd, h) => { // a round-headed window or doorway
  ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.lineTo(cx - wd / 2, base - h + wd / 2); ctx.arc(cx, base - h + wd / 2, wd / 2, Math.PI, 0); ctx.lineTo(cx + wd / 2, base); ctx.fill();
};
function house(ctx, x, wd, h, wall) { // a house behind the square: a tiled roof, shuttered windows, a door
  const base = 9 * T;
  ctx.fillStyle = wall; ctx.fillRect(x, base - h, wd, h);
  ctx.fillStyle = "#c08a74"; ctx.beginPath(); ctx.moveTo(x - 5, base - h); ctx.lineTo(x + 9, base - h - 15); ctx.lineTo(x + wd - 9, base - h - 15); ctx.lineTo(x + wd + 5, base - h); ctx.fill();
  const n = Math.floor(wd / 30), gap = wd / n;
  ctx.fillStyle = "#94828a";
  for (let y = base - h + 12; y < base - 48; y += 38) for (let k = 0; k < n; k++) ctx.fillRect(x + gap * (k + 0.5) - 5, y, 10, 18);
  arch(ctx, x + gap * 0.5, base, 14, 30);
}
function napping(ctx, x, y, color) { // a street cat asleep, curled up: small, no outline, plainly not racing
  ell(ctx, x, y - 4, 8, 4.2, color, false); ell(ctx, x + 6, y - 5, 3.6, 3.2, color, false);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 3.5, y - 7); ctx.lineTo(x + 4.5, y - 11); ctx.lineTo(x + 6.5, y - 8); ctx.lineTo(x + 8.5, y - 10.5); ctx.lineTo(x + 9, y - 6.5); ctx.fill();
}
// The Galata Tower: a plain stone cylinder with small windows, a ring of tall arched ones under a cornice, the
// balcony, a narrower drum with arches of its own, and the grey cone. About four times as tall as it is wide.
function galata(ctx, x0) {
  const cx = x0 + 18 * T, base = 9 * T, H = 8.8 * T, hw = 37, y = (f) => base - f * H;
  ctx.save();
  house(ctx, x0 + 7.5 * T, 4.4 * T, 3.6 * T, "#e0c6ae"); house(ctx, x0 + 12.1 * T, 3.6 * T, 2.8 * T, "#d8b9a6");
  house(ctx, x0 + 20.4 * T, 3.8 * T, 3.1 * T, "#dcc3b0"); house(ctx, x0 + 24.4 * T, 4.4 * T, 3.9 * T, "#d6bba4");
  const body = (f0, f1, w) => { // a drum lit from the left
    ctx.fillStyle = "#cdbfa9"; ctx.fillRect(cx - w, y(f1), w * 2, y(f0) - y(f1));
    ctx.fillStyle = "rgba(255,248,230,.28)"; ctx.fillRect(cx - w * 0.75, y(f1), w * 0.6, y(f0) - y(f1));
    ctx.fillStyle = "rgba(90,70,70,.16)"; ctx.fillRect(cx + w * 0.4, y(f1), w * 0.6, y(f0) - y(f1));
  };
  const ring = (f, w, h) => { ctx.fillStyle = "#b5a68f"; ctx.fillRect(cx - w, y(f) - h, w * 2, h); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(cx - w, y(f) - h, w * 2, 1.5); };
  // windows round a cylinder: closer together and narrower towards its edges
  const windows = (f, w, n, wd, h) => { ctx.fillStyle = "#6f626a"; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n - 0.5) * Math.PI * 0.9; arch(ctx, cx + Math.sin(a) * w, y(f), wd * Math.max(0.45, Math.cos(a)), h); } };
  body(0, 0.625, hw);
  ctx.fillStyle = "rgba(90,70,60,.13)"; // courses of stone
  for (let k = 0; k < 34; k++) ctx.fillRect(cx - hw + hash(k * 3) * (hw * 2 - 14), y(0.02 + (k / 34) * 0.56), 12, 1.5);
  for (const f of [0.16, 0.29, 0.42]) windows(f, hw, 3, 6, 13);
  ctx.fillStyle = "#6f626a"; arch(ctx, cx, base, 17, 32);
  ring(0.51, hw + 1.5, 4);
  windows(0.535, hw, 7, 9, 21);
  ring(0.615, hw + 5, 6);
  body(0.635, 0.665, hw + 2);
  ctx.strokeStyle = "#7d7378"; ctx.lineWidth = 1; ctx.beginPath(); // the balcony's railing
  ctx.moveTo(cx - hw - 4, y(0.69)); ctx.lineTo(cx + hw + 4, y(0.69)); ctx.stroke();
  body(0.66, 0.765, hw - 7); windows(0.675, hw - 7, 7, 7.5, 19);
  ctx.beginPath(); for (let k = -5; k <= 5; k++) { ctx.moveTo(cx + k * 8, y(0.69)); ctx.lineTo(cx + k * 8, y(0.66)); } ctx.moveTo(cx - hw - 4, y(0.69)); ctx.lineTo(cx + hw + 4, y(0.69)); ctx.stroke();
  ring(0.765, hw - 4, 3);
  const eave = y(0.774), tip = y(0.99);
  ctx.fillStyle = LEAD; ctx.beginPath(); ctx.moveTo(cx - hw + 1, eave); ctx.lineTo(cx, tip); ctx.lineTo(cx + hw - 1, eave); ctx.quadraticCurveTo(cx, eave + 5, cx - hw + 1, eave); ctx.fill();
  ctx.fillStyle = "rgba(50,55,75,.18)"; ctx.beginPath(); ctx.moveTo(cx, tip); ctx.lineTo(cx + hw - 1, eave); ctx.lineTo(cx + 9, eave + 2); ctx.fill();
  line(ctx, cx, tip + 2, cx, tip - 10, "#c9a24a", 1.4); ell(ctx, cx, tip, 2.6, 2.6, "#c9a24a", false);
  napping(ctx, x0 + 25.95 * T, base - 57, "#6f6870"); line(ctx, x0 + 25.55 * T, base - 56, x0 + 26.55 * T, base - 56, "#b39a88", 3); // on a windowsill
  ctx.restore();
}
// Hagia Sophia from across the Golden Horn, in metres: the broad shallow dome on its ring of windows, a half dome each
// side below it, the great arched wall between two buttress towers, the low aisles, and a minaret at each corner.
function hagiaSophia(ctx, cx, base, s, twist) {
  const X = (m) => cx + m * s, Y = (m) => base - m * s;
  const wall = twist ? "#c3b6ba" : "#d9a792", shade = twist ? "#aea4ac" : "#c48f7f", lead = twist ? "#8d9cad" : "#94909f", dark = twist ? "#858496" : "#96707a", stone = twist ? "#d3d3da" : "#e6cdb8";
  const box = (x0, x1, y0, y1, c) => { ctx.fillStyle = c; ctx.fillRect(X(x0), Y(y1), (x1 - x0) * s, (y1 - y0) * s); };
  const cap = (x, y, rx, ry) => { ctx.fillStyle = lead; ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * s, ry * s, 0, Math.PI, 0); ctx.fill(); };
  const minaret = (x, w, c) => { // a base, the shaft, a balcony, a slimmer shaft, a pointed lead cap
    box(x - w * 0.75, x + w * 0.75, 0, 14, c); box(x - w / 2, x + w / 2, 14, 41, c); box(x - w * 0.85, x + w * 0.85, 41, 43, shade); box(x - w * 0.38, x + w * 0.38, 43, 52, c);
    ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(X(x - w * 0.55), Y(52)); ctx.lineTo(X(x), Y(64)); ctx.lineTo(X(x + w * 0.55), Y(52)); ctx.fill();
  };
  ctx.save();
  minaret(-39, 3.4, stone); minaret(41, 3, shade); // the far pair, one of them brick
  // the half domes and the smaller ones at their feet, stepping down each side
  for (const d of [-1, 1]) {
    box(Math.min(d * 14, d * 33), Math.max(d * 14, d * 33), 0, 27, wall); cap(d * 17, 27, 16, 12.5);
    box(Math.min(d * 25, d * 37), Math.max(d * 25, d * 37), 0, 20, shade); cap(d * 31, 20, 6, 5);
    ctx.fillStyle = dark; for (const m of [21.5, 24.2]) arch(ctx, X(d * m), Y(23), 1.8 * s, 2.8 * s);
  }
  box(-18.5, 18.5, 20, 40, wall); // the square block under the dome
  box(-19, 19, 39.4, 40.6, lead);
  box(-17, 17, 40.6, 44.5, wall); // the ring of windows
  ctx.fillStyle = dark; for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13 - 0.5) * Math.PI * 0.92; arch(ctx, X(Math.sin(a) * 16.5), Y(41.2), Math.max(0.7, 1.5 * Math.cos(a)) * s, 2.8 * s); }
  cap(0, 44.3, 17.8, 9.6); // the dome, broad and shallow
  ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1;
  for (const f of [-0.75, -0.4, 0, 0.4, 0.75]) { ctx.beginPath(); ctx.moveTo(X(f * 17), Y(44.4)); ctx.quadraticCurveTo(X(f * 14), Y(51.6), X(0), Y(53.9)); ctx.stroke(); }
  line(ctx, X(0), Y(53.6), X(0), Y(58), "#c9a24a", 1.5);
  // the great arch, its wall set back in shadow with rows of windows
  ctx.fillStyle = shade; arch(ctx, X(0), Y(18), 23 * s, 20 * s);
  ctx.fillStyle = dark; for (const [y, n] of [[28.5, 5], [23, 7]]) for (let k = 0; k < n; k++) arch(ctx, X((k - (n - 1) / 2) * 3), Y(y), 1.6 * s, 3.4 * s);
  for (const d of [-1, 1]) { // the buttress towers, with sloping lead tops
    box(d * 15.5 - 4, d * 15.5 + 4, 0, 34, wall); box(d * 15.5 + 1.6, d * 15.5 + 4, 0, 34, shade);
    ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(X(d * 15.5 - 4.4), Y(34)); ctx.lineTo(X(d * 15.5 - 2.4), Y(36.6)); ctx.lineTo(X(d * 15.5 + 2.4), Y(36.6)); ctx.lineTo(X(d * 15.5 + 4.4), Y(34)); ctx.fill();
  }
  box(-37, 37, 0, 15, wall); // the aisles along the front, under a lead roof
  ctx.fillStyle = lead; ctx.beginPath(); ctx.moveTo(X(-38), Y(15)); ctx.lineTo(X(-35), Y(18)); ctx.lineTo(X(35), Y(18)); ctx.lineTo(X(38), Y(15)); ctx.fill();
  ctx.fillStyle = dark; for (let k = -5; k <= 5; k++) arch(ctx, X(k * 6.3), Y(6.5), 2.4 * s, 5 * s);
  minaret(-47, 4.2, stone); minaret(49, 4.2, stone); // the near pair
  ctx.restore();
}
function farShore(ctx, x0, twist) { // the old city's point across the water: a low green hill, Hagia Sophia on it, houses below
  ctx.fillStyle = twist ? "#8fb3c4" : "#a5a3b0"; ctx.beginPath(); ctx.moveTo(x0, 9 * T); ctx.lineTo(x0 + 4 * T, 8.55 * T); ctx.lineTo(x0 + 40 * T, 8.55 * T); ctx.lineTo(x0 + 44 * T, 9 * T); ctx.fill(); // the Golden Horn
  const cx = x0 + 22 * T, base = 8.6 * T, green = twist ? "#93aab2" : "#a98d84", roof = twist ? "#a59aa4" : "#bd8071", wall = twist ? "#c5cbd2" : "#dcb7a2";
  ctx.fillStyle = green; ctx.beginPath(); ctx.moveTo(cx - 15 * T, base); ctx.bezierCurveTo(cx - 9 * T, base - 0.2 * T, cx - 9 * T, base - 2.1 * T, cx - 5 * T, base - 2.1 * T); ctx.lineTo(cx + 5 * T, base - 2.1 * T); ctx.bezierCurveTo(cx + 9 * T, base - 2.1 * T, cx + 9 * T, base - 0.2 * T, cx + 15 * T, base); ctx.fill();
  hagiaSophia(ctx, cx, base - 1.7 * T, 2.6, twist);
  for (let k = 0; k < 15; k++) ell(ctx, cx + (k - 7) * 22 + hash(k) * 8, base - 1.65 * T, 14, 8 + hash(k * 3) * 5, green, false); // trees at its foot
  for (let k = 0; k < 17; k++) {
    const x = cx + (k - 8.5) * 25, h = 14 + hash(k * 7) * 12, y = base - 14 + hash(k * 5) * 4;
    ctx.fillStyle = wall; ctx.fillRect(x, y - h, 21, base - y + h); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 2, y - h); ctx.lineTo(x + 10, y - h - 7); ctx.lineTo(x + 23, y - h); ctx.fill();
  }
}
function bazaar(ctx, x0) { // the bazaar's arcade: a stone wall of arched shopfronts, a low lead dome over each
  const top = 4.9 * T, base = 9 * T, bay = 4 * T, x1 = x0 + 2 * T, n = 8;
  ctx.save();
  for (let k = 0; k < n; k++) { const cx = x1 + (k + 0.5) * bay; ctx.fillStyle = "#cdb79f"; ctx.fillRect(cx - 45, top - 9, 90, 10); ctx.fillStyle = "#a3a5ae"; ctx.beginPath(); ctx.ellipse(cx, top - 9, 42, 25, 0, Math.PI, 0); ctx.fill(); line(ctx, cx, top - 33, cx, top - 40, "#c9a24a", 1.5); }
  ctx.fillStyle = "#dcc6ab"; ctx.fillRect(x1, top, n * bay, base - top);
  ctx.fillStyle = "#c4ad93"; ctx.fillRect(x1 - 4, top - 2, n * bay + 8, 6);
  for (let k = 0; k < n; k++) {
    const cx = x1 + (k + 0.5) * bay;
    ctx.fillStyle = "#c98f76"; arch(ctx, cx, base, 100, 112); ctx.fillStyle = "#b0917f"; arch(ctx, cx, base, 88, 106); // a painted band round the arch, the shop inside
    if (k % 2) for (const [dx, c] of [[-29, "#a2645a"], [-1, "#8d8a86"]]) { // rugs hung up
      ctx.fillStyle = c; ctx.fillRect(cx + dx, base - 70, 24, 52); ctx.fillStyle = "rgba(244,234,216,.45)"; ctx.fillRect(cx + dx + 3, base - 65, 18, 2); ctx.fillRect(cx + dx + 3, base - 25, 18, 2);
      ctx.beginPath(); ctx.moveTo(cx + dx + 12, base - 57); ctx.lineTo(cx + dx + 19, base - 44); ctx.lineTo(cx + dx + 12, base - 31); ctx.lineTo(cx + dx + 5, base - 44); ctx.fill();
    } else { // spices heaped on a counter, a lamp above
      ctx.fillStyle = "#8f6f62"; ctx.fillRect(cx - 34, base - 24, 68, 24);
      ["#c07a4a", "#c9a45a", "#a2645a"].forEach((c, j) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx - 32 + j * 22, base - 24); ctx.lineTo(cx - 22 + j * 22, base - 37); ctx.lineTo(cx - 12 + j * 22, base - 24); ctx.fill(); });
      line(ctx, cx, base - 106, cx, base - 84, "#8f6f62", 1); ell(ctx, cx, base - 78, 5, 6.5, "#f0cf95", false);
    }
  }
  ctx.restore();
}
function funnel(ctx, x0) { // the ferry's funnel and mast on the cabin roof
  const x = x0 + 18.6 * T, y = 7 * T;
  const mx = x0 + 21.6 * T; // the mast: a radar bar on top, a stay each side
  line(ctx, mx, y - 70, mx - 26, y, "rgba(233,228,218,.7)", 1); line(ctx, mx, y - 70, mx + 26, y, "rgba(233,228,218,.7)", 1); line(ctx, mx, y, mx, y - 78, "#e9e4da", 3); line(ctx, mx - 9, y - 79, mx + 9, y - 79, "#e9e4da", 4);
  ctx.save(); ctx.strokeStyle = "#7a6a5c"; ctx.lineWidth = 1;
  poly(ctx, [[x - 24, y], [x - 30, y - 74], [x + 14, y - 74], [x + 24, y]], "#d9a648");
  poly(ctx, [[x - 28.7, y - 58], [x - 30, y - 74], [x + 14, y - 74], [x + 16.2, y - 58]], "#4a4650");
  ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x - 23, y - 58); ctx.lineTo(x - 14, y - 58); ctx.lineTo(x - 8, y); ctx.fill();
  ctx.restore();
}

// ---- tiles
function deck(ctx, x, y, lc) { // the Galata Bridge: road, railing with anglers' rods, the restaurants' level, the water
  const k = lc - BRIDGE.c, low = y + 20;
  ctx.fillStyle = WATER; ctx.fillRect(x, low, T, 3 * T);
  if (!open(lc)) { // the restaurants: glass fronts under a small awning, on a slab just over the water
    ctx.fillStyle = "#e6dccb"; ctx.fillRect(x, low, T, 40);
    ctx.fillStyle = "#7f99a3"; ctx.fillRect(x + 3, low + 12, T - 6, 22);
    ctx.fillStyle = k % 8 < 4 ? RED : TEAL; ctx.globalAlpha = 0.75; ctx.fillRect(x, low + 4, T, 7); ctx.globalAlpha = 1;
    ctx.fillStyle = "#9aa0a6"; ctx.fillRect(x, low + 38, T, 6);
    if (k % 6 === 2) { ctx.fillStyle = "#a9aeb2"; ctx.fillRect(x + 6, low + 44, 20, T); }
  } else if (k === 18 || k === 25) { ctx.fillStyle = "#a9aeb2"; ctx.fillRect(x + (k === 18 ? 0 : 12), low, 20, 3 * T); } // the opening span's piers
  ctx.fillStyle = "#77757c"; ctx.fillRect(x, y, T, 11);
  ctx.fillStyle = "#cfcac0"; ctx.fillRect(x, y, T, 3);
  ctx.fillStyle = "#aeb3b8"; ctx.fillRect(x, y + 11, T, 10);
  ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.fillRect(x, y + 19, T, 2); ctx.fillRect(x + 15, y + 11, 1.5, 8);
  line(ctx, x, y - 12, x + T, y - 12, "#7d8f98", 2); line(ctx, x, y - 6, x + T, y - 6, "#7d8f98", 1); line(ctx, x + 3, y - 12, x + 3, y, "#7d8f98", 1.5);
  if (k % 11 > 1 && k % 11 < 5) { line(ctx, x + 8, y - 3, x + 27, y - 46 - hash(k) * 8, "#6b4f3c", 1.6); } // rods leaning on the railing, three together
}
function crates(ctx, x, y) { // an angler's fish crate, a bucket on it
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 2, y + 14], [x + 30, y + 14], [x + 30, y + T], [x + 2, y + T]], "#c99c68"); ctx.fillStyle = "#8f6a42"; ctx.fillRect(x + 3, y + 22, 26, 1.5);
  poly(ctx, [[x + 8, y + 1], [x + 24, y + 1], [x + 22, y + 14], [x + 10, y + 14]], "#6f9fb0");
}
function planter(ctx, x, y) { // tulips in a stone tub
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [dx, c] of [[9, RED], [16, "#e0a04c"], [23, RED]]) { line(ctx, x + dx, y + 18, x + dx, y + 9, "#5f8a56", 2); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + dx - 4, y + 1); ctx.lineTo(x + dx - 1.5, y + 4); ctx.lineTo(x + dx, y); ctx.lineTo(x + dx + 1.5, y + 4); ctx.lineTo(x + dx + 4, y + 1); ctx.quadraticCurveTo(x + dx + 4, y + 11, x + dx, y + 11); ctx.quadraticCurveTo(x + dx - 4, y + 11, x + dx - 4, y + 1); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 2, y + 17], [x + 30, y + 17], [x + 27, y + T], [x + 5, y + T]], "#cbbfae");
}
function rugs(ctx, x, y) { // rolled rugs, stacked
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [dx, dy, c] of [[8.5, 24, RED], [23.5, 24, "#b98a52"], [16, 10, TEAL]]) { ell(ctx, x + dx, y + dy, 7.5, 7.5, c); ell(ctx, x + dx, y + dy, 3.5, 3.5, CREAM, false); ell(ctx, x + dx, y + dy, 1.5, 1.5, c, false); }
}
function chimney(ctx, x, y) { // a plastered chimney with a little tiled cap
  ctx.fillStyle = "#dcc9b0"; ctx.fillRect(x + 6, y + 6, 20, T - 6); ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(x + 20, y + 6, 6, T - 6);
  ctx.fillStyle = "#6d5a58"; ctx.fillRect(x + 10, y + 9, 4, 6); ctx.fillRect(x + 17, y + 9, 4, 6);
  ctx.fillStyle = ROOF; ctx.beginPath(); ctx.moveTo(x + 2, y + 7); ctx.lineTo(x + 16, y - 2); ctx.lineTo(x + 30, y + 7); ctx.fill();
}
function locker(ctx, x, y) { // the ferry's life-jacket locker, a ring on it
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 2, y + 3], [x + 30, y + 3], [x + 30, y + T], [x + 2, y + T]], "#f3efe6");
  ell(ctx, x + 16, y + 18, 9, 9, "#d9704c"); ell(ctx, x + 16, y + 18, 4.5, 4.5, "#f3efe6");
}
function ferryTile(ctx, x, y, lc, r) { // white upperworks, a row of windows, the dark hull at the water
  const k = lc - FERRY.c, white = "#f3efe6";
  ctx.fillStyle = white; ctx.fillRect(x, y, T, T);
  if (r === 7) { ctx.fillStyle = "#b8b4ae"; ctx.fillRect(x - 1, y, T + 2, 5); if (k < 20) { ctx.fillStyle = "#6f8b98"; ctx.fillRect(x + 4, y + 13, T - 8, 15); } else { ctx.fillStyle = "#5b7583"; ctx.fillRect(x + (k === 22 ? 0 : 2), y + 11, T - 3, 19); } } // the cabin, the wheelhouse at its front
  else if (r === 8) { ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(x, y + T - 3, T, 3); if (k === 15) { ctx.fillStyle = "#a9794f"; ctx.fillRect(x + 7, y - 2, 18, T + 2); } }
  else if (r === 9) { // the upper deck: planks, the saloon's windows below
    ctx.fillStyle = "#c79a6b"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "#d8d2c6"; ctx.fillRect(x, y + 5, T, 3);
    ctx.fillStyle = "#6f8b98"; ctx.beginPath(); ctx.roundRect(x + 4, y + 14, T - 8, 15, 3); ctx.fill();
    if (k < 13 || k > 22) { line(ctx, x, y - 14, x + T, y - 14, "#e9e4da", 2); line(ctx, x, y - 7, x + T, y - 7, "#e9e4da", 1); line(ctx, x + 16, y - 14, x + 16, y, "#e9e4da", 1.5); }
  } else if (r === 10) { ctx.fillStyle = "#c98a4a"; ctx.fillRect(x, y + 6, T, 3); if (k % 3 === 0) { ctx.strokeStyle = "#d9704c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 16, y + 20, 6, 0, 7); ctx.stroke(); } }
  else hull(ctx, x, T);
}
const hull = (ctx, x, wd) => { ctx.fillStyle = "#46505e"; ctx.fillRect(x, 11 * T, wd, 18); ctx.fillStyle = WATER; ctx.fillRect(x, 11 * T + 18, wd, 14); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(x, 11 * T + 18, wd, 2); };
function paving(ctx, x, y, r, lc) { // grey street setts
  ctx.fillStyle = r === 9 ? "#c5b9ab" : "#ab9f93"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#ded4c6"; ctx.fillRect(x, y, T, 4); }
  ctx.fillStyle = "rgba(70,50,50,.12)"; ctx.fillRect(x, y + 15, T, 1.5); ctx.fillRect(x, y + T - 1, T, 1); ctx.fillRect(x + (r % 2 ? 8 : 20), y + 4, 1.5, 11); ctx.fillRect(x + (r % 2 ? 24 : 4), y + 16, 1.5, 15);
}
const PLASTER = ["#ecdcc4", "#e5ccb2", "#e2d3c2"]; // a few related tones, like Paris
function building(ctx, x, y, r, lc, above) { // a Beyoglu house: a terracotta roof edge, tall windows with white frames
  ctx.fillStyle = PLASTER[Math.floor(hash(Math.floor(lc / 6) + 41) * PLASTER.length)]; ctx.fillRect(x, y, T, T);
  if (above !== "#") {
    ctx.fillStyle = ROOF; ctx.fillRect(x, y, T, 11);
    ctx.fillStyle = "#a35a40"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 4 + k * 8, y + 11, 4, 0, Math.PI); ctx.fill(); ctx.fillRect(x + k * 8, y + 2, 1.5, 9); }
    ctx.fillStyle = "#d08a68"; ctx.fillRect(x, y, T, 2.5);
    return;
  }
  if (lc % 3 !== 2) {
    ctx.fillStyle = "#fbf5e9"; ctx.fillRect(x + 8, y + 4, 16, 22);
    ctx.fillStyle = hash(lc * 31 + r) > 0.85 ? "#f3d9a0" : "#7f8794"; ctx.fillRect(x + 10, y + 6, 5, 18); ctx.fillRect(x + 17, y + 6, 5, 18);
    ctx.fillStyle = "#b9a48e"; ctx.fillRect(x + 5, y + 26, 22, 2.5);
    if (r === 10 && lc % 48 === 13) napping(ctx, x + 14, y + 26.5, "#d79a5e"); // a street cat on the sill
  }
}
function awning(ctx, w, c, r, x, y, a) { // canvas in broad stripes on two thin poles
  for (const [side, px] of [[-1, x + 2], [1, x + T - 2]]) if (tile(w, c + side, r) !== "=") {
    let g = r + 1; while (g < ROWS && tile(w, c, g) !== "#") g++;
    if (g < ROWS) line(ctx, px, y + 4, px, g * T, "#8d7a6e", 2);
  }
  for (let k = 0; k < 2; k++) { ctx.fillStyle = k ? CREAM : a; ctx.fillRect(x + k * 16, y, 16, 9); ctx.beginPath(); ctx.arc(x + k * 16 + 8, y + 8, 8, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = "#5b4a4e"; ctx.fillRect(x, y, T, 2);
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (ch === "=") return awning(ctx, w, c, r, x, y, on(BAZAAR, lc) ? RED : TEAL);
  if (ch === "B") return (on(GALATA, lc) ? planter : on(BRIDGE, lc) ? crates : on(BAZAAR, lc) ? rugs : on(FERRY, lc) ? locker : chimney)(ctx, x, y);
  if (ch !== "#") return;
  if (on(BRIDGE, lc)) return deck(ctx, x, y, lc);
  if (aboard(lc)) return ferryTile(ctx, x, y, lc, r);
  if (on(GALATA, lc) || on(BAZAAR, lc) || on(FERRY, lc)) return paving(ctx, x, y, r, lc);
  building(ctx, x, y, r, lc, tile(w, c, r - 1));
}

export const ISTANBUL = {
  ...rows,
  id: "istanbul",
  blurb: "the Galata Tower, the bazaar and a Bosphorus ferry",
  cover: "galata", // the landmark the home screen shows
  twist: "🌫️ Mist over the Bosphorus!", // what the race says when lap 2 begins
  stars: 20,
  fish: 2100,
  powers: {
    sits: ["Simit Cart", "🥯", "Hop on a simit cart: it rings, then rams the cat just ahead."],
    milk: ["Melted Ice Cream", "🍦", "A 1.5 s trail of melted ice cream that slows the cats behind."],
    catnip: ["Spice Cloud", "🌶️", "A cloud of spice that makes cats running through it dizzy."],
    pigeon: ["Seagull", "🕊️", "A seagull flies you over everything for 2 s."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#86a9c6"); g.addColorStop(0.55, "#b9d0de"); g.addColorStop(1, "#e2e9ea"); }
      else { g.addColorStop(0, "#a996bd"); g.addColorStop(0.45, "#eab098"); g.addColorStop(1, "#fbd9ad"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      if (!w.twist) ell(ctx, viewW * 0.8, 3 * T, 30, 30, "rgba(255,238,205,.8)", false);
      if (w.twist) hills(ctx, camX, viewW, 0.12, 8.6 * T, 90, "#a9bfcf", "#b7c9d6", "#9db3c4"); else hills(ctx, camX, viewW, 0.12, 8.6 * T, 90, "#d3a09c", "#dcafa6", "#c79290");
      if (w.twist) { ctx.fillStyle = "rgba(240,246,248,.35)"; ctx.fillRect(0, 6.8 * T, viewW, 0.7 * T); ctx.fillRect(0, 7.1 * T, viewW, 0.8 * T); } // mist lying between the hills
      if (w.twist) hills(ctx, camX, viewW, 0.3, 9.8 * T, 80, "#93abbd", "#a6bac9", "#869eb1"); else hills(ctx, camX, viewW, 0.3, 9.8 * T, 80, "#ba8789", "#c89a95", "#a97679");
      if (w.twist) gulls(ctx, viewW, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0) {
      if (d.kind === "galata") galata(ctx, x0);
      if (d.kind === "bridge") farShore(ctx, x0, w.twist);
      if (d.kind === "bazaar") bazaar(ctx, x0);
      if (d.kind === "ferry") funnel(ctx, x0);
    },
    tile: drawTile,
    column(ctx, w, c, lc, now) {
      const x = c * T, k = lc - FERRY.c;
      if (on(BRIDGE, lc)) { ctx.fillStyle = "rgba(255,255,255,.35)"; if ((lc + Math.floor(now / 500)) % 5 === 0) ctx.fillRect(x + 6, 11.6 * T, 18, 2); return; }
      if (tile(w, c, ROWS - 1) !== ".") return;
      if (on(FERRY, lc)) { // the water by the quay, the ferry's ends, and tyre fenders to bounce off
        ctx.fillStyle = WATER; ctx.fillRect(x, 10.6 * T, T, 1.4 * T);
        if (k === 7 || k === 33) { const e = k === 7 ? x + T : x, d = k === 7 ? -1 : 1; ctx.fillStyle = "#f3efe6"; ctx.beginPath(); ctx.moveTo(e, 10 * T); ctx.lineTo(e + d * 15, 10 * T); ctx.lineTo(e + d * 11, 11 * T); ctx.lineTo(e, 11 * T); ctx.fill(); ctx.fillStyle = "#46505e"; ctx.beginPath(); ctx.moveTo(e, 11 * T); ctx.lineTo(e + d * 11, 11 * T); ctx.lineTo(e, 11 * T + 18); ctx.fill(); }
        ctx.strokeStyle = "#3f3d47"; ctx.lineWidth = 5; for (const dx of [8, 24]) { ctx.beginPath(); ctx.arc(x + dx, ROWS * T - 13, 6, 0, 7); ctx.stroke(); }
        return;
      }
      // a gap between houses: a kilim hung across it
      const y = ROWS * T - 22;
      ctx.fillStyle = RED; ctx.fillRect(x, y, T, 12); ctx.fillStyle = CREAM; ctx.fillRect(x, y + 1.5, T, 1.5); ctx.fillRect(x, y + 9, T, 1.5);
      for (const dx of [8, 24]) { ctx.beginPath(); ctx.moveTo(x + dx - 5, y + 6); ctx.lineTo(x + dx, y + 3.5); ctx.lineTo(x + dx + 5, y + 6); ctx.lineTo(x + dx, y + 8.5); ctx.fill(); }
    },
    // Power-up reskins: the same rules, Istanbul's look and sound.
    ents: {
      milk(ctx, e) { // melted ice cream: a cream puddle, a swirl of pink
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#fbeed6", false); ell(ctx, e.x + 9, e.y + 3, 7, 1.8, "#f0a9b4", false); ell(ctx, e.x + 21, e.y + 5, 4, 1.2, "#b9cf9a", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // a drifting cloud of ground spice
        ctx.save(); ctx.globalAlpha = Math.min(0.32, e.ttl * 0.2);
        ["#d2703a", "#e0a63e", "#b8452f"].forEach((col, k) => {
          const a = now / 900 + (k * Math.PI * 2) / 3;
          ell(ctx, e.x + Math.cos(a) * e.rad * 0.3, e.y + Math.sin(a) * e.rad * 0.16, e.rad * 0.68, e.rad * 0.5, col, false);
        });
        ctx.globalAlpha = Math.min(0.8, e.ttl * 0.5);
        for (let k = 0; k < 18; k++) { const a = now / 800 + k * 2.4, rr = e.rad * (0.2 + 0.65 * hash(k * 3)); ell(ctx, e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.6, 2, 2, k % 2 ? "#b8452f" : "#f0c25a", false); }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a simit seller's cart: red with white stripes, a glass case of bread rings behind the cat
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      poly(ctx, [[-31, -15], [-31, -34], [-13, -34], [-13, -15]], "#e4f1f4"); // the glass case
      ctx.strokeStyle = "#b8702c"; ctx.lineWidth = 2.2;
      for (const [sx, sy] of [[-26.5, -19], [-18, -19], [-26.5, -27], [-18, -27]]) { ctx.beginPath(); ctx.arc(sx, sy, 2.7, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      poly(ctx, [[-34, -34], [-30, -41], [-14, -41], [-10, -34]], "#d13f35"); // its striped roof
      ctx.fillStyle = "#fff"; for (const sx of [-28, -20]) { ctx.beginPath(); ctx.moveTo(sx, -40.3); ctx.lineTo(sx + 4, -40.3); ctx.lineTo(sx + 4.5, -34.7); ctx.lineTo(sx - 0.5, -34.7); ctx.fill(); }
      poly(ctx, [[-31, -15], [22, -15], [20, -5], [-29, -5]], "#d13f35"); // the cart, low at the side so the rider shows
      ctx.fillStyle = "#fff"; for (let k = 0; k < 5; k++) ctx.fillRect(-25 + k * 10, -14.3, 4, 8.6);
      line(ctx, 21, -13, 28, -22, "#6b4a2e", 2.6); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ell(ctx, 28, -23, 2.4, 2.4, "#ffd23f"); // the handle, a brass bell on it
      for (const wx of [-20, 13]) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ell(ctx, wx, -4.5, 5.5, 5.5, "#f4ead8"); for (let k = 0; k < 3; k++) { const a = run + (k * Math.PI) / 3; line(ctx, wx - Math.cos(a) * 4.5, -4.5 - Math.sin(a) * 4.5, wx + Math.cos(a) * 4.5, -4.5 + Math.sin(a) * 4.5, "#8d5f3a", 1); } }
    },
    fly(ctx, x, y, t) { // a seagull: white, grey wings with black tips, a yellow bill
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
      const f = Math.sin(t * 12) * 8;
      poly(ctx, [[8, 0], [10, -17 - f], [1, -24 - f * 1.6], [-2, 0]], "#aab4be"); // far wing
      poly(ctx, [[-10, -1], [-19, -3], [-18, 3], [-9, 3]], "#ffffff"); // tail
      ell(ctx, 0, 1, 12, 5, "#ffffff"); ell(ctx, 12, -3, 5, 4.5, "#ffffff");
      poly(ctx, [[16, -4], [23, -1.5], [16, -0.5]], "#f2b632"); ell(ctx, 13.5, -4, 1, 1, OUT, false);
      poly(ctx, [[5, 1], [1, -14 - f], [-14, -24 - f * 1.6], [-8, 1]], "#d5dce2"); // near wing, its tip black
      poly(ctx, [[-14, -24 - f * 1.6], [-5, -18 - f * 1.24], [-11.6, -14 - f]], "#3a3a44");
      line(ctx, -2, 6, -2, 11, "#f2b632", 1.5); line(ctx, 3, 6, 3, 11, "#f2b632", 1.5); // its feet, holding the cat
      ctx.restore();
    },
    fx: {
      milk: ["#fbeed6", "#f0a9b4"],
      catnip: ["#d2703a", "#e0a63e", "#b8452f"],
      catnipShape: "dot",
      pigeon: ["#ffffff", "#c3ccd4", "#8d99a5"],
      sits: "SIMIT!",
    },
    sounds: { sits: "bell" },
  },
};
