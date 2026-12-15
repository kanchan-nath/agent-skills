# Viral Animations

Claude writes the whole kit for a viral 15 or 30-second AI animation in one of the two styles going viral right now. You only paste.

**Style 1 · Animated Movie:** the 3D animated feature-film look. Emotional hero stories ("I want the old one!") or funny animal fake documentaries (a killer whale that just wants to play tag).

**Style 2 · Retro Game:** a cutscene from an early-2000s video game, with low-poly characters, blocky fists, painted-on faces and the orange haze. Family and culture comedies: you snap the spaghetti in half at your Italian friend's house, and the family reacts like it's a murder.

You say something like "make me a retro game one where I break the spaghetti at my Italian friend's house" (attach a photo of your face) or "animated movie, funny, animals, surprise me". You get one document with:

- the story, beat by beat, with every line of dialogue
- a prompt for every character sheet, including you from your photo
- a prompt for every place, including your real room from photos
- ONE video prompt for Seedance 2.5 with every shot, line, voice and sound
- the exact settings, a checklist and the credit cost
- for Retro Game: the style reference pictures to attach, so the old-game look works in one step

You make the pictures and the video on Higgsfield: GPT Image 2.5 for the pictures, Seedance 2.5 for the video (Plus plan or higher). Then send Claude the take and say "finish it": it adds music per beat, the subtitles and the right sound level, on your computer.

## Install

**Claude Code (or OpenCode):** paste the INSTALL PROMPT into it. It finds the zip and installs the skill in `~/.claude/skills/viral-animations/`.

**Claude app (claude.ai, desktop):** Settings → Capabilities → Skills → upload the zip. (The "finish it" step needs Claude Code, because it runs ffmpeg on your computer.)

## Use

1. Start a new session.
2. Say what you want (style, idea, "starring me" + your photo), or just: `make me a viral animation, surprise me`.
3. Open the kit and go top to bottom: pictures first, then the video.
4. Test the video at 480p (90 credits for 30s). Make the final at 1080p or 4K only when the test is right.
5. Optional: give Claude the finished take and say `finish it`.

## What's inside

- `SKILL.md`: the steps Claude follows.
- `references/style-animated-movie.md` and `references/style-retro-game.md`: the story rules, the look, every prompt template and what goes wrong, per style.
- `references/examples.md`: three real kits (Tag, The Spaghetti, The Bill) as the quality bar.
- `references/finishing.md` + `scripts/finish.py`: music cues, subtitles and sound level in one run (needs ffmpeg).
- `references/higgsfield-connector.md`: if you have the Higgsfield connector, Claude can make it all for you, showing you the cost before every job.
- `assets/`: the Retro Game style reference pictures.
- `templates/kit-template.html`: the document it fills in, with copy buttons.

## Honest limits

- The skill writes; it doesn't make pictures or videos by itself unless you have the Higgsfield connector and say yes to the cost.
- Credits (Nov 2026): about 2.75 per picture; Seedance 2.5 30s is about 90 at 480p, 480 at 1080p, 840 at 4K. Prices change, so check the Generate button.
- Sometimes a shot comes out wrong. Change only that shot's line and generate again.
