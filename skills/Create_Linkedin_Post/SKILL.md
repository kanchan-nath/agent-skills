---
name: Create_Linkedin_Post
description: "End-to-end LinkedIn post creation with two phases: Create LinkedIn Post A (Visual with native rendered cards) and Create LinkedIn Post B (Text-only high-engagement with conversation catalyst questions for 500+ impressions). Automatically syncs topics from Google Sheet and marks status done via gsheets."
---

# Create LinkedIn Post

Two-phase workflow from Google Sheet topic (`Category Cycle Research` tab by default for Option B) to scheduled LinkedIn post:
- **Create LinkedIn Post A**: Post text + native rendered 1080x1350 card image + published with media.
- **Create LinkedIn Post B (DEFAULT TEXT-ONLY ENGINE)**: Zero image attached. Uses Kanchan's Voice DNA (`/Users/kanchannath/Coding/LinkedIn/skills/kanchan-voice/SKILL.md`), 3-Hook structure (First Hook, Middle Hook, Last Hook), and mobile-first 1-2 line scannable spacing. Syncs from Google Sheet tab `Category Cycle Research`, skips `Status = done`, schedules max **2 posts/day** with **4-6 hours randomized gap**, and marks `Status = done` via `gsheets`.

## Project Home
All active scripts, voice skills, agents, logs, and queues live in `/Users/kanchannath/Coding/LinkedIn/`.

## Workflow Overview

```
Google Sheet Topic
    │
    ▼
┌──────────────────────────────────────────────┐
│  PHASE 0: SHEET SYNC & PREFERENCE ROUTER     │
│  • Check 'Preference' / 'Type' column in     │
│    Google Sheet                              │
│  • Route to Option A or Option B             │
└──────────────────────────────────────────────┘
    │
    ├──────────────────────────────────────────┐
    ▼                                          ▼
┌──────────────────────────┐   ┌────────────────────────────────┐
│ CREATE LINKEDIN POST A   │   │ CREATE LINKEDIN POST B         │
│ (Visual Card Workflow)   │   │ (Text-Only Conversation Engine)│
│ • Humanized draft        │   │ • High dwell-time opening hook │
│ • render_card.py (1080x) │   │ • Technical dilemma breakdown  │
│ • Media card attached    │   │ • 2-tier engagement questions  │
│                          │   │ • NO media / image attached    │
└──────────────────────────┘   └────────────────────────────────┘
    │                                          │
    └──────────────────┬───────────────────────┘
                       ▼
┌──────────────────────────────────────────────┐
│  PHASE 3: PUBLISH & SYNC STATUS              │
│  • publish_scheduled_post.py                 │
│  • Post to LinkedIn via linkedin-post        │
│  • Update Google Sheet: Status = 'done'      │
│    via gsheets CLI                           │
└──────────────────────────────────────────────┘
```

## Files in this skill

| File | Used by | When |
|---|---|---|
| `data/linkedin_intel.db` | Local SQLite Store | Permanent analytics repository |
| `scripts/ingest_metrics.py` | Admin / Ingestion | Weekly when user supplies new LinkedIn CSV |
| `scripts/analyze_intel.py` | Phase 0 optimizer | Every run, before drafting |
| `references/voice_analysis.md` | Phase 1 writer | Every run, before drafting |
| `references/vaibhav_posts_ai_vs_human.md` | Phase 1 writer | Every run, learn human vs AI voice |
| `references/reviewer_rubric.md` | Phase 1 reviewer subagent | During boss review |
| `references/style-presets.md` | Phase 2a image subagent | When generating image prompt |
| `references/post_writing_learnings.md` | Phase 1 writer (MANDATORY) | EVERY run, before anything else |
| `references/image_design_rules.md` | Phase 2a image subagent | EVERY run, before image generation |
| `scripts/render_card.py` | Phase 2a image engine | Headless 1080x1350 native LinkedIn card renderer |
| `assets/kanchan_avatar.png` | Phase 2a image asset | Author verified profile photo |
| `scripts/humanizer_lint.py` | Phase 1 writer + reviewer | Lint the draft |

---

## PHASE 0: Historical Intelligence & Viral Prompt Engineering

Before writing or touching any draft, run the intelligence engine:

```bash
python scripts/analyze_intel.py --topic "<user topic>"
```

### Purpose:
1. **Empirical Deficit Diagnosis**: Review past top performers (6.2k imp, 42 engagements) vs failures (<300 imp).
2. **Audience Alignment**: Calibrate hooks for Software Engineers (33%), Entry (47%), Senior (23%) at Amazon, Microsoft, Google, TCS, Flipkart.
3. **The 100k+ Algorithmic Blueprint**:
   - At 917 followers, 100k+ requires >98% out-of-network distribution.
   - **Click-through Hook**: The first 1-2 lines must provoke a click on "...see more" (drives Dwell Time).
   - **High-Stakes Anchor**: Concrete real-world struggle, breakthrough, hackathon, or curated cheatsheet.
   - **Comment Catalyst**: Explicit controversial or polar question at the end to generate 15+ comments within the first 60 minutes.
   - **Saveable Asset**: Always pair with carousel or high-contrast architecture diagram (Preset 8) to trigger saves & reposts.
4. **Senior Prompt Engineering**: Transform the user's raw prompt into an engineered viral brief before passing to Phase 1.

---

## PHASE 1: Write the Humanized Post

### Author voice (Kanchan Nath Voice DNA)

- **Mandatory Pre-Read:** Load `/Users/kanchannath/Coding/LinkedIn/skills/kanchan-voice/SKILL.md` and `kanchan-voice.md`.
- Direct, practical Indian-English builder voice (NIT Durgapur, Founder @ StudeQ, Node.js/Redis/BullMQ & AI agents).
- First person ("I") talking to one reader ("you"). Natural connectors: `"The main thing is..."`, `"That's why..."`, `"Meaning..."`, `"Honestly..."`, `"Look at what happens..."`.
- Normal capitalization and standard sentence case. Never all-lowercase.
- Zero AI hype or corporate jargon (`leverage`, `delve`, `robust`, `seamless`, `unlock`).

### Three-Hook + Scannable Line Architecture (Option B Standard)

1. **First Hook (Lines 1-2):** <=15 words, <140 chars on line 1, concrete number/brand/stakes. Never generic filler (`"Big shift."`, `"Real numbers."`).
2. **Middle Hook (Bridge):** 1 crisp line pivoting from hook/context into the breakdown (`"Here's what actually changed:"`, `"Three numbers explain why this matters:"`).
3. **Scannable Micro-Lines:** Max 1-2 short lines per thought block with a **blank line gap** between EVERY block. Zero 4-6 line walls of text. Clean `1.`, `2.`, `3.` steps allowed when each has a 1-line practical explanation + blank line gap.
4. **Last Hook (Closer):** One grounded builder takeaway or one specific, answerable question tied directly to the post (never `"Thoughts?"` or `"Agree?"`).
5. **Anti-Ban Cadence:** Max **2 posts/day** (never 3/day) spaced **4 to 6 hours apart** with randomized minute jitter. Zero outbound URLs in post body.

### Step -1: Load Learnings (MANDATORY FIRST STEP)

Read `references/post_writing_learnings.md` BEFORE doing anything else. This file contains hard-won lessons from real analytics data and user feedback. Every rule in that file overrides any conflicting instruction below. Pay special attention to:
- The formatting rules (every sentence = own line, blank lines between)
- The BANNED characters list (NO arrows → ➔ ➜, NO em dashes, NO bullets)
- The mobile-first check
- The demo viral post and WHY it worked

Also read `references/image_design_rules.md` before Phase 2a.

### Step 0: Intake

Required: topic. Optional: goal, audience, real facts or moment, length, tone, CTA preference.

- If user gave only a topic, do not stop. Write from an angle needing no invented experience (reaction, opinion, observation).
- Ask one short question only when the post would be much better with a real detail the user clearly has.
- Never invent personal experiences, numbers, quotes, names, or results.

### Step 1: Learn the two voices

Read `references/voice_analysis.md`, then skim Part 1 (human) and Part 2 (AI) of `references/vaibhav_posts_ai_vs_human.md`. Before drafting, state to yourself in two lines: what makes the human bucket sound human, and what makes the AI bucket sound AI.

### Step 2: Pick the post shape

| Input | Shape | Length |
|---|---|---|
| A tool, news item, something they saw | A. Reaction: one thing, one reaction, one opinion | 20–70 words |
| A personal moment or experience | B. Story: concrete moment, a turn, a plain ending | 80–200 words |
| A take or lesson | C. Opinion: one concrete example, no moral summary | 60–150 words |
| Truly list-shaped content | D. Explainer: max 4 "→" items with specific detail, plus one human aside | 100–220 words |

When unsure, pick A. Shorter is safer. Do not pad.

### Step 3: Write the draft

**Hook** (first line):
- Must work alone before "see more". Aim for ≤15 words and <140 characters.
- Needs one concrete anchor: name, number, place, moment, or personal stake.
- Good hook types: plain reaction ("Guys, ..."), concrete moment, confession with stakes, blunt claim with name/number, real-life detail.
- Never open with: "In today's...", "I'm excited to share...", "Have you ever wondered...", generic question, or "X isn't Y, it's Z".
- Body must pay off the hook promise within the first third.

**Voice and rhythm:**
- Write like a DM to a friend. Use contractions.
- Mix sentence lengths: some 2–5 word fragments, some medium, one longer run-on. Uniform sentence length is the biggest AI tell.
- Have an actual opinion, said plainly. A little attitude is good.
- At most one casual aside ("Btw", "honestly", "to be fair").
- 0–2 emoji as reaction, never decoration.
- Natural looseness fine. Never fake typos.

**Ending:**
- Plain question the author really wants answered, a blunt line, a thank-you, or just stop.
- No moral, no summary, no "The lesson is...", no filler "Thoughts?".

**LinkedIn mechanics:**
- Plain text only. No markdown, bold, headers.
- **EVERY SENTENCE on its own line.** Blank line between EVERY line. Not 1-2 lines per paragraph. ONE sentence per line, period.
- **NEVER use arrows** — no → ➔ ➜ ▶ ► ⮕ or ANY Unicode arrow. They render broken on mobile and scream AI.
- **NEVER use bullet points** — no • - * or numbered lists in the post.
- No em dashes (—), no semicolons, no en dashes (–).
- No links in body. "link in comments" if needed.
- 0–3 hashtags at the very end, usually ZERO.
- Only use characters that render correctly on ALL mobile devices.

**Never use these AI patterns** (lint checks them): "Not X. It is Y." contrasts, tidy chiasmus, "The catch is...", "Here is the catch nobody is talking about", "Think about that", "That is the real story", "The lesson is simple", rule-of-three lists for rhythm, anaphora fragment runs.

### Step 4: Self-lint

Save draft to text file and run:

```bash
python scripts/humanizer_lint.py draft.txt
```

Fix every HARD flag. Review every SOFT flag and fix unless clear reason not to.

### Step 5: Boss review (separate subagent)

Launch a reviewer subagent. Give it only: the draft, the topic, author facts the user supplied, `references/reviewer_rubric.md`, and the reference posts file.

The reviewer must:
1. Blind read → label HUMAN / AI / UNSURE with one sentence reasoning, before checklist.
2. Run `scripts/humanizer_lint.py` on the draft.
3. Score using rubric: hook, voice, mechanics, truthfulness.
4. Return PASS or FAIL. On FAIL, list line-level problems and exact fix for each.

### Step 6: Rewrite loop

On FAIL, rewrite only what reviewer flagged, re-lint, send back. Max 3 rounds. If still fails after round 3, deliver best version and state what's still wrong.

### Step 7: Deliver post

Output final post as plain copy-ready text plus verdict block:

```
Reviewer verdict: PASS (round N of 3) | Human-ness: X/10 | Hook: PASS | Lint: clean
Reviewer changes: <1–3 short items, or "none">
```

---

## PHASE 2a: Image Prompt Generation & Executive Graphic Design

**Trigger:** Launch this subagent immediately after Phase 1 produces a PASS'd post.

The image subagent receives: the final post text, topic, and author context.

### Executive Graphic Design Mandate ("Anti-AI" Rule)

When designing for **Founders, CEOs, and C-Suite Leaders**:
- **Never produce generic AI imagery:** Strictly ban glowing 3D brains, floating metallic nodes, robot hands, cyberpunk neon gradients, and synthetic humanoids. To executive buyers, generic AI art signals "low effort = low validity."
- **Swiss / International Typographic Standard:** Clean, high-contrast layouts modeled after Linear, Stripe, Apple, Pentagram, and Bloomberg.
- **Data & Architecture Over Illustration:** Use system directed acyclic graphs (DAGs), pipeline swimlanes, high-contrast metric delta callouts (`11m → <2m`, `+$40M`), and clean comparison tables.
- **Color Discipline:** 1 dark or light neutral foundation (Obsidian `#090A0F` or Crisp White `#F8F9FA`), subtle dot matrix grid (28px), 1px borders (`rgba(255,255,255,0.08)`), and 1 surgical accent color (Cobalt `#2F81F7`, Emerald `#2EA043`, or Crimson `#F85149`) used strictly for data deltas.

### Image Subagent Instructions

1. **Read** `references/image_design_rules.md` FIRST (mandatory), then `references/style-presets.md`.
   - **Default style is NOW: Preset 0 (Native LinkedIn Floating Card on Solid Canvas)**.
   - Solid background + floating white card with soft shadow.
   - Real profile photo (`assets/kanchan_avatar.png`), headline: `Founder @StudeQ | Building High Concurrency Backend Systems & AI Agents`.
   - Highlighted hook + dark-slate vector showcase widget + mobile action bar.
2. **Analyze** the post to extract:
   - Core message / hook
   - Key metric or architectural shift worth visualizing (latency, cost savings, data security)
   - Accent color theme (`indigo`, `cobalt`, `violet`, `emerald`, or `slate`)
3. **Execute Headless Image Generation:**
   - Run the deterministic Python renderer directly:
     ```bash
     python scripts/render_card.py \
       --output output/card.png \
       --theme indigo \
       --p1 "Hook paragraph 1..." \
       --p2 "Hook paragraph 2..." \
       --p3 "Takeaway..." \
       --showcase-title "WORKLOAD BENCHMARK ARCHITECTURE" \
       --showcase-tag "PRODUCTION VERIFIED"
     ```
   - Avatar image is automatically encoded into Base64 data URI to prevent missing image issues.

### Image Prompt Output Format

```
IMAGE PROMPT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Format: [single image / carousel (N slides)]
Style Preset: Preset 8 (Executive Architecture & Data Grid)
Canvas: 1080×1350 (4:5 vertical)

SLIDE 1 (Hook & Hero Metric):
  Badge: "[CATEGORY // YEAR]" (Geist Mono, uppercase pill)
  Headline: "..." (Neue Haas Grotesk / Inter 58px Bold)
  Subtext: "..." (Inter 24px Medium, muted silver)
  Metric Row: Left tile [stat + desc] | Right tile [stat + desc]
  System Diagram: [SVG/CSS pipeline nodes with directional arrows]
  Takeaway Box: "Executive Rule: ..."
  Colors: bg #090A0F, card #141720, text #F0F6FC, accent #2F81F7

[SLIDE 2, 3... if carousel]

Footer: [Avatar initials] Name • Title | Swipe indicator
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## PHASE 2b: User Review (concurrent)

While the image subagent works, present the post to the user. Accept any edits. If edits change the post substantially, re-run lint.

---

## PHASE 3: Schedule & Publish

**Trigger:** User provides the image and confirms the post.

### Step 1: Draft-First Guardrail (Mandatory)

Present the complete package to the user:
- Final post text (plain, copy-ready)
- Image file path(s)
- Reviewer verdict
- Proposed schedule (if user requested a time; otherwise "post now")

**Never auto-publish. Wait for explicit "Yes, post it" or "Schedule it".**

### Step 2: Publish

```bash
# Preview (dry run)
linkedin-post --dry-run "Post text..."

# Publish with image
linkedin-post --file draft.txt --media /path/to/image.png

# Or schedule (if user gave a time)
linkedin-post --file draft.txt --media /path/to/image.png --schedule "2024-01-15T09:00:00"
```

### Step 3: Confirm

Output:
```
✅ Post published/scheduled
Post ID: <id>
URL: <url>
Media: <attached file>
```

---

## Guardrails

1. **Draft-First Policy**: Never publish without explicit user approval.
2. **Personal Profile**: Verify author URN targets `urn:li:person:<id>` (personal feed, not company page).
3. **Human Voice Standards**: Banned words: *delve, tapestry, crucial, multifaceted, leverage, testament, beacon, realm, vital*. No robotic hedging.
4. **No Fabrication (Zero False Data)**: NEVER write false data, invented achievements, fake earnings (e.g., `"I earned $X"`), or unverified experiences. Verify all personal facts in `/Users/kanchannath/Coding/Now_Myself/context/full_profile.md`. For external news/studies, frame personal voice around learning or observation (`"I learned..."`, `"I came across..."`, `"I read..."`), never invented results.
5. **Media Rules**: No logos, photos or names of real people/brands unless user supplied them. One accent color per design. Max two typefaces.

---

## Quick Reference

| Command | Purpose |
|---|---|
| `python scripts/humanizer_lint.py draft.txt` | Lint post for AI patterns |
| `python scripts/humanizer_lint.py draft.txt --json` | JSON lint output |
| `python scripts/render_card.py --output img.png --theme indigo` | Render native LinkedIn card image |
| `linkedin-post --file draft.txt --media img.png` | Publish with image |
| `linkedin-post --dry-run "text"` | Preview without posting |

---

## Illustration (calibration only, never reuse)

AI-sounding: "Debugging isn't about finding the bug. It's about understanding the system. The lesson is simple: slow down before you speed up."

Human-sounding: "Spent 3 hours on a bug today. The fix was one missing await. One. I wanted to throw my laptop 😅 Anyone else lose an afternoon to something this small?"
