---
name: flow-broll-remotion
description: Google-Flow-quality editorial kinetic-typography B-roll pipeline combining cloud image-generator 3D hero props, white-background alpha cutouts, Remotion blueprint primitives, and video-use's still/critic self-eval loop. Use whenever the user asks for Flow-quality motion-graphics B-roll, kinetic typography on studio paper/grid, or reusable B-roll templates.
---

# Flow-Quality B-Roll Pipeline (Cloud Asset + Remotion + Critic Loop)

Produce editorial B-roll with **Google Flow visual depth** (photoreal 3D lighting, cast shadows, atmospheric gradients) and **code precision** (1080p/30fps, exact hex codes, exact typography, zero text glitches).

## Multi-Agent Studio Root
- **Studio root:** `/Users/kanchannath/Coding/flow-broll-studio`
- **Multi-agent briefs:** `/Users/kanchannath/Coding/flow-broll-studio/agents/` (`01-director.md` -> `04-visual-critic.md`)
- **Template project:** `/Users/kanchannath/Coding/flow-broll-studio/template`
- **Background cutout helper:** `/Users/kanchannath/Coding/flow-broll-studio/template/scripts/cutout_white_bg.py`
- **Audio stem synthesizer ($0 local):** `/Users/kanchannath/Coding/flow-broll-studio/template/scripts/synth_audio.py`
- **Video-Use critic & timeline tools:** `/Users/kanchannath/Coding/flow-broll-studio/skills/video-use/helpers/timeline_view.py`

## Non-Negotiable Quality Laws

1. **Never hand-code photoreal 3D objects in SVG/CSS.** Always generate isolated 3D hero props via the built-in cloud `image-generator` subagent on pure `#FFFFFF` studio background (zero local GPU load).
2. **Extract clean RGBA cutouts.** Run `cutout_white_bg.py <in.jpg> <out.png>` and inspect the cutout via `read_file` before animating so enclosed cutouts and perforations are transparent.
3. **Design hierarchy & depth.**
   - Stat numeral: `>= 11%` of frame height (`>= 120px` at 1080p), `tabular-nums`, over a soft multi-stop blurred radial bloom (never a hard box).
   - Headline: `>= 7–8%` of frame height (`>= 78–92px` at 1080p), stacked if needed for column balance.
   - Studio paper depth: radial key-light gradient + grid + hairline safe-zone brackets/ticks + secondary guide rings. Respect prompt negative constraints (no extra words if forbidden).
4. **No dead frames during active beats.** Nothing stays pixel-identical for `> 0.4s` during active beats: combine blur-to-sharp zoom push (`14px -> 0px`), 5% spring overshoot, 4–6 frame word staggers, rolling multi-step counters, gentle floating micro-drift, and glow breathing. Settle smoothly into static hold only when `FINAL FRAME HOLD` is requested.
5. **Native Remotion Audio ($0 local stems).** Synthesize BGM + timed SFX stems via `synth_audio.py` into `public/audio/` and mount them via `<Audio>` + `<Sequence from={frame}>` so `remotion render` outputs mixed AAC audio natively.
6. **Visual Still + Critic Loop before shipping.**
   - Render key stills (`npx remotion still src/index.jsx <Comp> --frame=...`) at `0, 15, 30, 60, 90, 140`.
   - Visually inspect stills with `read_file` (or Agent 04 Critic) against the prompt checklist: hero depth, hierarchy, glow softness, safe bounds, zero text errors.
   - Fix any visual gap before rendering the full MP4, then verify `ffprobe` (video + audio streams), `ffmpeg -af ebur128` loudness, and `timeline_view.py` composite.
