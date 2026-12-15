# In This Town engine: reference

A project made with `node <skill>/scripts/roblox.mjs new <name> --format town` holds this engine plus the finished example film
`src/films/lie.js` ("One Small Lie", 98 s, 77 shots). Everything is three.js in a web page, rendered frame-exactly by headless
Chrome/Edge and encoded by ffmpeg. Read `lie.js` before writing a new film: copy its helpers and its shot patterns.

## Files
| file | what it is |
|---|---|
| `script.json` | the story: `title`, `voices` (who speaks with which voice), `lines` (one sentence each) |
| `data/narration.wav`, `data/lines.json`, `data/words.json` | made by `voice` from script.json: the audio, every line's start/end (+ `sfx_at`), every word's start/end |
| `src/films/<id>.js` | a film = a list of shots. Register it in `src/shots.js` (`FILMS = { lie: buildLie, <id>: build<Id> }`) and put `"film": "<id>"` in `roblox.json` |
| `src/sets/town.js` | the whole outdoor town (fair, backyard, street, school, park, car lot, town hall, poster) + sky, sun, soft shadows |
| `src/chars/cast2.js` | the In This Town cast (classic blocky R6 avatars, black-pupil faces) + the seagull |
| `src/chars/avatar.js`, `face.js` | the avatar rig and the face decals (shared with the Block Family cast in `cast.js`) |
| `src/props/props2.js` | story props (giant pumpkin that smashes, pies, spoon, jellybean, toy car, ribbon, cake, nightlight, seeds, crumbs, poof) |
| `src/sets/kitchen.js`, `bedroom.js`, `src/props/props.js`, `src/chars/cast.js` | the Block Family house + family (also usable here) |
| `src/captions.js` | one word at a time on the voice (Lilita One, white, dark edge), sound words (ZIP! SPLAT!) in yellow |
| `tools/vo.py` | the voice (Kokoro free / ElevenLabs optional) |
| `tools/sound_lie.py` | the example sound plan -> `data/sound_lie.json`; copy to `tools/sound_<id>.py` |
| `tools/mix.py` | synthesized music sections + cartoon foley (no samples) -> `data/music.wav`, `data/fx.wav` |
| `tools/capture.mjs` | the renderer (called by the CLI: preview, frames, check, render) |

## Units and rules
- Units are studs. Ground is y = 0. Avatars stand at their root (feet), face +Z; their left is +X.
  Kid (max) ~4.0 tall, adults 5.2-5.6. 1 stud ~ 35 cm: a door ~7, a car ~10 long, a house storey ~9.
- **Feet on the ground**: an avatar's `y` is the height of what it stands on: 0 on the ground, the table top on the table
  (`A.fair.table[1]`), the pie filling (`heroTop()` in lie.js) in a pie, the podium top (`A.townHall.podium[1]`).
  A scaled avatar (`put(..., s)`) is scaled around its feet, so `y` stays the surface height.
- Deterministic only: no `Math.random`, no `Date`. Use `hash()` from `src/core/util.js` (4 render workers must draw identical frames).
- Shot timing comes from the narration, never typed seconds: `st(i)` = start of line i, `wt(i, 'word')` = start of that word in
  line i, `sfxAt(i)` = the sound-effect slot after line i (lines are 0-based, as in script.json).
- 9:16 is narrow: at fov 40 the frame is only about +-13 degrees wide. Two people in one shot = over-the-shoulder, or
  one behind the other. Keep cameras INSIDE fences and walls (a camera behind a fence films the fence).

## A shot
```js
add('A3', wt(12, 'pumpkin'), 'Dad: did you break my pumpkin?', (W, lt, t) => {   // id, start, note, setup
  shadow(W, x, z, 8);                                     // re-centre soft shadows here (~6-10 close-ups, ~60-120 aerials)
  put(W, 'pa', { x, z, ry: 200, face: { expr: 'angry' } }, t);      // pose an avatar (mouth flaps on its own lines)
  putMax(W, { x: x2, z: z2, ry: 20, face: { expr: 'worried' } }, t); // max: size follows the story's size keys
  show(W, 'pumpkin', A.backyard.pumpkinSpot, 15);         // a prop at a position (+ y rotation, scale)
  const look = [x, 4.6, z], c = orbit(look, 20 - lt * 4, 6, 7 - lt * 0.4);   // every shot moves a little
  return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.005) };          // camera + depth of field
});
```
`lt` = seconds since the shot started, `t` = film time. Return `{ cam: { pos, look, fov, near, roll, shake }, look: { focus, aper,
exposure, sat, contrast, warm, sharp, vignette }, key, caps: { off, y }, flash, blur, mb }`. `S.pre(W, t)` runs before every shot
(prop continuity: the pumpkin stays smashed after the smash). `poof(W, at, scale, t, t0)` = the transformation burst.

## Avatar pose (`put` / `a.pose`)
`{ x, y, z, ry, lean, tilt, twist, hop, squash, head: [rx, ry, rz], armL / armR: [rx (+ = forward/up), rz (+ = out), twist],
legL / legR, face: { expr, look: [x, y], blink, talk }, visible }`.
Expressions: neutral talk happy grin smile smug sly sideeye shocked scared terrified worried crying angry shout disgusted
lick sick love cool closed yawn whistle chew pout sneaky.
Cast ids: `max` (kid, red backwards cap, yellow lightning tee), `pa` (dad, mustache, plaid + overalls; `pa.hatOn('head'|'hand'|false)`),
`judge` (white bun, round glasses, lavender cardigan), `tommy` (teen, messy black hair, green hoodie, braces), `mayor` (top hat,
MAYOR sash), `salesman` (orange check jacket; `salesman.thumb`), `crowd1`..`crowd8` (townsfolk). Block Family ids also exist:
`lilbro`, `lilsis`, `mom`, `dad`, `granny`. Seagull: `W.gull.pose({ x, y, z, ry, rx, rz, flap, beak, legs, visible })`, `W.gull.carry`.

## Town anchors (`W.town.A`)
`fair` { table, judgeSpot, heroPie, nextPie, pies[], crowd[] (standing spots facing the table), banner, arch, tents, center } ·
`backyard` { pumpkinSpot, door, batSpot, house, fence } · `street` { a, b } (a sidewalk run) · `school` { pos, front, sign } ·
`park` { pos, pond, playground } · `carLot` { pos, lane: [start, end], rows } · `townHall` { pos, podium (top surface), mic, front } ·
`poster` { pos, normal } (the MISSING poster) · `flight` (7 points for a flight over the town, height 20-44).
Look at them all: `node <skill>/scripts/roblox.mjs preview <project> --lab town` (16 lab cameras), `--lab cast`, `--lab props`.

## Props (`W.P.items`, shown with `show(W, name, pos, ry, scale)`)
`pumpkin` (~8 wide; `userData.smash(u)` 0..1 bursts it) · `bat`, `ball` · `pieHero`, `pieNext` (~2 wide on blue plates,
`userData.surfaceY`) · `spoon` (pie server) · `jellybean` · `toyCar` (for an avatar at scale 0.18, `userData.seat`) · `ribbon`
(MOST HONEST KID) · `cake` · `nightlight` (`userData.setOn(k)`) · `seeds` (on a head) · `crumbs` · `poof` (`userData.update(u)`).

## Sound (`tools/sound_<id>.py` -> `data/sound_<id>.json` -> `tools/mix.py`)
`sections`: `{ kind, start, end }` with kind `sneaky` (pizzicato, minor), `happy` (marimba, `root`), `tense` (low drone, `root`),
`cool` (e-piano groove), `frantic` (fast galop), `choir` (`notes`, `gain`). Cut sections on line starts.
`cues`: `{ t, name, gain, pan }`. Names: zip grow splat crack smash gasp cheer flap gull sparkle whoosh pop horn slap ding
twinkle slide_up slide_down boing confetti trombone boom chomp gulp crash steps creak scrape whistle dun dundundun switch.
The render mixes narration + music (ducked under the voice) + foley to -14 LUFS.
