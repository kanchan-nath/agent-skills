# Block Family engine: reference (template/ = the 30 s family-reacts format)

Projects made with `RS new <name> --format family` hold this engine and two finished demo films: `src/films/car.js` (bedroom at night, the better-looking one: copy its look) and `src/films/pizza.js` (kitchen, daytime). Preview: `RS preview <project> --film car --shots all`; labs: `--lab kitchen`, `--lab bedroom`.

## The engine
- `src/films/<id>.js` — a film. `add(id, start, note, (W, lt, t) => ({ cam, look, cap, blur, like, flash, key, mb }))`;
  `S.set = 'bedroom' | 'kitchen'` (or per shot `set`). `look` = { focus, aper, exposure, sat, contrast, warm, sharp } — the night
  look is `exposure 0.92, sat 1.32, contrast 0.35`. `key` = camera-side key light strength (faces must read). `mb` = sub-frames
  of motion blur (fast-forward, whips).
  `put(W, id, pose, t)` poses an avatar with blink + breathing. Helpers: `peekY(W,id,eyeY)` (eyes peeking over the counter),
  `talk(t, at)` (mouth flap), `hold(obj, hand, pos, rot)`, `cam(pos, look, fov)`, `LOOK(focusDist, aperture)`.
  `S.pre(W, t)` runs before every shot (prop continuity, e.g. the box granny dragged stays dragged).
- **Avatar pose** (`src/chars/avatar.js`): `{ x, z, y, ry, lean, tilt, twist, hop, squash, head:[rx,ry,rz], armL/armR:[rx (+ = forward/up), rz (+ = out), twist],
  stretchL/stretchR (cartoon arm stretch), legL/legR, face:{ expr, look:[x,y], blink, talk }, tint:[css, amount], visible }`.
  Avatars face +Z; their left is +X. `hand('R')` = attach point. `height`, `dims` give sizes in studs.
- **Faces** (`src/chars/face.js`, Roblox-animator eyes like the 3 AM short: oval whites, coloured iris + pupil + shine, dark
  upper-lid line; expressions as in `style/04-faces.jpg`): neutral talk happy grin smug sideeye shocked scared crying angry
  disgusted lick sick love cool closed yawn whistle chew pout sneaky. Per character `iris`, `brow`; girls get lashes + blush,
  mom red lips, dad the beard. Heads are round Roblox cylinders (`headN` 2.35); skin is glossy plastic, clothes are `fabric()`.
- **Cast** (`src/chars/cast.js`): `lilbro` (yellow, orange backwards cap, mint star tee, has `shades`), `lilsis` (pigtails,
  pink heart hoodie), `mom` (bun, coral daisy cardigan), `dad` (yellow, beard, square glasses, green polo, socks + sandals),
  `granny` (white curls, gold glasses, purple floral cardigan, `cane`). BIG BRO is on the model sheet but not built yet.
- **Sets**: `kitchen.js` (day: island at the origin, counter top y = 3.2, window wall z = −14, oven `W.setOven(open, glow)`) and
  `bedroom.js` (night, `W.bedroom`: window wall z = −11 with a car whose headlights sweep in `setHeadlights(u, on)`, closet doors
  `setCloset(open)`, bedroom door `setDoor(open, hall)` + `doorHandle`, ceiling light `setRoomLight(on)`, bunk bed, gaming desk +
  red chair, and `junk` — 46 items with `mess` / `closet` / `heap` poses, `poseJunk(fn)` for any in-between).
- **Props** (`src/props/props.js`): `W.box` (open pizza box, lid folded flat), `W.slice` (`userData.shine` = lick shine),
  `W.pizza` (whole pizza), `W.sparkles` (`userData.update(t, on, spread)`).
- **Captions** (`src/overlay.js`, Montserrat 800 white + soft shadow like the winners): `cap: { title, speaker, line, red, at,
  word: { text, at, x, y, rot, dur }, timer: secs, timerAt, ff: 'x10' }` — title at the top every frame, speaker + line pop under
  it (below however many title lines), `word` = comic burst, `timer` = red digital countdown, `ff` = fast-forward badge.
  `like: lt` draws the end card, `blur: 22` blurs the frame under it.
- **Sound** (`data/sound_<film>.json`, mixed by `RS sound` / `RS render`): sections `sneaky` (pizzicato + bassoon + marimba,
  minor), `frantic` (fast pizzicato galop), `tense` (low drone, `root`), `cool` (e-piano, sub, soft kick/snare), `happy` (major
  marimba, `root`), `choir` (heavenly "aah", `notes`), plus `ducks`. Cue names: dun dundundun twinkle slide_up slide_down whistle
  slap boing creak scrape whoosh slurp blip_down scratch boom chomp gulp ding horn confetti trombone clatter pop engine car_door
  heartbeat crash switch steps tape. Every sound gets a 25 ms tail fade (no clicks). No hats, no glitch noise.

## Reference sheets (style/)
`01-style-sheet` (cast, palette, light, captions, rules) · `02/03-model-sheet` (kids / grown-ups, 4 views + parts) · `04-faces` · `05-the-house` (6 rooms) · `06-props` · `07-format-rules` (the 30-second storyboard + rules). They lock the look. Only the kitchen and lil bro's bedroom are built; for another room copy the closest set, follow `style/05-the-house.jpg`, keep furniture heights in studs (adult ≈ 5 studs tall), and light it like the bedroom: low ambient, one coloured main light (moon/sun), warm practicals, a camera-side key. BIG BRO is on the model sheet but not built yet.
