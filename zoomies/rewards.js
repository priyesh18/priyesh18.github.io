// Rewards, kept on this device in the wallet (localStorage "zoomies-wallet"). Pure: no DOM, no storage, so it's tested.
//   wallet = { fish, stars, day, streak, master, best: { [mapId]: { [laps]: { race, lap, medal, stars } } }, owned: [id], worn: { hat, collar } }
// Stars collected (all races, every star) unlock cities; fish buy cats and outfits (outfits.js) in the Wardrobe.
export const PLACE_FISH = [30, 20, 15, 10], STAR_FISH = 10;
export const MASTER_FISH = 9999;
// SHA-256 of the master key code (tap the logo 7 times). The code itself is never in the repo.
export const MASTER = "76d38b06ca626da4324d1f7174fc288b7d5eb55a85320b289378d1f910639038";

// The local calendar day, "2026-12-21": a daily bonus follows the player's own midnight.
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nextDay = (day) => { const [y, m, d] = day.split("-").map(Number); return dayOf(new Date(y, m - 1, d + 1)); };

export const fresh = () => ({ fish: 0, stars: 0, day: null, streak: 0, master: false, best: {}, owned: [], worn: { hat: null, collar: null } });

// Cats by their index in draw.js CATS: Ginger Tabby, Black Cat, Tuxedo and Calico are everyone's; the rest cost fish.
export const CAT_PRICES = [0, 0, 800, 1200, 1000, 0, 0, 600];
export const CAT_SHOP = CAT_PRICES.map((price, i) => ({ id: `cat${i}`, kind: "cat", price }));

// The wallet as stored, or a new one; a player from before rewards keeps their best (Paris, 2 laps) and its stars.
export function load(stored, oldBest) {
  if (stored && typeof stored === "object") {
    const owned = Array.isArray(stored.owned) ? stored.owned.filter((id) => typeof id === "string") : [];
    return { ...fresh(), ...stored, best: stored.best ?? {}, owned, worn: { hat: stored.worn?.hat ?? null, collar: stored.worn?.collar ?? null } };
  }
  const w = fresh();
  if (oldBest?.race) {
    w.best.paris = { 2: { race: oldBest.race, lap: oldBest.lap, medal: oldBest.medal ?? 0, stars: oldBest.stars ?? 0 } };
    w.stars = oldBest.stars ?? 0;
  }
  return w;
}

export const isUnlocked = (wallet, map) => wallet.master || wallet.stars >= map.stars;
// Is today's first race (×2) still to come?
export const dailyReady = (wallet, day) => wallet.day !== day;

// Shop items are { id, kind, price } (CAT_SHOP, outfits.js). Free ones and, with the master key, everything is owned.
export const owns = (wallet, item) => !!item && (wallet.master || !item.price || wallet.owned.includes(item.id));
// The wallet after buying item, or null: already owned, or not enough fish (never goes below 0).
export const buy = (wallet, item) =>
  !item || owns(wallet, item) || !(wallet.fish >= item.price) ? null : { ...wallet, fish: wallet.fish - item.price, owned: [...wallet.owned, item.id] };
// Put on an owned hat or collar (item null takes it off), or null if it isn't owned.
export const wear = (wallet, kind, item) =>
  item && (item.kind !== kind || !owns(wallet, item)) ? null : { ...wallet, worn: { ...wallet.worn, [kind]: item?.id ?? null } };
// The cat you race: the saved pick if you own it, else Ginger Tabby (a paid cat picked before cats cost fish).
export const catFor = (wallet, saved) => (Number.isInteger(saved) && owns(wallet, CAT_SHOP[saved]) ? saved : 0);

// A finished race: what it pays, and the wallet after. race = { map, laps, place, stars (0-3), fish, time, lap, medal (0-3) }.
export function settle(wallet, race, day, maps) {
  const daily = dailyReady(wallet, day);
  const parts = { place: PLACE_FISH[race.place - 1] ?? 0, stars: race.stars * STAR_FISH, fish: race.fish };
  const total = (parts.place + parts.stars + parts.fish) * (daily ? 2 : 1);
  const streak = !daily ? wallet.streak : wallet.day && nextDay(wallet.day) === day ? wallet.streak + 1 : 1;
  const stars = wallet.stars + race.stars;
  const old = wallet.best[race.map]?.[race.laps];
  const best = {
    race: Math.min(race.time, old?.race ?? Infinity), lap: Math.min(race.lap, old?.lap ?? Infinity),
    medal: Math.max(race.medal, old?.medal ?? 0), stars: Math.max(race.stars, old?.stars ?? 0),
  };
  const after = {
    ...wallet, fish: wallet.fish + total, stars, day, streak,
    best: { ...wallet.best, [race.map]: { ...wallet.best[race.map], [race.laps]: best } },
  };
  return {
    wallet: after, total, parts, daily, streak,
    record: !old || race.time < old.race, // a new fastest time on this city at this many laps
    newBest: !old || race.medal > old.medal || race.stars > old.stars,
    unlocked: maps.filter((m) => !isUnlocked(wallet, m) && isUnlocked(after, m)).map((m) => m.id),
  };
}

// The master key: everything open and fish to spend, on this device. hash is for tests.
export async function tryMaster(wallet, code, hash = MASTER) {
  for (const c of new Set([code, code.trim()])) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c)));
    if ([...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") === hash) return { ...wallet, master: true, fish: Math.max(wallet.fish, MASTER_FISH) };
  }
  return null;
}
