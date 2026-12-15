# Set library — start every scene from one of these (`sets/*.js`), then adapt

Each module exports `async build(E, def)` and returns `{ scene, camera, look, update(t, u), lookAt(t), overlay? }`.
`t` = film time, `u` = time since the scene started. Word times: `E.cue('word', approxSeconds)`. Sound: `E.sfx(t, type)`.

| file | set | real material | moves / ink |
|---|---|---|---|
| `s01_yard.js` | night yard in heavy rain: riveted tanks with rims, refinery columns + bulbs, wet floor (mirror + puddles), back light through haze | Meshy cast (silhouette from behind) | linear push from frame one; NAME rises between the tanks (masked by the figure), ink rule draws under it |
| `s02_vitrine.js` | dark gallery, tall glass case on a black base, spot + beam, two empty cases behind | real full-length photo cut out (`archive.py cut`) | 5° orbit + push; a word etched on the front glass, ink rule |
| `s03_lighttable.js` | glowing light table in a black room | real certificate + prints | low 25° slide; grease-pencil ink ring on a word; small prints slide under the big one on "one / by / one" |
| `s04_barrels.js` | N objects in a row under one hanging lamp, wet concrete | — | dolly along the row; ink bands paint onto k of N on the number word; big % in the haze |
| `s05_projector.js` | magic lantern in a dark room, plaster wall, dust in the beam | real cartoon/print projected (SpotLight.map, exact ray mapping for the ink) | travel along the beam; ink traces a shape, rings a detail |
| `s06_evidence.js` | records pinned in a glass case | real portraits + records | rack focus A → B; ink thread (tube) from pin to pin; italic caption overlay |
| `s07_boardroom.js` | very long table, one lamp that swings on a word, a portrait on the wall | Meshy cast far end, primitive silhouette near, real portrait | table-height dolly |
| `s08_split.js` | black haze void | real record → N tiles → real portrait (front/back UV per tile) | split on the word, drift, number in ink, flip and re-form bigger |
| `s09_titan.js` | a giant word standing on a wet floor | — | letters crumble into dust sampled from the glyph pixels; one coin spins and settles; camera cranes down |
| `s10_map.js` | real period map on a dark desk, low raking lamp | real map (uv of the place measured on a grid overlay) | low flight; ink pin drops, ink ring, italic place + year facing the camera |
| `s11_farmhouse.js` | night, falling snow, plank house, one lit window, fence, bare trees | — | slow push to the window; flare on "lamp", bloom on "light", fade, end title on black (overlay) |

Engine pieces (`src/engine.js`): `makeCamera(mm)`, `camPath(cam, keys, u, ease)`, `wetFloor`, `rain`, `flakes` (snow/dust),
`beam`, `glow`, `hazeCard`, `paper` (curled record), `textPlane` (reveal + fade), `inkRibbon` + `handEllipse`, `rimify`,
`nightEnv`, `loadCast` + `fitCast` (feet on the floor, darkened, rim), `overlay()` (pixel-space layer drawn after the grade).
Kit (`src/scenes/kit.js`): `tank`, `barrel`, `derrick`, `steel`, `rivetBump`, `grime`, `woodPlanks`, `plaster`.

Lessons from the first film (keep them):
- Never write `smoothstep(edge0 > edge1, …)` in GLSL — Metal returns NaN and the pixel goes black (rain became dots).
- Physically-correct lights: a back spot of ~400, room spots 40–380, point lights 20–45. Thousands = white-out.
- A wall projection blows out on white paper margins → crop the scan's margins, keep the projector ≈230.
- Screen-locked captions must go in `overlay()`, or the depth of field blurs them.
- `capture.mjs` passes query flags only URL-encoded (fixed) — use `QS="&flag=1"` for debug switches.
- Light-table tops ≈0.55 and paper emissive ≈0.1, or the records burn white.

## Second film's sets (`sets/morgan-1907/`, THE PANIC OF 1907 — brief to export in 23 min, 39.5 cr)
`props.js` (library room night/dawn with shelves, table, chairs, fireplace, lamps/window; `key()` with crimson tassel;
`clock(R)` with crimson hands; `vaultDoor()`; `bookSpines()`) · `s01_wallst` (night street, columned bank, lamps, rain,
cast silhouette) · `s02_vault` · `s03_knickerbocker` (two prints, ink ring + ink line) · `s04_exchange` (projector + wall
clock) · `s05_coins` (N instanced coin stacks rising, big $ figure) · `s06_library` · `s07_door` (key turns on the word) ·
`s08_clock445` · `s09_panic` (word crumbles, key left) · `s10_vitrine` (half-length cut-out) · `s11_act` (document on
desk, ink ring) · `s12_dawn` (dawn room, crane to a prop, end title). Its BRIEF.md is the template for the one-message brief.
Lessons: ink on a curled paper needs z ≥ 0.02 or it hides under the curl; anything white near the lens (papers, clock
faces under a lamp) blooms into blobs — darken it or move it back; show a key from 45°, never head-on.
