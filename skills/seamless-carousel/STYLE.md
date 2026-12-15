# Style: the seamless cut-out collage ("photo dump, but it looks designed")

The carousel is **one wide canvas** (5 × 1080 by 1350) cut into five 4:5 slides. Background-removed people
and props sit right on the seams, so they cross from slide to slide and the post reads as one continuous
strip when you swipe. Photos sit inside devices (a digicam's screen, a macOS Photo Booth window), and the only
text is native-feeling UI: iMessage bubbles, round letter tiles, an Instagram location sticker.
It fits trips, weekends, events, a restaurant's week, a client shoot, a launch party.
(The look was studied frame by frame from a Crsel screen-recording tutorial by @em.creates.content.)

Finished example: `example/out/panorama.jpg` (and `example/build/prep.py` + `carousel.html`, which made it).

## What the reference does

| Layer | In the reference | Rule |
|---|---|---|
| Ground | A full-bleed photo on every finished slide (street, flat-lay, marble table). The light grey in the tutorial video is only the app's empty-slide placeholder | **Never ship flat grey**: viewers read it as a glitch. Use the person's photos or a real surface the props can lie on (rug, marble table, wood, sand, tiles) |
| Seam-crossers | Coffee cup (top, slide 1→2), silver digicam (bottom, 1→2), green grapes from the top edge (3→4), Photo Booth window (4→5), location sticker (2→3) | **At least one object on every seam.** Big objects bleed off an edge |
| People | The same person cut out (background removed) and reused: in the slide-1 photo, standing behind the camera, in the camera screen, inside the Photo Booth window | Person cut-outs **bleed off the bottom edge** or hide their flat edge behind an object |
| Frames | Digicam screen and a macOS Photo Booth window, each holding a photo | A photo inside a device reads as "a memory" |
| Depth | Front/back: grapes behind the selfie, the person behind the camera | Overlap everything at least once |
| Stickers | Red lips, gingham bow, gold sparkles, cherries (die-cut look: white border + soft shadow) | Small, near the big objects' corners |
| Type | Grey iMessage bubble "about last" + ⭐, white round letter tiles **W E E K**, white IG location sticker "📍 SUNDAY BRUNCH", blue iMessage bubble "OOTD 🌸" | Only native-feeling UI text; **three or four text items in the whole post** |

## The person's rules (non-negotiable)
1. **Zero leftover background on any cut-out.** People zoom in. QA every cut-out on magenta, then zoom the 2×
   slides at 1:1 around hair, hands and edges. A pale or dark rim, a speck of the old wall, a gap of backdrop
   between fingers or leaves = not done.
2. **Never a slide on flat grey** (or any empty colour). Every slide gets a photo or a real surface.
3. **Only the photos the person hands over** go in as photos of them, their place, their week. Never pull
   pictures of them from anywhere else on the computer, never use strangers as filler.
4. **Props from free sources**: public domain / CC0 first, CC BY / CC BY-SA only with a credit in the caption.
5. **Hands that can't be cut cleanly** (touching a railing, a glass, another person) hide behind an object or a
   sticker. Don't erase them with boxes.
6. **Person cut-outs bleed off the bottom edge** or hide their flat edge (where their photo ended) behind an object.
7. **Something on every seam.** Slide 1's text inside x 86–994 (Instagram's profile grid crops slide 1 to 3:4).
8. Every slide exactly 1080×1350. Ship `NN.jpg` (1080×1350, q95, sRGB) + `NN.png` 2× masters + `panorama.jpg`.

## How it's built (all local, $0)
1. **Photos** go in `media/me/`. Props and surfaces go in `media/raw/` via
   `scripts/find_media.py "<thing> white background" <project>` → look at the contact sheet → `--get` the pick
   (it saves the file and writes the credit row in `SOURCES.md`).
2. **Person cut-outs**: `S.person()`: Apple's person segmentation (accurate, best on hair), snapped to the photo
   with a guided filter, a firm floor in the hair (no wisps), merged below the hairline with the instance mask
   (holds chin, arms and clothes), stray strands dropped, the see-through rim recoloured from inside the
   subject. The hairline (where the two masks hand over) is found automatically on a row where they agree, so
   the merge never cuts through hair, a hat or a flower crown. On a plain *coloured* wall, paper backdrop or
   blue sky add `backdrop=True`: its colour is keyed out of the little gaps the masks keep (between leaves,
   fingers, curls), judged by hue, so petals, leaves and skin stay.
3. **Props**: studio shots on white or plain grey. `S.prop()` adds a colour key (saturated or dark = object) on
   top of Vision's mask, so parts Vision drops (a saucer) come back and white specks go. A PNG that is already
   cut out (transparent background) is used as is. Avoid low-res, grainy or flash-lit snapshots (they look
   cheap at 1:1) and things with see-through holes. Wikimedia throttles big originals (HTTP 429): find_media
   fetches its standard thumbnails instead.
4. **A photo inside a device** (digicam, phone, laptop): measure the 4 screen corners with `scripts/grid.py`
   (whole photo, then a fine grid around each corner) and warp the photo in at prep time with `S.device()`
   (rounded corners + a faint glass sheen). Never fake a screen with a CSS box.
5. **QA on magenta**: `prep.py` writes `build/qa/cutouts.jpg` and 1:1 edge crops. Fix there, not in the layout.
6. **Layout**: `build/carousel.html`: a 5400×1350 stage, every element absolutely placed with
   `at(el, {x, y, w, r})`. Grounds with `ground(n, src)`, cut-outs `cut(src, 'obj'|'person'|'sticker')`,
   `bubble(text, 'in'|'out')`, `tiles('WEEK', {x, y})`, `loc('place')`, `booth(src)`, `emoji('✨', size)`.
   Open it with `?guides=1` (or `render.py --guides`) to see the seams and slide 1's safe zone.
7. **Render**: `scripts/render.py <project>` → 2× screenshot, sliced into `out/NN.png` (2160×2700 masters),
   `out/NN.jpg` (1080×1350, q95, sRGB) and `out/panorama.jpg`, plus 1:1 crops around every cut-out in
   `build/zoom/`. It refuses to write out/ if an image is missing or a slide shows no ground, and warns about
   empty seams, slide-1 text outside the safe zone, flat edges left on canvas, a sliver of a cut-out poking
   across a seam, and a seam cutting through a word.

## Fixes for what the magenta sheet shows
| You see | Do |
|---|---|
| Purple/see-through hair on magenta | the hair zone reaches too low for that photo: `hair_until=0.15` (fraction of their height) |
| A blurry horizontal band across hair, a hat or leaves | the hand-over row cuts through it: keep `hair_until='auto'`, or set it to the forehead/jaw row |
| Wall / sky colour in gaps (between leaves, fingers, curls) | `backdrop=True` (coloured plain backdrops only; it refuses white, grey and busy ones) |
| A bag or held object missing from a person | leave `fill_gate` off (it drops what only the instance mask sees) |
| Pale outline on a prop shot on white | `choke=2`, then `fringe=2` |
| Ragged rim along a shadow / floor | `key=None` (Vision only), or `drop=(x0, y0, x1, y1)` over the shadow |
| Wobbly outline on a camera, phone, cup | `smooth=2` |
| A strap or cable ending in a straight cut | a `drop=` box starting exactly at the object's edge (measure with grid.py) |
| A second object or a hand in the cut-out | `keep=`/`drop=` boxes, or `instances=[1]` (see `cutouts/<folder>-<name>.inst-N.png`) |
| A hand that touches something | Leave it; hide it behind an object or a sticker in the layout |
| Grainy or soft product shot | find a sharper photo (it looks cheap at 1:1); `denoise=3` only as a last resort |
| A sky or ground with a cast (lavender, blue) | `S.photo(..., warmth=0.03)`; a harsh surface texture: `S.surface(..., blur=1.4, contrast=0.85)` |
| Glow around a subject *in a photo* (backlit hair, rim light) | Not a cut-out problem, but it reads like one at 1:1: pick another photo for that frame |

## Checks before posting
- No face split by a seam (that includes a face on the camera screen or in the Photo Booth window); slide 1
  text inside x 86–994; a sticker's text splits between two words, never through a letter.
- Every person cut-out's flat edge is off-canvas or hidden behind an object.
- No coloured halo or leftover background on any cut-out (zoom the 2× PNG at 1:1).
- No slide on flat grey and no big empty corner; no broken-image icons; nothing poking a few px into the next
  slide (a shoulder, a sticker's edge): cross a seam properly or not at all.
- 3–4 text items, spelled right; emoji render as Apple emoji.
- Credits for CC BY / BY-SA props in the caption (`scripts/credits.py`).
- A blind reviewer with no context looked at the slides and said PASS (see SKILL.md).
