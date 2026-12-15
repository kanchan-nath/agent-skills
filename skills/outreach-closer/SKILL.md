---
name: outreach-closer
description: Stage 3 psychologically-engineered cold outreach skill for Kanchan's Enquiry Leak Fix & Tier 2 upgrades. Processes 5 deeply-audited leads per batch from Stage 2 Audit, writes single-sentence spaced plain-text emails with localized inflation-adjusted price-loss anchors (UK £200–£250+, US $250–$350+, AU A$300–A$400+), runs email_sequence_analyzer.py, enforces the 7-day Option A permission-first test, and logs drafts into Google Sheets (1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw). Never auto-sends.
---

# Stage 3: Psychological Cold Outreach & Closer

Convert `Stage 2 Audit` findings (`BATCH_X | DEEP_AUDITED`) into high-reply, plain-text cold email sequences in **batches of 5 leads**.

> **Strict Rules:**
> - **Batch Size:** Always process **5 leads per batch** (`Batch 1`, `Batch 2`, ...) for maximum personalization.
> - **Draft-First Safety:** **Never** send emails automatically. Log drafts to `Outreach Log` (`DRAFTED`) and update `Stage 2 Audit` status to `EMAIL_DRAFTED`.
> - **Format:** 100% **plain text** (no HTML newsletter templates, no heavy styling). **Single-sentence spaced lines** (1 short sentence per line + blank line between every sentence, `45–70` words total).
> - **Humanizer Gate (`li-human`):** **ZERO em-dashes (`—`), ZERO en-dashes (`–`), ZERO AI slop words.** Use natural local English (UK: `Cheers,\nKanchan`, `ringing around`, `enquiries`; US: `Thanks,\nKanchan`, `calling around`; AU: `Cheers,\nKanchan`). Score with `~/.gemini/config/skills/li-human/detect.py` (target `70+ PASS`).

## 1. Psychological Framework (`marketing-psychology` + `cold-email`)

Every Email #1 must combine:
1. **Specific Local Observation + Competitor FOMO:** Name their exact leak from `Stage 2 Audit` and a real local competitor ranking above them (if `Not in Top 10`).
2. **Localized Inflation-Adjusted Price-Loss Anchor (2026):**
   - **UK:** `£200+` (standard plumbing/repairs) or `£250+` (24h emergency/boiler)
   - **US:** `$250+` (standard) or `$350+` (emergency HVAC/plumbing)
   - **AU:** `A$300+` (standard) or `A$400+` (emergency)
3. **Micro-Commitment Ask (Option A — 7-Day Test):**
   - **Days 1–7:** Zero attachments and zero links in Email #1. End with: *"Want me to send the before/after mockup image?"*
   - **When they reply "Yes":** Send the tailored before/after mobile mockup image AND build the live Next.js demo.
   - **Follow-Up 1 (Day 4):** Attach 1 lightweight before/after mobile mockup image generated from their real site/GBP.
   - **Follow-Up 2 (Day 9):** Polite 2-line breakup.
   - **Day 7 Pivot Gate:** If 0 replies after 7 days on Option A, switch Email #1 to **Option B** (attach the before/after mockup directly in Email #1).

## 2. Quality Gate (`email_sequence_analyzer.py`)
Score every drafted sequence before logging:
```bash
python3 ~/.gemini/claude-skills/.gemini/skills/cold-email/scripts/email_sequence_analyzer.py <sequence.json>
```
Target score: `>= 75/100` with `0` spam triggers.

## 3. Google Sheet & Stage 4 Gmail Draft Sync
- **Spreadsheet ID:** `1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw`
- **Append drafts** to `Outreach Log!A:O` (`Reply Status = DRAFTED`).
- **Update** `Stage 2 Audit!O<row>` to `BATCH_<N> - EMAIL_DRAFTED`.
- **Stage 4 (Gmail Draft Sync):** Create 100% plain-text drafts directly in Gmail (`never --html`, `never --md`, `never auto-send`):
  ```bash
  gmail mutate create-draft --to "<email>" --subject "<subject>" --body "<single-sentence spaced plain text>"
  ```
  If `gmail` CLI is unavailable in an external tool (e.g., Gemini Desktop without Gmail MCP), keep drafts in `Outreach Log!O` for manual paste or `.eml` export.
