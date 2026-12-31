// The rules of Klondike solitaire. Stored are only the deal and the moves; the table follows from playing them again.
import { SeededRandom } from "./random.js";

export const APP = "solitaire";
/** Cards are 0 to 51: 13 of spades, hearts, diamonds, clubs, each from ace to king. */
export const suitOf = (card) => Math.floor(card / 13), rankOf = (card) => card % 13;
export const isRed = (card) => card >= 13 && card < 39;
/** Whether `card` may lie on `on` in a column. */
export const fits = (card, on) => (on === undefined ? rankOf(card) === 12 : rankOf(card) + 1 === rankOf(on) && isRed(card) !== isRed(on));
const usable = (n) => Number.isFinite(n) && n >= 0;

/** The cards on the table. `columns` hold { hidden, cards }: how many of its cards, from the first, lie face down. */
export class Table {
  constructor(seed, draw) {
    const deck = new SeededRandom(seed).shuffled(Array.from({ length: 52 }, (_, i) => i));
    this.draw = draw;
    this.columns = Array.from({ length: 7 }, (_, i) => ({ hidden: i, cards: [] }));
    let next = 0;
    for (let row = 0; row < 7; row++) for (let column = row; column < 7; column++) this.columns[column].cards.push(deck[next++]);
    /** The last card of each pile is the upper one. */
    this.stock = deck.slice(next);
    this.waste = [];
    /** How many cards of each suit are done. */
    this.done = [0, 0, 0, 0];
  }
  copy() {
    const t = Object.create(Table.prototype);
    t.draw = this.draw;
    t.columns = this.columns.map(({ hidden, cards }) => ({ hidden, cards: cards.slice() }));
    t.stock = this.stock.slice(); t.waste = this.waste.slice(); t.done = this.done.slice();
    return t;
  }
  get isWon() { return this.done.every((n) => n === 13); }
  /** Whether nothing lies face down any more. */
  get isOpen() { return this.columns.every((c) => c.hidden === 0); }

  /** The cards a move takes, or null. */
  taken(move) {
    if (move[0] === "w") return this.waste.length ? [this.waste.at(-1)] : null;
    if ("ABCD".includes(move[0])) { const suit = "ABCD".indexOf(move[0]); return this.done[suit] ? [suit * 13 + this.done[suit] - 1] : null; }
    const column = this.columns[move[0] - 1], count = Number(move[2] ?? 1) || parseInt(move[2], 36);
    return column && count >= 1 && count <= column.cards.length - column.hidden ? column.cards.slice(-count) : null;
  }
  allows(move) {
    if (move === "s") return this.stock.length + this.waste.length > 0;
    if (typeof move !== "string" || !/^([w1-7]f|[wA-D][1-7]|[1-7][1-7][1-9a-c])$/.test(move) || move[0] === move[1]) return false;
    const cards = this.taken(move);
    if (!cards) return false;
    if (move[1] === "f") return this.done[suitOf(cards[0])] === rankOf(cards[0]);
    return fits(cards[0], this.columns[move[1] - 1].cards.at(-1));
  }
  /**
   * Moves are short texts: `s` turns cards from the stock, or the waste over when it is empty. Otherwise from and to:
   * `w` waste, `1` to `7` columns, `A` to `D` a suit that is on the right, `f` the foundations. Between columns the number of cards follows, 1 to c.
   */
  play(move) {
    if (move === "s") {
      if (this.stock.length) for (let i = 0; i < this.draw && this.stock.length; i++) this.waste.push(this.stock.pop());
      else { this.stock = this.waste.reverse(); this.waste = []; }
      return;
    }
    const cards = this.taken(move);
    if (move[0] === "w") this.waste.pop();
    else if (move[0] >= "A") this.done[suitOf(cards[0])]--;
    else {
      const column = this.columns[move[0] - 1];
      column.cards.length -= cards.length;
      if (column.cards.length && column.hidden === column.cards.length) column.hidden--;
    }
    if (move[1] === "f") this.done[suitOf(cards[0])]++; else this.columns[move[1] - 1].cards.push(...cards);
  }

  /** Moves that end the game when nothing is left to decide, or null. */
  ending() {
    if (!this.isOpen || this.isWon) return null;
    const table = this.copy(), moves = [];
    for (let idle = 0; !table.isWon;) {
      const move = ["1f", "2f", "3f", "4f", "5f", "6f", "7f", "wf"].find((m) => table.allows(m));
      if (!move && (idle++ > 60 || !table.allows("s"))) return null;
      if (move) idle = 0;
      table.play(move ?? "s");
      moves.push(move ?? "s");
    }
    return moves;
  }
}

export class Game {
  /** Throws when the record breaks the rules. */
  constructor({ id, day = null, seed, draw, moves = "", undos = 0, hints = 0, seconds = 0, updatedAt = 0 }) {
    if (typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id) || !(day === null || Number.isInteger(day)) || !Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF || ![1, 3].includes(draw) || typeof moves !== "string" || ![undos, hints].every((n) => Number.isInteger(n) && n >= 0) || !usable(seconds) || !usable(updatedAt)) throw new Error("Not a game");
    Object.assign(this, { id, day, seed, draw, undos, hints, seconds, updatedAt });
    this.table = new Table(seed, draw);
    this.moves = [];
    this.past = [];
    for (const move of moves.split(" ").filter(Boolean)) if (!this.play(move)) throw new Error("Not a move");
  }
  static create({ seed, draw, day = null }) { return new Game({ id: crypto.randomUUID(), seed, draw, day }); }
  static slots = ["free", "daily"];

  get slot() { return this.day === null ? "free" : "daily"; }
  get isWon() { return this.table.isWon; }
  get started() { return this.moves.length > 0; }
  get progress() { return this.table.done.reduce((a, b) => a + b) / 52; }

  play(move) {
    if (!this.table.allows(move)) return false;
    this.past.push(this.table);
    this.table = this.table.copy();
    this.table.play(move);
    this.moves.push(move);
    return true;
  }
  undo() {
    if (!this.past.length) return false;
    this.table = this.past.pop();
    this.moves.pop();
    this.undos++;
    return true;
  }

  record() {
    const { id, day, seed, draw, moves, undos, hints, seconds, updatedAt } = this;
    return { id, day, seed, draw, moves: moves.join(" "), undos, hints, seconds, updatedAt };
  }
  result(finishedAt) {
    return { id: this.id, slot: this.slot, day: this.day, won: this.isWon, draw: this.draw, moves: this.moves.length, undos: this.undos, hints: this.hints, seconds: this.seconds, finishedAt };
  }
  /** A stored result with only what is known, or null. */
  static checkedResult(r) {
    const numbers = ["moves", "undos", "hints", "seconds", "finishedAt"];
    if (typeof r?.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(r.id) || !Game.slots.includes(r.slot) || typeof r.won !== "boolean" || ![1, 3].includes(r.draw) || !(r.day === null || Number.isInteger(r.day)) || !numbers.every((n) => usable(r[n]))) return null;
    return { id: r.id, slot: r.slot, day: r.day, won: r.won, draw: r.draw, ...Object.fromEntries(numbers.map((n) => [n, r[n]])) };
  }
}
