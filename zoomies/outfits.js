// Hats, glasses, collars and back items, bought with fish in the Wardrobe. Pure: shapes only, no DOM (the race server
// imports the ids). Each draw(ctx) runs in the cat's head frame (draw.js): the head's centre at 0, 0, radius 8 by 7.4,
// facing right, ears up to y -14 and more, the chin at y 7.4, the eye at 3.5, -1. So an outfit follows the head through
// every pose and breed. Back items have a frame of their own (BACKS).
import { OUT, ell, poly, line } from "./paint.js";

const curve = (ctx, x, y, qs, fill) => { // from x, y through quadratic curves [cx, cy, x, y]
  ctx.beginPath(); ctx.moveTo(x, y); for (const q of qs) ctx.quadraticCurveTo(...q);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.stroke();
};
const at = (ctx, x, y, a, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); fn(); ctx.restore(); };

export const HATS = [
  { id: "party", name: "Party hat", price: 80, draw: (ctx) => at(ctx, -0.5, -7, -0.18, () => {
    poly(ctx, [[-5.5, 0], [5.5, 0], [0, -15]], "#ff6b9d");
    line(ctx, -3.4, -5, 3.4, -5, "#ffd23f", 1.6); line(ctx, -1.6, -10, 1.6, -10, "#ffd23f", 1.6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 0, -15.5, 2.2, 2.2, "#ffd23f");
  }) },
  { id: "bucket", name: "Bucket hat", price: 90, draw: (ctx) => at(ctx, -0.5, -6.2, -0.12, () => {
    poly(ctx, [[-5.8, -2], [-4.6, -8.4], [4.6, -8.4], [5.8, -2]], "#5cc0a0");
    poly(ctx, [[-5.8, -3], [5.8, -3], [10, 1.6], [-10, 1.6]], "#5cc0a0");
    line(ctx, -7.4, -0.6, 7.4, -0.6, "rgba(29,21,48,.35)", 0.9);
  }) },
  { id: "beanie", name: "Beanie", price: 100, draw: (ctx) => at(ctx, -0.6, -5.4, -0.14, () => {
    ell(ctx, 0, -12, 2.8, 2.8, "#fff");
    curve(ctx, -7, -1, [[-7, -10.5, 0, -10.5], [7, -10.5, 7, -1]], "#e2574c");
    line(ctx, -2.6, -4.5, -2, -8.6, "rgba(29,21,48,.35)", 1); line(ctx, 2.6, -4.5, 2, -8.6, "rgba(29,21,48,.35)", 1);
    poly(ctx, [[-7.8, 0.4], [7.8, 0.4], [7.4, -3.6], [-7.4, -3.6]], "#fff");
  }) },
  { id: "beret", name: "Beret", price: 120, draw: (ctx) => at(ctx, -1, -7.5, -0.22, () => {
    line(ctx, 0.5, -3, 0.5, -5.5, OUT, 1.6);
    ell(ctx, 0, -1.5, 8.5, 3.2, "#c8344a");
    line(ctx, -7, -0.5, 6.5, 0.2, "rgba(0,0,0,.25)", 1);
  }) },
  { id: "boater", name: "Straw boater", price: 130, draw: (ctx) => at(ctx, -0.5, -6.4, -0.14, () => {
    ell(ctx, 0, 0, 11, 2.3, "#f5d98a");
    poly(ctx, [[-6, -0.4], [-6, -7], [6, -7], [6, -0.4]], "#f5d98a");
    poly(ctx, [[-6, -0.4], [-6, -3.4], [6, -3.4], [6, -0.4]], "#d8394c");
  }) },
  { id: "hachimaki", name: "Hachimaki", price: 140, draw: (ctx) => {
    poly(ctx, [[-7.4, -6], [-12.5, -2.5], [-11, -1]], "#f4f1ea"); poly(ctx, [[-7.4, -5.5], [-11.5, -8], [-12, -6]], "#f4f1ea"); // the knot's tails
    poly(ctx, [[-7.8, -3.2], [-6.6, -6.4], [5.6, -6.8], [7, -4.4]], "#f4f1ea");
    ctx.lineWidth = 0.8; ell(ctx, 3.4, -5.3, 1.2, 1.1, "#e23b3b", false);
  } },
  { id: "topi", name: "Gandhi topi", price: 160, draw: (ctx) => at(ctx, -0.5, -6.2, -0.1, () => {
    poly(ctx, [[-7.6, 0.6], [7.6, -0.4], [8.6, -7.4], [0.4, -5], [-8.2, -7.8]], "#faf8f0");
    line(ctx, -7.4, -1.6, 7.6, -2.4, "rgba(29,21,48,.3)", 0.9); // the band's fold
    line(ctx, -7.4, -6.6, 0.4, -4.2, "rgba(29,21,48,.3)", 0.9); line(ctx, 0.4, -4.2, 7.8, -6.4, "rgba(29,21,48,.3)", 0.9); // the crease on top
  }) },
  { id: "sombrero", name: "Sombrero", price: 180, draw: (ctx) => at(ctx, -0.8, -6, -0.1, () => {
    curve(ctx, -4.8, -1, [[-4.4, -12.5, 0, -12.5], [4.4, -12.5, 4.8, -1]], "#f0b64a");
    line(ctx, -4.2, -4.8, 4.2, -4.8, "#d8394c", 2.2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    curve(ctx, -15, -5, [[-13, 2, 0, 2], [13, 2, 15, -5], [8, -1.6, 0, -1.6], [-8, -1.6, -15, -5]], "#f0b64a");
    for (const x of [-9, -4.5, 0, 4.5, 9]) ell(ctx, x, 0.4 - x * x * 0.024, 1, 1, "#d8394c", false);
  }) },
  { id: "chef", name: "Chef's hat", price: 200, draw: (ctx) => at(ctx, -0.5, -6.5, -0.12, () => {
    ctx.lineWidth = 1.3;
    ell(ctx, -3.5, -7.5, 4, 3.8, "#fff"); ell(ctx, 3.5, -7.5, 4, 3.8, "#fff"); ell(ctx, 0, -10, 4.8, 4.2, "#fff");
    poly(ctx, [[-5, 0.3], [5, -0.3], [5, -5], [-5, -4.6]], "#fff");
  }) },
  { id: "pirate", name: "Pirate hat", price: 210, draw: (ctx) => at(ctx, -0.5, -6, -0.1, () => {
    curve(ctx, -12, -2, [[-6, -4, -5.5, -9], [0, -14.5, 5.5, -9], [6, -4, 12, -2], [0, 3.6, -12, -2]], "#322c42");
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 1.1; curve(ctx, -10, -1.7, [[0, 2.4, 10, -1.7]]);
    ctx.strokeStyle = OUT; ctx.lineWidth = 0.6;
    ell(ctx, 0, -6.6, 2.9, 2.6, "#fff", false); poly(ctx, [[-1.3, -5], [1.3, -5], [1.3, -2.8], [-1.3, -2.8]], "#fff");
    ell(ctx, -1.1, -6.4, 0.8, 0.9, OUT, false); ell(ctx, 1.1, -6.4, 0.8, 0.9, OUT, false);
  }) },
  { id: "wizard", name: "Wizard hat", price: 240, draw: (ctx) => at(ctx, -0.6, -6, -0.12, () => {
    curve(ctx, -6, -1, [[-2.6, -9, -2, -13], [-4, -17, -8, -16], [-1, -20.5, 2.4, -13], [3.6, -7, 6, -1]], "#6a4fd0");
    ell(ctx, 0, 0, 11, 2.2, "#6a4fd0");
    line(ctx, -5, -2.6, 5, -2.6, "#ffd23f", 1.8);
    for (const [x, y, r] of [[-0.6, -11.6, 1.1], [1.8, -7, 1.3], [-2, -6.2, 0.8]]) ell(ctx, x, y, r, r, "#ffd23f", false);
  }) },
  { id: "crown", name: "Crown", price: 250, draw: (ctx) => at(ctx, -0.5, -7, -0.12, () => {
    poly(ctx, [[-6, 0.4], [-6.6, -7.5], [-3.3, -3.8], [0, -8.6], [3.3, -4], [6.6, -7.8], [6, -0.4]], "#ffd23f");
    ctx.lineWidth = 0.8; ell(ctx, 0, -1.6, 1.4, 1.3, "#e23b6b"); ell(ctx, -3.6, -1.4, 0.9, 0.9, "#45a6ff"); ell(ctx, 3.6, -1.7, 0.9, 0.9, "#45a6ff");
  }) },
];

// A collar hugs the chin and the back of the head: where a neck would be in this rig, whatever the pose.
const P0 = [-7.4, 3.2], P1 = [-3.4, 10.2], P2 = [4.2, 7.6];
const band = (ctx, color) => {
  ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...P1, ...P2);
  ctx.strokeStyle = OUT; ctx.lineWidth = 4.4; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
};
// The point u (0..1) along the band and the way out from it.
const along = (u) => {
  const p = [0, 1].map((k) => (1 - u) ** 2 * P0[k] + 2 * (1 - u) * u * P1[k] + u * u * P2[k]);
  const d = [0, 1].map((k) => 2 * (1 - u) * (P1[k] - P0[k]) + 2 * u * (P2[k] - P1[k])), n = Math.hypot(...d);
  return [p, [-d[1] / n, d[0] / n]];
};

export const COLLARS = [
  { id: "bell", name: "Bell collar", price: 60, draw: (ctx) => {
    band(ctx, "#e64b4b");
    ell(ctx, 1.8, 10.6, 2.3, 2.3, "#ffd23f"); line(ctx, 0.6, 11.3, 3, 11.3, OUT, 0.8);
  } },
  { id: "garland", name: "Flower garland", price: 70, draw: (ctx) => {
    band(ctx, "#4fae5a");
    [0, 0.33, 0.66, 1].forEach((u, k) => {
      const [[x, y], [nx, ny]] = along(u), fx = x + nx, fy = y + ny;
      ell(ctx, fx, fy, 3.5, 3.5, OUT, false);
      for (let n = 0; n < 5; n++) ell(ctx, fx + Math.cos(n * 1.257 - 1.57) * 1.5, fy + Math.sin(n * 1.257 - 1.57) * 1.5, 1.35, 1.35, k % 2 ? "#fff" : "#ff7eb6", false);
      ell(ctx, fx, fy, 1, 1, "#ffd23f", false);
    });
  } },
  { id: "bandana", name: "Bandana", price: 80, draw: (ctx) => {
    band(ctx, "#2f7be0");
    poly(ctx, [[-5.5, 6.5], [3.6, 8.4], [-2, 14]], "#2f7be0");
    for (const [x, y] of [[-2.5, 8.4], [0.6, 9.4], [-1.6, 11.4]]) ell(ctx, x, y, 0.6, 0.6, "#fff", false);
  } },
  { id: "scarf", name: "Striped scarf", price: 90, draw: (ctx) => {
    poly(ctx, [[-7, 2.6], [-17, 5.6], [-16, 10.4], [-5.6, 6.8]], "#d8394c"); // the loose end, blown back
    line(ctx, -10.4, 4.6, -9.4, 7.3, "#ffe9b8", 1.8); line(ctx, -14, 5.7, -13.1, 8.6, "#ffe9b8", 1.8);
    ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...P1, ...P2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6.4; ctx.stroke(); ctx.strokeStyle = "#d8394c"; ctx.lineWidth = 4.4; ctx.stroke();
    for (const u of [0.2, 0.5, 0.8]) { const [[x, y], [nx, ny]] = along(u); line(ctx, x - nx * 1.3, y - ny * 1.3, x + nx * 1.3, y + ny * 1.3, "#ffe9b8", 1.8); }
  } },
  { id: "bowtie", name: "Bow tie", price: 110, draw: (ctx) => {
    band(ctx, "#e0306a");
    poly(ctx, [[1.6, 9.6], [-2.4, 7.2], [-2.2, 12.2]], "#e0306a"); poly(ctx, [[1.6, 9.6], [5.6, 7.4], [5.4, 12.2]], "#e0306a");
    ell(ctx, 1.6, 9.6, 1.4, 1.5, "#b81d52");
  } },
  { id: "pearls", name: "Pearls", price: 120, draw: (ctx) => {
    ctx.lineWidth = 1;
    for (const u of [0, 1, 0.18, 0.82, 0.34, 0.66, 0.5]) { // the middle one last, on top and biggest
      const [[x, y], [nx, ny]] = along(u), r = 2.4 - Math.abs(u - 0.5) * 1.4;
      ell(ctx, x + nx, y + ny, r, r, "#fdf6ec"); ell(ctx, x + nx - 0.5, y + ny + 0.6, r * 0.4, r * 0.4, "#d9c6dc", false);
    }
  } },
  { id: "medal", name: "Medal", price: 140, draw: (ctx) => {
    band(ctx, "#2f7be0");
    poly(ctx, [[-2.8, 7.4], [3.2, 7.4], [1.8, 11.4], [-1.2, 11.4]], "#2f7be0"); line(ctx, 0.2, 8, 0.3, 10.6, "#fff", 1.5);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 0.3, 13.2, 3.6, 3.6, "#ffd23f");
    ctx.lineWidth = 0.4; poly(ctx, [...Array(10)].map((_, k) => { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 1 : 2.4; return [0.3 + Math.cos(a) * r, 13.3 + Math.sin(a) * r]; }), "#fff");
  } },
  { id: "spiked", name: "Spiked collar", price: 150, draw: (ctx) => {
    band(ctx, "#4a4458");
    ctx.lineWidth = 0.8;
    for (const u of [0.12, 0.34, 0.56, 0.78]) {
      const [[x, y], [nx, ny]] = along(u), tx = ny, ty = -nx; // tangent
      poly(ctx, [[x + nx * 1.2 - tx * 1.3, y + ny * 1.2 - ty * 1.3], [x + nx * 1.2 + tx * 1.3, y + ny * 1.2 + ty * 1.3], [x + nx * 4, y + ny * 4]], "#d9dee3");
    }
  } },
];

// Seen from the side: a lens on the eye, the far one past the nose's bridge, an arm back to the ear.
const arm = (ctx, color, width = 1.3) => { line(ctx, 0, -1.6, -5.6, -3, OUT, width + 1.4); line(ctx, 0, -1.6, -5.6, -3, color, width); ctx.strokeStyle = OUT; };
const heart = (ctx, x, y, w, h, fill) => curve(ctx, x, y + h, [[x - w * 1.5, y - h * 0.1, x - w * 0.9, y - h * 0.8], [x - w * 0.3, y - h * 1.3, x, y - h * 0.4], [x + w * 0.3, y - h * 1.3, x + w * 0.9, y - h * 0.8], [x + w * 1.5, y - h * 0.1, x, y + h]], fill);
const ring = (ctx, x, y, rx, ry, color, lens) => { // a frame round a see-through lens
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ell(ctx, x, y, rx, ry, lens); ctx.strokeStyle = color; ctx.lineWidth = 1.4; ell(ctx, x, y, rx, ry); ctx.strokeStyle = OUT;
};

export const GLASSES = [
  { id: "round", name: "Round glasses", price: 80, draw: (ctx) => {
    arm(ctx, "#e0425e"); ring(ctx, 9.4, -1.2, 1.5, 3.4, "#e0425e", "rgba(255,255,255,.5)"); ring(ctx, 3.4, -1, 4, 4.2, "#e0425e", "rgba(255,255,255,.1)");
  } },
  { id: "hearts", name: "Heart glasses", price: 110, draw: (ctx) => {
    arm(ctx, "#ff4f8b"); ctx.lineWidth = 1.2;
    heart(ctx, 9.6, -1, 1.9, 4, "#ff4f8b"); heart(ctx, 3.2, -1, 4, 4.8, "#ff4f8b");
    line(ctx, 0.9, -3.2, 1.9, -3.8, "#fff", 1.2);
  } },
  { id: "aviators", name: "Aviators", price: 140, draw: (ctx) => {
    arm(ctx, "#ffd23f");
    const lens = (x, w) => { for (const [c, l] of [[OUT, 2.8], ["#ffd23f", 1.3]]) { ctx.strokeStyle = c; ctx.lineWidth = l; curve(ctx, x - w, -3.8, [[x, -5, x + w, -3.8], [x + w * 1.1, 2.8, x - w * 0.1, 3], [x - w * 1.2, 2, x - w, -3.8]], "#3d4a5c"); } };
    lens(9.6, 1.5); lens(3.4, 4);
    line(ctx, 1.4, -0.6, 3.8, -2.8, "rgba(255,255,255,.75)", 1.2);
  } },
  { id: "goggles", name: "Ski goggles", price: 170, draw: (ctx) => {
    line(ctx, -7, -2.6, 0, -1.4, OUT, 5); line(ctx, -7, -2.6, 0, -1.4, "#2f7be0", 2.8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
    curve(ctx, -1.2, -4.4, [[4, -7, 10.4, -4.6], [12, 0, 9.8, 2.6], [7.6, 1.2, 6, 3.2], [-1, 4.6, -1.2, -4.4]], "#fff");
    ctx.lineWidth = 0.8; curve(ctx, 0.4, -3.4, [[4.6, -5.2, 9.4, -3.5], [10.4, -0.4, 9, 1.1], [7, 0.4, 5.4, 1.9], [0.6, 2.6, 0.4, -3.4]], "#ff9a2e");
    line(ctx, 2.2, -0.6, 4.2, -3, "#fff", 1.3);
  } },
  { id: "monocle", name: "Monocle", price: 200, draw: (ctx) => {
    ctx.lineWidth = 1; ctx.strokeStyle = "#ffd23f"; curve(ctx, 0.2, 1.6, [[-1, 8, -5.5, 5.5]]); // its chain
    ring(ctx, 3.5, -1, 4.1, 4.3, "#ffd23f", "rgba(214,240,255,.15)");
    line(ctx, 1.4, -2.4, 2.4, -3.5, "#fff", 1);
  } },
];

// Back items: draw(ctx, t) runs in the body's frame, scaled to the breed: its centre at 0, 0, 13 by 7.8, facing right.
// The head covers everything past x 3, so they sit behind it.
export const BACKS = [
  { id: "backpack", name: "Backpack", price: 150, draw: (ctx) => {
    ctx.lineWidth = 3.6; curve(ctx, -1, -8, [[5, -2, 1.6, 7]]); ctx.strokeStyle = "#c9762b"; ctx.lineWidth = 2; curve(ctx, -1, -8, [[5, -2, 1.6, 7]]);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
    at(ctx, -5.6, -7, -0.08, () => {
      curve(ctx, -5.6, 2, [[-6.6, -9.5, 0, -9.5], [6.6, -9.5, 5.6, 2], [0, 3, -5.6, 2]], "#3f8fe0");
      poly(ctx, [[-3.6, 0.8], [-3.6, -3.2], [3.6, -3.2], [3.6, 0.8]], "#ffd23f");
      line(ctx, -4.6, -5.6, 4.6, -5.6, OUT, 1);
    });
  } },
  { id: "cape", name: "Superhero cape", price: 220, draw: (ctx, t) => {
    const f = Math.sin(t * 9) * 1.6, g = Math.sin(t * 9 - 1.2) * 2;
    curve(ctx, 5, -7, [[-6, -11, -13, -8 + f], [-18, -7 + f, -22, -9 + g], [-20.5, -2 + g, -22, 4 + g], [-14, 4 + f, -9, 4.5], [0, 5, 5, -1]], "#e0313f");
    line(ctx, -3, -3, -18, -3.4 + g, "rgba(29,21,48,.35)", 1.2); line(ctx, -2, 0.6, -17, 0.8 + g, "rgba(29,21,48,.35)", 1.2);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 3.4, -1.6, 1.9, 1.9, "#ffd23f");
  } },
  { id: "bee", name: "Bee wings", price: 300, draw: (ctx, t) => {
    for (const [x, c, w] of [[-3, OUT, 7], [-3, "#ffd23f", 4.4], [-3, OUT, 1.6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; curve(ctx, x, -6.6, [[x + 2.4, 0, x, 5.4]]); } // a striped belt
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
    const b = Math.sin(t * 40) * 0.14;
    for (const [a, l] of [[-0.05 + b, 8], [-0.75 - b, 8.6]]) at(ctx, -3, -7, a, () => { ell(ctx, 0, -l, 4.4, l, "rgba(205,236,255,.88)"); line(ctx, 0, -2, 0, -l * 1.4, "rgba(29,21,48,.4)", 0.9); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; });
  } },
  { id: "butterfly", name: "Butterfly wings", price: 400, draw: (ctx, t) => {
    const f = 0.86 + Math.sin(t * 11) * 0.14; // the flap, seen from the side
    const wing = (a, top, low) => at(ctx, -2, -5, a, () => { // dark wings with a bright middle, and pale dots on the rim
      ctx.scale(f, 1);
      curve(ctx, 0, 0, [[-16, -3, -16, 4], [-14, 10, -7.5, 7], [-3, 5, 0, 0]], "#2b2360"); curve(ctx, 0, 0, [[-1, -15, -8, -19], [-20, -24, -19, -11], [-17, -1, 0, 0]], "#2b2360");
      ctx.lineWidth = 0.1;
      curve(ctx, -3, 0.6, [[-13, -0.6, -13, 3.6], [-11.6, 7, -7.6, 4.8], [-4.6, 3.6, -3, 0.6]], low); curve(ctx, -2.4, -2.6, [[-3.4, -12, -8.6, -15.6], [-16, -18, -15.6, -10], [-13.6, -3.4, -2.4, -2.6]], top);
      line(ctx, -2.4, -2.6, -9, -11, "#2b2360", 1); line(ctx, -2.4, -2.6, -12, -6.6, "#2b2360", 1);
      for (const [x, y] of [[-12.6, -18.6], [-17, -15.4], [-17, -10], [-14.4, 6]]) ell(ctx, x, y, 0.9, 0.9, "#fff", false);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    });
    wing(0.5, "#3f86e0", "#d0539a"); wing(0, "#6db8ff", "#ff7ac0");
  } },
];

// Every kind of outfit: what is worn, saved, sent and sold all goes through this one list.
export const OUTFIT_KINDS = { hat: HATS, collar: COLLARS, glasses: GLASSES, back: BACKS };
for (const [kind, list] of Object.entries(OUTFIT_KINDS)) for (const o of list) o.kind = kind;
export const OUTFITS = Object.values(OUTFIT_KINDS).flat();
export const outfitById = (id) => OUTFITS.find((o) => o.id === id);
// { hat, collar, ... }: each kind's value from pick(kind).
export const eachKind = (pick) => Object.fromEntries(Object.keys(OUTFIT_KINDS).map((kind) => [kind, pick(kind)]));

// An outfit from anywhere (storage, another phone): only known ids of the right kind stay.
export const cleanOutfit = (o) => eachKind((kind) => (OUTFIT_KINDS[kind].some((x) => x.id === o?.[kind]) ? o[kind] : null));

const draw = (ctx, id, t) => { ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; outfitById(id)?.draw(ctx, t); };
// Draws what the cat wears on its head, in the head's frame: the collar first, the hat on top.
export function drawOutfit(ctx, outfit) {
  if (!outfit) return;
  ctx.save();
  for (const kind of ["collar", "glasses", "hat"]) draw(ctx, outfit[kind]);
  ctx.restore();
}
// Its back item, in the body's frame.
export function drawBack(ctx, outfit, t) { ctx.save(); draw(ctx, outfit.back, t); ctx.restore(); }
