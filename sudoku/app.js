import { PEERS, UNITS, LEVELS, cellName, nextHint, solve } from "./sudoku.js";

const $ = (id) => document.getElementById(id);
const LIVES = { classic: 0, normal: 3, hardcore: 5 };
// The ids predate the names; kept so saved games, best times and the race server still match.
const MODE_NAME = { classic: "Classic", normal: "Strikes", hardcore: "Survival" };
const RACE_HINTS = 3, HINT_PENALTY = 30000;
const COLORS = ["#22c55e", "#3b82f6", "#f97316", "#d946ef"];
const RACE_URL = location.hostname === "localhost" ? "ws://localhost:8787" : "wss://sudoku-race.safal-priyesh.workers.dev";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const ic = (n, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const ME = store.get("sudoku-player") ?? crypto.randomUUID();
store.set("sudoku-player", ME);

// A race lives in the URL (#race=CODE) and its own save, so the solo game in sudoku-game survives it.
let raceCode = location.hash.match(/^#race=([A-Z0-9]{4,12})$/)?.[1] ?? null;
let S = raceCode ? store.get("sudoku-race-game") : store.get("sudoku-game"); // the whole game; saved on every change
if (raceCode && S?.race?.code !== raceCode) S = null;
if (S?.hint && !S.hint.steps) S.hint = null; // saved by an older version
let sel = -1, focusDigit = 0, notesMode = false, flash = null, popped = -1, shine = [];
let chosenMode = S?.mode ?? "classic", chosenLevel = S?.level ?? 0, raceOn = false, rematch = false, making = false;
let ws = null, room = null, raceStart = 0, creating = null, refused = false, synced = false;
const save = () => S && store.set(S.race ? "sudoku-race-game" : "sudoku-game", S);
const commit = () => { save(); render(); report(); };

const fresh = (level, mode, puzzle, solution) => ({
  level, mode, puzzle, solution, values: puzzle.slice(), notes: Array(81).fill(0),
  lives: LIVES[mode], elapsed: 0, undo: [], status: "playing", hint: null, hintsUsed: 0, mistakes: 0,
});

// ---- build the board and keypad once
const cells = Array.from({ length: 81 }, (_, i) => {
  const b = document.createElement("button");
  b.className = "cell"; b.dataset.r = (i / 9) | 0; b.dataset.c = i % 9;
  b.onclick = () => { sel = i; focusDigit = 0; render(); };
  $("grid").append(b);
  return b;
});
const keys = Array.from({ length: 9 }, (_, k) => {
  const b = document.createElement("button");
  b.onclick = () => input(k + 1);
  $("pad").append(b);
  return b;
});

// ---- moves
const snapshot = () => { S.undo.push({ values: S.values.slice(), notes: S.notes.slice() }); if (S.undo.length > 300) S.undo.shift(); };
const playing = () => S?.status === "playing";

function input(d) {
  if (!playing()) return;
  // No empty cell selected: the keypad just highlights every copy of that digit.
  if (sel < 0 || S.values[sel] === S.solution[sel]) { sel = -1; focusDigit = d; return render(); }
  if (notesMode) { snapshot(); S.notes[sel] ^= 1 << d; return commit(); }
  if (S.values[sel] === d) return; // the same red digit again changes nothing: no undo step, no extra mistake
  if (S.solution[sel] !== d) {
    S.mistakes = (S.mistakes ?? 0) + 1;
    // Classic keeps the wrong digit on the board in red, for undo or erase to take back.
    if (S.mode === "classic") { snapshot(); S.values[sel] = d; flash = { i: sel, d }; setTimeout(() => { flash = null; render(); }, 700); return commit(); }
    S.lives--;
    flash = { i: sel, d };
    setTimeout(() => { flash = null; render(); }, 700);
    if (S.lives <= 0) end("lost");
    return commit();
  }
  snapshot();
  place(sel, d);
  commit();
}

function place(i, d) {
  S.values[i] = d; S.notes[i] = 0;
  for (const p of PEERS[i]) S.notes[p] &= ~(1 << d);
  S.hint = null;
  popped = i;
  shine = UNITS.filter((u) => u.includes(i) && u.every((k) => S.values[k] === S.solution[k])).flat();
  if (S.values.every((v, k) => v === S.solution[k])) end("won");
}

function erase() {
  if (!playing() || sel < 0) return;
  if (S.values[sel] && S.values[sel] !== S.solution[sel]) { snapshot(); S.values[sel] = 0; return commit(); }
  if (S.values[sel] || !S.notes[sel]) return;
  snapshot(); S.notes[sel] = 0; commit();
}

function undo() {
  if (!playing() || !S.undo.length) return;
  Object.assign(S, S.undo.pop(), { hint: null }); // lives are never refunded
  commit();
}

// ---- hints: a nudge, then one step at a time, then place
const hintsLeft = () => (S.race ? RACE_HINTS - S.hintsUsed : Infinity);
function hint() {
  if (!playing()) return;
  if (S.hint) return hintMore();
  if (hintsLeft() <= 0) return;
  if (S.mode === "hardcore") { if (S.lives <= 1) return; S.lives--; }
  if (S.race) S.hintsUsed++; // each opened hint adds HINT_PENALTY to the race time
  S.hint = { ...nextHint(S.values.map((v, k) => (v === S.solution[k] ? v : 0)), S.solution), step: 0 }; // red digits never feed a hint
  commit();
}
const hintStep = (by) => { S.hint.step = Math.max(0, Math.min(S.hint.steps.length, S.hint.step + by)); commit(); };
const hintMore = () => hintStep(1);
function hintApply() {
  const { cell, value } = S.hint;
  snapshot(); sel = cell; place(cell, value); commit();
}

// ---- game end
function end(status) {
  S.status = status; S.hint = null;
  const time = S.elapsed + (S.hintsUsed ?? 0) * HINT_PENALTY;
  const key = `${S.level}-${S.mode}`, best = store.get("sudoku-best") ?? {};
  const won = status === "won", record = won && !(best[key] <= time);
  if (record) { best[key] = time; store.set("sudoku-best", best); }
  if (S.race) send(won ? { type: "finish", values: S.values, hints: S.hintsUsed } : { type: "out" });
  $("endEmoji").innerHTML = ic(won ? "trophy" : "heart-crack");
  $("endEmoji").classList.toggle("lost", !won);
  $("endTitle").textContent = won ? "Solved!" : "Out of lives";
  $("endTime").textContent = won ? fmt(time) : "";
  $("endTime").hidden = $("endBadge").hidden = !won;
  $("endBadge").innerHTML = record ? `${ic("star", "fill")}New best!` : `Best ${fmt(best[key])}`;
  $("endBadge").classList.toggle("new", record);
  $("endText").textContent = won
    ? `${gameName(S.level, S.mode)}${S.hintsUsed ? ` · ${S.hintsUsed} hint${S.hintsUsed > 1 ? "s" : ""} (+${S.hintsUsed * 30}s)` : ""}`
    : S.race ? "You're out of this race. Watch how the others do." : "That puzzle got you. Try it again from the start, or pick a new one.";
  $("retryBtn").hidden = won || !!S.race;
  save();
  render();
  if (!$("endDlg").open) $("endDlg").showModal();
  if (won) confetti();
}

function confetti() {
  if (reduceMotion.matches) return;
  for (let k = 0; k < 90; k++) {
    const p = document.createElement("i");
    p.className = "confetti";
    p.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 90% 60%);animation-delay:${Math.random() * 0.5}s;--x:${(Math.random() - 0.5) * 40}vw;--r:${Math.random() * 900}deg`;
    $("endDlg").append(p); // inside the dialog so it draws above the modal's top layer
    setTimeout(() => p.remove(), 3200);
  }
}

// ---- new game
const worker = new Worker("worker.js", { type: "module" });
// The sheet only collects choices (Solo/Race, level, mode); nothing starts until Play.
function openNew() {
  const best = store.get("sudoku-best") ?? {}, race = raceOn || rematch;
  $("kind").hidden = rematch;
  for (const b of $("kind").children) b.setAttribute("aria-pressed", (b.dataset.race === "1") === raceOn);
  $("raceNote").hidden = !raceOn || rematch;
  for (const b of $("modes").children) b.setAttribute("aria-pressed", b.dataset.mode === chosenMode);
  const hints = race ? "3 hints, +30s each" : "hints are free";
  $("modeNote").textContent = {
    classic: `No lives · mistakes show in red, undo fixes them · ${hints}`,
    normal: `3 mistakes and you're out · ${hints}`,
    hardcore: `5 lives, spent by mistakes and hints${race ? ` · ${hints}` : ""}`,
  }[chosenMode];
  $("levels").replaceChildren(...LEVELS.map((name, level) => {
    const b = document.createElement("button");
    b.className = "tile"; b.style.setProperty("--c", COLORS[level]);
    b.setAttribute("aria-pressed", level === chosenLevel);
    const t = best[`${level}-${chosenMode}`];
    b.innerHTML = `<b>${name}</b><small>${t ? `${ic("trophy")}Best ${fmt(t)}` : "No best yet"}</small>${ic("check", "tick")}`;
    b.onclick = () => { chosenLevel = level; openNew(); };
    return b;
  }));
  $("playBtn").style.setProperty("--c", COLORS[chosenLevel]);
  $("playBtn").textContent = making ? "Making a puzzle…" : rematch ? "Start rematch" : raceOn ? "Create race" : "Play";
  $("playBtn").disabled = making;
  $("newCancel").hidden = !playing() && !rematch;
  if (!$("newDlg").open) $("newDlg").showModal();
}
function start() {
  const level = chosenLevel;
  const [re, race] = [rematch, raceOn]; // closing newDlg resets `rematch`
  making = true; openNew();
  worker.onmessage = ({ data }) => {
    making = false;
    $("newDlg").close();
    const game = { puzzle: data.puzzle, level, mode: chosenMode };
    if (re) return send({ type: "rematch", ...game });
    if (race) return joinRace(newCode(), game);
    S = fresh(level, chosenMode, data.puzzle, data.solution);
    sel = -1;
    commit();
  };
  worker.postMessage(level);
}
for (const b of $("modes").children) b.onclick = () => { chosenMode = b.dataset.mode; openNew(); };
for (const b of $("kind").children) b.onclick = () => { raceOn = b.dataset.race === "1"; openNew(); };
$("playBtn").onclick = start;
$("newDlg").addEventListener("cancel", (e) => { if (!playing() && !rematch) e.preventDefault(); }); // no game to go back to
$("newDlg").addEventListener("close", () => { rematch = false; });
$("newCancel").onclick = () => $("newDlg").close();
$("newBtn").onclick = () => {
  if (S?.race && playing() && !confirm("Leave this race? You'll be marked out.")) return;
  if (S?.race) leaveRace();
  openNew();
};
$("retryBtn").onclick = () => { S = fresh(S.level, S.mode, S.puzzle, S.solution); sel = -1; $("endDlg").close(); commit(); };
$("againBtn").onclick = () => {
  if (S?.race) { rematch = true; return openNew(); } // newDlg opens above the end dialog
  $("endDlg").close(); openNew();
};
$("endDlg").addEventListener("cancel", (e) => e.preventDefault());

// ---- race: one WebSocket to the room; the server's `state` message is the only thing we render from
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const send = (msg) => ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg));
const myName = () => store.get("sudoku-name") ?? "";

function joinRace(code, game = null) {
  raceCode = code; creating = game; refused = false; room = null; raceStart = 0;
  history.replaceState(null, "", `#race=${code}`);
  $("lobbyStatus").textContent = "Connecting…";
  renderRace();
  if (!S?.race && !$("lobbyDlg").open) $("lobbyDlg").showModal(); // a reloaded race game keeps playing while we reconnect
  connect();
}

function connect() {
  const sock = (ws = new WebSocket(`${RACE_URL}/room/${raceCode}`));
  sock.onopen = () => { synced = false; send({ type: "join", id: ME, name: myName(), ...creating }); };
  sock.onmessage = (e) => onState(JSON.parse(e.data));
  // Phones drop sockets when they sleep: keep coming back with the same id until we leave.
  sock.onclose = () => { if (ws === sock && raceCode && !refused) setTimeout(() => ws === sock && connect(), 2000); };
}

function leaveRace() {
  if (S?.race && playing()) send({ type: "out" });
  const sock = ws;
  ws = null; raceCode = null; room = null; creating = null;
  sock?.close();
  store.set("sudoku-race-game", null);
  history.replaceState(null, "", location.pathname + location.search);
  for (const d of ["lobbyDlg", "endDlg", "countDlg"]) $(d).close();
  S = store.get("sudoku-game"); sel = -1; chosenMode = S?.mode ?? chosenMode;
  render();
  if (!S) openNew();
}

function onState(st) {
  if (st.error) {
    if (!room) { refused = true; ws?.close(); } // our join was turned away
    $("lobbyStatus").textContent = st.error;
    if (!$("lobbyDlg").open && !room) $("lobbyDlg").showModal();
    return;
  }
  room = st; creating = null;
  const mine = st.players.some((p) => p.id === ME);
  if (st.phase !== "lobby" && mine && S?.race?.round !== st.round) {
    // A new round (first start or a rematch): everyone builds the board from the server's puzzle.
    S = fresh(st.level, st.mode, st.puzzle, solve(st.puzzle));
    S.race = { code: raceCode, round: st.round };
    S.status = "waiting";
    sel = -1; notesMode = false;
    for (const d of ["newDlg", "endDlg"]) $(d).close();
    save();
  }
  if (st.startIn != null) raceStart = Date.now() + st.startIn;
  if (S?.race?.round === st.round && !synced) {
    // Catch the server up once after each (re)connect; it ignores anything it already has.
    synced = true;
    const me = st.players.find((p) => p.id === ME);
    if (S.status === "won" && me?.ms == null) send({ type: "finish", values: S.values, hints: S.hintsUsed });
    else if (S.status === "lost" && !me?.out) send({ type: "out" });
    else report();
  }
  const inLobby = st.phase === "lobby";
  if (inLobby && !$("lobbyDlg").open) $("lobbyDlg").showModal();
  if (!inLobby && mine && $("lobbyDlg").open) $("lobbyDlg").close();
  if (S?.race && S.status === "waiting" && !$("countDlg").open) $("countDlg").showModal();
  render();
}

// Send our progress; cheap enough to do on every change.
function report() {
  if (!S?.race || S.status !== "playing") return;
  send({ type: "progress", filled: S.values.filter((v, k) => v && v === S.solution[k]).length, mistakes: S.mistakes ?? 0, hints: S.hintsUsed });
}

// A player's color comes from their id, so it stays put when the standings reorder.
const AVATAR = [...COLORS, "#eab308", "#06b6d4", "#ef4444", "#8b5cf6"];
function avatar(p) {
  const a = document.createElement("span");
  a.className = p.id === room.host ? "avatar host" : "avatar";
  a.textContent = [...p.name][0]?.toUpperCase() ?? "?";
  a.style.background = AVATAR[[...p.id].reduce((h, c) => h + c.charCodeAt(0), 0) % AVATAR.length];
  if (p.id === room.host) { a.insertAdjacentHTML("beforeend", ic("crown", "crown")); a.setAttribute("role", "img"); a.setAttribute("aria-label", "host"); } else a.setAttribute("aria-hidden", "true");
  return a;
}
const gameName = (level, mode) => `${LEVELS[level]} · ${MODE_NAME[mode]}`;

// variant: "lobby" (who's in), "race" (rank and progress)
function playerRows(variant) {
  return room.players.map((p, k) => {
    const li = document.createElement("li"), who = document.createElement("span"), name = document.createElement("span"), info = document.createElement("small");
    const lobby = variant === "lobby", gone = !p.online && p.time == null;
    name.className = "name"; who.className = "who";
    name.textContent = p.name; // names come from other players: text only
    if (p.id === ME) name.append(Object.assign(document.createElement("span"), { className: "tag", textContent: "you" }));
    info.innerHTML = lobby ? (p.online ? "" : "left") // numbers and fixed words only, never the name
      : p.time != null ? `${ic("check")}${fmt(p.time)}${p.hints ? ` (${p.hints} hint${p.hints > 1 ? "s" : ""})` : ""}`
      : p.out ? `${ic("x")}out` : !p.online ? "left" : `${p.filled}/81${p.mistakes ? ` · ${p.mistakes}${ic("x")}` : ""}`;
    li.className = (gone ? "gone" : "") + (p.id === ME ? " me" : "");
    li.style.setProperty("--p", lobby || p.out ? 0 : p.filled / 81);
    who.append(name);
    if (info.textContent) who.append(info);
    if (!lobby) li.append(Object.assign(document.createElement("span"), { className: "rank", textContent: p.out || gone ? "" : k + 1 }));
    li.append(avatar(p), who);
    return li;
  });
}

// Top three finishers on blocks, in 2-1-3 order.
function podium() {
  const top = room.players.filter((p) => p.time != null).slice(0, 3);
  $("podium").replaceChildren(...[1, 0, 2].filter((k) => top[k]).map((k) => {
    const d = document.createElement("div"), n = document.createElement("b"), t = document.createElement("small"), b = document.createElement("span");
    d.className = `step s${k}`; n.textContent = top[k].name; t.textContent = fmt(top[k].time);
    b.className = "block"; b.innerHTML = `<span class="medal">${k + 1}</span>`;
    d.append(avatar(top[k]), n, t, b);
    return d;
  }));
  return top.length;
}

function renderRace() {
  const racing = !!(S?.race && room && S.status !== "waiting");
  $("rivals").hidden = !racing || $("endDlg").open;
  $("standings").hidden = !S?.race;
  $("leaveBtn").hidden = !S?.race;
  $("againBtn").innerHTML = S?.race ? `${ic("flag")}Rematch` : "New game";
  $("againBtn").hidden = !!S?.race && !(room?.host === ME && room.phase === "over");
  $("nameIn").value ||= myName();
  if (!room) { $("podium").replaceChildren(); return $("lobbyList").replaceChildren(); }
  const lobby = room.phase === "lobby";
  $("rivals").replaceChildren(...playerRows("race"));
  $("standings").replaceChildren(...playerRows("race").slice(S?.race ? podium() : 0));
  $("lobbyList").replaceChildren(...playerRows("lobby"));
  $("lobbyCount").textContent = `${room.players.length}/8`;
  $("countGame").textContent = gameName(room.level, room.mode);
  $("lobbyGame").innerHTML = (room.mode === "hardcore" ? ic("flame") : "") + gameName(room.level, room.mode);
  $("lobbyDlg").style.setProperty("--accent", COLORS[room.level]); // the lobby wears the race's level, not the solo game behind it
  const host = room.host === ME, online = room.players.filter((p) => p.online).length;
  $("startBtn").hidden = !host || !lobby || online < 2;
  $("shareBtn").hidden = !lobby;
  $("shareBtn").classList.toggle("alt", !$("startBtn").hidden);
  if (lobby) $("lobbyStatus").textContent = !host ? "Waiting for the host to start…" : online < 2 ? "Invite at least one friend to start." : "Everyone in? Start the race.";
  if (room.phase === "over" && S?.race) $("endTitle").textContent = S.status === "won" ? "Race over" : $("endTitle").textContent;
}

$("startBtn").onclick = () => send({ type: "start" });
$("lobbyLeave").onclick = leaveRace;
$("leaveBtn").onclick = leaveRace;
for (const d of ["lobbyDlg", "countDlg"]) $(d).addEventListener("cancel", (e) => e.preventDefault());
$("nameIn").onchange = () => { store.set("sudoku-name", $("nameIn").value.trim()); send({ type: "name", name: $("nameIn").value }); };
$("shareBtn").onclick = async () => {
  const url = location.href;
  try {
    if (navigator.share) await navigator.share({ title: "Race me at sudoku", url });
    else { await navigator.clipboard.writeText(url); $("lobbyStatus").textContent = "Link copied. Send it to your friends."; }
  } catch {} // share sheet dismissed
};

// ---- render
function render() {
  renderRace();
  if (!S) return;
  document.body.dataset.level = S.level;
  $("levelName").textContent = LEVELS[S.level];
  $("modeTag").toggleAttribute("hidden", S.mode !== "hardcore"); // an <svg> has no .hidden property
  $("timer").textContent = fmt(S.elapsed);
  $("lives").hidden = S.mode === "classic";
  $("lives").innerHTML = ic("heart", "fill").repeat(Math.max(0, S.lives)) + ic("heart").repeat(LIVES[S.mode] - Math.max(0, S.lives));
  $("lives").setAttribute("aria-label", `${S.lives} lives left`);

  // A hint stage says what to show: band (tinted cells), outline, ring, digit, and faint digits (ghosts, struck = crossed out).
  const h = S.hint, st = h && (h.step ? h.steps[h.step - 1] : h.nudge);
  const region = new Set(st?.band), focus = new Set(st?.outline), marks = {};
  for (const [j, d] of st?.ghosts ?? []) (marks[j] ??= {})[d] = "";
  for (const [j, d] of st?.struck ?? []) (marks[j] ??= {})[d] = "x";
  const selVal = st?.digit ?? (sel >= 0 ? S.values[sel] : focusDigit);
  const hide = S.status === "waiting"; // no peeking at the puzzle during the countdown
  cells.forEach((el, i) => {
    if (hide) { el.className = "cell"; el.textContent = ""; el.setAttribute("aria-label", cellName(i)); return; }
    const v = S.values[i], bad = flash?.i === i;
    el.className = "cell" +
      (S.puzzle[i] ? " given" : "") +
      (sel >= 0 && PEERS[sel].includes(i) ? " peer" : "") +
      (region.has(i) ? " region" : "") +
      (selVal && v === selVal ? " same" : "") +
      (focus.has(i) ? " focus" : "") +
      (st?.ring === i ? " target" : "") +
      (i === sel ? " selected" : "") +
      (v && v !== S.solution[i] ? " wrong" : "") +
      (bad ? " bad" : "");
    if (region.has(i)) el.style.setProperty("--d", `${(st.band.indexOf(i) % 9) * 30}ms`);
    if (bad || v) el.textContent = bad ? flash.d : v;
    else if (marks[i]) el.innerHTML = `<span class="notes ghost">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (d in marks[i] ? `<i class="${marks[i][d]}">${d}</i>` : "<i></i>")).join("")}</span>`;
    else el.innerHTML = S.notes[i] ? `<span class="notes">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<i>${S.notes[i] & (1 << d) ? d : ""}</i>`).join("")}</span>` : "";
    const notes = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => S.notes[i] & (1 << d));
    el.setAttribute("aria-label", `${cellName(i)}, ${v && v !== S.solution[i] ? `${v}, wrong` : v || (notes.length ? `notes ${notes.join(" ")}` : "empty")}${st?.ring === i ? ", hint cell" : region.has(i) ? ", highlighted" : ""}`);
  });
  if (popped >= 0) cells[popped].classList.add("pop");
  shine.forEach((i, k) => { cells[i].classList.add("shine"); cells[i].style.setProperty("--d", `${(k % 9) * 40}ms`); });
  popped = -1; shine = [];

  keys.forEach((b, k) => {
    const left = 9 - S.values.filter((v, j) => v === k + 1 && v === S.solution[j]).length;
    b.innerHTML = `${k + 1}<small>${left || ""}</small>`;
    b.disabled = !left || !playing();
    b.setAttribute("aria-label", `${k + 1}, ${left} left`);
  });
  document.body.classList.toggle("notes-on", notesMode);
  $("notesBtn").setAttribute("aria-pressed", notesMode);
  $("undoBtn").disabled = !playing() || !S.undo.length;
  const cost = [S.race && `${hintsLeft()} left · +30s`, S.mode === "hardcore" && `costs 1${ic("heart", "fill")}`].filter(Boolean).join(" · ");
  $("hintBtn").innerHTML = `${ic("bulb")}Hint${!h && cost ? `<small>${cost}</small>` : ""}`;
  $("hintBtn").disabled = !playing() || (!h && (hintsLeft() <= 0 || (S.mode === "hardcore" && S.lives <= 1)));

  $("hint").hidden = !h;
  if (h) {
    const last = h.step === h.steps.length;
    $("hintTitle").innerHTML = h.step ? `${st.title} <small>${h.step}/${h.steps.length}</small>` : "Hint";
    $("hintText").textContent = st.text;
    $("hintHabit").textContent = `Next time: ${h.habit}`;
    $("hintHabit").hidden = !last;
    $("hintBack").hidden = !h.step;
    $("hintMore").hidden = last;
    $("hintMore").innerHTML = h.step ? `Next${ic("chev-r")}` : "Show me why";
    $("hintApply").hidden = !last;
    $("hintApply").textContent = `Place ${h.value}`;
  }
}

// ---- wiring
$("undoBtn").onclick = undo;
$("eraseBtn").onclick = erase;
// Turning notes off deselects, so the next digit can't land as a real guess by accident.
$("notesBtn").onclick = () => { notesMode = !notesMode; if (!notesMode) sel = -1; render(); };
$("hintBtn").onclick = hint;
$("hintMore").onclick = hintMore;
$("hintBack").onclick = () => hintStep(-1);
$("hintApply").onclick = hintApply;
$("hintClose").onclick = () => { S.hint = null; commit(); };

addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (/^[1-9]$/.test(e.key)) input(+e.key);
  else if (["Backspace", "Delete", "0"].includes(e.key)) erase();
  else if (e.key === "n") $("notesBtn").click();
  else if (e.key === "z" && (e.metaKey || e.ctrlKey)) undo();
  else if (e.key.startsWith("Arrow")) {
    const r = sel < 0 ? 0 : (sel / 9) | 0, c = sel < 0 ? 0 : sel % 9;
    const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    sel = ((r + dr + 9) % 9) * 9 + ((c + dc + 9) % 9);
    e.preventDefault(); render();
  }
});

// A fresh element per number so its pop animation replays.
const countTo = (v) => { if ($("countNum").textContent !== String(v)) $("countNum").replaceChildren(Object.assign(document.createElement("b"), { textContent: v })); };

// Solo: the timer only runs while the game is visible and no dialog is up.
// Race: wall time since the shared start, never paused. Ticks 4×/s so the countdown releases everyone on time.
setInterval(() => {
  if (S?.race && raceStart) {
    const now = Date.now();
    if (S.status === "waiting") {
      if (now < raceStart) return countTo(Math.ceil((raceStart - now) / 1000));
      S.status = "playing";
      countTo("Go!");
      setTimeout(() => $("countDlg").close(), 600);
      commit();
    }
    if (playing()) { S.elapsed = now - raceStart; $("timer").textContent = fmt(S.elapsed); }
    return;
  }
  if (!playing() || document.hidden || document.querySelector("dialog[open]")) return;
  S.elapsed += 250;
  $("timer").textContent = fmt(S.elapsed);
}, 250);
addEventListener("visibilitychange", () => {
  save();
  if (!document.hidden && raceCode && !refused && ws?.readyState !== WebSocket.OPEN && ws?.readyState !== WebSocket.CONNECTING) connect();
});
addEventListener("pagehide", save);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

render();
if (raceCode) joinRace(raceCode);
else if (!S) openNew();
if (S && S.status !== "playing" && S.status !== "waiting") end(S.status);
