// Looks for a way to win from any position, for the hints and to choose the deals.
import { fits, isRed, rankOf, suitOf } from "./game.js";

/** The cards that can come to the top of the waste, each with the number of turns of the stock that brings it there. */
function reachable(table) {
  const found = [], seen = new Set(), size = table.stock.length + table.waste.length;
  if (!size) return found;
  let { stock, waste } = table;
  stock = stock.slice(); waste = waste.slice();
  for (let turns = 0, start = null; ; turns++) {
    if (waste.length && !seen.has(waste.at(-1))) { seen.add(waste.at(-1)); found.push([waste.at(-1), turns]); }
    // From the first full round on, everything repeats.
    if (!stock.length) { if (start) break; start = true; stock = waste.reverse(); waste = []; } else for (let i = 0; i < table.draw && stock.length; i++) waste.push(stock.pop());
  }
  return found;
}

/** All moves worth trying, the most promising first, as [weight, turns of the stock, move]. With `all`, really all. */
function choices(table, all) {
  const { columns, done } = table, list = [];
  const low = (red) => (red ? Math.min(done[1], done[2]) : Math.min(done[0], done[3]));
  // Nothing on the table can need such a card any more.
  const spare = (card) => rankOf(card) <= Math.min(low(!isRed(card)) + 1, low(isRed(card)) + 2);
  const ends = columns.map((c) => c.cards.at(-1)), empty = ends.indexOf(undefined);
  for (let i = 0; i < 7; i++) {
    const { hidden, cards } = columns[i];
    if (!cards.length) continue;
    const top = ends[i];
    if (done[suitOf(top)] === rankOf(top)) {
      if (spare(top)) return [[0, 0, `${i + 1}f`]];
      list.push([cards.length - 1 === hidden && hidden ? 90 : 55, 0, `${i + 1}f`]);
    }
    for (let start = hidden; start < cards.length; start++) {
      const card = cards[start], whole = start === hidden, count = cards.length - start;
      for (let j = 0; j < 7; j++) {
        if (j === i || !fits(card, ends[j]) || (ends[j] === undefined && (j !== empty || (whole && !hidden)))) continue;
        let weight = 0;
        if (whole) weight = hidden ? 80 + hidden : 60;
        else if (done[suitOf(cards[start - 1])] === rankOf(cards[start - 1])) weight = 45;
        if (weight || all) list.push([weight, 0, `${i + 1}${j + 1}${count.toString(36)}`]);
      }
    }
  }
  for (const [card, turns] of reachable(table)) {
    if (done[suitOf(card)] === rankOf(card)) {
      if (spare(card) && table.draw === 1) return [[0, turns, "wf"]];
      list.push([70 - turns / 100, turns, "wf"]);
    }
    for (let j = 0; j < 7; j++) if (fits(card, ends[j]) && (ends[j] !== undefined || j === empty)) list.push([(ends[j] === undefined ? 58 : 50) - turns / 100, turns, `w${j + 1}`]);
  }
  if (all) for (let suit = 0; suit < 4; suit++) {
    const card = suit * 13 + done[suit] - 1;
    if (done[suit]) for (let j = 0; j < 7; j++) if (fits(card, ends[j]) && (ends[j] !== undefined || j === empty)) list.push([-1, 0, `${"ABCD"[suit]}${j + 1}`]);
  }
  return list.sort((a, b) => b[0] - a[0]);
}

const key = (table) => `${table.columns.map((c) => `${c.hidden}:${c.cards.join()}`).sort().join("|")}|${table.done.join()}|${table.draw === 1 ? "" : table.waste.length}`;

function search(start, limit, all) {
  const seen = new Set([key(start)]), path = [], open = [{ table: start, list: choices(start, all), next: 0, steps: 0 }];
  let looked = 0;
  while (open.length) {
    const here = open.at(-1);
    if (here.next === here.list.length) { open.pop(); path.length -= here.steps; continue; }
    const [, turns, move] = here.list[here.next++], table = here.table.copy();
    for (let i = 0; i < turns; i++) table.play("s");
    table.play(move);
    const name = key(table);
    if (seen.has(name)) continue;
    seen.add(name);
    for (let i = 0; i < turns; i++) path.push("s");
    path.push(move);
    if (table.isWon) return path;
    if (++looked >= limit) return undefined;
    open.push({ table, list: choices(table, all), next: 0, steps: turns + 1 });
  }
  return null;
}

/** The moves that win from here, null when it is certain that none do, or undefined when `limit` positions gave no answer. */
export function solve(table, limit = 4000) {
  if (table.isWon) return [];
  const quick = search(table, limit, false);
  return quick ?? search(table, limit, true);
}
