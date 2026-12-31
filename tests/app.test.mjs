// What all games of this family have in common: offline use, new versions, settings, backup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APP } from "../site/js/game.js";
import { goneOutside, site, stored, version, visit } from "./browser.mjs";
import { finishedResult, savedGame } from "./samples.mjs";

const data = { [`${APP}-games`]: [savedGame], [`${APP}-results`]: [finishedResult] };
const ready = async (page) => { await page.click("#tab-settings"); await page.waitForSelector('#offline-status[data-ready="true"]', { timeout: 60_000 }); };

test("everything works with the server switched off, in French", async (t) => {
  const { page, server, shot, problems, elsewhere } = await visit(t, { language: "fr-FR", data });
  assert.equal(await page.getAttribute("html", "lang"), "fr");
  await shot("play-fr");
  await ready(page);
  await shot("settings-fr");
  await page.click("#tab-results");
  await page.waitForSelector(`[data-result="${finishedResult.id}"]`);
  await shot("results-fr");
  await server.stop();
  await assert.rejects(fetch(server.url));
  await page.reload();
  await page.waitForSelector("main");
  await page.click("#tab-results");
  await page.waitForSelector(`[data-result="${finishedResult.id}"]`);
  assert.deepEqual([problems, elsewhere], [[], []]);
});

test("a new version waits, then replaces the old one and leaves the other games alone", async (t) => {
  const { page, server, problems } = await visit(t, { data });
  await ready(page);
  const old = version(), next = "abcdef123456";
  await page.evaluate(() => caches.open(`jigsaw-web ${location.origin}/puzzle/ 1234`));
  server.changed["sw.js"] = readFileSync(`${site}sw.js`, "utf8").replace(old, next);
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
  await page.waitForSelector(".banner button");
  assert.ok((await page.textContent("main")).includes(old), "the running version is shown");
  await Promise.all([page.waitForEvent("load"), page.click(".banner button")]);
  await page.waitForSelector("main");
  await ready(page);
  assert.ok((await page.textContent("main")).includes(next));
  assert.deepEqual((await page.evaluate(() => caches.keys())).map((n) => n.split(" ")[0]).sort(), [`${APP}-web`, "jigsaw-web"].sort());
  assert.equal((await stored(page, `${APP}-games`)).length, 1);
  assert.deepEqual(problems, []);
});

test("settings stay, and a backup brings everything to another device", async (t) => {
  const { page } = await visit(t, { data });
  await page.click("#tab-settings");
  await page.click('[data-option="showTimer"]');
  await page.click('[data-value="navy"]');
  await page.reload();
  await page.click("#tab-settings");
  assert.equal(await page.isChecked('[data-option="showTimer"]'), true);
  await page.evaluate(() => { navigator.canShare = undefined; });
  await page.click("#create-backup");
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save-backup")]);
  const text = readFileSync(await download.path(), "utf8");
  assert.match(download.suggestedFilename(), new RegExp(`^${APP}-\\d{4}-\\d\\d-\\d\\d\\.json$`));

  const other = await visit(t);
  await other.page.click("#tab-settings");
  const give = (buffer) => other.page.setInputFiles("#backup-file", { name: "b.json", mimeType: "application/json", buffer: Buffer.from(buffer) });
  await give('{"format":"something"}');
  await other.page.click('.box [data-answer="true"]');
  assert.equal(await stored(other.page, `${APP}-games`), null);
  await give(text);
  await other.page.click('.box [data-answer="true"]');
  await other.page.click('.box [data-answer="true"]');
  assert.deepEqual(await stored(other.page, `${APP}-games`), await stored(page, `${APP}-games`));
  assert.deepEqual(await stored(other.page, `${APP}-results`), [finishedResult]);
  assert.equal((await stored(other.page, `${APP}-settings`)).table, "navy");
  assert.deepEqual(other.problems, []);
});

test("damaged data is put aside and the app still opens", async (t) => {
  const { page } = await visit(t, { data: { [`${APP}-games`]: [{ ...savedGame, moves: "nonsense" }, 7], [`${APP}-results`]: "x" } });
  await page.waitForSelector("#tab-play");
  await page.click("#tab-results");
  await page.waitForSelector(".empty");
  assert.equal(await stored(page, `${APP}-results-damaged`), "x");
});

for (const [name, size, dark] of [["portrait", { width: 834, height: 1112 }, false], ["dark", { width: 1112, height: 834 }, true], ["split", { width: 390, height: 834 }, false]]) {
  test(`the pages fit: ${name}`, async (t) => {
    const { page, shot, problems } = await visit(t, { size, dark, data });
    for (const tab of ["play", "results", "settings"]) {
      await page.click(`#tab-${tab}`);
      await page.waitForTimeout(200);
      await shot(`${name}-${tab}`);
      assert.equal(await goneOutside(page, size.width), false, tab);
    }
    assert.deepEqual(problems, []);
  });
}
