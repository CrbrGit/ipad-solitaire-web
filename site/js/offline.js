// Keeps the app on the device: sw.js stores all its files.
import { APP } from "./game.js";
import { t } from "./texts.js";

/** `text` to show, `ready` once everything is stored, `update` when a new version waits. */
export const offline = { text: "", ready: false, update: null };
const changed = () => dispatchEvent(new Event("offline-changed"));
const say = (text, ready = false) => { Object.assign(offline, { text, ready }); changed(); };

export async function prepareOffline() {
  if (!("serviceWorker" in navigator)) return say(t("Offline use is not available here (it needs https)"));
  say(t("Saving the app for offline use…"));
  const worker = navigator.serviceWorker;
  try {
    const registration = await worker.register("sw.js", { updateViaCache: "none" });
    const waiting = () => {
      if (!registration.waiting || !worker.controller) return;
      offline.update = () => {
        worker.addEventListener("controllerchange", () => location.reload(), { once: true });
        registration.waiting.postMessage("use-now");
      };
      changed();
    };
    registration.addEventListener("updatefound", () => registration.installing?.addEventListener("statechange", waiting));
    waiting();
  } catch (error) {
    // Without a connection this fails, but an earlier visit may already have stored everything.
    if (!worker.controller) { console.error(error); return say(t("Offline use is not available here (it needs https)")); }
  }
  await worker.ready;
  navigator.storage?.persist?.().catch(() => {});
  say(t("Ready to play without internet"), true);
}

/** The version in use. One that waits for the next launch has a newer cache, which comes later in the list. */
export async function runningVersion() {
  const names = "caches" in window ? await caches.keys().catch(() => []) : [];
  return names.find((name) => name.startsWith(`${APP}-web `))?.split(" ").at(-1);
}
