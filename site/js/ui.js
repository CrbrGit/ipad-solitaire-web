import { t } from "./texts.js";

// Simple line icons, 24 by 24.
const ICONS = {
  play: "M7 4l13 8-13 8z", trophy: "M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 15v3M8 20h8",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
  back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.100A6 6 0 0 0 12 3z", sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  shuffle: "M4 7h3c5 0 5 10 10 10h3M4 17h3c1.500 0 2.600-.900 3.500-2.200M13.500 9.200C14.400 7.900 15.500 7 17 7h3M17 4l3 3-3 3M17 14l3 3-3 3",
  check: "M5 13l4 4L19 7", star: "M12 3l2.700 6 6.300.600-4.800 4.300 1.400 6.300L12 17l-5.600 3.200 1.400-6.300L3 9.600 9.300 9z",
};

export function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

/** Builds an element. Text only ever arrives as text, never as markup. */
export function el(tag, properties = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    // Pictures can be dragged by default, so there `false` has to be said.
    if (value === undefined || value === null || (value === false && key !== "draggable")) continue;
    if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else if (key === "class") element.className = value;
    else if (key.startsWith("aria-") || key.startsWith("data-") || key === "role" || key === "for") element.setAttribute(key, value);
    else element[key] = value;
  }
  element.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return element;
}

export const button = (label, onclick, properties = {}) => el("button", { type: "button", onclick, ...properties }, label);
export const iconButton = (name, label, onclick, properties = {}) =>
  el("button", { type: "button", onclick, "aria-label": label, title: label, ...properties, class: `icon ${properties.class ?? ""}` }, icon(name));

/** A row of choices of which one is active. */
export function choices(label, options, value, onchange, className = "segments") {
  const group = el("div", { class: className, role: "radiogroup", "aria-label": label });
  const buttons = options.map(([key, content, properties]) => el("button", {
    type: "button", role: "radio", "aria-checked": String(key === value), "data-value": String(key), ...properties,
    onclick: () => { for (const b of buttons) b.setAttribute("aria-checked", String(b.dataset.value === String(key))); onchange(key); },
  }, content));
  group.append(...buttons);
  return group;
}

export const toggle = (label, detail, checked, onchange, properties = {}) => el("label", { class: "toggle" },
  el("span", {}, label, detail ? el("small", {}, detail) : null),
  el("input", { type: "checkbox", role: "switch", checked, onchange: (e) => onchange(e.target.checked), ...properties }));

/** Opens a window over the page. `fill(close)` returns its content; the promise ends when it is closed. */
export function sheet(title, fill, { className = "", closable = true, actions = () => [] } = {}) {
  return new Promise((resolve) => {
    let result;
    const dialog = el("dialog", { class: `sheet ${className}`, "aria-label": title });
    const close = (value) => { result = value; dialog.close(); };
    dialog.addEventListener("close", () => { dialog.remove(); resolve(result); });
    if (closable) dialog.addEventListener("click", (e) => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close();
    });
    else dialog.addEventListener("cancel", (e) => e.preventDefault());
    dialog.append(el("header", {},
      closable ? iconButton("close", t("Close"), () => close(), { class: "plain" }) : null, el("h2", {}, title), ...actions(close)),
      ...[fill(close)].flat().filter((part) => part !== null));
    document.body.append(dialog);
    dialog.showModal();
  });
}

/** Asks a question. `buttons` are [label, answer, class]. */
export const ask = (title, text, buttons) => new Promise((resolve) => {
  let result = false;
  const dialog = el("dialog", { class: "box", role: "alertdialog", "aria-label": title }, el("h2", {}, title), text ? el("p", {}, text) : null,
    el("div", { class: "row" }, ...buttons.map(([label, value, className]) => button(label, () => { result = value; dialog.close(); }, { class: className, "data-answer": String(value) }))));
  dialog.addEventListener("close", () => { dialog.remove(); resolve(result); });
  document.body.append(dialog);
  dialog.showModal();
});
export const inform = (title, text) => ask(title, text, [[t("OK"), true, "main"]]);
export const confirmed = (title, text, action, danger = true) => ask(title, text, [[t("Cancel"), false, ""], [action, true, danger ? "danger" : "main"]]);

/** Hands a file to the system's share window, or downloads it where that does not exist. Must follow a tap directly. */
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === "AbortError") return; }
  }
  const link = el("a", { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export const figure = (value, label) => el("div", { class: "figure" }, el("b", {}, value), el("span", {}, label));
