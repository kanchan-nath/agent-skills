# LinkedIn Image Design Rules
> **Read this EVERY TIME before creating a post image. Non-negotiable.**

Last updated: 2026-11-17

---

## Core Principle

**A person scrolling sees the IMAGE first → reads the floating LinkedIn card headline → knows the core breakthrough → then reads the caption.**

The image is a high-contrast native billboard designed for maximum dwell time on mobile feed.

---

## THE PRIMARY FORMULA (Preset 0: Native Floating Card)

```
1 vibrant solid/subtle radial canvas background (Indigo, Cobalt, Violet, Emerald, or Slate)
+ 1 floating rounded white LinkedIn post card with soft elevation shadow
+ Real author photo (Kanchan Nath, Base64 data URI) & headline: "Founder @StudeQ | Building High Concurrency Backend Systems & AI Agents"
+ Bold topic hook with LinkedIn blue accent highlight
+ 1 dark-slate vector showcase widget (benchmarks, latency, cost delta, architecture DAG)
+ Native LinkedIn mobile bottom bar (Avatar + ▾ dropdown, 👍 434, 💬 69, 🔁 4, ✈️, reaction cluster)
= Instant authority & high CTR.
```

---

## Rules

### Colors
- **2-3 solid colors ONLY** — background, text, one accent
- **No photorealistic AI images** — no hot tub scenes, no AI faces, no 3D renders
- **No gradients with more than 2 stops**
- **No complex illustrations or scenes**
- High contrast mandatory — WCAG AA at minimum

### Text on Image
- **Max 8-10 words** — headline only
- The text tells you what the post is about in 1 second flat
- **One typeface** — Inter, Poppins, or Space Grotesk
- **Two weights max** — Bold for headline, Regular for subtitle (if any)
- Font size large enough to read at 200px thumbnail width

### Layout
- **Canvas: 1080×1350px (4:5 vertical)** for LinkedIn
- Text centered or left-aligned in upper 60%
- Generous whitespace/padding (min 80px from edges)
- Optional: one simple geometric shape (circle, rectangle) as accent
- Optional: subtle dot grid or single-color pattern in background

### What NOT to do
- ❌ AI-generated photorealistic scenes
- ❌ Stock photo composites
- ❌ More than 2 typefaces
- ❌ More than 3 colors
- ❌ Busy backgrounds
- ❌ Small text that's unreadable on mobile
- ❌ Neon/cyberpunk aesthetics (unless matching brand)
- ❌ Complex data visualizations on the image (save for carousels)

---

## Color Palette System

### Dark Backgrounds (recommended for LinkedIn feed — they pop)

| Name | BG | Text | Accent | Mood |
|---|---|---|---|---|
| Midnight Cobalt | `#090A0F` | `#F0F6FC` | `#2F81F7` | Tech, engineering |
| Forest | `#0A1F0A` | `#F0F6FC` | `#2EA043` | Growth, career, money |
| Deep Coral | `#1A0A0A` | `#F0F6FC` | `#F85149` | Urgent, hot take |
| Indigo Night | `#1A0A2E` | `#F0F6FC` | `#8B5CF6` | Creative, thinking |
| Dark Amber | `#1A1400` | `#F0F6FC` | `#F59E0B` | Tips, lists, resources |
| Navy Trust | `#0B2FB5` | `#FFFFFF` | `#90C3FF` | Professional, safe |

### Light Backgrounds (for softer, approachable topics)

| Name | BG | Text | Accent | Mood |
|---|---|---|---|---|
| Clean Slate | `#F8F9FA` | `#111111` | `#0A6CFF` | Clean, professional |
| Warm Paper | `#FFF8F0` | `#1A1A1A` | `#E85D04` | Personal, warm story |
| Soft Sage | `#F0F5F0` | `#0A1F0A` | `#2EA043` | Growth, learning |
| Lavender Air | `#F5F0FF` | `#1A0A2E` | `#7C3AED` | Creative, unique |

---

## Quick Reference: Topic → Color Combo

| Post Topic | Recommended Palette |
|---|---|
| Coding / tech / architecture | Midnight Cobalt |
| Career / referral / job | Forest |
| Hot take / controversy | Deep Coral |
| AI / future / creative | Indigo Night |
| Tutorial / tips / resources | Dark Amber |
| Corporate / professional | Navy Trust or Clean Slate |
| Personal story / wholesome | Warm Paper |
| Learning / growth journey | Soft Sage |

---

## Rendering Method

Use the built-in deterministic headless script:
```bash
python scripts/render_card.py \
  --output output/card.png \
  --theme indigo \
  --p1 "I stopped paying <span class='li-bold'>\$800/mo</span> in cloud API bills for simple JSON parsing." \
  --p2 "Instead, I routed our production traffic to a <span class='li-highlight'>local 8B parameter model</span> running on private hardware." \
  --p3 "Latency dropped from 1,400ms down to <span class='li-bold'>38ms</span>. Zero cloud outages." \
  --showcase-title "WORKLOAD BENCHMARK ARCHITECTURE" \
  --showcase-tag "PRODUCTION VERIFIED"
```

Avatar profile photo is automatically embedded via Base64 data URI from `assets/kanchan_avatar.png`.

---

## Examples of Good LinkedIn Images

**Good:** Dark navy background (#090A0F) + white text "5 hours → 20 minutes" + blue accent on the numbers
**Good:** Clean white (#F8F9FA) + black text "The resume trick nobody talks about" + orange accent underline
**Good:** Forest green bg (#0A1F0A) + white bold "Got the job." + green accent circle

**Bad:** AI-generated image of a person at a laptop with glowing screens
**Bad:** Complex infographic with 6 colors and 50 words
**Bad:** Hot tub photorealistic scene with text overlay
