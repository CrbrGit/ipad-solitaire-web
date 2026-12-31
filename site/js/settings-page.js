import { offline, runningVersion } from "./offline.js";
import { OPTIONS } from "./options.js";
import { change, settings, TABLES } from "./settings.js";
import { store } from "./store.js";
import { k, t } from "./texts.js";
import { button, choices, confirmed, el, inform, sheet, shareFile, toggle } from "./ui.js";

const SHARED = [["sounds", k("Sounds")], ["animations", k("Animations")], ["showTimer", k("Show Timer")]];
/** A switch for each option, on the settings page and in the menu of a game. */
export const optionToggles = (onchange = () => {}) => [...SHARED, ...OPTIONS].map(([key, label, detail]) =>
  toggle(t(label), detail && t(detail), settings[key], (on) => { change({ [key]: on }); onchange(key); }, { "data-option": key }));

export const tableChoice = (onchange) => choices(t("Background"), Object.entries(TABLES).map(([key, [name, colour]]) => {
  const swatch = el("i", {});
  swatch.style.background = colour;
  return [key, swatch, { "aria-label": t(name), title: t(name) }];
}), settings.table, (key) => { change({ table: key }); onchange?.(); }, "swatches");

export async function settingsPage({ show }) {
  const saveBackup = () => {
    const file = store.backup();
    sheet(t("Backup"), (close) => [el("p", {}, t("The backup is ready.")),
      el("footer", { class: "row" }, button(t("Save Backup"), async () => { await shareFile(file); close(); }, { class: "main", id: "save-backup" }))], { className: "small" });
  };
  const input = el("input", { type: "file", accept: ".json,application/json", hidden: true, id: "backup-file", onchange: async () => {
    const [file] = input.files;
    input.value = "";
    if (!file) return;
    let backup;
    try { backup = store.read(await file.text()); } catch { await inform(t("This file is not a usable backup")); return; }
    if (!await confirmed(t("Add this backup to what is on this device?"), t("%lld games in progress, %lld results", backup.games.length, backup.results.length), t("Restore"), false)) return;
    store.merge(backup);
    await inform(t("The backup was restored."));
    show();
  } });
  const version = await runningVersion();
  return el("div", { class: "page narrow" },
    el("h3", {}, t("Game")),
    el("div", { class: "list" }, ...optionToggles(), el("div", { class: "line" }, el("span", {}, t("Background")), tableChoice())),
    el("h3", {}, t("Offline")),
    el("div", { class: "list" }, el("p", { id: "offline-status", role: "status", "data-ready": String(offline.ready) }, offline.text),
      navigator.standalone === false ? el("p", {}, t("To install: Share button, then “Add to Home Screen”.")) : null),
    el("h3", {}, t("Backup")),
    el("div", { class: "list" }, el("p", {}, t("A backup holds your games in progress, your results and your settings.")),
      el("div", { class: "row" }, button(t("Create Backup"), saveBackup, { id: "create-backup" }), button(t("Restore Backup"), () => input.click(), { id: "restore-backup" })), input),
    el("p", { class: "note" }, t("No ads, no purchases, no tracking. The app only connects to its own server, to load and update itself; your games stay on this device.")),
    version ? el("p", { class: "note" }, t("Version %@", version)) : null);
}

/** The list of milestones on the page of results, from [name, reached]. */
export const milestoneList = (milestones) => el("ul", { class: "milestones" }, ...milestones.map(([name, reached]) =>
  el("li", { class: reached ? "reached" : "", "data-reached": String(reached) }, el("span", { "aria-hidden": "true" }, reached ? "★" : "☆"), el("span", { "aria-label": `${name}: ${reached ? t("Reached") : t("Not reached yet")}` }, name))));
