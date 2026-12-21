// Every map, in unlock order. Registering a map here is what puts it in the game and under the tests.
import { PARIS } from "./paris.js";
import { MUMBAI } from "./mumbai.js";

export const MAPS = [PARIS, MUMBAI];
export const mapById = (id) => MAPS.find((m) => m.id === id);
