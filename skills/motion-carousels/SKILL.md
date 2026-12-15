---
name: motion-carousels
description: Make Instagram (or LinkedIn / TikTok photo-mode) carousels where EVERY slide is a looping motion-graphics video — 1080×1350 MP4s with soft original music — made in code on the user's own computer, in four types — (1) a topic becomes a motion-design carousel, (2) the user's finished carousel images are brought to life (moving sky, 3D headline pop, light sweeps, music), (3) a 2D brand world that runs across every slide as one continuous scene, drawn in code (launches, offers, restaurants, services), (4) a 3D brand world where the user's products are the heroes (cut-outs + real 3D models, a stage or set that crosses every seam, music that builds with each swipe). $0 by default; paid AI product shots only if the user asks and approves the exact cost. Use whenever someone wants a live / animated / motion / video / moving / seamless / "on steroids" carousel, wants their carousel images to move, or wants a brand or product carousel like VOIDWEAR, ENCORE or Ember & Bun.
---

# Motion Carousels

Four kinds of motion carousel, three engines, one skill. **You do the work; the user answers a few questions and
approves the plan once.** `SKILL` = the folder this file is in. Projects live in `~/motion-carousels/<short-name>/`.

| type | what the user gets | engine (read its ENGINE.md, follow it) | cost |
|---|---|---|---|
| **A · Topic carousel** | a topic (tips, a lesson, a myth) becomes 4–6 slides of bold motion design: one protagonist object that proves every point by moving, big kinetic type, 4 colour themes | `engines/live` — MOTION mode | $0 |
| **B · My carousel, alive** | their finished slide images (PNG/JPG, any design) start moving without changing the design: the sky drifts, the headline pops in 3D on the beat, light sweeps, the person steps forward, music | `engines/live` — PHOTO mode | $0 |
| **C · Brand world 2D** | one continuous drawn world across all slides (smoke, embers, a conveyor, floating ingredients cross every edge as you swipe): launches, menus, offers, events, services | `engines/world2d` | $0 (their own images optional) |
| **D · Brand world 3D** | their products as the heroes of one continuous 3D set (a stage, a studio, a beach): cut-outs, real 3D models that spin/explode, lights, particles, music that adds an instrument per swipe | `engines/world3d` | $0 with their product photos; AI product shots + 3D models ≈ 30–45 Higgsfield credits, only on approval |

## 0. First use on a machine
`bash SKILL/scripts/setup.sh` until it prints **All set** (it runs every engine's setup: checks Node 22+, ffmpeg,
Chrome, Python; builds a private Python env; installs the 3D engine's npm packages; ~5 min the first time). Install
anything missing the free, official way and ask before anything that needs a password. Then
`bash SKILL/scripts/selftest.sh` must print **SELFTEST PASSED** for all three engines — look at the contact sheets it names.

## 1. Pick the type — ONE question
If the user hasn't made it obvious, ask once (AskUserQuestion, the four types above with one-line descriptions) and
recommend one: finished slides in hand → **B**; an educational topic → **A**; a local business, a launch or an offer →
**C**; physical products (clothing, shoes, gear, devices, cosmetics…) → **D**. Then read that engine's `ENGINE.md` and
follow it from its intake step. Don't ask questions the user already answered; "just go" means defaults.

## 2. What every type shares
- **Format.** 1080×1350 (4:5), 30 fps, every slide one seamless loop (default 8 s = 4 bars at 120 BPM, so a trending
  sound added in Instagram stays on beat). Keep 72 px clear at the top-right (slide counter) and bottom-right (sound icon).
- **Continuity.** Something crosses every seam (an object, a line, light, particles), so the swipe feels like one scene.
- **Text is code.** Headlines, numbers and handles are rendered by the engine, never drawn by an image model; big
  words ≥ 100 px, labels ≥ 20 px, readable on a phone; type always animates in (never a plain fade).
- **Sound: soft and musical, different every time.** Each carousel gets its own bed (`shared/audio/`: chords, soft
  keys, marimba, round sub, felt kick, brush) or one original ACE-Step instrumental cut into 4-bar chunks so swiping
  plays the song through. Hits are notes, soft chimes, low swells and round booms. **Never** ticks, clicks, hats,
  glitches, beeps or crashes — they are painful on phone speakers. Measure with `shared/audio/metrics.py`.
  Details + commands: `shared/audio/README.md`. An original score made locally (ACE-Step 1.5, free; Apple Silicon
  16 GB+ or an NVIDIA GPU, ~15 GB disk, refuses to run under 10 GB free) is optional: `shared/audio/acestep/` —
  ask before the big download; their own royalty-free track works too (`--song`).
- **Money.** $0 unless the user chooses paid AI assets; then show N items × price = total and wait for "go".
  Only use images the user owns, gave you, or that are clearly licensed.
- **Facts.** Every number or claim on a slide is checked against a primary source.

## 3. Check before you show anything
Contact sheet of every slide (start, 25 %, 50 %, 75 %, last frame), close-ups of every seam, the loop seam (last
frame → first frame), the big moment of each slide at full size. Ask of each slide: would this stop someone scrolling?
Spelling, contrast, phone-size readability, nothing in the Instagram overlay zones. Fix and re-check.

## 4. Deliver
The slide MP4s in posting order (upload them as ONE carousel post), the interactive preview (HTML) opened for the
user, a contact sheet, and a caption: hook line, one-paragraph idea, the comment CTA, 5–8 hashtags. Tell them which
frame makes the best cover and to check it on their phone. Offer one round of precise changes ("bigger headline on
slide 2") and re-render only what changed.
