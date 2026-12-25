// Cairo: flat sand-coloured rooftops with a pigeon loft, the arcades of Khan el-Khalili, boats moored on the Nile, the
// Cairo Tower behind the Corniche, and the pyramids and the Sphinx beside a sandy road. Lap 1 is a clear late
// afternoon; from lap 2 a thin dust haze under a dusty rose sky. A map is its track plus its look (theme) and its power-up reskins
// (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Cairo",
  // The start: flat rooftops with their satellite dishes
  seg(sky(5) + `
............???...............
..........========............
..............................
........................B.....
##############################
##############################
##############################`, "start"),

  seg(sky(3) + `
.................??...........
..............=======.........
..............................
...=======....................
..............................
.........................B....
############..################
############..################
############..################`),

  // Khan el-Khalili: the bazaar's arcades at street level, a cloth on poles over the lane, the old gate to climb
  seg(sky(4, 40) + `
................fff..........??.........
...............======.....########......
........??................########......
.....#########........############......
.....#########........############......
########################################
########################################
########################################`, "khan"),

  // A pigeon loft on the roofs: a timber gallery, and the loft's own roof above it
  seg(sky(2, 36) + `
..............fff...................
............EEEEEEE.................
....................................
..........??........................
.........EEEEEEEEEEEEE..............
....................................
............................B.......
####...#############################
####...#############################
####...#############################`, "loft"),

  // The Nile: moored feluccas and a houseboat between two stone quays
  seg(sky(3, 48) + `
............................??..................
..........................======................
................................................
...........??...........................?.......
........................#########...............
........................#########...............
####..############...##############..###########
####..############...##############..###########
####..############...##############..###########`, "nile"),

  // The Corniche: a riverside promenade, the Cairo Tower behind it
  seg(sky(5, 36) + `
......??............................
....=======..............=======....
....................................
.............B...................B..
####################################
####################################
####################################`, "tower"),

  seg(sky(5) + `
...............??.............
............=======...........
..............................
...B................##########
#########...##################
#########...##################
#########...##################`),

  // Giza: a sandy road past the pyramids and the Sphinx, a ruined temple wall to climb
  seg(sky(5, 48) + `
.....??.................................fff.....
...======.......................................
........................................####....
.............B........................########..
################################################
################################################
################################################`, "giza"),

  seg(sky(5) + `
.................???..........
..............=======.........
..............................
#########................B....
#########...##################
#########...##################
#########...##################`),

  seg(sky(3) + `
...................??.........
.................======.......
..............................
.......======.................
..............................
.....B........................
#############...##############
#############...##############
#############...##############`),

);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const KHAN = at("khan"), NILE = at("nile"), TOWER = at("tower"), GIZA = at("giza");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const isQuay = (lc) => lc < NILE.c + 4 || lc >= NILE.c + 46; // the Nile's stone banks; the boats lie between them

// ---- sky: a clear late afternoon; from lap 2 the dust haze
function skyline(ctx, camX, viewW, para, step, base, color, minarets) { // Cairo is low and flat-roofed
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 35 + hash(k * 7 + step) * 60, x = k * step - off, wd = step * (0.75 + hash(k) * 0.3);
    ctx.fillRect(x, base - h, wd, h + 400);
    if (hash(k * 3) > 0.5) ctx.fillRect(x + wd * 0.2, base - h - 9, wd * 0.3, 10); // a stair head
    if (minarets && ((k % 12) + 12) % 12 === 5) minaret(ctx, x + wd * 0.6, base - h);
  }
}
function minaret(ctx, x, y) { // Mamluk: a square shaft, an octagonal one, a balcony under each stage, an open pavilion, a pear-shaped finial
  ctx.save(); ctx.translate(x, y); ctx.scale(0.75, 0.75); ctx.translate(-x, -y);
  ctx.fillRect(x - 7, y - 34, 14, 36); ctx.fillRect(x - 9, y - 37, 18, 4);
  ctx.fillRect(x - 5, y - 64, 10, 28); ctx.fillRect(x - 7.5, y - 67, 15, 4);
  for (const dx of [-4, -0.8, 2.4]) ctx.fillRect(x + dx, y - 79, 1.6, 13); // the pavilion's columns
  ctx.fillRect(x - 5.5, y - 81, 11, 3);
  ctx.beginPath(); ctx.moveTo(x - 2, y - 81); ctx.quadraticCurveTo(x - 6.5, y - 89, x, y - 98); ctx.quadraticCurveTo(x + 6.5, y - 89, x + 2, y - 81); ctx.fill();
  ctx.fillRect(x - 0.6, y - 104, 1.2, 8);
  ctx.restore();
}
function dust(ctx, viewW, viewTop, now) { // long thin veils of dust drifting by, behind the track
  for (let k = 0; k < 7; k++) {
    const wd = 260 + hash(k * 3) * 240, span = viewW + wd * 2, x = ((hash(k) * span + now * 0.02 * (1 + hash(k * 5))) % span) - wd;
    ell(ctx, x, viewTop + (3 + k * 1.25) * T, wd / 2, 7 + hash(k * 7) * 9, "rgba(255,240,205,.2)", false);
  }
}

// ---- landmarks, drawn behind the tiles
function pointed(ctx, cx, base, hw, h) { // a pointed Cairene arch, as a path
  const spring = base - h + hw * 1.1;
  ctx.beginPath(); ctx.moveTo(cx - hw, base); ctx.lineTo(cx - hw, spring); ctx.quadraticCurveTo(cx - hw, spring - hw * 0.75, cx, base - h);
  ctx.quadraticCurveTo(cx + hw, spring - hw * 0.75, cx + hw, spring); ctx.lineTo(cx + hw, base); ctx.closePath();
}
function lantern(ctx, x, y) { // a brass lantern on its chain
  line(ctx, x, y, x, y + 6, "#5b4636", 1);
  ctx.fillStyle = "#a9782f"; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + 5, y + 10); ctx.lineTo(x + 3, y + 19); ctx.lineTo(x - 3, y + 19); ctx.lineTo(x - 5, y + 10); ctx.fill();
  ctx.fillStyle = "#ffdf94"; ctx.fillRect(x - 2.5, y + 10, 5, 6);
}
const STONE = "#e3cfa6", STONE2 = "#cfb282", EDGE = "#7d6147", DARK = "#4d3c3a";
function arcade(ctx, x, wd, bays, goods) { // a row of shops under pointed arches, two tiles high: its roof is the track
  const top = 7 * T, base = 9 * T, bay = wd / bays;
  ctx.fillStyle = STONE; ctx.fillRect(x, top, wd, 2 * T);
  ctx.fillStyle = STONE2; for (let y = top + 14; y < base; y += 16) ctx.fillRect(x, y, wd, 8); // striped courses
  for (let k = 0; k < bays; k++) {
    const cx = x + (k + 0.5) * bay, hw = bay * 0.36;
    pointed(ctx, cx, base, hw, 50); ctx.fillStyle = DARK; ctx.fill(); ctx.strokeStyle = STONE; ctx.lineWidth = 3; ctx.stroke();
    if (goods) for (const [dx, col] of [[-0.55, "#b5573f"], [0, "#c9973f"], [0.55, "#6f8a5a"]]) { // sacks of spice, heaped
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + dx * hw, base - 9, 6, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#c8b48e"; ctx.fillRect(cx + dx * hw - 6.5, base - 10, 13, 10);
    }
    lantern(ctx, cx, base - 46);
  }
  ctx.fillStyle = EDGE; ctx.fillRect(x, top, wd, 6); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, top, wd, 1.5);
}
function khan(ctx, x0) { // Khan el-Khalili: arcades of shops, and one of the old bazaar's stone gates
  arcade(ctx, x0 + 5 * T, 9 * T, 3, true);
  arcade(ctx, x0 + 22 * T, 4 * T, 1, false);
  const x = x0 + 26 * T, wd = 8 * T, top = 5 * T, base = 9 * T, cx = x + wd / 2;
  ctx.fillStyle = STONE; ctx.fillRect(x, top, wd, 4 * T);
  ctx.fillStyle = STONE2; for (let y = top + 30; y < base; y += 16) ctx.fillRect(x, y, wd, 8);
  ctx.fillStyle = STONE; ctx.fillRect(cx - 58, top + 12, 116, 4 * T - 12); // the portal's frame
  ctx.strokeStyle = "#a98a5e"; ctx.lineWidth = 2; ctx.strokeRect(cx - 58, top + 12, 116, 4 * T - 12);
  pointed(ctx, cx, base, 38, 98); ctx.fillStyle = "#b5573f"; ctx.fill();
  pointed(ctx, cx, base, 32, 90); ctx.fillStyle = DARK; ctx.fill();
  for (const s of [-1, 1]) { // carved roundels, and mashrabiya windows either side
    ell(ctx, cx + s * 45, top + 27, 7, 7, "#a98a5e", false); ell(ctx, cx + s * 45, top + 27, 3, 3, STONE, false);
    const wx = cx + s * 92 - 13; ctx.fillStyle = "#6e4a30"; ctx.fillRect(wx, top + 34, 26, 34); ctx.fillRect(wx - 3, top + 66, 32, 5);
    ctx.strokeStyle = "#a87c50"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 5; k < 26; k += 5) { ctx.moveTo(wx + k, top + 36); ctx.lineTo(wx + k, top + 65); } for (let k = 40; k < 66; k += 6) { ctx.moveTo(wx + 1, top + k); ctx.lineTo(wx + 25, top + k); } ctx.stroke();
  }
  lantern(ctx, cx, top + 38); lantern(ctx, cx - 17, top + 56); lantern(ctx, cx + 17, top + 56);
  ctx.fillStyle = EDGE; ctx.fillRect(x, top, wd, 6); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, top, wd, 1.5);
}
function loft(ctx, x0) { // a pigeon loft: a slatted timber house on stilts, rows of pigeon holes, a gallery round it
  const X = (c) => x0 + c * T, base = 9 * T, wood = "#8f6a48";
  for (const c of [9.3, 13, 17.9, 21.6]) line(ctx, X(c), 6 * T, X(c), base, wood, 6);
  for (const [a, b] of [[9.3, 13], [17.9, 21.6]]) { line(ctx, X(a), 6.3 * T, X(b), base - 6, wood, 2.5); line(ctx, X(b), 6.3 * T, X(a), base - 6, wood, 2.5); }
  ctx.fillStyle = "#b08d66"; ctx.fillRect(X(12.4), 3 * T, 6.2 * T, 3 * T);
  ctx.fillStyle = "rgba(70,45,25,.18)"; for (let y = 3 * T + 12; y < 6 * T; y += 9) ctx.fillRect(X(12.4), y, 6.2 * T, 2);
  ctx.fillStyle = DARK;
  for (const r of [0, 1]) for (let k = 0; k < 5; k++) { const hx = X(13.1) + k * 1.2 * T, hy = 3.75 * T + r * 1.05 * T; ctx.beginPath(); ctx.arc(hx, hy, 7, Math.PI, 0); ctx.fillRect(hx - 7, hy, 14, 9); ctx.fill(); ctx.fillStyle = wood; ctx.fillRect(hx - 9, hy + 9, 18, 3); ctx.fillStyle = DARK; }
  for (const [px, py, s] of [[13.1, 3.75, 1], [16.7, 4.8, -1]]) { // two pigeons at home
    const bx = X(px), by = py * T + 4; ell(ctx, bx, by, 6, 3.6, "#e6e2dc", false); ell(ctx, bx + 5 * s, by - 4, 2.6, 2.6, "#cfcac4", false);
  }
}
const WATER = "#5b93a8";
function felucca(ctx, x, wd) { // a felucca, bow to the right: a low hull, a short mast forward, one tall lateen sail on a long slanting yard
  const deck = 9 * T, mast = x + wd * 0.66;
  line(ctx, mast, deck, mast, 3.1 * T, "#7a5638", 5);
  ctx.beginPath(); ctx.moveTo(x + wd - 16, 7.9 * T); // the sail: tack at the bow, peak high aft of the mast, clew astern
  ctx.quadraticCurveTo(x + wd * 0.62, 3.6 * T, x + wd * 0.42, -0.5 * T);
  ctx.quadraticCurveTo(x + wd * 0.2, 3.8 * T, x + wd * 0.12, 7.5 * T);
  ctx.quadraticCurveTo(x + wd * 0.5, 8.3 * T, x + wd - 16, 7.9 * T);
  ctx.fillStyle = "#e6d8bd"; ctx.fill(); ctx.strokeStyle = "#a8926f"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = "rgba(140,115,80,.3)"; ctx.beginPath(); // its seams
  for (const f of [0.26, 0.42, 0.58, 0.74]) { ctx.moveTo(x + wd * (0.42 - 0.02 * f), 0.3 * T + f * 12); ctx.quadraticCurveTo(x + wd * (0.14 + f * 0.62), 4.4 * T, x + wd * (0.02 + f), 7.9 * T); }
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + wd - 10, 8.2 * T); ctx.quadraticCurveTo(x + wd * 0.625, 3.6 * T, x + wd * 0.415, -0.65 * T); ctx.strokeStyle = "#7a5638"; ctx.lineWidth = 4; ctx.stroke(); // the yard
  line(ctx, x + wd * 0.12, 7.5 * T, x + 8, deck, "#8c7a5e", 1.2); // the sheet
  hull(ctx, x, wd, "#efe6d2", "#3f7890");
}
function hull(ctx, x, wd, color, stripe) { // straight along the deck, curving in under the bow and stern
  const y = 9 * T;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + wd, y); ctx.quadraticCurveTo(x + wd - 4, y + 34, x + wd - 34, y + 58); ctx.lineTo(x + 22, y + 58); ctx.quadraticCurveTo(x + 3, y + 36, x, y);
  ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "#8c7a5e"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = stripe; ctx.fillRect(x + 3, y + 13, wd - 6, 6);
  ctx.fillStyle = "#7a5638"; ctx.fillRect(x, y, wd, 7); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(x, y, wd, 1.5);
}
function houseboat(ctx, x, wd) { // a moored houseboat: a cabin with shuttered windows, its flat roof under a canopy
  const cx = x + 3 * T, cw = 9 * T, top = 7 * T;
  ctx.fillStyle = "#efe6d2"; ctx.fillRect(cx, top, cw, 2 * T);
  for (let k = 0; k < 5; k++) {
    const wx = cx + 16 + k * 56;
    if (k === 2) { ctx.fillStyle = "#6e4a30"; ctx.fillRect(wx + 1, top + 16, 28, 48); ell(ctx, wx + 24, top + 42, 1.6, 1.6, "#e8c878", false); continue; } // the door
    ctx.fillStyle = "#56707c"; ctx.fillRect(wx + 5, top + 19, 20, 24); ctx.fillStyle = "#3f7890"; ctx.fillRect(wx, top + 19, 6, 24); ctx.fillRect(wx + 24, top + 19, 6, 24);
  }
  ctx.fillStyle = "#7a5638"; ctx.fillRect(cx, top, cw, 7); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(cx, top, cw, 1.5);
  hull(ctx, x, wd, "#a5664a", "#efe6d2");
}
function nile(ctx, x0, now) {
  const x = x0 + 4 * T, wd = 42 * T;
  ctx.fillStyle = WATER; ctx.fillRect(x, 9.9 * T, wd, 3 * T); // the river behind the boats
  ctx.fillStyle = "#93a07a"; ctx.beginPath(); ctx.moveTo(x, 9.9 * T); ctx.quadraticCurveTo(x + 5 * T, 9 * T, x + 12 * T, 9.1 * T); ctx.lineTo(x + 30 * T, 9.1 * T); ctx.quadraticCurveTo(x + 37 * T, 9 * T, x + wd, 9.9 * T); ctx.fill(); // the green far bank
  for (const [c, h] of [[19.2, 58], [20.6, 46], [35.6, 60]]) palm(ctx, x0 + c * T, 9.3 * T, h);
  felucca(ctx, x0 + 6 * T, 12 * T); houseboat(ctx, x0 + 21 * T, 14 * T); felucca(ctx, x0 + 37 * T, 9 * T);
  ctx.fillStyle = "#4a8198"; ctx.fillRect(x, 10.6 * T, wd, 2 * T); // and in front of their hulls
  ctx.fillStyle = "rgba(255,245,215,.4)"; for (let k = 0; k < 9; k++) ctx.fillRect(x + ((k * 163 + now / 40) % (wd - 30)), 10.85 * T + (k % 3) * 9, 26, 2);
}
function cairoTower(ctx, x0) { // the Cairo Tower: a slender concrete tube of open diamond lattice, flaring into a lotus at the top, a round deck in it, a mast
  const cx = x0 + 18 * T, base = 9 * T, top = 1.5 * T, H = base - top;
  const half = (f) => 10 + 4 * (1 - f) + (f > 0.8 ? 9 * ((f - 0.8) / 0.2) ** 2 : 0);
  ctx.fillStyle = "#d8c6a8"; ctx.fillRect(cx - 50, base - 20, 100, 20); ctx.fillStyle = "#b39c7a"; ctx.fillRect(cx - 54, base - 23, 108, 5); // the round entrance hall
  ctx.fillStyle = "#6f5d52"; for (let k = -44; k < 44; k += 11) ctx.fillRect(cx + k, base - 15, 7, 15);
  ctx.save(); ctx.beginPath();
  for (let k = 0; k <= 20; k++) ctx.lineTo(cx - half(k / 20), base - 20 - (k / 20) * (H - 20));
  for (let k = 20; k >= 0; k--) ctx.lineTo(cx + half(k / 20), base - 20 - (k / 20) * (H - 20));
  ctx.closePath(); ctx.fillStyle = "#94745a"; ctx.fill(); ctx.clip(); // the core, in shade behind the lattice
  ctx.strokeStyle = "#f0e2c6"; ctx.lineWidth = 2.4; ctx.beginPath();
  for (let y = base + 20; y > top - 60; y -= 13) { ctx.moveTo(cx - 26, y); ctx.lineTo(cx + 26, y - 52); ctx.moveTo(cx + 26, y); ctx.lineTo(cx - 26, y - 52); }
  ctx.stroke(); ctx.restore();
  ctx.strokeStyle = "#f0e2c6"; ctx.lineWidth = 2.5;
  for (const s of [-1, 1]) { ctx.beginPath(); for (let k = 0; k <= 20; k++) ctx.lineTo(cx + s * half(k / 20), base - 20 - (k / 20) * (H - 20)); ctx.stroke(); }
  ctx.fillStyle = "#d8c6a8"; ctx.fillRect(cx - 12, top - 17, 24, 20); ctx.fillStyle = "#6f5d52"; ctx.fillRect(cx - 12, top - 14, 24, 4); // the viewing deck
  ctx.fillStyle = "#f0e2c6"; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 7.6 - 4.2, top + 5); ctx.lineTo(cx + k * 9.4, top - 9 + Math.abs(k)); ctx.lineTo(cx + k * 7.6 + 4.2, top + 5); ctx.fill(); } // the lotus's petal tips, opening round it
  ctx.fillStyle = "#d8c6a8"; ctx.fillRect(cx - 7, top - 25, 14, 9);
  line(ctx, cx, top - 25, cx, top - 60, "#94745a", 2.5);
}
function palm(ctx, x, base, h) { // a date palm
  line(ctx, x, base, x + 3, base - h, "#8a6a4a", 5);
  ctx.strokeStyle = "#6d8a55"; ctx.lineWidth = 3.5; ctx.beginPath();
  for (const a of [-3.3, -2.8, -2.3, -1.8, -1.3, -0.8, -0.3, 0.15]) { ctx.moveTo(x + 3, base - h); ctx.quadraticCurveTo(x + 3 + Math.cos(a) * 18, base - h + Math.sin(a) * 18 - 4, x + 3 + Math.cos(a) * 30, base - h + Math.sin(a) * 12 + 8); }
  ctx.stroke();
}
function pyramid(ctx, cx, base, half, h, blunt, cased) { // two faces, the corner toward us; Khafre's keeps smooth casing at the top
  const ridge = cx - half * 0.3, tip = blunt * (half / h);
  ctx.beginPath(); ctx.moveTo(cx - half, base); ctx.lineTo(cx - tip, base - h + blunt); ctx.lineTo(cx + tip, base - h + blunt); ctx.lineTo(cx + half, base); ctx.fillStyle = "#cfae79"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - half, base); ctx.lineTo(cx - tip, base - h + blunt); ctx.lineTo(cx, base - h + blunt); ctx.lineTo(ridge, base); ctx.fillStyle = "#a98a60"; ctx.fill();
  ctx.fillStyle = "rgba(110,80,45,.13)"; for (let y = 12; y < h - blunt; y += 12) { const hw = half * (1 - y / h); ctx.fillRect(cx - hw, base - y, hw * 2, 1.5); } // the stone courses
  if (!cased) return;
  const f = 0.27, y = base - h * (1 - f), hw = half * f + 3; // the casing: paler, ragged along its lower edge
  ctx.beginPath(); ctx.moveTo(cx, base - h - 2); ctx.lineTo(cx + hw, y); for (let k = 1; k < 8; k++) ctx.lineTo(cx + hw - (k / 8) * hw * 2, y + (k % 2 ? 7 : 1)); ctx.lineTo(cx - hw, y); ctx.closePath(); ctx.fillStyle = "#efdfbd"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx, base - h - 2); ctx.lineTo(cx - half * 0.3 * f, y + 4); for (let k = 5; k < 8; k++) ctx.lineTo(cx + hw - (k / 8) * hw * 2, y + (k % 2 ? 7 : 1)); ctx.lineTo(cx - hw, y); ctx.closePath(); ctx.fillStyle = "#d3be97"; ctx.fill();
}
function sphinx(ctx, x, base) { // in profile: a lion lying down, long forelegs out in front, a worn human face in a royal headcloth
  ctx.save(); ctx.translate(x, base);
  const path = () => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -40, 26, -47); ctx.quadraticCurveTo(75, -39, 122, -48); ctx.lineTo(134, -60); // rump, back, shoulders
    ctx.lineTo(160, -60); ctx.quadraticCurveTo(172, -44, 168, -19); ctx.lineTo(222, -17); ctx.quadraticCurveTo(234, -15, 233, 0); ctx.closePath(); // chest, foreleg, paw
  };
  path(); ctx.fillStyle = "#c49a66"; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = "rgba(95,62,32,.2)"; for (const y of [-38, -29, -20, -11]) ctx.fillRect(-5, y, 172, 2.5); ctx.restore(); // weathered bands of rock
  path(); ctx.strokeStyle = "#86613a"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -4); ctx.quadraticCurveTo(14, -36, 38, -34); ctx.quadraticCurveTo(58, -28, 54, -10); ctx.lineTo(78, -7); ctx.moveTo(168, -19); ctx.lineTo(146, -17); ctx.moveTo(152, -4); ctx.lineTo(226, -5); ctx.stroke(); // haunch and foreleg
  ctx.beginPath(); ctx.moveTo(146, -94); ctx.lineTo(164, -92); ctx.lineTo(168, -84); ctx.lineTo(168, -77); ctx.lineTo(170, -73); ctx.lineTo(169, -68); ctx.lineTo(168, -63); ctx.lineTo(160, -59); ctx.lineTo(146, -58); ctx.closePath(); ctx.fillStyle = "#d3ab76"; ctx.fill(); ctx.stroke(); // the face, its nose gone
  ctx.beginPath(); ctx.moveTo(143, -95); ctx.quadraticCurveTo(156, -99, 166, -92); ctx.lineTo(165, -87); ctx.lineTo(157, -85); ctx.lineTo(154, -70); ctx.lineTo(156, -50); ctx.lineTo(122, -48); ctx.quadraticCurveTo(133, -70, 134, -84); ctx.closePath(); ctx.fillStyle = "#b98d5a"; ctx.fill(); ctx.stroke(); // the headcloth, flaring to the shoulders
  ctx.lineWidth = 1; ctx.beginPath(); for (const y of [-80, -72, -64, -56]) { ctx.moveTo(133 - (y + 80) * 0.35, y); ctx.lineTo(154, y - 2); } ctx.stroke();
  line(ctx, 161, -80, 166, -80, "#5e4226", 2); line(ctx, 163, -67, 168, -67, "#5e4226", 1.3); // eye and mouth
  ctx.restore();
}
function ruin(ctx, x0) { // the valley temple by the Sphinx: square stone piers under heavy lintels, a lower broken wall either side
  const x = x0 + 38 * T, base = 9 * T, stone = "#cdb082", joint = "rgba(95,65,35,.35)";
  ctx.fillStyle = stone; ctx.fillRect(x, 8 * T, 8 * T, T); ctx.fillRect(x + 2 * T, 7 * T, 4 * T, 2 * T);
  ctx.fillStyle = DARK; for (const k of [0, 1, 2]) ctx.fillRect(x + 2 * T + 13 + k * 38, 7 * T + 22, 24, 42); // the ways between the piers
  ctx.fillStyle = joint; ctx.fillRect(x, 8 * T + 18, 2 * T, 1.5); ctx.fillRect(x + 6 * T, 8 * T + 18, 2 * T, 1.5); ctx.fillRect(x + 2 * T, 7 * T + 21, 4 * T, 1.5);
  for (const [dx, y, h] of [[40, 8 * T, 18], [18, 8 * T + 18, 14], [6 * T + 24, 8 * T, 18], [6 * T + 46, 8 * T + 18, 14], [2 * T + 44, 7 * T, 21], [2 * T + 88, 7 * T, 21]]) ctx.fillRect(x + dx, y, 1.5, h);
  for (const [dx, y, wd] of [[0, 8, 2], [2, 7, 4], [6, 8, 2]]) { ctx.fillStyle = EDGE; ctx.fillRect(x + dx * T, y * T, wd * T, 5); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x + dx * T, y * T, wd * T, 1.5); }
}
function giza(ctx, x0, cols) {
  const X = (c) => x0 + c * T, base = 9 * T;
  ctx.fillStyle = "#e0c698"; ctx.beginPath(); ctx.moveTo(x0, base); ctx.quadraticCurveTo(X(4), 7.6 * T, X(12), 7.7 * T); ctx.quadraticCurveTo(X(24), 7.9 * T, X(36), 7.5 * T); ctx.quadraticCurveTo(X(44), 7.7 * T, X(cols), base); ctx.fill(); // the desert plateau
  pyramid(ctx, X(12.5), 8.1 * T, 2.6 * T, 3.3 * T, 4, false); // Menkaure's, the smallest
  pyramid(ctx, X(31), 8.1 * T, 5.3 * T, 6.8 * T, 9, false); // Khufu's, its point missing
  pyramid(ctx, X(20.5), 8.1 * T, 5.2 * T, 7.1 * T, 0, true); // Khafre's, on higher ground
  ctx.fillStyle = "#e6cfa3"; ctx.beginPath(); ctx.moveTo(X(6), base); ctx.quadraticCurveTo(X(13), 7.75 * T, X(24), 8 * T); ctx.quadraticCurveTo(X(34), 7.7 * T, X(40), base); ctx.fill(); // sand drifted against their feet
  sphinx(ctx, X(20.5), base);
  ruin(ctx, x0);
}

// ---- tiles
const SAND = ["#e6d2ac", "#dcc59c", "#ead9ba"]; // a few related tones, like Paris
function building(ctx, x, y, c, r, lc, above) { // sand-coloured plaster, a dark parapet to run on, a few shuttered windows
  ctx.fillStyle = SAND[Math.floor(hash(Math.floor(lc / 6) + 11) * SAND.length)]; ctx.fillRect(x, y, T, T);
  if (above !== "#") { ctx.fillStyle = EDGE; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, y, T, 1.5); return; }
  if (lc % 3 === 1 && hash(lc * 17 + r * 3) > 0.25) {
    ctx.fillStyle = "#7a5a40"; ctx.fillRect(x + 7, y + 4, 18, 22);
    ctx.fillStyle = hash(lc * 5 + r) > 0.8 ? "#ffe0a0" : "#5a4a4c"; ctx.fillRect(x + 12, y + 7, 8, 16);
  }
  ctx.fillStyle = "rgba(90,60,30,.1)"; ctx.fillRect(x, y + T - 1.5, T, 1.5);
}
function paving(ctx, x, y, r, top, body) { // stone slabs: the bazaar's street, the quay, the Corniche
  ctx.fillStyle = r === 9 ? top : body; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(70,45,25,.14)"; ctx.fillRect(x + (r % 2 ? 0 : 16), y, 1.5, T); ctx.fillRect(x, y + T - 1.5, T, 1.5);
  if (r === 9) { ctx.fillStyle = EDGE; ctx.fillRect(x, y, T, 4); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, y, T, 1.5); }
}
function sandRoad(ctx, x, y, r, lc) {
  ctx.fillStyle = r === 9 ? "#cfae78" : "#bf9c68"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#8f6d45"; ctx.fillRect(x, y, T, 4); }
  ctx.fillStyle = "rgba(110,75,35,.25)"; if (hash(lc * 13 + r * 7) > 0.55) ctx.fillRect(x + hash(lc * 7 + r * 3) * 24, y + 9 + hash(lc * 11 + r) * 18, 8, 2);
}
function fallen(ctx, x, y) { // a fallen, weathered block of limestone
  ctx.strokeStyle = "#7d6147"; ctx.lineWidth = 1.5;
  poly(ctx, [[x + 1, y + T], [x, y + 9], [x + 7, y + 2], [x + 27, y], [x + 32, y + 12], [x + 31, y + T]], "#c7a875");
  ctx.fillStyle = "#e6cfa0"; ctx.beginPath(); ctx.moveTo(x + 1, y + 10); ctx.lineTo(x + 7, y + 3); ctx.lineTo(x + 26, y + 1); ctx.lineTo(x + 23, y + 9); ctx.fill();
}
function dish(ctx, x, y) { // a satellite dish on a low brick stand
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 7, y + T], [x + 7, y + 22], [x + 25, y + 22], [x + 25, y + T]], "#b5714f");
  line(ctx, x + 16, y + 22, x + 16, y + 14, OUT, 3);
  ctx.save(); ctx.translate(x + 15, y + 11); ctx.rotate(-0.6); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 0, 0, 14, 9, "#eceae4"); ell(ctx, 0, -1, 9, 5, "#cfccc4", false); ctx.restore();
  line(ctx, x + 15, y + 11, x + 8, y + 1, OUT, 1.5); ell(ctx, x + 8, y + 1, 2.2, 2.2, "#6a6a72");
}
function sweetPotatoes(ctx, x, y) { // a sweet-potato seller's cart: a drum oven with its chimney
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 22, y + 9], [x + 22, y - 5], [x + 27, y - 5], [x + 27, y + 9]], "#6a6a72");
  poly(ctx, [[x + 2, y + 23], [x + 2, y + 14], [x + 30, y + 14], [x + 30, y + 23]], "#3f7890");
  for (const k of [7, 13, 19]) ell(ctx, x + k, y + 12, 4, 3, "#c8763c");
  for (const k of [9, 23]) ell(ctx, x + k, y + 26, 5.5, 5.5, "#8f6a48");
}
function cloth(ctx, x, y, red) { // tentmakers' cloth: one plain colour, a cream band of diamonds
  ctx.fillStyle = red ? "#a9443a" : "#2f6b7c"; ctx.fillRect(x, y, T, 11);
  ctx.fillStyle = "#f3e8d0"; for (const k of [8, 24]) { ctx.beginPath(); ctx.moveTo(x + k, y + 3); ctx.lineTo(x + k + 5, y + 6.500); ctx.lineTo(x + k, y + 10); ctx.lineTo(x + k - 5, y + 6.500); ctx.fill(); }
  ctx.fillStyle = "#33272a"; ctx.fillRect(x, y, T, 2);
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const above = tile(w, c, r - 1);
  if (ch === "#") {
    if (on(KHAN, lc)) { if (r >= 9) paving(ctx, x, y, r, "#c9b48f", "#b19a77"); return; } // the arcades and the gate: khan()
    if (on(NILE, lc)) { if (isQuay(lc)) paving(ctx, x, y, r, "#cdbb9b", "#b5a07d"); return; } // the boats: nile()
    if (on(TOWER, lc)) return paving(ctx, x, y, r, "#cdbb9b", "#b5a07d");
    if (on(GIZA, lc)) { if (r >= 9) sandRoad(ctx, x, y, r, lc); return; } // the temple: ruin()
    return building(ctx, x, y, c, r, lc, above);
  }
  if (ch === "B") return on(GIZA, lc) ? fallen(ctx, x, y) : on(TOWER, lc) ? sweetPotatoes(ctx, x, y) : dish(ctx, x, y);
  if (ch === "=") return cloth(ctx, x, y, false);
  if (ch === "E") { ctx.fillStyle = "#6e4d33"; ctx.fillRect(x, y, T, 7); ctx.fillStyle = "#c29b6c"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(x + 15, y, 1.5, 7); } // the loft's planks
}
function post(ctx, w, c, r) { // an awning's pole, down to whatever it stands on
  let b = r + 1; while (b < ROWS && !"#B".includes(tile(w, c, b))) b++;
  if (b < ROWS) line(ctx, (c + 0.5) * T, r * T + 11, (c + 0.5) * T, b * T, "#7a5638", 2.5);
}

export const CAIRO = {
  ...rows,
  id: "cairo",
  blurb: "the Nile, Khan el-Khalili and the pyramids",
  cover: "giza", // the landmark the home screen shows
  twist: "🌬️ Dust is blowing in from the desert!", // what the race says when lap 2 begins
  stars: 13,
  fish: 1500,
  powers: {
    sits: ["Camel", "🐪", "A camel ride that rams the cat just ahead."],
    milk: ["Hibiscus Tea", "🌺", "A 1.5 s trail of spilled hibiscus tea that slows the cats behind."],
    catnip: ["Dust Cloud", "🌪️", "A swirl of dust that makes cats running through it dizzy."],
    pigeon: ["Falcon", "🦅", "A falcon flies you over everything for 2 s."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#a48fb0"); g.addColorStop(0.4, "#cfabb6"); g.addColorStop(0.68, "#f3dcc6"); g.addColorStop(1, "#f8e8cc"); }
      else { g.addColorStop(0, "#6a9cc4"); g.addColorStop(0.35, "#a3c0cc"); g.addColorStop(0.62, "#f0d3a6"); g.addColorStop(1, "#f0c08a"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ctx.fillStyle = w.twist ? "rgba(255,244,214,.55)" : "rgba(255,240,200,.9)"; ctx.beginPath(); ctx.arc(viewW * 0.8, 0.05 * T, 24, 0, Math.PI * 2); ctx.fill(); // above the pyramids' tips, so none of them half hides it
      skyline(ctx, camX, viewW, 0.12, 80, 8.8 * T, w.twist ? "#d3b1b0" : "#d3b79c", true);
      skyline(ctx, camX, viewW, 0.3, 115, 9.8 * T, w.twist ? "#bb979c" : "#bd9f88", false);
      if (w.twist) dust(ctx, viewW, viewTop, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      ctx.save();
      if (d.kind === "khan") khan(ctx, x0);
      if (d.kind === "loft") loft(ctx, x0);
      if (d.kind === "nile") nile(ctx, x0, now);
      if (d.kind === "tower") { for (const [c, h] of [[2, 95], [12.5, 80], [23, 88], [33, 100]]) palm(ctx, x0 + c * T, 9 * T, h); cairoTower(ctx, x0); }
      if (d.kind === "giza") giza(ctx, x0, d.cols);
      ctx.restore();
    },
    tile: drawTile,
    column(ctx, w, c, lc) {
      const x = c * T;
      if (on(KHAN, lc)) { const k = lc - KHAN.c; if (k === 16 || k === 19) lantern(ctx, x + 16, 5 * T + 10); } // hung from the cloth over the lane
      for (let r = 0; r < 8; r++) if (tile(w, c, r) === "=" && (tile(w, c - 1, r) !== "=" || tile(w, c + 1, r) !== "=")) post(ctx, w, c, r);
      if (tile(w, c, ROWS - 1) !== ".") return;
      if (on(NILE, lc)) { ctx.fillStyle = "#7a5638"; ctx.fillRect(x, ROWS * T - 12, T, 7); } // the rowing boat under the cloth
      cloth(ctx, x, ROWS * T - 22, true); // a gap's bouncy tent cloth
    },
    // Power-up reskins: the same rules, Cairo's look and sound.
    ents: {
      milk(ctx, e) { // spilled hibiscus tea, a petal in it
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#a3173f", false); ell(ctx, e.x + 8, e.y + 3, 5, 1.2, "#e0718d", false); ell(ctx, e.x + 20, e.y + 3.500, 4, 1.8, "#e8456e", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // a slow whirl of dust
        ctx.save(); ctx.globalAlpha = Math.min(0.4, e.ttl * 0.25);
        ell(ctx, e.x, e.y, e.rad * 0.85, e.rad * 0.5, "#e8c88c", false);
        ctx.globalAlpha = Math.min(0.75, e.ttl * 0.45); ctx.strokeStyle = "#9c7340"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
        for (let k = 0; k < 6; k++) { const a = now / 350 + k * 1.9, f = 0.2 + k * 0.085; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.rad * 0.28 - k * e.rad * 0.13, e.rad * f, e.rad * f * 0.3, 0, a, a + 2.4); ctx.stroke(); }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a camel at a trot: the cat on its saddle cloth, the hump behind it
      const fur = "#c99755", far = "#a87a40", leg = (x, ph, col) => { const s = Math.sin(run + ph) * 4; line(ctx, x, -10, x + s, -1, OUT, 5.5); line(ctx, x, -10, x + s, -1, col, 3.2); };
      ctx.lineCap = "round"; leg(-13, Math.PI, far); leg(15, 0, far);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.fillStyle = fur;
      ctx.beginPath(); ctx.moveTo(-22, -9); ctx.quadraticCurveTo(-24, -17, -18, -19); ctx.quadraticCurveTo(-14, -27, -9, -17); // rump and hump
      ctx.lineTo(14, -16); ctx.quadraticCurveTo(22, -14, 23, -22); ctx.quadraticCurveTo(23, -30, 26, -35); // back, and the neck's curve
      ctx.quadraticCurveTo(29, -39, 33, -36); ctx.lineTo(38, -33); ctx.quadraticCurveTo(39, -29, 35, -29); ctx.lineTo(31, -30); // head and long muzzle
      ctx.quadraticCurveTo(31, -14, 21, -8); ctx.quadraticCurveTo(0, -3, -18, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ell(ctx, 27, -37.5, 1.6, 2.4, fur); ell(ctx, 32, -34.5, 1.2, 1.2, OUT, false); line(ctx, 34, -31, 37.5, -31, OUT, 1); // ear, eye, mouth
      line(ctx, -22, -14, -26, -7, OUT, 2); // tail
      leg(-17, 0, fur); leg(18, Math.PI, fur);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; poly(ctx, [[-8, -17], [12, -16], [13, -7], [-9, -7]], "#a9443a"); ctx.fillStyle = "#f3e8d0"; ctx.fillRect(-7.5, -10.5, 19.5, 2); // the saddle cloth
    },
    fly(ctx, x, y, t) { // a falcon: long pointed wings, slate back, pale barred breast, a hooked beak
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
      const flap = Math.sin(t * 14) * 7;
      poly(ctx, [[5, -2], [9, -12 - flap], [21, -19 - flap], [12, -6], [-1, 1]], "#46536a"); // far wing
      poly(ctx, [[-7, -3], [-24, -1], [-23, 4], [-6, 3]], "#6f8096"); for (const k of [-19, -15, -11]) line(ctx, k, -1, k, 3, "#3c475a", 1.3); // barred tail
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 1, 0, 10, 5, "#efe4d0"); for (const k of [-3, 1, 5]) line(ctx, k, 1.5, k + 1, 4, "#8a7560", 1);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 12, -3.5, 4.6, 4.3, "#46536a"); ell(ctx, 13, -1.6, 2.6, 1.9, "#efe4d0", false);
      ctx.beginPath(); ctx.moveTo(15.8, -4.8); ctx.quadraticCurveTo(20, -4.2, 18.8, -0.2); ctx.lineTo(16, -2); ctx.closePath(); ctx.fillStyle = "#5a6474"; ctx.fill(); ctx.stroke(); ell(ctx, 16, -3.8, 1.2, 1.5, "#f0b63c", false); // hooked beak, yellow at its root
      ell(ctx, 13.4, -4.8, 1.5, 1.5, "#ffd23f", false); ell(ctx, 13.8, -4.8, 0.8, 0.8, OUT, false);
      poly(ctx, [[6, -2], [1, -12 - flap], [-19, -20 - flap], [-14, -9 - flap * 0.5], [-7, 1]], "#6f8096"); // near wing, long and pointed
      line(ctx, -2, 5, -2, 12, "#e0a531", 1.6); line(ctx, 3, 5, 3, 12, "#e0a531", 1.6);
      ctx.restore();
    },
    fx: {
      milk: ["#a3173f", "#e8456e"],
      catnip: ["#e8c88c", "#c9a064", "#f6e6c0"],
      catnipShape: "dot",
      pigeon: ["#6f8096", "#efe4d0", "#4f5d70"],
      sits: "HRROONK!",
    },
    sounds: { sits: "camel", slow: "slurp" },
  },
};
