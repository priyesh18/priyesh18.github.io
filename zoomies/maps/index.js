// Every map, in unlock order. Registering a map here is what puts it in the game and under the tests.
import { PARIS } from "./paris.js";
import { MUMBAI } from "./mumbai.js";
import { TOKYO } from "./tokyo.js";

export const MAPS = [PARIS, MUMBAI, TOKYO];
export const mapById = (id) => MAPS.find((m) => m.id === id);
