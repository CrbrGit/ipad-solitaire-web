import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { vectors } from "./vectors.mjs";
import { wordProblems } from "./words.mjs";
import { DEALS } from "../site/js/deals.js";
import { Game, Table } from "../site/js/game.js";
import { solve } from "../site/js/solver.js";
import { finishedResult, played, savedGame } from "./samples.mjs";

const damaged = [{ draw: 2 }, { seed: -1 }, { moves: "s s zz" }, { moves: "1f 1f 1f" }, { day: "x" }, { undos: 0.5 }];
/** A table with these columns, all open, and nothing else unless given. */
const table = (columns, more = {}) => Object.assign(new Table(1, more.draw ?? 1), { columns: Array.from({ length: 7 }, (_, i) => ({ hidden: 0, cards: columns[i] ?? [] })), stock: [], waste: [], done: [0, 0, 0, 0], ...more });
/** Deals of which every way was tried. */
const LOST = [[25, 3], [62, 3], [74, 3], [83, 3], [102, 1]];
const S = 0, H = 13, D = 26, C = 39;

test("52 different cards are dealt", () => {
  const { columns, stock } = new Table(5, 1);
  assert.deepEqual(columns.map((c) => [c.cards.length, c.hidden]), [0, 1, 2, 3, 4, 5, 6].map((i) => [i + 1, i]));
  assert.equal(new Set([...stock, ...columns.flatMap((c) => c.cards)]).size, 52);
});

test("what may lie on what", () => {
  const t = table([[S + 6, H + 5], [C + 7], [D + 7], [H + 12], [], [S + 0], [S + 1]]);
  assert.deepEqual(["132", "122", "121", "131", "151", "451", "152", "6f", "7f", "11", "991", "ab", "", "w1", "A1"].map((m) => t.allows(m)), [true, false, false, false, false, true, false, true, false, false, false, false, false, false, false]);
  t.play("6f");
  assert.equal(t.allows("7f"), true);
  t.play("7f");
  assert.deepEqual(t.done, [2, 0, 0, 0]);
});

test("cards can come back from the foundations, and a covered card is turned", () => {
  const t = table([[H + 9, D + 2], [H + 0]], { done: [2, 0, 0, 0] });
  t.columns[0].hidden = 1;
  assert.equal(t.allows("A1"), true);
  t.play("A1");
  assert.deepEqual([t.columns[0].cards, t.done[0]], [[H + 9, D + 2, S + 1], 1]);
  assert.equal(t.allows("123"), false, "not with the hidden card");
  t.columns[1].cards = [C + 3];
  t.play("122");
  assert.equal(t.columns[0].hidden, 0);
});

test("the stock turns one or three cards and starts again in the same order", () => {
  for (const draw of [1, 3]) {
    const t = new Table(3, draw), before = t.stock.slice();
    t.play("s");
    assert.equal(t.waste.length, draw);
    assert.equal(t.waste[0], before.at(-1));
    while (t.stock.length) t.play("s");
    t.play("s");
    assert.deepEqual([t.stock, t.waste], [before, []]);
  }
});

test("the chosen deals can be won, turning one card or three", () => {
  assert.equal(new Set(DEALS).size, 3000);
  for (let i = 0; i < DEALS.length; i += 60) for (const draw of [1, 3]) {
    const { game } = played({ seed: DEALS[i], draw });
    assert.ok(game.isWon, `${DEALS[i]}/${draw}`);
  }
});

test("the solver knows when a game is lost", () => {
  for (const [seed, draw] of LOST) assert.equal(solve(new Table(seed, draw), 4000), null, `${seed}/${draw}`);
  // From a lost position no move leads to one that can be won.
  const [[seed, draw]] = LOST, start = new Table(seed, draw);
  for (let a = "1"; a <= "7"; a++) for (let b = 1; b <= 7; b++) if (start.allows(`${a}${b}1`)) { const next = start.copy(); next.play(`${a}${b}1`); assert.ok(!solve(next, 4000)); }
});

test("undo, and the end by itself", () => {
  const { game } = played({ left: 1 }), before = JSON.stringify(game.table);
  const ending = game.table.ending();
  assert.ok(ending.length >= 1);
  game.play(ending[0]);
  game.undo();
  assert.equal(JSON.stringify(game.table), before);
  for (const move of ending) assert.ok(game.play(move));
  assert.ok(game.isWon);
  assert.equal(game.table.ending(), null);
  assert.equal(new Table(1, 1).ending(), null);
});

test("records come back as they were, and damaged ones are refused", () => {
  assert.deepEqual(new Game(JSON.parse(JSON.stringify(savedGame))).record(), savedGame);
  for (const wrong of [{ id: "A B" }, { id: undefined }, { seconds: -1 }, { seconds: null }, ...damaged]) assert.throws(() => new Game({ ...savedGame, ...wrong }), JSON.stringify(wrong));
  assert.deepEqual(Game.checkedResult({ ...finishedResult, more: 1 }), finishedResult);
  for (const wrong of [{ id: 5 }, { slot: "x" }, { won: 1 }, { seconds: "2" }, { finishedAt: undefined }]) assert.equal(Game.checkedResult({ ...finishedResult, ...wrong }), null);
  assert.equal(Game.checkedResult(null), null);
});

test("every text has a French version, and none is left over", () => assert.deepEqual(wordProblems(), { missing: [], unused: [] }));

test("the iPad app and this one agree", () => assert.deepEqual(JSON.parse(readFileSync(new URL("vectors.json", import.meta.url), "utf8")), JSON.parse(JSON.stringify(vectors())), "made by tests/vectors.mjs"));

