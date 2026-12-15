# Silver Noir — 3D documentary style sheet

Board: `style-sheet.jpg` (made with GPT Image 2.5 in Higgsfield; pass it as an image reference to keep new boards or cast
references on-style). Finished films in this look: `example/rockefeller/` and `example/morgan-1907/`.

The look is a rule, not a filter: a black-and-white world, exactly one ink, serif type, weather. Never blue night, amber
lamp light, colour fields, sans-serif titles or handwriting.

## The look
- **A black-and-white world.** Every scene is graded to silver monochrome in the engine (`engine.js` GRADE_FS): deep inky
  blacks, silver highlights, ACES shoulder, gentle S-curve. Practical lights (lamps, windows, refinery lights, the
  projector) burn **silver-white, never warm**.
- **ONE ink per film.** The only colour that survives the grade is the film's ink (default crimson `#C8102E`). It marks
  only what the narrator says: a ring around a word on a record, a thread between two people, a band on nine barrels,
  a pin on a map, the rule under a title, a number. Nothing else in the world may be saturated red (archive scans are
  converted to black and white on import).
- **2.39:1 picture inside 16:9** (138 px bars). Titles live inside the picture, never on the bars.
- **Type:** Playfair Display (OFL) caps with wide tracking for names and big words (`JOHN D. ROCKEFELLER`, `BILLIONAIRE`,
  `TITAN`, `90%`), Playfair Italic for places and captions (`Richford, New York`, `Ida M. Tarbell — McClure's, 1902–1904`).
  Bodoni Moda is bundled but its hairlines vanish under depth of field at 1080p — use Playfair for anything under ~80 px.
- **Atmosphere in every frame:** rain, snow or dust always moving; haze cards; volumetric beams; wet floors with real
  mirror reflections; anamorphic horizontal streaks on lights; film grain; vignette.
- **Depth:** every frame has foreground (soft), subject (sharp), background (type, haze). DOF is computed from the real
  depth buffer (`look.focus` = distance to the subject, `look.aperture` 10–60).
- **Camera:** slow and expensive — linear pushes from frame one, slides, 3–5° orbits, a rack focus, a crane down. Never a
  shake or a snap zoom. Hard cuts on the beat (just before the next sentence); one dissolve into the last scene.

## Palette
| role | hex |
|---|---|
| silver black (page, voids) | `#0A0A0B` |
| graphite (sets, steel) | `#3A3D40` |
| platinum (highlights) | `#C9CCCF` |
| ivory (type) | `#F2EEE6` |
| **one ink** (default) | **`#C8102E` crimson** |

A different film may choose a different single ink (emerald, cobalt, gold…) — change `INK_HEX` in `engine.js` and
the redness test in GRADE_FS (it keeps hue ≈ the ink), never add a second one.

## Set library (see `reference/sets.md`)
Night yard in rain with a back-lit cast silhouette · museum vitrine with a real cut-out photo · light table with real
records and grease-pencil ink · objects that count (barrels, coins) with ink bands · magic-lantern projection of a real
cartoon/print on a plaster wall · evidence case with pinned photos and an ink thread · boardroom under one swinging lamp ·
a record that splits into N tiles and re-forms as a portrait · a giant word that crumbles to dust leaving one object ·
a real period map on a desk with a pin and an italic place name · a house in snow with one lit window + end title on black.

## NEVER
- A second colour, amber/gold/sepia/blue tints, warm practical lights.
- A generated picture pretending to be a real photo or document. Real people, documents and places come from archives
  (`tools/archive.py`, free licences only, logged in `archive/SOURCES.md`). Generated images are allowed only as
  references for 3D cast models and for the style board.
- Two scenes in a row in the same set-up; a person frozen while nothing moves; an empty black frame; a fade in from black.
- Words that the narrator does not say (names, numbers, places only). Nothing touches the voice.
