# NOTES: lessons from the builds (read before every video, add yours after)

## Looks
- Reference sheets made with an image model looked like generic rounded toys until real frames of the format were used as
  image references and the prompt said "Roblox Studio render of Roblox avatars". Keep our own characters/outfits, keep logos out.
- Block Family look that works: round cylinder heads, drawn eyes with coloured irises + eyelids, glossy plastic skin + fabric
  clothes, night lighting (low ambient, blue moon, warm lamp, LED practicals, camera-side key), grade exposure 0.92 / sat 1.32 /
  contrast 0.35 / sharpen, wide-lens close-ups + dutch angles + foreground objects, Montserrat 800 white captions with shadow.
- In This Town look: bright pastel daylight, soft shadows, matte plastic (roughness 0.45-0.6, clearcoat <= 0.3), classic blocky
  R6 avatars with black-pupil faces, low-poly town, shallow depth of field on close-ups.
- Bright lights + bloom = haze: keep the bloom threshold high (1.6-2.6) and light intensities modest.

## Building
- Custom head geometry must be wound outward (inside-out heads hide the face decal). Hair caps stop above the brows.
- An open pizza-box lid stands like a wall: fold it flat. Short avatars' shoulders sit below a 3.2-stud counter: raise the
  arm (rx >= 118) or the arm goes into the counter.
- Deterministic textures and motion only (no Math.random, no Date): 4 render workers must draw identical frames.
- 9:16 frames are only about +-13 degrees wide at fov 40: two-shots go over-the-shoulder.
- Keep cameras inside fences and walls. The poof is ground-centred and sized for a 4-stud kid: scale it with the kid.
- Tiny-kid shots: camera at the kid's eye level, `near: 0.01`, a giant known object in frame, focusShadow ~5-6 so the tiny
  feet get a crisp contact shadow (that's what makes them look ON the ground and not floating).

## Sound
- Every synthesized sound gets a 25 ms tail fade (no clicks). No hi-hats, no glitch noise, no samey grooves.
- Pad and trim the final mix to the narration length (an early version ended 4 s early and -shortest cut the video):
  the CLI's final mix does this.

## Rendering
- A 98 s, 2,954-frame story renders in ~75-125 s on an Apple Silicon Mac with 4 workers.
- The renderer removes its browser temp profiles when it exits; if a run is killed, delete leftover `op-chrome-*` folders
  in the temp folder.
