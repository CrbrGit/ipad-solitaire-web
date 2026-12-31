// Opens the real pages in WebKit, Safari's engine, on a screen like an iPad Air 3. Needs Playwright.
import { createReadStream, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";

const { webkit } = createRequire(join(process.env.PLAYWRIGHT_DIR ?? process.cwd(), "package.json"))("playwright");
export const site = fileURLToPath(new URL("../site/", import.meta.url));
const shots = fileURLToPath(new URL("../shots/", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".wav": "audio/wav", ".webmanifest": "application/manifest+json" };
let browser;
before(async () => { mkdirSync(shots, { recursive: true }); browser = await webkit.launch(); });
after(() => browser.close());

/** Serves the site in a subfolder, as a real server might. `changed` replaces the content of single files. */
async function serve() {
  const changed = {};
  const server = createServer((request, response) => {
    const path = normalize(new URL(request.url, "http://x").pathname), name = path.replace(/^\/app\//, "") || "index.html", file = join(site, name);
    if (!path.startsWith("/app/") || !existsSync(file)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "content-type": types[extname(file)] });
    if (changed[name]) response.end(changed[name]); else createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${server.address().port}/app/`, changed, stop: () => new Promise((r) => { server.close(r); server.closeAllConnections(); }) };
}

/** `data` is what the app finds stored, by name. */
export async function visit(t, { language = "en-GB", query = "", size = { width: 1112, height: 834 }, dark = false, data = {} } = {}) {
  const server = await serve();
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, locale: language, colorScheme: dark ? "dark" : "light", acceptDownloads: true });
  const page = await context.newPage(), problems = [], elsewhere = [];
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) elsewhere.push(r.url()); });
  t.after(async () => { if (problems.length) t.diagnostic(`Error on the page: ${problems.join(" | ")}`); await context.close(); await server.stop(); });
  // Only once, so that a reload finds what the app itself stored.
  await page.addInitScript((values) => { if (!localStorage.getItem("test")) { localStorage.setItem("test", "1"); for (const [key, value] of Object.entries(values)) localStorage.setItem(key, JSON.stringify(value)); } }, data);
  await page.goto(server.url + query);
  await page.waitForSelector("main");
  // Playwright adds an inline style for each screenshot, which our security policy refuses: not a fault of the page.
  const shot = async (name) => {
    const already = problems.length;
    await page.screenshot({ path: `${shots}${name}.png` });
    await page.waitForTimeout(100);
    problems.push(...problems.splice(already).filter((text) => !text.startsWith("Refused to apply a stylesheet")));
  };
  return { page, server, problems, elsewhere, shot };
}

export const version = () => readFileSync(join(site, "sw.js"), "utf8").match(/VERSION = "(\w+)"/)[1];
/** What the app has stored under this name. */
export const stored = (page, name) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), name);
export const goneOutside = async (page, width) => page.evaluate((w) => document.documentElement.scrollWidth > w, width);
