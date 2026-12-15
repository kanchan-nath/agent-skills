---
name: publish-daily-blog-studeq
description: Autonomous daily SEO blog pipeline for StudeQ (https://studeq.onrender.com). Discovers low-competition long-tail study/edtech keywords with PubMed & OpenAlex evidence, writes humanized cognitive-science articles (no em-dashes, no AI slop), audits via quality_guard.py, injects into landing/src/data/articles.js, and verifies Next.js static export + tests. Trigger with /publish-daily-blog-studeq or "publish today's StudeQ blog".
license: MIT
metadata:
  version: 1.0.0
  author: StudeQ
  category: marketing
---

# StudeQ Daily SEO Blog Publisher

Automates the complete daily SEO & GEO pipeline for **StudeQ** (`landing/` Next.js static export at `/Users/kanchannath/Coding/StudeQ-App`):
1. **Part A (Keyword & Evidence Discovery)**: Finds low-competition long-tail study/AI-learning queries via Google Autocomplete and fetches live peer-reviewed cognitive science studies from PubMed + OpenAlex.
2. **Part B (Humanized Article Generation)**: Writes a 1,000+ word, evidence-backed, humanized article in `/Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/draft.json`.
3. **Part C (Quality Guard Gate)**: Audits `draft.json` against `quality_rules.json`.
4. **Part D (Static Export & Verification)**: Injects into `landing/src/data/articles.js`, runs `npm run build` and `npm test` in `landing/`.

---

## Operational Execution Protocol

### Step 1: Discover Today's Winning Topic (Part A)
```bash
python3 /Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/daily_runner.py --step discover
```
Read `/Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/current_topic.json`.

### Step 2: Draft `/Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/draft.json`
Write a 950+ word humanized article matching `landing/src/data/articles.js` schema (`slug`, `route`, `kind: "blog"`, `category`, `readingTime`, `publishedAt`, `updatedAt`, `author: "Kanchan Nath"`, `featured: false`, `title`, `description`, `h1`, `takeaway`, `sections` >= 4, `faqs` >= 2).
- Zero em-dashes (`—`), zero AI slop words, zero code fences.
- At least 2 internal StudeQ links (`/features/note/`, `/features/quiz/`, `/features/flashcard/`, `/features/notebook/`, `/ai-for-study/`, `/best-free-ai-tools/`, `/pricing/`). Never use relative `/register`, `/login`, `/signup`, or `/dashboard/` links.
- At least 2 real PubMed / OpenAlex / DOI academic citations from `current_topic.json`.

### Step 3: Run Quality Guard Gate
```bash
python3 /Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/quality_guard.py /Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/draft.json
```

### Step 4: Publish, Build Static Export & Verify
```bash
python3 /Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/daily_runner.py --step publish --post-json /Users/kanchannath/Coding/StudeQ-App/scripts/seo-pipeline/draft.json
```

### Step 5: Commit & Push
```bash
cd /Users/kanchannath/Coding/StudeQ-App && git add landing/src/data/articles.js scripts/seo-pipeline/current_topic.json scripts/seo-pipeline/draft.json && git commit -m "feat(blog): publish SEO guide on <slug>" && git push
```
Present the live URL (`https://studeq.onrender.com/blog/<slug>/`).
