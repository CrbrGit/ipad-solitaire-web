// Chooses the deals of the game: only those with a known way to win, turning one card or three. Writes site/js/deals.js.
//   node scripts/deals.mjs FROM TO     prints those among the seeds FROM to TO-1
//   node scripts/deals.mjs write FILE...   puts such lists together
import { readFileSync, writeFileSync } from "node:fs";
import { Table } from "../site/js/game.js";
import { solve } from "../site/js/solver.js";

const [, , first, ...rest] = process.argv;
if (first === "write") {
  const deals = rest.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).sort((a, b) => a - b).slice(0, 3000);
  writeFileSync(new URL("../site/js/deals.js", import.meta.url), `// Deals that can be won, turning one card or three. Made by scripts/deals.mjs.\nexport const DEALS = ${JSON.stringify(deals)};\n`);
  console.log(`${deals.length} deals, the last ${deals.at(-1)}`);
} else {
  const deals = [];
  for (let seed = Number(first); seed < Number(rest[0]); seed++) if ([3, 1].every((draw) => solve(new Table(seed, draw), 1000))) deals.push(seed);
  console.log(JSON.stringify(deals));
}
