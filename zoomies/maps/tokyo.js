// Tokyo: concrete rooftops with lantern-lit awnings, Tokyo Tower to climb, the neon of the Shibuya crossing, a Shinkansen
// to run along and the Rainbow Bridge over the bay, Mt Fuji far behind. Lap 1 is a city dusk; from lap 2 a sakura storm
// blows in. A map is its track plus its look (theme) and its power-up reskins (powers): see AGENTS.md, "Adding a map".
import { ROWS, seg, track, sky } from "../tracks.js";
import { T, tile } from "../sim.js";
import { OUT, ell, poly, line, hash } from "../paint.js";

const rows = track("Tokyo",
  seg(sky(5) + `
............???...............
..........========............
..............................
..........fff..........B......
##############################
##############################
##############################`, "start"),

  seg(sky(4) + `
.................??...........
...............======.........
......=====...................
..............................
....B..................B......
##########...######...########
##########...######...########
##########...######...########`),

  // Shiba Park at street level, Tokyo Tower rising behind it
  seg(sky(5, 36) + `
.............??.....................
...........======...................
....................======..........
.....B..........................B...
####################################
####################################
####################################`, "tower"),

  seg(sky(5) + `
...........???................
.........=======..............
..............................
......B..........B............
#####...##########...#########
#####...##########...#########
#####...##########...#########`),

  // Shibuya: the scramble crossing at street level, its buildings and screens behind
  seg(sky(5, 36) + `
......??...............??...........
....=======..........=======........
....................................
...........B.....fff........B.......
####################################
####################################
####################################`, "shibuya"),

  seg(sky(6) + `
...??.........=======.........
..............................
........B.........B...........
######################...#####
######################...#####
######################...#####`),

  // A Shinkansen on its viaduct: run along the carriage roofs, drop between them
  seg(sky(5, 40) + `
....??..........???...........??........
........................................
..################..##################..
..################..##################..
########################################
########################################
########################################`, "shinkansen"),

  // The Rainbow Bridge: the deck over the bay, round the cars stopped on it
  seg(sky(6, 40) + `
........???..............???............
........................................
....B.......................B...........
########################################
........................................
........................................`, "bridge"),

  seg(sky(4) + `
......??...........??.........
....=======.......======......
..............................
..............................
..fff.........B...............
###########...################
###########...################
###########...################`),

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
const TOWER = at("tower"), SHIB = at("shibuya"), SHIN = at("shinkansen"), BRIDGE = at("bridge");
const on = (d, lc) => lc >= d.c && lc < d.c + d.cols;
const NEON = ["#ff4fa3", "#38e1ff", "#ffd23f", "#a45bff"]; // the drinks in a vending machine

// ---- sky: a city dusk with Mt Fuji far off; from lap 2 the sakura storm
function fuji(ctx, camX, viewW, twist) {
  const para = 0.05, step = 1500, off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 2; k++) {
    const cx = k * step - off + 500, base = 9.4 * T, h = 4.6 * T, half = 8 * T, top = 1.1 * T;
    ctx.fillStyle = twist ? "#8e86b8" : "#5d6a9e";
    ctx.beginPath(); ctx.moveTo(cx - half, base); ctx.lineTo(cx - top, base - h); ctx.lineTo(cx + top, base - h); ctx.lineTo(cx + half, base); ctx.fill();
    ctx.fillStyle = "#f4f6ff"; // the snow cap, ragged at its edge
    ctx.beginPath(); ctx.moveTo(cx - top, base - h); ctx.lineTo(cx + top, base - h); ctx.lineTo(cx + top + 1.3 * T, base - h + 1.4 * T);
    for (let s = 6; s >= 0; s--) ctx.lineTo(cx - top - 1.3 * T + (s / 6) * (2 * top + 2.6 * T), base - h + 1.4 * T - (s % 2) * 12);
    ctx.closePath(); ctx.fill();
  }
}
function skyline(ctx, camX, viewW, para, step, base, color, lit) {
  const off = camX * para, first = Math.floor(off / step) - 1;
  for (let k = first; k < first + viewW / step + 3; k++) {
    const tall = hash(k * 5 + step) > 0.5, h = (tall ? 170 : 70) + hash(k * 7 + step) * 90, x = k * step - off, wd = step * (tall ? 0.5 : 0.8);
    ctx.fillStyle = color; ctx.fillRect(x, base - h, wd, h + 400);
    if (tall && hash(k * 3) > 0.5) { ctx.fillStyle = "#ff4040"; ctx.fillRect(x + wd / 2 - 2, base - h - 4, 4, 4); } // an aircraft light
    if (lit) for (let wy = base - h + 10; wy < base; wy += 12) for (let wx = x + 4; wx < x + wd - 5; wx += 8)
      if (hash(k * 131 + wx * 7 + wy) > 0.55) { ctx.fillStyle = "rgba(255,236,170,.45)"; ctx.fillRect(wx, wy, 4, 5); }
  }
}
function petals(ctx, viewW, viewTop, viewH, now) { // the sakura storm
  for (let k = 0; k < 70; k++) {
    const x = (hash(k) * viewW * 1.3 - now * 0.06 * (1 + hash(k * 3))) % (viewW * 1.3), px = x < 0 ? x + viewW * 1.3 : x;
    const y = viewTop + ((hash(k * 7) * viewH + now * 0.05 * (1 + hash(k * 5))) % viewH);
    ctx.save(); ctx.translate(px - viewW * 0.15, y + Math.sin(now / 400 + k) * 8); ctx.rotate(now / 500 + k);
    ell(ctx, 0, 0, 4, 2.4, k % 3 ? "#ffc4d6" : "#ff9fbf", false);
    ctx.restore();
  }
}

// ---- landmarks, drawn behind the tiles
function towerBack(ctx, x0) { // Tokyo Tower behind the park: slender, curved legs, the two-storey main deck, the top deck, the antenna
  const cx = x0 + 18 * T, base = 9 * T, H = 8.7 * T, y = (f) => base - f * H;
  const half = (f) => f < 0.36 ? 7 + 34 * (1 - f / 0.36) ** 2 + 16 * (1 - f / 0.36) : f < 0.76 ? 6 - 2.6 * ((f - 0.36) / 0.4) : f < 0.8 ? 3.4 : 2.6 - 1.8 * ((f - 0.8) / 0.2);
  const steps = [...Array(41).keys()].map((k) => k / 40);
  ctx.save();
  const outline = () => { // the tower's edge, with the arch between the legs cut out of it
    ctx.beginPath();
    steps.forEach((f, k) => (k ? ctx.lineTo(cx - half(f), y(f)) : ctx.moveTo(cx - half(f), y(f))));
    [...steps].reverse().forEach((f) => ctx.lineTo(cx + half(f), y(f)));
    ctx.closePath();
    ctx.moveTo(cx + 34, base); ctx.quadraticCurveTo(cx, base - 0.17 * H, cx - 34, base); ctx.closePath();
  };
  outline(); ctx.save(); ctx.clip("evenodd");
  for (let k = 0; k < 12; k++) { // international orange with narrow white bands, as painted
    const f0 = k / 12, f1 = (k + 1) / 12;
    ctx.fillStyle = k % 2 ? "#efe6d8" : "#d9583a"; ctx.fillRect(cx - 70, y(f1), 140, y(f0) - y(f1) + (k % 2 ? 0 : 0.5));
  }
  ctx.strokeStyle = "rgba(70,20,10,.35)"; ctx.lineWidth = 0.8; ctx.beginPath(); // the lattice, fine at this distance
  for (let d = -80; d < 80; d += 5) { ctx.moveTo(cx + d, base); ctx.lineTo(cx + d + 50, base - H); ctx.moveTo(cx + d, base); ctx.lineTo(cx + d - 50, base - H); }
  for (let f = 0.02; f < 0.8; f += 0.035) { ctx.moveTo(cx - 70, y(f)); ctx.lineTo(cx + 70, y(f)); }
  ctx.stroke(); ctx.restore();
  outline(); ctx.strokeStyle = "rgba(60,20,10,.6)"; ctx.lineWidth = 1; ctx.stroke();
  const obs = (f, hw, hh) => { // an observatory: pale walls, a band of lit windows
    ctx.fillStyle = "#e4ddd2"; ctx.fillRect(cx - hw, y(f) - hh, hw * 2, hh);
    ctx.fillStyle = "#ffd89a"; ctx.fillRect(cx - hw + 2, y(f) - hh * 0.72, hw * 2 - 4, hh * 0.38);
    ctx.strokeStyle = "rgba(60,20,10,.6)"; ctx.strokeRect(cx - hw, y(f) - hh, hw * 2, hh);
  };
  obs(0.355, 20, 15); obs(0.745, 9, 8);
  ctx.fillStyle = "#ff3b30"; for (const f of [0.4, 0.78, 1]) { ctx.beginPath(); ctx.arc(cx, y(f) - 1, 1.6, 0, 7); ctx.fill(); } // aircraft lights
  ctx.restore();
}
function shibuyaBack(ctx, x0, now) { // the buildings round the scramble crossing: the glass corner with its screen, signboard blocks, the 109 tower
  const B = 9 * T, X = (c) => x0 + c * T;
  ctx.save();
  const block = (c, wd, h, color, win) => { // a building with its floors of windows
    ctx.fillStyle = color; ctx.fillRect(X(c), B - h * T, wd * T, h * T);
    ctx.fillStyle = win; for (let fy = B - h * T + 8; fy < B - 10; fy += 11) ctx.fillRect(X(c) + 4, fy, wd * T - 8, 4);
  };
  // the glass corner building with its big screen and the shop sign under it
  block(1, 8, 6.5, "#56627a", "rgba(200,220,240,.35)");
  const sx = X(1.6), sw = 6.8 * T, sy = B - 5.8 * T, sh = 2.3 * T, hue = (now / 120) % 360;
  ctx.fillStyle = "#1c1f26"; ctx.fillRect(sx - 3, sy - 3, sw + 6, sh + 6);
  const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, `hsl(${hue} 45% 55%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360} 45% 40%)`);
  ctx.fillStyle = g; ctx.fillRect(sx, sy, sw, sh);
  ctx.fillStyle = "#f0e6c8"; ctx.fillRect(X(2), B - 2.3 * T, 6 * T, 14);
  ctx.fillStyle = "#2b5aa8"; ctx.fillRect(X(2) + 4, B - 2.3 * T + 4, 4.4 * T, 6);
  // a station-side block with stacked signboards
  block(11, 6, 5, "#8a8478", "rgba(255,230,170,.35)");
  for (const [k, col] of [[0, "#c9463d"], [1, "#e8c24a"], [2, "#3f7fbf"]]) { ctx.fillStyle = col; ctx.fillRect(X(11.4), B - (4.4 - k * 1.1) * T, 5.2 * T, 0.7 * T); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillRect(X(11.8), B - (4.4 - k * 1.1) * T + 9, 3 * T, 4); }
  block(18, 5, 7, "#6e6a78", "rgba(255,230,170,.3)");
  ctx.fillStyle = "#b03a48"; ctx.fillRect(X(18.6), B - 6.4 * T, 3.8 * T, 1.6 * T); // its billboard
  // the 109 tower: a silver cylinder on the corner, its name down the front
  const tx = X(26), tw = 3.4 * T, top = B - 8 * T;
  const cg = ctx.createLinearGradient(tx, 0, tx + tw, 0); cg.addColorStop(0, "#8d939c"); cg.addColorStop(0.45, "#dfe3e8"); cg.addColorStop(1, "#7b818b");
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(tx + tw / 2, top, tw / 2, 6, 0, 0, 7); ctx.fill(); ctx.fillRect(tx, top, tw, 8 * T);
  ctx.fillStyle = "#fff"; ctx.fillRect(tx + tw / 2 - 12, top + 6, 24, 3 * T);
  ctx.fillStyle = "#c8203a"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
  for (const [k, ch] of [[0, "1"], [1, "0"], [2, "9"]]) ctx.fillText(ch, tx + tw / 2, top + 26 + k * 26);
  block(30.5, 5.5, 5.5, "#7f7a70", "rgba(255,230,170,.3)");
  ctx.restore();
}
function bridgeBack(ctx, x0) { // the Rainbow Bridge: two white towers, the main cable sagging between, hangers to the deck
  const deck = 9 * T, towers = [x0 + 10 * T, x0 + 30 * T], topY = 1.6 * T;
  ctx.save();
  for (const tx of towers) { // an H-frame tower standing on the deck
    ctx.fillStyle = "#eef0f4"; ctx.strokeStyle = "#a9aeb8"; ctx.lineWidth = 1.5;
    for (const dx of [-14, 8]) { ctx.fillRect(tx + dx, topY, 6, deck - topY); ctx.strokeRect(tx + dx, topY, 6, deck - topY); }
    for (const y of [topY + 6, topY + 2.4 * T, topY + 5 * T]) { ctx.fillRect(tx - 14, y, 28, 6); ctx.strokeRect(tx - 14, y, 28, 6); }
  }
  const cable = (xa, ya, xb, yb, sag) => { ctx.beginPath(); ctx.moveTo(xa, ya); ctx.quadraticCurveTo((xa + xb) / 2, (ya + yb) / 2 + sag, xb, yb); ctx.stroke(); };
  ctx.strokeStyle = "#dfe3ea"; ctx.lineWidth = 2.5;
  cable(x0, deck - 6, towers[0], topY + 4, 20); cable(towers[0], topY + 4, towers[1], topY + 4, 5 * T); cable(towers[1], topY + 4, x0 + 40 * T, deck - 6, 20);
  ctx.lineWidth = 1; ctx.strokeStyle = "rgba(223,227,234,.7)";
  for (let k = 1; k < 20; k++) { const f = k / 20, x = towers[0] + (towers[1] - towers[0]) * f, y = topY + 4 + 5 * T * 2 * f * (1 - f); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, deck); ctx.stroke(); }
  for (let k = 0; k < 18; k++) { // the bridge's lights along the cable, in rainbow colours
    const f = (k + 0.5) / 18, x = towers[0] + (towers[1] - towers[0]) * f, y = topY + 4 + 5 * T * 2 * f * (1 - f);
    ctx.fillStyle = `hsl(${k * 20} 90% 70%)`; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- tiles
function deck(ctx, x, y, lc) { // the Rainbow Bridge's road deck: a white girder, a lane line, a railing
  ctx.fillStyle = "#c9ccd3"; ctx.fillRect(x, y, T, 12);
  ctx.fillStyle = "#eef0f4"; ctx.fillRect(x, y + 12, T, 10);
  ctx.strokeStyle = "#b0b5bf"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x + T / 2, y + 12); ctx.lineTo(x + T, y + 22); ctx.stroke();
  if (lc % 2) { ctx.fillStyle = "#f4f0e6"; ctx.fillRect(x + 6, y + 5, 18, 2); }
  line(ctx, x, y - 8, x + T, y - 8, "#e8e3d8", 1.5); line(ctx, x + 2, y - 8, x + 2, y, "#e8e3d8", 1.5);
}
function car(ctx, x, y) { // a Tokyo taxi stopped on the bridge: dark navy, a roof lamp
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x - 4, y + 28], [x - 4, y + 16], [x + 4, y + 9], [x + 26, y + 9], [x + 34, y + 16], [x + 37, y + 18], [x + 37, y + 28]], "#2b3550");
  ctx.fillStyle = "#9fd2ff"; ctx.fillRect(x + 7, y + 11, 8, 5); ctx.fillRect(x + 17, y + 11, 8, 5);
  poly(ctx, [[x + 12, y + 9], [x + 13, y + 5], [x + 20, y + 5], [x + 21, y + 9]], "#ffd23f");
  for (const wx of [x + 5, x + 28]) ell(ctx, wx, y + 28, 4.5, 4.5, "#3a3a44");
  ell(ctx, x + 36, y + 21, 1.6, 1.6, "#fff6b0", false);
}
function carriage(ctx, x, y, lc, r) { // a Shinkansen car: white, a blue stripe, a row of windows, a long pointed nose at the front
  const k = lc - SHIN.c - 2, first = k === 0 || k === 18, front = k === 35;
  if (front) { // the nose, sloping down to the stripe
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
    if (r === 7) { poly(ctx, [[x, y + 2], [x + 8, y + 3], [x + 26, y + T], [x, y + T]], "#f5f6f8"); ctx.fillStyle = "#1f2c4d"; ctx.fillRect(x + 2, y + 10, 10, 6); }
    else { poly(ctx, [[x, y], [x + 26, y], [x + 31, y + 10], [x + 28, y + 24], [x, y + 26]], "#f5f6f8"); ctx.fillStyle = "#1f4fa3"; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x + 30, y + 10); ctx.lineTo(x + 29, y + 15); ctx.lineTo(x, y + 15); ctx.fill(); ell(ctx, x + 25, y + 5, 2.2, 1.6, "#fff6b0", false); }
    return;
  }
  ctx.fillStyle = "#f5f6f8"; ctx.fillRect(x, y, T, T);
  if (r === 7) { // the roof the cats run on, the windows below it
    ctx.fillStyle = "#c9ced8"; ctx.fillRect(x, y, T, 4);
    ctx.fillStyle = "#1f2c4d"; ctx.fillRect(x + 2, y + 13, T - 4, 9);
    ctx.fillStyle = "rgba(255,236,170,.6)"; if (hash(lc * 5) > 0.4) ctx.fillRect(x + 4, y + 15, 10, 5);
  } else {
    ctx.fillStyle = "#1f4fa3"; ctx.fillRect(x, y + 9, T, 6); // the blue stripe
    ctx.fillStyle = "#1f4fa3"; ctx.fillRect(x, y + 17, T, 2);
    if (k % 18 === 8) { ctx.fillStyle = "#d9dde5"; ctx.fillRect(x + 8, y - 14, 16, 36); line(ctx, x + 16, y - 14, x + 16, y + 22, "#aab0bb", 1); } // a door
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(x, y + 26, T, 6); // the underframe
  }
  if (first) line(ctx, x + 0.6, y, x + 0.6, y + T, OUT, 1.2);
  if (k === 15) line(ctx, x + T - 0.6, y, x + T - 0.6, y + T, OUT, 1.2);
}
function viaduct(ctx, x, y, r, lc) { // under the Shinkansen: a concrete viaduct, rails on top
  ctx.fillStyle = r === 9 ? "#a7adb6" : "#8d939c"; ctx.fillRect(x, y, T, T);
  if (r === 9) { ctx.fillStyle = "#c4c9d1"; ctx.fillRect(x, y, T, 3); ctx.fillStyle = "#5e646e"; ctx.fillRect(x, y + 3, T, 3); }
  else if (lc % 6 === 0) { ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(x + 4, y, 8, T); } // a pier's shadow
}
const CONCRETE = ["#b9b7b0", "#cfc9bd", "#a9adb4", "#d6cfc2", "#bfb4a6", "#9fa6ad"];
function building(ctx, x, y, c, r, lc, above, w) { // an office or apartment block: concrete, a grid of windows, a parapet
  ctx.fillStyle = CONCRETE[Math.floor(hash(Math.floor(lc / 5) + 29) * CONCRETE.length)]; ctx.fillRect(x, y, T, T);
  if (above !== "#") {
    ctx.fillStyle = "#77736c"; ctx.fillRect(x, y, T, 5); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, y, T, 1.5);
    if (w.twist) { ctx.fillStyle = "#ffc4d6"; for (let k = 0; k < 4; k++) ell(ctx, x + 4 + hash(lc * 13 + k) * 24, y + 1, 2.6, 1.4, k % 2 ? "#ffc4d6" : "#ffa8c5", false); } // fallen petals
    return;
  }
  ctx.fillStyle = "#34384a"; ctx.fillRect(x + 4, y + 6, 10, 12); ctx.fillRect(x + 18, y + 6, 10, 12);
  if (hash(c * 17 + r * 3) > 0.5) { ctx.fillStyle = "#ffe6a8"; ctx.fillRect(x + 5, y + 7, 8, 10); }
  if (hash(c * 23 + r * 5) > 0.6) { ctx.fillStyle = "#ffe6a8"; ctx.fillRect(x + 19, y + 7, 8, 10); }
  ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(x, y + 24, T, 2);
}
function plaza(ctx, x, y, r, lc) { // the tower's paved plaza: stone slabs, a strip of lawn, a tree now and then
  ctx.fillStyle = r === 9 ? "#cfc6b4" : "#a89e8a"; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(x + 15, y, 1.5, T); ctx.fillRect(x, y + 15, T, 1.5);
  if (r === 9) {
    ctx.fillStyle = "#5f9a4a"; ctx.fillRect(x, y, T, 4);
    if (lc % 7 === 3) { line(ctx, x + 16, y, x + 16, y - 14, "#6b4a2e", 3); ell(ctx, x + 16, y - 20, 11, 9, "#4f8a3e", false); ell(ctx, x + 11, y - 17, 6, 5, "#5fa04a", false); }
  }
}
function crossing(ctx, x, y, r, lc) { // the street: pavement at the edges, the scramble crossing's stripes in the middle
  const k = lc - SHIB.c, road = k >= 7 && k < 29;
  ctx.fillStyle = r === 9 ? (road ? "#3b3d46" : "#9a978f") : "#2c2d35"; ctx.fillRect(x, y, T, T);
  if (r !== 9) return;
  if (road) { ctx.fillStyle = "#ecebe6"; ctx.fillRect(x + 3, y, 11, 5); ctx.fillRect(x + 19, y, 11, 5); }
  else { ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.fillRect(x + 15, y, 1.5, 8); ctx.fillStyle = "#b8b4aa"; ctx.fillRect(x, y, T, 3); }
}
function signboard(ctx, x, y, lc) { // a shop sign hung over the street, lit from inside
  ctx.fillStyle = "#2a2a30"; ctx.fillRect(x, y, T, 11);
  ctx.fillStyle = "#f3ead2"; ctx.fillRect(x + 1, y + 2, T - 2, 7);
  ctx.fillStyle = ["#c9463d", "#2b5aa8", "#3d8a5a"][Math.floor(lc / 7) % 3]; ctx.fillRect(x + 1, y + 2, T - 2, 2);
}
function vending(ctx, x, y) { // a vending machine, Tokyo's street furniture
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
  poly(ctx, [[x + 4, y + T], [x + 4, y + 1], [x + 28, y + 1], [x + 28, y + T]], "#e9eef5");
  ctx.fillStyle = "#cfe8ff"; ctx.fillRect(x + 7, y + 4, 18, 12);
  for (let k = 0; k < 4; k++) { ctx.fillStyle = NEON[k]; ctx.fillRect(x + 8 + k * 4.4, y + 6, 3, 8); }
  ctx.fillStyle = "#3a3f4a"; ctx.fillRect(x + 8, y + 22, 16, 5);
}
function acUnit(ctx, x, y) { // a rooftop air-conditioner: a grey box with its fan
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.1;
  poly(ctx, [[x + 3, y + T], [x + 3, y + 4], [x + 29, y + 4], [x + 29, y + T]], "#c7ccd3");
  ell(ctx, x + 16, y + 17, 8, 8, "#9aa2ad"); line(ctx, x + 10, y + 17, x + 22, y + 17, "#6f7782", 1.5); line(ctx, x + 16, y + 11, x + 16, y + 23, "#6f7782", 1.5);
}
function lanterns(ctx, x, y, lc) { // an izakaya awning: red, a row of paper lanterns below
  ctx.fillStyle = "#b8282f"; ctx.fillRect(x, y, T, 7);
  ctx.fillStyle = "#2b1a1a"; ctx.fillRect(x, y, T, 2);
  if (lc % 2 === 0) { line(ctx, x + 16, y + 7, x + 16, y + 10, "#2b1a1a", 1); ctx.strokeStyle = OUT; ctx.lineWidth = 1; ell(ctx, x + 16, y + 15, 5, 6, "#ff8a3c"); ctx.fillStyle = "#2b1a1a"; ctx.fillRect(x + 12, y + 9, 8, 2); }
}
function drawTile(ctx, w, ch, c, r, x, y, lc) {
  const above = tile(w, c, r - 1);
  if (ch === "#" && on(TOWER, lc)) return plaza(ctx, x, y, r, lc); // the park at the tower's foot, at street level
  if (ch === "B" && on(TOWER, lc)) return vending(ctx, x, y);
  if (ch === "#" && on(BRIDGE, lc)) return deck(ctx, x, y, lc);
  if (ch === "B" && on(BRIDGE, lc)) return car(ctx, x, y);
  if (ch === "#" && on(SHIN, lc)) return r < 9 ? carriage(ctx, x, y, lc, r) : viaduct(ctx, x, y, r, lc);
  if (ch === "#" && on(SHIB, lc)) return crossing(ctx, x, y, r, lc);
  if (ch === "B" && on(SHIB, lc)) return vending(ctx, x, y);
  if (ch === "=" && on(SHIB, lc)) return signboard(ctx, x, y, lc);
  if (ch === "#") return building(ctx, x, y, c, r, lc, above, w);
  if (ch === "B") return acUnit(ctx, x, y);
  if (ch === "=") return lanterns(ctx, x, y, lc);
  if (ch === "E") { ctx.fillStyle = "#7d8794"; ctx.fillRect(x, y, T, 5); }
}

export const TOKYO = {
  ...rows,
  id: "tokyo",
  icon: "🗼",
  blurb: "Shibuya, the Shinkansen and Tokyo Tower",
  cover: "tower", // the landmark the home screen shows
  stars: 15,
  powers: {
    milk: ["Ramen", "🍜", "A 4 s trail of spilled ramen broth that slows the cats behind."],
    sits: ["Delivery Bike", "🛵", "Hop on a delivery bike: it rings its way to the cat just ahead."],
    pigeon: ["Origami Crane", "🕊️", "A paper crane flies you over everything for 2 s."],
    catnip: ["Sakura Cloud", "🌸", "A swirl of cherry blossom that makes cats running through it dizzy."],
  },
  theme: {
    sky(ctx, w, camX, viewW, viewTop, viewH, now) {
      const g = ctx.createLinearGradient(0, viewTop, 0, viewTop + viewH);
      if (w.twist) { g.addColorStop(0, "#5a4f9a"); g.addColorStop(0.55, "#e59ac0"); g.addColorStop(1, "#ffd6e2"); }
      else { g.addColorStop(0, "#232a66"); g.addColorStop(0.55, "#7a5ca8"); g.addColorStop(1, "#ff9a8b"); }
      ctx.fillStyle = g; ctx.fillRect(camX, viewTop, viewW, viewH);
      ctx.save(); ctx.translate(camX, 0);
      fuji(ctx, camX, viewW, w.twist);
      skyline(ctx, camX, viewW, 0.15, 60, 9.2 * T, w.twist ? "#7a6aa8" : "#4a3f78", false);
      skyline(ctx, camX, viewW, 0.35, 95, 10 * T, w.twist ? "#5d4f8a" : "#342c5c", true);
      if (w.twist) petals(ctx, viewW, viewTop, viewH, now);
      ctx.restore();
    },
    deco(ctx, w, d, x0, now) {
      if (d.kind === "tower") towerBack(ctx, x0);
      if (d.kind === "shibuya") shibuyaBack(ctx, x0, now);
      if (d.kind === "bridge") bridgeBack(ctx, x0);
    },
    tile: drawTile,
    column(ctx, w, c, lc, now) {
      if (on(BRIDGE, lc)) { // the bay under the bridge, and its piers
        ctx.fillStyle = "#2a4a86"; ctx.fillRect(c * T, 9 * T + 22, T, 3 * T);
        ctx.fillStyle = "rgba(255,255,255,.25)"; if ((lc + Math.floor(now / 400)) % 5 === 0) ctx.fillRect(c * T + 6, 10.6 * T, 18, 2);
        if (lc % 10 === 0) { ctx.fillStyle = "#c9ccd3"; ctx.fillRect(c * T + 8, 9 * T + 22, 16, 3 * T); }
        return;
      }
      const k = lc - SHIN.c - 2;
      if (k === 16 || k === 17) line(ctx, c * T, 8.6 * T, c * T + T, 8.6 * T, "#3a3f4a", 3); // the coupling between the cars
      if (tile(w, c, ROWS - 1) === ".") { // a gap's bouncy futon, airing over a rail
        ctx.fillStyle = "#2f3f73"; ctx.fillRect(c * T, ROWS * T - 22, T, 10);
        ctx.fillStyle = "#f4f1ea"; for (let s = 4; s < T; s += 10) ctx.fillRect(c * T + s, ROWS * T - 22, 4, 10);
      }
    },
    // Power-up reskins: the same rules, Tokyo's look and sound.
    ents: {
      milk(ctx, e) { // spilled ramen: broth, a few noodles
        ctx.save(); ctx.globalAlpha = Math.min(1, e.ttl);
        ell(ctx, e.x + 14, e.y + 4, 18, 4.5, "#c98a4b", false);
        ctx.strokeStyle = "#f6dc8c"; ctx.lineWidth = 1.4; ctx.beginPath();
        for (let k = 0; k < 3; k++) { const nx = e.x + 4 + k * 8; ctx.moveTo(nx, e.y + 4); ctx.quadraticCurveTo(nx + 2, e.y, nx + 4, e.y + 4); ctx.quadraticCurveTo(nx + 6, e.y + 7, nx + 8, e.y + 3); }
        ctx.stroke(); ctx.restore();
      },
      catnip(ctx, e, now) { // a swirl of cherry blossom
        ctx.save(); ctx.globalAlpha = Math.min(0.45, e.ttl * 0.3);
        ell(ctx, e.x, e.y, e.rad * 0.75, e.rad * 0.5, "#ffd6e2", false);
        ctx.globalAlpha = Math.min(0.9, e.ttl * 0.5);
        for (let k = 0; k < 14; k++) {
          const a = now / 600 + (k * Math.PI * 2) / 14, rr = e.rad * (0.25 + 0.45 * hash(k * 3));
          ctx.save(); ctx.translate(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.6); ctx.rotate(a * 2);
          for (let p = 0; p < 5; p++) { ctx.rotate((Math.PI * 2) / 5); ell(ctx, 0, -3, 2, 3, k % 2 ? "#ffb7c9" : "#ff8fb0", false); }
          ctx.restore();
        }
        ctx.restore();
      },
    },
    ride(ctx, run) { // a delivery scooter: the cat on the seat, its delivery box behind, a bell on the handlebar
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-27, -30, 15, 16, 2); ctx.fillStyle = "#e8452c"; ctx.fill(); ctx.stroke(); // the delivery box
      ctx.fillStyle = "#fff"; ctx.fillRect(-25, -24, 11, 3);
      line(ctx, 15, -6, 19, -30, "#3a3f4a", 2.4); // the steering column
      line(ctx, 15, -30, 23, -31, "#3a3f4a", 2.4); // the handlebar
      ell(ctx, 22, -34, 2.6, 2.6, "#ffd23f"); // the bell
      ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(-22, -12); ctx.quadraticCurveTo(-18, -16, -8, -14); ctx.lineTo(10, -13); ctx.lineTo(17, -8); ctx.lineTo(22, -4); ctx.closePath(); // the body
      ctx.fillStyle = "#f4f1ea"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e8452c"; ctx.fillRect(-19, -10, 34, 2.5);
      ell(ctx, 20, -12, 2.4, 2.4, "#fff6b0"); // headlight
      for (const wx of [-15, 16]) { ell(ctx, wx, -3.5, 4.6, 4.6, "#26262e"); ell(ctx, wx, -3.5, 1.8, 1.8, "#c8c8c8", false); line(ctx, wx, -3.5, wx + Math.cos(run) * 3.8, -3.5 + Math.sin(run) * 3.8, "#888", 1); }
    },
    fly(ctx, x, y, t) { // an origami crane: folded red paper, wings flapping, the cat hanging below
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
      const flap = Math.sin(t * 14) * 9;
      poly(ctx, [[-2, 0], [-6, -12 - flap], [6, -2]], "#c93a4f"); // far wing
      poly(ctx, [[-12, 0], [0, -4], [12, 0], [0, 4]], "#e84a5f"); // body
      poly(ctx, [[-10, 0], [-18, -8], [-14, 1]], "#e84a5f"); // tail
      poly(ctx, [[9, -1], [15, -12], [17, -11], [12, 1]], "#e84a5f"); // neck
      poly(ctx, [[15, -12], [20, -11], [17, -10]], "#c93a4f"); // head
      poly(ctx, [[-2, 0], [4, -14 - flap], [8, -1]], "#ff7088"); // near wing
      line(ctx, 0, 3, 0, 12, "#d8d2c4", 1); // the thread the cat holds
      ctx.restore();
    },
    fx: {
      milk: ["#c98a4b", "#f6dc8c"],
      catnip: ["#ffb7c9", "#ff8fb0", "#ffe0ea"],
      catnipShape: "leaf",
      pigeon: ["#e84a5f", "#ff7088", "#ffffff"],
      sits: "RING RING!",
    },
    sounds: { sits: "bell", slow: "slurp" },
  },
};
