// The loading screen's last act: the cat napping in index.html (nap.png, there before any script) wakes up, stretches
// and dashes off, and the game shows. Drawn on a canvas over the picture, at the same spot and size.
import { drawCat } from "./draw.js";

const NAP = 400, STRETCH = 600, DASH = 400; // ms: a second and a bit, however fast the game loaded
const S = 3; // px per unit of the cat's drawing, as in e2e/nap.mjs

export function wake(calm) {
  const box = document.getElementById("loading"), cv = document.getElementById("wakeCat"), done = () => box.remove();
  const from = Number(box.dataset.at); // when the screen came up
  if (calm) return void setTimeout(done, Math.max(0, NAP + STRETCH - (performance.now() - from)));
  setTimeout(() => {
    const dpr = devicePixelRatio || 1, wd = cv.clientWidth, ht = cv.clientHeight, ctx = cv.getContext("2d"), t0 = performance.now();
    cv.width = wd * dpr; cv.height = ht * dpr;
    box.classList.add("awake");
    requestAnimationFrame(function frame(now) {
      const t = Math.max(0, now - t0), run = Math.max(0, t - STRETCH) / DASH;
      if (run >= 1) return done();
      ctx.setTransform(S * dpr, 0, 0, S * dpr, 0, 0); ctx.clearRect(0, 0, wd, ht);
      drawCat(ctx, 0, wd / S / 2 - 15 + run * run * (wd / S / 2 + 30), ht / S - 28, run ? { phase: t / 45, t: t / 1000 } : { pose: "stretch", t: 0.1 + (t / STRETCH) * 2.2 });
      requestAnimationFrame(frame);
    });
  }, Math.max(0, NAP - (performance.now() - from)));
}
