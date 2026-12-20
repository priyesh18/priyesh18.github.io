import { PARIS, ROWS } from "./tracks.js";
import { newWorld, makeRemote, applySnap, step, inputsFor, placeOf, medal, stars, FAST, autoPauses, tauntFor, HIT_TAUNT, DT, T, LAPS, POWERS, RUN, CAT_H } from "./sim.js";
import { CATS, drawCat, drawWorld, drawCats, drawHud, fmt } from "./draw.js";
import { createFx, fxEvents, fxUpdate, fxUnder, fxOver, fxScreen, shakeOffset, fxPop, fxConfetti } from "./fx.js";
import { unlock, sfx, startMusic, stopMusic, setTempo, isMuted, setMuted, isMusicOn, setMusicOn } from "./audio.js";
import { openSocket, stepRemotes, applyRace, applyStandings, outgoing, posMsg, clockOffset, raceClock, steer } from "./net.js";

const $ = (id) => document.getElementById(id);
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const PID = store.get("zoomies-id") ?? crypto.randomUUID(); // who we are to the race server, across reloads
store.set("zoomies-id", PID);
const ordinal = (n) => `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`;
const screens = ["menu", "lobby", "search", "game", "results"];
const show = (...ids) => screens.forEach((s) => ($(s).hidden = !ids.includes(s)));

let catChoice = store.get("zoomies-cat") ?? 0;
let w = null, me = 0, raf = 0, last = 0, acc = 0, ended = false, banners = [], steps = 0;
let jumpHeld = false, jumpTap = false, fireTap = false;
let fx = createFx(), rouletteUntil = 0, offer = null; // offer: a taunt the TAUNT button can send, { id, target, until }
// Juice state, reset each race: HUD timings, the place we last showed, countdown beeps, camera zoom, finish slow-mo.
let hud = {}, shownPlace = 0, placeCand = 0, placeCandAt = 0, lastCount = null, zoom = 1, slowUntil = 0, cleared = new Set();
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)"); // no shake, flashes or colour wobble

// online: { code, sock, room, round, bufs, extra, refused, builtAt, pings, offset } while we're in a room (pings: clock
// samples, offset: the room's clock minus ours, ms); search: the quick-play queue.
let online = null, search = null;

// ---- cat pickers
function catButtons(el, selected, taken, onPick) {
  el.replaceChildren(...CATS.map((c, i) => {
    const b = document.createElement("button");
    b.className = "cat"; b.setAttribute("aria-pressed", i === selected); b.disabled = taken.has(i);
    b.append(catCanvas(i, 78, 52), c.name);
    if (taken.has(i)) b.title = "Another cat took this one";
    b.onclick = () => onPick(i);
    return b;
  }));
}
function catCanvas(i, wd, ht) {
  const cv = document.createElement("canvas"), dpr = devicePixelRatio || 1, s = (ht / 40) * dpr;
  cv.width = wd * dpr; cv.height = ht * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(s, s);
  drawCat(ctx, i, 10, 13, { phase: 1 }); // room above for ears and tail
  return cv;
}
const pickCat = (i) => { catChoice = i; store.set("zoomies-cat", i); };

function toMenu(error = "") {
  cancelAnimationFrame(raf); stopMusic();
  view.style.filter = "";
  $("pause").hidden = $("netBadge").hidden = true;
  setJump("");
  show("menu");
  const b = store.get("zoomies-best");
  const medalOf = Object.values(MEDALS).find((m) => m.rank === b?.medal);
  const starLine = b?.stars != null ? "★".repeat(b.stars) + "☆".repeat(3 - b.stars) : "";
  $("best").textContent = b ? `Best: ${[medalOf?.icon, starLine].filter(Boolean).join(" ")}${medalOf || starLine ? " · " : ""}${fmt(b.race)} · best lap ${fmt(b.lap)}` : "";
  $("menuErr").textContent = error;
  $("name").value = store.get("zoomies-name") ?? "";
  catButtons($("cats"), catChoice, new Set(), (i) => { pickCat(i); toMenu(); });
}

// ---- the race loop, the same for solo and online
function startWorld(world, slot) {
  w = world; me = slot;
  ended = false; banners = []; acc = 0; steps = 0; jumpHeld = jumpTap = fireTap = false;
  fx = createFx(); rouletteUntil = 0; offer = null; shownPower = undefined; setJump("");
  hud = {}; shownPlace = placeCand = 0; lastCount = null; zoom = 1; slowUntil = 0; cleared = new Set();
  stopMusic(); setTempo(1);
  if (w.t >= 0) startMusic(); // joined a race already running
  show("game");
  $("pause").hidden = $("netBadge").hidden = true;
  $("pauseBtn").textContent = online ? "🚪" : "⏸";
  $("pauseBtn").setAttribute("aria-label", online ? "Leave race" : "Pause");
  resize();
  if (autoPauses(w.net, document.hidden, portrait.matches)) pause(); // started in portrait or a hidden tab: wait for the player
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}

function startSolo() {
  leaveRoom();
  const others = CATS.map((_, i) => i).filter((i) => i !== catChoice).sort(() => Math.random() - 0.5).slice(0, 3);
  const autopilot = location.hash === "#autopilot"; // your cat runs like a bot: the e2e tests race to the results this way
  startWorld(newWorld(PARIS, [catChoice, ...others], (Math.random() * 2 ** 32) >>> 0, autopilot ? -1 : 0), 0);
}

// ---- pause (solo) and leave (online). Online the race runs on behind the overlay: the others keep racing.
const portrait = matchMedia("(orientation: portrait) and (pointer: coarse)");
const paused = () => !$("pause").hidden;
const racing = () => w && !$("game").hidden && $("results").hidden && !ended;
function pause() {
  if (!racing() || paused()) return;
  jumpHeld = false;
  if (!online) { cancelAnimationFrame(raf); stopMusic(); }
  $("pauseTitle").textContent = online ? "Leave the race?" : "Paused";
  $("pauseSub").textContent = online ? "A bot finishes it for you." : "";
  $("resume").textContent = online ? "Keep racing" : "▶ Resume";
  $("restart").hidden = !!online;
  $("quit").textContent = online ? "🚪 Leave race" : "🏠 Main menu";
  $("pause").hidden = false;
  $("resume").focus();
}
function resume() {
  if (!paused()) return;
  $("pause").hidden = true;
  if (online || !racing()) return;
  if (w.t >= 0) startMusic();
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}
const autoPause = () => { if (w && autoPauses(w.net, document.hidden, portrait.matches)) pause(); };
portrait.addEventListener("change", autoPause);

const HIT_TEXT = {
  scared: "🥒 EEK! A cucumber!", slow: "🥛 Slippery milk!", dizzy: "🌿 Catnip… whoa",
  laser: "🔴 Red dot! Mash JUMP!", pot: "🪴 Bonk! A flower pot", bump: "⚡ Bumped by Zoomies!", tangled: "🧶 Tangled in yarn!",
};
const banner = (text, color) => { banners.push({ text, color, until: performance.now() + 1800 }); if (banners.length > 3) banners.shift(); };
const nameOf = (i) => w.names?.[i] ?? CATS[w.runners[i].cat].name;

// A meme card in the HUD for 1.8 s: cat i taunting us, or us taunting them.
function showTaunt(i, id, now = performance.now()) {
  hud.taunts = [...(hud.taunts ?? []).filter((t) => t.until > now), { cat: w.runners[i].cat, id, start: now, until: now + 1800 }].slice(-2);
  sfx(id);
}
function sendTaunt() {
  if (!offer || offer.until < performance.now()) return;
  showTaunt(me, offer.id);
  online?.sock.send({ type: "ev", e: { type: "taunt", kind: offer.id, to: offer.target } });
  offer = null;
}

function events(now) {
  fxEvents(fx, w, me);
  const meR = w.runners[me], near = (e) => e.i != null && Math.abs(w.runners[e.i].x - meR.x) < 700;
  for (const e of w.events) {
    if (e.type === "pickup" && e.i === me) rouletteUntil = now + 650;
    const t = tauntFor(e, me);
    if (t) offer = { ...t, until: now + 2500 };
    if (e.type === "taunt" && e.to === me && w.runners[e.i]) showTaunt(e.i, e.kind, now);
    if (!online && e.type === "hit" && e.i === me && w.runners[e.by]?.bot && HIT_TAUNT[e.kind] && Math.random() < 1 / 3) {
      const world = w, by = e.by; // the bot gloats a moment after the hit, unless the race has moved on
      setTimeout(() => world === w && showTaunt(by, HIT_TAUNT[e.kind]), 600);
    }
    const mine = e.i === me;
    // sounds: your own moves, plus hits and power-ups you can see
    if (mine && e.type === "jump") sfx("jump");
    if (mine && e.type === "land") sfx(e.vy > 750 ? "hardLand" : "land");
    if (mine && e.type === "pickup") sfx("pickup");
    if (e.type === "use" && (mine || near(e))) sfx("use");
    if (e.type === "hit" && (mine || near(e))) sfx(e.kind);
    if (e.type === "block" && (mine || near(e))) sfx("block");
    if (mine && e.type === "bounce") sfx("boing");
    if (mine && e.type === "backfire") { sfx("backfire"); banner("🧶 Your yarn bounced back!", "#ff9ec4"); }
    if (mine && e.type === "finish") { sfx("finish"); stopMusic(); if (!online) slowUntil = now + 1000; }
    if (e.type === "twist") banner("🧺 The clothesline snapped! Zipline open over the Seine", "#ffd23f");
    if (e.type === "hit" && mine) banner(HIT_TEXT[e.kind] ?? "Ouch!", "#ff8a8a");
    if (e.type === "block" && mine) banner("💗 Nine Lives saved you!", "#ff9ec4");
    if (e.type === "use" && !mine && e.target === me) banner(`${POWERS[e.kind][1]} ${nameOf(e.i)} got you with ${POWERS[e.kind][0]}`, "#ffb3b3");
    if (e.type === "finish" && mine && !online) banner(`🏁 Finished ${ordinal(w.runners[me].place)}!`, "#ffd23f");
    if (e.type === "finish" && mine && online) banner("🏁 Home!", "#ffd23f");
  }
  w.events.length = 0;
}

// Moments the sim doesn't report: countdown beats, overtakes, the final lap, jumping clear of a trap.
function moments(now) {
  const r = w.runners[me];
  const count = w.t < 0 ? Math.ceil(-w.t) : 0;
  if (count !== lastCount) {
    if (lastCount == null && hint("jump")) banner("👈 Tap JUMP to hop gaps", "#ffd23f");
    if (lastCount != null) { if (count > 0) sfx("beep"); else { sfx("go"); startMusic(); fxConfetti(fx, r, 40); } }
    lastCount = count;
  }
  if (w.t > 0.5 && r.done == null) {
    const p = placeOf(w, r);
    if (p !== placeCand) { placeCand = p; placeCandAt = now; }
    if (p !== shownPlace && now - placeCandAt > 250) { // held for a moment, so cats side by side don't flicker
      if (shownPlace && p < shownPlace) { sfx("pass"); fxPop(fx, r, `+${shownPlace - p} PASSED!`, "#ffd23f", 22); }
      if (shownPlace && p > shownPlace) { sfx("passed"); fxPop(fx, r, `↓ ${ordinal(p)}`, "#ff8a8a", 16); }
      shownPlace = p; hud.placeAt = now;
    }
  }
  if (r.lap === LAPS - 1 && LAPS > 1 && !hud.finalLapAt && r.done == null) { hud.finalLapAt = now; sfx("finalLap"); setTempo(1.12); }
  if (!r.ground && r.done == null) for (const e of w.ents) { // cleared a rival's trap in the air
    if (cleared.has(e.id) || e.owner === me || !["cucumber", "milk", "yarn"].includes(e.kind)) continue;
    if (e.x + (e.w ?? 0) / 2 > r.px && e.x + (e.w ?? 0) / 2 <= r.x && e.y > r.y + CAT_H && e.y - (r.y + CAT_H) < 90) {
      cleared.add(e.id); sfx("nice"); fxPop(fx, r, "NICE!", "#7cf07c", 20);
    }
  }
}

function frame(now) {
  let dt = Math.min(0.1, (now - last) / 1000); // a long pause doesn't fast-forward the race
  if (now < slowUntil && !reduceMotion.matches) dt *= 0.3; // solo finish in slow motion
  acc += dt; last = now;
  if (online) acc = steer(w.t, raceClock(online.offset, online.room?.startAt, now), acc); // stay on the room's race clock
  while (acc >= DT) {
    const input = { jump: jumpHeld || jumpTap, fire: fireTap };
    jumpTap = fireTap = false; // a tap shorter than one tick still counts once
    if (online) stepRemotes(w, me, online.bufs, now);
    step(w, inputsFor(w, input));
    if (online) outgoing(w, me, online.sock.send); // jumps and power-ups go out before the position after them
    if (online && w.t >= 0 && ++steps % 3 === 0 && w.runners[me].done == null) online.sock.send(posMsg(w, me)); // 20 a second, like the bots
    acc -= DT;
  }
  events(now);
  moments(now);
  fxUpdate(fx, w, dt);
  if (reduceMotion.matches) { fx.shake = 0; fx.flash = null; }
  render(acc / DT, now);
  updatePower(now);
  $("taunt").hidden = !(offer && offer.until > now);
  const r = w.runners[me];
  setJump(r.done != null ? "" : r.laser > 0 ? "mash" : r.stun > 0 ? "stunned" : "");
  if (w.runners[me].done != null && !ended) { ended = true; setTimeout(results, 2200); }
  raf = requestAnimationFrame(frame);
}

const view = $("view"), ctx = view.getContext("2d");
let cssW = 0, cssH = 0, dpr = 1;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  cssW = innerWidth; cssH = innerHeight;
  view.width = Math.round(cssW * dpr); view.height = Math.round(cssH * dpr);
}
addEventListener("resize", resize);

function render(alpha, now) {
  const r = w.runners[me], mx = r.px + (r.x - r.px) * alpha;
  // at speed (zoomies, pigeon, the box) the camera pulls back and looks further ahead
  const fast = r.vx > RUN * 1.15 && !reduceMotion.matches;
  zoom += ((fast ? 0.88 : 1) - zoom) * 0.05;
  const scale = (cssH / ((ROWS + 1) * T)) * zoom, viewW = cssW / scale;
  const camX = mx - viewW * (0.3 - (1 - zoom) * 0.8);
  const [sx, sy] = shakeOffset(fx);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, (sx - camX * scale) * dpr, (sy + T * scale) * dpr);
  drawWorld(ctx, w, me, camX, viewW, alpha, now);
  fxUnder(ctx, fx, w, alpha, now);
  drawCats(ctx, w, me, camX, viewW, alpha, now, fx);
  fxOver(ctx, fx, w, alpha, now);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fxScreen(ctx, fx, w, me, cssW, cssH, now);
  banners = banners.filter((b) => b.until > now);
  drawHud(ctx, w, me, camX, viewW, scale, cssW, cssH, banners, now, hud);
  const dizzy = r.dizzy > 0 && !reduceMotion.matches; // catnip: the whole world swims
  view.style.filter = dizzy ? `hue-rotate(${Math.sin(now / 180) * 70}deg) saturate(1.5)` : "";
}

let shownPower;

// The JUMP button shows what a hit does to it: beats while a red dot needs mashing, greys out while stunned.
// It is never really disabled: taps during the laser are what break it.
let shownJump = "";
function setJump(state) {
  if (state === shownJump) return;
  shownJump = state;
  const b = $("jump");
  b.classList.toggle("mash", state === "mash"); b.classList.toggle("stunned", state === "stunned");
  b.textContent = state === "mash" ? "MASH!" : "JUMP";
  b.setAttribute("aria-label", state === "mash" ? "Mash jump to escape the red dot" : "Jump");
  b.setAttribute("aria-disabled", state === "stunned");
}

// Hints shown once per device, on the first race: true the first time a hint is asked for, then never again.
const hint = (k) => { const seen = store.get("zoomies-hints") ?? {}; if (seen[k]) return false; store.set("zoomies-hints", { ...seen, [k]: true }); return true; };
const KINDS = Object.keys(POWERS);
function updatePower(now) {
  const k = w.runners[me].held;
  if (k && now < rouletteUntil) { // slot-machine spin before it settles
    const icon = POWERS[KINDS[Math.floor(now / 70) % KINDS.length]][1];
    if ($("powerIcon").textContent !== icon) sfx("tick");
    $("powerIcon").textContent = icon;
    $("powerName").textContent = "…"; shownPower = null;
    $("power").disabled = false; $("power").classList.add("spin");
    return;
  }
  if (k === shownPower) return;
  if (k && shownPower === null) { sfx("ding"); if (hint("power")) banner("Tap the right button to use it! 👉", "#ffd23f"); } // the roulette landed
  shownPower = k;
  $("power").classList.remove("spin");
  $("power").disabled = !k; $("power").classList.toggle("ready", !!k);
  $("powerIcon").textContent = k ? POWERS[k][1] : "";
  $("powerName").textContent = k ? POWERS[k][0] : "empty";
  $("power").setAttribute("aria-label", k ? `Use ${POWERS[k][0]}` : "No power-up");
}

// ---- results. Solo: right away. Online: live, as the room's standings come in.
function results() {
  const r = w.runners[me];
  // Online the medal waits for the server's place: this phone can't tell who crossed the line first.
  const place = online ? online.room?.slots?.[me]?.place : r.place;
  if (r.done != null && !r.saved && place) { // best times are this device's, solo or online
    r.saved = true;
    const best = store.get("zoomies-best") ?? {}, lap = Math.min(...r.laps);
    r.record = !best.race || r.done < best.race;
    r.medal = medal(place);
    r.stars = stars(r);
    const rank = MEDALS[r.medal]?.rank ?? 0, got = r.stars.filter(Boolean).length;
    r.newBest = rank > (best.medal ?? 0) || got > (best.stars ?? 0);
    store.set("zoomies-best", {
      race: Math.min(r.done, best.race ?? Infinity), lap: Math.min(lap, best.lap ?? Infinity),
      medal: Math.max(rank, best.medal ?? 0), stars: Math.max(got, best.stars ?? 0),
    });
  }
  stopMusic();
  if (!online) cancelAnimationFrame(raf);
  if (!online) view.style.filter = "";
  showResults();
}

function showResults() {
  const r = w.runners[me], room = online?.room;
  $("pause").hidden = true;
  const rows = online && room?.slots
    ? room.slots.map((s, i) => ({ i, name: s.bot ? `${CATS[s.cat].name} (bot)` : s.name ?? "?", done: s.done, progress: s.progress, place: s.place }))
    : w.runners.map((o) => ({ i: o.i, name: CATS[o.cat].name, done: o.done, progress: Math.max(0, o.x) / (LAPS * w.W), place: o.place }));
  rows.sort((a, b) => (a.done ?? Infinity) - (b.done ?? Infinity) || b.progress - a.progress);
  const place = online ? room?.slots?.[me]?.place || r.place : r.place;
  const over = !online || room?.phase === "over";
  $("resultTitle").textContent = place === 1 ? "🏆 You won Paris!" : place ? `You finished ${ordinal(place)}` : "Race over";
  const lap = r.laps.length ? Math.min(...r.laps) : null;
  $("resultSub").innerHTML = r.done != null
    ? `Time ${fmt(r.done)} · best lap ${fmt(lap)} ${r.record ? '<span class="record">New record!</span>' : ""}${over ? "" : " · waiting for the others…"}`
    : "";
  showMedal(r);
  $("standings").replaceChildren(...rows.map((o, k) => {
    const tr = document.createElement("tr");
    if (o.i === me) tr.className = "me";
    const time = o.done != null ? fmt(o.done) : over ? `${Math.round(o.progress * 100)}% of the way` : "still racing…";
    for (const s of [o.done != null ? k + 1 : "", `${o.name}${o.i === me ? " (you)" : ""}`, time]) tr.insertCell().textContent = s; // names are text, never HTML
    return tr;
  }));
  const host = !online || room?.host === PID;
  $("again").disabled = !host || !over;
  $("again").textContent = !online ? "Race again" : host ? (over ? "Race again" : "Waiting for everyone…") : "Waiting for the host…";
  if (!$("results").hidden) return;
  $("results").hidden = false;
  if (!$("again").disabled) $("again").focus();
}

// The medal stamps in, then the three stars one by one (the ones you missed stay grey, so you know what to aim for).
const MEDALS = { gold: { icon: "🥇", name: "Gold", rank: 3 }, silver: { icon: "🥈", name: "Silver", rank: 2 }, bronze: { icon: "🥉", name: "Bronze", rank: 1 } };
const STARS = [`Under ${fmt(FAST)}`, "Dominated", "2+ hits"];
function showMedal(r) {
  const box = $("medal");
  if (!r.stars) return box.replaceChildren();
  if (box.dataset.race === String(r.done)) return; // already showing this race's: don't replay it as standings come in
  box.dataset.race = String(r.done);
  const m = MEDALS[r.medal] ?? { icon: "🐾", name: "No" }, el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const name = el("div", "name", `${m.name} medal`);
  name.append(el("small", "", r.newBest ? "New best!" : r.medal ? "" : "Finish top 3 for a medal"));
  const stars = r.stars.map((on, k) => {
    const s = el("div", on ? "star" : "star off", "★");
    s.append(el("small", "", STARS[k]));
    s.style.animationDelay = `${0.75 + k * 0.3}s`;
    s.setAttribute("aria-label", `${STARS[k]}: ${on ? "earned" : "missed"}`);
    return s;
  });
  box.replaceChildren(el("div", "stamp", m.icon), name, ...stars);
  setTimeout(() => sfx("stamp"), 300);
  r.stars.forEach((on, k) => on && setTimeout(() => sfx("star"), 750 + k * 300));
}

// ---- rooms
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const myName = () => store.get("zoomies-name") ?? "";

function joinRoom(code, extra = {}) {
  leaveRoom();
  online = { code, sock: null, room: null, round: 0, bufs: [[], [], [], []], extra, refused: false, builtAt: 0, pings: [], offset: null };
  history.replaceState(null, "", `#room=${code}`);
  renderLobby("Connecting…");
  connect();
}

function connect() {
  const o = online;
  o.sock = openSocket(`/room/${o.code}`, onRoomMsg, () => {
    // Phones drop sockets when they sleep: keep coming back with the same id until we leave.
    if (online === o && !o.refused) {
      $("netBadge").hidden = false;
      if (!$("lobby").hidden) $("lobbyStatus").textContent = "Reconnecting…";
      setTimeout(() => online === o && connect(), 1500);
    }
  });
  o.sock.ws.onopen = () => {
    o.sock.send({ type: "join", id: PID, name: myName(), cat: catChoice, ...o.extra });
    for (let k = 0; k < 5; k++) setTimeout(() => ping(o), k * 150); // a few quick samples to sync the clock
  };
}

const ping = (o) => o.sock?.send({ type: "ping", c: performance.now() });
setInterval(() => online && ping(online), 2000); // networks change: keep the clock sample fresh

function leaveRoom() {
  if (!online) return;
  online.sock?.send({ type: "leave" });
  online.sock?.close();
  online = null;
  $("netBadge").hidden = true;
  history.replaceState(null, "", location.pathname + location.search);
}

function onRoomMsg(msg) {
  const o = online;
  if (!o) return;
  if (msg.type === "state" || msg.type === "you") $("netBadge").hidden = true;
  if (msg.type === "pong") {
    o.pings.push({ sent: msg.c, recv: performance.now(), server: msg.s });
    if (o.pings.length > 8) o.pings.shift();
    o.offset = clockOffset(o.pings);
    return;
  }
  if (msg.type === "error") {
    if (!o.room) { o.refused = true; leaveRoom(); return toMenu(msg.error); } // our join was turned away
    if (!$("lobby").hidden) $("lobbyStatus").textContent = msg.error;
    return;
  }
  if (msg.type === "state") {
    o.room = msg; o.extra = {}; // joined: never "create" again on a reconnect
    const slot = msg.slots?.findIndex((s) => s.id === PID) ?? -1;
    if (msg.phase === "racing" && msg.round !== o.round && slot >= 0) buildRace(msg, slot);
    if (w && o.round === msg.round) applyStandings(w, msg.slots);
    const racingHere = o.round === msg.round && slot >= 0;
    if (msg.phase === "lobby" || !racingHere) renderLobby();
    else if (msg.phase === "over" || (!$("results").hidden && racingHere)) { if (w.runners[me].done != null || msg.phase === "over") results(); }
    if (msg.phase === "over" && racingHere) setTimeout(() => cancelAnimationFrame(raf), 500);
    return;
  }
  if (msg.type === "you") {
    // (Re)joined mid-race: pick the race back up where the room has us (a bot may have run our cat meanwhile).
    const r = w?.runners[me], s = msg.snaps?.[me];
    if (!r || !s || o.round !== o.room?.round) return;
    if (performance.now() - o.builtAt < 2000 || s[0] > r.x + 2 * T) {
      applySnap(r, s); r.px = r.x; r.py = r.y;
      if (performance.now() - o.builtAt < 2000) Object.assign(w, { t: msg.t, twist: msg.twist });
      r.held = msg.held;
    }
    return;
  }
  if (w && o.round === o.room?.round) applyRace(w, me, msg, o.bufs, performance.now());
}

function buildRace(st, slot) {
  const world = makeRemote(newWorld(PARIS, st.slots.map((s) => s.cat), st.seed, slot), [0, 1, 2, 3].filter((i) => i !== slot));
  world.net = true;
  world.t = raceClock(online.offset, st.startAt, performance.now()) ?? -st.startIn / 1000; // synced: every phone says GO together
  world.names = st.slots.map((s) => (s.bot ? `${CATS[s.cat].name} 🤖` : s.name));
  Object.assign(online, { round: st.round, bufs: [[], [], [], []], builtAt: performance.now() });
  startWorld(world, slot);
}

function renderLobby(status) {
  const o = online, room = o.room;
  cancelAnimationFrame(raf);
  show("lobby");
  $("roomCode").textContent = o.code;
  const host = room?.host === PID, people = room?.players ?? [];
  const meP = people.find((p) => p.id === PID);
  if (meP && meP.cat !== catChoice) pickCat(meP.cat); // the room gave us another cat
  const hostName = people.find((p) => p.id === room?.host)?.name ?? "the host";
  $("lobbyStatus").textContent = status ?? (
    room?.phase === "racing" ? "A race is on. You'll be in the next one." :
    room?.autoStartIn > 0 ? `Starting in ${Math.ceil(room.autoStartIn / 1000)}s… empty seats get bots.` :
    host ? `Share the code. Start when everyone's in: empty seats get bots.` : `Waiting for ${hostName} to start…`);
  $("people").replaceChildren(...people.map((p) => {
    const li = document.createElement("li"), who = document.createElement("span"), small = document.createElement("small");
    li.className = p.online ? "" : "gone";
    who.textContent = p.name; // names come from other players: text only
    small.textContent = [p.id === room.host && "host", p.id === PID && "you", !p.online && "left"].filter(Boolean).join(" · ");
    who.append(small);
    li.append(catCanvas(p.cat, 60, 40), who);
    return li;
  }));
  const taken = new Set(people.filter((p) => p.online && p.id !== PID).map((p) => p.cat));
  catButtons($("lobbyCats"), catChoice, taken, (i) => { pickCat(i); o.sock.send({ type: "cat", cat: i }); });
  $("startRace").hidden = !host || room?.phase === "racing" || room?.quick && room?.phase === "lobby";
  $("startRace").textContent = people.filter((p) => p.online).length > 1 ? "Start race" : "Start with bots";
}
setInterval(() => { if (online?.room?.autoStartIn > 0 && !$("lobby").hidden) { online.room.autoStartIn -= 1000; renderLobby(); } }, 1000);

// ---- quick play: wait in the queue, then go to the room it puts us in
function quickPlay() {
  leaveRoom(); cancelSearch();
  show("search");
  $("searchStatus").textContent = "Connecting…";
  const s = (search = openSocket("/quick", (msg) => {
    if (msg.type === "queue") $("searchStatus").textContent = msg.n > 1 ? `${msg.n} cats waiting… bots fill any empty seats in a few seconds.` : "Looking for other cats… bots fill any empty seats in a few seconds.";
    if (msg.type === "match") { search = null; s.close(); joinRoom(msg.code, { quick: { expect: msg.expect } }); }
  }, () => { if (search === s) { search = null; toMenu("Couldn't reach the race server. Check your connection and try again."); } }));
  s.ws.onopen = () => s.send({ type: "queue", id: PID });
}
function cancelSearch() { const s = search; search = null; s?.close(); }

async function share() {
  const url = `${location.origin}${location.pathname}#room=${online.code}`;
  try {
    if (navigator.share) await navigator.share({ title: "Zoomies", text: "Race me across Paris! 🐈", url });
    else { await navigator.clipboard.writeText(url); $("share").textContent = "✓ Link copied"; setTimeout(() => ($("share").textContent = "🔗 Share invite"), 1800); }
  } catch {} // the share sheet was dismissed
}

// ---- input: two thumb buttons, plus keyboard
const press = (el, down, up) => {
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add("on"); down(); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(t, () => { el.classList.remove("on"); up?.(); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
};
press($("jump"), () => { jumpHeld = jumpTap = true; }, () => { jumpHeld = false; });
press($("power"), () => { fireTap = true; });
press($("taunt"), sendTaunt);
addEventListener("keydown", (e) => {
  if (e.code === "Escape" && !$("guide").hidden) return ($("guide").hidden = true);
  if (e.code === "Escape" && !$("results").hidden) return $("toMenu").click();
  if (["Escape", "KeyP"].includes(e.code) && !$("game").hidden && $("results").hidden) { e.preventDefault(); return paused() ? resume() : pause(); }
  if ($("game").hidden || !$("results").hidden || paused()) return;
  if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { e.preventDefault(); if (!e.repeat) jumpHeld = jumpTap = true; }
  if (["Enter", "KeyX", "ShiftRight", "ArrowRight"].includes(e.code)) { e.preventDefault(); if (!e.repeat) fireTap = true; }
  if (e.code === "KeyT" && !e.repeat) sendTaunt();
});
addEventListener("keyup", (e) => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) jumpHeld = false; });
document.addEventListener("visibilitychange", () => { if (!document.hidden) last = performance.now(); autoPause(); });

// sound can only start from a tap or key press
addEventListener("pointerdown", unlock, true);
addEventListener("keydown", unlock, true);
const muteLabel = () => { for (const id of ["mute", "muteMenu"]) { $(id).textContent = isMuted() ? "🔇" : "🔊"; $(id).setAttribute("aria-label", isMuted() ? "Turn sound on" : "Turn sound off"); } };
for (const id of ["mute", "muteMenu"]) $(id).onclick = () => { setMuted(!isMuted()); muteLabel(); };
muteLabel();
const musicLabel = () => { for (const id of ["music", "musicMenu"]) { $(id).classList.toggle("off", !isMusicOn()); $(id).setAttribute("aria-label", isMusicOn() ? "Turn music off" : "Turn music on"); $(id).setAttribute("aria-pressed", isMusicOn()); } };
for (const id of ["music", "musicMenu"]) $(id).onclick = () => { setMusicOn(!isMusicOn()); musicLabel(); };
musicLabel();

// Phones race fullscreen in landscape: otherwise Android Chrome keeps its status bar as a black strip over the
// top of the track. Browsers only allow this from a tap, so it rides on the buttons that start or join a race.
const fullscreen = () => {
  if (document.fullscreenElement || !matchMedia("(pointer: coarse)").matches) return;
  document.documentElement.requestFullscreen?.({ navigationUI: "hide" })?.then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
};
for (const id of ["play", "quick", "host", "startRace", "again"]) $(id).addEventListener("click", fullscreen);
$("joinForm").addEventListener("submit", fullscreen);

$("play").onclick = startSolo;
$("quick").onclick = quickPlay;
$("host").onclick = () => joinRoom(newCode(), { create: true });
$("joinForm").onsubmit = (e) => {
  e.preventDefault();
  const code = $("code").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length >= 4) joinRoom(code); else $("menuErr").textContent = "Room codes are 5 letters and numbers.";
};
$("name").onchange = () => { const n = $("name").value.trim().slice(0, 16); store.set("zoomies-name", n); online?.sock?.send({ type: "name", name: n }); };
$("startRace").onclick = () => online?.sock.send({ type: "start" });
$("leaveLobby").onclick = () => { leaveRoom(); toMenu(); };
$("share").onclick = share;
$("cancelSearch").onclick = () => { cancelSearch(); toMenu(); };
$("again").onclick = () => (online ? online.sock.send({ type: "rematch" }) : startSolo());
$("toMenu").onclick = () => { leaveRoom(); toMenu(); };
$("pauseBtn").onclick = pause;
$("resume").onclick = resume;
$("restart").onclick = startSolo;
$("quit").onclick = () => { leaveRoom(); toMenu(); };
$("howTo").onclick = () => {
  $("tips").replaceChildren(...Object.values(POWERS).map(([name, icon, tip]) => {
    const li = document.createElement("li"), icn = document.createElement("span"), txt = document.createElement("div"), b = document.createElement("b");
    icn.textContent = icon; b.textContent = name; txt.append(b, tip); li.append(icn, txt);
    return li;
  }));
  $("guide").hidden = false; $("closeGuide").focus();
};
$("closeGuide").onclick = () => { $("guide").hidden = true; $("howTo").focus(); };

const linked = location.hash.match(/^#room=([A-Z0-9]{4,12})$/i)?.[1];
if (linked) joinRoom(linked.toUpperCase()); else toMenu();

if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) navigator.serviceWorker.register("sw.js");
