#!/usr/bin/env bash
# Makes the app's icons from scripts/icon.svg. Needs rsvg-convert and the font Noto Sans CJK.
set -euo pipefail
cd "$(dirname "$0")/.."
for size in 180 192 512; do rsvg-convert -w "$size" -h "$size" scripts/icon.svg -o "site/icons/icon-$size.png"; done
