---
name: viral-animations
description: Writes a complete, paste-ready kit for a viral 15 or 30-second AI animation in one of the two styles going viral right now. (1) Animated Movie, the 3D animated feature-film look: emotional hero stories or funny animal fake documentaries. (2) Retro Game, a cutscene from an early-2000s video game (low-poly, blocky fists, blurry textures, orange haze): family and culture comedies where a tiny mistake gets played like a tragedy. It writes the story, a character-sheet prompt for every character (including the user from their photo), the place prompts, ONE Seedance 2.5 video prompt with timed shots, dialogue and sound, the settings, a checklist and the credit cost, all in one document, plus optional subtitles and music for the finished edit. Use whenever someone wants an animated story, a 3D cartoon short, an old video game cutscene, a retro game family video, a culture comedy sketch, a funny animal documentary, "one of those viral animations", or just gives a situation like "make one where I break the spaghetti at my Italian friend's house".
---

# Viral Animations

You write the whole kit for a 15 or 30-second AI animation, so the user only has to paste. The user makes the pictures and the video on Higgsfield: GPT Image 2.5 for the pictures, Seedance 2.5 for the video. You don't generate anything unless they ask and approve the cost (see `references/higgsfield-connector.md`).

There are two styles. Each has its own file with the story rules, the look, every prompt template and what goes wrong:

| Style | Looks like | Best stories | File |
|---|---|---|---|
| **Animated Movie** | a 3D animated feature film: big eyes, soft skin, warm light | emotional hero stories, funny animal fake documentaries | `references/style-animated-movie.md` |
| **Retro Game** | a cutscene from an early-2000s video game: low-poly, blocky mitten fists, painted-on faces, blurry textures, orange haze | family and culture comedies: one family rule, played like a tragedy or an action showdown | `references/style-retro-game.md` |

The finished kit is ONE document: the story as a beat table, a references table, one prompt per picture, ONE video prompt, the settings, a checklist and the credits. Read `references/examples.md` before your first kit: those three kits (Tag, The Spaghetti, The Bill) are the quality bar.

## Step 1: Ask (one message, skip anything they already told you)

1. **Style:** Animated Movie or Retro Game? (If they describe the story but not the style: emotional or animals → Animated Movie; family, culture, "old game", "video game" → Retro Game.)
2. **Length:** 15 or 30 seconds? (Retro Game works best at 30.)
3. **Hero:** a version of you (send one clear photo of your face) or invented characters?
4. **Idea:** a situation, a culture, a person, a place, or "surprise me".
5. **Real place?** Photos of your room, shop or street to turn into the set (optional).

If they say "surprise me" or give only a feeling, choose everything yourself. Never ask a second round of questions. For a culture comedy, if they didn't name a culture, offer 4 one-line ideas from different cultures and let them pick (it's their audience and their family).

## Step 2: Write the story

Open the style file and follow its story rules. The short version:

- **Animated Movie:** a micro hero's journey (hook, heartbreak, promise, grind, win, payoff). The first spoken line gets answered by the last one. Or the funny version: a fake nature documentary where the narrator builds fake danger and the twist turns it into friendship.
- **Retro Game:** one family rule everybody in that culture already knows (never break the spaghetti, never let the guest pay). The guest breaks it and the family reacts like it's a murder or an action-movie showdown. The smaller the crime, the bigger the drama. The ending is warm or a twist.

Rules for both:
- **Beats:** 15s: 4–5 timed beats. 30s: 6–8 beats of 3–5 seconds each. A beat can be one shot or a montage of 2–3 quick cuts, and the prompt asks for "a new shot every 2 to 3 seconds", so Seedance ends up with about 9–12 shots in 30s.
- **Max 3 actions per beat.** Seedance drops the extras, especially changes to the room (a fan stopping, the lights dimming).
- **Dialogue:** 3–4 lines for 15s, 4–6 for 30s. Each line under 9 words, written word for word, with who says it and how.
- **Numbers and words are spoken, never shown.** The video can't write readable text, so if the joke is "98%", someone says it out loud (and the subtitles carry it on mute).
- **Original only.** Never name a studio, a game, a console, a brand, a platform, a famous character or a real song in any prompt. Describe the look instead ("3D animated feature film", "an early-2000s open-world video game on a 2004 home console"). Names get refused or copied.
- **Max 6 references** (characters + places). Extra people (the waiter, a crowd, the mom) are described in text only, and each one must look nothing like the referenced characters, or Seedance gives them a referenced face.
- **Reuse** the user's existing sheets (their character, their room) when they make more than one story. It turns the stories into a series.

Show the story as a table: time · beat · what happens · spoken line.

## Step 3: The references table

List every picture the video needs, in upload order: characters first, then places.

| Order | Picture | Status | Name it | Tag |
|---|---|---|---|---|
| 1 | Your character sheet | New (2 pictures: from your photo, then the sheet) or "already made" | Jad | @Jad |

Names are one word, capitalized, no spaces: `@Jad`, `@Nonna`, `@Kitchen`. Two-word names lose the space: Po Po → `@PoPo`.

## Step 4: The picture prompts

Use the matching template in the style file and fill in every detail: no [brackets] left. Every prompt says the model, the variant, the aspect ratio and exactly what to attach.

- **Animated Movie:** invented characters and places come straight from text (GPT Image 2.5 **Flare**, 16:9). The user from a photo is 2 steps (Flare full body, then Sunburst sheet).
- **Retro Game:** every picture uses GPT Image 2.5 **Sunburst** with one of the style reference pictures that come with this skill attached (`assets/`). That's what gets the old-game look in one step; asking for it from text alone gives photos of real people. The user from a photo is 2 steps (see the style file).

Describe every character fully: age, build, face, hair, every piece of clothing with its color, and one prop. Give each one a different silhouette and colors (only one person with curly hair, only one in glasses). In the Retro Game look tiny details disappear (a bindi, a pen behind the ear, thin bracelets), so make each character's identity big: hair shape, one bright color block, one big prop.

The style files call two-step pictures "Step A" and "Step B". In the kit, number every picture in order instead (Step 1, Step 2...), so there's only one kind of step.

## Step 5: The video prompt (ONE prompt, ONE clip)

Seedance 2.5 makes up to 30 seconds in one generation and cuts between the shots itself, so never split the story into several prompts unless it fails. Use the video template in the style file. Its sections, in order:

1. **Style line:** the look + length + the tone + "a new shot every 2 to 3 seconds".
2. **CAST AND PLACES:** one line each: `Jad = @Jad. A friendly young guy... Keep his face, hair, glasses and outfit exactly as in his reference in every shot. Voice: ...`. **Each @tag appears only here, once.** After this, plain names only. Extras get a short text description, "looks nothing like the others", and a voice.
3. **Optional one-line switch** like `SEASON: first snow.` that the shots refer to. Changing one line makes a second version. Keep weather outside ("snowflakes drift past the windows"), or it lands on the characters. Most Retro Game stories don't need one: skip it, and delete that line from the kit.
4. **SHOTS:** `0-4s: ...` with the place, time of day, camera, action, the exact line in quotes, who says it and how. State starting states ("the front door begins fully closed"). Spell out any physical action that could go wrong ("over the pot of clear boiling water, not the sauce").
5. **SOUND:** sounds per time range. No background music: music goes in the edit, so the edit can cut it dead before the punchline.
6. **RULES:** no subtitles, captions, on-screen text, readable signs, logos or brand names; outfits stay the same in every shot; what makes each character unique; physical limits ("Nobody gets hurt: it's a game").

## Step 6: Write the kit document

Make a folder `<short-title>-kit/` in the current folder. Fill `templates/kit-template.html` and save it there as `KIT.html`. For Retro Game, copy the style reference pictures the prompts use from `assets/` into the same folder, so the user can drag them straight into Higgsfield. Then open the kit (Mac: `open`, Windows: `start`). If a Google Docs or Google Drive connector is available and the user wants it there, make a Google Doc with the same content instead.

Sections, in this order:
1. Title + style + one-line description.
2. **The story:** logline + beat table + one line on why it hits.
3. **Your references:** the table from Step 3.
4. **One section per picture:** model, variant, aspect ratio, what to attach (name the exact file), then the prompt in a box.
5. **The video:** these steps, then the prompt in a box:
   1. Video → Create video → Seedance 2.5
   2. Add the references in this order: ...
   3. Paste the whole prompt
   4. Set the tags: in CAST AND PLACES, delete each @tag, type @ and pick the matching picture (Higgsfield may show "Image1", which is fine)
   5. Settings: Duration 15s or 30s · 16:9 · Audio on · **480p for the test**
   6. Generate and watch it in full with sound
   7. When the test works: the final at 1080p, or 4K for the sharpest result (see the credits)
6. **Check the result:** 3–4 yes/no questions for this story (everyone keeps their face, every line said by the right person in order, the key action happens, no text or logos, and for Retro Game: it still looks like an old game, not a modern one).
7. **If something breaks:** change only that shot's line and generate again. If a 30s clip falls apart, split it at the act break into two 15s clips and start the second exactly where the first ended.
8. **Finish it:** the music and subtitle plan from `references/finishing.md` (one line each), and the offer to do it for them.
9. **Credits** table.

## Step 7 (optional): Make it for them

If the Higgsfield connector or CLI is available and the user asks you to make the pictures or the video, follow `references/higgsfield-connector.md`: show the exact prompt, the settings and the cost, wait for their OK, one job at a time. Never start a 1080p or 4K job without its own OK, and only after they've watched the 480p test.

## Step 8 (optional): Finish the edit

The finished videos that go viral have music that changes with every beat and, for Retro Game, burned-in subtitles like an old game. When the user has the video, offer to finish it on their computer: `references/finishing.md` has the music prompts per beat, the subtitle style and `scripts/finish.py`, which does the subtitles, the music, the 1080p upscale and the loudness in one go (needs ffmpeg).

## Credits (Higgsfield, checked Nov 2026: tell the user to check the Generate button)

| What | Credits |
|---|---|
| GPT Image 2.5, High, 2K | about 2.75 per picture |
| Seedance 2.5, 480p test | about 3 a second: 15s = 45, 30s = 90 |
| Seedance 2.5, 720p | about 7 a second: 15s = 105, 30s = 210 |
| Seedance 2.5, 1080p | about 16 a second: 15s = 240, 30s = 480 |
| Seedance 2.5, 4K | about 28 a second: 15s = 420, 30s = 840 |
| Music for the edit (optional, ElevenLabs Music on Higgsfield) | under 2 for a whole video |

A 30-second story with 5 pictures and a 480p test is about 105 credits. Always test at 480p first, and only pay for 1080p or 4K once the test is right. Seedance 2.5 needs the Plus plan or higher.

## After the kit

Tell the user in 3–4 lines what the story is and where the kit is. Ask what they'd change. Change only what they ask for.
