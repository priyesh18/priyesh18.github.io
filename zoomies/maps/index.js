// Every map, in unlock order. Registering a map here is what puts it in the game and under the tests.
import { PARIS } from "./paris.js";
import { MUMBAI } from "./mumbai.js";
import { TOKYO } from "./tokyo.js";
import { NEWYORK } from "./newyork.js";
import { LONDON } from "./london.js";
import { CAIRO } from "./cairo.js";
import { RIO } from "./rio.js";
import { ISTANBUL } from "./istanbul.js";
import { SYDNEY } from "./sydney.js";

export const MAPS = [PARIS, MUMBAI, TOKYO, NEWYORK, LONDON, CAIRO, RIO, ISTANBUL, SYDNEY];
export const mapById = (id) => MAPS.find((m) => m.id === id);
// Quick play's city: one an hour, the same for everyone so the queue isn't split. The server races it and the home
// screen names it, so it depends on the time alone.
export const quickMap = (now) => MAPS[Math.floor(now / 3600000) % MAPS.length];
