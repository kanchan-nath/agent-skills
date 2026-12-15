#!/bin/bash
# selftest.sh [dir] — proves the skill works on this computer (run setup.sh first). ~3–6 minutes, no credits.
#   1. the local voice + word clock on a one-line test script
#   2. rebuilds the example film THE PANIC OF 1907 from the skill (engine, scenes, real archive, 3D cast, narration)
#   3. renders every scene once (errors + ms/frame), a contact sheet, the sound mix, and a 5-second clip with sound
# Prints "SELFTEST PASSED" and the files to look at.
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"; PY="$SK/scripts/py"
T="${1:-$HOME/documentary-3d/selftest}"; mkdir -p "$T"; T="$(cd "$T" && pwd)"
fail() { echo "SELFTEST FAILED: $*"; exit 1; }
"$PY" -c "import numpy, scipy, soundfile, PIL, faster_whisper, kokoro_onnx" 2>/dev/null || fail "the Python env is missing — run: bash $SK/scripts/setup.sh"

echo "1/3  voice + word clock…"
V="$T/voice-test"; rm -rf "$V"; bash "$SK/scripts/new_film.sh" "$V" "Voice test" >/dev/null
cat > "$V/script.json" <<'JSON'
{ "title": "Voice test", "narrator": { "voice": "am_michael", "speed": 0.98 },
  "lines": [ { "text": "In October nineteen oh seven, the money in New York began to disappear.", "gap": 0.4 } ] }
JSON
"$PY" "$SK/scripts/voice.py" "$V" >/dev/null || fail "voice.py"
"$PY" "$SK/scripts/words.py" "$V" >/dev/null || fail "words.py"
NW=$("$PY" -c "import json,sys; print(len(json.load(open(sys.argv[1]))))" "$V/data/words.json")
[ "$NW" -ge 10 ] || fail "word clock has only $NW words"
echo "     ok: data/narration.wav + $NW timed words"

echo "2/3  rebuilding the example film (The Panic of 1907)…"
F="$T/panic-of-1907"; rm -rf "$F"; bash "$SK/scripts/example.sh" morgan-1907 "$F" >/dev/null || fail "example.sh"
cd "$F"
node tools/capture.mjs check > review/check.txt 2>&1 || true
tail -16 review/check.txt
grep -q "SCENE ERRORS" review/check.txt && fail "scene errors (see $F/review/check.txt)"

echo "3/3  sheet + sound + 5-second clip…"
node tools/capture.mjs sheet review/selftest_sheet.jpg "3,12.5,17,26,33.8,38,44,49,55" 3 0.33 >/dev/null || fail "contact sheet"
node tools/capture.mjs cues data/cues.json >/dev/null || fail "sound cues"
DUR=$(node tools/capture.mjs eval 'OP.duration()' | tail -1)
"$PY" tools/mix.py . "$DUR" >/dev/null || fail "mix.py"
node tools/capture.mjs video renders/selftest_clip.mp4 32.0 37.0 2 --audio >/dev/null || fail "video render"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 renders/selftest_clip.mp4)
A=$(ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 renders/selftest_clip.mp4)
"$PY" -c "import sys; d=float(sys.argv[1]); sys.exit(0 if 4.8 < d < 5.3 else 1)" "$D" || fail "clip length $D s"
[ "$A" = "aac" ] || fail "clip has no sound"
B=$(ffmpeg -i renders/selftest_clip.mp4 -vf "blackdetect=d=0.2:pic_th=0.98:pix_th=0.06" -an -f null - 2>&1 | grep -c black_start || true)
[ "$B" = "0" ] || fail "black frames in the clip"
echo
echo "SELFTEST PASSED"
echo "  voice:  $V/data/narration.wav"
echo "  sheet:  $F/review/selftest_sheet.jpg   (9 frames across the film — look at it)"
echo "  clip:   $F/renders/selftest_clip.mp4   (the key turns on \"locked\", with voice and sound)"
echo "  full film (~1–3 min to render): bash $SK/scripts/render.sh \"$F\""
