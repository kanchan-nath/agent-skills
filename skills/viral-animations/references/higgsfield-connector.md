# Making it for them (Higgsfield connector or CLI)

Only when the user asks you to make the pictures or the video and the Higgsfield tools are available (`generate_image`, `generate_video`, `generate_audio`, `jobs_wait`, `balance`, `media_upload`, `media_confirm`, `show_generation_by_ids`). If they aren't, the kit is the deliverable: the user pastes it into higgsfield.ai.

## The money rule (never skip it)

Before every job: show the exact prompt, the settings and the cost (`get_cost: true` gives the live price), then wait for a clear OK. Run one job at a time. If the user says something like "go ahead with all of it", that covers the cheap test run they named (the pictures and the 480p test), never 1080p or 4K. Every 1080p or 4K job gets its own OK, after they've watched the 480p test. Jobs can't be cancelled once started, so check twice before sending one.

Start with `balance` and tell them the total in one table: pictures, 480p test, final.

## Uploading the user's files (their photo, room photos, the style references in `assets/`)

1. `media_upload` with the file name → it returns an upload URL and a media id
2. `curl -X PUT --upload-file <file> "<upload URL>"` (add the content type it asks for)
3. `media_confirm` with the media id

Then use the media id as a reference. A finished picture's job id can be used directly as a reference for the next step.

## Pictures

`generate_image` with:
- `model`: `gpt_image_2_5`
- `variant`: `flare` or `sunburst` (whatever the kit says)
- `quality`: `high`, `resolution`: `2k`, `aspect_ratio`: whatever the kit says (`16:9` for every sheet and place, `3:4` only for the Animated Movie full body from a photo)
- `count`: 1, `use_unlim`: false
- `medias`: `[{"role": "image_references", "value": "<media or job id>"}]`, in the order the prompt names them ("the first image", "the second image")

About 2.75 credits each. Wait with `jobs_wait`, then show the result and ask if it's right before using it in the next step. Make the characters' sheets first, then the place.

## The 480p test

`generate_video` with:
- `model`: `seedance_2_5`, `mode`: `omni_reference`
- `duration`: 15 or 30, `resolution`: `480p`, `aspect_ratio`: `16:9`, `generate_audio`: true
- `draft`: true (a draft can be finished in a higher quality later, keeping the same take)
- `medias`: every sheet in the CAST order, then the places, each `{"role": "image_references", "value": "<job id>"}`
- `prompt`: the kit's video prompt with each `@Name` replaced by `@Image1`, `@Image2`... in the same order as `medias`

About 90 credits for 30s. It takes several minutes: tell the user, wait with `jobs_wait`, then download it and watch it yourself (frames every second + the sound) before showing it. Check the kit's checklist and say plainly what worked and what didn't.

## The final (1080p or 4K)

Only after the user watched the test and said yes to the price:
- `generate_video` with `draft_job_id` = the test's job id and `resolution` = `1080p` or `4k`, first with `get_cost: true`
- 30s: about 480 credits at 1080p, 840 at 4K

Finishing the draft keeps the same take: the same shots and timing, sharper. So the subtitle and music times from the test still fit.

## Music for the edit

`generate_audio` with `model`: `elevenlabs_music_v2_5`, `force_instrumental`: true, `duration`: the cue length in seconds, and one prompt per cue from `finishing.md`. A few cues together cost about 1–2 credits. Same money rule: show the prompts and the cost first.
