// Random numbers that are the same on every device for the same seed, in the web app and in the iPad app.
export class SeededRandom {
  constructor(seed) {
    this.a = seed >>> 0; this.b = 0x9E3779B9; this.c = 0x243F6A88; this.counter = 1;
    for (let i = 0; i < 12; i++) this.next();
  }
  next() {
    const t = (this.a + this.b + this.counter) >>> 0;
    this.counter = (this.counter + 1) >>> 0;
    this.a = (this.b ^ (this.b >>> 9)) >>> 0;
    this.b = (this.c + (this.c << 3)) >>> 0;
    this.c = (((this.c << 21) | (this.c >>> 11)) + t) >>> 0;
    return t;
  }
  below(bound) { return this.next() % bound; }
  shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.below(i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}

/** Another seed for each number, from one seed. */
export const mixed = (seed, number) => (seed ^ Math.imul(number, 0x9E3779B9)) >>> 0;

export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Days since 1 January 2001. */
export function dayNumber(year, month, day) {
  const y = month <= 2 ? year - 1 : year, m = month <= 2 ? month + 9 : month - 3, whole = Math.floor;
  return 365 * y + whole(y / 4) - whole(y / 100) + whole(y / 400) + whole((153 * m + 2) / 5) + day - 1 - 730791;
}
export const today = (now = new Date()) => dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
