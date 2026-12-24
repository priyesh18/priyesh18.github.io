// Mumbai: chawl rooftops with black water tanks, blue tarps, a local train and the Sea Link to run on, the Gateway
// of India and CST. Lap 1 is a Marine Drive sunset; from lap 2 the monsoon rolls in. A map is its track plus its look (theme) and its
// power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Mumbai",
  // Marine Drive: the sea and the Queen's Necklace behind the start
  seg(sky(5) + `
............???...............
..........========............
..............................
..........fff..........B......
##############################
##############################
##############################`, "marine"),

  // chawls
  seg(sky(4) + `
.................??...........
...............======.........
......=====...................
..............................
....B..................B......
##########...######...########
##########...######...########
##########...######...########`),

  // the market: tarps to climb
  seg(sky(3) + `
......................??......
....................=====.....
..............................
..........======..............
..............................
...B..........................
################...###########
################...###########
################...###########`),

  seg(sky(5) + `
...........???................
.........=======..............
..............................
......B..........B............
#####...##########...#########
#####...##########...#########
#####...##########...#########`),

  // The Sea Link: cats run on the bridge deck over the sea, round stalled taxis; the tower stands on the deck.
  seg(sky(6, 40) + `
........???..............???............
........................................
....fff...B.................B...........
########################################
........................................
........................................`, "sealink"),

  // A local train at the platform: jump on, run along the carriage roofs, drop between them.
  seg(sky(5, 40) + `
....??..........???...........??........
........................................
..##########..##########..##########....
..##########..##########..##########....
########################################
########################################
########################################`, "train"),

  // The Gateway of India, its basalt steps to climb
  seg(sky(4, 36) + `
...........??.......................
........######......................
........######.......=======........
....##########......................
....##########..............B.......
##############...###################
##############...###################
##############...###################`, "gateway"),

  seg(sky(6) + `
...??.........=======.........
..............................
........B.........B...........
######################...#####
######################...#####
######################...#####`),

  // CST station, to climb: the wings' roofs, then the central block under the dome, on a paved forecourt
  seg(sky(4, 36) + `
..............######................
........??....######..fff..??.......
......########################......
......########################......
......########################...B..
####################################
####################################
####################################`, "cst"),

  seg(sky(5) + `
......??...........??.........
....=======.......======......
..............................
..............B...............
###########...################
###########...################
###########...################`),
);

const at = (kind) => rows.decos.find((d) => d.kind === kind);
const SEA = at("sealink"), TRAIN = at("train"), GATE = at("gateway"), CST = at("cst");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const isBasalt = (lc) => lc >= GATE.c && lc < GATE.c + 14;
const isTrain = (lc, r) => on(TRAIN, lc) && r < 9; // the carriages stand on the rails (row 9 and below)

// ---- sky: a Marine Drive sunset on lap 1, the monsoon from lap 2
function towers(ctx, camX, viewW, para, step, base, color, lit) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const tall = hash(k * 5 + step) > 0.55, h = (tall ? 150 : 60) + hash(k * 7 + step) * 90, x = k * step - off, wd = step * (tall ? 0.45 : 0.75);
    ctx.fillStyle = color; ctx.fillRect(x, base - h, wd, h + 400);
    if (tall) ctx.fillRect(x + wd * 0.4, base - h - 16, 2, 16); // an antenna
    if (lit) for (let wy = base - h + 10; wy < base; wy += 14) for (let wx = x + 4; wx < x + wd - 5; wx += 9)
      if (hash(k * 131 + wx * 7 + wy) > 0.85) { ctx.fillStyle = "rgba(255,226,150,.35)"; ctx.fillRect(wx, wy, 4, 6); }
  }
}
function palms(ctx, camX, viewW, para, step, base, color) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  ctx.strokeStyle = color; ctx.fillStyle = color;
  for (let k = first; k < first + viewW / step + 3; k++) {
    if (hash(k * 11) < 0.45) continue;
    const x = k * step - off + hash(k) * step * 0.5, h = 70 + hash(k * 3) * 40, lean = (hash(k * 5) - 0.5) * 30;
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + lean * 0.2, base - h * 0.6, x + lean, base - h); ctx.stroke();
    ctx.lineWidth = 3;
    for (const a of [-2.7, -2.2, -1.6, -1, -0.45]) { ctx.beginPath(); ctx.moveTo(x + lean, base - h); ctx.quadraticCurveTo(x + lean + Math.cos(a) * 22, base - h + Math.sin(a) * 14 - 6, x + lean + Math.cos(a) * 34, base - h + 12); ctx.stroke(); }
  }
}

// ---- landmarks, drawn behind the tiles
function necklace(ctx, x0, cols, now) { // the bay, and the Queen's Necklace of street lights curving round it
  ctx.fillStyle = "#3d6fa8"; ctx.fillRect(x0, 7.6 * T, cols * T, 1.5 * T);
  ctx.fillStyle = "rgba(255,255,255,.35)"; for (let k = 0; k < 6; k++) ctx.fillRect(x0 + ((k * 170 + now / 25) % (cols * T)), 8.2 * T + (k % 3) * 9, 26, 2);
  for (let k = 0; k <= 40; k++) {
    const x = x0 + (k / 40) * cols * T, y = 7.5 * T - Math.sin((k / 40) * Math.PI) * 18;
    ctx.fillStyle = "rgba(255,214,120,.9)"; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}
function pylon(ctx, x0) { // the Sea Link's cable-stayed tower, standing on the deck, cables fanning down to it
  const cx = x0 + 20 * T, top = 0.4 * T, deck = 9 * T;
  ctx.save();
  ctx.fillStyle = "#d9d2c2"; ctx.strokeStyle = "#9c9381"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 40, deck); ctx.lineTo(cx - 6, top + 70); ctx.lineTo(cx - 5, top); ctx.lineTo(cx + 5, top); ctx.lineTo(cx + 6, top + 70); ctx.lineTo(cx + 40, deck);
  ctx.lineTo(cx + 27, deck); ctx.lineTo(cx + 2, top + 100); ctx.lineTo(cx - 2, top + 100); ctx.lineTo(cx - 27, deck); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let k = 1; k <= 9; k++) for (const s of [-1, 1]) line(ctx, cx, top + 8 + k * 7, cx + s * (1.5 + k * 1.9) * T, deck, "rgba(240,236,226,.8)", 1);
  ctx.restore();
}
function gateway(ctx, x0) { // the Gateway of India: a yellow basalt arch with four turrets
  ctx.save(); ctx.globalAlpha = 0.75;
  const cx = x0 + 25 * T, base = 9 * T, wd = 8 * T, h = 6.5 * T, x = cx - wd / 2, y = base - h;
  ctx.fillStyle = "#d8b46a";
  ctx.beginPath(); ctx.rect(x, y, wd, h); ctx.moveTo(cx - wd * 0.18, base); ctx.lineTo(cx - wd * 0.18, y + h * 0.45);
  ctx.arc(cx, y + h * 0.45, wd * 0.18, Math.PI, 0); ctx.lineTo(cx + wd * 0.18, base); ctx.fill("evenodd");
  ctx.fillStyle = "#c49a50"; ctx.fillRect(x - 6, y - 6, wd + 12, 10);
  for (const tx of [x + 6, x + wd * 0.33, x + wd * 0.67 - 14, x + wd - 20]) {
    ctx.fillStyle = "#d8b46a"; ctx.fillRect(tx, y - 30, 14, 26);
    ctx.beginPath(); ctx.arc(tx + 7, y - 30, 7, Math.PI, 0); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(cx, y - 6, wd * 0.12, Math.PI, 0); ctx.fillStyle = "#c49a50"; ctx.fill();
  ctx.restore();
}
// CST's dome, statue and turrets: decoration on top of the central block (columns 14-19, its roof at row 4)
function cstDome(ctx, x0) {
  const stone = "#e9d4ac", band = "#9a8f80", slate = "#5f6b78", win = "#5b4636", cx = x0 + 17 * T, roof = 4 * T;
  ctx.strokeStyle = band; ctx.lineWidth = 1;
  for (const s of [-1, 1]) poly(ctx, [[cx + s * 3 * T - 7, roof], [cx + s * 3 * T, roof - 30], [cx + s * 3 * T + 7, roof]], slate); // turret spires at the block's corners
  const dw = 3.6 * T, dh = 0.8 * T, dy = roof; // the drum sits square on the roof, the ribbed dome on the drum
  ctx.fillStyle = stone; ctx.fillRect(cx - dw / 2, dy - dh, dw, dh);
  ctx.fillStyle = band; ctx.fillRect(cx - dw / 2 - 3, dy - dh - 3, dw + 6, 4);
  ctx.fillStyle = win; for (let k = 0; k < 6; k++) gothic(ctx, cx - dw / 2 + 6 + k * ((dw - 12) / 6) + 2, dy - dh + 5, 7, dh - 8);
  const db = dy - dh - 3;
  ctx.beginPath(); ctx.moveTo(cx - dw / 2, db); ctx.quadraticCurveTo(cx - dw / 2, db - 1.1 * T, cx, db - 1.5 * T); ctx.quadraticCurveTo(cx + dw / 2, db - 1.1 * T, cx + dw / 2, db); ctx.closePath(); ctx.fillStyle = "#c2a679"; ctx.fill();
  ctx.strokeStyle = "#8f7652"; ctx.lineWidth = 1.5; for (const f of [-0.6, -0.3, 0, 0.3, 0.6]) { ctx.beginPath(); ctx.moveTo(cx + f * dw / 2, db); ctx.quadraticCurveTo(cx + f * dw * 0.4, db - 1.05 * T, cx, db - 1.5 * T); ctx.stroke(); }
  const sy = db - 1.5 * T; ctx.fillStyle = "#c9a24a"; ctx.fillRect(cx - 2.5, sy - 16, 5, 16); ctx.beginPath(); ctx.arc(cx, sy - 19, 3.5, 0, Math.PI * 2); ctx.fill(); // the statue
  line(ctx, cx, sy - 14, cx + 9, sy - 26, "#c9a24a", 2.2); // its raised torch
}
function gothic(ctx, gx, gy, gw, gh) { ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx, gy + gw * 0.6); ctx.lineTo(gx + gw / 2, gy); ctx.lineTo(gx + gw, gy + gw * 0.6); ctx.lineTo(gx + gw, gy + gh); ctx.fill(); }
// A tile of CST: stone with a Gothic window, a slate roof edge with a gable now and then, the clock and the entrance arch.
function cstTile(ctx, x, y, lc, r, above) {
  const k = lc - CST.c, stone = "#e9d4ac", slate = "#5f6b78", win = "#5b4636", red = "#a8553a";
  ctx.fillStyle = stone; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "#9a8f80"; ctx.fillRect(x, y + T - 3, T, 3);
  if (above !== "#") { // the roof edge
    ctx.fillStyle = slate; ctx.fillRect(x - 1, y, T + 2, 7);
    if (r === 6 && (k === 9 || k === 24)) { ctx.strokeStyle = "#9a8f80"; ctx.lineWidth = 1; poly(ctx, [[x + 2, y], [x + 16, y - 20], [x + 30, y]], stone); ctx.fillStyle = win; ctx.beginPath(); ctx.arc(x + 16, y - 7, 3.5, 0, Math.PI * 2); ctx.fill(); }
    if (r === 6 && (k === 6 || k === 29)) poly(ctx, [[x + (k === 6 ? 1 : 23), y], [x + (k === 6 ? 5 : 27), y - 22], [x + (k === 6 ? 9 : 31), y]], slate); // pinnacles at the ends
  }
  if ((k === 16 || k === 17) && (r === 5 || r >= 7)) return; // the clock and the entrance arch: cstFront draws them over both columns
  ctx.fillStyle = red; gothic(ctx, x + 10, y + (above !== "#" ? 9 : 5), 12, 20); ctx.fillStyle = win; gothic(ctx, x + 11, y + (above !== "#" ? 10 : 6), 10, 19);
}
// CST's clock and great entrance arch, across columns 16-17: drawn once the second column's tiles are down.
function cstFront(ctx, x) { // x: the line between the two columns
  const win = "#5b4636", red = "#a8553a";
  ctx.fillStyle = "#f7f2e6"; ctx.beginPath(); ctx.arc(x, 5 * T + 16, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = win; ctx.lineWidth = 2; ctx.stroke();
  line(ctx, x, 5 * T + 16, x, 5 * T + 8, win, 2); line(ctx, x, 5 * T + 16, x + 6, 5 * T + 19, win, 2);
  ctx.fillStyle = red; gothic(ctx, x - 22, 7 * T, 44, 2 * T); ctx.fillStyle = win; gothic(ctx, x - 18, 7 * T + 4, 36, 2 * T - 4);
}
function railbed(ctx, x, y, r) { // under the train: rails on sleepers over gravel
  ctx.fillStyle = "#6e665c"; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(0,0,0,.12)"; for (let k = 0; k < 6; k++) ctx.fillRect(x + ((k * 13 + r * 7) % 28), y + 4 + ((k * 11) % 24), 3, 2);
  if (r === 9) {
    ctx.fillStyle = "#4a3a2c"; for (const sx of [2, 18]) ctx.fillRect(x + sx, y + 2, 10, 6);
    ctx.fillStyle = "#b8bcc4"; ctx.fillRect(x, y, T, 3);
  }
}
function forecourt(ctx, x, y, r) { // CST's paved forecourt
  ctx.fillStyle = r === 9 ? "#cfc6b4" : "#a89e8a"; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(x + 15, y, 1.5, T); ctx.fillRect(x, y + 15, T, 1.5);
}
function tarp(ctx, x, y, wd) { // a sagging blue tarpaulin, Mumbai's own awning
  ctx.fillStyle = "#2f7fd6"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + wd, y); ctx.lineTo(x + wd, y + 6);
  for (let k = wd; k >= 0; k -= 8) ctx.quadraticCurveTo(x + k - 4, y + 12, x + k - 8, y + 6);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(x, y + 2, wd, 2);
  ctx.fillStyle = "#24314a"; ctx.fillRect(x, y, wd, 2);
}

// ---- tiles
function deck(ctx, x, y, lc) { // the Sea Link's road deck: concrete, a lane line, a railing with lamps
  ctx.fillStyle = "#b9b4aa"; ctx.fillRect(x, y, T, 14);
  ctx.fillStyle = "#8d877c"; ctx.fillRect(x, y + 14, T, 6);
  if (lc % 2) { ctx.fillStyle = "#f4f0e6"; ctx.fillRect(x + 6, y + 6, 18, 2); }
  line(ctx, x, y - 8, x + T, y - 8, "#e8e3d8", 1.5); line(ctx, x + 2, y - 8, x + 2, y, "#e8e3d8", 1.5);
  if (lc % 6 === 0) { line(ctx, x + 16, y, x + 16, y - 34, "#6f7782", 2); ctx.fillStyle = "#ffd690"; ctx.fillRect(x + 13, y - 37, 8, 4); }
}
function taxi(ctx, x, y) { // a kaali-peeli taxi, stalled on the bridge: black body, yellow roof
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x - 6, y + 28], [x - 6, y + 17], [x + 2, y + 16], [x + 8, y + 7], [x + 26, y + 7], [x + 33, y + 16], [x + 38, y + 18], [x + 38, y + 28]], "#1f1f24");
  poly(ctx, [[x + 9, y + 8], [x + 25, y + 8], [x + 30, y + 15], [x + 4, y + 15]], "#ffd23f");
  ctx.fillStyle = "#9fd2ff"; ctx.fillRect(x + 10, y + 10, 6, 4); ctx.fillRect(x + 18, y + 10, 6, 4);
  for (const wx of [x + 4, x + 28]) ell(ctx, wx, y + 28, 4.5, 4.5, "#3a3a44");
  ell(ctx, x + 37, y + 21, 1.6, 1.6, "#fff6b0", false);
}
function carriage(ctx, x, y, lc, r) { // a Mumbai local's carriage: maroon and cream, open doors, a rounded grey roof
  const k = lc - TRAIN.c - 2, first = k % 12 === 0, last = k % 12 === 9, front = k === 33;
  ctx.fillStyle = "#8b2b3a"; ctx.fillRect(x, y, T, T);
  if (r === 7) { // the roof the cats run on
    ctx.fillStyle = "#6f7782"; ctx.fillRect(x, y, T, 6);
    ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(x, y, T, 1.5);
    if (lc % 3 === 0) { ctx.fillStyle = "#5a616b"; ctx.fillRect(x + 8, y - 4, 14, 4); } // roof vents
    ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x + 4, y + 11, 24, 13); // windows
    ctx.fillStyle = hash(lc * 7) > 0.5 ? "#ffd690" : "#4a5168"; ctx.fillRect(x + 6, y + 13, 9, 9); ctx.fillRect(x + 17, y + 13, 9, 9);
  } else {
    ctx.fillStyle = "#f3e3c3"; ctx.fillRect(x, y + 2, T, 6); // the cream band
    if (k % 12 === 3 || k % 12 === 7) { ctx.fillStyle = "#3a1d25"; ctx.fillRect(x + 6, y - 22, 20, 46); line(ctx, x + 16, y - 20, x + 16, y + 22, "#c8c8c8", 1.5); } // an open door, its grab pole
    ctx.fillStyle = "#2b2b30"; ctx.fillRect(x, y + 26, T, 6); // underframe
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  if (first) line(ctx, x + 0.6, y, x + 0.6, y + T, OUT, 1.2);
  if (last) line(ctx, x + T - 0.6, y, x + T - 0.6, y + T, OUT, 1.2);
  if (front && r === 8) { ell(ctx, x + T - 6, y + 12, 3, 3, "#fff6b0"); ctx.fillStyle = "#ffd23f"; ctx.fillRect(x + T - 10, y + 20, 10, 3); }
}
// A few related tones, like Paris: the track must be the clearest thing on screen, the city stays behind it.
const PASTEL = ["#ecd3b4", "#e2c9ad", "#d8cbb8"]; // weathered chawl plaster
const LAUNDRY = ["#c46a5a", "#f1ece2"];
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const above = tile(w, c, r - 1);
  if (ch === "#" && on(SEA, lc)) return deck(ctx, x, y, lc);
  if (ch === "#" && isTrain(lc, r)) return carriage(ctx, x, y, lc, r);
  if (ch === "#" && on(TRAIN, lc)) return railbed(ctx, x, y, r);
  if (ch === "#" && on(CST, lc)) return r < 9 ? cstTile(ctx, x, y, lc, r, above) : forecourt(ctx, x, y, r);
  if (ch === "B" && on(SEA, lc)) return taxi(ctx, x, y);
  if (ch === "#") {
    if (isBasalt(lc)) { // the Gateway's yellow basalt blocks
      ctx.fillStyle = "#d1ab62"; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "rgba(90,60,20,.25)"; ctx.fillRect(x, y + 15, T, 1.5); ctx.fillRect(x + (r % 2 ? 0 : 16), y, 1.5, 15); ctx.fillRect(x + (r % 2 ? 16 : 0), y + 16, 1.5, 16);
      if (above !== "#") { ctx.fillStyle = "#e6c47e"; ctx.fillRect(x, y, T, 4); }
      return;
    }
    ctx.fillStyle = PASTEL[Math.floor(hash(Math.floor(lc / 5) + 17) * PASTEL.length)]; ctx.fillRect(x, y, T, T);
    if (above !== "#") { // a flat roof with a low parapet
      ctx.fillStyle = "#8a8072"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(x, y, T, 1.5);
    } else { // a chawl window: green shutters, and laundry out to dry
      const sh = "#4f7d6c";
      ctx.fillStyle = "#3a3346"; ctx.fillRect(x + 9, y + 6, 14, 16);
      ctx.fillStyle = sh; ctx.fillRect(x + 5, y + 6, 4, 16); ctx.fillRect(x + 23, y + 6, 4, 16);
      if (hash(c * 17 + r * 3) > 0.55) { ctx.fillStyle = "#f0d49c"; ctx.fillRect(x + 11, y + 8, 10, 12); }
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(x + 4, y + 23, 24, 2);
      if (hash(c * 7 + r * 13) > 0.85) { line(ctx, x + 2, y + 25, x + 30, y + 25, "#ddd", 1); for (let k = 0; k < 3; k++) { ctx.fillStyle = LAUNDRY[Math.floor(hash(c + k * 5 + r) * LAUNDRY.length)]; ctx.fillRect(x + 4 + k * 9, y + 25, 6, 6); } }
    }
    ctx.fillStyle = "rgba(0,0,0,.06)"; ctx.fillRect(x, y + T - 1, T, 1);
  } else if (ch === "B") { // a black plastic water tank, on every Mumbai roof
    ctx.fillStyle = "#26262e"; ctx.fillRect(x + 5, y + 4, T - 10, T - 4);
    ctx.fillStyle = "rgba(255,255,255,.12)"; for (let k = 9; k < T; k += 7) ctx.fillRect(x + 5, y + k, T - 10, 1.5);
    if (above !== "B") { ctx.strokeStyle = OUT; ctx.lineWidth = 1; ell(ctx, x + T / 2, y + 4, (T - 10) / 2, 3, "#3a3a44"); ell(ctx, x + T / 2, y + 1, 4, 2, "#26262e"); }
  } else if (ch === "=") { // a blue tarp, or a market stall's striped shade
    if (hash(Math.floor(lc / 6) + 3) > 0.4) tarp(ctx, x, y, T);
    else {
      for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#efe4cc" : "#b5573f"; ctx.fillRect(x + k * 8, y, 8, 9); }
      ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x, y, T, 2);
    }
  } else if (ch === "E") { // the foot-over-bridge: a steel deck with a handrail
    ctx.fillStyle = "#7d8794"; ctx.fillRect(x, y, T, 5);
    ctx.fillStyle = "#c9b27a"; ctx.fillRect(x, y + 5, T, 2);
    line(ctx, x, y - 10, x + T, y - 10, "#9aa3ae", 1.5); line(ctx, x + 4, y - 10, x + 4, y, "#9aa3ae", 1.5);
    line(ctx, x, y + 7, x + T / 2, y + 13, "#6b7480", 1.4); line(ctx, x + T / 2, y + 13, x + T, y + 7, "#6b7480", 1.4);

  }
}

export const MUMBAI = {
  ...rows,
  id: "mumbai",
  blurb: "chawl rooftops, local trains and the Sea Link",
  cover: "sealink", // the landmark the home screen shows
  twist: "🌧️ The monsoon rolls in!", // what the race says when lap 2 begins
  stars: 6,
  fish: 300,
  powers: {
    sits: ["Auto-rickshaw", "🛺", "Hop in an auto: it honks, then rams the cat just ahead."],
    milk: ["Chai", "☕", "A 1.5 s trail of spilled chai that slows the cats behind."],
    catnip: ["Holi Colours", "🎨", "A cloud of colour that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#2b3a4f"); g.addColorStop(0.6, "#56697f"); g.addColorStop(1, "#8a9bab"); }
      else { g.addColorStop(0, "#5a3d8a"); g.addColorStop(0.5, "#ff7b54"); g.addColorStop(1, "#ffcf6b"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      if (!w.twist) { ctx.fillStyle = "rgba(255,190,90,.9)"; ctx.beginPath(); ctx.arc(viewW * 0.7, 6.2 * T, 40, 0, Math.PI * 2); ctx.fill(); }
      towers(ctx, camX, viewW, 0.15, 70, 9 * T, w.twist ? "#5a6577" : "#9a7690", false);
      palms(ctx, camX, viewW, 0.3, 120, 9.5 * T, w.twist ? "#46505e" : "#7d5e74");
      towers(ctx, camX, viewW, 0.4, 110, 10 * T, w.twist ? "#4c5868" : "#755a78", true);
      if (w.twist) { // monsoon rain
        ctx.strokeStyle = "rgba(200,220,255,.35)"; ctx.lineWidth = 1.2; ctx.beginPath();
        for (let k = 0; k < 90; k++) { const x = (hash(k) * viewW * 1.2 + now * 0.05 * (1 + hash(k * 3))) % (viewW * 1.2) - viewW * 0.1, y = viewTop + ((hash(k * 7) * viewH + now * 0.6) % viewH); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
        ctx.stroke();
      }
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "marine") necklace(ctx, x0, d.cols, now);
      if (d.kind === "sealink") pylon(ctx, x0);
      if (d.kind === "gateway") gateway(ctx, x0);
      if (d.kind === "cst") cstDome(ctx, x0);
    },
    tile: drawTile,
    column(ctx, w, c, lc, now) {
      if (lc === CST.c + 17) cstFront(ctx, c * T);
      if (on(SEA, lc)) { // the sea under the bridge, and its piers
        ctx.fillStyle = "#2f6fb0"; ctx.fillRect(c * T, 9 * T + 20, T, 3 * T);
        ctx.fillStyle = "rgba(255,255,255,.3)"; if ((lc + Math.floor(now / 400)) % 5 === 0) ctx.fillRect(c * T + 6, 10.6 * T, 18, 2);
        if (lc % 8 === 4) { ctx.fillStyle = "#8d877c"; ctx.fillRect(c * T + 8, 9 * T + 20, 16, 3 * T); }
        return;
      }
      const k = lc - TRAIN.c - 2;
      if (on(TRAIN, lc) && (k % 12 === 10 || k % 12 === 11) && k < 34) line(ctx, c * T, 8.6 * T, c * T + T, 8.6 * T, "#2b2b30", 3); // coupling
      if (tile(w, c, ROWS - 1) === ".") tarp(ctx, c * T, ROWS * T - 22, T); // a gap's bouncy tarp
    },
    // Power-up reskins: the same rules, Mumbai's look and sound.
    ents: {
      milk(ctx, e) { // spilled cutting chai
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#b5763a", false); ell(ctx, e.x + 9, e.y + 3, 5, 1.2, "#e0b07a", false);
        ctx.restore();
      },
      catnip(ctx, e, now) { // a cloud of Holi colour
        ctx.save(); ctx.globalAlpha = Math.min(0.4, e.ttl * 0.25);
        ["#ff4fa3", "#ffd23f", "#3ecf6a", "#3fa0ff", "#a45bff"].forEach((col, k) => {
          const a = now / 900 + (k * Math.PI * 2) / 5;
          ell(ctx, e.x + Math.cos(a) * e.rad * 0.35, e.y + Math.sin(a) * e.rad * 0.22, e.rad * 0.6, e.rad * 0.42, col, false);
        });
        ctx.restore();
      },
    },
    ride(ctx, run) { // an auto-rickshaw: black body, rounded yellow canopy, windshield, three wheels (two show)
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      line(ctx, -18, -16, -18, -37, "#2b2b30", 2); // the canopy's back post
      ctx.beginPath(); ctx.moveTo(-21, -31); ctx.lineTo(-21, -38); ctx.quadraticCurveTo(-20, -43, -12, -43); ctx.lineTo(10, -43); // the canopy
      ctx.quadraticCurveTo(19, -42, 20, -33); ctx.lineTo(20, -31); ctx.closePath(); ctx.fillStyle = "#ffd23f"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e0b020"; ctx.fillRect(-20, -34, 39, 2);
      ctx.beginPath(); ctx.moveTo(14, -31); ctx.lineTo(19, -31); ctx.lineTo(22, -17); ctx.lineTo(15, -17); ctx.closePath(); // windshield
      ctx.fillStyle = "rgba(170,215,255,.55)"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-22, -11); ctx.quadraticCurveTo(-22, -15, -16, -15); ctx.lineTo(6, -15); // the body, low at the side so the rider shows
      ctx.lineTo(9, -12); ctx.lineTo(14, -17); ctx.lineTo(23, -17); ctx.quadraticCurveTo(27, -11, 25, -4); ctx.closePath(); // the cowl and nose
      ctx.fillStyle = "#1d1d22"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd23f"; ctx.fillRect(-21, -9, 45, 2.5); // the yellow stripe
      ell(ctx, 24, -12, 2.6, 2.6, "#fff6b0"); // headlight
      for (const wx of [-14, 17]) { ell(ctx, wx, -3.5, 4.6, 4.6, "#26262e"); ell(ctx, wx, -3.5, 1.8, 1.8, "#c8c8c8", false); line(ctx, wx, -3.5, wx + Math.cos(run) * 3.8, -3.5 + Math.sin(run) * 3.8, "#888", 1); }
    },
    fx: {
      milk: ["#c58b4f", "#e9c79b"],
      catnip: ["#ff4fa3", "#ffd23f", "#3ecf6a", "#3fa0ff", "#a45bff"],
      catnipShape: "dot",
      sits: "PEEP PEEP!",
    },
    sounds: { sits: "honk", slow: "slurp" },
  },
};
