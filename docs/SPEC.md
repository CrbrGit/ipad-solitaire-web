# Rules and formats of Solitaire

What the web app and the iPad app have in common.

Klondike with seven columns, one or three cards turned at a time, and any number of rounds through the stock. Cards may come back from the foundations.

Cards are 0 to 51: 13 each of spades, hearts, diamonds and clubs, from ace to king. `SeededRandom(seed).shuffled(0…51)` gives the order; they are dealt row by row, the first card to the first column. The rest is the stock, its last card on top.

`site/js/deals.js` lists 3,000 seeds for which the solver found a way to win both ways of turning. The deal of the day is `deals[SeededRandom(mixed(0xDA110000, day)).below(3000)]`, with `day` counted from 1 January 2001.

## Moves

`s` turns cards from the stock, or the waste over when the stock is empty. All others are from and to: `w` waste, `1` to `7` columns, `A` to `D` the foundation of a suit, `f` the foundations. Between columns the number of cards follows as one character, 1 to 9, a, b, c. Examples: `wf`, `w3`, `2f`, `251`, `A3`.

## Solver

Depth first, the most promising move first, without visiting a position twice. Turning the stock counts together with the card it brings. First only useful moves, then all legal ones: only when that also ends without a win is the game called lost. Within the limit of positions the answer may also be unknown.

## Game

`{ id, day, seed, draw, moves, undos, hints, seconds, updatedAt }`. `moves` are separated by spaces. A game whose moves cannot be played is refused. `day` is null except for the deal of the day; one game of each kind is kept.

## Result

`{ id, slot, day, won, draw, moves, undos, hints, seconds, finishedAt }`. `slot` is `free` or `daily`. A game that a new one replaces counts as given up when it had moves.

## Random numbers

`SeededRandom` is sfc32, as in `site/js/random.js`: started with (seed, 0x9E3779B9, 0x243F6A88, 1) and 12 numbers thrown away. `below(n)` is the next number modulo n; `shuffled` goes from the end (Fisher-Yates). `mixed(seed, n)` is `seed xor (n * 0x9E3779B9)` in 32 bits.

## Backup

JSON: `{ "format": "solitaire-backup", "version": 1, "settings": {…}, "games": […], "results": […] }`. Times are milliseconds since 1970, `seconds` the time played. What is unknown or damaged is left out when reading. Restoring adds to what is there: of two games in the same place the later one stays, results are joined by their id.
