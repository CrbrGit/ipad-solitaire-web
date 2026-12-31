import assert from "node:assert/strict";
import { test } from "node:test";
import { DEALS } from "../site/js/deals.js";
import { Game } from "../site/js/game.js";
import { moving, showMoves, stored, visit } from "./browser.mjs";
import { played } from "./samples.mjs";

const saved = async (page) => (await stored(page, "solitaire-games"))?.[0];
const open = async (page) => { await page.click("#continue"); await page.waitForSelector(".surface .pc"); await page.waitForTimeout(200); };
const kept = (game) => ({ "solitaire-games": [{ ...game.record(), updatedAt: 1 }] });
/** The upper left corner of a card, which is what stays in view. */
const corner = async (page, card) => { const b = await page.locator(`.surface [data-card="${card}"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height * 0.1]; };

test("a new game: the stock, tapping, dragging, undoing", async (t) => {
  const { page, shot, problems } = await visit(t, { reduced: true });
  await shot("play");
  await page.click("#start");
  await page.waitForSelector("#stock");
  await page.waitForTimeout(250);
  await shot("game");
  const b = await page.locator("#stock").boundingBox();
  await page.mouse.click(b.x + 40, b.y + 60);
  await page.mouse.click(b.x + 40, b.y + 60);
  assert.equal((await saved(page)).moves, "s s");
  await page.waitForTimeout(400);
  assert.ok((await moving(page, () => document.querySelector("#undo").click())).includes("transform"), "the card is seen moving");
  assert.equal((await saved(page)).moves, "s");
  await page.click("#back");
  assert.deepEqual(problems, []);
});

test("each move of a whole game by dragging, up to the congratulations", async (t) => {
  const { game, rest } = played({ left: 26 });
  const { page, shot, problems } = await visit(t, { query: "?show=stars", reduced: true, data: kept(game) });
  await open(page);
  await shot("late");
  for (const move of rest) {
    if (await page.isVisible("#finish-game")) break;
    if (move === "s") { const b = await page.locator("#stock").boundingBox(); await page.mouse.click(b.x + 40, b.y + 60); game.play("s"); await page.waitForTimeout(240); continue; }
    const cards = game.table.taken(move), [x, y] = await corner(page, cards[0]);
    const target = await page.locator(move[1] === "f" ? "#base-0" : `#column-${move[1]}`).boundingBox(), on = move[1] === "f" ? null : game.table.columns[move[1] - 1].cards.at(-1);
    const place = on === null || on === undefined ? target : await page.locator(`.surface [data-card="${on}"]`).boundingBox();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y + 30);
    await page.mouse.move(place.x + place.width / 2 + 6, place.y + place.height * 0.1 + 14, { steps: 3 });
    await page.mouse.up();
    game.play(move);
    assert.equal((await saved(page)).moves, game.moves.join(" "), move);
    await page.waitForTimeout(240);
  }
  if (!game.isWon) await page.click("#finish-game");
  await showMoves(page);
  await page.waitForSelector(".finish");
  await shot("won");
  const heights = await page.$$eval(".slot", (all) => all.map((e) => Math.round(e.getBoundingClientRect().height)));
  assert.equal(new Set(heights).size, 1, `all places are of one size: ${heights}`);
  const [result] = await stored(page, "solitaire-results");
  assert.equal(result.won, true);
  assert.equal(await saved(page), undefined);
  await page.click("#again");
  await page.waitForSelector("#stock");
  assert.equal((await saved(page)).moves, "");
  assert.deepEqual(problems, []);
});

test("following only the hints wins", async (t) => {
  const { game } = played({ left: 32, draw: 3 });
  const { page, shot } = await visit(t, { data: kept(game) });
  await open(page);
  for (let i = 0; i < 60 && !await page.isVisible("#finish-game") && !await page.isVisible(".finish"); i++) {
    await page.click("#hint");
    const lit = await page.$$eval(".hinted", (all) => all.map((e) => e.dataset.card ?? e.id));
    assert.ok(lit.length, "something is shown");
    if (i === 0) { await page.waitForTimeout(300); await shot("hint"); }
    // The plan itself is not visible from outside: the game's own solver gives the same.
    const now = new Game(await saved(page)), { solve } = await import("../site/js/solver.js");
    game.plan ??= solve(now.table, 12_000);
    const move = game.plan.shift();
    if (move === "s") { const b = await page.locator("#stock").boundingBox(); await page.mouse.click(b.x + 40, b.y + 60); await page.waitForTimeout(240); continue; }
    const [x, y] = await corner(page, now.table.taken(move)[0]), last = now.table.taken(move)[0], target = move[1] === "f" ? await page.locator("#base-0").boundingBox() : null, on = target ? null : now.table.columns[move[1] - 1].cards.at(-1);
    const place = target ?? await page.locator(on === undefined ? `#column-${move[1]}` : `.surface [data-card="${on}"]`).boundingBox();
    assert.ok(lit.includes(String(last)));
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(place.x + place.width / 2 + 5, place.y + place.height * 0.1 + 12, { steps: 3 }); await page.mouse.up();
    await page.waitForTimeout(230);
  }
  assert.ok(await page.isVisible("#finish-game") || await page.isVisible(".finish"));
});

test("a tap moves a card to a good place, and refuses where there is none", async (t) => {
  // The first deal with a move between columns right at the start.
  const seed = DEALS.find((s) => { const g = new Game({ id: "a", seed: s, draw: 1 }); return "1234567".split("").some((a) => "1234567".split("").some((b) => g.table.allows(`${a}${b}1`))); });
  const game = new Game({ id: "a", seed, draw: 1 }), { page } = await visit(t, { data: kept(game) });
  await open(page);
  const movable = game.table.columns.findIndex((c, i) => ["1", "2", "3", "4", "5", "6", "7"].some((b) => game.table.allows(`${i + 1}${b}1`)) || game.table.allows(`${i + 1}f`));
  await page.mouse.click(...await corner(page, game.table.columns[movable].cards.at(-1)));
  assert.match((await saved(page)).moves, new RegExp(`^${movable + 1}`));
  await page.click("#undo");
  await page.waitForTimeout(250);
  const stuck = game.table.columns.findIndex((c, i) => !game.table.allows(`${i + 1}f`) && !["1", "2", "3", "4", "5", "6", "7"].some((b) => game.table.allows(`${i + 1}${b}1`)));
  await page.mouse.click(...await corner(page, game.table.columns[stuck].cards.at(-1)));
  assert.equal((await saved(page)).moves, "");
});

test("a lost game offers the way back", async (t) => {
  // Plays without thinking until the solver is certain.
  const { solve } = await import("../site/js/solver.js");
  let game;
  search: for (const seed of DEALS) {
    game = new Game({ id: "a", seed, draw: 3 });
    for (let i = 0; i < 70; i++) {
      const all = ["1f", "2f", "3f", "4f", "5f", "6f", "7f", "wf", ..."1234567".split("").flatMap((a) => "1234567".split("").map((b) => `${a}${b}1`)), "w1", "w2", "w3", "w4", "w5", "w6", "w7", "s"].filter((m) => game.table.allows(m) && m !== `${game.moves.at(-1)?.[1]}${game.moves.at(-1)?.[0]}1`);
      game.play(all[0]);
      if (i > 15 && i % 10 === 0 && solve(game.table, 1500) === null) break search;
    }
  }
  const { page, shot } = await visit(t, { data: kept(game) }), before = game.moves.length;
  await open(page);
  await page.click("#hint");
  await page.waitForSelector('[data-answer="back"]');
  await shot("lost");
  await page.click('[data-answer="back"]');
  await page.waitForTimeout(300);
  const now = new Game(await saved(page));
  assert.ok(now.moves.length < before);
  assert.ok(solve(now.table, 12_000));
});

test("the deal of the day, upright, dark, French, turning three", async (t) => {
  const { page, shot, problems } = await visit(t, { size: { width: 834, height: 1112 }, dark: true, language: "fr-FR" });
  await page.click('[data-value="true"]');
  await page.click("#daily");
  await page.waitForSelector("#stock");
  const b = await page.locator("#stock").boundingBox();
  await page.mouse.click(b.x + 40, b.y + 60);
  await page.waitForTimeout(700);
  await shot("daily-upright-fr");
  const game = await saved(page);
  assert.deepEqual([game.draw, game.moves, Number.isInteger(game.day)], [3, "s", true]);
  await page.click("#options");
  await page.waitForTimeout(100);
  await shot("menu-fr");
  await page.click("#restart");
  await page.click('[data-answer="true"]');
  await page.waitForTimeout(200);
  assert.deepEqual([(await saved(page)).seed, (await saved(page)).moves], [game.seed, ""]);
  assert.deepEqual(problems, []);
});
