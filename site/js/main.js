import { offline, prepareOffline } from "./offline.js";
import { again, playPage, resultsPage } from "./pages.js";
import { openGame } from "./play.js";
import { settingsPage } from "./settings-page.js";
import { store } from "./store.js";
import { k, language, t } from "./texts.js";
import { el, icon, inform } from "./ui.js";
import { name } from "./words.js";

const TABS = [["play", k("Play"), "play", playPage], ["results", k("Results"), "trophy", resultsPage], ["settings", k("Settings"), "gear", settingsPage]];
const app = document.getElementById("app");
let tab = "play", drawing = 0;

document.documentElement.lang = language;
document.title = t(name);

let playing = false;
const actions = {
  show: () => show(),
  /** Plays a game, and the next ones the player asks for, until they leave. */
  async open(game) {
    if (playing) return;
    playing = true;
    // The page is hidden during the game and would forget its place.
    const place = scrollY;
    try {
      for (let next = game; next;) {
        const wish = await openGame(next);
        if (wish) store.begin(next = wish === "again" ? again(next) : wish); else next = null;
      }
    } finally { playing = false; }
    await show(tab, place);
  },
  begin(game) { if (!playing) { store.begin(game); return actions.open(game); } return undefined; },
};

async function show(next = tab, place = scrollY) {
  const changed = next !== tab, turn = ++drawing;
  tab = next;
  const [, title, , page] = TABS.find(([id]) => id === tab);
  let content;
  try { content = await page(actions); } catch (error) {
    console.error(error);
    content = el("p", { class: "empty" }, t("Your data could not be read"));
  }
  // A slower, earlier request must not replace a newer page.
  if (turn !== drawing) return;
  app.replaceChildren(
    el("nav", { class: "tabs" }, ...TABS.map(([id, label, symbol]) => el("button", {
      type: "button", id: `tab-${id}`, "aria-current": id === tab ? "page" : undefined, onclick: () => show(id),
    }, icon(symbol), el("span", {}, t(label))))),
    offline.update ? el("p", { class: "banner" }, t("A new version is ready."), " ", el("button", { type: "button", onclick: offline.update }, t("Restart"))) : "",
    el("main", {}, el("h1", {}, t(tab === "play" ? name : title)), content));
  scrollTo(0, changed ? 0 : place);
}

addEventListener("offline-changed", () => {
  const status = document.getElementById("offline-status");
  if (status) { status.textContent = offline.text; status.dataset.ready = String(offline.ready); }
  if (offline.update && !playing && !document.querySelector(".banner, dialog")) show();
});
let warned = false;
addEventListener("not-stored", () => { if (!warned) { warned = true; inform(t("Your progress could not be saved"), t("Check that this iPad has free storage.")); } });
addEventListener("unhandledrejection", (event) => { console.error(event.reason); });
// Safari's own page zoom would get in the way of the game.
document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });

await show();
prepareOffline();
