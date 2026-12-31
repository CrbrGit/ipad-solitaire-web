// The screen of a game: the buttons above, the clock, the menu and the congratulations. The game itself is in board.js.
import { createBoard } from "./board.js";
import { celebrate, nextShow, SHOWS } from "./celebrate.js";
import { settings, TABLES } from "./settings.js";
import { optionToggles, tableChoice } from "./settings-page.js";
import { play, prepareSounds } from "./sounds.js";
import { store } from "./store.js";
import { clock, k, t } from "./texts.js";
import { button, confirmed, el, figure, iconButton } from "./ui.js";

const root = document.getElementById("game"), app = document.getElementById("app");
const PRAISE = [k("Congratulations!"), k("Bravo!"), k("You did it!"), k("Brilliant!"), k("What a game!"), k("Magnificent!"), k("Beautifully done!")];
export const BAR = 66;
const isLight = (colour) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 > 150; };
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

function dress() {
  const [, colour] = TABLES[settings.table];
  root.style.setProperty("--table", colour);
  root.classList.toggle("light", isLight(colour));
}

/** Lets the player play `game` until they leave it. Gives null, "again" for another game, or the game to begin instead. */
export async function openGame(game) {
  prepareSounds();
  dress();
  root.hidden = false;
  app.hidden = true;
  try { return await new Promise((resolve) => screen(game, resolve)); } finally {
    root.hidden = true;
    root.replaceChildren();
    app.hidden = false;
  }
}

function screen(game, resolve) {
  const abort = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, { signal: abort.signal });
  let menu = null, over = false, closed = false;
  const time = el("span", { class: "pill", id: "time", hidden: !settings.showTimer, "aria-label": t("Time spent") }, clock(game.seconds)), status = el("div", { class: "status", role: "status" });
  const closeMenu = () => { menu?.remove(); menu = null; };
  const close = (wish = null) => {
    if (closed) return;
    closed = true;
    clearInterval(ticking);
    abort.abort();
    board.close?.();
    resolve(wish);
  };
  const leave = () => { if (!over) store.save(game); close(); };
  const update = () => {
    undo.disabled = !game.past?.length;
    status.replaceChildren(...board.status().map(([name, value, label]) => el("span", { class: "pill", id: name, "aria-label": label ?? value }, value)));
  };
  /** For board.js: what it may do with this screen. */
  const host = {
    on, close, update,
    get over() { return over || closed; },
    /** To be called after each change of the game. */
    changed() { closeMenu(); store.save(game); update(); },
    complete,
  };
  const undo = iconButton("undo", t("Undo"), () => { if (!over && game.undo()) { host.changed(); board.undone(); } }, { id: "undo" });
  const fresh = async (wish) => { closeMenu(); if (!game.started || await confirmed(t("Give up this game?"), "", t(wish === "again" ? "New Game" : "Start This Game Over"))) close(wish); };
  const options = iconButton("sliders", t("Options"), () => {
    if (menu) return closeMenu();
    menu = el("div", { class: "menu" }, ...optionToggles((key) => { if (key === "sounds") prepareSounds(); time.hidden = !settings.showTimer; board.restyle?.(); }), tableChoice(dress),
      board.restart ? button(t("Start This Game Over"), () => fresh(board.restart()), { id: "restart" }) : null, button(t("New Game"), () => fresh("again"), { id: "new-game" }));
    root.append(menu);
    return undefined;
  }, { id: "options" });
  const board = createBoard(game, host);
  const bar = el("div", { class: "bar" }, el("div", {}, iconButton("back", t("Back"), leave, { id: "back" }), status, time), el("div", {}, ...board.buttons, game.undo ? undo : "", options));
  root.replaceChildren(board.element, bar);

  const layout = () => {
    const css = getComputedStyle(root), px = (name) => parseFloat(css[name]) || 0;
    // The space for the board, below the buttons and inside the safe area.
    board.layout({ left: px("paddingLeft"), top: px("paddingTop") + BAR, width: root.clientWidth - px("paddingLeft") - px("paddingRight"), height: root.clientHeight - px("paddingTop") - px("paddingBottom") - BAR });
  };

  /** Congratulates. The board says what there is to tell; `keep` leaves the game in its place. */
  async function complete({ detail, figures, keep = false, buttons = [] }) {
    if (over || closed) return;
    over = true;
    closeMenu();
    // Kept at once: closing the app during the celebration loses nothing.
    if (keep) store.save(game); else store.finish(game);
    play("finish");
    const show = nextShow();
    if (!calm.matches) {
      const canvas = el("canvas", { class: "show" });
      root.append(canvas);
      celebrate(canvas, show);
      await new Promise((done) => { setTimeout(done, 1600); });
    }
    if (closed) return;
    const name = PRAISE[Math.floor(Math.random() * PRAISE.length)], done = button(t("Done"), () => close(), { class: "main", id: "done" });
    const message = el("div", { class: "finish", role: "dialog", "aria-label": t(name), "data-show": show },
      el("div", { class: "symbol", "aria-hidden": "true" }, SHOWS[show]),
      el("div", { class: "praise" }, el("h2", {}, t(name)), el("p", { class: "detail" }, detail)),
      el("div", { class: "figures" }, ...figures.map(([value, label]) => figure(value, label)), settings.showTimer ? figure(clock(game.seconds), t("Time")) : null),
      el("div", { class: "row" }, ...buttons.map(([label, id, action]) => button(label, () => { if (action) { message.remove(); root.querySelector(".show")?.remove(); over = false; action(); } else close("again"); }, { id })), done));
    root.append(message);
    done.focus({ preventScroll: true });
  }

  update();
  layout();
  new ResizeObserver(() => { if (!closed) layout(); }).observe(root);
  board.start?.();
  on(root, "pointerdown", (e) => { if (menu && !menu.contains(e.target) && !options.contains(e.target)) closeMenu(); });
  on(document, "keydown", (e) => { if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && !document.querySelector("dialog")) { e.preventDefault(); undo.click(); } });
  const ticking = setInterval(() => {
    if (document.hidden || over || document.querySelector("dialog")) return;
    game.seconds++;
    time.textContent = clock(game.seconds);
  }, 1000);
  on(document, "visibilitychange", () => { if (document.hidden && !over) store.save(game); });
}
