// The settings of this game. OPTIONS are the switches beyond those that all games have: [name, text, explanation].
import { k } from "./texts.js";

export const DEFAULTS = { sounds: true, animations: true, showTimer: false, table: "felt", drawThree: false, tapMoves: true };
export const OPTIONS = [["tapMoves", k("Tap to Move"), k("A tap moves a card to the best place. Dragging always works.")]];
