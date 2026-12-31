// Stores the app on the device and serves it from there, online or not.
// VERSION and FILES are written by scripts/stamp.py. A new version is fetched in the background and used at the next launch.
const VERSION = "f492b58d2e7d";
const FILES = {"board.css": "486161cce427", "cards/back.svg": "9d6744e4306c", "cards/j-0.svg": "2890b3fd19d1", "cards/j-1.svg": "2c6ceaafc0cf", "cards/k-0.svg": "0db62aace992", "cards/k-1.svg": "59af39bc54c0", "cards/q-0.svg": "cb6ebd29cf42", "cards/q-1.svg": "6d838d08daf7", "cards/suit-0.svg": "ca9cfe154993", "cards/suit-1.svg": "a7c17e8bae6d", "cards/suit-2.svg": "12bb9dffa46f", "cards/suit-3.svg": "93ed523de01a", "icons/icon-180.png": "10695498e1b7", "icons/icon-192.png": "91d47f3d1b4c", "icons/icon-512.png": "e54bd55454d8", "./": "595c8766dc1a", "js/board.js": "fe0c74b4365a", "js/celebrate.js": "739f97b636b1", "js/daily.js": "148a93092f4d", "js/deals.js": "16ab4c48c347", "js/game.js": "e94407097c02", "js/main.js": "240120cd1828", "js/offline.js": "23f1133684f7", "js/options.js": "c871c67a6ac3", "js/pages.js": "72b0b0f5bf72", "js/play.js": "6efeb8ea83a9", "js/random.js": "3c47e8e2c1bc", "js/settings-page.js": "46f997acdcfa", "js/settings.js": "c9687eabf3c4", "js/solver.js": "35418cac26c1", "js/sounds.js": "51993cde7d0d", "js/store.js": "9d21f48d073b", "js/texts.js": "d6c6947af804", "js/ui.js": "1779d94ea99e", "js/words.js": "49cf5f2757fd", "manifest.webmanifest": "b73fa1d18f47", "sounds/finish.wav": "9c30720788de", "sounds/snap.wav": "06fd5cab6c63", "style.css": "973127f08008"};
const PREFIX = `solitaire-web ${self.registration.scope} `;
const CACHE = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // All or nothing: one missing or outdated file keeps the previous version in use. Unchanged files come from that one.
    const earlier = await Promise.all((await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.open(name)));
    const stored = async (address) => { for (const cache of earlier) { const found = await cache.match(address); if (found) return found; } };
    const responses = await Promise.all(Object.entries(FILES).map(async ([file, hash]) => {
      const address = `${file}?v=${hash}`;
      return [address, await stored(address) ?? await download(file, address, hash)];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(responses.map(([address, response]) => cache.put(address, response)));
  })());
});

/** A cache between server and device may keep old copies for hours, so a changed file has a new address, and code and data are checked. */
async function download(file, address, hash) {
  const response = await fetch(address, { cache: "reload" });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  if (/\.(js|css|json)$/.test(file)) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer()));
    if (!Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("").startsWith(hash)) throw new Error(`${file} is not the expected version`);
  }
  return response;
}

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => { if (event.data === "use-now") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const wanted = event.request.mode === "navigate" ? "./" : event.request;
    return await (await caches.open(CACHE)).match(wanted, { ignoreSearch: true }) ?? fetch(event.request);
  })());
});
