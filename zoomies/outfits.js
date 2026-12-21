// Hats and collars, bought with fish in the Wardrobe. Pure: shapes only, no DOM (the race server imports the ids).
// Each draw(ctx) runs in the cat's head frame (draw.js): the head's centre at 0, 0, radius 8 by 7.4, facing right,
// ears up to y -14 and more, the chin at y 7.4. So an outfit follows the head through every pose and breed.
import { OUT, ell, poly, line } from "./paint.js";

const at = (ctx, x, y, a, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); fn(); ctx.restore(); };

export const HATS = [
  { id: "party", name: "Party hat", price: 80, draw: (ctx) => at(ctx, -0.5, -7, -0.18, () => {
    poly(ctx, [[-5.5, 0], [5.5, 0], [0, -15]], "#ff6b9d");
    line(ctx, -3.4, -5, 3.4, -5, "#ffd23f", 1.6); line(ctx, -1.6, -10, 1.6, -10, "#ffd23f", 1.6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ell(ctx, 0, -15.5, 2.2, 2.2, "#ffd23f");
  }) },
  { id: "beret", name: "Beret", price: 120, draw: (ctx) => at(ctx, -1, -7.5, -0.22, () => {
    line(ctx, 0.5, -3, 0.5, -5.5, OUT, 1.6);
    ell(ctx, 0, -1.5, 8.5, 3.2, "#c8344a");
    line(ctx, -7, -0.5, 6.5, 0.2, "rgba(0,0,0,.25)", 1);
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
  { id: "chef", name: "Chef's hat", price: 200, draw: (ctx) => at(ctx, -0.5, -6.5, -0.12, () => {
    ctx.lineWidth = 1.3;
    ell(ctx, -3.5, -7.5, 4, 3.8, "#fff"); ell(ctx, 3.5, -7.5, 4, 3.8, "#fff"); ell(ctx, 0, -10, 4.8, 4.2, "#fff");
    poly(ctx, [[-5, 0.3], [5, -0.3], [5, -5], [-5, -4.6]], "#fff");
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
  { id: "bandana", name: "Bandana", price: 80, draw: (ctx) => {
    band(ctx, "#2f7be0");
    poly(ctx, [[-5.5, 6.5], [3.6, 8.4], [-2, 14]], "#2f7be0");
    for (const [x, y] of [[-2.5, 8.4], [0.6, 9.4], [-1.6, 11.4]]) ell(ctx, x, y, 0.6, 0.6, "#fff", false);
  } },
  { id: "bowtie", name: "Bow tie", price: 110, draw: (ctx) => {
    band(ctx, "#e0306a");
    poly(ctx, [[1.6, 9.6], [-2.4, 7.2], [-2.2, 12.2]], "#e0306a"); poly(ctx, [[1.6, 9.6], [5.6, 7.4], [5.4, 12.2]], "#e0306a");
    ell(ctx, 1.6, 9.6, 1.4, 1.5, "#b81d52");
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

for (const h of HATS) h.kind = "hat";
for (const c of COLLARS) c.kind = "collar";
export const OUTFITS = [...HATS, ...COLLARS];
export const outfitById = (id) => OUTFITS.find((o) => o.id === id);

// An outfit from anywhere (storage, another phone): only known ids of the right kind stay.
export const cleanOutfit = (o) => {
  const pick = (list, id) => (list.some((x) => x.id === id) ? id : null);
  return { hat: pick(HATS, o?.hat), collar: pick(COLLARS, o?.collar) };
};

// Draws what the cat wears, in its head frame: the collar first, the hat on top.
export function drawOutfit(ctx, outfit) {
  if (!outfit) return;
  ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
  outfitById(outfit.collar)?.draw(ctx);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
  outfitById(outfit.hat)?.draw(ctx);
  ctx.restore();
}
