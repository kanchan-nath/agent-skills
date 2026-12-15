---
name: seamless-carousel
description: Make a "seamless" Instagram carousel - one long panorama picture (5 x 1080 by 1350) cut into five 4:5 slides, so cut-out people and props (coffee cup, digicam, grapes, cherries, sunglasses) sit on the seams and cross from slide to slide. A photo dump that looks designed - photos inside a digicam screen and a macOS Photo Booth window, iMessage bubbles, round letter tiles, an IG location sticker, die-cut stickers. Use when someone asks for a seamless carousel, a panorama / one-big-picture / "the long picture" carousel, a photo dump carousel, a collage or cut-out carousel, or a carousel where "things cross from slide to slide", from their own photos of a trip, weekend, event, restaurant week or client shoot. $0, runs on the Mac (Apple Vision), Mac only.
---

# Seamless carousel

One wide canvas, five slides, things crossing every seam, zero leftover background on any cut-out.
**Cost: $0. Everything runs on this Mac** (Apple Vision for the cut-outs, a headless browser for the render).
**Mac only** (macOS 14+): on Windows or Linux, say plainly that this skill can't run there.

Read `STYLE.md` (the recipe, the rules, the fixes table) before the first layout. The finished demo
(`example/out/panorama.jpg`, made by `example/build/prep.py` + `carousel.html`) shows every building block.

Below, `SK` = this skill's folder (the one holding this file) and `P` = the project folder `new_project.py`
prints. Always run Python as `"$SK/scripts/py" "$SK/scripts/<tool>.py" ...` (private env, made by setup).

## 1. First run
`bash "$SK/scripts/setup.sh"` must end with `All set` (first time: 3-5 min, it builds a private Python env,
downloads a headless browser and builds the demo as a self test; later runs take seconds). Fix any ✗ it prints.

## 2. Ask (one short message)
- **Their photos**, 6-10: one ground per slide (wide shots, places, food, details), one or two of a person to
  cut out (a plain wall or sky behind them cuts best, hands free), one for the camera screen, one selfie-ish
  for the Photo Booth window. Only these photos of them go in.
- **The text, 3-4 short items**: the hook bubble (2 words, "about last"), the tile word (3-5 letters, "WEEK"),
  the location sticker ("SUNDAY BRUNCH"), the reply bubble ("good company 🤍").
- **The vibe / occasion** (trip, weekend, event, a restaurant's week, a shoot): it picks the props and surfaces.

Then make the project, `"$SK/scripts/py" "$SK/scripts/new_project.py" <slug>`, and give them its
`media/me/` folder to drop the photos into. Photos dragged into the chat arrive as file paths: copy them into
`P/media/me/`. If you only see an image without a path, ask them to drop the file into the folder instead.
Look at every photo (Read) and decide its role: ground for slide 1-5, person cut-out, camera screen, Photo Booth.

## 3. Props and surfaces
4-6 props + 1-2 surfaces that fit the vibe (digicam rear view, coffee cup, grapes, cherries, sunglasses, a
lemon, a cocktail; a rug, marble, wooden table, sand). Studio shots on white, 1200 px+, public domain / CC0
first. Search, LOOK at the contact sheet, pick by eye, never by title:
`"$SK/scripts/py" "$SK/scripts/find_media.py" "<thing> white background" "$P"` then
`... find_media.py --get "$P/media/search/<slug>.json" <index> <name> "$P"` (saves `media/raw/<name>.*` and its
credit row in `SOURCES.md`). Add `hastemplate:"Cc-zero"` to a query for CC0 only.

## 4. Cut-outs, QA on magenta
Edit `P/build/prep.py` (the template lines say what each option fixes; `example/build/prep.py` is a finished
one), then run `"$SK/scripts/py" "$SK/scripts/prep.py" "$P"`. For the digicam screen, measure its 4 corners
with `scripts/grid.py` (whole photo, then a fine grid per corner). **Read `build/qa/cutouts.jpg` and every
`build/qa/*-edge*.jpg`.** Any leftover background, rim, hole or stray strand: fix it (STYLE.md, "Fixes") and
re-run until every cut-out is clean. Hands that won't cut cleanly get hidden in the layout, not erased.

## 5. Layout
Edit only the layout part of `P/build/carousel.html` (asset names = the names in prep.py, text = theirs).
A real photo or surface under every slide · an object on every seam (1080, 2160, 3240, 4320) · slide-1 text
inside x 86-994 · person cut-outs bleed off the bottom or hide their flat edge behind an object · no face on a
seam · overlap things for depth · 3-4 text items total.

## 6. Guides preview
`"$SK/scripts/py" "$SK/scripts/render.py" "$P" --guides`, then Read `P/build/preview.jpg` (seams red, slide-1
safe zone dashed). Fix every FAIL and WARN it prints, repeat until the strip reads well.

## 7. Render
`"$SK/scripts/py" "$SK/scripts/render.py" "$P"` writes `out/01.jpg ... 05.jpg` (1080×1350, q95, sRGB, the
ones to post), `out/01.png ...` (2× masters), `out/panorama.jpg`, and 1:1 crops in `build/zoom/`.

## 8. Your own 1:1 check
Read every `out/NN.jpg`, then every `build/zoom/*.jpg` (1:1 crops of the 2× slides around each cut-out: hair,
hands, edges). Halo, leftover background, grey slide, clipped text, a fragment poking into the next slide:
fix (prep or layout), re-render, look again.

## 9. Blind review (another agent, no context)
Spawn a **fresh** general-purpose subagent with the Agent tool (called Task in older Claude Code). Its prompt is
`review-prompt.md` with `{SLIDES}`, `{PANORAMA}` and `{ZOOM}` replaced by the absolute paths of `out/01.jpg`
… `out/05.jpg`, `out/panorama.jpg` and every `build/zoom/*.jpg`, one per line. Give it nothing else: no build
details, no notes on what you fixed. It answers `PASS` or a numbered list (slide + where + what).
Fix every real defect, re-render, redo step 8, and spawn a **new** reviewer (never reuse the old one). If a note
is wrong (it calls a deliberate seam-crosser a defect), skip it and say why. Stop at PASS, or after 3 rounds
show the user the slides with the reviewer's remaining notes.

## 10. Deliver
`open "$P/out"`, then give them: the post order (01 → 05), the caption (their words, short) with the credit
line from `"$SK/scripts/py" "$SK/scripts/credits.py" "$P"` when it prints one (CC BY / BY-SA props; public
domain and CC0 need none), and where the 2× PNG masters and the panorama preview are. Save the caption in
`P/CAPTION.txt`.

To show someone the style first: `new_project.py demo --example` gives a copy of the finished demo to open.
