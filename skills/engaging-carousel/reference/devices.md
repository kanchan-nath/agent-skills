# The devices (components/ec_devices.py)

Editor V1's device library, measured frame by frame off three Metro Media House reels, re-set for a 1080×1350
slide. **Pick the device from what the narrator SAYS.** Every device writes its own sound cues; never cue by hand
except `sfx()` for a punch or a slam.

```python
import os, sys; sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *
V = Words('../../data/01.words.json')        # V.t('cut,') onset · V.e('post.') end · V.span('All', 'prompt.') · V.t('every', n=2)
c = Comp(10.0)
...
c.write('index.html'); c.write_cues('cues.json')
```
`Words` matches the exact spelling first ("one." = the sentence end), then letters only. Use `n=` or `after=` for
repeated words. Snap every time with `fr()`.

| device | use it when the line… | what it does (measured in the refs) |
|---|---|---|
| `still(c, t0, t1, src, z, push=1.06)` | names a thing | a treated real photo, edge to edge, slow linear push; returns `(clip_id, img_id)` for punches/filters |
| `tile_reveal(c, t, src, z, seed=)` | opens a beat / swaps a world | thirds grid, each pane white for 1 frame then the picture, 1 pane/frame, **a click per pane**. Put `still(…src…)` under it from `t` |
| `broll(c, t0, t1, clip, z, rate=, focus_in=, punches=[(t, scale)])` | the thing moves (a reel, a record, a clock) | a real clip, steady 4–8 %/s zoom, defocus-in, hard punch-ins on words |
| `pop_collage(c, t0, t1, cards, z)` | counts things ("every picture") | real 4:5 cards landing one by one on black, a white box 1 frame before each, a click each |
| `strobe(c, t0, t1, srcs, z, step_frames=3)` | one abstract word ("talking", "hours") | SHAPE-MATCHED images (all round, all clocks) 2–3 frames each, a hopping square, a click each |
| `frames(c, t, [glitch frames], z)` | a hard turn, "cut", "broke" | 3–4 frame datamosh (treat.py `glitch_frames`), glitch sound |
| `neg_flash(c, t, [ids])` | into a new ground | 1 negative frame + 1 overexposed frame |
| `white_flash(c, t)` | the beat slams in | 1 white frame |
| `wall3d(c, t0, t1, tiles, z)` | "everywhere", "found online", "everyone" | a perspective plane of real cards, the camera sweeping, SILENT (no whoosh) |
| `paper_card(c, t0, t1, src, z, above=, below=)` | quotes one source | a small real card on grey-vignetted paper, the words in ink above/below |
| `focus_card(c, t0, t1, src, z, mark=(x,y,w,h,t))` | shows a page / a post / docs | rack focus 12 frames, an optional highlighter on the line said |
| `prompt_box(c, t0, t1, prompt, z, lines=[(txt, t)])` | "one prompt" / a command | a rebuilt terminal with the REAL prompt typing, optional real output rows (one click each) |
| `typewriter(c, t0, t1, lines, z)` | quotes text, a list, a script | text typing on black, block cursor, scanline flicker |
| `waveform(c, t0, t1, peaks, z, audio_dur=)` | "the voice", "this sound" | the real waveform of the slide's own voice, played part in red, playhead in sync |
| `count_up(c, t0, t1, v0, v1, z, fmt='{} min')` | a number | red Didone digits counting to the real value, a tick per step |
| `svg_mark` / `img_mark` | names a company / product | the REAL logo, blurred in like a keyword (`color='#D97757'` keeps a brand colour) |
| `keyword(c, t0, t1, text, z, kind=)` | the one word of the line | `key` white sans · `title` chrome italic serif (names) · `shock` red Didone caps (1–2 per carousel) · `mega` |
| `captions(c, groups, y=)` | always | small white words in fixed slots, each on its onset; group mode `'serif'` (stressed phrase) or `'big'` (key word) |
| `black(c, t0, t1)` | "nothing", "not hours", a pause | the black ground; pull the bed down with `c.bed()` |
| `finish(c, t0, t1, grid=True)` | over every image beat | thirds grid + vignette |
| `sound_on(c, t0, t1)` | slide 1 only | the SOUND ON pill top-left (feeds autoplay muted) |
| `swipe_cue(c, t0, t1)` | the tail of slides 1–4 | "SWIPE" + a bar drawing + the chevron nudging, a soft click |
| `c.bed(t0, t1, db, fade)` | a punchline (−70), a black card (−6) | bed automation: CUT, don't duck |
| `sfx(c, t, role, gain)` | a punch, a slam | roles: tick · click · click_soft · swish · glitch · riser · subtone · subboom · impact · hit · outro |

## Layer order
ground image / clip (z 1) → tile panes (2) → glitch frames (3) → display word (40) → captions (60) → chrome (70) →
finish grid + vignette (80) → flashes (90).

## Layout on a 4:5 slide
- Captions: centre (y 50 %) by default; move them (`y='73%'`…`'84%'`) when a card or box fills the centre.
- Keep text ≥ 86 px from the sides (the 3:4 profile-grid crop), away from the top-right counter and the
  bottom-right sound icon (≈ 120 px), and never under the swipe cue (bottom 150–200 px of the tail).
- Frame 0 of every slide is what people see right after the swipe: no blur-in, no blank tile frame, a picture and a
  word already there (`prompt_box(…, blur_in=False)`, captions from 0.0).
- Long text cards (pages, docs): crop to the 2–6 lines that matter; at 900–1000 px wide the page text must stay ≥ 28 px.
