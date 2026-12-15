#!/bin/bash
# render.sh <film dir> [--draft] — sound cues → mix → frame-exact render with audio → contact sheet + loudness.
#   bash ~/.claude/skills/documentary-3d/scripts/render.sh ~/documentary-3d/rockefeller
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"
D="$(cd "${1:?usage: render.sh <film dir> [--draft]}" && pwd)"; cd "$D"
PY="$SK/scripts/py"
NAME="$(basename "$D")"
DUR=$(node tools/capture.mjs eval 'OP.duration()' | tail -1)
node tools/capture.mjs check | tee review/check.txt | tail -20
grep -q "SCENE ERRORS" review/check.txt && { echo "fix the scene errors first"; exit 1; }
node tools/capture.mjs cues data/cues.json
"$PY" tools/mix.py . "$DUR"
OUT="renders/${NAME}.mp4"; [ "${2:-}" = "--draft" ] && OUT="renders/${NAME}_draft.mp4"
node tools/capture.mjs video "$OUT" 0 -1 4 --audio ${2:-}
ffmpeg -loglevel error -y -i "$OUT" -vf "fps=0.5,scale=320:-1,tile=6x6" -frames:v 1 "review/${NAME}_sheet.jpg"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
echo "→ $D/$OUT   sheet: review/${NAME}_sheet.jpg"
