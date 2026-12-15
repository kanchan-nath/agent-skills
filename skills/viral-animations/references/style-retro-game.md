# Style 2: Retro Game

A cutscene from an early-2000s open-world video game on a 2004 home console. Very low-polygon models with angular, faceted shapes, blocky mitten fists with the fingers merged, faces painted on as low-resolution textures, stiff, slightly robotic animation with flapping lip movement, blurry textures, flat lighting with almost no shadows, a warm orange-yellow haze and light distance fog.

The joke is the contrast: a tiny family moment played with the full drama of an old crime-game cutscene. Viewers who grew up on those games feel it instantly.

**Never name a game, a studio or a console brand in any prompt.** Describe the look (the words above). It works just as well, and named games get refused or copied.

---

## The story

1. **One family rule everybody in that culture already knows.** Never break the spaghetti. Never let the guest pay. Never refuse grandma's second plate. Never leave without a third cup of tea. No setup needed: the viewer already lives by it.
2. **Someone breaks it,** best of all the guest (often the user, as the friend visiting). It can also be a family member, as long as the whole family reacts.
3. **The family reacts like it's a murder or an action-movie showdown:** slow motion, gasps, a church bell, police sirens, a western standoff, a fight montage. The smaller the crime, the bigger the drama.
4. **The ending is warm or a twist:** grandpa sneaks him a plate on the steps; the quiet one pays while everyone fights and the family stuffs cash in his pockets.

Rules:
- **30 seconds, 6–8 beats of 3–5 seconds,** with "a new shot every 2 to 3 seconds" in the style line. Max 3 actions per beat.
- **4–6 lines, word for word, under 9 words each.** One of the first lines sets the rule up or starts the trouble ("Don't touch the bill. Trust me."), and the last line pays it off ("Told you. Never touch the bill.").
- **3–5 characters:** the guest, the friend who warns them, the grandparent, one or two more. All original, never real or famous people. Give each one a big, readable identity (hair shape, one bright color, one big prop): small details vanish in this low-res look.
- **Numbers and words are spoken, never shown** (the score, the price, the name on a card). The video can't write readable text, and the subtitles carry it.
- **Accents and details make it cultural:** voices with "a natural [Italian] accent", the food, the objects (a glass turntable, red lanterns, a wooden spoon), the music in the edit (tarantella, opera, war drums).
- **Laugh with the family, not at the culture.** The joke is the rule and the overreaction; everyone in the story is loved by the end. Accents are natural, never "funny" or exaggerated, and nobody is mocked for how they talk, look or eat.
- **Nobody gets hurt: it's a game.** Faints, chases and standoffs are fine; blood and real violence are not.

Ideas that work (offer 4 different ones when the user didn't pick a culture):

| Culture | The rule | The drama |
|---|---|---|
| Italian | never break the spaghetti | slow-mo tragedy, church bell, "Ketchup?", police sirens |
| Chinese | the fight over the bill | western standoff, kung-fu fight over the folder, grandma slides her card like a hockey puck |
| Indian | anything under 100% is a failure | you congratulate your friend on his 98% at dinner; his dad: "Where are the other two?" and dinner becomes a courtroom, the family as the jury |
| British | "after you", "no, after you" at the door | a polite standoff that lasts until night |
| Moroccan / Arab | you can't leave without more tea | a prison-escape movie, the mom keeps pouring |
| Mexican / Latin | grandma's "you're too skinny" plate | a heist movie to escape with an empty plate |
| Greek | dancing at the wedding is mandatory | an action chase between the tables |

---

## The pictures: the style references that come with this skill

Asking an image model for the old-game look from text alone gives you photos of real people ("realistic video game character render" = a photo). The fix: attach one of these finished pictures as a **style reference** and say "in exactly the same style, don't copy his face". It works in one step.

| File (in `assets/`) | What it is | Attach it for |
|---|---|---|
| `retro-style-man.jpg` | a young man's character sheet in the look (red bomber jacket) | any new character |
| `retro-style-grandma.jpg` | a grandmother's character sheet in the look | women and older characters (either one works for anyone) |
| `retro-style-place.jpg` | a kitchen in the look, with the orange haze | every place |

In the kit, copy the files the prompts use into the kit folder and name them in the "attach" line.

### 1. An invented character (one step)

**GPT Image 2.5 Sunburst · 16:9 · attach `retro-style-man.jpg` (or `retro-style-grandma.jpg`)**

```
A character sheet of a new, original video game character: [Name], [age, origin and personality in one phrase]. [Hair], [facial hair or none], [glasses or "no glasses"], [every piece of clothing with its color], [shoes] and [one prop]. Draw them in exactly the same early-2000s video game style as the attached character sheet: the same very low-polygon model with angular, faceted shapes, blocky mitten-like fists, a simple head with the face painted on as a low-resolution texture, very low-resolution blurry textures and flat lighting. Do not copy the attached [man's/woman's] face, hair or clothes. Three panels side by side: head-and-shoulders close-up facing the camera, full body front view, full body side view facing right. Plain light-grey background. No text, labels or logos.
```

Write "no glasses" and "clean-shaven" when they don't have them: otherwise the model copies them from the user's sheet.

### 2. The user from their photo (2 steps)

**Step A · GPT Image 2.5 Flare · 16:9 (a sheet, not the 3:4 full body of the Animated Movie style) · attach their photo**

```
A character sheet of the person in the attached photo, turned into a 3D video game character. Keep his identity recognizable: the same face shape, [skin tone], [eye color] eyes, [eyebrows], [facial hair], and [hair: color, texture, length, shape]. [Glasses or accessories, described precisely.] He wears [top], [bottom] and [shoes], with no logos or text anywhere.

Style: a 3D computer-game character model rendered in real time in a game engine, like a story cutscene from an older console game. Clearly computer graphics, not a photograph: smooth, slightly waxy skin with simplified texture, hair built from chunky, clumped polygon strands, slightly glassy eyes, simplified fabric folds.

Three panels side by side, left to right:
Panel 1: head-and-shoulders close-up facing the camera, friendly half-smile.
Panel 2: full body, front view, relaxed standing pose, arms at his sides.
Panel 3: full body, side view facing right, same pose and scale as panel 2.

Identical design in every panel. Plain light-grey background, soft even lighting, thin gaps between the panels. No text, labels or logos.
```

**Step B · GPT Image 2.5 Sunburst · 16:9 · attach the result of Step A first, then `retro-style-man.jpg`**

```
Re-render the character sheet in the first image in exactly the same early-2000s video game style as the second image. Keep the first image's three panels, the poses and the person's identity: [hair shape and color], [glasses], [facial hair], [every piece of clothing]. Only change the rendering: a very low-polygon model with angular, faceted shapes, blocky mitten-like hands with the fingers merged together, a simple head with the face painted on as a low-resolution texture, very low-resolution blurry textures and flat vertex lighting with almost no shadows, exactly like the [man/woman] in the second image. [He/She] must look like [he/she] belongs in the same video game as the character in the second image. Do not copy the second character's face, hair or clothes. Plain light-grey background. No text, labels or logos.
```

For a woman, attach `retro-style-grandma.jpg` as the second image and write "woman" / "she" (either reference works for anyone; the closer one is a little safer).

A sheet made straight from a real photo stays photo-ish; Step B is what pulls it into the game.

**If Step B still looks too modern,** walk it back in time with one more Sunburst pass, attaching the latest result:

```
Re-render this exact character sheet as a character from an early-2000s open-world video game on a 2004 home console. A very low-polygon model with angular, faceted shapes, blocky mitten-like hands with the fingers merged together, a simple head with the face painted on as a low-resolution texture and little expression, very low-resolution blurry textures, flat vertex lighting with almost no shading and no shadows. It must look like a screenshot from a 2004 video game, not a modern game, not an animated movie and not a photo. Keep the same person: [hair], [glasses], [facial hair], [every piece of clothing], with the same three panels, poses and layout. Plain light-grey background. No text, labels or logos.
```

### 3. A place (one step)

**GPT Image 2.5 Sunburst · 16:9 · attach `retro-style-place.jpg`**

```
A wide establishing shot of [the place] at [time of day], drawn in exactly the same early-2000s video game style as the attached kitchen: very low-polygon geometry with angular, faceted shapes, very low-resolution blurry textures, flat vertex lighting and a warm hazy color filter. Do not copy the kitchen itself. In the middle: [...]. On the left: [...]. On the right: [...]. At the back: [doors and windows with their starting state]. [Every object the story uses.] No people. No readable text, no signs and no logos anywhere.
```

### 4. A real place from photos (one step)

**GPT Image 2.5 Sunburst · 16:9 · attach 1–2 photos of the place first, then `retro-style-place.jpg` last**

```
Recreate the real [room] in the first [two] images as a location in exactly the same early-2000s video game style as the last image: very low-polygon geometry with angular, faceted shapes, very low-resolution blurry textures, flat vertex lighting and a warm orange-yellow hazy color filter. Keep the real layout, furniture and colors: [list everything visible, with colors]. Do not copy anything from the last image except its style. A wide establishing shot, no people. Remove every logo and brand mark and all readable text, including on [posters, devices, packaging]. No readable text, no signs and no logos anywhere.
```

---

## The video template (Seedance 2.5, ONE prompt, ONE clip)

**Video → Create video → Seedance 2.5 · 30s · 16:9 · Audio on · 480p test, then 1080p or 4K**

```
A cutscene from an early-2000s open-world video game on a 2004 home console, 16:9, 30 seconds. Very low-polygon character models with angular, faceted shapes, blocky mitten hands, simple faces painted on as low-resolution textures with limited expression, stiff, slightly robotic game animation and simple flapping lip movement, very low-resolution blurry textures, flat vertex lighting with almost no shadows, a warm orange-yellow hazy color filter and light distance fog. It must look like an old 2004 game cutscene, not a modern game and not an animated movie: no cartoon proportions, no big eyes, no soft lighting and no depth of field. A family comedy that plays [the rule being broken] like [a tragedy / an epic action-movie showdown], with slow motion and dramatic camera moves[, then ends warm]. A new shot every 2 to 3 seconds.

CAST AND PLACES
[Name] = @[Name]. [Who they are in one phrase]. Keep his face, [hair], [glasses], [facial hair] and [every piece of clothing] exactly as in his reference in every shot. Voice: [age, mood][, with a/an [culture] accent].
... one line per sheet, in the same order as the references ...
The [place] = @[Place]. Keep [the key objects] exactly as in its reference. [Starting state: "The front door begins fully closed."]
[Extra in text only: "Nonno: Marco's grandfather, a thin man in his eighties with realistic proportions, a thick white mustache, a grey flat cap and a brown cardigan. He looks nothing like the others. Voice: soft, gravelly old Italian man." / "The waiter: a young man in a plain white shirt and black vest. He doesn't speak."]

SHOTS
0-4s: [Time of day], [place]. [Shot size]: [action]. [Name], [how]: "[line]"
4-7s: [Close-up of the crime, spelled out physically].
7-12s: Slow-motion reaction montage, three quick cuts: [cut 1]; [cut 2]; [cut 3].
... 6 to 8 beats of 3 to 5 seconds, to 30s ...

SOUND
[Real sounds per beat: a loud, echoing crack; a muffled slow-motion hush; a distant church bell; police sirens; a single beep, then dead silence]. Only [names] speak, exactly the lines written above. No background music.

RULES
No subtitles, no captions, no on-screen text, no readable signs, no readable labels or numbers, and no logos or brand names anywhere. Everyone's outfit stays the same in every shot. [Who is unique: "Jad is the only one with curly hair and glasses."] [Props: "Nonna keeps her wooden spoon."] Nobody gets hurt: it's a game.
```

### Video tips
- The game look comes from the style line AND the sheets. Keep both, word for word.
- Write the drama like a film: "western-standoff close-ups of eyes", "slow motion: they lunge across the table", "low shot at floor level". Seedance shoots it like a cutscene.
- Spell out the crime so it can't go wrong: "holds the long spaghetti bundle with both hands and snaps it in half over the pot of clear boiling water (not the sauce)".
- Sirens and police lights outside the window are the funniest overreaction: "outside the window, police sirens wail and blue lights flash across the walls".
- Ask for "no subtitles" in the video: you burn your own in the edit, so they're spelled right and timed right (see `finishing.md`).

## What goes wrong (and the fix)

| Problem | Fix |
|---|---|
| The sheets come out as photos of real people | Never write "realistic video game character render". Attach a style reference and say "in exactly the same early-2000s video game style". |
| The sheet from the user's photo looks too modern or too photo | Run Step B, then the walk-back pass. |
| The video looks like a polished animated movie | The style line is missing "not a modern game and not an animated movie: no cartoon proportions, no big eyes, no soft lighting". Put it back, word for word. |
| A new character copies the style reference's face or glasses | "Do not copy the attached man's face, hair or clothes" + write "no glasses", "clean-shaven". |
| An extra gets someone's face | Describe extras so they look nothing like anyone referenced, and say so. |
| A readable label, price or card number appears | "the bottles have no labels", "no readable numbers on the bill or the card" in the RULES. If the number is the joke, a character says it. |
| The last beat is crowded and half of it is missing | Max 3 actions per beat. Cut the room changes (fans, lights) first: Seedance ignores them most. |
