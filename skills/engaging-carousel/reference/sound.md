# The sound

Three layers per slide, mixed by `scripts/mix.py` from what the build wrote (`slides/NN/cues.json`).

## The voice — Kokoro-82M
Open source (Apache-2.0), runs on this computer (`voice.py`, kokoro-onnx). Default `am_michael` (steady US
documentary narrator) at speed 1.0, 0.22 s between sentences (+0.10 after a "?" or a one-word sentence). Others:
`voice.py --list` (`af_heart` warm female, `bm_george` UK documentary, `am_fenrir` deeper…). The voice is never
compressed, EQ'd or sped up. Each slide's voice starts at 0.10 s.

## The bed — the creator's own track
`story.json → music.file` (from `~/.engaging-carousel/config.json` or `new_carousel.py --music`). Each slide plays
its own 10 s window (`music.windows`, from `music_windows.py`), levelled to **5 LU under the voice** with a fixed trim
(never loudnorm: it flattens the build), in from frame 0, out over the last 0.30 s so the loop restarts clean.
Editor V1's grammar, measured in the references:
- **Cut, don't duck.** A punchline gets a full drop (`c.bed(t0, t1, -70, 0.012)`): voice alone. The beat slams back
  on the next line (`sfx(c, t, 'impact')`).
- Under a black card or a rebuilt UI: pull it down 4–8 dB.
- The hook: the bed low under the first word ("Wait."), the drop on the second sentence.
- Weight comes from the bed (dips, drops, the slam back), not from booms on every cut.

## The effects — the default is photo clicks only
`story.json → "sfx_profile"`: **"clicks"** (default, the creator's choice) keeps one soft photo click per picture
change — tick/click/click_soft cues thinned to ≥ 0.18 s apart, every other role dropped. **"full"** plays Editor V1's
whole grammar below (swish, glitch, riser, impact, sub). The devices always write every cue; the profile decides.

## The roles (what "full" plays)
Devices cue roles on the frame of their visual; `sfx_kit.py` maps each role to a file of the active kit with its
pre-roll (file start → transient) and its level against the voice's speech level. The mixer starts each file
pre-roll early + 8 ms (the references' clicks land 4–14 ms AFTER the picture).

| role | used by | level vs voice (open kit) |
|---|---|---|
| tick | every tile pane, strobe image, count-up step | −8 dB |
| click | every pop, hard cut, prompt sent | −5 dB |
| click_soft | markers, caption cards, swipe cue, typed lines | −9 dB |
| swish | INTO a title or logo (its transient = the cut) | −6 dB |
| glitch | a 3–4 frame datamosh | −3 dB |
| riser | swells and peaks ON a cut (synthesised) | 0 dB |
| subtone / subboom | under a black card / a heavy black card | −12 / −6 dB |
| impact | the beat slamming back after a drop | −2 dB |
| hit / outro | a single heavy cut (rare) / the end card | −4 dB |

**Kits.** `open` (default, shareable): Mixkit sound effects downloaded on each machine by `sfx_kit.py setup`
(Mixkit's licence allows commercial use without attribution but not redistributing the files, so the skill never
ships them) + a synthesised riser. `ev1` (local only): the 22 sounds Editor V1 cut from the reference mixes, if
that folder exists on this computer. Their rights belong to that channel: demos only. `story.json → "sfx_kit"`.

## Master
−14 LUFS integrated, peaks under −1 dBFS (a soft limiter), 48 kHz, AAC 256 kbps in the MP4. Then
`check_audio.py`: Whisper re-transcribes the finished slide; every scripted word must still be heard.
