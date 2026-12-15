---
name: enquiry-leak-outreach
description: End-to-end client acquisition skill for Kanchan's Enquiry Leak Fix + GBP Optimization freelance offer targeting US/UK/AU local businesses, with cold email templates, Google Sheets tracking (1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw), and 50/100-send niche pivot analysis. Trigger on /enquiry-leak-outreach, "analyze my outreach sheet", "log cold outreach", or "find freelance clients".
---

# Enquiry Leak Outreach & Niche Tracker

Operational playbook for Kanchan Nath's freelance client acquisition outside Upwork/job boards.

## 1. Core Offer Strategy

- **Lead Offer (Path 1 + Path 2 Bundled): Enquiry Leak Fix**
  - **Problem ("The Leak"):** Prospects find a local business on Google Maps on mobile, tap Website, and hit a slow page, buried phone number, or broken form — so they hit Back and call a competitor.
  - **Deliverable (2–4 hrs using Kanchan's stack):**
    1. Fast mobile landing page (`Next.js` + `Tailwind`, `<1s` load).
    2. Sticky 1-tap action bar at top/bottom of mobile screen.
    3. 3-field quote form (`Name`, `Phone`, `Issue`) that alerts the owner and logs every lead into a Google Sheet.
    4. Google Business Profile (GBP) cleanup (hours, services, website/booking link).
  - **Rule:** Never sell standalone GBP optimization (crowded, low-ticket, suspension risk). Use the 45-second before/after preview as the **hook**, then sell the full Enquiry Leak Fix bundle (\$300–\$800+).
- **Regional CTA Rule:**
  - **UK & AU:** Pitch `Tap-to-Call + WhatsApp + Quote Form`.
  - **US:** Pitch `Tap-to-Call + Instant Quote Form (SMS/Email/Google Sheet)` — US trades rarely use WhatsApp for business.
- **Parallel Higher-Margin Test (Path 3):**
  - **Backend / AI Automation** for small agencies & solo SaaS founders (`Node.js`, `Express`, `BullMQ`, `Groq/LLMs`, `Razorpay`) at \$500–\$2,500.

## 2. Target Niches (US / UK / AU — Highest Reply Rate)

Focus on owner-operated businesses in mid-size cities (e.g., Austin, Bristol, Perth, Leeds) where 1 missed customer = \$200–\$3,000 lost:

1. **Plumbers, Electricians, HVAC / AC Repair** (1–5 vans)
2. **Roofers, Tree Services, Fencing / Landscaping**
3. **Auto Detailing, Mobile Mechanics, Dent Repair**
4. **Independent Dentists, Chiropractors, Physios** (1–2 doctors)
5. **Carpet Cleaning, Pest Control, End-of-Lease Cleaning**

**Qualification Filter on Google Maps:**
- 20–200 reviews, 3.9–4.7 stars, recent reviews within 30 days.
- Slow/broken mobile site, Wix/GoDaddy clutter, no sticky Call/Quote CTA, or Facebook-only link.
- **Avoid:** Franchises/chains, restaurants/cafes, realtors, and listings with `< 10` reviews.

## 3. Cold Email Sequence (3-Touch)

Follow `cold-email` principles: short, peer tone, specific observation, 1 low-friction ask. **Do NOT build a custom Loom/mockup until the prospect replies "yes".**

- **Email 1 (Day 1)**
  - Subject: `quick question about [Business Name]`
  - Body:
    > Hi [Name],
    >
    > Looked up [Business Name] on Google Maps in [City] — noticed your mobile page takes a while to load and there's no quick [call/quote | WhatsApp/quote] button at the top.
    >
    > I mocked up a faster mobile enquiry page + cleaned GBP preview for you so customers can reach you in 1 tap.
    >
    > Want me to send the 45-second preview link?
    >
    > — Kanchan

- **Follow-Up 1 (Day 4)**
  > Hi [Name], bumping this once — happy to send the free 45-second mockup of [Business Name]'s mobile enquiry page if you're open to a look.

- **Follow-Up 2 / Breakup (Day 9)**
  > Hi [Name], assuming fixing mobile enquiries isn't a priority right now. I'll close the loop here — reach out anytime if you want the mockup later.

## 4. Local Workspace & Google Sheets Tracking

- **Local Workspace:** `/Users/kanchannath/Coding/enquiry-leak-outreach/`
  - `leads/` — Local lead batches (e.g., `uk-nottingham-plumbers-batch1.md`) before/during site verification.
  - `logs/` — Daily activity, bounce/reply notes, and 50/100-send post-mortems (`activity.md`).
  - `templates/` — Reusable Next.js + Tailwind mobile Enquiry Leak Fix demo template(s).
- **Spreadsheet:** `Cold Outreach & Niche Tracker`
- **Spreadsheet ID:** `1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw`
- **URL:** `https://docs.google.com/spreadsheets/d/1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw/edit`
- **Tabs:**
  - `Outreach Log` (`A1:O`): `Date Sent`, `Niche`, `Offer Path`, `Business Name`, `Contact Name`, `Email / Channel`, `City / Country`, `Proof / Demo Link`, `Follow-Up 1 Date`, `Follow-Up 2 Date`, `Reply Status`, `Call Booked`, `Deal Won`, `Revenue`, `Notes`
  - `Niche Scorecard` (`A1:I`): Live `COUNTIFS` formulas calculating `Total Sent`, `Bounced`, `Replies`, `Reply Rate`, `Calls Booked`, `Deals Won`, and `Pivot Signal`.

### Pivot Decision Rules
- `< 50` valid sends -> `TESTING (<50)`
- `>= 50` valid sends & `< 2%` reply rate -> `WEAK (<2%) - CHANGE ANGLE`
- `>= 100` valid sends & `0` replies -> `KILL / PIVOT NICHE`
- `>= 50` valid sends & `>= 2%` reply rate -> `KEEP & SCALE`

### Workflow Commands (via `gsheets` CLI)
- **Read Scorecard:**
  ```bash
  gsheets readonly read 1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw "Niche Scorecard!A1:I20"
  ```
- **Read Outreach Log:**
  ```bash
  gsheets readonly read 1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw "Outreach Log!A1:O200"
  ```
- **Append New Outreach Rows:**
  Use `gsheets mutate append 1_KucSK3emaNafY2qnXTZGgfaNsl5WMV_qpMku5HlVZw "Outreach Log!A:O" "<comma-separated-row>"`.
- **Analyze Sheet Request:**
  When Kanchan asks to analyze his outreach sheet, read both `Niche Scorecard` and `Outreach Log`, diagnose whether the bottleneck is niche, subject/open, or CTA/offer, and recommend which niche to kill, tweak, or scale.
