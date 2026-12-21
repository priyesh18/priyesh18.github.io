// Drawing primitives shared by the game's drawing (draw.js) and each map's look (maps/*.js).
export const OUT = "#1d1530";
export const ell = (ctx, x, y, rx, ry, fill, stroke = true) => {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
};
export const poly = (ctx, pts, fill) => {
  ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
};
export const line = (ctx, x1, y1, x2, y2, color, width) => {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
};
// A stable 0..1 noise from an integer: city layouts that look random but never change.
export const hash = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
