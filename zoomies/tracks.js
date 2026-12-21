// Track building blocks; each map (maps/*.js) lays out its own track with them.
// Tracks are ASCII, one string per row (row 0 = top), built from segments laid side by side.
// The loop's last column runs straight into its first, so a lap is one pass through the string.
//   .  air                      #  building (solid)            B  chimney (solid)
//   =  café awning (one-way: you land on it from above, jump up through it)
//   E  Eiffel girder (one-way)  z  zipline: one-way, only after the clothesline snaps on lap 2
//   ?  item box (a cardboard box; you run through it)
//   f  fish (each cat collects its own, once a lap; fish buy outfits)
export const ROWS = 12;

export const seg = (text, deco) => {
  const rows = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (rows.length !== ROWS || rows.some((r) => r.length !== rows[0].length)) throw Error(`ragged segment:\n${text}`);
  return { rows, deco };
};

export function track(name, ...segs) {
  const rows = Array.from({ length: ROWS }, (_, r) => segs.map((s) => s.rows[r]).join(""));
  const decos = [];
  let c = 0;
  for (const s of segs) { if (s.deco) decos.push({ kind: s.deco, c, cols: s.rows[0].length }); c += s.rows[0].length; }
  return { name, rows, cols: rows[0].length, decos };
}

export const sky = (n, w = 30) => (".".repeat(w) + "\n").repeat(n);
