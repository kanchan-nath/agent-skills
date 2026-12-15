---
name: documentary-3d
description: "3D documentary" films in the Silver Noir look — a narrated 45–90 s history short where every shot is a real three.js 3D scene built in code (rainy night yards, museum vitrines, light tables, magic-lantern projections, evidence cases, boardrooms, maps, houses in snow), real archive records laid out in 3D, a Meshy 3D cast made in Higgsfield, a black-and-white world where only ONE ink (crimson by default) marks what the narrator says, 2.39:1 letterbox, serif titles, rain/snow/dust, depth of field. Method: one brief → binding shot plan → build → look-and-fix → export, without stopping to ask. Comes with two finished example films (Rockefeller, The Panic of 1907) that rebuild and render from the skill. Local voice (Kokoro), procedural score, frame-exact render. Use whenever the user says 3D documentary, Silver Noir, "like the Rockefeller film", a history or biography short with a 3D world, a Magnates-style or Fern-style documentary in 3D, or asks to turn a script about a person, company or event into a cinematic 3D film.
---

# 3D documentary — Silver Noir

One film = one project folder (default `~/documentary-3d/<name>`). Two finished examples live in `example/`:
`rockefeller` (58.5 s) and `morgan-1907` (THE PANIC OF 1907, 57.5 s, brief → export in 23 min, with `BRIEF.md` and a timed
`BUILD_LOG.md`), each with its script, plan, score, word clock, narration, real archive assets and 3D cast. Rebuild one as a
working project with `bash scripts/example.sh morgan-1907 ~/documentary-3d/panic-of-1907` and render it with `scripts/render.sh`. Start every film by writing `BRIEF.md`
(copy `example/morgan-1907/BRIEF.md`; `PROMPT-TEMPLATE.md` is the fill-in version) and keep `BUILD_LOG.md` (one timed row per stage) — people break these films down. Read `STYLE.md` before anything, look at
`style-sheet.jpg`, and read `reference/method.md` (why this works) and `reference/sets.md` (the scene library + lessons).

The person keeps three decisions: the topic/narration, the ink (default crimson), the Higgsfield budget. Everything
else runs **without stopping to ask** (that is the method): plan → build → look and fix → export → report.

## 0. Check the machine (once)
```bash
bash ~/.claude/skills/documentary-3d/scripts/setup.sh      # Node 22+, ffmpeg, Chrome, the Python env + Kokoro voice + Whisper → "All set"
bash ~/.claude/skills/documentary-3d/scripts/selftest.sh   # voice test + rebuilds and renders part of the Panic of 1907 film → "SELFTEST PASSED"
higgsfield account status                                    # optional: only for NEW cast members + a style board
```
The Python env is `~/.faceless-videos/venv` (shared with the Faceless Videos skill); run Python through `scripts/py`.
`swift` (Mac) is only needed for `archive.py cut` (Apple Vision cut-outs).

## 1. Scaffold + narration
```bash
bash ~/.claude/skills/documentary-3d/scripts/new_film.sh ~/documentary-3d/<name> "<Title>"
```
- If the person gives a finished narration file (their own voice, or any recording): **use it exactly** (no trims, no
  cleaning): `$PY $S/words.py . --audio their_file.m4a` makes `data/narration.wav` + `data/words.json`. Otherwise write `script.json` yourself: short lines, numbers and
  years as words, ~150 words per minute, a cold-open hook that says the name, the turn ("But…"), and an ending image.
  Write fresh copy — never another channel's narration.
- Fact table first (`SHOTPLAN.md` header): every number/date with its source. A fact without a source is cut.
```bash
S=~/.claude/skills/documentary-3d/scripts; PY=$S/py
$PY $S/voice.py .     # data/narration.wav + data/narration.sentences.json (Kokoro am_michael 0.98, free, local)
$PY $S/words.py .     # data/words.json  [{w, s, e}]   (local Whisper word clock)
```

## 2. The binding shot plan (`SHOTPLAN.md`) — before any building
Header: style, voice length, `TIMELINE: total N s / K scenes / 16:9 with 2.39 picture`, THE IDEA (one sentence + the
ink), fact checks. Then one block per scene, on the narration's own times (cut ~0.1 s before the next sentence):
```
[t0–t1] SCENE n NAME — "the line(s)"
  Set-up, lens (28–85 mm), the move (linear push / slide / orbit / rack / crane), from frame one.
  FIRST FRAME: what is on screen at once, with x-positions. Layers: foreground (soft) / subject (sharp) / background.
  word cues with times: "5.54 a crimson hairline draws under it", "17.00–17.95 ink bands on barrels 1–9".
  Out: hard cut | dissolve 0.6 s.   NOT: what must not happen in this scene.
```
Rules: ~9–14 scenes per minute; alternate **archive worlds** (real records in 3D) and **true 3D sets with the cast**;
no two scenes in a row in the same set-up; ink only on what the narrator says; end on an image + title on black.
Add the global NEVER list from `STYLE.md`.

## 3. Real archive (free licences only)
```bash
python3 tools/archive.py search "Standard Oil Trust certificate"
python3 tools/archive.py get "File:Standard Oil Trust 1882.jpg" cert_1882     # → archive/ + archive/SOURCES.md row
python3 tools/archive.py bw cert_1882 --max 2048 --contrast 1.2                # → assets/cert_1882.jpg (black and white)
python3 tools/archive.py cut jdr_full                                          # → assets/jdr_full.png (Apple Vision cut-out)
```
For places on a scanned map or cartoon, draw a 10×10 grid over it (see the PIL snippet in the example's history) and
read the uv of the point; ink is placed in that uv space.

## 4. The cast (Higgsfield — ask for the budget, default ≤ 60 cr; one job per cast member, no re-rolls without asking)
```bash
higgsfield generate create gpt_image_2_5 --quality high --resolution 1k --aspect_ratio 2:3 --background transparent \
  --image archive/<real_full_length_photo>.jpg --prompt "Full-body 3D character reference of the person in the reference
  photographs (<year>): <build, face, clothes, hat, props>. Standing, slight three-quarter, arms slightly away from the body,
  whole figure visible, neutral even light, realistic proportions and fabric, transparent background, no text." --json
higgsfield generate create meshy_v7_image_to_3d --image <that job id> --model_type standard --should_texture true --target_polycount 30000 --json
higgsfield generate get <meshy job id> --json      # result_url → curl -o assets/<name>.glb
```
Costs (Nov 2026): reference image ≈ 2.75 cr, Meshy 7 = 38 cr (44 with rigging). Most cast shots are back-lit
silhouettes, so one hero model is usually enough; extra people can be primitive silhouettes or real photos.
Report spend by job ids. A new style board, only if asked: GPT Image 2.5 high 2k 16:9 ≈ 2.75 cr (see `STYLE.md`).

## 5. Build the scenes
Copy the closest modules from `~/.claude/skills/documentary-3d/sets/` into `src/scenes/`, adapt them to the plan, and
register them in `src/shots.js` (`{ id, start, xin?, tech, build }`, `DURATION`). One file per scene; every motion is a
pure function of time; word times via `E.cue('word', approx)`; sound cues via `E.sfx(t, 'type')`.
Preview: `python3 -m http.server 8190` → `http://127.0.0.1:8190/?shot=S05` (space plays, arrows step).

## 6. Look and fix (never skip)
```bash
node tools/capture.mjs check                                   # errors + ms/frame per scene
node tools/capture.mjs scenes review/all.jpg all 3 0.2         # 3 frames per scene, one sheet — LOOK at it
node tools/capture.mjs frames review/f "5.6,24.9"              # full-res frames for details
```
Check every scene for: exposure (no white-outs, no empty black frames), the subject readable, titles readable (hairlines),
ink really crimson (over bright areas raise the ink gain), the cast's feet on the floor, ink landing on the right detail,
the first frame already a picture, the cut times. Fix, re-sheet, repeat once more. Then watch the MP4 sheet too.

## 7. Sound + export
Write `data/score.json` (roots per scene, pads, the heartbeat window, piano notes, the final chord — see
`example/rockefeller/data/score.json`), then:
```bash
bash ~/.claude/skills/documentary-3d/scripts/render.sh .        # check → cues → mix → render with audio → sheet → loudness
```
The mix is soft by design (no ticks/hats/glitches, music ~8 dB under the voice, ≈ −20 LUFS). 1755 frames render in
about 1–3 minutes with 4 workers (45 s on an M5). Copy the final MP4 to the Desktop with a readable name.

## 8. Report
What was made (scene list), what was spent (Higgsfield job ids + credits), how long each stage took, and **what is
still weak** — say it plainly. Keep `SHOTPLAN.md`, `archive/SOURCES.md` and `data/score.json` in the project.
