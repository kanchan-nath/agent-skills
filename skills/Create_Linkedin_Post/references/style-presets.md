# Style Presets (Native LinkedIn Post Format Only)

All posts use the verified **Native LinkedIn Floating Card Format** rendered via headless Chrome.
All generic multi-slide carousels and synthetic AI templates have been deprecated and deleted.

---

## The Standard: Native LinkedIn Floating Card on Solid Canvas

The only permitted format for all single-image posts:

- **Dimensions:** 1080×1350 px (4:5 vertical, maximum dwell time on mobile feed).
- **Background:** Solid radial canvas (`indigo`, `cobalt`, `violet`, `emerald`, or `slate`).
- **White Card:** Rounded corners (`border-radius: 28px`), multi-layer soft drop shadow, 1px white inset border.
- **Author Identity:**
  - Real Base64 profile photo (`assets/kanchan_avatar.png`)
  - Name: `Kanchan Nath • 1st`
  - Headline: `Founder @StudeQ | Building High Concurrency Backend Systems & AI Agents`
  - Timestamp: `2h • Edited • 🌐`
  - Actions: `+ Follow` pill and `...` menu
- **Body Content:** High-contrast topic hook with LinkedIn blue accent (`#0A66C2`) on primary keywords.
- **Technical Feature Widget:** Embedded dark slate container (`#0F172A`) showcasing benchmarks, SVG vector icons (chip, latency, cost savings, data security), and `PRODUCTION VERIFIED` badge.
- **Social Proof:** Clustered reaction badges (`👍 ❤️ 👏 1,842`) and `264 comments • 92 reposts`.
- **Mobile Bottom Bar:** User avatar with dropdown arrow `▾`, `👍 434`, `💬 69`, `🔁 4`, `✈️`, and reaction cluster on far right.
- **Rendering Engine:** `python scripts/render_card.py --output output.png --theme indigo`
