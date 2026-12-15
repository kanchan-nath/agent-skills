#!/bin/bash
# One-time setup for the Engaging Carousel skill. Safe to re-run; prints "All set" when everything works.
#   bash setup.sh
# Installs nothing system-wide: a private Python env in ~/.engaging-carousel (numpy, opencv, pillow, soundfile,
# kokoro-onnx, faster-whisper), the Kokoro voice (~350 MB, reused from a sibling skill if present), the Whisper
# word-timing model (~0.5 GB, on first use), the sound kit (Mixkit, downloaded on this machine), and HyperFrames'
# headless Chrome on the first render (~200 MB, skipped when Google Chrome is installed).
set -u
SK="$(cd "$(dirname "$0")/.." && pwd)"; H="${EC_HOME:-$HOME/.engaging-carousel}"; mkdir -p "$H"
export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
ok() { printf '  \033[32m✓\033[0m %s\n' "$1"; }; bad() { printf '  \033[31m✗\033[0m %s\n' "$1"; FAIL=1; }; FAIL=0
echo "Engaging Carousel setup"
command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] && ok "node $(node -v)" || bad "Node 22+ is needed (https://nodejs.org or: brew install node)"
command -v ffmpeg >/dev/null && ok "ffmpeg" || bad "ffmpeg is needed (brew install ffmpeg)"
command -v uv >/dev/null || { echo "  installing uv (Python manager)…"; curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null 2>&1; export PATH="$HOME/.local/bin:$PATH"; }
command -v uv >/dev/null && ok "uv" || bad "uv could not be installed (https://docs.astral.sh/uv/)"
if [ ! -x "$H/venv/bin/python" ]; then
  echo "  building the private Python env (a few minutes, once)…"
  (cd "$H" && uv venv --python 3.11 venv -q && VIRTUAL_ENV="$H/venv" uv pip install -q numpy opencv-python-headless pillow soundfile kokoro-onnx faster-whisper) || bad "Python env failed"
fi
"$H/venv/bin/python" -c "import numpy, cv2, PIL, soundfile, kokoro_onnx, faster_whisper" 2>/dev/null && ok "Python env ($H/venv)" || bad "Python packages missing: rm -rf $H/venv and re-run"
"$SK/scripts/py" "$SK/scripts/voice.py" --list >/dev/null 2>&1 && "$H/venv/bin/python" -I -c "
import sys; sys.path.insert(0, '$SK/scripts'); import voice; voice.ensure_models()" 2>/dev/null && ok "Kokoro voice model" || bad "Kokoro model download failed"
[ -f "$H/sfx/open/kit.json" ] || "$SK/scripts/py" "$SK/scripts/sfx_kit.py" setup >/dev/null 2>&1
[ -f "$H/sfx/open/kit.json" ] && ok "sound kit (open)" || bad "sound kit failed: $SK/scripts/py $SK/scripts/sfx_kit.py setup"
[ -f "$H/config.json" ] || echo '{"music": null, "voice": "am_michael"}' > "$H/config.json"
grep -q '"music": null' "$H/config.json" && echo "  · no default background track yet: the first carousel will ask for one (saved in $H/config.json)" || ok "default music: $(python3 -c "import json;print(json.load(open('$H/config.json'))['music'])" 2>/dev/null)"
npx --yes hyperframes@0.8.185 --version >/dev/null 2>&1 && ok "HyperFrames renderer" || bad "HyperFrames did not start (npx hyperframes@0.8.185)"
[ "$FAIL" = 0 ] && echo "All set" || { echo "Fix the ✗ lines above, then run this again."; exit 1; }
