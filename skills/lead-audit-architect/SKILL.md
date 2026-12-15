---
name: lead-audit-architect
description: Stage 2 deep business audit skill for Kanchan's freelance outreach. Audits Google Maps GBP, Website conversion/enquiry leaks, instant customer assurance, visitor drop-off tracking & 24/7 AI bot readiness, direct Google Search organic rank, mobile SEO/schema, 1-tap review collection CTA, and FB/IG social activity. Writes all audit results directly to the AI-readable Stage 2 Audit tab in Google Sheets (1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw) — never to local files.
---

# Stage 2: Lead Audit & Value-Add Architect

Deeply inspect leads from `Lead Pipeline` (`1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw`) and write AI-readable, actionable audit rows directly into the **`Stage 2 Audit`** tab so downstream Demo Builder & Cold Email agents can act immediately.

> **Strict Storage & Batch Rules:**
> - **Storage:** Do **NOT** save Stage 2 research into local markdown/JSON files. All Stage 2 audit outputs go **directly into Google Sheets (`Stage 2 Audit!A:O`)**.
> - **Batch Size (`1–5` Leads Max):** Never run shallow bulk sweeps across 50–100 leads at once. Always pick **1 to 5 leads per run** (default **5**, or **1** for ultra-deep single-business research) and verify **every** parameter deeply (live GBP page via browser, live mobile site, exact Google Search rank for their town, and real FB/IG activity/last-post check).

## Dynamic Adaptation Rule
Adapt checks and recommendations by **Business Type** (emergency trade vs appointment clinic vs local service) and **Maturity Tier** (`NO_WEBSITE` / `HTTP_NO_SSL` vs established `100–1,000+` review site).

## 5 Audit Dimensions (20 Checks)

### A. Conversion, Enquiry Leak & Customer Assurance
1. Dedicated website presence (vs none / social-only / directory-only)
2. Valid HTTPS / SSL
3. Mobile above-the-fold `Call` + `Quote / WhatsApp` CTA
4. Sticky mobile action bar
5. Quote form friction (`<= 4` fields, working, no heavy CAPTCHA)
6. Instant lead routing (SMS / WhatsApp / Google Sheet)
7. **Instant Customer Assurance:** Immediate auto-confirmation to the user (SMS / WhatsApp / Email) so they stop calling competitors

### B. Owner Visibility, AI Bot & Direct Google Organic Rank
8. Visitor & drop-off tracking (`GA4`, `PostHog`, `Clarity`)
9. Form abandonment / exit-intent callback capture
10. 24/7 AI / guided enquiry bot (after-hours pricing, area, booking)
11. **Direct Google Search Organic Rank:** Position on regular Google Search for `"<service> near <city>"` (`Top 3`, `Pos 4-10`, `Page 2+`, `Not in Top 20`)
12. Mobile-friendliness & SEO (`seo-technical`, `seo-page`, `seo-sxo`)

### C. Technical, Speed & Schema (`seo-performance`, `seo-schema`)
13. Mobile speed / Core Web Vitals (LCP, load time)
14. Clickable `tel:` & `mailto:` links
15. `LocalBusiness` / trade-specific `JSON-LD` schema

### D. Google Maps / GBP, Review CTA & Social Activity (`seo-local`, `seo-maps`)
16. GBP website & booking link completeness
17. Primary & secondary GBP categories
18. Owner review reply rate & profile freshness
19. **Frictionless 1-Tap Review Collection CTA:** Direct `https://search.google.com/local/writereview?placeid=<PLACE_ID>` link via post-job SMS/WhatsApp (online) + QR/NFC card (offline)
20. **Facebook & Instagram Activity:** Active FB Page/Group or IG linked and posting recently

## Deterministic Script
Run the pre-audit script on any public website URL:
```bash
python3 /Users/kanchannath/Coding/enquiry-leak-outreach/scripts/audit_site_stage2.py "<website_url>"
```

## Google Sheet Output Contract (`Stage 2 Audit!A:O`)
- `A`: `Rank`
- `B`: `Business Name`
- `C`: `Business Type`
- `D`: `City`
- `E`: `Maps Rating / Reviews`
- `F`: `Google Search Rank`
- `G`: `Site Tech & Speed`
- `H`: `Enquiry & Assurance`
- `I`: `Tracking & AI Bot`
- `J`: `GBP & Review System`
- `K`: `Social (FB / IG)`
- `L`: `Recommended Tier` (`TIER_1_LEAK_FIX` | `TIER_2_AI_BOT_SEO_REVIEWS` | `TIER_3_FULL_REVAMP`)
- `M`: `Top 3 Problems (AI)`
- `N`: `Exact Offer to Build & Pitch`
- `O`: `Agent Pipeline Status` (`AUDITED` -> `DEMO_BUILT` -> `EMAIL_DRAFTED` -> `SENT`)
