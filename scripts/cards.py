#!/usr/bin/env python3
"""Draws the four suits, the six court figures and the back of the cards as SVG files into the folder given (default site/cards)."""
import math, pathlib, sys

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "site/cards")
RED, BLACK, GOLD, SKIN = "#cf1f2e", "#1b1f27", "#e2a917", "#f6d3b3"
SUITS = [
    (BLACK, "M32 4C40 16 58 26 58 41 58 51 50 56 43 56 39 56 36 54 34 51 35 56 37 59 41 61H23C27 59 29 56 30 51 28 54 25 56 21 56 14 56 6 51 6 41 6 26 24 16 32 4z"),
    (RED, "M32 60C24 48 5 37 5 21 5 11 12 5 19 5 25 5 30 8 32 14 34 8 39 5 45 5 52 5 59 11 59 21 59 37 40 48 32 60z"),
    (RED, "M32 3C38 14 46 24 54 32 46 40 38 50 32 61 26 50 18 40 10 32 18 24 26 14 32 3z"),
    (BLACK, "M32 4A13 13 0 0 1 42 25 13 13 0 1 1 37 45C36 44 35 43 34 42 35 52 37 58 42 61H22C27 58 29 52 30 42 29 43 28 44 27 45A13 13 0 1 1 22 25 13 13 0 0 1 32 4z"),
]


def svg(name, width, height, content):
    (out / f"{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{content}</svg>\n')


def p(d, fill, stroke=None, width=0):
    line = f' stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ""
    return f'<path d="{d}" fill="{fill}"{line}/>'


def face(brow, lips):
    eyes = "".join(f'<circle cx="{x}" cy="47" r="1.9" fill="#20242c"/>' for x in (43, 57))
    return p("M36 38H64V52C64 63 57 69 50 69 43 69 36 63 36 52z", SKIN) + eyes + p("M39.500 42.500q3.500-2 7 0M53.500 42.500q3.500-2 7 0", "none", brow, 1.8) + p("M50 47v7h-2", "none", "#d09a72", 1.5) + p("M46 60q4 3 8 0", "none", lips, 2)


def court(rank, red):
    main, dark, light = (RED, "#8f1220", "#ffd9dc") if red else ("#2a4d9b", "#182f66", "#d5e1ff")
    # Shoulders
    body = p("M41 62H59V80H41z", "#e3b48d") + p("M8 104C8 82 26 74 50 74 74 74 92 82 92 104z", main) + p("M41 74.500L50 92 59 74.500z", light) + p("M50 92V104M22 84L30 104M78 84L70 104", "none", GOLD, 3)
    if rank == "k":
        hair = "#6b4a2b" if red else "#4b4f59"
        return body + p("M31 36H69V62C69 80 58 88 50 88 42 88 31 80 31 62z", hair) + face(hair, "#b5483f") + p("M37 56C42 53 47 54 50 57 53 54 58 53 63 56 62 72 56 79 50 79 44 79 38 72 37 56z", hair) + p("M46 63q4 2.500 8 0", "none", "#d98b80", 2.4) \
            + p("M28 37L24 11 38 22 50 5 62 22 76 11 72 37z", GOLD, "#a87708", 1.5) + p("M28 31H72V38H28z", main) + "".join(f'<circle cx="{x}" cy="{y}" r="3.200" fill="{c}"/>' for x, y, c in ((24, 11, main), (50, 6, main), (76, 11, main), (38, 34.5, "#fff"), (50, 34.5, "#fff"), (62, 34.5, "#fff")))
    if rank == "q":
        hair = "#b8651b" if red else "#2f2a33"
        return p("M27 46C27 24 37 18 50 18 63 18 73 24 73 46 73 62 80 70 82 82H18C20 70 27 62 27 46z", hair) + body + face(hair, "#d22f45") + p("M36 47C37 36 44 32 50 31 56 32 63 36 64 47 68 34 62 24 50 24 38 24 32 34 36 47z", hair) \
            + p("M32 27L29 10 40 17 50 6 60 17 71 10 68 27C58 22 42 22 32 27z", GOLD, "#a87708", 1.5) + "".join(f'<circle cx="{x}" cy="{y}" r="2.800" fill="{main}"/>' for x, y in ((29, 10), (50, 6), (71, 10), (50, 19))) \
            + "".join(f'<circle cx="{50 + 15 * math.cos(a):.1f}" cy="{70 + 10 * math.sin(a):.1f}" r="2" fill="#fff"/>' for a in (math.pi * i / 6 for i in range(1, 6)))
    hair = "#d79b3c" if red else "#7a4a26"
    return p("M30 28H70V60C70 68 65 71 62 72H38C35 71 30 68 30 60z", hair) + body + face(hair, "#b5483f") + p("M36 47V36H64V47C60 43 57 41 50 41 43 41 40 43 36 47z", hair) \
        + p("M26 37C24 22 34 14 52 14 68 14 76 24 74 37 62 31 38 31 26 37z", main) + p("M25 38C37 30 63 30 75 38L74 31C62 25 38 25 26 31z", dark) + p("M64 24C66 10 78 4 90 6 88 16 80 24 66 27z", light, dark, 1.2) + p("M66 26C72 20 78 14 86 9", "none", dark, 1.4) + f'<circle cx="65" cy="25" r="3" fill="{GOLD}"/>'


def back():
    rows = "".join(f'<path d="M{x} {y - 5}L{x + 4} {y}L{x} {y + 5}L{x - 4} {y}z" fill="{"#7fa6e0" if (i + j) % 4 else "#f2c14e"}"/>'
                   for j, y in enumerate(range(14, 128, 7)) for i, x in enumerate(range(15, 90, 10) if j % 2 else range(20, 85, 10)))
    return f'<rect width="100" height="140" rx="9" fill="#fff"/><rect x="4" y="4" width="92" height="132" rx="6" fill="#23488f"/>{rows}<rect x="8" y="8" width="84" height="124" rx="3" fill="none" stroke="#cfe0fb" stroke-width="1.500"/>'


out.mkdir(parents=True, exist_ok=True)
for i, (colour, shape) in enumerate(SUITS):
    svg(f"suit-{i}", 64, 64, p(shape, colour))
for rank in "jqk":
    for red in (0, 1):
        svg(f"{rank}-{red}", 100, 104, court(rank, red))
svg("back", 100, 140, back())
