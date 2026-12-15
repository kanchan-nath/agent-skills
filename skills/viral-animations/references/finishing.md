# Finishing the edit: music, subtitles, sound level

The raw Seedance take has voices and sound effects but no music (the prompt asks for none on purpose). The finished videos that go viral add two things:

1. **Music that changes with every beat**, and cuts to silence right before the punchline.
2. **Burned-in subtitles** for Retro Game (old games always had them, and most people watch on mute). For Animated Movie they're optional: use the small "film" style, or none.

`scripts/finish.py` does it all in one run: subtitles, music cues, the upscale to 1080p (or 4K), fades and the YouTube/TikTok sound level (-14 LUFS). It needs ffmpeg (Mac: `brew install ffmpeg`, Windows: `winget install ffmpeg`).

## 1. Plan the music cues (one short cue per beat)

Write the cues from the beat table. Each cue is 5–12 seconds, made for its beat. The rules:

- **Cut the music dead just before the punchline or the crime.** Silence is what makes the joke land (the tarantella stops a beat before the spaghetti cracks; the music drops out before "Who. Paid?").
- **Play the drama straight.** A tragic opera lament for snapped spaghetti, a western standoff for a restaurant bill. The more serious the music, the funnier the scene.
- **Leave silence under the biggest line**, then bring in a tender cue for the warm ending.
- Music sits 6–14 dB under the voices, and goes down another 5 dB while someone is talking (`duck_db`).

**Where to get it:** ElevenLabs Music on Higgsfield (Audio → Music, instrumental), any royalty-free library, or the user's own tracks. Never use a real song in a prompt or the edit unless the user owns the rights.

Music prompts that worked (each one is a separate short cue):

| Beat | Prompt |
|---|---|
| Cheerful setup (Italian) | Cheerful, bouncy Italian folk music: fast mandolin and accordion, a happy tarantella feel, sunny, light and playful. Instrumental, no vocals. |
| Slow-motion tragedy | An over-the-top tragic Italian opera lament: slow, sweeping, mournful strings and a deep solo cello, like the saddest moment of an opera, melodramatic and grand, building to one big tragic swell. Instrumental, no vocals, no choir. |
| Warm ending | Gentle, warm, tender Italian evening music: a slow solo mandolin with soft accordion, nostalgic and sweet, resolving on a final warm chord that rings out. Instrumental, no vocals. |
| Standoff | A tense western standoff: a lone, eerie whistle and a slow twangy electric guitar over a low drone, like the moment before a duel. Instrumental, no vocals. |
| Fight montage | Explosive, fast martial-arts action fight music: pounding war drums, crashing gongs, sharp erhu stabs and racing strings, high energy from the very first beat. Instrumental, no vocals. |
| Sneaking away | Sneaky, tiptoeing cartoon-heist music: soft plucked pizzicato strings, a playful woodblock and a quiet bassoon, like someone sneaking away and pretending to be casual. Instrumental, no vocals. |
| Chaos ending | Playful, chaotic comedy music: bouncy guzheng plucks, woodblocks and light hand drums, cheeky and fun, building quickly and ending on one comic button hit. Instrumental, no vocals. |
| Fake documentary build | Instrumental orchestral film score cue for a funny 3D animated nature-documentary short. 0-4s: hushed, serious nature-documentary opening, low sustained cellos and a soft, deep drum pulse. 4-8s: sneaky, tiptoeing tension with plucked strings, slowly building. 8-16s: big dramatic chase music, driving timpani, racing staccato strings and heroic brass, swelling to an epic climax at 14-16s, then it cuts off abruptly on one big final hit. No vocals, no choir. |
| Happy, then a sunset | Instrumental orchestral film score cue for a 3D animated comedy. 0-6s: bright, bouncy, playful and silly, pizzicato strings, marimba, light woodwinds and a cheeky bassoon. 6-13s: slows down into a warm, tender sunset theme with soft strings, harp and gentle piano, resolving on a final warm chord that rings out. No vocals, no choir. |

Swap the instruments for the culture: mandolin and accordion (Italian), erhu, guzheng and gongs (Chinese), tabla and sitar (Indian), oud and darbuka (Arab), mariachi trumpets (Mexican), bouzouki (Greek).

## 2. Time the subtitles

Watch the take and write when each line starts and ends. If whisper is installed, transcribe it, but transcribe each line's few seconds on its own: under loud sound effects, whisper smears the word timings. Subtitles show only the spoken lines, word for word, and appear about 0.1s before the voice.

Styles:
- `"game"` (Retro Game): white bold Arial, black outline, bottom center. Big and readable, like an old game.
- `"film"` (Animated Movie, optional): small, soft white, lower third.

## 3. Run it

Write `plan.json` next to the take (times in seconds, no comments in the file):

```json
{
  "video": "the-spaghetti-480p.mp4",
  "out": "The Spaghetti - final.mp4",
  "size": "1920x1080",
  "subtitle_style": "game",
  "subtitles": [
    {"start": 0.05, "end": 2.95, "text": "Nonna, this is Jad. He wants to help!"},
    {"start": 13.40, "end": 15.95, "text": "Bro... what did you do?"},
    {"start": 17.70, "end": 19.15, "text": "Relax, I'll fix it."},
    {"start": 19.20, "end": 20.40, "text": "Ketchup?"},
    {"start": 22.70, "end": 24.50, "text": "Out of my kitchen!"},
    {"start": 26.60, "end": 29.40, "text": "Next time... you just eat."}
  ],
  "music": [
    {"file": "music/m1-cheerful.mp3", "at": 0, "to": 6.05, "db": -14, "fade_in": 0, "fade_out": 0.05},
    {"file": "music/m2-tragic.mp3", "at": 6.6, "from": 0.5, "to": 10.0, "db": -8, "fade_out": 0.6},
    {"file": "music/m3-tender.mp3", "at": 24.7, "db": -6, "fade_in": 0.3}
  ],
  "duck_db": -5,
  "loudness": -14
}
```

- `at`: when the cue starts in the video. `from` / `to`: which part of the music file to use. `db`: how loud the cue is.
- A cue that has to stop dead (before the crime) gets `"fade_out": 0.05`.
- `size`: `"1920x1080"` for a 480p or 720p take, `"3840x2160"` for a 4K take, or `"keep"`.

```bash
python3 scripts/finish.py plan.json
```

It prints the file, its size, length and loudness (it should say about -14 LUFS). Then look at 3–4 frames with subtitles and listen to the whole thing once with sound before calling it done.

## Notes

- A 480p test scaled up to 1080p looks fine on a phone. For YouTube or a big screen, make the final take at 1080p or 4K on Higgsfield and run the same plan on it (`"size": "3840x2160"` for 4K): the times don't change if it's the same take.
- Keep the finished file name plain: `<Title> - final.mp4`.
