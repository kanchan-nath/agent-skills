"""nm setup / nm doctor: check this computer, install what's missing, say when it's ready."""
from __future__ import annotations

import platform
import shutil
import subprocess
import sys
from pathlib import Path

from .util import APP, MODELS, SHORTS, VENV, WORK, say, settings
from .voice import KOKORO_MODEL, KOKORO_URL, KOKORO_VOICES

BREW_PKGS = {"ffmpeg": "ffmpeg", "whisper-cli": "whisper-cpp", "python3.12": "python@3.12"}
PIP_PKGS = ["numpy", "opencv-python-headless", "pillow", "kokoro-onnx", "soundfile"]
WHISPER_URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-{name}.bin"


def _brew() -> str | None:
    for p in ("/opt/homebrew/bin/brew", "/usr/local/bin/brew"):
        if Path(p).exists():
            return p
    return shutil.which("brew")


def _have(cmd: str) -> str | None:
    p = shutil.which(cmd)
    if p:
        return p
    for d in ("/opt/homebrew/bin", "/usr/local/bin"):
        if Path(d, cmd).exists():
            return str(Path(d, cmd))
    return None


def _run(cmd: list[str]) -> bool:
    say("  $ " + " ".join(cmd))
    return subprocess.run(cmd).returncode == 0


def setup(doctor_only: bool = False) -> bool:
    ok = True
    say("Niche Machine · " + ("checking" if doctor_only else "setting up") + " this computer\n")
    if sys.platform != "darwin":
        say("✗ This version runs on a Mac. (Windows and Linux: not tested yet.)")
        return False
    arm = platform.machine() == "arm64"
    say(f"{'✓' if arm else '!'} Mac with {'Apple silicon' if arm else 'an Intel chip (works, just slower)'}")
    free = shutil.disk_usage(Path.home()).free / 1e9
    say(f"{'✓' if free > 6 else '!'} {free:.0f} GB free disk")

    brew = _brew()
    if not brew:
        say("✗ Homebrew is missing. Install it first (it asks for your Mac password), then run nm setup again:")
        say('  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"')
        return False
    say("✓ Homebrew")
    missing = [pkg for cmd, pkg in BREW_PKGS.items() if not _have(cmd)]
    if missing and not doctor_only:
        ok &= _run([brew, "install"] + missing)
    for cmd, pkg in BREW_PKGS.items():
        have = _have(cmd)
        say(f"{'✓' if have else '✗'} {cmd}" + ("" if have else f"  (brew install {pkg})"))
        ok &= bool(have)

    py = _have("python3.12")
    vpy = VENV / "bin" / "python"
    if not vpy.exists() and not doctor_only and py:
        APP.mkdir(parents=True, exist_ok=True)
        ok &= _run([py, "-m", "venv", str(VENV)])
    def _imports_ok() -> bool:
        return subprocess.run([str(vpy), "-c", "import numpy, cv2, PIL, kokoro_onnx, soundfile"],
                              capture_output=True, text=True).returncode == 0

    # install only when something is missing: running setup again on a working machine changes nothing
    if vpy.exists() and not doctor_only and not _imports_ok():
        _run([str(vpy), "-m", "pip", "install", "-q", "--upgrade", "pip"])
        ok &= _run([str(vpy), "-m", "pip", "install", "-q"] + PIP_PKGS)
    if vpy.exists():
        good = _imports_ok()
        say(f"{'✓' if good else '✗'} its own Python ({VENV})")
        ok &= good
    else:
        say(f"✗ its own Python isn't there yet ({VENV})")
        ok = False

    MODELS.mkdir(parents=True, exist_ok=True)
    from .listen import model_path
    name = settings()["whisper_model"]
    mp = model_path(name)
    if not mp.exists() and not doctor_only:
        say(f"  downloading the Whisper {name} model (about 480 MB, once)…")
        ok &= _run(["curl", "-L", "--fail", "--progress-bar", "-o", str(MODELS / mp.name), WHISPER_URL.format(name=name)])
        mp = model_path(name)
    say(f"{'✓' if mp.exists() else '✗'} Whisper {name} (the ears, for captions and finding moments)")
    ok &= mp.exists()
    for fn, size in ((KOKORO_MODEL, "90 MB"), (KOKORO_VOICES, "28 MB")):
        f = MODELS / fn
        if not f.exists() and not doctor_only:
            say(f"  downloading {fn} ({size}, once)…")
            ok &= _run(["curl", "-L", "--fail", "--progress-bar", "-o", str(f), KOKORO_URL.format(name=fn)])
        say(f"{'✓' if f.exists() else '✗'} free voice: {fn}")
        ok &= f.exists()

    for d in (WORK / "gameplay", WORK / "projects", SHORTS):
        d.mkdir(parents=True, exist_ok=True)
    say(f"\n{'✓ Ready.' if ok else '✗ Not ready yet: fix the ✗ lines above.'}")
    if ok:
        say(f"  Put your gameplay recordings in {WORK / 'gameplay'}")
        say(f"  Finished Shorts land in {SHORTS}")
    return ok
