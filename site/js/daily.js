import { DEALS } from "./deals.js";
import { mixed, SeededRandom } from "./random.js";

/** The same deal for everybody on the same day. */
export const dailyDeal = (day) => DEALS[new SeededRandom(mixed(0xDA110000, day)).below(DEALS.length)];
