import { APP } from "./game.js";
import { DEFAULTS } from "./options.js";

const KEY = `${APP}-settings`;
/** Name (a text to translate) and colour of the table. */
export const TABLES = {
  mist: ["Mist", "#dfe3ea"], linen: ["Linen", "#e6dccb"], sage: ["Sage", "#c5d2c0"], felt: ["Felt", "#2b6b4f"], slate: ["Slate", "#40454d"], navy: ["Navy", "#1c2b4f"], oak: ["Oak", "#87613d"],
};

/** Keeps only known settings with usable values, wherever they come from. */
export function cleaned(values) {
  const result = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) if (typeof values?.[key] === typeof DEFAULTS[key]) result[key] = values[key];
  if (!Object.hasOwn(TABLES, result.table)) result.table = DEFAULTS.table;
  return result;
}

function read() {
  try { return cleaned(JSON.parse(localStorage.getItem(KEY))); } catch { return { ...DEFAULTS }; }
}

export const settings = read();
/** Whether the player switched animations off. What the device asks for does not count: without them the games are hard to follow. */
export const calm = () => !settings.animations;
const dress = () => globalThis.document?.documentElement.classList.toggle("calm", calm());
dress();
export function change(values) {
  Object.assign(settings, cleaned({ ...settings, ...values }));
  dress();
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Kept until the app is closed. */ }
}
