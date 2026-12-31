// The table on the screen: cards that can be tapped or dragged.
import { isRed, rankOf, suitOf } from "./game.js";
import { calm } from "./play.js";
import { settings } from "./settings.js";
import { solve } from "./solver.js";
import { play } from "./sounds.js";
import { k, percent, t } from "./texts.js";
import { ask, button, el, iconButton } from "./ui.js";

const SUITS = [k("spades"), k("hearts"), k("diamonds"), k("clubs")], NAMES = { 0: k("Ace"), 10: k("Jack"), 11: k("Queen"), 12: k("King") }, LETTERS = { 0: "A", 10: k("J"), 11: k("Q"), 12: k("K") };
const RATIO = 1.4, SPACE = 0.14, FACE_UP = 0.3, FACE_DOWN = 0.13, WASTE = 0.3, PAUSE = 95;
const letter = (card) => t(LETTERS[rankOf(card)] ?? String(rankOf(card) + 1));
const nameOf = (card) => t("%@ of %@", t(NAMES[rankOf(card)] ?? String(rankOf(card) + 1)), t(SUITS[suitOf(card)]));
const image = (name) => el("img", { src: `cards/${name}.svg`, alt: "", draggable: false });

/** The two sides of a card. */
export function cardElement(card) {
  const suit = `suit-${suitOf(card)}`, rank = rankOf(card), court = rank > 9 ? `${"jqk"[rank - 10]}-${Number(isRed(card))}` : null;
  return el("div", { class: `pc ${isRed(card) ? "red" : "black"}`, "data-card": String(card) },
    el("div", { class: "front" }, el("span", { class: "corner" }, el("b", {}, letter(card)), image(suit)), el("span", { class: court ? "court" : "center" }, image(court ?? suit))),
    el("div", { class: "back" }, image("back")));
}

export function createBoard(game, host) {
  const surface = el("div", { class: "surface" }), cards = Array.from({ length: 52 }, (_, card) => cardElement(card));
  const stock = el("div", { class: "slot stock", role: "button", "aria-label": t("Stock"), id: "stock" }, el("span", { "aria-hidden": "true" }, "↻"));
  const bases = SUITS.map((name, i) => el("div", { class: "slot base", "aria-label": t(name), id: `base-${i}` }, image(`suit-${i}`))), spots = Array.from({ length: 7 }, (_, i) => el("div", { class: "slot", id: `column-${i + 1}` }));
  const finish = button(t("Finish Game"), () => runEnding(), { class: "main floating", id: "finish-game", hidden: true });
  surface.append(stock, ...bases, ...spots, ...cards);
  const element = el("div", {}, surface, finish);
  let size = { w: 100, h: 140, gap: 14, x: 0, y: 0, height: 700 }, busy = false, drag = null, plan = null;

  const columnX = (i) => size.x + i * (size.w + size.gap), rowY = () => size.y + size.h + size.gap * 1.6;
  const put = (e, x, y) => { e.style.transform = `translate(${x}px, ${y}px)`; e.at = [x, y]; };
  /** Where each card of a column lies, squeezed together when it would not fit. */
  function columnPlaces(i) {
    const { hidden, cards: list } = game.table.columns[i], steps = list.map((_, n) => (n === 0 ? 0 : (n <= hidden ? FACE_DOWN : FACE_UP) * size.h));
    const room = size.height - (rowY() - size.y) - size.h - 8, total = steps.reduce((a, b) => a + b, 0), squeeze = total > room ? room / total : 1;
    let y = rowY();
    return steps.map((step) => [columnX(i), y += step * squeeze]);
  }

  function draw() {
    const { table } = game, z = (e, n) => { e.style.zIndex = n; };
    const show = (card, [x, y], level, open, playable, covered = false) => {
      const e = cards[card];
      put(e, x, y);
      z(e, level);
      e.classList.toggle("down", !open);
      // Many shadows on top of each other would make a black edge.
      e.classList.toggle("covered", covered);
      e.classList.toggle("playable", playable);
      if (playable) { e.setAttribute("role", "button"); e.setAttribute("aria-label", nameOf(card)); e.removeAttribute("aria-hidden"); } else { e.removeAttribute("role"); e.setAttribute("aria-hidden", "true"); }
    };
    table.stock.forEach((card, i) => show(card, [columnX(0), size.y], i + 1, false, false, i < table.stock.length - 1));
    const fanned = table.draw === 3 ? Math.min(3, table.waste.length) : 1;
    table.waste.forEach((card, i) => show(card, [columnX(1) + Math.max(0, i - table.waste.length + fanned) * WASTE * size.w, size.y], i + 1, true, i === table.waste.length - 1, i < table.waste.length - fanned));
    table.done.forEach((count, suit) => { for (let rank = 0; rank < count; rank++) show(suit * 13 + rank, [columnX(3 + suit), size.y], rank + 1, true, rank === count - 1, rank < count - 1); });
    table.columns.forEach(({ hidden, cards: list }, i) => { const places = columnPlaces(i); list.forEach((card, n) => show(card, places[n], n + 1, n >= hidden, n >= hidden)); });
    stock.classList.toggle("spent", !table.stock.length && !table.waste.length);
    stock.setAttribute("aria-label", table.stock.length || table.waste.length ? t("Stock") : t("Out of Cards"));
    finish.hidden = busy || !table.ending();
  }

  /** Raises the cards of a move above all others while they travel. */
  function raise(moved) {
    for (const card of moved) {
      const e = cards[card];
      e.classList.add("moving");
      clearTimeout(e.timer);
      e.timer = setTimeout(() => e.classList.remove("moving"), 230);
    }
  }
  function make(move) {
    const moved = move === "s" ? [] : game.table.taken(move) ?? [];
    if (!game.play(move)) return false;
    plan = plan?.[0] === move ? plan.slice(1) : null;
    raise(move === "s" ? game.table.waste.slice(-game.draw) : moved);
    play("snap");
    host.changed();
    draw();
    if (game.isWon) setTimeout(won, calm.matches ? 0 : 350);
    return true;
  }
  const won = () => host.complete({ detail: t("You won in %lld moves.", game.moves.length), figures: [[String(game.moves.length), t("Moves")]], buttons: game.day === null ? [[t("New Game"), "again"]] : [] });
  async function runEnding() {
    const moves = game.table.ending();
    if (busy || !moves) return;
    busy = true;
    for (const move of moves) {
      if (host.over) return;
      make(move);
      await new Promise((resolve) => { setTimeout(resolve, calm.matches ? 0 : PAUSE); });
    }
    busy = false;
  }

  /** Where a card lies, as the first letter of its moves, and how many cards go with it. */
  function origin(card) {
    const { table } = game;
    if (table.waste.at(-1) === card) return { from: "w", moved: [card] };
    if (table.done[suitOf(card)] - 1 === rankOf(card)) return { from: "ABCD"[suitOf(card)], moved: [card] };
    for (const [i, { hidden, cards: list }] of table.columns.entries()) { const n = list.indexOf(card); if (n >= hidden && n >= 0) return { from: String(i + 1), moved: list.slice(n) }; }
    return null;
  }
  /** All moves of these cards, the best first: to the foundations, onto another card, to an empty column. */
  function movesOf({ from, moved }) {
    const count = /\d/.test(from) ? moved.length.toString(36) : "", empty = (i) => !game.table.columns[i].cards.length;
    const columns = [0, 1, 2, 3, 4, 5, 6].filter((i) => String(i + 1) !== from).sort((a, b) => empty(a) - empty(b)).map((i) => `${from}${i + 1}${count}`);
    return [...moved.length === 1 && from < "A" ? [`${from}f`] : [], ...moved.length === 1 && from === "w" ? ["wf"] : [], ...columns].filter((m) => game.table.allows(m));
  }
  const refuse = (e) => { e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); };

  // Touch

  host.on(surface, "pointerdown", (e) => {
    if (busy || drag || host.over) return;
    const touched = e.target.closest(".pc"), card = touched ? Number(touched.dataset.card) : null, place = stock.getBoundingClientRect();
    // By its place: a card may still be flying off it.
    if (e.clientX >= place.left && e.clientX <= place.right && e.clientY >= place.top && e.clientY <= place.bottom) { if (!make("s")) refuse(stock); return; }
    const source = card === null ? null : origin(card);
    if (!source) return;
    surface.setPointerCapture(e.pointerId);
    drag = { ...source, id: e.pointerId, x: e.clientX, y: e.clientY, far: false, starts: source.moved.map((c) => cards[c].at) };
  });
  host.on(surface, "pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.far && Math.hypot(dx, dy) < 9) return;
    drag.far = true;
    drag.moved.forEach((card, i) => { const c = cards[card], [x, y] = drag.starts[i]; c.classList.add("dragged"); c.style.zIndex = 300 + i; c.style.transform = `translate(${x + dx}px, ${y + dy}px)`; });
    drag.dx = dx; drag.dy = dy;
  });
  const drop = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { far, moved, starts, dx, dy, from } = drag, moves = movesOf(drag);
    drag = null;
    for (const card of moved) cards[card].classList.remove("dragged");
    if (cancelled) { draw(); return; }
    if (!far) {
      if (settings.tapMoves && !(moves.length && make(moves[0]))) refuse(cards[moved[0]]);
      return;
    }
    // The allowed place that the card covers most.
    const x = starts[0][0] + dx, y = starts[0][1] + dy;
    const covered = (move) => {
      const [tx, ty] = move[1] === "f" ? [columnX(3 + suitOf(moved[0])), size.y] : columnPlaces(move[1] - 1).at(-1) ?? [columnX(move[1] - 1), rowY()];
      return Math.max(0, size.w - Math.abs(x - tx)) * Math.max(0, size.h * 1.3 - Math.abs(y - ty));
    };
    // Any foundation will do, and there it goes before the column below.
    const above = y < size.y + size.h * 0.7 && x > columnX(3) - size.w * 0.6 && from !== "ABCD"[suitOf(moved[0])];
    const best = moves.map((m) => [covered(m) + (above && m[1] === "f" ? 1e6 : 0), m]).sort((a, b) => b[0] - a[0])[0];
    raise(moved);
    if (!(best && best[0] > 0 && make(best[1]))) draw();
  };
  host.on(surface, "pointerup", (e) => drop(e, false));
  host.on(surface, "pointercancel", (e) => drop(e, true));

  // Hints

  function point(elements) {
    for (const e of elements) { e.classList.remove("hinted"); void e.offsetWidth; e.classList.add("hinted"); setTimeout(() => e.classList.remove("hinted"), 2200); }
  }
  async function hint() {
    if (busy || host.over || game.isWon) return;
    // Following the plan found earlier leads to the end; a new one might lead back.
    if (!plan?.length || !game.table.allows(plan[0])) plan = solve(game.table, 12_000);
    if (!plan) {
      const answer = await ask(plan === null ? t("This game can no longer be won") : t("No way to win was found from here"), t("Would you like to go back to the last position that can be won?"), [[t("Keep Playing"), "stay", ""], [t("Go Back"), "back", "main"]]);
      if (answer === "back") goBack();
      return;
    }
    game.hints++;
    host.changed();
    const [move] = plan;
    if (move === "s") { point([game.table.stock.length ? cards[game.table.stock.at(-1)] : stock]); return; }
    const target = move[1] === "f" ? bases[suitOf(game.table.taken(move)[0])] : spots[move[1] - 1], column = move[1] === "f" ? null : game.table.columns[move[1] - 1].cards.at(-1);
    const top = move[1] === "f" && game.table.done[suitOf(game.table.taken(move)[0])];
    point([...game.table.taken(move).map((c) => cards[c]), column !== null && column !== undefined ? cards[column] : top ? cards[game.table.taken(move)[0] - 1] : target]);
  }
  /** Whoever can win now could also win before, so halving finds the last position that can be won. */
  function goBack() {
    let good = 0, bad = game.past.length;
    while (bad - good > 1) { const middle = (good + bad) >> 1; if (solve(game.past[middle], 4000)) good = middle; else bad = middle; }
    while (game.past.length > good) game.undo();
    plan = null;
    host.changed();
    draw();
  }

  return {
    element, buttons: [iconButton("bulb", t("Hint"), hint, { id: "hint" })],
    status: () => [["moves", t("%lld moves", game.moves.length)], ["progress", percent(game.progress)]],
    layout({ left, top, width, height }) {
      const w = Math.floor(Math.min((width - 24) / (7 + 6 * SPACE), (height - 14) / RATIO / 3.4)), gap = Math.floor(w * SPACE);
      size = { w, h: Math.round(w * RATIO), gap, x: left + (width - 7 * w - 6 * gap) / 2, y: top + 6, height: height - 10 };
      element.style.setProperty("--w", `${w}px`);
      put(stock, columnX(0), size.y);
      bases.forEach((e, i) => put(e, columnX(3 + i), size.y));
      spots.forEach((e, i) => put(e, columnX(i), rowY()));
      surface.classList.add("still");
      draw();
      requestAnimationFrame(() => requestAnimationFrame(() => surface.classList.remove("still")));
    },
    undone() { plan = null; draw(); },
    restart: () => new game.constructor({ id: crypto.randomUUID(), day: game.day, seed: game.seed, draw: game.draw }),
  };
}
