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
import { SANFRANCISCO } from "./sanfrancisco.js";
import { VENICE } from "./venice.js";
import { REYKJAVIK } from "./reykjavik.js";
import { MEXICOCITY } from "./mexicocity.js";
import { CAPETOWN } from "./capetown.js";
import { AMSTERDAM } from "./amsterdam.js";
import { BEIJING } from "./beijing.js";

export const MAPS = [PARIS, MUMBAI, TOKYO, NEWYORK, LONDON, CAIRO, RIO, ISTANBUL, SYDNEY, SANFRANCISCO, VENICE, REYKJAVIK, MEXICOCITY, CAPETOWN, AMSTERDAM, BEIJING];
export const mapById = (id) => MAPS.find((m) => m.id === id);
// Quick play's city: one an hour, the same for everyone so the queue isn't split. The server races it and the home
// screen names it, so it depends on the time alone.
export const quickMap = (now) => MAPS[Math.floor(now / 3600000) % MAPS.length];
