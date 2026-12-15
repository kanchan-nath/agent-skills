# SETUP — install the persa skill

## 1 · Install

Unzip into your project so the folder sits at:

```
<your-project>/.claude/skills/persa-short-editing/
```

(or `~/.claude/skills/persa-short-editing/` to have it in every project). Claude Code picks it
up automatically; ask for "a persa edit of this recording" to trigger it.

Each video lives in its own folder: `<your-project>/videos/<slug>/` with the camera file at
`assets/recording.mp4`. The template scripts assume that layout (they reach the skill at
`../../.claude/skills/persa-short-editing/`).

## 2 · Machine dependencies (none ship in the folder)

| tool | used for |
|---|---|
| Node 18+ and `npx hyperframes` | HTML → video render, `hyperframes check`, `hyperframes transcribe` |
| `ffmpeg` / `ffprobe` | every audio and video step |
| `yt-dlp` | pulling vendor films |
| Python 3.11+ with `numpy`, `pillow`, `opencv-python` | the measuring scripts |
| `playwright` + chromium (`pip install playwright && playwright install chromium`) | page shots and live product recordings |
| the RVM matte env (below) | cutting the creator out for the pop-out and the type-behind-the-head |

**RVM env** (persistent path — not /tmp):
```bash
uv venv ~/.cache/nextphase/rvm_env --python 3.11
source ~/.cache/nextphase/rvm_env/bin/activate
uv pip install torch torchvision opencv-python numpy pillow
```
The model weights (~15 MB) download on first run via `torch.hub`.

**Log footage** (e.g. DJI D-Log M): download the camera maker's own Rec.709 LUT and put it at
`~/.cache/nextphase/luts/dji-dlogm-rec709.cube`, or pass `--lut` to `scripts/camera-decode.py`.

## 3 · What YOU must drop in — sounds and the bed

The sound palette and music bed used on the original cuts are licensed third-party assets and
are **not** included. The folders are empty on purpose. Drop your own licensed files in with
these exact names (any of `.wav` / `.mp3` / `.aif`) and every script resolves them by path:

```
sfx/swell            a ~0.5s rise that lands — EVERY layout change
sfx/riser            a build that crests on the hook payoff (once)
sfx/camera-shutter   a product name being stamped, one per syllable
sfx/futuristic-click a real UI doing the thing (2-3 per video)
sfx/pop              the CTA chip
sfx/magic-reveal     optional — a hero reveal shimmer
bgm/house-bed-loop.m4a   a music loop that tiles cleanly, pre-levelled to about -34 LUFS
```

Banned in this style, so you do not need them: `ping`, `swoosh`, `confirm`, `beep`.

After adding sounds, measure each one's leading silence and update `sfx/leading-silence.json`
(seconds of silence before the sound actually starts). Sounds that fire late otherwise read
dead in the SFX check.

## 4 · Fonts

`assets/tokens.css` loads Anton, Permanent Marker, Silkscreen, Montserrat, Inter, JetBrains Mono
and Fraunces from Google Fonts (all OFL). Instrument Serif is bundled in `assets/fonts/`.

## 5 · Brand marks

Product marks are sourced per video (the real square app icon — the App Store artwork is the
cleanest source) and stay in that video's own folder. None ship with the skill. The caption
demos reference `assets/brand/claude-coral.svg` — drop any square mark there to preview them.
