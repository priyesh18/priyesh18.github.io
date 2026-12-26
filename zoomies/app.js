import { ROWS } from "./tracks.js";
import { MAPS, mapById, quickMap } from "./maps/index.js";
import { load, settle, botLevel, isUnlocked, bestStars, allStars, dailyReady, dayOf, tryMaster, cityItem, owns, buy, wear, catFor, CAT_SHOP } from "./rewards.js";
import { OUTFIT_KINDS, cleanOutfit } from "./outfits.js";
import { newWorld, makeRemote, step, inputsFor, placeOf, medal, stars, STARS, autoPauses, DT, T, LAPS, MIN_LAPS, MAX_LAPS, POWERS, powerOf, RUN, CAT_H } from "./sim.js";
import { CATS, drawCat, drawWorld, drawCats, drawHud, fmt, howFar, shownX, stillT, fitCat, drawMapThumb, drawPodium } from "./draw.js";
import { createFx, fxEvents, fxUpdate, fxUnder, fxOver, fxScreen, shakeOffset, fxPop, fxConfetti } from "./fx.js";
import { unlock, sfx, startMusic, stopMusic, setTempo, isMuted, setMuted, isMusicOn, setMusicOn } from "./audio.js";
import { icon } from "./icons.js";
import { wake } from "./loading.js";
import { openSocket, stepRemotes, applyRace, applyStandings, outgoing, posMsg, clockOffset, raceClock, steer, traceMsgs, rejoin, countPlay } from "./net.js";

const $ = (id) => document.getElementById(id);
const iconText = (el, name, text) => el.replaceChildren(icon(name), ` ${text}`); // an icon, then its words
const fillIcons = (root) => root.querySelectorAll("[data-icon]").forEach((e) => e.replaceWith(icon(e.dataset.icon)));
fillIcons(document);
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const PID = store.get("zoomies-id") ?? crypto.randomUUID(); // who we are to the race server, across reloads
store.set("zoomies-id", PID);
// Usage stats have an ID of their own: PID is seen in rooms, next to a name.
const DEVICE = store.get("zoomies-device") ?? crypto.randomUUID();
store.set("zoomies-device", DEVICE);
let openedOn = null;
const opened = () => { const day = new Date().toISOString().slice(0, 10); if (day !== openedOn) { openedOn = day; countPlay({ id: DEVICE, k: "open" }); } }; // an app left open counts again the next day
const ordinal = (n) => `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`;
const screens = ["menu", "wardrobe", "lobby", "search", "game", "results"];
const show = (...ids) => { screens.forEach((s) => ($(s).hidden = !ids.includes(s))); watchBack(); };

// ---- Back: Android's button or gesture, and Esc on a keyboard. One step back from any screen; on the menu nothing is
// watched, so the browser or the app does its own thing (the app closes). CloseWatcher rather than history entries:
// Chrome's Back skips entries added without a tap, so a second Back on the pause screen would have closed the app.
let watcher = null;
function watchBack() {
  if (!window.CloseWatcher) return; // Esc still works (keydown below); Back is the browser's own
  if (!$("menu").hidden && $("guide").hidden && $("tutorial").hidden) { watcher?.destroy(); watcher = null; }
  else if (!watcher) (watcher = new CloseWatcher()).onclose = () => { watcher = null; back(); watchBack(); };
}
function back() {
  if (!$("tutorial").hidden) return $("skipTutorial").click();
  if (!$("guide").hidden) return $("closeGuide").click();
  if (paused()) return resume();
  if (racing()) return pause();
  const exits = { results: "toMenu", wardrobe: "closeWardrobe", lobby: "leaveLobby", search: "cancelSearch" };
  for (const s in exits) if (!$(s).hidden) return $(exits[s]).click();
}

let catChoice = store.get("zoomies-cat") ?? 0;
let w = null, me = 0, raf = 0, last = 0, acc = 0, ended = false, banners = [], steps = 0;
let jumpHeld = false, jumpTap = false, fireTap = false;
let fx = createFx(), rouletteUntil = 0;
// Juice state, reset each race: HUD timings, the place we last showed, countdown beeps, camera zoom, finish slow-mo.
let hud = {}, shownPlace = 0, placeCand = 0, placeCandAt = 0, lastCount = null, zoom = 1, slowUntil = 0, cleared = new Set();
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)"); // no shake, flashes or colour wobble

// online: { code, sock, room, round, bufs, extra, refused, builtAt, pings, offset } while we're in a room (pings: clock
// samples, offset: the room's clock minus ours, ms); search: the quick-play queue.
let online = null, search = null;

// ---- cat pickers
function catButtons(el, selected, taken, onPick) {
  const wal = wallet();
  el.replaceChildren(...CATS.map((c, i) => {
    const b = document.createElement("button"), mine = owns(wal, CAT_SHOP[i]);
    b.className = "cat"; b.setAttribute("aria-pressed", i === selected); b.disabled = taken.has(i) || !mine;
    b.append(catCanvas(i, 78, 52, undefined, i === selected ? myOutfit() : null), ...(mine ? [c.name] : [icon("lock"), ` ${c.name}`]));
    if (taken.has(i)) b.title = "Another cat took this one";
    else if (!mine) b.title = "Buy this cat in the Wardrobe";
    b.onclick = () => onPick(i);
    return b;
  }));
}
// pose: a personality pose by name. The cat is fitted to the canvas, long tails and raised paws included.
// outfit: what it wears, ids by kind.
function catCanvas(i, wd, ht, pose, outfit) {
  const cv = document.createElement("canvas"), dpr = devicePixelRatio || 1, st = { phase: 1, pose, t: stillT(pose), outfit };
  cv.width = wd * dpr; cv.height = ht * dpr;
  const ctx = cv.getContext("2d"), fit = fitCat(i, wd, ht, st);
  ctx.scale(fit.s * dpr, fit.s * dpr);
  drawCat(ctx, i, fit.x, fit.y, st);
  return cv;
}
// A row of choices: "Laps 2 3 4", "City Paris Mumbai". items: [value, text, aria-label, enabled, icon]; a room's pick shows to everyone,
// but only the host's buttons work.
function choiceButtons(el, label, items, selected, onPick) {
  const head = document.createElement("span");
  head.textContent = label;
  el.replaceChildren(head, ...items.map(([v, text, aria, enabled, name]) => {
    const b = document.createElement("button");
    if (name) iconText(b, name, text); else b.textContent = text;
    b.setAttribute("aria-pressed", v === selected); b.disabled = !enabled;
    b.setAttribute("aria-label", aria);
    b.onclick = () => onPick(v);
    return b;
  }));
}
const lapButtons = (el, selected, enabled, onPick) =>
  choiceButtons(el, "Laps", Array.from({ length: MAX_LAPS - MIN_LAPS + 1 }, (_, k) => [MIN_LAPS + k, MIN_LAPS + k, `${MIN_LAPS + k} laps`, enabled]), selected, onPick);
// Each city's best stars add up to unlock the next; fish buy outfits, or a city early. Both live in this device's wallet (rewards.js).
const wallet = () => load(store.get("zoomies-wallet"), store.get("zoomies-best"));
const unlocked = (map) => isUnlocked(wallet(), map);
const soloLaps = () => { const n = store.get("zoomies-laps"); return Number.isInteger(n) && n >= MIN_LAPS && n <= MAX_LAPS ? n : LAPS; };
const soloMap = () => { const m = mapById(store.get("zoomies-map")); return m && unlocked(m) ? m : MAPS[0]; };
const pickCat = (i) => { catChoice = i; store.set("zoomies-cat", i); };
// Your cat and what it wears: a paid cat you don't own (picked before cats cost fish) races as Ginger Tabby.
const myCat = () => catFor(wallet(), catChoice);
const myOutfit = () => cleanOutfit(wallet().worn);

// ---- always the newest version: a game left open, or resumed after days, reloads itself from the menu when the site has a
// newer one (tools/stamp.mjs writes both versions). Never in a race, on the results, in a room or while typing.
const VERSION = document.querySelector("meta[name=version]").content; // "dev" when not published
let newest = VERSION, checkedAt = -Infinity;
async function update() {
  if (VERSION === "dev") return;
  if (newest === VERSION && performance.now() - checkedAt > 10000) {
    checkedAt = performance.now();
    try { const { v } = await (await fetch("version.json", { cache: "no-store" })).json(); if (typeof v === "string") newest = v; } catch {} // offline: play on
  }
  if (newest === VERSION || online || $("menu").hidden || !$("guide").hidden || !$("tutorial").hidden || document.activeElement?.matches("input")) return;
  // The site can still serve the old files for a moment after a release: one try each 10 minutes, never a loop.
  const tried = store.get("zoomies-update");
  if (tried?.v === newest && Math.abs(Date.now() - tried.at) < 600000) return;
  store.set("zoomies-update", { v: newest, at: Date.now() });
  location.reload();
}

// Quick play's city is everyone's, one an hour: the button says which.
const quickCity = () => { const m = quickMap(Date.now()); iconText($("quickCity"), m.id, `${m.name} now`); };
setInterval(quickCity, 5000);

function toMenu(error = "") {
  cancelAnimationFrame(raf); stopMusic();
  view.style.filter = "";
  $("pause").hidden = $("netBadge").hidden = true;
  setJump("");
  show("menu");
  const wal = wallet(), stars = allStars(wal);
  iconText($("starsPill"), "star", stars); $("starsPill").setAttribute("aria-label", `${stars} of ${MAPS.length * 3} stars`);
  iconText($("fishPill"), "fish", wal.fish); $("fishPill").setAttribute("aria-label", `${wal.fish} fish`);
  const cat = myCat();
  drawMe($("meCat"), cat, 120, 80);
  $("meName").textContent = store.get("zoomies-name") || "Cat"; $("meBreed").textContent = CATS[cat].name;
  const chosen = soloMap();
  $("maps").replaceChildren(...MAPS.map((m) => mapCard(m, m === chosen, stars, isUnlocked(wal, m), bestStars(wal, m.id))));
  showPicked($("maps"));
  const b = wal.best[chosen.id]?.[soloLaps()]; // this city at this many laps
  const best = [], daily = dailyReady(wal, dayOf()) ? ["fish", "×2 on today's first race"] : wal.streak > 1 ? ["flame", `${wal.streak} days in a row`] : null;
  if (b) {
    const won = document.createElement("span"), m = Object.values(MEDALS).find((m) => m.rank === b.medal);
    won.setAttribute("role", "img"); won.setAttribute("aria-label", `${m ? `${m.name} medal, ` : ""}${b.stars} of 3 stars`);
    won.append(...(m ? [icon(m.icon)] : []), ...[0, 1, 2].map((k) => icon(k < b.stars ? "star" : "starOff")));
    best.push("Best: ", won, ` · ${fmt(b.race)} · lap ${fmt(b.lap)}`);
  }
  if (daily) best.push(b ? " · " : "", icon(daily[0]), ` ${daily[1]}`);
  $("best").replaceChildren(...best);
  $("menuErr").textContent = error;
  quickCity();
  lapButtons($("laps"), soloLaps(), true, (n) => { store.set("zoomies-laps", n); toMenu(); });
  if (store.get("zoomies-tutorial") === "due" && !error) openTutorial();
  update();
}

// The cities are a row to swipe: bring the picked one into view.
const showPicked = (row) => { const b = row.querySelector('[aria-pressed="true"]'); if (b) row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; };
const thumbs = {}; // each city's picture, drawn once
function mapThumb(m) {
  const cv = document.createElement("canvas"), dpr = devicePixelRatio || 1;
  cv.width = 300 * dpr; cv.height = 150 * dpr;
  drawMapThumb(cv.getContext("2d"), m, cv.width, cv.height);
  return cv;
}

// A city on the home screen: a slice of its track, its name, its best race's stars, and while locked, the stars or fish it needs,
// with a button to buy it once there are enough fish.
function mapCard(m, on, stars, open, won) {
  const b = document.createElement(open ? "button" : "div"), cv = thumbs[m.id] ??= mapThumb(m), foot = document.createElement("span");
  b.className = open ? "map" : "map locked";
  if (open) b.setAttribute("aria-pressed", on); else b.setAttribute("role", "group");
  b.setAttribute("aria-label", open ? `Race in ${m.name}, ${won} of 3 stars` : `${m.name}, locked: ${stars} of ${m.stars} stars, or ${m.fish} fish`);
  foot.className = "label";
  const name = document.createElement("b"), small = document.createElement("small");
  iconText(name, m.id, m.name); small.textContent = m.blurb;
  foot.append(name, small);
  b.append(cv, foot);
  if (open) {
    const row = document.createElement("span"); row.className = "won";
    row.append(...[0, 1, 2].map((k) => icon(k < won ? "star" : "starOff"))); b.append(row);
    b.onclick = () => { store.set("zoomies-map", m.id); toMenu(); }; return b;
  }
  const lock = document.createElement("span"), item = cityItem(m), rich = wallet().fish >= item.price;
  lock.className = "lock";
  lock.innerHTML = `<span>${rich ? "" : '<i data-icon="lock"></i>'}<span class="cost"><i data-icon="star"></i> ${stars} / ${m.stars}${rich ? "" : ` <small>or</small> <i data-icon="fish"></i> ${m.fish}`}</span><span class="bar"><i style="width:${(stars / m.stars) * 100}%"></i></span></span>`;
  fillIcons(lock); b.append(lock);
  if (rich) { // only this button spends the fish, not the rest of the tile
    const buyIt = document.createElement("button");
    buyIt.className = "act buy"; buyIt.append("Unlock ", icon("fish"), ` ${item.price}`);
    buyIt.setAttribute("aria-label", `Unlock ${m.name} for ${item.price} fish`);
    buyIt.onclick = () => {
      const w2 = buy(wallet(), item);
      if (w2) { store.set("zoomies-wallet", w2); store.set("zoomies-map", m.id); sfx("ding"); }
      toMenu();
    };
    lock.firstElementChild.append(buyIt);
  }
  return b;
}

// Your cat in its outfit, in its start-line pose, fitted to a wd x ht canvas (the home screen, the Wardrobe).
function drawMe(cv, cat, wd, ht) {
  const dpr = devicePixelRatio || 1, st = { phase: 1, pose: CATS[cat].idle, t: stillT(CATS[cat].idle), outfit: myOutfit() };
  cv.width = wd * dpr; cv.height = ht * dpr;
  const fit = fitCat(cat, wd, ht, st), ctx = cv.getContext("2d");
  ctx.setTransform(fit.s * dpr, 0, 0, fit.s * dpr, 0, 0); drawCat(ctx, cat, fit.x, fit.y, st);
}

// ---- the Wardrobe: your cat in its outfit, and a shop of cats and outfits (bought with fish, kept in the wallet)
let wardTab = "cat"; // or a kind of outfit (outfits.js OUTFIT_KINDS)
function openWardrobe() {
  show("wardrobe");
  const wal = wallet(), cat = myCat(), outfit = myOutfit();
  $("name").value = store.get("zoomies-name") ?? "";
  iconText($("wardFish"), "fish", wal.fish); $("wardFish").setAttribute("aria-label", `${wal.fish} fish`);
  drawMe($("wardCat"), cat, 180, 120);
  for (const b of $("wardTabs").children) b.setAttribute("aria-pressed", b.dataset.tab === wardTab);
  const cards = wardTab === "cat"
    ? CATS.map((c, i) => ({ item: CAT_SHOP[i], name: c.name, cat: i, outfit, on: i === cat }))
    : OUTFIT_KINDS[wardTab].map((o) => ({ item: o, name: o.name, cat, outfit: { ...outfit, [wardTab]: o.id }, on: outfit[wardTab] === o.id }));
  $("cats").replaceChildren(...cards.map((c) => shopCard(wal, c)));
}
function shopCard(wal, { item, name, cat, outfit, on }) {
  const card = document.createElement("div"), title = document.createElement("span"), b = document.createElement("button");
  const mine = owns(wal, item), isCat = item.kind === "cat";
  card.className = `cat${on ? " on" : ""}${mine ? " own" : " locked"}`;
  title.textContent = name;
  if (on && isCat) iconText(b, "check", "Racing");
  else if (on) b.textContent = "Take off";
  else if (mine) b.textContent = isCat ? "Pick" : "Wear";
  else iconText(b, "fish", item.price);
  b.className = mine ? "act" : wal.fish >= item.price ? "act buy" : "act";
  b.disabled = (on && isCat) || (!mine && wal.fish < item.price);
  b.setAttribute("aria-label", mine ? `${b.textContent.trim()}: ${name}` : `Buy ${name} for ${item.price} fish`);
  if (!mine && wal.fish < item.price) b.title = `${item.price - wal.fish} more fish`;
  b.onclick = () => {
    let w2 = mine ? wal : buy(wal, item);
    if (!w2) return;
    if (isCat) pickCat(cat); else w2 = wear(w2, item.kind, on ? null : item);
    store.set("zoomies-wallet", w2);
    if (!mine) sfx("ding");
    openWardrobe();
  };
  card.append(catCanvas(cat, 78, 52, undefined, outfit), title, b);
  if (mine) card.onclick = (e) => { if (!b.contains(e.target)) b.click(); }; // the whole card, but fish are only spent on the price
  return card;
}

// ---- the race loop, the same for solo and online
function startWorld(world, slot) {
  w = world; me = slot;
  ended = false; banners = []; acc = 0; steps = 0; jumpHeld = jumpTap = fireTap = false;
  fx = createFx(); rouletteUntil = 0; shownPower = undefined; setJump("");
  hud = {}; shownPlace = placeCand = 0; lastCount = null; zoom = 1; slowUntil = 0; cleared = new Set();
  stopMusic(); setTempo(1);
  if (w.t >= 0) startMusic(); // joined a race already running
  show("game");
  $("pause").hidden = $("netBadge").hidden = true;
  $("pauseBtn").replaceChildren(icon(online ? "leave" : "pause"));
  $("pauseBtn").setAttribute("aria-label", online ? "Leave race" : "Pause");
  resize();
  if (autoPauses(w.net, document.hidden, portrait.matches)) pause(); // started in portrait or a hidden tab: wait for the player
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}

function startSolo() {
  leaveRoom();
  const cat = myCat(), others = CATS.map((_, i) => i).filter((i) => i !== cat).sort(() => Math.random() - 0.5).slice(0, 3);
  const autopilot = location.hash === "#autopilot"; // your cat runs like a bot: the e2e tests race to the results this way
  const map = soloMap(), world = newWorld(map, [cat, ...others], (Math.random() * 2 ** 32) >>> 0, autopilot ? -1 : 0, soloLaps(), botLevel(wallet(), MAPS, map));
  world.outfits = [myOutfit()];
  startWorld(world, 0);
}

// ---- pause (solo) and leave (online). Online the race runs on behind the overlay: the others keep racing.
const portrait = matchMedia("(orientation: portrait) and (pointer: coarse)");
const paused = () => !$("pause").hidden;
const racing = () => w && !$("game").hidden && $("results").hidden && !ended;
let invite = null; // a friend's room code, opened mid-race: the pause screen asks before leaving
function pause() {
  if (!racing() || (paused() && !invite)) return;
  jumpHeld = false;
  if (!online) { cancelAnimationFrame(raf); stopMusic(); }
  $("pauseTitle").textContent = invite ? "Join your friend's race?" : online ? "Leave the race?" : "Paused";
  $("pauseSub").textContent = online ? "A bot finishes this one for you." : invite ? "You'll leave this one." : "";
  iconText($("resume"), "play", online || invite ? "Keep racing" : "Resume");
  $("restart").hidden = !!(online || invite);
  iconText($("quit"), ...(invite ? ["cat", "Join friend"] : online ? ["leave", "Leave race"] : ["home", "Main menu"]));
  $("pause").hidden = false;
  $("resume").focus();
}
function resume() {
  if (!paused()) return;
  dropInvite();
  $("pause").hidden = true;
  if (online || !racing()) return;
  if (w.t >= 0) startMusic();
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}
function dropInvite() {
  if (!invite) return;
  invite = null;
  history.replaceState(null, "", location.pathname + location.search + (online ? `#room=${online.code}` : "")); // so the same link works again
}
const autoPause = () => { if (w && autoPauses(w.net, document.hidden, portrait.matches)) pause(); };
portrait.addEventListener("change", autoPause);
// The rotate screen's tips. Only iPhones and iPads have navigator.standalone (false in the browser): there a page can't
// hide the address bar or turn the screen itself. No browser says whether the rotation lock is on, so the tip always shows.
if ("standalone" in navigator) {
  $("lockTip").textContent = "Screen not turning? Open Control Center and turn off the rotation lock.";
  $("installTip").hidden = navigator.standalone;
}

const HIT_TEXT = {
  scared: "🥒 EEK! A cucumber!", slow: "🥛 Slippery milk!", dizzy: "🌿 Catnip… whoa",
  laser: "🔴 Red dot!", pot: "🪴 Bonk! A flower pot", bump: "⚡ Bumped!", tangled: "🧶 Tangled in yarn!",
};
const banner = (text, color) => { banners.push({ text, color, until: performance.now() + 1800 }); if (banners.length > 3) banners.shift(); };
const nameOf = (i) => w.names?.[i] ?? CATS[w.runners[i].cat].name;

function events(now) {
  fxEvents(fx, w, me);
  const meR = w.runners[me], near = (e) => e.i != null && Math.abs(w.runners[e.i].x - meR.x) < 700;
  for (const e of w.events) {
    if (e.type === "pickup" && e.i === me) rouletteUntil = now + 650;
    const mine = e.i === me;
    // sounds: your own moves, plus hits and power-ups you can see
    if (mine && e.type === "jump") sfx("jump");
    if (mine && e.type === "land") sfx(e.vy > 750 ? "hardLand" : "land");
    if (mine && e.type === "pickup") sfx("pickup");
    if (mine && e.type === "fish") sfx("fish");
    const sound = (k, dflt) => w.track.theme.sounds?.[k] ?? dflt; // a map's reskin can sound its own (the auto-rickshaw honks)
    if (e.type === "use" && (mine || near(e))) sfx(sound(e.kind, "use"));
    if (e.type === "hit" && (mine || near(e))) sfx(sound(e.kind, e.kind));
    if (e.type === "block" && (mine || near(e))) sfx("block");
    if (mine && e.type === "bounce") sfx("boing");
    if (mine && e.type === "backfire") { sfx("backfire"); banner("🧶 Your yarn bounced back!", "#ff9ec4"); }
    if (mine && e.type === "finish") { sfx("finish"); stopMusic(); if (!online) slowUntil = now + 1000; }
    if (e.type === "twist") banner(w.track.twist, "#ffd23f");
    if (e.type === "hit" && mine) banner(HIT_TEXT[e.kind] ?? "Ouch!", "#ff8a8a");
    if (e.type === "block" && mine) banner("💗 Nine Lives saved you!", "#ff9ec4");
    if (e.type === "use" && !mine && e.target === me) banner(`${powerOf(w.track, e.kind)[1]} ${nameOf(e.i)} got you with ${powerOf(w.track, e.kind)[0]}`, "#ffb3b3");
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
    if (lastCount != null) { if (count > 0) sfx("beep"); else { sfx("go"); startMusic(); fxConfetti(fx, w, r, 40); } }
    lastCount = count;
  }
  if (w.t > 0.5 && r.done == null) {
    const p = placeOf(w, r);
    if (p !== placeCand) { placeCand = p; placeCandAt = now; }
    if (p !== shownPlace && now - placeCandAt > 250) { // held for a moment, so cats side by side don't flicker
      if (shownPlace && p < shownPlace) { sfx("pass"); fxPop(fx, w, r, `+${shownPlace - p} PASSED!`, "#ffd23f", 22); }
      if (shownPlace && p > shownPlace) { sfx("passed"); fxPop(fx, w, r, `↓ ${ordinal(p)}`, "#ff8a8a", 16); }
      shownPlace = p; hud.placeAt = now;
    }
  }
  if (r.lap === w.laps - 1 && !hud.finalLapAt && r.done == null) { hud.finalLapAt = now; sfx("finalLap"); setTempo(1.12); }
  if (!r.ground && r.done == null) for (const e of w.ents) { // cleared a rival's trap in the air
    if (cleared.has(e.id) || e.owner === me || !["cucumber", "milk", "yarn"].includes(e.kind)) continue;
    if (e.x + (e.w ?? 0) / 2 > r.px && e.x + (e.w ?? 0) / 2 <= r.x && e.y > r.y + CAT_H && e.y - (r.y + CAT_H) < 90) {
      cleared.add(e.id); sfx("nice"); fxPop(fx, w, r, "NICE!", "#7cf07c", 20);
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
  const r = w.runners[me], mx = shownX(w, r, r.px + (r.x - r.px) * alpha); // where your cat is drawn: it stops past the line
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
  drawHud(ctx, w, me, camX, viewW, scale, cssW, cssH, banners, now, { ...hud, still: reduceMotion.matches });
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
    const icon = powerOf(w.track, KINDS[Math.floor(now / 70) % KINDS.length])[1];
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
  const [name, icon] = k ? powerOf(w.track, k) : ["empty", ""];
  $("powerIcon").textContent = icon;
  $("powerName").textContent = name;
  $("power").setAttribute("aria-label", k ? `Use ${name}` : "No power-up");
}

// ---- results. Solo: right away. Online: live, as the room's standings come in.
function results() {
  const r = w.runners[me];
  // Online the medal waits for the server's place: this phone can't tell who crossed the line first.
  const place = online ? online.room?.slots?.[me]?.place : r.place;
  if (r.done != null && !r.saved && place) { // the wallet is this device's, solo or online
    r.saved = true;
    r.medal = medal(place);
    r.stars = stars(r, w.laps, place);
    const race = { solo: !online, map: w.track.id, laps: w.laps, place, stars: r.stars.filter(Boolean).length, fish: r.fish, time: r.done, lap: Math.min(...r.laps), medal: MEDALS[r.medal]?.rank ?? 0 };
    r.reward = settle(wallet(), race, dayOf(), MAPS);
    store.set("zoomies-wallet", r.reward.wallet);
    countPlay({ id: DEVICE, k: online ? "online" : "solo", city: w.track.id, laps: w.laps, ...(online ? {} : { place, eased: w.level < botLevel({ losses: {} }, MAPS, w.track) }) });
    r.record = r.reward.record; r.newBest = r.reward.newBest;
  }
  stopMusic();
  if (!online) cancelAnimationFrame(raf);
  if (!online) view.style.filter = "";
  showResults();
}

function showResults() {
  const r = w.runners[me], room = online?.room;
  dropInvite();
  $("pause").hidden = true;
  const rows = online && room?.slots
    ? room.slots.map((s, i) => ({ i, name: s.bot ? `${CATS[s.cat].name} (bot)` : playerName(s) ?? "?", done: s.done, progress: s.progress, place: s.place }))
    : w.runners.map((o) => ({ i: o.i, name: CATS[o.cat].name, done: o.done, progress: Math.max(0, o.x) / (w.laps * w.W), place: o.place }));
  rows.sort((a, b) => (a.done ?? Infinity) - (b.done ?? Infinity) || b.progress - a.progress);
  const place = online ? room?.slots?.[me]?.place || r.place : r.place;
  const over = !online || room?.phase === "over";
  if (place === 1) iconText($("resultTitle"), "trophy", `You won ${w.track.name}!`);
  else $("resultTitle").textContent = place ? `You finished ${ordinal(place)}` : "Race over";
  const lap = r.laps.length ? Math.min(...r.laps) : null;
  $("resultSub").innerHTML = r.done != null
    ? `Time ${fmt(r.done)} · best lap ${fmt(lap)} ${r.record ? '<span class="record">New record!</span>' : ""}${over ? "" : " · waiting for the others…"}`
    : "";
  showMedal(r);
  showReward(r.reward, place);
  $("standings").replaceChildren(...rows.map((o, k) => {
    const tr = document.createElement("tr");
    if (o.i === me) tr.className = "me";
    const time = o.done != null ? fmt(o.done) : over ? howFar(o.progress) : "still racing…";
    for (const s of [o.done != null ? k + 1 : "", `${o.name}${o.i === me ? " (you)" : ""}`, time]) tr.insertCell().textContent = s; // names are text, never HTML
    const cat = w.runners[o.i].cat; // the winner in its victory pose
    tr.cells[1].prepend(catCanvas(cat, 45, 30, o.done != null && k === 0 ? CATS[cat].win : undefined));
    return tr;
  }));
  podiumCats = rows.filter((o) => o.done != null).map((o, k) => ({ cat: w.runners[o.i].cat, place: k + 1 }));
  if (!podiumRaf) podiumRaf = requestAnimationFrame(podiumFrame);
  const host = !online || room?.host === PID;
  $("again").disabled = !host || !over;
  $("again").textContent = !online ? "Race again" : host ? (over ? "Race again" : "Waiting for everyone…") : "Waiting for the host…";
  if (!$("results").hidden) return;
  $("results").hidden = false;
  if (!$("again").disabled) $("again").focus();
}

// The podium beside the standings moves while the results are up.
let podiumCats = [], podiumRaf = 0;
function podiumFrame(now) {
  const cv = $("podium");
  if ($("results").hidden) { podiumRaf = 0; return; }
  const dpr = devicePixelRatio || 1, wd = cv.clientWidth, ht = cv.clientHeight;
  if (cv.width !== Math.round(wd * dpr) || cv.height !== Math.round(ht * dpr)) { cv.width = Math.round(wd * dpr); cv.height = Math.round(ht * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPodium(ctx, wd, ht, podiumCats, reduceMotion.matches ? 0 : now);
  podiumRaf = requestAnimationFrame(podiumFrame);
}

// The medal stamps in, then the three stars one by one (the ones you missed stay grey, so you know what to aim for).
const MEDALS = { gold: { icon: "gold", name: "Gold", rank: 3 }, silver: { icon: "silver", name: "Silver", rank: 2 }, bronze: { icon: "bronze", name: "Bronze", rank: 1 } };
function showMedal(r) {
  const box = $("medal");
  if (!r.stars) return box.replaceChildren();
  if (box.dataset.race === String(r.done)) return; // already showing this race's: don't replay it as standings come in
  box.dataset.race = String(r.done);
  const m = MEDALS[r.medal] ?? { icon: "paw", name: "No" }, el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const name = el("div", "name", `${m.name} medal`);
  name.append(el("small", "", r.newBest ? "New best!" : r.medal ? "" : "Finish top 3 for a medal"));
  const stars = r.stars.map((on, k) => {
    const s = el("div", on ? "star" : "star off", "");
    s.append(icon(on ? "star" : "starOff"));
    s.append(el("small", "", STARS[k][0]));
    s.style.animationDelay = `${0.75 + k * 0.3}s`;
    s.setAttribute("aria-label", `${STARS[k][0]}, ${STARS[k][1]}: ${on ? "earned" : "missed"}`); s.title = STARS[k][1];
    return s;
  });
  const stamp = el("div", "stamp", "");
  stamp.append(icon(m.icon));
  box.replaceChildren(stamp, name, ...stars);
  setTimeout(() => sfx("stamp"), 300);
  r.stars.forEach((on, k) => on && setTimeout(() => sfx("star"), 750 + k * 300));
}

// What the race paid, counted up after the medal: the fish caught on the track, then each bonus pops in beside the
// total (+20 2nd place, +30 ★★★, ×2 first race today) and the total counts on; at the end only the total stays,
// then any city it unlocked. Screen readers get it as one sentence.
function showReward(p, place) {
  const box = $("reward");
  if (!p) { delete box.dataset.race; return box.replaceChildren(); }
  if (box.dataset.race === String(p.wallet.day + p.total + p.wallet.fish)) return; // standings updates don't replay it
  box.dataset.race = String(p.wallet.day + p.total + p.wallet.fish);
  const nStars = p.parts.stars / 10;
  const steps = [
    [p.parts.fish, `+${p.parts.fish} caught`], [p.parts.place, `+${p.parts.place} ${ordinal(place)} place`],
    [p.parts.stars, `+${p.parts.stars} ${"★".repeat(nStars)}`],
  ].filter(([n]) => n > 0);
  if (p.daily) steps.push([p.total / 2, "×2 first race today"]);
  box.setAttribute("aria-label", `${p.total} fish: ${steps.map(([, t]) => t).join(", ")}${p.unlocked.map((id) => `. ${mapById(id).name} unlocked`).join("")}`);
  const total = Object.assign(document.createElement("b"), { className: "total" });
  iconText(total, "fish", "+0");
  const chip = Object.assign(document.createElement("span"), { className: "chip" });
  const end = Object.assign(document.createElement("span"), { className: "end" });
  total.setAttribute("aria-hidden", "true"); chip.setAttribute("aria-hidden", "true");
  box.replaceChildren(total, chip, end);
  const tok = box.dataset.race, live = () => box.dataset.race === tok;
  const finish = () => {
    if (!live()) return;
    iconText(total, "fish", `+${p.total}`); total.classList.add("done"); chip.textContent = "";
    if (p.daily && p.streak > 1) end.append(icon("flame"), ` ${p.streak} days in a row  `);
    for (const id of p.unlocked) end.append(icon("unlock"), ` ${mapById(id).name} unlocked!  `);
    if (p.unlocked.length) sfx("star");
  };
  if (reduceMotion.matches) return finish();
  let shown = 0, k = 0;
  const next = () => {
    if (!live()) return;
    if (k === steps.length) return finish();
    const [add, label] = steps[k++], to = shown + add, n = Math.min(add, 15);
    chip.textContent = label; chip.classList.remove("pop"); void chip.offsetWidth; chip.classList.add("pop");
    let tick = 0;
    const id = setInterval(() => {
      if (!live()) return clearInterval(id);
      tick++; shown = tick === n ? to : Math.round(to - add + (add * tick) / n);
      iconText(total, "fish", `+${shown}`); sfx("fish");
      if (tick === n) { clearInterval(id); setTimeout(next, 450); }
    }, 45);
  };
  setTimeout(next, 1900); // after the medal and stars have stamped in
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
    o.sock.send({ type: "join", id: PID, name: o.extra.quick || o.room?.quick ? "" : myName(), cat: myCat(), outfit: myOutfit(), ...o.extra });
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
    if (msg.phase === "over" && racingHere && !o.bufs.sent) { // how late updates came, for measuring the network (net.js traceMsgs)
      o.bufs.sent = true;
      for (const t of traceMsgs(o.bufs, navigator.connection?.type ?? null)) o.sock.send(t);
    }
    return;
  }
  if (msg.type === "you") {
    // (Re)joined mid-race: pick the race back up where the room has us (a bot may have run our cat meanwhile).
    const r = w?.runners[me], s = msg.snaps?.[me];
    if (!r || !s || o.round !== o.room?.round) return;
    const fresh = performance.now() - o.builtAt < 2000;
    if (fresh || s[0] > r.x + 2 * T) rejoin(w, me, msg, fresh);
    return;
  }
  if (w && o.round === o.room?.round) applyRace(w, me, msg, o.bufs, performance.now());
}

function buildRace(st, slot) {
  const map = mapById(st.map ?? "paris"); // ?? "paris": a race server from before maps
  if (!map) { leaveRoom(); return toMenu("This race is on a map your game doesn't have yet. Reload to update."); }
  const world = makeRemote(newWorld(map, st.slots.map((s) => s.cat), st.seed, slot, st.laps), [0, 1, 2, 3].filter((i) => i !== slot));
  world.net = true;
  world.t = raceClock(online.offset, st.startAt, performance.now()) ?? -st.startIn / 1000; // synced: every phone says GO together
  world.names = st.slots.map((s) => (s.bot ? `${CATS[s.cat].name} 🤖` : playerName(s)));
  world.outfits = st.slots.map((s) => s.outfit); // what each player wears (the room keeps only known ids)
  Object.assign(online, { round: st.round, bufs: [[], [], [], []], builtAt: performance.now() });
  startWorld(world, slot);
}

function renderLobby(status) {
  const o = online, room = o.room;
  cancelAnimationFrame(raf);
  show("lobby");
  $("roomCode").textContent = o.code;
  const host = room?.host === PID, people = room?.players ?? [], roomMap = mapById(room?.map) ?? MAPS[0];
  const meP = people.find((p) => p.id === PID);
  if (meP && meP.cat !== myCat() && owns(wallet(), CAT_SHOP[meP.cat])) pickCat(meP.cat); // the room gave us another cat
  const theHost = people.find((p) => p.id === room?.host), hostName = theHost ? playerName(theHost) : "the host";
  $("lobbyStatus").textContent = status ?? (
    room?.phase === "racing" ? "A race is on. You'll be in the next one." :
    room?.autoStartIn > 0 ? `Racing in ${roomMap.name} in ${Math.ceil(room.autoStartIn / 1000)}s… empty seats get bots.` :
    host ? `Share the code. Start when everyone's in: empty seats get bots.` : `Waiting for ${hostName} to start…`);
  $("people").replaceChildren(...people.map((p) => {
    const li = document.createElement("li"), who = document.createElement("span"), name = document.createElement("b"), small = document.createElement("small");
    li.className = p.online ? "" : "gone";
    name.textContent = playerName(p); // names come from other players: text only
    small.textContent = [p.id === room.host && "host", p.id === PID && "you", !p.online && "left"].filter(Boolean).join(" · ");
    who.append(name, small);
    const cat = catCanvas(p.cat, 60, 40, undefined, p.outfit);
    if (p.id === PID || room.quick) li.append(cat, who); // quick play's names are made up by the server
    else {
      const b = document.createElement("button");
      b.append(cat, who, icon("flag")); b.setAttribute("aria-label", `${playerName(p)}: block or report`);
      b.onclick = () => openPlayer(p);
      li.append(b);
    }
    return li;
  }));
  const taken = new Set(people.filter((p) => p.online && p.id !== PID).map((p) => p.cat));
  catButtons($("lobbyCats"), meP?.cat ?? myCat(), taken, (i) => { pickCat(i); o.sock.send({ type: "cat", cat: i }); });
  $("lobbyLaps").hidden = $("lobbyMap").hidden = !!room?.quick;
  const swiped = $("lobbyMap").scrollLeft;
  choiceButtons($("lobbyMap"), "City", MAPS.map((m) => [m.id, m.name, host && !unlocked(m) ? `${m.name}, locked` : m.name, host && room?.phase !== "racing" && unlocked(m), host && !unlocked(m) ? "lock" : m.id]), roomMap.id, (id) => o.sock.send({ type: "map", map: id }));
  if ($("lobbyMap").dataset.map !== roomMap.id) { $("lobbyMap").dataset.map = roomMap.id; showPicked($("lobbyMap")); } // only on a new pick: people joining must not undo a swipe
  else $("lobbyMap").scrollLeft = swiped;
  lapButtons($("lobbyLaps"), room?.laps ?? LAPS, host && room?.phase !== "racing", (n) => o.sock.send({ type: "laps", laps: n }));
  $("startRace").hidden = !host || room?.phase === "racing" || room?.quick && room?.phase === "lobby";
  $("startRace").textContent = people.filter((p) => p.online).length > 1 ? "Start race" : "Start with bots";
}
setInterval(() => { if (online?.room?.autoStartIn > 0 && !$("lobby").hidden) { online.room.autoStartIn -= 1000; renderLobby(); } }, 1000);

// ---- block or report a player. Typed names are the only thing players can write to each other, so blocking hides the
// name, in every room on this device: they go by their cat's breed instead.
const blocked = () => store.get("zoomies-blocked") ?? [];
const playerName = (p) => (blocked().includes(p.id) ? CATS[p.cat].name : p.name);
function openPlayer(p) {
  const on = blocked().includes(p.id), setBlocked = (yes) => {
    store.set("zoomies-blocked", [...blocked().filter((id) => id !== p.id), ...(yes ? [p.id] : [])]);
    if (!$("lobby").hidden) renderLobby();
  };
  $("playerName").textContent = playerName(p);
  $("blockBtn").textContent = on ? "Unblock" : "Block";
  $("blockBtn").onclick = () => { setBlocked(!on); $("player").close(); };
  $("reportBtn").href = `mailto:app.priyesh@gmail.com?subject=${encodeURIComponent("Zoomies: report a player")}&body=${encodeURIComponent(
    `Name: ${p.name}\nPlayer: ${p.id}\nRoom: ${online?.code}\n\nWhat's wrong with it? `)}`;
  $("reportBtn").onclick = () => { setBlocked(true); $("player").close(); };
  $("player").showModal();
}
$("closePlayer").onclick = () => $("player").close();

// ---- quick play: wait in the queue, then go to the room it puts us in
function quickPlay() {
  leaveRoom(); cancelSearch();
  show("search");
  $("searchStatus").textContent = "Connecting…";
  const s = (search = openSocket("/quick", (msg) => {
    if (msg.type === "queue") $("searchStatus").textContent = msg.n > 1 ? `${msg.n} cats waiting… bots fill any empty seats in a few seconds.` : "Looking for other cats… bots fill any empty seats in a few seconds.";
    if (msg.type === "match") { search = null; s.close(); joinRoom(msg.code, { quick: { expect: msg.expect, map: msg.map } }); }
  }, () => { if (search === s) { search = null; toMenu("Couldn't reach the race server. Check your connection and try again."); } }));
  s.ws.onopen = () => s.send({ type: "queue", id: PID });
}
function cancelSearch() { const s = search; search = null; s?.close(); }

async function share() {
  const url = `${location.origin}${location.pathname}#room=${online.code}`;
  try {
    if (navigator.share) await navigator.share({ title: "Zoomies", text: `Race me across ${(mapById(online.room?.map) ?? MAPS[0]).name}! 🐈`, url });
    else { await navigator.clipboard.writeText(url); iconText($("share"), "check", "Link copied"); setTimeout(() => iconText($("share"), "share", "Share invite"), 1800); }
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
addEventListener("keydown", (e) => {
  if (e.code === "Escape") return window.CloseWatcher ? undefined : back(); // CloseWatcher gets Esc by itself
  if (e.code === "KeyP" && !$("game").hidden && $("results").hidden) { e.preventDefault(); return paused() ? resume() : pause(); }
  if ($("game").hidden || !$("results").hidden || paused()) return;
  if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { e.preventDefault(); if (!e.repeat) jumpHeld = jumpTap = true; }
  if (["Enter", "KeyX", "ShiftRight", "ArrowRight"].includes(e.code)) { e.preventDefault(); if (!e.repeat) fireTap = true; }
});
addEventListener("keyup", (e) => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) jumpHeld = false; });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { last = performance.now(); update(); opened(); } autoPause(); });

// sound can only start from a tap or key press
addEventListener("pointerdown", unlock, true);
addEventListener("keydown", unlock, true);
const muteLabel = () => { for (const id of ["mute", "muteMenu"]) { $(id).replaceChildren(icon(isMuted() ? "soundOff" : "sound")); $(id).setAttribute("aria-label", isMuted() ? "Turn sound on" : "Turn sound off"); } };
for (const id of ["mute", "muteMenu"]) $(id).onclick = () => { setMuted(!isMuted()); muteLabel(); };
muteLabel();
const musicLabel = () => { for (const id of ["music", "musicMenu"]) { $(id).replaceChildren(icon(isMusicOn() ? "music" : "musicOff")); $(id).setAttribute("aria-label", isMusicOn() ? "Turn music off" : "Turn music on"); $(id).setAttribute("aria-pressed", isMusicOn()); } };
for (const id of ["music", "musicMenu"]) $(id).onclick = () => { setMusicOn(!isMusicOn()); musicLabel(); };
musicLabel();

// Phones race fullscreen in landscape: otherwise Android Chrome keeps its status bar as a black strip over the
// top of the track. Browsers only allow this from a tap, so it rides on the buttons that start or join a race.
const fullscreen = () => {
  // The installed app is fullscreen already; asking again would make the first Back only leave this fullscreen.
  if (document.fullscreenElement || matchMedia("(display-mode: fullscreen)").matches || !matchMedia("(pointer: coarse)").matches) return;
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
$("wardrobeBtn").onclick = openWardrobe;
for (const b of $("wardTabs").children) b.onclick = () => { wardTab = b.dataset.tab; openWardrobe(); $("cats").scrollTop = 0; };
// The master key: tap the logo 7 times for a code box; the same again turns it off. The code is checked against a hash (rewards.js).
let logoTaps = [];
$("logo").onclick = () => {
  logoTaps = [...logoTaps.filter((t) => Date.now() - t < 4000), Date.now()];
  if (logoTaps.length >= 7) { logoTaps = []; $("keyForm").hidden = false; $("key").focus(); }
};
$("keyForm").onsubmit = async (e) => {
  e.preventDefault();
  const changed = await tryMaster(wallet(), $("key").value);
  $("key").value = ""; $("keyForm").hidden = true;
  if (changed) store.set("zoomies-wallet", changed);
  toMenu(!changed ? "That's not it." : changed.master ? "🔑 Everything's open on this phone." : "");
};
$("closeWardrobe").onclick = () => toMenu();
$("leaveLobby").onclick = () => { leaveRoom(); toMenu(); };
$("share").onclick = share;
$("cancelSearch").onclick = () => { cancelSearch(); toMenu(); };
$("again").onclick = () => (online ? online.sock.send({ type: "rematch" }) : startSolo());
$("toMenu").onclick = () => { leaveRoom(); toMenu(); };
$("pauseBtn").onclick = pause;
$("resume").onclick = resume;
$("restart").onclick = startSolo;
$("quit").onclick = () => { const code = invite; invite = null; leaveRoom(); toMenu(); if (code) joinRoom(code); };
$("howTo").onclick = () => {
  $("tips").replaceChildren(...KINDS.map((k) => {
    const [name, icon, tip] = POWERS[k], li = document.createElement("li"), icn = document.createElement("span"), txt = document.createElement("div"), b = document.createElement("b");
    icn.textContent = icon; b.textContent = name; txt.append(b, tip); li.append(icn, txt);
    const cities = MAPS.filter((m) => m.powers[k]).map((m) => `${m.powers[k][1]} ${m.powers[k][0]} in ${m.name}`.replaceAll(" ", "\u00a0")); // same rules, another name there; an icon stays on its name's line
    if (cities.length) txt.append(Object.assign(document.createElement("small"), { textContent: cities.join(" · ") }));
    return li;
  }));
  $("guide").hidden = false; watchBack(); $("closeGuide").focus();
};
$("closeGuide").onclick = () => { $("guide").hidden = true; watchBack(); $("howTo").focus(); };

// ---- the tutorial: once, for a player who has never raced on this device, before the menu; again from How to play.
// Decided at startup and kept: someone new who comes by an invite link races first and sees it at the menu after.
if (!store.get("zoomies-tutorial")) store.set("zoomies-tutorial", ["hints", "wallet", "best"].some((k) => store.get(`zoomies-${k}`)) ? "done" : "due");
function drawCard(cv, k) { // a scene from Paris, drawn by the game itself
  const dpr = devicePixelRatio || 1, wd = 760, ht = 232, /* a phone's card: other sizes trim the edges a little */ ctx = cv.getContext("2d");
  cv.width = wd * dpr; cv.height = ht * dpr;
  if (k === 2) { // the podium, you on top
    ctx.setTransform(dpr, 0, 0, dpr, 190 * dpr, 6 * dpr);
    return drawPodium(ctx, 380, 218, [myCat(), ...[1, 2, 3, 4].filter((c) => c !== myCat())].slice(0, 4).map((cat, i) => ({ cat, place: i + 1 })), 0);
  }
  const s = ht / (7 * T), v = newWorld(MAPS[0], [myCat()], 1, 0), r = v.runners[0], camX = (k ? 5 : 31) * T, top = (k ? 3.2 : 4.4) * T;
  v.t = 5;
  if (k) Object.assign(r, { x: 13.4 * T, y: 6 * T - CAT_H, ground: true }); // on the awning, a step from its boxes
  else Object.assign(r, { x: 41.7 * T, y: 7.6 * T - CAT_H, ground: false, vy: -1 }); // over the first gap
  Object.assign(r, { px: r.x, py: r.y, vx: RUN });
  ctx.setTransform(s * dpr, 0, 0, s * dpr, -camX * s * dpr, -top * s * dpr);
  drawWorld(ctx, v, 0, camX, wd / s, 1, 0); drawCats(ctx, v, 0, camX, wd / s, 1, 0, createFx());
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // the button to tap, where it is in a race
  ctx.beginPath(); ctx.arc(k ? wd - 100 : 100, ht - 62, 44, 0, 7); ctx.fillStyle = "rgba(29,21,48,.8)"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffd23f"; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `900 ${k ? 38 : 20}px ui-rounded, system-ui, sans-serif`;
  ctx.fillText(k ? POWERS.zoomies[1] : "JUMP", k ? wd - 100 : 100, ht - 60);
}
const cardAt = () => Math.round($("cards").scrollLeft / $("cards").clientWidth) || 0;
const showCard = () => { const at = cardAt(); [...$("dots").children].forEach((d, k) => d.classList.toggle("on", k === at)); $("nextCard").textContent = at === 2 ? "Let's go!" : "Next"; };
function openTutorial() {
  document.querySelectorAll("#cards canvas").forEach(drawCard);
  $("tutorial").hidden = false; watchBack();
  $("cards").scrollTo({ left: 0, behavior: "instant" }); showCard(); $("nextCard").focus();
}
$("cards").onscroll = showCard;
$("nextCard").onclick = () => { const at = cardAt(); if (at === 2) return $("skipTutorial").click(); $("cards").scrollTo({ left: (at + 1) * $("cards").clientWidth }); };
$("skipTutorial").onclick = () => { $("tutorial").hidden = true; store.set("zoomies-tutorial", "done"); watchBack(); update(); };
$("openTutorial").onclick = () => { $("guide").hidden = true; openTutorial(); };

// A friend's invite link: at startup, or tapped while the game is already open (only the #room part changes, no reload).
const linked = () => location.hash.match(/^#room=([A-Z0-9]{4,12})$/i)?.[1].toUpperCase();
function openInvite() {
  const code = linked();
  if (!code || code === online?.code) return;
  if (!$("game").hidden && $("results").hidden) {
    if (ended) return setTimeout(openInvite, 300); // just home: let the results come and pay the fish first
    invite = code;
    return pause();
  }
  cancelSearch(); $("guide").hidden = $("tutorial").hidden = true;
  joinRoom(code);
}
addEventListener("hashchange", openInvite);
if (linked()) joinRoom(linked()); else toMenu();
wake(reduceMotion.matches);
opened();
update(); // toMenu checks too, but an invite link doesn't go there

if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) navigator.serviceWorker.register("sw.js");
