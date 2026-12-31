// Finds texts without a French version, and versions of this game's own texts that are no longer used.
import { readdirSync, readFileSync } from "node:fs";
const folder = new URL("../site/js/", import.meta.url);
export function wordProblems() {
  const files = Object.fromEntries(readdirSync(folder).filter((f) => f !== "deals.js").map((f) => [f, readFileSync(new URL(f, folder), "utf8")]));
  const code = Object.entries(files).filter(([f]) => !["words.js", "texts.js"].includes(f)).map(([, text]) => text).join("\n");
  const known = new Set([...files["words.js"].split("export const fr")[1].matchAll(/^  "((?:[^"\\]|\\.)*)":/gm), ...files["texts.js"].split("...words.fr")[0].matchAll(/^  "((?:[^"\\]|\\.)*)":/gm)].map((m) => m[1]));
  const own = new Set([...files["words.js"].split("export const fr")[1].matchAll(/^  "((?:[^"\\]|\\.)*)":/gm)].map((m) => m[1]));
  own.delete(files["words.js"].match(/name = "(.*)"/)[1]);
  const used = new Set([...code.matchAll(/\b[tk]\("((?:[^"\\]|\\.)*)"/g), ...code.matchAll(/[?:] "([A-Z][^"]*)"/g)].map((m) => m[1]).filter((s) => known.has(s) || new RegExp(`\\b[tk]\\("${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(code)));
  return { missing: [...used].filter((s) => !known.has(s)), unused: [...own].filter((s) => !used.has(s)) };
}
