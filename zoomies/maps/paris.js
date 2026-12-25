// Paris: rooftops, café awnings, the Seine and the Eiffel Tower. A map is its track plus its look (theme) and
// its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { line, hash } from "../paint.js";

const rows = track("Paris",
  seg(sky(5) + `
...............???............
.............========.........
..............................
...............fff.......B....
##############################
##############################
##############################`, "start"),

  seg(sky(5) + `
......................??......
....................=======...
......B.......................
......B.........B.............
###########...################
###########...################
###########...################`),

  seg(sky(5) + `
...........??.................
=====....=======.....======...
..............................
.............########.........
#####################...######
#####################...######
#####################...######`),

  // The Seine: a river below, and on lap 2 the clothesline above it snaps into a zipline shortcut.
  seg(sky(5, 40) + `
...................???..................
=======zzzzzzzzzzzz=====================
........................................
..........B.............................
##############...#######################
##############...#######################
##############...#######################`, "seine"),

  seg(sky(2, 40) + `
..............???..fff..................
...........EEEEEEEEEEEE.................
........................................
........................................
....EEEEEEEE...............EEEEEEEE.....
........................................
..................B.....................
##########..############..##############
##########..############..##############
##########..############..##############`, "eiffel"),

  seg(sky(6) + `
..........=========...........
..............................
...??.............B......B....
##############################
##############################
##############################`),

  seg(sky(5) + `
.....??..............??.......
...======....======...======..
..............................
..............................
#######...#########....#######
#######...#########....#######
#######...#########....#######`),

  seg(sky(3) + `
...............??.............
............=========.........
..............................
..............................
..........######..............
.....###########.......B......
###########################...
###########################...
###########################...`),

  seg(sky(6) + `
.................=======......
....====......................
..........B..B...fff..........
######################....####
######################....####
######################....####`),

  seg(sky(4, 36) + `
.................??.................
..............########..............
..............########..............
..........############...#####......
..........############...#####...B..
######################...###########
######################...###########
######################...###########`, "cathedral"),

  seg(sky(5) + `
......??......................
....========....=====.........
..............................
..............B...............
##########..##################
##########..##################
##########..##################`, "arc"),
);

function skyline(ctx, camX, viewW, para, step, base, color, windows) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const h = 60 + hash(k * 7 + step) * 110, x = k * step - off, wd = step * (0.7 + hash(k) * 0.3);
    ctx.fillStyle = color;
    ctx.fillRect(x, base - h, wd, h + 400);
    ctx.beginPath(); ctx.moveTo(x - 3, base - h); ctx.lineTo(x + 8, base - h - 14); ctx.lineTo(x + wd - 8, base - h - 14); ctx.lineTo(x + wd + 3, base - h); ctx.fill();
    if (hash(k * 3) > 0.8) { ctx.beginPath(); ctx.arc(x + wd / 2, base - h - 12, wd / 3, Math.PI, 0); ctx.fill(); }
    if (windows) for (let wy = base - h + 12; wy < base; wy += 22) for (let wx = x + 6; wx < x + wd - 8; wx += 14) {
      if (hash(k * 131 + wx * 7 + wy) > 0.55) { ctx.fillStyle = "rgba(255,214,140,.55)"; ctx.fillRect(wx, wy, 6, 9); }
    }
  }
}

function eiffel(ctx, cx, baseY) {
  ctx.save(); ctx.strokeStyle = "#6e4526"; ctx.fillStyle = "rgba(122,80,44,.55)"; ctx.lineWidth = 3;
  const H = 9 * T, legW = 7 * T;
  ctx.beginPath();
  ctx.moveTo(cx - legW, baseY); ctx.quadraticCurveTo(cx - legW * 0.35, baseY - H * 0.45, cx - 10, baseY - H);
  ctx.lineTo(cx, baseY - H - 40); ctx.lineTo(cx + 10, baseY - H);
  ctx.quadraticCurveTo(cx + legW * 0.35, baseY - H * 0.45, cx + legW, baseY);
  ctx.lineTo(cx + legW * 0.55, baseY); ctx.quadraticCurveTo(cx, baseY - H * 0.32, cx - legW * 0.55, baseY);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let k = 1; k < 9; k++) { // lattice
    const y = baseY - (H * k) / 9, half = legW * (1 - k / 9.5) * 0.8;
    line(ctx, cx - half, y, cx + half, y, "rgba(110,69,38,.7)", 1.5);
  }
  ctx.restore();
}

function cathedral(ctx, x0) {
  ctx.save(); ctx.fillStyle = "rgba(150,140,128,.75)"; ctx.strokeStyle = "rgba(90,82,74,.9)"; ctx.lineWidth = 2;
  for (const tx of [x0 + 14 * T, x0 + 19 * T]) { ctx.fillRect(tx, 1 * T, 3 * T, 4 * T); ctx.strokeRect(tx, 1 * T, 3 * T, 4 * T); }
  ctx.fillRect(x0 + 17 * T, 3 * T, 2 * T, 2 * T);
  ctx.beginPath(); ctx.arc(x0 + 18 * T, 4 * T, 18, 0, Math.PI * 2); ctx.fillStyle = "rgba(120,90,160,.8)"; ctx.fill(); ctx.stroke();
  ctx.restore();
}

function arc(ctx, x0) {
  ctx.save(); ctx.fillStyle = "rgba(205,190,160,.6)";
  const x = x0 + 20 * T, y = 2 * T, wd = 8 * T, h = 7 * T;
  ctx.beginPath(); ctx.rect(x, y, wd, h); ctx.moveTo(x + wd * 0.3, y + h); ctx.lineTo(x + wd * 0.3, y + h * 0.5);
  ctx.arc(x + wd / 2, y + h * 0.5, wd * 0.2, Math.PI, 0); ctx.lineTo(x + wd * 0.7, y + h); ctx.fill("evenodd");
  ctx.fillStyle = "rgba(170,150,120,.6)"; ctx.fillRect(x - 6, y, wd + 12, 14);
  ctx.restore();
}

// A river boat across the Seine's 3-tile gap: its striped canopy is what a cat bounces off.
function boat(ctx, x) {
  const y = ROWS * T - 22;
  ctx.fillStyle = "#6b4a2b"; ctx.beginPath(); ctx.moveTo(x - 4, y + 10); ctx.lineTo(x + 3 * T + 4, y + 10); ctx.lineTo(x + 3 * T - 6, y + 24); ctx.lineTo(x + 6, y + 24); ctx.fill();
  for (let k = 0; k < 12; k++) { ctx.fillStyle = k % 2 ? "#f6efe3" : "#2f6fd6"; ctx.fillRect(x + k * 8, y, 8, 8); }
  ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x, y, 3 * T, 2);
}

function drawTile(ctx, w, ch, c, r, x, y, stone) {
  const above = tile(w, c, r - 1);
  if (ch === "#") {
    ctx.fillStyle = stone ? "#c8c0b2" : "#eadcc0"; ctx.fillRect(x, y, T, T);
    if (above !== "#") { // mansard roof
      ctx.fillStyle = stone ? "#7d7668" : "#6c7d95"; ctx.fillRect(x, y, T, 11);
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x, y, T, 2);
      if (c % 3 === 0 && !stone) { ctx.fillStyle = "#56677f"; ctx.fillRect(x + 10, y + 3, 12, 8); ctx.fillStyle = "#ffe0a3"; ctx.fillRect(x + 13, y + 5, 6, 6); }
    } else {
      ctx.fillStyle = stone ? "#5d5468" : "#3d4f73";
      if (stone) { ctx.beginPath(); ctx.moveTo(x + 10, y + 26); ctx.lineTo(x + 10, y + 12); ctx.arc(x + 16, y + 12, 6, Math.PI, 0); ctx.lineTo(x + 22, y + 26); ctx.fill(); }
      else {
        ctx.fillRect(x + 10, y + 6, 12, 19);
        ctx.fillStyle = hash(c * 31 + r) > 0.6 ? "#ffd690" : "#5c7199"; ctx.fillRect(x + 12, y + 8, 8, 15);
        ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x + 7, y + 24, 18, 2);
      }
    }
    ctx.fillStyle = "rgba(0,0,0,.06)"; ctx.fillRect(x, y + T - 1, T, 1);
  } else if (ch === "B") {
    ctx.fillStyle = "#c4623f"; ctx.fillRect(x + 4, y, T - 8, T);
    ctx.fillStyle = "rgba(0,0,0,.18)";
    for (let k = 6; k < T; k += 8) ctx.fillRect(x + 4, y + k, T - 8, 1.5);
    if (above !== "B") { ctx.fillStyle = "#e08a5a"; ctx.fillRect(x + 7, y - 6, 7, 7); ctx.fillRect(x + 18, y - 6, 7, 7); ctx.fillStyle = "#9b4426"; ctx.fillRect(x + 2, y, T - 4, 4); }
  } else if (ch === "=") { // café awning
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#f6efe3" : "#d64545"; ctx.fillRect(x + k * 8, y, 8, 9); }
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + k * 8 + 4, y + 9, 4, 0, Math.PI); ctx.fillStyle = k % 2 ? "#f6efe3" : "#d64545"; ctx.fill(); }
    ctx.fillStyle = "#2b2f3d"; ctx.fillRect(x, y, T, 2);
  } else if (ch === "E") { // Eiffel girder
    ctx.fillStyle = "#8a5a34"; ctx.fillRect(x, y, T, 3); ctx.fillRect(x, y + 10, T, 2);
    line(ctx, x, y + 3, x + T / 2, y + 10, "#8a5a34", 1.6); line(ctx, x + T / 2, y + 10, x + T, y + 3, "#8a5a34", 1.6);
  } else if (ch === "z") { // zipline after the clothesline snaps
    line(ctx, x, y + 2, x + T, y + 2, "#6b4a2b", 3);
    ctx.fillStyle = c % 2 ? "#ffd23f" : "#45a6ff"; ctx.beginPath(); ctx.moveTo(x + 8, y + 3); ctx.lineTo(x + 16, y + 3); ctx.lineTo(x + 12, y + 10); ctx.fill();
  }
}

const cathedralAt = rows.decos.find((d) => d.kind === "cathedral"), seineAt = rows.decos.find((d) => d.kind === "seine");

export const PARIS = {
  ...rows,
  id: "paris",
  blurb: "rooftops, awnings and the Eiffel Tower",
  cover: "eiffel", // the landmark the home screen shows
  twist: "🧺 The clothesline snapped! Zipline open over the Seine", // what the race says when lap 2 begins
  stars: 0, // stars that unlock it: every star in the cities before it, minus one for every two of them; the first three cities are open
  fish: 0, // or the fish that buy it, a slower way than the stars
  powers: {}, // reskins: { kind: [name, icon, tip] }
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      g.addColorStop(0, w.twist ? "#1f2457" : "#3b3f8f"); g.addColorStop(0.6, w.twist ? "#a35a7e" : "#e27b7b"); g.addColorStop(1, "#ffc48a");
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      ctx.fillStyle = "rgba(255,236,190,.85)"; ctx.beginPath(); ctx.arc(viewW * 0.78, 2 * T, 34, 0, Math.PI * 2); ctx.fill();
      skyline(ctx, camX, viewW, 0.15, 90, 9 * T, "#6e5a8e", false);
      skyline(ctx, camX, viewW, 0.4, 130, 10 * T, "#53466e", true);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "eiffel") eiffel(ctx, x0 + 17 * T, 9 * T);
      if (d.kind === "cathedral") cathedral(ctx, x0);
      if (d.kind === "arc") arc(ctx, x0);
      if (d.kind === "seine") { ctx.fillStyle = "#3a78b8"; ctx.fillRect(x0 + 14 * T, 10.4 * T, 3 * T, 2 * T); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(x0 + 14 * T + ((now / 20) % 30), 10.6 * T, 20, 2); boat(ctx, x0 + 14 * T); }
    },
    tile(ctx, w, ch, c, r, x, y, lc) {
      drawTile(ctx, w, ch, c, r, x, y, lc >= cathedralAt.c + 10 && lc < cathedralAt.c + 22);
    },
    column(ctx, w, c, lc) {
      const river = lc >= seineAt.c + 14 && lc < seineAt.c + 17; // the Seine has a boat instead
      if (tile(w, c, ROWS - 1) === "." && !river) drawTile(ctx, w, "=", c, ROWS - 1, c * T, ROWS * T - 22); // a gap's bouncy awning
      const raw = w.track.rows[6][lc];
      if (raw === "z" && !w.twist && w.track.rows[6][lc - 1] !== "z") { // lap 1: a clothesline with laundry, strung too high to use
        const n = w.track.rows[6].indexOf("=", lc) - lc, x1 = c * T, x2 = x1 + n * T;
        ctx.beginPath(); ctx.moveTo(x1, 3 * T); ctx.quadraticCurveTo((x1 + x2) / 2, 4 * T, x2, 3 * T); ctx.strokeStyle = "#ddd"; ctx.lineWidth = 1.5; ctx.stroke();
        ["#45a6ff", "#ffd23f", "#f78fb3", "#8bd36a", "#fff"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x1 + (k + 1) * (x2 - x1) / 6 - 7, 3.3 * T + Math.sin(k) * 3, 14, 16); });
      }
    },
  },
};
