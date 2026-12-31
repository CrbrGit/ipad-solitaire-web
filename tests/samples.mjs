// A game and a result as stored.
import { DEALS } from "../site/js/deals.js";
import { Game } from "../site/js/game.js";
import { solve } from "../site/js/solver.js";
/** Begins a game and plays the solver's way, all of it but the last `left` moves. */
export function played({ seed = DEALS[0], draw = 1, left = 0, ...more } = {}) {
  const game = new Game({ id: "99999999-2222-4333-8444-555555555555", seed, draw, ...more }), way = solve(game.table);
  for (const move of way.slice(0, way.length - left)) game.play(move);
  return { game, rest: way.slice(way.length - left) };
}
export const savedGame = { ...played({ left: 70 }).game.record(), seconds: 75, updatedAt: 1798700000000 };
export const finishedResult = { id: "11111111-2222-4333-8444-555555555555", slot: "free", day: null, won: true, draw: 3, moves: 141, undos: 0, hints: 1, seconds: 412, finishedAt: 1798600000000 };
