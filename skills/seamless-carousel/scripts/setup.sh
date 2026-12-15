#!/bin/bash
# One-time setup for the Seamless Carousel skill. Safe to re-run; prints "All set" when everything works.
#   bash setup.sh           check, install what is missing, run the self test once (builds the demo from scratch)
#   bash setup.sh --test    run the self test again
# Mac only (Apple Vision does the cut-outs, macOS 14+). Nothing is installed system-wide: a private Python env
# in ~/.seamless-carousel (numpy, opencv, pillow, playwright) and Playwright's headless Chromium (~100 MB, once).
# Everything runs on this Mac: no accounts, no API keys, $0.
set -u
VERSION="1.0"
SK="$(cd "$(dirname "$0")/.." && pwd)"
H="${SEAMLESS_HOME:-$HOME/.seamless-carousel}"
mkdir -p "$H/bin"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
ok()  { printf '  \033[32m✓\033[0m %s\n' "$1"; }
bad() { printf '  \033[31m✗\033[0m %s\n' "$1"; FAIL=1; }
note(){ printf '  · %s\n' "$1"; }
FAIL=0
echo "Seamless Carousel setup ($SK)"

# ---- 1. a Mac on macOS 14+
if [ "$(uname)" != "Darwin" ]; then bad "This skill needs a Mac: Apple Vision (built into macOS) does the cut-outs."; exit 1; fi
MV="$(sw_vers -productVersion)"
if [ "${MV%%.*}" -ge 14 ]; then ok "macOS $MV ($(uname -m))"; else bad "macOS 14 (Sonoma) or newer is needed, this Mac runs $MV"; exit 1; fi

# ---- 2. our own files: executable, and not quarantined by the browser download
chmod +x "$SK/scripts/py" "$SK/scripts/setup.sh" "$SK/scripts/vision/prebuilt/"* 2>/dev/null
xattr -dr com.apple.quarantine "$SK" 2>/dev/null

# ---- 3. the Apple Vision tools: compile with swiftc when the Xcode command-line tools are here, else use
#         the prebuilt universal binaries that ship with the skill
HAVE_SWIFT=0
if [ -z "${SEAMLESS_NO_SWIFT:-}" ] && xcode-select -p >/dev/null 2>&1 && command -v swiftc >/dev/null 2>&1; then HAVE_SWIFT=1; fi
VISION="prebuilt"
for t in person_matte cutout_instances; do
  srcf="$SK/scripts/vision/$t.swift"; out="$H/bin/$t"
  if [ "$HAVE_SWIFT" = 1 ] && { [ ! -x "$out" ] || [ "$srcf" -nt "$out" ]; }; then
    swiftc -O "$srcf" -o "$out.tmp" >/dev/null 2>&1 && mv "$out.tmp" "$out" || rm -f "$out.tmp"
  fi
  if [ -x "$out" ] && [ "$HAVE_SWIFT" = 1 ]; then VISION="compiled"; fi
done
if [ "$HAVE_SWIFT" = 0 ]; then rm -f "$H/bin/person_matte" "$H/bin/cutout_instances"; fi   # use the shipped ones
TMPV="$(mktemp -d)"
P_BIN="$H/bin/person_matte"; [ -x "$P_BIN" ] || P_BIN="$SK/scripts/vision/prebuilt/person_matte"
C_BIN="$H/bin/cutout_instances"; [ -x "$C_BIN" ] || C_BIN="$SK/scripts/vision/prebuilt/cutout_instances"
if "$C_BIN" "$SK/example/media/raw/lemon.jpg" "$TMPV/lemon" >/dev/null 2>&1 && [ -f "$TMPV/lemon-1.png" ] \
   && "$P_BIN" "$SK/example/media/me/02-flowers.jpg" "$TMPV/matte.png" >/dev/null 2>&1 && [ -f "$TMPV/matte.png" ]; then
  ok "Apple Vision cut-outs work ($VISION tools)"
else
  if [ "$VISION" = "compiled" ]; then rm -f "$H/bin/person_matte" "$H/bin/cutout_instances"; fi
  bad "Apple Vision tools did not run. Re-run this script; if it still fails, install the Xcode command-line tools (xcode-select --install) and run it again."
fi
rm -rf "$TMPV"

# ---- 4. a private Python env with numpy, OpenCV, Pillow, Playwright
PYV="$H/venv/bin/python"
pkgs_ok() { "$PYV" -c "import numpy, cv2, PIL, playwright" >/dev/null 2>&1; }
real_python() {   # a python3 >= 3.9 that will not pop up the "install developer tools" dialog
  for c in /opt/homebrew/bin/python3 /usr/local/bin/python3 "$(command -v python3 2>/dev/null)"; do
    [ -n "$c" ] && [ -x "$c" ] || continue
    if [ "$c" = "/usr/bin/python3" ] && ! xcode-select -p >/dev/null 2>&1; then continue; fi
    "$c" -c 'import sys, venv; sys.exit(0 if sys.version_info >= (3, 9) else 1)' >/dev/null 2>&1 && { echo "$c"; return 0; }
  done
  return 1
}
if [ ! -x "$PYV" ] || ! pkgs_ok; then
  echo "  building the private Python env (2-4 minutes, once)…"
  rm -rf "$H/venv"
  if ! command -v uv >/dev/null 2>&1 && ! real_python >/dev/null; then
    echo "  installing uv (a small Python manager, into ~/.local/bin)…"
    curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null 2>&1
  fi
  if command -v uv >/dev/null 2>&1; then
    uv venv -q --python 3.12 "$H/venv" >/dev/null 2>&1 && VIRTUAL_ENV="$H/venv" uv pip install -q numpy opencv-python-headless pillow playwright >/dev/null 2>&1
  fi
  if ! pkgs_ok && PY3="$(real_python)"; then
    rm -rf "$H/venv"
    "$PY3" -m venv "$H/venv" && "$PYV" -m pip install -q --upgrade pip >/dev/null 2>&1 \
      && "$PYV" -m pip install -q numpy opencv-python-headless pillow playwright >/dev/null 2>&1
  fi
fi
if pkgs_ok; then ok "Python env ($("$PYV" -c 'import sys; print(sys.version.split()[0])') in $H/venv)"
else bad "Python packages missing. Check your internet connection, then run this again (or: rm -rf \"$H/venv\" first)."; fi

# ---- 5. headless Chromium for rendering (Playwright's own; Google Chrome works as a fallback)
chromium_ok() { "$PYV" -c "
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    p.chromium.launch(${1:-}).close()" >/dev/null 2>&1; }
if pkgs_ok; then
  if ! chromium_ok; then
    echo "  downloading the headless browser used to render the slides (~100 MB, once)…"
    "$PYV" -m playwright install --only-shell chromium >/dev/null 2>&1 || "$PYV" -m playwright install chromium >/dev/null 2>&1
  fi
  if chromium_ok; then ok "headless Chromium"
  elif chromium_ok "channel='chrome'"; then ok "renderer: your Google Chrome (Playwright's Chromium did not download)"
  else bad "Chromium did not start. Run:  \"$PYV\" -m playwright install chromium  then this script again."; fi
fi

# ---- 6. Apple's fonts used by the bubbles and tiles
if [ -f /System/Library/Fonts/SFNS.ttf ]; then ok "SF system font"; else note "SF system font not found: bubbles fall back to the default sans-serif"; fi

# ---- 7. the self test: build the shipped demo from scratch (cut-outs -> layout -> render) and compare
MARK="$H/selftest.ok"; WANT="$VERSION $SK"
if [ "$FAIL" = 0 ] && { [ "${1:-}" = "--test" ] || [ "$(cat "$MARK" 2>/dev/null)" != "$WANT" ]; }; then
  echo "  self test: building the demo carousel from scratch (about a minute)…"
  if "$SK/scripts/py" "$SK/scripts/selftest.py"; then echo "$WANT" > "$MARK"; ok "self test passed"
  else bad "self test failed (see above)"; fi
fi

[ "$FAIL" = 0 ] && echo "All set" || { echo "Fix the ✗ lines above, then run this again."; exit 1; }
