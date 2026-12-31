// Everything the player creates, in the browser's own storage on this device. Written at once at each move, so that nothing is lost when the app is closed.
import { APP, Game } from "./game.js";
import { change, cleaned, settings } from "./settings.js";

const FORMAT = `${APP}-backup`;
const list = (name, check) => {
  let text = null;
  try { text = localStorage.getItem(`${APP}-${name}`); } catch { /* No storage here. */ }
  if (!text) return [];
  try { const content = JSON.parse(text); if (!Array.isArray(content)) throw new Error("Not a list"); return check(content); } catch (error) {
    console.error(error);
    // Kept aside instead of overwritten.
    try { localStorage.setItem(`${APP}-${name}-damaged`, text); } catch { /* Then it is lost. */ }
    return [];
  }
};
const usable = (items, check) => items.flatMap((item) => { try { const result = check(item); return result ? [result] : []; } catch { return []; } });
/** Games are brought back to life by playing their moves again, so what is stored always follows the rules. */
const checkedGames = (records) => usable(records, (r) => new Game(r));
const checkedResults = (records) => usable(records, Game.checkedResult);

const games = new Map(list("games", checkedGames).map((g) => [g.slot, g])), results = new Map(list("results", checkedResults).map((r) => [r.id, r]));

function write(name, content) {
  try { localStorage.setItem(`${APP}-${name}`, JSON.stringify(content)); } catch (error) { console.error(error); dispatchEvent(new Event("not-stored")); }
}
const writeGames = () => write("games", [...games.values()].map((g) => g.record()));
const writeResults = () => write("results", [...results.values()]);

export const store = {
  /** Games in progress, latest first. There is one per slot. */
  games: () => [...games.values()].sort((a, b) => b.updatedAt - a.updatedAt),
  game: (slot) => games.get(slot) ?? null,
  results: () => [...results.values()].sort((a, b) => b.finishedAt - a.finishedAt),

  save(game) { game.updatedAt = Date.now(); games.set(game.slot, game); writeGames(); },
  /** Begins a game. An earlier one in its place counts as given up, if it was really played. */
  begin(game) {
    const earlier = games.get(game.slot);
    if (earlier?.started) store.record(earlier);
    store.save(game);
  },
  record(game) { results.set(game.id, game.result(Date.now())); writeResults(); },
  unrecord(game) { if (results.delete(game.id)) writeResults(); },
  /** Records the result and removes the game. */
  finish(game) { store.record(game); games.delete(game.slot); writeGames(); },

  backup() {
    const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const content = { format: FORMAT, version: 1, settings, games: [...games.values()].map((g) => g.record()), results: [...results.values()] };
    return new File([JSON.stringify(content)], `${APP}-${day}.json`, { type: "application/json" });
  },
  /** Reads a backup file and keeps only what is usable. Throws when it is no backup at all. */
  read(text) {
    const content = JSON.parse(text);
    if (content?.format !== FORMAT || content.version !== 1 || !Array.isArray(content.games) || !Array.isArray(content.results)) throw new Error("No backup");
    return { games: checkedGames(content.games), results: checkedResults(content.results), settings: cleaned(content.settings) };
  },
  /** Adds a backup to what is there; of two games in the same place the later one stays. */
  merge(backup) {
    for (const game of backup.games) if (!(games.get(game.slot)?.updatedAt >= game.updatedAt)) games.set(game.slot, game);
    for (const result of backup.results) results.set(result.id, result);
    writeGames(); writeResults();
    change(backup.settings);
  },
};
