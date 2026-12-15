# Carousels in this folder ($0 mode)

- To make a carousel, load the `carousel` skill (`.claude/skills/carousel/SKILL.md`) and follow it.
- This is the $0 route: style-sheet mode, **Free path only** (freely-licensed photos + code-rendered
  text). Never offer Higgsfield, kie.ai or any paid image model.
- Work through the whole build without stopping: plan → user approves → fetch photos → cut-outs →
  render → export → look at every slide → fix → open `carousel/output/<slug>/` for the user.
- If Wikimedia rate-limits a download (HTTP 429), wait 30–60 s and retry with
  `CAROUSEL_PHOTO_WIDTH=1600`; never ship a photo that doesn't match the slide (check it first).
- Every slide is exactly 1080×1350. Text stays inside x 86–994 on every slide.
