# Writing the story

A carousel is swiped, not played. Each slide must work on its own (it loops until the swipe) AND pull the next
swipe. So: **one beat per slide, one idea per sentence, the last words of a slide open a question the next slide
answers.**

## The five beats (default) — a brand origin story
| slide | beat | job | the reference carousel (Nintendo) |
|---|---|---|---|
| 01 | hook | the surprising fact, in the first words | "Nintendo is one hundred and thirty seven years old. For most of that time, it never made a video game." |
| 02 | origin | where, when, who, what — concrete | "It began in eighteen eighty-nine in Kyoto. Fusajiro Yamauchi made hanafuda, Japanese playing cards." |
| 03 | struggle / turn | what went wrong, what changed | "In the sixties, Hiroshi Yamauchi tried everything. A taxi company. Instant rice. All failed. Then came toys." |
| 04 | breakthrough | the person and the thing that worked | "Engineer Gunpei Yokoi built the Ultra Hand toy. In nineteen eighty, his Game and Watch put games in your pocket." |
| 05 | payoff + CTA | the callback and the ask | "A year later, Donkey Kong gave us Mario. And Nintendo still makes playing cards. Follow for more brand stories." |

Good subjects: a brand's surprising origin, how a famous product was invented, a company's near-death and comeback,
a local business telling its own story (with its own photos). The story is always about the SUBJECT, never about the
tool that made the carousel. A callback in the last slide (the playing cards) closes the loop.

## Length
- **14–20 words a slide.** Kokoro at speed 1.0 says ~2.7 words/s → 6.5–7.5 s of voice in a 10 s slide, leaving a
  2.5–3 s tail for the landing image and the swipe cue. `voice.py` flags a slide that leaves less than 1.2 s.
- A one-word sentence ("Wait." / "Hours,") is a beat on its own: the picture and the bed can do something on it.

## Writing for the ear (and for the picture)
- Short sentences; every sentence is a cut point. Lists of three ("every picture, every cut, every click") give the
  edit a pop collage / three reveals for free.
- **Concrete nouns** — each one is a picture you can find: a card catalogue, a film splicer, a record shop, a mixing
  desk, a stopwatch. Abstract words ("efficiency", "workflow") have no picture; rewrite them.
- Numbers as they are said ("twenty minutes", "nineteen sixty-four"); the screen shows them as digits.
- Name the real thing (the company, the person, the product) — it earns its real logo, page or record on screen.
- Every name, date and number is checked against a source and written into `story.json → "facts"` with the URL.
  Drop a claim the sources dispute (Nintendo's "love hotels" are reported widely, but its own 1962 filings show no
  evidence: left out).

## True, always
- Every claim must be true, checked against a source (the product's own page, the paper, the data). Wrong → cut it.
- **A number about the carousel itself** ("made in twenty minutes") is measured: `timer.py --claim N` just before
  voicing that slide (minutes so far + ~3, rounded up), `timer.py --final` at the end; if the real total passed the
  claim, re-voice and re-render that slide. Never say a time you did not measure.
- "Free", "open source", "on a laptop" — only if they are literally true for this run (Kokoro is Apache-2.0 and runs
  locally; the track is the creator's own; the pictures are from public sources).
