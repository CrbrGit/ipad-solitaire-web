// The show at the end of a game. A different one each time.
import { APP } from "./game.js";

const COLOURS = ["#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#0a84ff", "#ff2d55"], SECONDS = 13, KEY = `${APP}-last-show`;
export const SHOWS = { confetti: "🎉", balloons: "🎈", fireworks: "🎆", stars: "🏆" };

/** Any but the last one. The automated tests choose with `?show=`. */
export function nextShow() {
  const names = Object.keys(SHOWS), chosen = new URLSearchParams(location.search).get("show");
  if (names.includes(chosen)) return chosen;
  let last = null;
  try { last = localStorage.getItem(KEY); } catch { /* Then any. */ }
  const others = names.filter((name) => name !== last), next = others[Math.floor(Math.random() * others.length)];
  try { localStorage.setItem(KEY, next); } catch { /* Then it may repeat. */ }
  return next;
}

const between = (a, b) => a + Math.random() * (b - a);
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));
/** Something drawn once and then only copied, which is much faster. Sizes are doubled for sharp screens. */
const sprite = (width, height, draw) => {
  const canvas = Object.assign(document.createElement("canvas"), { width: width * 2, height: height * 2 }), ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  draw(ctx);
  return canvas;
};
const put = (ctx, picture, x, y, turn, scale, stretch = 1) => {
  const w = picture.width / 2 * scale, h = picture.height / 2 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(1, stretch);
  ctx.drawImage(picture, -w / 2, -h / 2, w, h);
  ctx.restore();
};

// Each prepares its actors for a screen of w by h and returns what draws them at `t` seconds.
const scenes = {
  confetti(w, h) {
    const papers = COLOURS.map((colour) => sprite(12, 8, (ctx) => { ctx.fillStyle = colour; ctx.fillRect(0, 0, 12, 8); }));
    const look = (i) => ({ paper: papers[i % papers.length], size: between(0.7, 1.4), spin: between(-6, 6), phase: between(0, 6) });
    const rain = many(260, (i) => ({ ...look(i), x: between(0, w), y: between(-h * 1.4, -10), speed: between(170, 330), sway: between(10, 40) }));
    // Two cannons shoot from the lower corners.
    const shots = many(160, (i) => ({ ...look(i), side: i % 2, vx: between(0.1, 0.75) * w * 0.7, vy: between(0.65, 1.25) * h, start: between(0, 0.35) }));
    return (ctx, t) => {
      for (const p of rain) put(ctx, p.paper, p.x + Math.sin(t * 2 + p.phase) * p.sway, p.y + p.speed * t, p.phase + p.spin * t, p.size, Math.cos(t * 5 + p.phase));
      for (const p of shots) {
        const s = t - p.start;
        if (s < 0) continue;
        const x = p.vx * (1 - Math.exp(-1.3 * s)) * 1.3, y = h - p.vy * s + 0.55 * h * s * s;
        if (y < h + 20) put(ctx, p.paper, p.side ? w - x : x, y, p.phase + p.spin * s, p.size, Math.cos(s * 6 + p.phase));
      }
    };
  },

  balloons(w, h) {
    const kinds = COLOURS.map((colour) => sprite(90, 210, (ctx) => {
      ctx.strokeStyle = "rgb(255 255 255 / .8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(45, 112); ctx.bezierCurveTo(60, 145, 30, 175, 45, 208); ctx.stroke();
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(45, 104); ctx.lineTo(37, 116); ctx.lineTo(53, 116); ctx.fill();
      ctx.beginPath(); ctx.ellipse(45, 55, 43, 53, 0, 0, 7); ctx.fill();
      const shade = ctx.createRadialGradient(32, 36, 6, 45, 55, 56);
      shade.addColorStop(0, "rgb(255 255 255 / .55)"); shade.addColorStop(0.35, "rgb(255 255 255 / 0)"); shade.addColorStop(1, "rgb(0 0 0 / .28)");
      ctx.fillStyle = shade;
      ctx.beginPath(); ctx.ellipse(45, 55, 43, 53, 0, 0, 7); ctx.fill();
    }));
    const all = many(28, (i) => ({ kind: kinds[i % kinds.length], x: between(0.03, 0.97) * w, start: i * 0.22, speed: between(0.13, 0.21) * (h + 300), size: between(0.75, 1.3), phase: between(0, 6) }));
    return (ctx, t) => {
      for (const b of all) {
        const y = h + 140 - b.speed * Math.max(0, t - b.start);
        if (y > -160 && t > b.start) put(ctx, b.kind, b.x + Math.sin(t * 1.1 + b.phase) * 22, y, Math.sin(t * 1.4 + b.phase) * 0.09, b.size);
      }
    };
  },

  fireworks(w, h) {
    const glow = (colour) => sprite(16, 16, (ctx) => {
      const light = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      light.addColorStop(0, "#fff"); light.addColorStop(0.3, colour); light.addColorStop(1, "transparent");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 16, 16);
    });
    const lights = COLOURS.map(glow), RISE = 0.85, LIFE = 1.9;
    const rockets = many(16, (i) => ({
      light: lights[i % lights.length], other: lights[(i + 2) % lights.length], start: i < 13 ? 0.3 + i * 0.58 : 8.4 + (i - 13) * 0.12, x: between(0.12, 0.88) * w, y: between(0.12, 0.46) * h, reach: between(0.2, 0.32) * Math.min(w, h),
      sparks: many(90, () => { const angle = between(0, 2 * Math.PI), far = Math.sqrt(between(0.15, 1)); return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, life: between(0.65, 1) }; }),
    }));
    return (ctx, t) => {
      // Darker surroundings let the light stand out, also over a bright picture.
      ctx.fillStyle = `rgb(0 0 0 / ${0.6 * Math.min(1, t / 0.6, Math.max(0, (11.5 - t) / 1.5))})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const r of rockets) {
        const s = t - r.start;
        if (s > 0 && s < RISE) {
          for (let i = 0; i < 6; i++) {
            const k = Math.max(0, s / RISE - i * 0.025), up = 1 - (1 - k) ** 2;
            ctx.globalAlpha = 1 - i / 6;
            put(ctx, r.light, r.x + (w / 2 - r.x) * 0.35 * (1 - up), h + 20 + (r.y - h - 20) * up, 0, 1 - i * 0.1);
          }
        } else if (s >= RISE && s < RISE + LIFE) {
          const b = s - RISE;
          for (let i = 0; i < r.sparks.length; i++) {
            const { x, y, life } = r.sparks[i], left = 1 - b / (LIFE * life);
            if (left <= 0) continue;
            // Two spots per spark, the second a little behind, look like a trail.
            for (const age of [b, Math.max(0, b - 0.06)]) {
              const out = (1 - Math.exp(-2.6 * age)) * r.reach;
              ctx.globalAlpha = Math.min(1, left * 1.6) * (age === b ? 1 : 0.45);
              put(ctx, i % 3 ? r.light : r.other, r.x + x * out, r.y + y * out + 45 * age * age, 0, 0.45 + 0.6 * left);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };
  },

  stars(w, h) {
    const star = sprite(40, 40, (ctx) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 8 : 18; ctx.lineTo(20 + Math.cos(a) * r, 20 + Math.sin(a) * r); }
      ctx.closePath();
      ctx.lineJoin = "round"; ctx.lineWidth = 2.5; ctx.strokeStyle = "#d98c00"; ctx.stroke();
      ctx.fillStyle = "#ffcc1a"; ctx.fill();
    });
    const look = () => ({ size: between(0.45, 1.25), spin: between(-2, 2), phase: between(0, 6) });
    const burst = many(110, () => ({ ...look(), angle: between(0, 2 * Math.PI), far: between(0.15, 0.75) * w }));
    const rain = many(170, () => ({ ...look(), x: between(0, w), start: between(0.8, 8), speed: between(110, 210) }));
    return (ctx, t) => {
      for (const s of rain) if (t > s.start) put(ctx, star, s.x + Math.sin(t + s.phase) * 18, -30 + s.speed * (t - s.start), s.phase + s.spin * t, s.size);
      if (t < 2.6) {
        for (const s of burst) {
          const out = s.far * (1 - Math.exp(-1.8 * t));
          ctx.globalAlpha = Math.min(1, (2.6 - t) / 1.2);
          put(ctx, star, w / 2 + Math.cos(s.angle) * out, h * 0.42 + Math.sin(s.angle) * out, s.phase + s.spin * t, s.size);
        }
        ctx.globalAlpha = 1;
      }
    };
  },
};

/** Plays a show on `canvas`, which it frees afterwards. */
export function celebrate(canvas, name) {
  const ratio = Math.min(devicePixelRatio || 1, 1.5), width = canvas.clientWidth, height = canvas.clientHeight, ctx = canvas.getContext("2d");
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const draw = scenes[name](width, height), start = performance.now();
  const frame = (now) => {
    const t = Math.max(0, now - start) / 1000;
    if (!canvas.isConnected || t > SECONDS) { canvas.width = canvas.height = 0; canvas.remove(); return; }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    draw(ctx, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
