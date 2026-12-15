---
name: publish-daily-blog
description: Autonomous daily SEO blog pipeline for ScanBeforeEat. Discovers low-competition long-tail keywords with PubMed evidence, writes humanized YMYL articles (no em-dashes, no AI slop), connects Stitch visual assets, updates frontend/src/content/blog/index.ts, and verifies Next.js build. Trigger with /publish-daily-blog or 'publish daily blog'.
license: MIT
metadata:
  version: 1.1.0
  author: ScanBeforeEat
  category: marketing
---

# ScanBeforeEat Daily SEO Blog Publisher

This skill automates the complete daily SEO pipeline for **ScanBeforeEat** using Gemini 3.8 Flash (High):
1. **Part A (Keyword Discovery)**: Finds low-competition long-tail queries and live PubMed research papers.
2. **Part B (Authoritative Generation)**: Writes 1,800+ word, high-retention, humanized food toxicology articles.
3. **Part C (Quality Guard Review)**: Audits against `quality_rules.json` to block past mistakes and fake credentials.
4. **Part D (Publishing & Verification)**: Syncs TypeScript blog definitions, updates `sitemap.xml`, and verifies build.

---

## Operational Execution Protocol

When triggered by the user (`/publish-daily-blog` or "write today's blog"):

### Step 1: Run Keyword Discovery (Part A)
Execute the discovery engine to get the day's winning topic:
```bash
python3 /Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/daily_runner.py --step discover
```
Read the generated output file at `/Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/current_topic.json`.

### Step 2: Write the High-Authority YMYL Article
Write a comprehensive, scientifically validated blog post adhering strictly to the **ScanBeforeEat Editorial Guidelines**:

1. **Persona & Real Scientific Authorship (Zero Fake Personas)**:
   - **Author**: Must be the REAL, verified academic researcher or toxicologist whose primary study is cited (e.g. `Dr. Benoit Chassaing, Ph.D.`, `Dr. Carlos Monteiro, M.D., Ph.D.`, or `Dr. Kevin Hall, Ph.D.`), with their real institutional affiliation (e.g. Inserm, University of São Paulo, NIH).
   - **STRICT PROHIBITION**: NEVER list the founder (Kanchan Nath) as an author on biological or medical topics. NEVER link to `know_about_me` in blog articles.
   - **Review Board**: NEVER claim ScanBeforeEat has an in-house medical board or scientific team. Transparently label as: `Peer-Reviewed Academic Literature Synthesis (Inserm / PubMed)` or `Independent Toxicology Synthesis`.

2. **Strict Humanizer Constraints (Zero AI Slop)**:
   - **NO Em-Dashes (`—`)**: Never use an em-dash. Use commas, hyphens, or parentheses instead.
   - **NO Hashtags**: Never use `#` tags in the text body or title.
   - **Banned Fluff Words**: Strictly avoid words like `delve`, `tapestry`, `vital`, `game-changer`, `crucial`, `moreover`, `furthermore`, `testament`.
   - **Natural Tone**: Write in an authoritative, clinical yet accessible investigative journalism tone.

3. **Mandatory Backlinks & Citations**:
   - **At Least 3 High-DA (>85) External Backlinks**:
     - Nature / Springer (`https://www.nature.com`) (DA 95)
     - The BMJ (`https://www.bmj.com`) (DA 93)
     - PubMed / NIH (`https://pubmed.ncbi.nlm.nih.gov`) (DA 95)
     - EFSA (`https://www.efsa.europa.eu`) (DA 88)
     - WHO (`https://www.who.int`) (DA 94)
     - Inserm (`https://www.inserm.fr/en/`) (DA 85)
   - **At Least 2 Internal Links to ScanBeforeEat Tools**:
     - Free Web Scanner: `[ScanBeforeEat Free Scanner](/scanner)`
     - Ultra-Processed Foods Guide: `[NOVA-4 UPF Breakdown](/upf-guide)`
     - Banned Additives Database: `[Banned Additives Library](/additives)`

4. **Formatting Rules (Prevent Text Swallowing)**:
   - Every `### ` sub-heading must be followed by a double newline `\n\n` before the paragraph.
   - All links must use markdown format `[Anchor Text](URL)`.

### Step 3: Run Quality Guard Review Agent (Quality Gate)
Before publishing, save the draft to `scripts/seo-pipeline/draft.json` and run:
```bash
python3 /Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/quality_guard.py /Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/draft.json
```
If this audit fails, fix the reported errors immediately before proceeding.

### Step 4: Validate and Ingest
```bash
python3 /Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/daily_runner.py --step publish --post-json /Users/kanchannath/Coding/scanbeforeeat/scripts/seo-pipeline/draft.json
```

### Step 5: Verification & Git Commit
1. Verify Next.js types:
   ```bash
   cd /Users/kanchannath/Coding/scanbeforeeat/frontend && npx tsc --noEmit
   ```
2. Commit and push:
   ```bash
   cd /Users/kanchannath/Coding/scanbeforeeat && git add frontend/src/content/blog/index.ts frontend/public/sitemap.xml frontend/public/blog/ && git commit -m "feat(blog): publish authoritative article on <keyword>" && git push
   ```
3. Present the live URL (`https://scanbeforeeat.onrender.com/blog/<slug>`) and GitHub PR link to the user.
