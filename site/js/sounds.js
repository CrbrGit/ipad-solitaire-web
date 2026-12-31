import { settings } from "./settings.js";

let context = null;
const buffers = {};

/** Browsers only allow sound after a touch, so this runs when a game is opened. */
export function prepareSounds() {
  if (!settings.sounds) return;
  try {
    context ??= new AudioContext();
    context.resume().catch(() => {});
    for (const name of ["snap", "finish"]) {
      buffers[name] ??= fetch(`sounds/${name}.wav`).then((r) => r.arrayBuffer()).then((data) => context.decodeAudioData(data)).catch(() => null);
    }
  } catch { context = null; }
}

export async function play(name) {
  if (!settings.sounds || !context) return;
  const buffer = await buffers[name];
  if (!buffer) return;
  if (context.state !== "running") await context.resume().catch(() => {});
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}
