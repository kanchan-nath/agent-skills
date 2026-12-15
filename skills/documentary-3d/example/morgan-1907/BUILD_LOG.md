# BUILD LOG — The Panic of 1907 (documentary-3d skill)

| time | stage |
|---|---|
| 11:24 | brief written, project scaffolded (new_film.sh) |
| 11:24 | narration written (14 lines) + voiced locally (Kokoro am_michael) + word clock (Whisper) |
| 11:36 | 7 public-domain records downloaded with licence checks (archive.py) |
| 11:37 | binding shot plan: 12 scenes on the word clock, facts checked (SHOTPLAN.md) |
| 11:37 | cast reference (GPT Image 2.5, job 55654f41, 1.5 cr) → Meshy 7 image-to-3D submitted (38 cr) |
| 11:42 | Meshy model back (job 18de4127); 12 scene files written on the skill's set library |
| 11:43 | first full pass rendered (review/pass1.jpg) |
| 11:44 | look-and-fix round 1: 9 problems fixed (review/BEFORE_fix_round_1.jpg → review/pass2.jpg) |
| 11:46 | look-and-fix round 2: vault, ink under curled paper, clock overexposure, dawn light (review/pass3–4) |
| 11:47 | final export: renders/morgan-1907-3d.mp4 (1725 frames, 57.5 s, 1080p, −20.8 LUFS) via render.sh in 92 s |

## Totals
- Brief to export: 11:24 → 11:47. Build stages above. (Rockefeller, the first film, took 40 min including a full change of style.)
- Higgsfield: **39.5 credits**: cast reference GPT Image 2.5 (job 55654f41, 1.5 cr) + Meshy 7 image-to-3D (job 18de4127, 38 cr). No re-rolls.
- Local, $0: narration (Kokoro), word clock (Whisper), score + sound design (procedural), 12 scenes (three.js), render (headless Chrome).
- Real archive: 7 public-domain records (archive/SOURCES.md): Knickerbocker Trust (LoC), the 1907 crowd on Wall Street, Steichen's Morgan, Morgan seated (LoC), NYSE (LoC), George F. Baker clipping, Federal Reserve Act p.1 (National Archives via DPLA).
- Look-and-fix: 2 rounds, 13 problems fixed — review/BEFORE_fix_round_1.jpg → review/pass2.jpg → review/pass3.jpg/pass4.jpg → review/morgan-1907-3d_sheet.jpg.

## What is still weak
- The library rooms read a little like a set (box chairs, flat shelves); the bankers are simple silhouettes.
- The vault interior is dark; the door close-up is mostly the key and the tassel.
- Two archive files were rate-limited and left out (Morgan in a top hat with friends, the 1907 "Bears on Wall Street" cartoon).
- The narrator is the free local voice (Kokoro); a real voice would lift it.
