---
name: roblox-shorts
description: "Roblox Shorts v2. Make vertical 9:16 Roblox-style animated shorts on this computer, 100% in code, $0 per video: (1) IN THIS TOWN narrated stories (60-100 s, 'in this town, every lie makes you shrink'): a kid narrates, one-word captions, a whole 3D town (fair, backyard, school, park, car lot, town hall), classic blocky avatars, a seagull, scale gags, local Kokoro voice (or ElevenLabs with the user's key), synthesized music + cartoon sound effects. (2) BLOCK FAMILY 30 s family-reacts shorts ('WHEN THERE'S ONE SLICE OF PIZZA LEFT'): title on top, speaker tags, a mansion kitchen / bedroom, no voice. The characters, town, house and props are already built; never generate video. Use whenever someone asks for a Roblox video, Roblox short, Roblox story, Roblox animation, an 'In this town...' story, a family-reacts 'When...' short, or pastes a story (e.g. from ChatGPT) and says 'make me a video'."
version: 2
---

# Roblox Shorts v2

Two formats, one engine (three.js in a web page -> headless Chrome or Edge, frame by frame -> ffmpeg). Everything runs on
this computer. No AI video, no paid API, no credits. The voice is Kokoro (free, local) unless the user gives an ElevenLabs key.

| format | what | example in this skill |
|---|---|---|
| **In This Town** (story) | 60-100 s narrated story. "In this town, every lie makes you shrink." A kid narrates in first person; one word on screen at a time; the gimmick is shown with scale gags in a 3D town. | `town/` = the engine + the finished film "One Small Lie" (98 s, 77 shots) |
| **Block Family** (30 s) | "WHEN ..." family-reacts short: title burned in at the top, `DAD:` `GRANNY:` speaker tags, a twist on the last beat, like-heart end card. No voice. | `template/` = the engine + "car" (bedroom at night, the better one) and "pizza" (kitchen) |

Credits: the "In This Town" story format was popularised by **Flashloop Twins**; the 30 s family-reacts format by **Offline Hearts**.
We copy the FORMAT only. Never copy their scripts, stories, shots or characters: every video gets a new story and our own cast.

`RS` below means: `node <this skill folder>/scripts/roblox.mjs` (for example `node ~/.claude/skills/roblox-shorts/scripts/roblox.mjs`;
on Windows PowerShell `node $env:USERPROFILE\.claude\skills\roblox-shorts\scripts\roblox.mjs`; in Antigravity the skill may live in
`~/.gemini/config/skills/roblox-shorts`). It is ONE Node script and works the same on Windows, macOS and Linux. Never use bash
scripts, `cd ... &&` chains or `VAR=x cmd` for this skill: call `RS` with arguments.

## Guardrails (always follow them, every video)
1. **Never generate video. Don't generate images either.** The cast, the town, the house and the props are already built in
   code (`town/sheets/cast.jpg`, `town/sheets/town.jpg`, `style/*.jpg` show them). Only if the user wants a NEW character or place:
   they make ONE image in ChatGPT (or any image tool) from the prompt in "New characters" below, and you BUILD it in code from it.
2. **One project per video**: `RS new <name> --format town|family`. Work only inside `~/roblox-shorts/<name>/`. Never edit the
   skill folder itself.
3. **Preview after EVERY step and fix before moving on.** After every block of shots you write or change: `RS check` then
   `RS preview` (a contact sheet JPG), OPEN the image and look at every frame with the checklist below. If one thing is wrong,
   fix it and preview again. Never write the whole film and render blind: that is how characters end up inside the ground.
4. **Timing comes from the voice.** Shot starts use the narration's line/word times (`st(i)`, `wt(i,'word')`, `sfxAt(i)`),
   never typed seconds. A cut every 1-2 s; every shot moves a little; close-ups for every reaction.
5. **One intake message, then work.** Ask the format + story question once (with defaults). Show the plan once and ask
   "Build it?". After that, solve problems yourself; don't stop to ask about details.
6. Keep the Roblox logo, the Robux "R$" icon and real avatar-shop items out of frame. Our characters are our own designs.
7. $0 by default. ElevenLabs only when the user gives their own API key (see Voice). Never print or save the key anywhere
   except `~/.roblox-shorts/elevenlabs_key.txt`.
8. Read what every command prints. "ERROR", "SCENE ERRORS", "MISSING" or a red error frame means stop and fix the cause.

### Preview checklist (look at EVERY frame of every contact sheet)
- **Feet on the ground**: each avatar stands ON something: y = 0 on the ground, the table top on a table, the pie filling in a
  pie. No sinking (legs cut off by the ground or a table), no floating (a gap between the feet and their shadow).
- **Faces visible**: nothing between the camera and the face (table edges, hair, props, another head); the face turned toward
  the camera; the head not cut by the frame edge; the caption (about 80% down) not covering a face.
- **Nothing inside anything**: no avatar half inside a wall, fence, table, car or another avatar; no camera behind a wall or
  fence (you would see the inside of the wall or the back of the fence).
- **The joke reads in one frame**: the tiny kid next to a giant known object; the right prop in frame; a wide establishing
  shot for each new place.
- **No error frames** (a dark red frame with a shot id and a message) and no black frames.
- **Continuity**: props keep their state (smashed stays smashed), clothes and sizes match the story so far.

## Commands
| command | what it does |
|---|---|
| `RS setup` | once: private Python in `~/.roblox-shorts` (numpy, scipy, soundfile, kokoro-onnx) + the free Kokoro voice model (~330 MB). Prints `READY`. |
| `RS doctor` | what's installed and what's missing |
| `RS selftest` | voices a test line + renders the first 30 s of One Small Lie with sound; prints `SELFTEST PASSED` and the MP4 path |
| `RS new <name> --format town` | new In This Town project in `~/roblox-shorts/<name>` (a copy of One Small Lie to build from) |
| `RS new <name> --format family` | new Block Family project (a copy of the car + pizza shorts) |
| `RS voice <project> [--engine elevenlabs]` | script.json -> `data/narration.wav` + `data/lines.json` + `data/words.json` |
| `RS sound <project>` | music + foley from `tools/sound_<film>.py` (town) or `data/sound_<film>.json` (family) |
| `RS check <project> [--shots A1,A2]` | renders frames of every shot: errors + ms per frame. Prints `CHECK OK` |
| `RS preview <project> --shots A1,A2,A3` | contact sheet of those shots (`--per 2` = 2 frames each). Also `--from 10 --to 20 --every 0.5`, `--times 1.2,3.4`, `--shots all`, `--lab town|cast|props|kitchen|bedroom`. Prints `PREVIEW <jpg>` |
| `RS frames <project> --times 12.3` | full-size frames in `review/frames/` (zoom in on a problem) |
| `RS render <project> [--draft] [--from s --to s]` | sound + final mix + the 1080x1920 30 fps MP4 in `renders/`; prints loudness and a contact sheet |
| `RS inspect <file.mp4>` | duration, loudness, a contact sheet of the finished MP4 |
| `RS serve <project>` | opens a player at http://127.0.0.1:8191 (scrub, play with sound, jump between shots) |

All commands take `--film <id>` (default: the one in the project's `roblox.json`). `<project>` is a name in `~/roblox-shorts`
or a folder path. In Windows PowerShell put lists in quotes: `--shots "A1,A2,A3"`.

## Step 0: setup (once per computer)
`RS setup` until it prints `READY` (it lists what's missing with the free install command for this computer: Node.js 22+,
Google Chrome or Microsoft Edge, ffmpeg, Python 3.10-3.13). Then `RS selftest` until `SELFTEST PASSED`; open the MP4 it names.

## Step 1: intake (ONE message)
Ask, with your defaults filled in:
1. Format: **In This Town story** (default; 60-100 s, narrated) or **Block Family 30 s** (no voice)?
2. The story: paste one (for example from ChatGPT) or give a topic and I write it. For In This Town: what's the town's rule?
   ("every lie makes you shrink", "every compliment makes you float", "every time you yawn you turn into a cat"...)
3. Voice: free Kokoro (default) or ElevenLabs (needs their API key).

## In This Town: the workflow
**A. The story (script.json).** If the user pasted a story, adapt it; if not, write one. Shape that works:
- Hook (0-5 s): a flash-forward of the craziest moment ("I told my dad one tiny lie, and ended up so small a seagull flew me across town.").
- The rule by ~8 s: "See, in my town, every X makes you Y." Then 2-4 world-building gags, ONE shot each, each funnier
  (the mayor the size of a jellybean, car salesmen drive toy cars, my brother said he finished his homework... nobody's seen him since).
- The incident ("Don't. Touch. It.") -> the kid breaks the rule 3+ times, each time worse (smaller, smaller, smaller) ->
  the low point -> the turn (the truth) -> the payoff -> a twist on the very last line.
- 40-55 lines, one sentence each, short words, first person, past tense. 70-100 s of voice. Dialogue lines go to the
  characters' own voices. Put `"sfx": "zip"` (or splat, smash, whoosh, boing) on the line the effect happens after.
- Cast the story with OUR characters and places (show the user a small table: their character -> our cast id, their place ->
  our town location). Available: kid `max`, dad `pa`, judge `judge`, teen brother `tommy`, `mayor`, `salesman`, 8 townsfolk,
  a seagull; the Block Family `lilbro`, `lilsis`, `mom`, `dad`, `granny`; the fair, backyard + giant pumpkin, street, school,
  park + pond, car lot, town hall + podium, MISSING poster, the family kitchen and bedroom. Change the story to fit what
  exists rather than building new things; build new things only when the story needs them (see "New characters").
`script.json` format (see `town/script.json`):
```json
{ "title": "ONE SMALL LIE",
  "voices": { "N": {"voice": "am_puck", "speed": 1.12, "who": "Max (narrator)"}, "D": {"voice": "am_fenrir", "speed": 1.0, "who": "Dad"} },
  "lines": [ {"v": "N", "text": "I told my dad one tiny lie...", "gap": 0.2},
             {"v": "D", "text": "Did you break my pumpkin?", "gap": 0.1, "sfx": "zip", "sfx_len": 0.45} ] }
```
Kokoro voices: am_puck am_liam am_michael am_fenrir am_adam am_eric am_echo am_onyx (US male) · af_heart af_bella af_nicole
af_sarah af_sky af_nova af_jessica (US female) · bm_george bm_lewis bm_daniel bm_fable (UK male) · bf_emma bf_alice bf_lily
bf_isabella (UK female). A kid narrator: am_puck at speed 1.08-1.12.
Show the script + the cast table on one screen. Ask "Build it?".

**B. Project + voice.** `RS new <name> --format town`, write `~/roblox-shorts/<name>/script.json`, then `RS voice <project>`.
Listen to `data/narration.wav` (or open the project with `RS serve`). Wrong pronunciation -> respell the word in script.json and voice again.

**C. The film, in blocks.** Read `town/ENGINE.md` (in the skill folder, also copied into the project) and `src/films/lie.js`.
Create `src/films/<id>.js` by copying lie.js (keep its helpers: `put`, `putMax`, `show`, `poof`, `orbit`, `cam`, `LOOK`,
`shadow`, the size keys) and replace the shots. Register it in `src/shots.js` (`FILMS`) and set `"film": "<id>"` in `roblox.json`.
Write the film in blocks of 6-12 shots (hook, rule + gags, incident, each lie, the trip, the climax, the ending). After EACH block:
`RS check <project> --shots H1,H2,...` -> `RS preview <project> --shots H1,H2,... --per 2` -> open the JPG -> checklist -> fix -> next block.
Start every new place with `RS preview <project> --lab town` to see the anchors' lab views; copy a lab camera that already looks good.
Scale gags: make the small thing small with `put(..., s)` (scale around the feet) and keep the camera at ITS eye level (low
camera, `near: 0.01`), with a giant known object beside it.

**D. Sound.** Copy `tools/sound_lie.py` to `tools/sound_<id>.py`: music `sections` cut on line starts (sneaky for mischief,
happy, tense for trouble, frantic for chases, choir for the reveal) and foley `cues` on actions (zip on shrink, grow on
grow, whoosh, splat, smash, gasp, cheer). `RS sound <project>`.

**E. Render + check.** `RS render <project> --draft` (half size, quick) -> `RS inspect` its MP4 -> open the sheet. Then
`RS render <project>`. Loudness must read about -14 LUFS, peak below -1 dBFS. Look at the final contact sheet frame by frame.
Copy the MP4 to the user's Desktop (or where they asked) and open it for them.

**F. Publish sheet** (`renders/publish.md`): 3 titles (the hook as a question or a promise, under 60 characters), a 1-2 line
description, 3-5 hashtags (#roblox #robloxanimation #story are the user's call), the thumbnail frame (the funniest scale gag,
time code), and the list of shots with times.

## Block Family 30 s: the workflow
1. **Idea**: "WHEN ..." something almost every kid has lived AND one frame can show (`reference/format.md` has the rules and
   20 ideas). 3-5 family members, ONE room, lines of 6 words or fewer, twist on the last beat, like-heart end card.
2. **Beat table**: `time · speaker · line · action · face · sound`. Show it, ask "Build it?".
3. `RS new <name> --format family`. Write `src/films/<id>.js` starting from `src/films/car.js` (the better one), register it in
   `src/shots.js`, put `"film": "<id>"` in `roblox.json`, write `data/sound_<id>.json` (copy `data/sound_car.json`).
4. Preview after every 3-4 shots (`RS preview <project> --shots B1,B2,B3 --per 2`), checklist, fix.
5. `RS render <project>` (900 frames, 30 s) -> `RS inspect` -> publish sheet (`example/publish_car.md` is the model: titles
   start with the caption, + #roblox #robloxanimation, first frame = thumbnail).
Engine notes for this format (cast `lilbro lilsis mom dad granny`, kitchen + bedroom sets, captions `cap: { title, speaker,
line, word, timer, ff }`, `like`, sound sections + cue names): `reference/family-engine.md`.

## Voice
- **Kokoro** (default): free, offline, good. `RS voice <project>`.
- **ElevenLabs** (better, costs the user's own ElevenLabs credits): when the user gives a key, save it as ONE line in
  `~/.roblox-shorts/elevenlabs_key.txt` (Windows: `%USERPROFILE%\.roblox-shorts\elevenlabs_key.txt`); never in the project,
  script or chat. Optionally pick voices in the ElevenLabs Voice Library and put each id in script.json as `"eleven": "<voice_id>"`
  next to `"voice"`. Then `RS voice <project> --engine elevenlabs`. Without ids it uses premade voices by gender/accent.
  Errors: 401 = wrong key, 402/quota = out of credits, 404 = that voice id is not in their account.
- Word times for the captions are measured from each line's audio. If a caption is early/late, fix `data/words.json` by hand.

## New characters or places (only when the story needs them)
Ask the user to make ONE image in ChatGPT (or any image tool), attaching `town/sheets/cast.jpg` as the style reference:
"A character turnaround sheet in exactly the style of the attached image: classic blocky R6 Roblox-style avatar, matte
plastic, beige skin, simple cartoon face decal (big white eyes, black pupils, thick brows). Character: <who, clothes, hair,
colours>. Front, side, back views + 6 face expressions, plain white background, no logos, no text except the name."
Then build it in code: copy the closest avatar in `src/chars/cast2.js` (same `Avatar` class, change colours, hair, clothes,
face style), add it to the returned `avatars`, and check it with `RS preview <project> --lab cast` until it matches the image.
A new place: add it far from the others in `src/sets/town.js` (or a new set file like `kitchen.js`), add lab cameras, and check
with `--lab town`. Keep it simple, low-poly, pastel, soft daylight, like `town/sheets/town.jpg`.

## Speed and limits
- A 100 s story renders in about 1-3 minutes on a recent Mac or a PC with a graphics card; laptops without one (software WebGL)
  can take 10-20 minutes: use `--draft` while working and `--workers 2` if the computer struggles.
- Disk: about 1 GB for the tools; each project is small; MP4s ~1 MB per second. Delete `renders/*_draft.mp4` when done.
- Lessons from the builds are in `NOTES.md`: read it before the first video, add to it after.
