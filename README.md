# Agent Skills 🧠⚡

[![Skills Count](https://img.shields.io/badge/Skills-97%20Available-blue.svg)](skills.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Compatible](https://img.shields.io/badge/Compatible-Claude%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20Codex-orange.svg)](#)
[![Validation](https://github.com/kanchan-nath/agent-skills/actions/workflows/validate-skills.yml/badge.svg)](https://github.com/kanchan-nath/agent-skills/actions)

A curated, production-ready repository of **97 modular AI agent skills** for **Google Antigravity**, **Claude Code**, **Cursor**, **OpenAI Codex**, **OpenHands**, and other agentic developer tools.

Each skill is self-contained with standardized YAML frontmatter, execution workflows, references, and helper scripts.

---

## 🤖 How to Install Skills with Any AI Agent

Paste this prompt into any AI agent (Antigravity, Claude Code, Cursor, etc.):

```text
Please read the repository at https://github.com/kanchan-nath/agent-skills
and install the '<skill-name>' skill into my agent skills directory.
```

The agent reads [`skills.json`](skills.json), locates `skills/<skill-name>`, and installs the entire skill folder into your local environment.

---

## ⚡ Quick 1-Command CLI Install

```bash
# Install a single skill for Claude Code (~/.claude/skills/)
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/agent-skills/main/install.sh | bash -s <skill-name>

# Install a skill for Google Antigravity (~/.gemini/config/skills/)
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/agent-skills/main/install.sh | bash -s <skill-name> --target antigravity

# Install all 97 skills at once
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/agent-skills/main/install.sh | bash -s --all
```

---

## 📚 Skill Catalog (97 Skills)

### Career, Jobs & Hackathons (8)

| Skill | Description |
| :--- | :--- |
| [`apply-qa`](skills/apply-qa) | Use when Kanchan invokes /apply-qa, says \"answer this application question\", or pastes a job/internship/hackathon URL with form questio... |
| [`hackathon-winner`](skills/hackathon-winner) | Use in Gemini Desktop (or any AI coding agent) when taking a hackathon from Kanchan's Notion Hackathons Tracker through winning ideation,... |
| [`job`](skills/job) | Write outreach messages to recruiters/hiring managers when Kanchan is applying for a job, and answer job application questions, using Kan... |
| [`opportunity-finder`](skills/opportunity-finder) | Use when scanning Internshala, Indeed, Naukri, or Unstop tabs/listings to pick paid Frontend, Backend, or Full Stack internships/jobs (or... |
| [`referral`](skills/referral) | Generates click-worthy referral promotion content - a LinkedIn post (hook, story, hashtags, and a follow-me CTA) plus a matching WhatsApp... |
| [`resume-tailor`](skills/resume-tailor) | Use when tailoring Kanchan's 1-page high-ATS resume PDFs from opportunity-finder results or job URLs, scanning each listing URL against k... |
| [`sync-hackathons`](skills/sync-hackathons) | Use when auditing Unstop, Naukri, WeMakeDevs, or Devfolio hackathon URLs from opportunity-finder results, verifying rules/certificates/de... |
| [`sync-internships`](skills/sync-internships) | Use when syncing opportunity-finder results and tailored resume PDFs into Kanchan's Notion Internship Applications Tracker, independently... |

### Engineering & DevTools (8)

| Skill | Description |
| :--- | :--- |
| [`dsa`](skills/dsa) | Guides Kanchan through solving a DSA/LeetCode problem himself, one micro-step at a time, instead of giving the full solution. Trigger whe... |
| [`git-sync-loop`](skills/git-sync-loop) | Graph-indexed multi-repo Git syncer for /Users/kanchannath/Coding. Maintains a persistent repo graph (repo_graph.json) to skip full direc... |
| [`graphify`](skills/graphify) | Use for any question about a codebase, its architecture, file relationships, or project content — especially when graphify-out/ exists, w... |
| [`kanchan-backend-style`](skills/kanchan-backend-style) | Kanchan Nath's personal Node.js / Express backend coding style, architecture conventions, folder layout, dual-DB patterns, Redis caching,... |
| [`reverse-engineer-anything`](skills/reverse-engineer-anything) | Reverse engineer native, managed, Electron/JavaScript, packaged, firmware, and browser targets with REA, and build agent environments (Ag... |
| [`sparke-codestyle`](skills/sparke-codestyle) | > |
| [`vibecode`](skills/vibecode) | >- |
| [`webcmd-browser`](skills/webcmd-browser) | Use when a live browser task requires Playwright interaction, authenticated handoff, visible UI verification, or ad-hoc page inspection. |

### LinkedIn & Personal Brand (16)

| Skill | Description |
| :--- | :--- |
| [`Create_Linkedin_Post`](skills/Create_Linkedin_Post) | End-to-end LinkedIn post creation with two phases: Create LinkedIn Post A (Visual with native rendered cards) and Create LinkedIn Post B ... |
| [`create-linkedin-post`](skills/create-linkedin-post) | End-to-end LinkedIn post creation: takes a raw topic, writes a humanized post that passes AI-detection review, generates an image/carouse... |
| [`li-audit`](skills/li-audit) | >- |
| [`li-carousel`](skills/li-carousel) | >- |
| [`li-comment`](skills/li-comment) | >- |
| [`li-dm`](skills/li-dm) | >- |
| [`li-human`](skills/li-human) | >- |
| [`li-inbox`](skills/li-inbox) | >- |
| [`li-plan`](skills/li-plan) | >- |
| [`li-post`](skills/li-post) | >- |
| [`li-profile`](skills/li-profile) | >- |
| [`li-reply`](skills/li-reply) | >- |
| [`li-repurpose`](skills/li-repurpose) | >- |
| [`linkedin-humanizer`](skills/linkedin-humanizer) | Writes LinkedIn posts that read as human-written, not AI-written, on any topic the user gives, then runs a strict second "boss" reviewer ... |
| [`linkedin-orchestrator`](skills/linkedin-orchestrator) | End-to-end LinkedIn AI Orchestrator: converts raw ideas or transcripts into humanized, algorithm-optimized LinkedIn posts, audits against... |
| [`linkedin-post-image`](skills/linkedin-post-image) | Designs and exports LinkedIn post images (single-image posts, quote cards, stat cards, and multi-slide carousels) as 1080x1350 or 1080x10... |

### Outreach & Lead Gen (5)

| Skill | Description |
| :--- | :--- |
| [`cold-email`](skills/cold-email) | Build a visually styled HTML cold-outreach email (feedback requests, intros, investor/recruiter outreach) with a small vector logo mark, ... |
| [`enquiry-leak-outreach`](skills/enquiry-leak-outreach) | End-to-end client acquisition skill for Kanchan's Enquiry Leak Fix + GBP Optimization freelance offer targeting US/UK/AU local businesses... |
| [`gmaps-lead-extractor`](skills/gmaps-lead-extractor) | Stage 1 Google Maps URL & official website contact extraction skill. Given business names and Google Maps URLs, extracts verified website... |
| [`lead-audit-architect`](skills/lead-audit-architect) | Stage 2 deep business audit skill for Kanchan's freelance outreach. Audits Google Maps GBP, Website conversion/enquiry leaks, instant cus... |
| [`outreach-closer`](skills/outreach-closer) | Stage 3 psychologically-engineered cold outreach skill for Kanchan's Enquiry Leak Fix & Tier 2 upgrades. Processes 5 deeply-audited leads... |

### Productivity & Agents (2)

| Skill | Description |
| :--- | :--- |
| [`skill-matcher`](skills/skill-matcher) | Intelligent Skill Router and Auto-Matcher for the installed Claude Skills library (425+ production skills). Use whenever the user gives a... |
| [`update-claude-skills`](skills/update-claude-skills) | Automatically ingests any new or updated AI agent skill into Kanchan's GitHub repository https://github.com/kanchan-nath/claude-code-skil... |

### SEO & Publishing (5)

| Skill | Description |
| :--- | :--- |
| [`content-ideas`](skills/content-ideas) | Turn a video transcript (pasted text or an uploaded .txt file — with or without timestamps, no YouTube URL required) into individual, tra... |
| [`hashnode`](skills/hashnode) | > |
| [`publish-daily-blog`](skills/publish-daily-blog) | Autonomous daily SEO blog pipeline for ScanBeforeEat. Discovers low-competition long-tail keywords with PubMed evidence, writes humanized... |
| [`publish-daily-blog-studeq`](skills/publish-daily-blog-studeq) | Autonomous daily SEO blog pipeline for StudeQ (https://studeq.onrender.com). Discovers low-competition long-tail study/edtech keywords wi... |
| [`seo`](skills/seo) | Elite Technical SEO Auditor powered by a comprehensive SEO knowledge base. Triggers on /seo, "seo review", "audit this file for seo", "ch... |

### Video, Motion & Content (53)

| Skill | Description |
| :--- | :--- |
| [`amethyst`](skills/amethyst) | Amethyst: short vertical videos (Shorts, Reels, TikTok, 9:16) as lavender motion posters, with the user talking in them. Every line gets ... |
| [`animated-story-kit`](skills/animated-story-kit) | Writes a complete, paste-ready kit for a viral 15 or 30-second 3D animated story video (the emotional "animated movie" shorts going viral... |
| [`arcade-motiongraphics`](skills/arcade-motiongraphics) | >- |
| [`broll-director`](skills/broll-director) | Part 1 Director Agent for raw footage analysis, Ali Abdaal / Iman Gadzhi editorial storytelling, emotion & color psychology, Mixed Dynami... |
| [`canvas`](skills/canvas) | CANVAS (also 'canvas style', 'the minimal style', 'minimalistic', 'the paintings and the blue line'): a premium minimal edit of a talking... |
| [`carousel`](skills/carousel) | > |
| [`carousel-studio`](skills/carousel-studio) | > |
| [`carousels-on-steroids`](skills/carousels-on-steroids) | Make "carousels on steroids" — Instagram (or LinkedIn / TikTok photo-mode) carousels where every slide is a looping full-motion-graphics ... |
| [`content-machine`](skills/content-machine) | >- |
| [`documentary-3d`](skills/documentary-3d) | 3D documentary" films in the Silver Noir look — a narrated 45–90 s history short where every shot is a real three.js 3D scene built in co... |
| [`documentary-depth`](skills/documentary-depth) | Makes a short documentary film entirely in code, on the user's own computer, in a merged style. It combines (1) the archive documentary (... |
| [`drama-autopilot`](skills/drama-autopilot) | Makes a whole AI short-drama series end to end with Higgsfield, from one line or from nothing. It researches what the top dramas on the d... |
| [`eclipse`](skills/eclipse) | Eclipse: turns a talking take into a short vertical video (Shorts, Reels, TikTok, 9:16) made of moving minimalist posters in black, white... |
| [`editor-v1`](skills/editor-v1) | >- |
| [`editor-v2`](skills/editor-v2) | Editor V2: a storytelling edit that opens on a fast picture-montage hook (12.5 images a second, the same pictures returning blurred and s... |
| [`editor-v3`](skills/editor-v3) | Editor V3: a cinematic long-format edit in a backlit side-profile silhouette style. The speaker talks as a near-black silhouette on a col... |
| [`engaging-carousel`](skills/engaging-carousel) | >- |
| [`eyeshine`](skills/eyeshine) | Eyeshine: narrated faceless horror shorts (9:16, 30-60 s) rendered in Blender on your own computer for $0. A foggy moonlit pine forest, p... |
| [`faceless-videos`](skills/faceless-videos) | Make narrated faceless videos for YouTube, TikTok, Reels and Shorts in five styles, built in code on the user's computer with a local AI ... |
| [`final-phase-lite`](skills/final-phase-lite) | Open Final Phase Lite, a free window for the video being made in this folder. It shows what the AI (Claude Code or OpenCode) is doing ste... |
| [`flow-broll-remotion`](skills/flow-broll-remotion) | Google-Flow-quality editorial kinetic-typography B-roll pipeline combining cloud image-generator 3D hero props, white-background alpha cu... |
| [`flow-music-bgm-architect`](skills/flow-music-bgm-architect) | Use when given an .srt timeline or script for a long-form video and asked to design emotion-synced background music prompts, 3-minute chu... |
| [`graphite`](skills/graphite) | Graphite: a talking-head reel cut like the viral After Effects 'grey card' edit. Home base is the speaker with white bold sans captions t... |
| [`iman-gadzhi-editor`](skills/iman-gadzhi-editor) | Part 2 Local Video Editor in Iman Gadzhi editorial style. Combines 1080p facecam, smooth circular bottom-right PiP, Google Flow B-roll wi... |
| [`lightbox`](skills/lightbox) | Lightbox: a premium 9:16 talking-head short (Reels, TikTok, Shorts). The user talks in their real colour with two-word captions under the... |
| [`live-carousel`](skills/live-carousel) | Make "live carousels" for Instagram (also LinkedIn, TikTok photo mode, Threads), where every slide is a looping 4:5 motion-graphics video... |
| [`manim-video`](skills/manim-video) | Production pipeline for mathematical and technical animations using Manim Community Edition. Creates 3Blue1Brown-style explainer videos, ... |
| [`motion-carousels`](skills/motion-carousels) | Make Instagram (or LinkedIn / TikTok photo-mode) carousels where EVERY slide is a looping motion-graphics video — 1080×1350 MP4s with sof... |
| [`motion-graphics-v3`](skills/motion-graphics-v3) | >- |
| [`motion-prompt-director`](skills/motion-prompt-director) | Turns any product, idea or brief into a complete, production-ready prompt pack for AI video and motion-graphics generators (Google Flow /... |
| [`motion-studio`](skills/motion-studio) | A director's workflow for making high-end motion-graphics videos with Claude at three levels. (1) An aesthetic showreel with no music, (2... |
| [`motiongraphics`](skills/motiongraphics) | >- |
| [`nextphase-long-editing`](skills/nextphase-long-editing) | >- |
| [`nextphase-persa-shorts`](skills/nextphase-persa-shorts) | >- |
| [`nextphase-screenshare`](skills/nextphase-screenshare) | >- |
| [`nextphase-short-editing`](skills/nextphase-short-editing) | >- |
| [`nextphase-studio`](skills/nextphase-studio) | >- |
| [`niche-content-engine`](skills/niche-content-engine) | Finds what is going viral right now in ANY business niche (roofers, dentists, plumbers, realtors, gyms, med spas, landscapers, lawyers, r... |
| [`niche-machine`](skills/niche-machine) | Turns your own GTA 6 (or any game's) gameplay into finished vertical Shorts in seven proven niches - commentary over gameplay (free voice... |
| [`one-prompt-music-video`](skills/one-prompt-music-video) | Make a full music video made 100% in code — no AI images, no AI video, no paid APIs — from any song, and optionally make the song itself ... |
| [`papercut`](skills/papercut) | Papercut: a talking-head or podcast clip cut like an editor's portfolio reel, loud with motion. The 16:9 talk sits in a black 9:16 reel. ... |
| [`persa`](skills/persa) | >- |
| [`persa-short-editing`](skills/persa-short-editing) | >- |
| [`roblox-shorts`](skills/roblox-shorts) | Roblox Shorts v2. Make vertical 9:16 Roblox-style animated shorts on this computer, 100% in code, $0 per video: (1) IN THIS TOWN narrated... |
| [`seamless-carousel`](skills/seamless-carousel) | Make a "seamless" Instagram carousel - one long panorama picture (5 x 1080 by 1350) cut into five 4:5 slides, so cut-out people and props... |
| [`sfx-bgm-architect`](skills/sfx-bgm-architect) | Audio psychology, Foley SFX prompting for Google Flow (zero vocals, zero water sounds), and continuous editorial BGM + transition SFX arc... |
| [`shorts-script-writer`](skills/shorts-script-writer) | Write or rewrite high-retention YouTube Shorts, Reels, and TikTok scripts under 60 seconds in Kanchan's natural Indian English laptop-dem... |
| [`skylight`](skills/skylight) | Skylight: turn a long podcast (a YouTube link or a file) into a premium 9:16 viral clip, all on this computer for $0. Two parts. The podc... |
| [`video-use`](skills/video-use) | Edit any video by conversation. Transcribe, cut, color grade, generate overlay animations, burn subtitles — for talking heads, montages, ... |
| [`viral-animations`](skills/viral-animations) | Writes a complete, paste-ready kit for a viral 15 or 30-second AI animation in one of the two styles going viral right now. (1) Animated ... |
| [`yt-long-script-writer`](skills/yt-long-script-writer) | Write retention-engineered long-form YouTube scripts (5-20+ minutes) in Kanchan's Indian English laptop-demo voice, inspired by Ishan Sha... |
| [`zak`](skills/zak) | >- |
| [`zero-dollar-carousel`](skills/zero-dollar-carousel) | > |
