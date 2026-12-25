// Reykjavik: low houses clad in corrugated iron under coloured tin roofs, the rainbow street up to Hallgrimskirkja, the
// old harbour, and the Sun Voyager on the shore with Mount Esja across the bay. Lap 1 is a clear, pale day; from lap 2
// it's night and the northern lights drift high over the town. A map is its track plus its look (theme) and its power-up
// reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, CAT_H, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Reykjavik",
  seg(sky(5) + `
..................??..........
................======........
..............................
.........B....................
##############################
##############################
##############################`, "start"),

  // a tall house between two gardens
  seg(sky(5, 36) + `
................??..................
....................................
.............########...............
.............########..........B....
#######...###########...############
#######...###########...############
#######...###########...############`),

  // The rainbow street, up the hill to Hallgrimskirkja
  seg(sky(5, 44) + `
........??........................??........
.......====......................====.......
............................................
............................................
############################################
############################################
############################################`, "church"),

  // a tin roof over a garden: the high way across it
  seg(sky(4) + `
............???...............
...........======.............
..............................
......................######..
....######............######..
############...###############
############...###############
############...###############`),

  // The old harbour: fishing boats along a timber wharf, racks for drying fish
  seg(sky(5, 44) + `
.........??......................???........
.......======...................=======.....
.....................fff....................
..........B.......................B.........
####################...#####################
####################...#####################
####################...#####################`, "harbour"),

  seg(sky(5) + `
......................??......
....................=====.....
...............fff............
.........B....................
#####...########...###########
#####...########...###########
#####...########...###########`),

  // houses climbing a hill, one roof above the next
  seg(sky(3, 40) + `
.....................??.................
........................................
........................................
..................########..............
...........###############..............
....######################......B.......
##################################...###
##################################...###
##################################...###`),

  // The shore path: the Sun Voyager, the bay and Esja behind it
  seg(sky(6, 44) + `
......??............................fff.....
............................................
..........B.......................#######...
############################################
############################################
############################################`, "shore"),

  seg(sky(4) + `
..................??..........
.................====.........
..........====................
..............................
..............................
#######################...####
#######################...####
#######################...####`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const CHURCH = at("church"), HARBOUR = at("harbour"), SHORE = at("shore");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const street = (lc) => on(CHURCH, lc) || on(HARBOUR, lc) || on(SHORE, lc);
const topRow = (c) => [5, 6, 7, 8, 9].find((r) => rows.rows[r][c] === "#");

// Houses, and the gardens in the gaps between them, are drawn whole, as landmarks are.
const TOWN = [];
for (let c = 0, id = 0; c < rows.cols;) {
  let n = 1;
  if (street(c)) { c++; continue; }
  while (c + n < rows.cols && topRow(c + n) === topRow(c) && !street(c + n)) n++;
  if (!topRow(c)) TOWN.push({ kind: "garden", c, cols: n });
  else for (let h = 0, count = Math.max(1, Math.round(n / 6)); h < count; h++) {
    const from = Math.round((h * n) / count), to = Math.round(((h + 1) * n) / count);
    TOWN.push({ kind: "house", c: c + from, cols: to - from, top: topRow(c), id: id++ });
  }
  c += n;
}

const FAR = 8.3 * T; // the far side of the bay
const DAY = {
  cream: "#ece6d8", blue: "#aebfc8", ochre: "#e0d0a8", rose: "#cda597", // walls
  red: "#a65f55", green: "#66857c", slate: "#64798c", // roofs
  trim: "#f7f4ec", glass: "#66788a", stone: "#8e9196", grass: "#93a583", timber: "#a08a73", dark: "#4d5662",
  sea: "#8fb4c1", hill: "#94a7b6", gully: "#8a9dad", snow: "#eff4f5", far: "#c3cbcd", near: "#b3bfc4",
  concrete: "#ddd9ce", shade: "#bfc0bb", deep: "#8b949c", paving: "#b9bbba", joint: "#a3a7a8",
};
// Night is the same town in blue light, so the two laps can't drift apart.
const mix = (a, b, f) => "#" + [1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - f) + parseInt(b.slice(k, k + 2), 16) * f).toString(16).padStart(2, "0")).join("");
const NIGHT = Object.fromEntries(Object.entries(DAY).map(([k, v]) => [k, mix(v, "#2b4c66", 0.42)]));
const look = (w) => (w.twist ? NIGHT : DAY);
const LAMP = "#f5d79a"; // a lit window
const fill = (ctx, pts, color) => { ctx.fillStyle = color; ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.fill(); };

// ---- sky
function esja(ctx, C, camX, viewW) { // the long flat-topped mountain across the bay: gullies down its face, snow along the top
  const step = 1500, off = camX * 0.06;
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const x = k * step - off + 160, Y = (h) => FAR - h;
    const top = [[0, 0], [70, 20], [150, 38], [215, 74], [260, 86], [330, 92], [450, 90], [560, 96], [690, 93], [800, 97], [900, 88], [960, 70], [1050, 62], [1120, 34], [1230, 18], [1330, 0]];
    fill(ctx, top.map(([a, h]) => [x + a, Y(h)]), C.hill);
    // snow on the plateau, its edge ragged
    const edge = []; for (let n = 0; n <= 60; n++) edge.push([x + 215 + n * 12.4, Y(n === 0 ? 74 : n === 60 ? 70 : 58 + hash(n * 5) * 13)]);
    fill(ctx, [...top.slice(3, 12).map(([a, h]) => [x + a, Y(h)]), ...edge.reverse()], C.snow);
    for (let n = 0; n < 24; n++) { const a = 175 + n * 34 + hash(n) * 16, h = 34 + hash(n * 7) * 22, lean = (hash(n * 3) - 0.5) * 26; fill(ctx, [[x + a, Y(h)], [x + a + 24 + lean, Y(4)], [x + a + 4 + lean, Y(4)]], C.gully); }
  }
}
function roofs(ctx, camX, viewW, para, step, tallest, color) { // the town's low roofs: gables, some end on, some side on
  const off = camX * para, base = 9.2 * T;
  for (let k = Math.floor(off / step) - 1; k < (off + viewW) / step + 1; k++) {
    const x = k * step - off, wd = step * 1.04, h = 22 + hash(k * 7 + step) * tallest, r = 15 + hash(k * 3) * 6;
    fill(ctx, hash(k * 11) > 0.5 ? [[x, base], [x, base - h], [x + wd / 2, base - h - r], [x + wd, base - h], [x + wd, base]] : [[x, base], [x, base - h], [x + 6, base - h - r * 0.7], [x + wd - 6, base - h - r * 0.7], [x + wd, base - h], [x + wd, base]], color);
    if (hash(k * 5) > 0.6) ctx.fillRect(x + wd * 0.7, base - h - r - 3, 5, 14);
  }
}
function aurora(ctx, viewW, now) { // slow green curtains, high up: a soft lower edge, the light thinning out above it
  for (let b = 0; b < 2; b++) {
    const foot = (x) => (2.6 - b * 1.5) * T + Math.sin(x / 210 + now / 5200 + b * 2) * 20 + Math.sin(x / 83 - now / 4100 + b) * 7;
    const tall = (x) => 62 + Math.sin(x / 57 + now / 2600 + b * 3) * 13 + Math.sin(x / 140 - now / 3700) * 15;
    ctx.fillStyle = b ? "rgba(128,214,190,.024)" : "rgba(140,232,178,.033)";
    for (let n = 1; n <= 12; n++) {
      ctx.beginPath();
      for (let x = -20; x <= viewW + 20; x += 20) ctx.lineTo(x, foot(x) + 8 - n * 0.7);
      for (let x = viewW + 20; x >= -20; x -= 20) ctx.lineTo(x, foot(x) - (tall(x) * n) / 12);
      ctx.fill();
    }
  }
}

// ---- the town
const WALLS = ["cream", "rose", "blue", "ochre", "cream", "blue"], ROOFS = ["red", "slate", "green", "slate", "green", "red"];
function pane(ctx, C, x, y, wd, ht, lit) { // a white-framed window: one post, a bar near the top
  ctx.fillStyle = C.trim; ctx.fillRect(x - 2.5, y - 2.5, wd + 5, ht + 5);
  ctx.fillStyle = lit ? LAMP : C.glass; ctx.fillRect(x, y, wd, ht);
  ctx.fillStyle = C.trim; ctx.fillRect(x + wd / 2 - 0.9, y, 1.8, ht); ctx.fillRect(x, y + ht * 0.32, wd, 1.8);
}
function house(ctx, w, d, x) { // seen from the side: the tin roof's slope, corrugated walls, a dark stone foot
  const C = look(w), y = d.top * T, wd = d.cols * T, eave = y + 20, foot = ROWS * T - 9, k = d.id % 6;
  ctx.fillStyle = C[WALLS[k]]; ctx.fillRect(x, eave, wd, foot - eave);
  ctx.fillStyle = "rgba(50,60,75,.08)"; for (let a = 5; a < wd; a += 5) ctx.fillRect(x + a, eave, 1.6, foot - eave);
  const floors = Math.round((foot - eave) / 55), tall = (foot - eave) / floors, across = Math.floor(d.cols / 2);
  for (let f = 0; f < floors; f++) for (let n = 0; n < across; n++) {
    const cx = x + ((n + 0.5) * wd) / across, top = eave + f * tall + (tall - 22) / 2 + 1;
    if (f === floors - 1 && n === d.id % across) { // the door, up a step
      ctx.fillStyle = C.trim; ctx.fillRect(cx - 9, foot - 38, 18, 38); ctx.fillStyle = C[ROOFS[k]]; ctx.fillRect(cx - 6.5, foot - 35.5, 13, 35.5);
      ctx.fillStyle = w.twist ? LAMP : C.glass; ctx.fillRect(cx - 4, foot - 32, 8, 7);
    } else pane(ctx, C, cx - 7.5, top, 15, 20, w.twist && hash(d.id * 17 + f * 5 + n) > 0.62);
  }
  ctx.fillStyle = C.trim; ctx.fillRect(x, eave, 3, foot - eave); ctx.fillRect(x + wd - 3, eave, 3, foot - eave); // corner boards
  ctx.fillStyle = C.stone; ctx.fillRect(x, foot, wd, 9);
  ctx.fillStyle = C[ROOFS[k]]; ctx.fillRect(x, y, wd, 20);
  ctx.fillStyle = "rgba(30,35,50,.16)"; for (let a = 6; a < wd - 2; a += 6) ctx.fillRect(x + a, y + 3, 2, 14);
  ctx.fillStyle = "rgba(255,255,255,.42)"; ctx.fillRect(x, y, wd, 3); // the ridge, to run on
  ctx.fillStyle = C.trim; ctx.fillRect(x, y + 17, wd, 3.5); ctx.fillRect(x, y, 2.5, 20); ctx.fillRect(x + wd - 2.5, y, 2.5, 20);
}
function garden(ctx, w, x, wd) { // between houses: a picket fence, and a patterned wool blanket slung on two poles to bounce off
  const C = look(w), y = ROWS * T - 22, sag = (a) => Math.sin((a / wd) * Math.PI) * 4;
  ctx.fillStyle = mix(C.grass, C.dark, 0.25); ctx.fillRect(x, 9.6 * T, wd, T); for (let a = 12; a < wd; a += 24) ell(ctx, x + a, 9.65 * T, 13, 9 + (a % 5), ctx.fillStyle, false); // a hedge
  ctx.fillStyle = C.grass; ctx.fillRect(x, 10.55 * T, wd, 1.5 * T);
  ctx.fillStyle = C.trim; ctx.fillRect(x, 10.35 * T, wd, 2.5); for (let a = 4; a < wd - 4; a += 10) fill(ctx, [[x + a, 10.75 * T], [x + a, 10.12 * T], [x + a + 2.5, 10 * T], [x + a + 5, 10.12 * T], [x + a + 5, 10.75 * T]], C.trim);
  for (const px of [x + 5, x + wd - 5]) line(ctx, px, y - 6, px, 12 * T, C.timber, 4);
  const band = (from, to, color) => { ctx.fillStyle = color; ctx.beginPath(); for (let a = 5; a <= wd - 5; a += 6) ctx.lineTo(x + a, y + sag(a) + from); for (let a = wd - 5; a >= 5; a -= 6) ctx.lineTo(x + a, y + sag(a) + to); ctx.fill(); };
  band(0, 13, w.twist ? "#cfd3cb" : "#f3eee2"); band(0, 2.5, "#59636f"); band(11, 13, "#59636f");
  ctx.fillStyle = "#8c6a5c"; for (let a = 9; a < wd - 12; a += 8) { const b = y + sag(a + 3); ctx.beginPath(); ctx.moveTo(x + a, b + 7); ctx.lineTo(x + a + 3, b + 3.6); ctx.lineTo(x + a + 6, b + 7); ctx.lineTo(x + a + 3, b + 10.2); ctx.fill(); } // the diamonds of a lopapeysa
}

// ---- Hallgrimskirkja, in metres (s pixels each): concrete columns stepping up in a curve to the tower, like basalt
function hallgrimskirkja(ctx, C, cx, base, s, twist) {
  const X = (m) => cx + m * s, Y = (m) => base - m * s, body = twist ? "#c3cbc6" : C.concrete, side = twist ? "#9dabae" : C.shade, dark = twist ? "#5d7484" : C.deep;
  const column = (m, wd, h, tip) => { // each with a sloping head and one face in shade
    for (const d of [-1, 1]) {
      const a = d * m, b = d * (m + wd);
      fill(ctx, [[X(a), base], [X(a), Y(h)], [X((a + b) / 2), Y(h + tip * 0.4)], [X(b), Y(h - tip)], [X(b), base]], body);
      const edge = Math.max(a, b); fill(ctx, [[X(edge - wd * 0.36), base], [X(edge - wd * 0.36), Y(h - (d > 0 ? tip * 0.4 : 0))], [X(edge), Y(d > 0 ? h - tip : h)], [X(edge), base]], side);
    }
  };
  for (let n = 9; n >= 0; n--) column(5.4 + n * 2.05, 2.05, 9 + 27 * Math.exp(-n * 0.4), 1.6); // the wings
  column(4.2, 1.2, 49, 1.6); column(3, 1.2, 55, 1.6); column(1.7, 1.3, 60.5, 1.8);
  ctx.fillStyle = body; ctx.fillRect(X(-1.8), Y(63), 3.6 * s, 63 * s); fill(ctx, [[X(-1.8), Y(63)], [X(0), Y(70.5)], [X(1.8), Y(63)]], body); fill(ctx, [[X(0.5), Y(63)], [X(0), Y(70.5)], [X(1.8), Y(63)]], side);
  line(ctx, X(0), Y(70), X(0), Y(74.5), dark, 1.5); line(ctx, X(-1.3), Y(73), X(1.3), Y(73), dark, 1.4);
  ctx.fillStyle = dark;
  const lancet = (m, from, to, wd) => { ctx.beginPath(); ctx.moveTo(X(m - wd / 2), Y(from)); ctx.lineTo(X(m - wd / 2), Y(to - wd)); ctx.lineTo(X(m), Y(to)); ctx.lineTo(X(m + wd / 2), Y(to - wd)); ctx.lineTo(X(m + wd / 2), Y(from)); ctx.fill(); };
  for (const m of [-2.4, 0, 2.4]) lancet(m, 47.5, m ? 53.5 : 57, 1.1); // the belfry
  for (const m of [-2.6, 0, 2.6]) lancet(m, 25, m ? 38 : 40.5, 0.7);
  ell(ctx, X(0), Y(43.8), 1.9 * s, 1.9 * s, body, false); ctx.lineWidth = 1; ctx.strokeStyle = dark; ctx.beginPath(); ctx.arc(X(0), Y(43.8), 1.7 * s, 0, 7); ctx.moveTo(X(0), Y(45)); ctx.lineTo(X(0), Y(43.8)); ctx.lineTo(X(0.9), Y(43.8)); ctx.stroke(); // the clock
  if (twist) ctx.fillStyle = LAMP; lancet(0, 11.5, 21.5, 4.2); ctx.fillStyle = body; for (const m of [-0.7, 0.7]) ctx.fillRect(X(m) - 0.7, Y(21), 1.4, 9.5 * s); // the great window, over the doors
  ctx.fillStyle = side; ctx.fillRect(X(-3), Y(10.4), 6 * s, 1.5); ctx.fillStyle = dark; lancet(0, 0, 9, 4.6);
}
// The street climbs away from the track. A point at depth k (1 at the track's edge, less up the hill), X across, h up.
const RISE = 7.05 * T;
function church(ctx, w, x0) {
  const C = look(w), cx = x0 + 22 * T, wide = CHURCH.cols * T;
  const P = (X, k, h = 0) => [cx + X * T * k, RISE + (9 * T - RISE - h * T) * k], quad = (X, k0, k1, h0, h1, color, X1 = X) => fill(ctx, [P(X, k0, h0), P(X, k1, h0), P(X1, k1, h1), P(X1, k0, h1)], color);
  ctx.save();
  hallgrimskirkja(ctx, C, cx, 7.62 * T, 3.3, w.twist);
  ctx.fillStyle = C.grass; ctx.fillRect(cx - 7 * T, 7.55 * T, 14 * T, 1.45 * T); // the lawn in front
  // Leif Erikson on his plinth, before the doors
  fill(ctx, [[cx - 5, 7.75 * T], [cx - 2.5, 7.1 * T], [cx + 2.5, 7.1 * T], [cx + 5, 7.75 * T]], C.stone); ctx.fillStyle = C.dark; ctx.fillRect(cx - 2, 6.75 * T, 4, 12); ell(ctx, cx, 6.68 * T, 2, 2.3, C.dark, false);
  // the road and its rainbow, from the church to the bottom of the screen
  const near = (12 * T - RISE) / (9 * T - RISE), kf = 0.27;
  ctx.fillStyle = C.paving; ctx.fillRect(x0, 8.7 * T, wide, 3.3 * T); fill(ctx, [P(-5.6, kf), P(5.6, kf), P(5.6, near), P(-5.6, near)], C.paving);
  ["#c98f88", "#d9b08a", "#ddcd96", "#a3bd9c", "#93b0c4", "#ab9dbd"].forEach((c, n) => fill(ctx, [P((n - 3) * 1.15, kf), P((n - 2) * 1.15, kf), P((n - 2) * 1.15, near), P((n - 3) * 1.15, near)], w.twist ? mix(c, "#2b4c66", 0.42) : c));
  // three houses up each side, then ones facing the track
  for (const d of [-1, 1]) {
    [[0.4, 0.52], [0.52, 0.68], [0.68, 0.9]].forEach(([k0, k1], n) => {
      const wall = C[WALLS[(n + (d > 0 ? 1 : 2)) % 4]], roof = C[["slate", "red", "green"][(n + (d > 0 ? 1 : 0)) % 3]];
      quad(d * 7, k0, k1, 3, 4.4, roof, d * 9); quad(d * 7, k0, k1, 0, 3, wall); quad(d * 7, k0, k1, 2.88, 3.06, C.trim);
      for (const f of [0.18, 0.62]) { const a = k0 + (k1 - k0) * f, b = a + (k1 - k0) * 0.2; quad(d * 7, a, b, 1.1, 2.1, C.trim); quad(d * 7, a + 0.006, b - 0.006, 1.18, 2.02, w.twist && (n + d) % 2 ? LAMP : C.glass); }
    });
    [[7, "rose", "slate"], [12.22, "blue", "green"], [17.5, "cream", "red"]].forEach(([a, wall, roof], n) => {
      const g = (m, h) => P(d * (a + m), 0.9, h), nth = d > 0 ? ["ochre", "cream", "blue"][n] : wall;
      fill(ctx, [g(0, 0), g(0, 3), g(2.2, 4.5), g(4.4, 3), g(4.4, 0)], C[nth]);
      ctx.fillStyle = "rgba(50,60,75,.07)"; for (let m = 0.25; m < 4.4; m += 0.25) { const [gx, gy] = g(m, 0), [, ty] = g(m, 3); ctx.fillRect(gx, ty, 1.5, gy - ty); }
      const [px, py] = g(2.2, 0), u = 0.9 * T;
      for (const m of [-1.25, 1.25]) pane(ctx, C, px + m * u - 8, py - 2.35 * u, 16, 22, w.twist && m * d * (n % 2 ? 1 : -1) > 0);
      pane(ctx, C, px - 6, py - 3.6 * u, 12, 14, false);
      ctx.fillStyle = C.trim; ctx.fillRect(px - 9, py - 1.5 * u, 18, 1.5 * u); ctx.fillStyle = C[roof]; ctx.fillRect(px - 6.5, py - 1.42 * u, 13, 1.42 * u);
      ctx.beginPath(); ctx.moveTo(...g(-0.25, 2.85)); ctx.lineTo(...g(2.2, 4.55)); ctx.lineTo(...g(4.65, 2.85)); ctx.strokeStyle = C[roof]; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = C.trim; ctx.lineWidth = 2; ctx.translate(0, 4.5); ctx.stroke(); ctx.translate(0, -4.5);
    });
  }
  // the pavement's edge, to run on
  ctx.fillStyle = C.trim; ctx.fillRect(x0, 9 * T, wide, 4.5); ctx.fillStyle = "rgba(50,60,70,.28)"; ctx.fillRect(x0, 9 * T + 4.5, wide, 2);
  ctx.restore();
}

// ---- the old harbour
function boat(ctx, C, x, y, s, hull, flip) { // a small fishing boat: a high bow, a white wheelhouse, a mast with its boom
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  line(ctx, -8, -30, -8, -84, C.timber, 2.6); line(ctx, -8, -38, -40, -58, C.timber, 2); line(ctx, -8, -82, -40, -58, C.deep, 0.8); line(ctx, -8, -82, 54, -27, C.deep, 0.8); line(ctx, 40, -20, 40, -44, C.timber, 1.8);
  fill(ctx, [[-4, -14], [-4, -44], [23, -44], [26, -14]], C.trim); fill(ctx, [[-7, -44], [-7, -48], [27, -48], [25, -44]], hull);
  ctx.fillStyle = C.glass; for (const a of [0, 8, 16]) ctx.fillRect(a, -40, 6, 8);
  ctx.beginPath(); ctx.moveTo(-54, -20); ctx.quadraticCurveTo(0, -11, 58, -29); ctx.quadraticCurveTo(50, -8, 42, 4); ctx.lineTo(-46, 4); ctx.quadraticCurveTo(-54, -6, -54, -20); ctx.fillStyle = hull; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-54, -20); ctx.quadraticCurveTo(0, -11, 58, -29); ctx.strokeStyle = C.trim; ctx.lineWidth = 3; ctx.stroke();
  for (const a of [-40, -24]) ell(ctx, a, -8, 3.4, 4.4, C.dark, false); // tyres along its side
  ctx.restore();
}
function harbour(ctx, w, x0, now) {
  const C = look(w), bob = (n) => Math.sin(now / 900 + n * 2) * 1.2, wide = HARBOUR.cols * T;
  ctx.save();
  boat(ctx, C, x0 + 4 * T, 8.85 * T + bob(0), 1, C.slate, 1); boat(ctx, C, x0 + 17 * T, 8.85 * T + bob(1), 1.12, C.red, 1); boat(ctx, C, x0 + 28.6 * T, 8.85 * T + bob(2), 1.05, C.green, -1); boat(ctx, C, x0 + 41 * T, 8.85 * T + bob(3), 0.95, C.slate, 1);
  // under the wharf: dark water between the piles
  ctx.fillStyle = mix(C.sea, "#2b4c66", 0.35); ctx.fillRect(x0, 9 * T, 20 * T, 3 * T); ctx.fillRect(x0 + 23 * T, 9 * T, 21 * T, 3 * T);
  ctx.fillStyle = C.sea; ctx.fillRect(x0, 11.55 * T, wide, 0.45 * T);
  ctx.fillStyle = "rgba(255,255,255,.35)"; for (let k = 0; k < 11; k++) ctx.fillRect(x0 + (1 + k * 4) * T + Math.sin(now / 900 + k) * 6, 11.7 * T, 20, 1.6);
  // a skiff in the gap, its nets heaped up to bounce off
  const x = x0 + 20 * T, y = ROWS * T - 22 + bob(4) * 0.5;
  fill(ctx, [[x + 1, y + 2], [x + 95, y - 3], [x + 86, y + 20], [x + 11, y + 20]], C.trim); fill(ctx, [[x + 3, y + 7], [x + 93, y + 3], [x + 86, y + 20], [x + 11, y + 20]], C.red);
  ctx.fillStyle = "#5f8a80"; ctx.beginPath(); ctx.moveTo(x + 9, y + 4); ctx.quadraticCurveTo(x + 14, y - 4, x + 32, y - 2); ctx.quadraticCurveTo(x + 50, y - 7, x + 66, y - 2); ctx.quadraticCurveTo(x + 84, y - 4, x + 88, y + 3); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1; ctx.beginPath(); for (let a = 14; a < 82; a += 8) { ctx.moveTo(x + a, y + 3); ctx.lineTo(x + a + 6, y - 2); ctx.moveTo(x + a + 6, y + 3); ctx.lineTo(x + a, y - 2); } ctx.stroke();
  for (const a of [20, 44, 70]) ell(ctx, x + a, y - 1, 4, 3.4, "#dd8d57", false);
  ctx.restore();
}

// ---- the shore
function sunVoyager(ctx, cx, base, twist) { // Solfar: a ship's bones in steel, its prow and stern swept up, on a round granite base
  const M = 11.5, X = (m) => cx + m * M, Y = (m) => base - m * M, steel = twist ? "#c9d6d8" : "#73838f", back = twist ? "#8ba1aa" : "#9caab3";
  ctx.lineCap = "round";
  const tube = (color, wd, x, y, ...c) => { ctx.beginPath(); ctx.moveTo(X(x), Y(y)); for (let k = 0; k < c.length; k += 6) ctx.bezierCurveTo(X(c[k]), Y(c[k + 1]), X(c[k + 2]), Y(c[k + 3]), X(c[k + 4]), Y(c[k + 5])); ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.stroke(); };
  const keel = (m) => 1.5 + 0.022 * m * m;
  for (const m of [-5, -2.2, 0.6, 3.4]) { line(ctx, X(m), Y(keel(m)), X(m - 0.9), base, steel, 2.4); line(ctx, X(m), Y(keel(m)), X(m + 0.9), base, steel, 2.4); } // its legs
  for (const m of [-5.6, -3.6, -1.6, 0.4, 2.4, 4.4]) tube(back, 3, m, keel(m), m + 1.8, keel(m) + 0.3, m + 2.2, keel(m) + 2, m + 1.5, keel(m) + 3.8); // the far ribs
  tube(back, 3, -8.6, 5.2, -5, 2.6, 4, 2.9, 10.2, 7); // the far gunwale
  for (const [m, h] of [[-4.4, 8], [-2.6, 9.2], [-0.8, 8.4]]) tube(steel, 3.4, m, keel(m), m + 0.1, h * 0.45, m - 0.1, h * 0.75, m - 0.7, h); // three tall masts
  tube(steel, 5, -9.2, 5.8, -7.4, 1.6, -3, 1.4, 0, 1.5, 4, 1.6, 8, 3, 10.8, 8.2); // the keel, up to the prow
  tube(steel, 3.4, -9.2, 5.8, -6, 2, 4, 2.2, 10.2, 7); // the near gunwale
  for (const m of [-6, -4, -2, 0, 2, 4]) tube(steel, 3.8, m, keel(m), m - 1.9, keel(m) + 0.5, m - 2.2, keel(m) + 2.2, m - 1.2, keel(m) + 4.2); // the near ribs, curving in
  ctx.lineCap = "butt";
}
function shore(ctx, w, x0) {
  const C = look(w), base = 9 * T, wide = SHORE.cols * T, cx = x0 + 23 * T;
  ctx.save();
  ell(ctx, cx, base, 5 * T, 9, C.concrete, false); ell(ctx, cx, base - 1.5, 4.8 * T, 7, C.trim, false);
  sunVoyager(ctx, cx, base - 4, w.twist);
  // the path, on a bank of dark boulders
  ctx.fillStyle = mix(C.stone, C.dark, 0.45); ctx.fillRect(x0, base, wide, 3 * T);
  for (let r = 2; r >= 0; r--) for (let k = 0; k < wide / 40; k++) { const n = k * 7 + r * 131; ell(ctx, Math.min(x0 + wide - 24, Math.max(x0 + 24, x0 + k * 40 + (r % 2) * 20 + 10 + hash(n) * 8)), base + 32 + r * 25, 23, 14 + hash(n * 3) * 3, mix(C.stone, C.dark, 0.1 + hash(n * 5) * 0.28), false); }
  ctx.fillStyle = C.paving; ctx.fillRect(x0, base, wide, 16); ctx.fillStyle = C.joint; for (let a = 0; a < wide; a += 48) ctx.fillRect(x0 + a, base + 4, 1.5, 12);
  ctx.fillStyle = C.trim; ctx.fillRect(x0, base, wide, 4.5); ctx.fillStyle = "rgba(50,60,70,.25)"; ctx.fillRect(x0, base + 15, wide, 2.5);
  ctx.restore();
}

// ---- tiles
function posts(ctx, w, c, r, x, color, wide) { // a platform's legs, one at each end
  for (const [side, px] of [[-1, x + 4], [1, x + T - 4]]) if (tile(w, c + side, r) !== "=") {
    let g = r + 1; while (g < ROWS && tile(w, c, g) !== "#") g++;
    if (g < ROWS) { line(ctx, px, r * T + 6, px, g * T, color, wide); line(ctx, px, r * T + 24, px - side * 13, r * T + 9, color, wide * 0.7); }
  }
}
function tinRoof(ctx, w, c, r, x, y) { // a porch roof of corrugated iron on white posts
  const C = look(w); posts(ctx, w, c, r, x, C.trim, 3.5);
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + T, y); ctx.lineTo(x + T, y + 9); for (let k = 3; k >= 0; k--) { ctx.quadraticCurveTo(x + k * 8 + 6, y + 13, x + k * 8 + 4, y + 9); ctx.quadraticCurveTo(x + k * 8 + 2, y + 6, x + k * 8, y + 9); } ctx.fill();
  ctx.fillStyle = "rgba(30,35,50,.18)"; for (let k = 0; k < 4; k++) ctx.fillRect(x + k * 8 + 1, y + 3, 2, 5);
  ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(x, y, T, 3);
}
function rack(ctx, w, c, r, x, y) { // a hjallur: poles with split fish hung in pairs to dry
  const C = look(w); posts(ctx, w, c, r, x, C.timber, 4);
  for (const a of [5, 19]) for (const d of [0, 6]) { ctx.beginPath(); ctx.moveTo(x + a + d + 2.5, y + 7); ctx.quadraticCurveTo(x + a + d - 1, y + 17, x + a + d + 1.5, y + 23); ctx.lineTo(x + a + d + 4, y + 23); ctx.quadraticCurveTo(x + a + d + 6, y + 16, x + a + d + 2.5, y + 7); ctx.fillStyle = mix(C.ochre, C.timber, d ? 0.15 : 0.45); ctx.fill(); }
  ctx.fillStyle = C.timber; ctx.fillRect(x, y, T, 8); ctx.fillStyle = C.ochre; ctx.fillRect(x, y, T, 3);
}
function wharf(ctx, w, x, r, lc) {
  const C = look(w), y = r * T, dark = mix(C.timber, C.dark, 0.55);
  ctx.fillStyle = dark; if (lc % 2 === 0) ctx.fillRect(x + 11, y, 10, T); if (r === 10) ctx.fillRect(x, y + 4, T, 6);
  if (r !== 9) return;
  ctx.fillStyle = C.timber; ctx.fillRect(x, y, T, 14); ctx.fillStyle = dark; ctx.fillRect(x, y + 12, T, 3); ctx.fillRect(x + 15, y + 4, 1.5, 8); ctx.fillRect(x + 30.5, y + 4, 1.5, 8);
  ctx.fillStyle = w.twist ? "#c9c2b0" : "#dccdb6"; ctx.fillRect(x, y, T, 4);
}
function basalt(ctx, w, x, y, lc) { // a low wall of basalt columns, each its own height
  const C = look(w);
  for (let k = 0; k < 3; k++) { const a = x + k * 10.67, h = k * 5 + lc * 3; ctx.fillStyle = mix(C.stone, C.dark, 0.15 + hash(h) * 0.3); ctx.fillRect(a, y, 10.67, T); ctx.fillStyle = "rgba(20,28,40,.22)"; ctx.fillRect(a + 8.5, y, 2.2, T); ctx.fillStyle = "rgba(20,28,40,.18)"; ctx.fillRect(a, y + 9 + hash(h * 3) * 16, 8.5, 1.5); }
  ctx.fillStyle = C.trim; ctx.fillRect(x, y, T, 4);
}
function chimney(ctx, w, x, y) { // white concrete, a dark cap, two pots
  const C = look(w); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const a of [8, 18]) poly(ctx, [[x + a, y + 6], [x + a, y], [x + a + 6, y], [x + a + 6, y + 6]], C.rose);
  poly(ctx, [[x + 5, y + T], [x + 5, y + 9], [x + 27, y + 9], [x + 27, y + T]], C.cream); poly(ctx, [[x + 3, y + 10], [x + 3, y + 5], [x + 29, y + 5], [x + 29, y + 10]], C.slate);
}
function tub(ctx, w, x, y) { // an insulated fish tub, ice to the brim
  const C = look(w), blue = w.twist ? "#6d90a8" : "#7ea6bd"; ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [a, b, r] of [[9, 7, 5], [17, 5, 6], [24, 7, 5]]) ell(ctx, x + a, y + b, r, r * 0.8, C.snow);
  poly(ctx, [[x + 3, y + 28], [x + 1, y + 7], [x + 31, y + 7], [x + 29, y + 28]], blue); poly(ctx, [[x, y + 11], [x, y + 6], [x + 32, y + 6], [x + 32, y + 11]], blue);
  for (const a of [5, 21]) poly(ctx, [[x + a, y + 27], [x + a + 6, y + 27], [x + a + 6, y + T], [x + a, y + T]], blue);
  line(ctx, x + 11, y + 14, x + 11, y + 25, "rgba(30,50,70,.3)", 1.5); line(ctx, x + 21, y + 14, x + 21, y + 25, "rgba(30,50,70,.3)", 1.5);
}
function cairn(ctx, w, x, y) { // a varda: stones stacked to mark the way
  const C = look(w); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  for (const [a, b, rx, ry, f] of [[9, 27, 9, 5.5, 0.1], [23, 27, 9, 5.5, 0], [16, 19, 11, 5, 0.12], [15, 11, 8, 4.5, 0], [17, 4, 5, 4, 0.1]]) ell(ctx, x + a, y + b, rx, ry, mix(C.stone, C.dark, f));
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  if (ch === "=") return (on(HARBOUR, lc) ? rack : tinRoof)(ctx, w, c, r, x, y);
  if (ch === "B") return (on(HARBOUR, lc) ? tub : on(SHORE, lc) ? cairn : chimney)(ctx, w, x, y);
  if (ch !== "#") return;
  if (on(HARBOUR, lc)) wharf(ctx, w, x, r, lc);
  else if (on(SHORE, lc) && r === 8) basalt(ctx, w, x, y, lc);
}

export const REYKJAVIK = {
  ...rows,
  decos: [...TOWN, ...rows.decos],
  id: "reykjavik",
  blurb: "tin roofs, Hallgrimskirkja and the northern lights",
  cover: "church", // the landmark the home screen shows
  twist: "🌌 Night falls: the northern lights are out!", // what the race says when lap 2 begins
  stars: 32,
  fish: 3300,
  powers: {
    sits: ["Snowmobile", "🛷", "Hop on a snowmobile: it revs, then rams the cat just ahead."],
    milk: ["Hot Cocoa", "🍫", "A 1.5 s trail of spilled hot cocoa and cream that slows the cats behind."],
    pigeon: ["Puffin", "🐧", "A puffin flies you over everything for 2 s."],
    catnip: ["Geyser Steam", "⛲", "A geyser that shoots up hot steam and makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, FAR), tw = w.twist, C = look(w);
      if (tw) { g.addColorStop(0, "#274560"); g.addColorStop(0.55, "#4f7d8c"); g.addColorStop(1, "#9bbdb4"); }
      else { g.addColorStop(0, "#a9c9dc"); g.addColorStop(0.6, "#d7e4e6"); g.addColorStop(1, "#f5e9d8"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      if (tw) {
        ctx.fillStyle = "rgba(240,248,240,.6)"; for (let k = 0; k < 26; k++) { const x = (((hash(k * 3) * (viewW + 40) - camX * 0.02) % (viewW + 40)) + viewW + 40) % (viewW + 40) - 20; ctx.fillRect(x, viewTop + hash(k * 7) * 5 * T, 1.8, 1.8); }
        aurora(ctx, viewW, now);
      } else {
        ell(ctx, viewW * 0.8, 3.2 * T, 23, 23, "rgba(255,247,222,.9)", false); // a low northern sun
        for (let k = 0; k < 3; k++) { const span = viewW + 460, x = (((k * 0.37 + 0.12) * span + now * 0.003 - camX * 0.04) % span + span) % span - 230; ell(ctx, x, (0.7 + k * 1.1) * T, 105 - k * 15, 5, "rgba(255,255,255,.5)", false); ell(ctx, x - 30, (0.7 + k * 1.1) * T - 5, 50, 5, "rgba(255,255,255,.45)", false); }
      }
      // Esja and the bay lie behind the town, but not up the hill behind the church. The roofs thin out at the harbour and the shore.
      const from = (d) => Math.abs((((camX + viewW / 2 - (d.c + d.cols / 2) * T) % w.W) + w.W * 1.5) % w.W - w.W / 2) / T; // tiles to its middle, the short way round
      const clear = (d) => Math.max(0, Math.min(1, (from(d) - 16) / 14));
      ctx.globalAlpha = clear(CHURCH); if (ctx.globalAlpha > 0) esja(ctx, C, camX, viewW);
      ctx.globalAlpha = 1; ctx.fillStyle = C.sea; ctx.fillRect(0, FAR, viewW, 12 * T - FAR);
      ctx.fillStyle = "rgba(255,255,255,.3)"; for (let k = 0; k < 8; k++) ctx.fillRect((((hash(k) * (viewW + 60) - camX * 0.12 + now / 120) % (viewW + 60)) + viewW + 60) % (viewW + 60) - 40, FAR + 5 + (k % 3) * 5, 18, 1.5);
      ctx.globalAlpha = Math.min(clear(HARBOUR), clear(SHORE));
      if (ctx.globalAlpha > 0) { roofs(ctx, camX, viewW, 0.12, 62, 26, C.far); roofs(ctx, camX, viewW, 0.22, 84, 12, C.near); }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "house") house(ctx, w, d, x0);
      if (d.kind === "garden") garden(ctx, w, x0, d.cols * T);
      if (d.kind === "church") church(ctx, w, x0);
      if (d.kind === "harbour") harbour(ctx, w, x0, now);
      if (d.kind === "shore") shore(ctx, w, x0);
    },
    tile: drawTile,
    column() {}, // everything is drawn whole, or as a tile
    // Power-up reskins: the same rules, Reykjavik's look and sound.
    ents: {
      milk(ctx, e) { // spilled cocoa, a swirl of cream melting in it
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.8, "#6f452f", false); ell(ctx, e.x + 8, e.y + 3, 6, 1.4, "#a5714f", false);
        ell(ctx, e.x + 17, e.y + 1.5, 7, 3, "#fff6e6", false); ell(ctx, e.x + 17, e.y - 1, 4.2, 2.4, "#fffdf7", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // a geyser: a hot blue pool, a jet of water shooting straight up, steam billowing off its top
        const foot = e.y + CAT_H / 2, R = e.rad, top = foot - R * (1 + 0.1 * Math.sin(now / 260)), a = Math.min(1, e.ttl * 0.7);
        ctx.save();
        ctx.globalAlpha = a * 0.2; ell(ctx, e.x, e.y, R * 0.95, R * 0.6, "#d9f3f6", false);
        for (let k = 0; k < 14; k++) { // steam, rolling up and out from the head of the jet
          const p = (now / 2400 + k / 14) % 1, d = (k % 3) - 1;
          ctx.globalAlpha = a * 0.8 * (1 - p) * Math.min(1, p * 6); ell(ctx, e.x + d * (4 + p * R * 0.55), top + 20 - p * R * 0.42 + (k % 4) * 5, 13 + p * 20, 11 + p * 15, k % 4 ? "#ffffff" : "#cfe9ef", false);
        }
        ctx.globalAlpha = a; ell(ctx, e.x, foot, R * 0.6, 6, "#c9b79c", false); ell(ctx, e.x, foot, R * 0.52, 4.4, "#4fb3c4", false); ell(ctx, e.x, foot, R * 0.28, 2.4, "#a5e4ea", false);
        const jet = (wide, neck, color) => { ctx.beginPath(); ctx.moveTo(e.x - wide, foot); ctx.quadraticCurveTo(e.x - neck * 0.4, foot - 26, e.x - neck, top + 12); ctx.quadraticCurveTo(e.x, top - 10, e.x + neck, top + 12); ctx.quadraticCurveTo(e.x + neck * 0.4, foot - 26, e.x + wide, foot); ctx.fillStyle = color; ctx.fill(); };
        ctx.globalAlpha = a * 0.9; jet(18, 12, "#a9dfe9"); jet(8, 6, "#ffffff");
        for (let k = 0; k < 14; k++) { // drops thrown off it, falling back
          const p = (now / 1000 + hash(k)) % 1, d = k % 2 ? 1 : -1;
          ctx.globalAlpha = a * Math.min(1, p * 5); ell(ctx, e.x + d * (8 + p * R * (0.25 + hash(k * 5) * 0.4)), top + 14 - Math.sin(p * 2.4) * 16 + p * p * (foot - top - 16), 1.9, 2.8, "#6cc0d2", false);
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a snowmobile: a rubber track at the back, a red cowl and windscreen, one long ski in front
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-35, -11.5, 42, 11.5, 5.7); ctx.fillStyle = "#3a3f4b"; ctx.fill(); ctx.stroke();
      for (let k = 0; k < 7; k++) { const a = -31 + ((k * 5.6 + run * 4) % 39 + 39) % 39 * 0.9; ctx.fillStyle = "#8b93a0"; ctx.fillRect(a, -2.6, 2.4, 2.6); }
      for (const a of [-27, -14, -1]) ell(ctx, a, -5.6, 3, 3, "#aeb6c2");
      line(ctx, 22, -12, 27, -3, "#6c7480", 3); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; // the ski and its strut
      ctx.beginPath(); ctx.moveTo(10, -3.4); ctx.lineTo(38, -3.4); ctx.quadraticCurveTo(45, -4, 46, -11); ctx.lineTo(48.5, -10.5); ctx.quadraticCurveTo(48, -0.4, 38, -0.2); ctx.lineTo(10, -0.2); ctx.closePath(); ctx.fillStyle = "#f3f5f7"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(30, -18); ctx.lineTo(25, -35); ctx.quadraticCurveTo(34, -31, 38, -16); ctx.closePath(); ctx.fillStyle = "rgba(190,228,240,.8)"; ctx.fill(); ctx.stroke(); // the windscreen
      ctx.beginPath(); ctx.moveTo(-40, -19); ctx.lineTo(-12, -16); ctx.lineTo(12, -15); ctx.quadraticCurveTo(22, -19.5, 31, -19); ctx.quadraticCurveTo(41, -17, 43, -9.5); ctx.lineTo(14, -8.5); ctx.lineTo(-34, -10); ctx.closePath(); ctx.fillStyle = "#d9534a"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-34, -20.5, 30, 5, 2.5); ctx.fillStyle = "#3a3f4b"; ctx.fill(); ctx.stroke(); // the seat
      line(ctx, -10, -12.3, 34, -13.2, "#fff4e0", 2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ell(ctx, 38, -14, 2.6, 2.3, "#fff2a8");
    },
    fly(ctx, x, y, t) { // a puffin: black back, white front and cheeks, the big striped bill, short wings beating fast
      const f = Math.sin(t * 20), BLACK = "#333947", ORANGE = "#ee7d32";
      ctx.save(); ctx.translate(x, y - 2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(6, -18 - f * 10, -4, -24 - f * 12); ctx.quadraticCurveTo(-8, -14 - f * 5, -6, -3); ctx.closePath(); ctx.fillStyle = "#4b5263"; ctx.fill(); ctx.stroke(); // the far wing
      for (const a of [-7, 2]) { line(ctx, a, 6, a - 1, 12, ORANGE, 2.4); ctx.strokeStyle = OUT; ctx.lineWidth = 1; poly(ctx, [[a - 1, 10.5], [a - 5, 15], [a + 4, 15]], ORANGE); }
      ctx.lineWidth = 1.3; poly(ctx, [[-13, -4], [-24, -4], [-22, 3], [-11, 5]], BLACK);
      ctx.beginPath(); ctx.ellipse(-1, 0, 16, 9.5, -0.12, 0, 7); ctx.fillStyle = "#fffdf6"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16.5, 1.5); ctx.quadraticCurveTo(-13, -11, 3, -11.5); ctx.lineTo(14, -7); ctx.quadraticCurveTo(8, 0, -2, 0); ctx.quadraticCurveTo(-10, 0, -16.5, 1.5); ctx.closePath(); ctx.fillStyle = BLACK; ctx.fill(); ctx.stroke();
      ell(ctx, 14, -10, 9.5, 9.2, BLACK); ell(ctx, 16.2, -9, 6.8, 6.6, "#fffdf6", false); // the head, its pale cheek
      ctx.beginPath(); ctx.moveTo(21, -16); ctx.quadraticCurveTo(33, -15, 35, -6); ctx.quadraticCurveTo(28, -3, 21, -3.5); ctx.closePath(); ctx.fillStyle = ORANGE; ctx.fill(); // the bill: slate, a yellow line, orange
      ctx.beginPath(); ctx.moveTo(21, -16); ctx.lineTo(25.5, -15.2); ctx.quadraticCurveTo(27.5, -9, 25.5, -3.4); ctx.lineTo(21, -3.5); ctx.closePath(); ctx.fillStyle = "#62748c"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(25.8, -15); ctx.quadraticCurveTo(27.8, -9, 25.8, -3.6); ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(21, -16); ctx.quadraticCurveTo(33, -15, 35, -6); ctx.quadraticCurveTo(28, -3, 21, -3.5); ctx.closePath(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.stroke();
      fill(ctx, [[13.5, -10], [17, -14.5], [20, -10], [17, -8]], ORANGE); ell(ctx, 16.8, -10.8, 1.7, 1.8, OUT, false); // its eye
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(-1, -19 - f * 12, -16, -22 - f * 17); ctx.quadraticCurveTo(-19, -10 - f * 8, -9, -2); ctx.closePath(); ctx.fillStyle = BLACK; ctx.fill(); ctx.stroke(); // the near wing
      ctx.restore();
    },
    fx: {
      milk: ["#6f452f", "#a5714f", "#fff6e6"],
      catnip: ["#ffffff", "#bfe9f0", "#6cc0d2"],
      catnipShape: "dot",
      pigeon: ["#333947", "#ffffff", "#ee7d32"],
      sits: "VROOM!",
    },
    sounds: { sits: "rev", slow: "slurp" },
  },
};
