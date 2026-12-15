#!/bin/bash
# example.sh <morgan-1907|rockefeller> <dir> — rebuild one of the two finished example films as a working project
# (engine + the film's scenes from sets/ + its real archive assets, 3D cast, narration and word clock), ready to preview or render.
#   bash ~/.claude/skills/documentary-3d/scripts/example.sh morgan-1907 ~/documentary-3d/panic-of-1907
#   bash ~/.claude/skills/documentary-3d/scripts/render.sh ~/documentary-3d/panic-of-1907
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"; N="${1:?usage: example.sh <morgan-1907|rockefeller> <dir>}"; D="${2:?usage: example.sh <name> <dir>}"
E="$SK/example/$N"; [ -d "$E/assets" ] || { echo "no such example: $N (morgan-1907 or rockefeller)"; exit 1; }
case "$N" in morgan-1907) T="The Panic of 1907"; SETS="$SK/sets/morgan-1907";; rockefeller) T="Rockefeller"; SETS="$SK/sets";; esac
bash "$SK/scripts/new_film.sh" "$D" "$T" >/dev/null
cp "$SETS"/*.js "$D/src/scenes/"; cp "$SK/engine/src/scenes/kit.js" "$D/src/scenes/"
cp "$E/src/shots.js" "$D/src/"; cp "$E/script.json" "$D/"; cp "$E"/assets/* "$D/assets/"
cp "$E/data/score.json" "$E/data/words.json" "$E/data/narration.sentences.json" "$D/data/"
for f in BRIEF.md SHOTPLAN.md BUILD_LOG.md; do [ -f "$E/$f" ] && cp "$E/$f" "$D/"; done
cp "$E/SOURCES.md" "$D/archive/SOURCES.md"
ffmpeg -loglevel error -y -i "$E/data/narration.flac" -ar 48000 -c:a pcm_s16le "$D/data/narration.wav"
echo "→ $D  ($T: preview with  cd \"$D\" && python3 -m http.server 8190  → http://127.0.0.1:8190 ; render with scripts/render.sh)"
