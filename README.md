# Claude Code & Agent Skills 🧠⚡

[![Skills Count](https://img.shields.io/badge/Skills-23%20Available-blue.svg)](skills.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Compatible](https://img.shields.io/badge/Compatible-Claude%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20OpenHands-orange.svg)](#)
[![Validation](https://github.com/kanchan-nath/claude-code-skills/actions/workflows/validate-skills.yml/badge.svg)](https://github.com/kanchan-nath/claude-code-skills/actions)

A curated, production-ready repository of modular AI agent skills for **Claude Code**, **Google Antigravity**, **Cursor**, **OpenHands**, and other agentic developer tools.

Each skill is self-contained with standardized YAML frontmatter, execution workflows, references, and helper scripts.

---

## 🤖 How to Install Skills with Any AI Agent

Whenever you want an AI agent (Claude Code, Antigravity, Cursor, etc.) to install a skill from this repository, simply paste this prompt:

```text
Please read the repository at https://github.com/kanchan-nath/claude-code-skills
and install the '<skill-name>' skill into my agent skills directory.
```

The agent will read [`skills.json`](skills.json), locate the skill's `directory` (`skills/<skill-name>`) and `files` list (`SKILL.md`, `references/*`, `scripts/*`), and install the entire skill folder (or run `install.sh`) into your local environment so all helper scripts and voice references work out of the box.

### How Any Agent Selects & Executes a Skill From Just the Repo URL

When you paste `https://github.com/kanchan-nath/claude-code-skills` into **Claude Code, ChatGPT, Gemini, or Antigravity** and name a command (like `/opportunity-finder` or `/resume-tailor`):
1. The agent opens [`skills.json`](skills.json) (the machine-readable index) to match your command/task to the exact `path` (`skills/<skill-name>/SKILL.md`).
2. It reads `skills/<skill-name>/SKILL.md` (and any helper scripts under `skills/<skill-name>/scripts/`).
3. It executes that workflow directly (for example: `/opportunity-finder` → paste results into `/resume-tailor`).

```text
Repo: https://github.com/kanchan-nath/claude-code-skills
Read `skills.json`, locate `<skill-name>`, load `skills/<skill-name>/SKILL.md` (and its `scripts/` if present), and run `/<skill-name>` on my input below.
```

---

## ⚡ Quick 1-Command CLI Install

Run directly from your terminal:

```bash
# Install a single skill for Claude Code (~/.claude/skills/)
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/claude-code-skills/main/install.sh | bash -s <skill-name>

# Install a skill for Google Antigravity (~/.gemini/config/skills/)
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/claude-code-skills/main/install.sh | bash -s <skill-name> --target antigravity

# Install all skills at once
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/claude-code-skills/main/install.sh | bash -s -- --all

# List available skills
curl -fsSL https://raw.githubusercontent.com/kanchan-nath/claude-code-skills/main/install.sh | bash -s -- --list
```

---

## 📦 Skills Directory

| Skill Name | Category | Primary Triggers & Commands | Description |
|---|---|---|---|
| [`apply-qa`](skills/apply-qa/SKILL.md) | Career & Jobs | `/apply-qa`, `"answer this application question"` | Answers job, internship, and hackathon form questions in a truthful, humanized first-person voice using `know_about_me` without fabricating missing skills. |
| [`cold-email`](skills/cold-email/SKILL.md) | Outreach | `"cold email"`, `"outreach email"`, `"style this email"` | Builds visually styled HTML cold-outreach emails with vector branding, CTA buttons, and plain-text fallback. |
| [`content-ideas`](skills/content-ideas/SKILL.md) | Content & Media | `/content-ideas`, `"pull content ideas"`, transcript `.txt` / text | Turns video transcripts (pasted text or uploaded `.txt` files) into trackable content-idea rows in Notion. |
| [`create-linkedin-post`](skills/create-linkedin-post/SKILL.md) | Social Publishing | `"create a LinkedIn post"`, `"write a post for LinkedIn"` | End-to-end LinkedIn post workflow: humanized draft, AI vs human review, image/carousel generation, and scheduling. |
| [`dsa`](skills/dsa/SKILL.md) | Software Development | `/dsa`, LeetCode links, `"help me solve this dsa"` | DSA & LeetCode micro-step coach that guides you through problem-solving step by step without spoiling the solution. |
| [`git-sync-loop`](skills/git-sync-loop/SKILL.md) | Repo & Skill Ops | `/git-sync-loop`, `"one change one commit one push"` | Graph-indexed multi-repo Git syncer for Coding folders; commits and pushes every dirty file individually in a 1-change = 1-commit = 1-push loop. |
| [`hackathon-winner`](skills/hackathon-winner/SKILL.md) | Career & Jobs | `/hackathon-winner`, `"win this hackathon"` | 5-member autonomous hackathon team (Strategist, Architect, Builder, Judge Auditor, Video Educator) for Gemini Desktop. |
| [`hashnode`](skills/hashnode/SKILL.md) | Technical Writing | `/hashnode`, `"write a blog on X"`, `"turn this code into a blog"` | Long-form technical blog posts for Hashnode optimized for search rankings, retention, and readability. |
| [`job`](skills/job/SKILL.md) | Career & Jobs | `/job`, `"write outreach for this job"`, application questions | Recruiter outreach messages and tailored job application answers in down-to-earth, natural English. |
| [`linkedin-humanizer`](skills/linkedin-humanizer/SKILL.md) | Content & Review | `"humanize"`, `"sounds like AI"`, `"remove AI slop"` | De-slops LinkedIn drafts against a 5-check detection panel and runs a strict editor review loop. |
| [`linkedin-orchestrator`](skills/linkedin-orchestrator/SKILL.md) | Social Publishing | `"post to linkedin"`, `"linkedin orchestrator"` | Automates LinkedIn API authentication, draft verification, linter scoring (100/100 SHIP), and publishing. |
| [`linkedin-post-image`](skills/linkedin-post-image/SKILL.md) | Media Design | `"post image"`, `"carousel design"`, `"visual asset"` | Generates styled image templates and visual assets for high-performing LinkedIn posts and carousels. |
| [`motion-prompt-director`](skills/motion-prompt-director/SKILL.md) | AI Video & Motion | `"write a Flow prompt"`, `"storyboard this"`, `"motion prompt"` | Production-ready prompt pack for AI video and motion graphics (Google Flow, Runway, Kling, Sora, Luma, Pika). |
| [`opportunity-finder`](skills/opportunity-finder/SKILL.md) | Career & Jobs | `/opportunity-finder`, `"find opportunities"`, `"scan this tab"` | Dynamic opportunity scout for Internshala, Indeed, Naukri (paid Frontend/Backend/Full Stack roles), and Unstop (free online solo hackathons with certificates). |
| [`referral`](skills/referral/SKILL.md) | Career & Outreach | `"referral"`, `"refer a friend"`, `"invite link"` | Click-worthy referral promotion packages: LinkedIn post + companion WhatsApp forward message. |
| [`resume-tailor`](skills/resume-tailor/SKILL.md) | Career & Jobs | `/resume-tailor`, `"tailor my resume"`, `"opportunity-finder results"` | Visits pasted job URLs, aligns `know_about_me` into 1-page high-ATS PDFs, and bundles per-company folders into a `.zip`. |
| [`seo`](skills/seo/SKILL.md) | Web Development | `/seo`, `"seo review"`, `"audit this file for seo"` | Technical SEO auditor for frontend files (Next.js, HTML) and full repository audits with prioritized fixes. |
| [`shorts-script-writer`](skills/shorts-script-writer/SKILL.md) | Video & Scriptwriting | `/shorts-script-writer`, `"shorts script"`, `"under 60s"` | High-retention YouTube Shorts & Reels scripts (<60s) in Kanchan's Indian English laptop-demo voice with deterministic 21-formula hook scoring. |
| [`sparke-codestyle`](skills/sparke-codestyle/SKILL.md) | Backend Architecture | `"sparke codestyle"`, backend code reviews | Backend codestyle and architectural standard enforcement (Express, Zod, BullMQ, Mongoose, Prisma). |
| [`sync-hackathons`](skills/sync-hackathons/SKILL.md) | Career & Jobs | `/sync-hackathons`, `"sync hackathons to notion"` | Audits Unstop/hackathon URLs for rules, certificates, and judging criteria, then syncs rows into Notion Hackathons Tracker. |
| [`sync-internships`](skills/sync-internships/SKILL.md) | Career & Jobs | `/sync-internships`, `"sync internships to notion"` | Audits live job URLs for missed unlearned skills, selects best 1-page PDFs, and uploads rows + PDFs into Notion. |
| [`update-claude-skills`](skills/update-claude-skills/SKILL.md) | Repo & Skill Ops | `/update-claude-skills`, `"update skill"`, `"add skill to repo"` | Autonomous ingest and sync workflow for publishing updated or new skills to this repository and GitHub. |
| [`yt-long-script-writer`](skills/yt-long-script-writer/SKILL.md) | Video & Scriptwriting | `/yt-long-script-writer`, `"long video script"`, `"youtube script"` | Retention-engineered long-form YouTube scripts in Kanchan's Indian English laptop-demo voice with `hookscore.py`, open loops, pattern interrupts, and `retention_check.py`. |

---

## 📂 Repository Layout

```text
claude-code-skills/
├── .github/
│   └── workflows/
│       └── validate-skills.yml    # CI frontmatter & schema validator
├── skills/
│   ├── cold-email/
│   │   └── SKILL.md
│   ├── content-ideas/
│   │   └── SKILL.md
│   ├── create-linkedin-post/
│   │   ├── SKILL.md
│   │   ├── assets/
│   │   ├── references/
│   │   └── scripts/
│   ├── ... (each skill in its own directory)
│   └── sparke-codestyle/
│       └── SKILL.md
├── install.sh                     # Posix CLI installer
├── skills.json                    # Machine-readable registry for agents
├── LICENSE                        # MIT License
└── README.md                      # Documentation & Catalog
```

---

## 🛠 Manual Installation Paths

You can also install any skill manually by copying its directory from `skills/<skill-name>`:

| Tool | Installation Directory |
|---|---|
| **Claude Code** (Global) | `~/.claude/skills/<skill-name>/` |
| **Claude Code** (Project) | `./.claude/skills/<skill-name>/` |
| **Google Antigravity** (Global) | `~/.gemini/config/skills/<skill-name>/` |
| **Google Antigravity** (Workspace) | `./.gemini/skills/<skill-name>/` |
| **Cursor / Windsurf / Codex** | `./.skills/<skill-name>/` |

---

## ➕ Adding a New Skill

1. Create a folder in `skills/<new-skill-name>/`.
2. Add a `SKILL.md` with valid YAML frontmatter:
   ```yaml
   ---
   name: new-skill-name
   description: Clear trigger conditions and instructions for the agent.
   ---

   # Skill Title
   Instructions go here...
   ```
3. Run `python3 -c "import json; ..."` or update [`skills.json`](skills.json).
4. Commit and push to GitHub.

---

## 📄 License

[MIT](LICENSE) © [Kanchan Nath](https://github.com/kanchan-nath)

<!-- AUTHOR_START -->
---

## 👨‍💻 Author & Maintainer

### **Kanchan Nath**
Full-Stack Engineer & AI Builder | Founder @ [StudeQ](https://studeq.onrender.com) | Creator @ [The Rover Kanchan](https://www.youtube.com/channel/UCAwncfqYOJwAY8yAnF5_hMQ)

> Hey, I'm Kanchan. I run [The Rover Kanchan](https://www.youtube.com/channel/UCAwncfqYOJwAY8yAnF5_hMQ), where I talk about AI and tech in English — the kind of stuff I wish someone had explained to me when I started: how LLMs actually work under the hood, practical dev tutorials, and the real (often messy) lessons from building things in production.
> 
> By day, I'm a full stack engineer, and I'm the solo founder behind [StudeQ](https://studeq.onrender.com), an AI-powered study platform with notes, quizzes, flashcards, and PDF chat that I built from scratch, start to finish. I'm doing all this while still in college, pursuing my B.Tech in Biotechnology at NIT Durgapur. I also spend some time training and evaluating AI models part time at Outlier AI.
> 
> For business stuff, reach me at [kanchannath.webdev@gmail.com](mailto:kanchannath.webdev@gmail.com).

### 🌐 Connect With Me

[![YouTube](https://img.shields.io/badge/YouTube-The_Rover_Kanchan-FF0000?style=flat&logo=youtube&logoColor=white)](https://www.youtube.com/channel/UCAwncfqYOJwAY8yAnF5_hMQ)
[![Portfolio](https://img.shields.io/badge/Portfolio-kanchan--nath.github.io-blue?style=flat&logo=Google-Chrome&logoColor=white)](https://kanchan-nath.github.io/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-kanchan--nath-blue?style=flat&logo=linkedin)](https://www.linkedin.com/in/kanchan-nath/)
[![GitHub](https://img.shields.io/badge/GitHub-kanchan--nath-181717?style=flat&logo=github)](https://github.com/kanchan-nath)
[![X (Twitter)](https://img.shields.io/badge/X-@KanchanNathDev-black?style=flat&logo=x)](https://x.com/KanchanNathDev)
[![Instagram](https://img.shields.io/badge/Instagram-@hey.kanchan05-E4405F?style=flat&logo=instagram&logoColor=white)](https://www.instagram.com/hey.kanchan05/)
[![Blog](https://img.shields.io/badge/Hashnode-kanchannath-2962FF?style=flat&logo=hashnode)](https://kanchannath.hashnode.dev/)
[![LeetCode](https://img.shields.io/badge/LeetCode-kanchan--nath-FFA116?style=flat&logo=leetcode)](https://leetcode.com/u/kanchan-nath/)

<!-- AUTHOR_END -->
