// The pages of this game besides the settings.
import { cardElement } from "./board.js";
import { dailyDeal } from "./daily.js";
import { DEALS } from "./deals.js";
import { Game } from "./game.js";
import { newSeed, today } from "./random.js";
import { change, settings } from "./settings.js";
import { milestoneList } from "./settings-page.js";
import { store } from "./store.js";
import { clock, date, duration, language, percent, t } from "./texts.js";
import { button, choices, el, figure, icon } from "./ui.js";

const fresh = (draw) => Game.create({ seed: DEALS[newSeed() % DEALS.length], draw });
export const again = (game) => fresh(game.draw);
const draw = () => (settings.drawThree ? 3 : 1);

export function playPage({ open, begin }) {
  const day = today(), saved = store.game("daily"), daily = saved?.day === day ? saved : null, won = store.results().some((r) => r.day === day && r.won), free = store.game("free");
  const state = (game) => `${percent(game.progress)} · ${t("%lld moves", game.moves.length)}`;
  return el("div", { class: "page" },
    el("button", { type: "button", class: "daily", id: "daily", onclick: () => (daily ? open(daily) : begin(Game.create({ seed: dailyDeal(day), draw: draw(), day }))) },
      el("span", { class: "caption" }, el("small", {}, date(Date.now(), { weekday: "long", day: "numeric", month: "long" })), el("b", {}, t("Deal of the Day")),
        el("small", { class: "day-done" }, won ? [icon("check"), t("Won")] : daily ? `${t("Continue")} · ${state(daily)}` : t("Play"))),
      el("span", { class: "fan", "aria-hidden": "true" }, ...[25, 11, 36].map(cardElement))),
    free ? el("section", { class: "panel" }, el("div", { class: "line" }, el("div", {}, el("h2", {}, t("Game")), el("small", {}, state(free))), button(t("Continue"), () => open(free), { class: "main", id: "continue" }))) : null,
    el("section", { class: "panel" }, el("h2", {}, t("New Game")), el("div", { class: "start" },
      choices(t("Cards"), [[false, t("Turn one card")], [true, t("Turn three cards")]], settings.drawThree, (drawThree) => change({ drawThree })),
      button(t("New Game"), () => begin(fresh(draw())), { class: free ? "" : "main", id: "start" })), el("p", { class: "note" }, t("Every deal can be won."))));
}

export function milestones(results) {
  const won = results.filter((r) => r.won);
  return [[t("First game won"), won.length >= 1], [t("10 games won"), won.length >= 10], [t("100 games won"), won.length >= 100], [t("Turn-three game won"), won.some((r) => r.draw === 3)], [t("Won without undoing"), won.some((r) => r.undos === 0)], [t("Deal of the day won"), won.some((r) => r.day !== null)]];
}

export function resultsPage() {
  const results = store.results(), won = results.filter((r) => r.won), number = (n) => n.toLocaleString(language);
  if (!results.length) return el("div", { class: "empty" }, icon("trophy"), el("h2", {}, t("No results yet")), el("p", {}, t("Your results will appear here.")));
  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "figures" }, figure(number(results.length), t("Games played")), figure(`${number(won.length)} (${percent(won.length / results.length)})`, t("Games won")),
        won.length ? figure(clock(Math.min(...won.map((r) => r.seconds))), t("Best time")) : null, figure(duration(results.reduce((sum, r) => sum + r.seconds, 0)), t("Time spent"))),
      el("h3", {}, t("Milestones")), milestoneList(milestones(results))),
    el("section", { class: "panel" }, el("table", { class: "results" },
      el("tr", {}, ...[t("Date"), t("Result"), t("Cards"), t("Moves"), t("Time")].map((h) => el("th", {}, h))),
      ...results.slice(0, 100).map((r) => el("tr", { "data-result": r.id }, el("td", {}, date(r.finishedAt, { day: "numeric", month: "short" })), el("td", { class: r.won ? "won" : "" }, r.won ? t("Won") : t("Given up")), el("td", {}, String(r.draw)), el("td", {}, number(r.moves)), el("td", {}, clock(r.seconds)))))));
}
