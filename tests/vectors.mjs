// What the iPad app must reproduce exactly. After changing the rules: node tests/vectors.mjs, and copy vectors.json to the tests of the iPad app.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { finishedResult, savedGame } from "./samples.mjs";
const backup = (app, settings) => ({ format: `${app}-backup`, version: 1, settings, games: [savedGame], results: [finishedResult] });
import { DEALS } from "../site/js/deals.js";
import { Table } from "../site/js/game.js";
import { dailyDeal } from "../site/js/daily.js";
import { solve } from "../site/js/solver.js";

export const vectors = () => ({
  deals: DEALS.slice(0, 4).map((seed) => { const { columns, stock } = new Table(seed, 1); return { seed, columns: columns.map((c) => c.cards), stock }; }),
  ways: DEALS.slice(0, 40).flatMap((seed) => [1, 3].map((draw) => ({ seed, draw, moves: solve(new Table(seed, draw)).join(" ") }))),
  days: [9496, 9497, 9498, 10000].map((day) => [day, dailyDeal(day)]),
  backup: backup("solitaire", { sounds: false, showTimer: true, table: "navy", drawThree: true, tapMoves: false }),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL("vectors.json", import.meta.url), `${JSON.stringify(vectors())}\n`);
