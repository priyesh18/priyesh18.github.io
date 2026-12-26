// Rewards, kept on this device in the wallet (localStorage "zoomies-wallet"). Pure: no DOM, no storage, so it's tested.
//   wallet = { fish, day, streak, master (the round it was turned on in, or false), best: { [mapId]: { [laps]: { race, lap, medal, stars } } }, owned: [id], losses: { [mapId]: solo races in a row not won }, worn: { [kind]: id or null } }
// The best race's stars in each city add up to unlock the next city; fish buy cats and outfits (outfits.js) in the Wardrobe, or a city early.
import { eachKind } from "./outfits.js";

export const PLACE_FISH = [30, 20, 15, 10], STAR_FISH = 10;
export const MASTER_FISH = 9999; // what the master key raised the fish to before rounds (master: true)
// Raising this turns the master key off on every phone that has it on (load). Only when the owner asks for a reset,
// never as part of an ordinary release. The code still works afterwards, unless MASTER changes too.
export const MASTER_ROUND = 1;
// SHA-256 of the master key code (tap the logo 7 times). The code itself is never in the repo.
export const MASTER = "76d38b06ca626da4324d1f7174fc288b7d5eb55a85320b289378d1f910639038";

// The local calendar day, "2026-12-21": a daily bonus follows the player's own midnight.
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nextDay = (day) => { const [y, m, d] = day.split("-").map(Number); return dayOf(new Date(y, m - 1, d + 1)); };

export const fresh = () => ({ fish: 0, day: null, streak: 0, master: false, best: {}, owned: [], losses: {}, worn: eachKind(() => null) });

// Cats by their index in draw.js CATS: Ginger Tabby, Black Cat, Tuxedo and Calico are everyone's; the rest cost fish.
export const CAT_PRICES = [0, 0, 800, 1200, 1000, 0, 0, 600];
export const CAT_SHOP = CAT_PRICES.map((price, i) => ({ id: `cat${i}`, kind: "cat", price }));

// Until 2026-12-24 every star of every race added up in wallet.stars, and these totals opened cities. A wallet that still
// has it keeps every city it had opened.
const OLD_STARS = { mumbai: 6, tokyo: 15, newyork: 25, london: 40, cairo: 55, rio: 70, istanbul: 85, sydney: 100 };
const openedBefore = (stars) => Object.keys(OLD_STARS).filter((id) => stars >= OLD_STARS[id]).map((id) => cityItem({ id }).id);

// The wallet as stored, or a new one; a player from before rewards keeps their best (Paris, 2 laps) and its stars.
export function load(stored, oldBest) {
  if (stored && typeof stored === "object") {
    const { stars, ...rest } = stored, had = Array.isArray(stored.owned) ? stored.owned.filter((id) => typeof id === "string") : [];
    const owned = [...new Set([...had, ...openedBefore(stars)])];
    const w = { ...fresh(), ...rest, best: stored.best ?? {}, owned, worn: eachKind((kind) => stored.worn?.[kind] ?? null) };
    return w.master && w.master !== MASTER_ROUND ? lock(w) : w;
  }
  const w = fresh();
  if (oldBest?.race) w.best.paris = { 2: { race: oldBest.race, lap: oldBest.lap, medal: oldBest.medal ?? 0, stars: oldBest.stars ?? 0 } };
  return w;
}

// A city as a shop item, for buying it with fish before you have its stars.
export const cityItem = (map) => ({ id: `city-${map.id}`, kind: "city", price: map.fish });
// A city's stars: its best single race, at any number of laps. All cities' together unlock the next.
export const bestStars = (wallet, id) => Math.max(0, ...Object.values(wallet.best[id] ?? {}).map((b) => b.stars ?? 0));
export const allStars = (wallet) => Object.keys(wallet.best).reduce((sum, id) => sum + bestStars(wallet, id), 0);
export const isUnlocked = (wallet, map) => !!wallet.master || allStars(wallet) >= map.stars || wallet.owned.includes(cityItem(map).id);
// How well a city's bots play in solo (sim.js level): from clumsy in the first city to smart (1) in the 16th, Beijing, and a
// step clumsier for each race in a row you didn't win there. Cities added after it go past 1: the bots run a little faster.
// A map's nudge (optional) adds to its level, for a city that comes out easier than the one before (tools/balance.mjs).
export const EASE = 0.15, LEVEL_STEP = 1 / 15;
export const botLevel = (wallet, maps, map) => Math.max(0, maps.indexOf(map) * LEVEL_STEP + (map.nudge ?? 0) - EASE * (wallet.losses[map.id] ?? 0));
// Is today's first race (×2) still to come?
export const dailyReady = (wallet, day) => wallet.day !== day;

// Shop items are { id, kind, price } (CAT_SHOP, outfits.js). Free ones and, with the master key, everything is owned.
export const owns = (wallet, item) => !!item && (wallet.master || !item.price || wallet.owned.includes(item.id));
// The wallet after buying item, or null: already owned, or not enough fish (never goes below 0).
export const buy = (wallet, item) =>
  !item || owns(wallet, item) || !(wallet.fish >= item.price) ? null : { ...wallet, fish: wallet.fish - item.price, owned: [...wallet.owned, item.id] };
// Put on an owned outfit item (item null takes it off), or null if it isn't owned.
export const wear = (wallet, kind, item) =>
  item && (item.kind !== kind || !owns(wallet, item)) ? null : { ...wallet, worn: { ...wallet.worn, [kind]: item?.id ?? null } };
// The cat you race: the saved pick if you own it, else Ginger Tabby (a paid cat picked before cats cost fish).
export const catFor = (wallet, saved) => (Number.isInteger(saved) && owns(wallet, CAT_SHOP[saved]) ? saved : 0);

// A finished race: what it pays, and the wallet after. race = { map, laps, place, stars (0-3), fish, time, lap, medal (0-3), solo }.
export function settle(wallet, race, day, maps) {
  const daily = dailyReady(wallet, day);
  const parts = { place: PLACE_FISH[race.place - 1] ?? 0, stars: race.stars * STAR_FISH, fish: race.fish };
  const total = (parts.place + parts.stars + parts.fish) * (daily ? 2 : 1);
  const streak = !daily ? wallet.streak : wallet.day && nextDay(wallet.day) === day ? wallet.streak + 1 : 1;
  const old = wallet.best[race.map]?.[race.laps];
  const best = {
    race: Math.min(race.time, old?.race ?? Infinity), lap: Math.min(race.lap, old?.lap ?? Infinity),
    medal: Math.max(race.medal, old?.medal ?? 0), stars: Math.max(race.stars, old?.stars ?? 0),
  };
  const after = {
    ...wallet, fish: wallet.fish + total, day, streak,
    losses: race.solo ? { ...wallet.losses, [race.map]: race.place === 1 ? 0 : (wallet.losses[race.map] ?? 0) + 1 } : wallet.losses,
    best: { ...wallet.best, [race.map]: { ...wallet.best[race.map], [race.laps]: best } },
  };
  return {
    wallet: after, total, parts, daily, streak,
    record: !old || race.time < old.race, // a new fastest time on this city at this many laps
    newBest: !old || race.medal > old.medal || race.stars > old.stars,
    unlocked: maps.filter((m) => !isUnlocked(wallet, m) && isUnlocked(after, m)).map((m) => m.id),
  };
}

// The master key off: only what was raced for or bought is left. Before rounds it raised the fish without keeping the
// old count, so only the fish won since can be told apart.
const lock = (wallet) => {
  const kept = (id) => (wallet.owned.includes(id) ? id : null);
  return {
    ...wallet, master: false, fish: wallet.master === true ? Math.max(0, wallet.fish - MASTER_FISH) : wallet.fish,
    worn: eachKind((kind) => kept(wallet.worn[kind])),
  };
};

// The master key: everything open on this device; the same code again turns it off. hash is for tests.
export async function tryMaster(wallet, code, hash = MASTER) {
  for (const c of new Set([code, code.trim()])) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c)));
    if ([...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") === hash) return wallet.master ? lock(wallet) : { ...wallet, master: MASTER_ROUND };
  }
  return null;
}
