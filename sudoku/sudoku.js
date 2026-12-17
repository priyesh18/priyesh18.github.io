// Pure sudoku logic, no DOM. A board is 81 numbers (0 = empty); candidates are 9-bit masks (bit d = digit d).
const R = (i) => (i / 9) | 0, C = (i) => i % 9, B = (i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
const range = (n) => [...Array(n).keys()];
// Units 0-8 are rows, 9-17 columns, 18-26 boxes.
export const UNITS = [
  ...range(9).map((r) => range(9).map((c) => r * 9 + c)),
  ...range(9).map((c) => range(9).map((r) => r * 9 + c)),
  ...range(9).map((b) => range(9).map((k) => (((b / 3) | 0) * 3 + ((k / 3) | 0)) * 9 + (b % 3) * 3 + (k % 3))),
];
export const PEERS = range(81).map((i) => range(81).filter((j) => j !== i && (R(j) === R(i) || C(j) === C(i) || B(j) === B(i))));
export const LEVELS = ["Easy", "Medium", "Hard", "Expert"];

const ALL = 0x3fe;
const bit = (d) => 1 << d;
const count = (m) => { let n = 0; for (; m; n++) m &= m - 1; return n; };
const digitsOf = (m) => range(10).filter((d) => d && m & bit(d));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const list = (a) => (a.length < 2 ? `${a[0]}` : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
export const cellName = (i) => `R${R(i) + 1}C${C(i) + 1}`;
export const unitName = (u) => (u < 9 ? `row ${u + 1}` : u < 18 ? `column ${u - 8}` : `box ${u - 17}`);

// A finished board: every row, column and box holds 1-9, and no given was changed. Needs no solution.
export const isSolved = (puzzle, values) =>
  Array.isArray(values) && values.length === 81 && puzzle.every((d, i) => !d || values[i] === d) &&
  UNITS.every((u) => new Set(u.map((i) => values[i])).size === 9 && u.every((i) => values[i] >= 1 && values[i] <= 9));

const seen = (v, i) => PEERS[i].reduce((m, p) => m | bit(v[p]), 0) & ALL;
export const candidates = (v) => v.map((d, i) => (d ? 0 : ALL & ~seen(v, i)));

// Backtracking, always branching on the cell with the fewest candidates.
function search(v, limit, random) {
  let n = 0, sol = null;
  const rec = () => {
    let best = -1, bm = 0, bn = 10;
    for (let i = 0; i < 81 && bn > 1; i++) {
      if (v[i]) continue;
      const m = ALL & ~seen(v, i), k = count(m);
      if (k < bn) { best = i; bm = m; bn = k; }
    }
    if (best < 0) { n++; sol ??= v.slice(); return n >= limit; }
    const ds = digitsOf(bm);
    if (random) shuffle(ds);
    for (const d of ds) { v[best] = d; if (rec()) { v[best] = 0; return true; } }
    v[best] = 0;
    return false;
  };
  rec();
  return { n, sol };
}
export const countSolutions = (v, limit = 2) => search(v.slice(), limit).n;
export const solve = (v) => search(v.slice(), 1).sol;

function* combos(a, k, s = 0, acc = []) {
  if (acc.length === k) { yield acc; return; }
  for (let i = s; i < a.length; i++) yield* combos(a, k, i + 1, [...acc, a[i]]);
}

// ---- Techniques. Each returns a step {name, level, place?:[i,d] | elim:[[i,mask]], need, band, cells, mask, digit?, line, habit}
// or undefined. need lists the [cells, digitMask] the step reads, so a hint can tell which earlier steps it relies on.
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const HABIT_HIDDEN = "Pick a digit and sweep a box (or a row or column): cross out every cell that already sees that digit. If only one cell survives, the digit goes there.";
const HABIT_NAKED = "For a crowded cell, list the digits its row, column and box already use. If eight are taken, the ninth is forced.";

// Every single on the board: hidden singles (boxes first, then lines), then naked singles.
function* singles(v, c) {
  for (const u of [...range(9).map((k) => 18 + k), ...range(18)]) {
    for (let d = 1; d <= 9; d++) {
      const spots = UNITS[u].filter((i) => c[i] & bit(d));
      if (spots.length === 1) yield { name: "Hidden single", level: 0, place: [spots[0], d], unit: u, need: [[UNITS[u], bit(d)]], habit: HABIT_HIDDEN };
    }
  }
  for (let i = 0; i < 81; i++) {
    if (count(c[i]) === 1) yield { name: "Naked single", level: 0, place: [i, digitsOf(c[i])[0]], need: [[[i], ALL]], habit: HABIT_NAKED };
  }
}

const nakedSubset = (k) => (v, c) => {
  for (let u = 0; u < 27; u++) {
    const open = UNITS[u].filter((i) => c[i] && count(c[i]) <= k);
    for (const set of combos(open, k)) {
      const m = set.reduce((a, i) => a | c[i], 0);
      if (count(m) !== k) continue;
      const elim = UNITS[u].filter((i) => !set.includes(i) && c[i] & m).map((i) => [i, c[i] & m]);
      if (!elim.length) continue;
      const ds = digitsOf(m), word = k === 2 ? "two" : "three";
      return {
        name: k === 2 ? "Naked pair" : "Naked triple", level: k === 2 ? 1 : 2, elim, need: [[set, ALL]], band: UNITS[u], cells: set, mask: m,
        line: `The outlined cells in ${unitName(u)} can only be ${list(ds)}, so the rest of ${unitName(u)} can't be ${ds.join(" or ")}.`,
        habit: `When ${word} cells in one row, column or box use only the same ${word} candidates, those digits are spoken for. Cross them off the rest of that unit.`,
      };
    }
  }
};

function hiddenPair(v, c) {
  for (let u = 0; u < 27; u++) {
    const spots = range(10).map((d) => (d ? UNITS[u].filter((i) => c[i] & bit(d)) : []));
    for (const [d1, d2] of combos(range(10).filter((d) => spots[d].length === 2), 2)) {
      if (spots[d1].join() !== spots[d2].join()) continue;
      const m = bit(d1) | bit(d2);
      const elim = spots[d1].filter((i) => c[i] & ~m).map((i) => [i, c[i] & ~m]);
      if (!elim.length) continue;
      return {
        name: "Hidden pair", level: 2, elim, need: [[UNITS[u], m]], band: UNITS[u], cells: spots[d1], mask: m,
        line: `In ${unitName(u)}, ${d1} and ${d2} only fit the outlined cells, so those cells can't be anything else.`,
        habit: "Look for two digits that can only go in the same two cells of a unit. That pair owns those cells, so anything else pencilled there is out.",
      };
    }
  }
}

// Box -> line ("pointing") and line -> box ("claiming") are the same idea from opposite sides.
const intersection = (pointing) => (v, c) => {
  for (const u of pointing ? range(9).map((k) => 18 + k) : range(18)) {
    for (let d = 1; d <= 9; d++) {
      const spots = UNITS[u].filter((i) => c[i] & bit(d));
      if (spots.length < 2) continue;
      const others = pointing
        ? [R, C].map((f, t) => spots.every((i) => f(i) === f(spots[0])) && t * 9 + f(spots[0])).filter((x) => x !== false)
        : spots.every((i) => B(i) === B(spots[0])) ? [18 + B(spots[0])] : [];
      for (const o of others) {
        const elim = UNITS[o].filter((i) => !UNITS[u].includes(i) && c[i] & bit(d)).map((i) => [i, bit(d)]);
        if (!elim.length) continue;
        return {
          name: pointing ? "Pointing" : "Box/line reduction", level: pointing ? 1 : 2, elim, need: [[UNITS[u], bit(d)]],
          band: [...UNITS[u], ...UNITS[o]], cells: spots, mask: bit(d), digit: d,
          line: `${cap(unitName(u))}'s ${d} can only go in ${unitName(o)}, so the rest of ${unitName(o)} can't be ${d}.`,
          habit: pointing
            ? "If a digit's options inside a box all line up in one row or column, that digit is claimed. No other cell on that line, outside the box, can take it."
            : "Check each row and column: if a digit's options all fall inside one box, the rest of that box can't have it.",
        };
      }
    }
  }
};

function xWing(v, c) {
  for (const [base, cross] of [[0, 9], [9, 0]]) {
    const at = base === 0 ? C : R;
    for (let d = 1; d <= 9; d++) {
      const lines = range(9).map((k) => UNITS[base + k].filter((i) => c[i] & bit(d)));
      for (const [a, b] of combos(range(9).filter((k) => lines[k].length === 2), 2)) {
        const xs = lines[a].map(at);
        if (xs.join() !== lines[b].map(at).join()) continue;
        const cells = [...lines[a], ...lines[b]];
        const elim = xs.flatMap((x) => UNITS[cross + x]).filter((i) => !cells.includes(i) && c[i] & bit(d)).map((i) => [i, bit(d)]);
        if (!elim.length) continue;
        const crossWord = cross === 9 ? "columns" : "rows";
        return {
          name: "X-wing", level: 3, elim, need: [[UNITS[base + a], bit(d)], [UNITS[base + b], bit(d)]],
          band: [...UNITS[base + a], ...UNITS[base + b], ...xs.flatMap((x) => UNITS[cross + x])], cells, mask: bit(d), digit: d,
          line: `In ${unitName(base + a)} and ${unitName(base + b)}, ${d} only fits the outlined corners, so the rest of ${crossWord} ${xs[0] + 1} and ${xs[1] + 1} can't be ${d}.`,
          habit: `Find a digit with exactly two spots in each of two lines, where the spots line up. The four corners form an X that locks the digit into those cross lines.`,
        };
      }
    }
  }
}

const firstSingle = (v, c) => singles(v, c).next().value;
const TECHNIQUES = [firstSingle, nakedSubset(2), intersection(true), intersection(false), hiddenPair, nakedSubset(3), xWing];
const logicStep = (v, c) => { for (const t of TECHNIQUES) { const s = t(v, c); if (s) return s; } };

function apply(s, v, c) {
  if (s.place) {
    const [i, d] = s.place;
    v[i] = d; c[i] = 0;
    for (const p of PEERS[i]) c[p] &= ~bit(d);
  } else for (const [i, m] of s.elim) c[i] &= ~m;
}

// Solve with techniques only; returns the steps taken and whether it finished.
export function logicSolve(puzzle) {
  const v = puzzle.slice(), c = candidates(v), steps = [];
  for (let s; v.includes(0) && (s = logicStep(v, c)); ) { steps.push(s); apply(s, v, c); }
  return { steps, solved: !v.includes(0) };
}

// 0 Easy … 3 Expert. Anything our techniques can't finish counts as Expert.
export function grade(puzzle) {
  const { steps, solved } = logicSolve(puzzle);
  return solved ? Math.max(0, ...steps.map((s) => s.level)) : 3;
}

const MIN_CLUES = [36, 30, 0, 0];
export function generate(level, deadline = Infinity) {
  while (Date.now() < deadline) {
    const solution = search(Array(81).fill(0), 1, true).sol;
    const p = solution.slice();
    let clues = 81;
    for (const i of shuffle(range(41))) {
      if (clues <= MIN_CLUES[level]) break;
      const j = 80 - i, keep = [p[i], p[j]];
      p[i] = p[j] = 0;
      if (countSolutions(p) !== 1 || grade(p) > level) [p[i], p[j]] = keep;
      else clues -= i === j ? 1 : 2;
    }
    if (grade(p) === level) return { puzzle: p, solution };
  }
  return null;
}

// The steps behind the next placement: the earlier eliminations it really relies on, then the placement.
// Each step carries snap, the candidates just before it. Of all singles available, the one with the shortest chain wins.
const removes = (p, [cells, m]) => p.elim.some(([j, x]) => x & m && cells.includes(j));
export function hintChain(values) {
  const v = values.slice(), c = candidates(v), pre = [];
  for (let s; (s = logicStep(v, c)); apply(s, v, c)) {
    if (!s.place) { pre.push({ ...s, snap: c.slice() }); continue; }
    let best = null;
    for (const fin of singles(v, c)) {
      const kept = [{ ...fin, snap: c.slice() }];
      for (let k = pre.length - 1; k >= 0; k--) if (kept.some((s) => s.need.some((n) => removes(pre[k], n)))) kept.unshift(pre[k]);
      if (!best || kept.length < best.length) best = kept;
      if (best.length === 1) break;
    }
    return best;
  }
  return null;
}

// The next move for a player: a nudge, then one short line per step, each with what to show on the board.
// Text never names cells by code; the board rings and bands them instead.
export function nextHint(values, solution) {
  const chain = hintChain(values), c0 = candidates(values);
  if (!chain) {
    const i = range(81).filter((k) => !values[k]).sort((a, b) => count(c0[a]) - count(c0[b]))[0], d = solution[i];
    return {
      technique: "Reveal", cell: i, value: d,
      habit: "When you're stuck, look first at the cells with the fewest candidates. That's where advanced patterns tend to show up.",
      nudge: { text: "This one needs a technique beyond the hint toolkit. The ringed cell has the fewest options.", band: [i], ring: i },
      steps: [{ title: "Reveal", text: `No simple pattern from here. The ringed cell is ${d}.`, band: [i], ring: i, ghosts: [[i, d]], struck: [] }],
    };
  }
  const fin = chain.at(-1), pre = chain.slice(0, -1), [i, d] = fin.place, hidden = fin.unit != null;
  const band = hidden ? UNITS[fin.unit] : [i, ...PEERS[i]];
  const steps = pre.map((s) => ({
    title: s.name, text: s.line, band: s.band, outline: s.cells, digit: s.digit,
    ghosts: s.cells.flatMap((j) => digitsOf(s.snap[j] & s.mask).map((x) => [j, x])),
    struck: s.elim.flatMap(([j, m]) => digitsOf(m).map((x) => [j, x])),
  }));
  steps.push(hidden
    ? {
        title: fin.name, text: `${pre.length ? "Now " : ""}${d} fits only one cell in ${unitName(fin.unit)}.`, band, ring: i, digit: d,
        ghosts: [[i, d]], struck: band.filter((j) => j !== i && c0[j] & bit(d)).map((j) => [j, d]),
      }
    : {
        title: fin.name, band, ring: i, ghosts: [[i, d]], struck: digitsOf(c0[i] & ~bit(d)).map((x) => [i, x]),
        text: pre.length ? `That leaves the ringed cell only one option: ${d}.` : `The ringed cell can only be ${d}. Its row, column and box hold every other digit.`,
      });
  const first = pre.length ? ` It takes ${pre.length === 1 ? "one step" : `${pre.length} steps`} to see.` : "";
  return {
    technique: [...new Set(chain.map((s) => s.name))].join(" → "), cell: i, value: d, habit: (pre.at(-1) ?? fin).habit,
    nudge: hidden
      ? { text: `Look at ${unitName(fin.unit)}. Where can a ${d} go?${first}`, band }
      : { text: `Look at the ringed cell. What can it be?${first}`, band, ring: i },
    steps,
  };
}
