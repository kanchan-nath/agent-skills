# Finding the real material

For every phrase ask: **what real thing is this about, and where does its own picture live?** Literal pictures
for names, products and claims (always the real one). Metaphors for actions and feelings ("hunt for pictures" → a
library card catalogue; "cut every frame" → a film splicer; "hours" → clock faces; "talking" → speaker cones).

| the line is about… | get it from | how |
|---|---|---|
| an object, a place, history | Wikimedia Commons (PD / CC0 / CC BY / CC BY-SA) | `find_media.py "<thing>" <project> --kind image` → LOOK at the sheet → `--get` |
| space, earth, science | NASA Image Library (public domain) | `--kind image --src nasa` |
| something moving (a reel, a record, a clock, sand) | Mixkit stock video (free, commercial OK) | `--kind video --src mixkit` (tag pages: one or two words) |
| old film footage | archive.org (Prelinger etc., mostly PD; check each item) | `--kind video --src archive` |
| a product, a model, a price, docs | the product's own page | `capture.mjs` jobs (`{"name","url","w","h","dsf":2,"wait"}`), then crop the 2–6 lines that matter |
| a company / product name | its real logo | simple-icons (`cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/<slug>.svg`) or its press kit; never redraw one |
| a person | only if they ARE the subject of the line | their own press photo / Commons; never a random person as filler |

## Traps
- **Wikimedia throttles bursts** (HTTP 429 on upload.wikimedia.org). `find_media.py` uses a descriptive user agent,
  backs off, and fetches standard-size renditions; still, fetch only what you'll use, one at a time.
- **Look at every capture** (pages behind consent walls or Cloudflare come back as plausible blanks). Crop away
  emoji rows: no emojis on screen, ever.
- **Mixkit**: some items have no 1080p file (`--get` falls back to 720p); skip the first second of clips that open
  on a hand.
- **Small originals** (< 1200 px) upscale soft: use them small (a card in a collage), or behind a halftone.
- Every `--get` writes a line in `SOURCES.md`; `credits.py` turns the CC BY / BY-SA ones that made it into a
  slide into the caption credit.

## How much
~8–10 pictures per 10 s slide (Editor V1 changes the picture every 0.6–1.5 s), of which ≥ 1 moving clip, plus a
shape-matched set of 4–5 for any strobe. A five-slide carousel ≈ 25–35 stills + 5–8 clips. Reuse a treated picture
across slides as a callback (the cover microphone returns on the last slide).
