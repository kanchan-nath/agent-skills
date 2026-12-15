#!/usr/bin/env python3
"""
Sync topics from Google Sheet into the LinkedIn campaign queue.
Generates humanized posts (li-post + li-human) and native LinkedIn card images (render_card.py).
Schedules 2 posts per day with variable timing.
"""

import os
import sys
import csv
import json
import random
import re
import urllib.request
import subprocess
from datetime import datetime, timedelta
from pathlib import Path

SHEET_ID = "1WNCFJRDjpH80oSDc3DgBh_voposA5-KlcZ76FuA-gcg"
SHEET_CSV_URL = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid=0"
GSHEETS_CLI = "/Users/kanchannath/.gemini/antigravity/bin/gsheets"
BASE_DIR = Path("/Users/kanchannath/.gemini/antigravity/scratch/linkedin_campaign")
QUEUE_FILE = BASE_DIR / "campaign_queue.json"
IMAGES_DIR = BASE_DIR / "images"
SKILL_DIR = Path("/Users/kanchannath/.gemini/config/skills/Create_Linkedin_Post")
RENDER_SCRIPT = SKILL_DIR / "scripts" / "render_card.py"
HUMANIZE_SCRIPT = Path("/Users/kanchannath/.gemini/config/skills/li-human/humanize.py")

# Variable timing slots by day of week (hour, minute range)
SLOT_CONFIG = [
    # Day 1: Morning & Afternoon
    {"morning": (8, 45, 9, 30), "afternoon": (13, 15, 14, 0)},
    # Day 2: Early Morning & Evening
    {"morning": (8, 10, 8, 50), "afternoon": (17, 10, 17, 50)},
    # Day 3: Morning & Lunch
    {"morning": (8, 35, 9, 15), "afternoon": (12, 0, 12, 45)},
    # Day 4: Weekend Mid-Morning & Late Afternoon
    {"morning": (10, 15, 11, 15), "afternoon": (16, 30, 17, 30)},
    # Day 5: Weekend Late Morning & Evening
    {"morning": (10, 45, 11, 45), "afternoon": (17, 0, 17, 45)}
]

THEMES = ["indigo", "cobalt", "violet", "emerald", "slate"]

import ssl

def fetch_sheet_rows():
    # Attempt 1: Fetch via gsheets CLI for latest synced state
    if os.path.exists(GSHEETS_CLI):
        res = subprocess.run([GSHEETS_CLI, "readonly", "read", SHEET_ID, "A1:Z50"], capture_output=True, text=True)
        if res.returncode == 0 and res.stdout.strip():
            lines = res.stdout.strip().splitlines()
            if lines:
                headers = [h.strip() for h in lines[0].split("\t")]
                rows = []
                for line in lines[1:]:
                    vals = line.split("\t")
                    row_dict = {}
                    for i, h in enumerate(headers):
                        row_dict[h] = vals[i].strip() if i < len(vals) else ""
                    rows.append(row_dict)
                return rows

    # Fallback to direct export CSV
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(SHEET_CSV_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, context=ctx) as resp:
        content = resp.read().decode("utf-8")
    
    reader = csv.DictReader(content.splitlines())
    return [r for r in reader]

def humanize_text(raw_text):
    if not HUMANIZE_SCRIPT.exists():
        return raw_text
    
    res = subprocess.run(
        [sys.executable, str(HUMANIZE_SCRIPT), "-"],
        input=raw_text,
        capture_output=True,
        text=True
    )
    return res.stdout if res.returncode == 0 else raw_text

def determine_post_type(row):
    """
    Detects whether to use Option A (with image) or Option B (text-only + engagement).
    Inspects any column for preference/type indicators or row values.
    """
    for k, v in row.items():
        if not k:
            continue
        k_clean = k.strip().lower()
        v_clean = str(v).strip().lower()
        if any(h in k_clean for h in ["preference", "type", "format", "media", "option", "image", "mode"]):
            if "without" in v_clean or "no" in v_clean or "text" in v_clean or v_clean == "b":
                return "B"
            if "with" in v_clean or "image" in v_clean or "media" in v_clean or v_clean == "a":
                return "A"

    for v in row.values():
        v_clean = str(v).strip().lower()
        if "without image" in v_clean or "without images" in v_clean or "text only" in v_clean or v_clean == "b":
            return "B"
        if "with image" in v_clean or "with images" in v_clean or v_clean == "a":
            return "A"

    # Default to B (Text-only for high impressions) if not specified
    return "B"

def generate_post_content_a(title, explanation, source_link):
    """Create LinkedIn Post A: Visual post paired with rendered card image."""
    sentences = [s.strip() for s in re.split(r'(?<!\d)\.(?!\d)\s*', explanation) if s.strip()]
    lead_hook = f"Single-model AI architectures are shifting fast." if "Gemini" in title or "Model" in title else f"{title.split(':')[0]} just changed the game."
    
    first_point = sentences[0] + "." if len(sentences) > 0 else explanation
    second_point = sentences[1] + "." if len(sentences) > 1 else ""
    impact_point = sentences[-1] + "." if len(sentences) > 2 else ""

    post_lines = [
        lead_hook,
        "",
        first_point,
        "",
        second_point if second_point else "",
        "",
        impact_point if impact_point else "",
        "",
        "If your team is building autonomous workflows, this is the architecture to watch.",
        "",
        "What is your take on this shift?",
        "",
        "Full technical source and documentation link in the first comment."
    ]
    
    clean_draft = "\n".join([line for line in post_lines if line])
    return humanize_text(clean_draft)

def generate_post_content_b(title, explanation, source_link):
    """Create LinkedIn Post B: Text-only high-engagement post designed to generate comments."""
    sentences = [s.strip() for s in re.split(r'(?<!\d)\.(?!\d)\s*', explanation) if s.strip()]
    clean_title = title.split(':')[0].strip()

    if "Gemini" in title or "Model" in title or "MoE" in title:
        hook = "The price of frontier intelligence is collapsing faster than expected."
    elif "Git" in title or "Codex" in title or "Commits" in title or "Pando" in title:
        hook = "The bottleneck in software engineering is no longer code generation."
    elif "Security" in title or "Flaws" in title or "Cyber" in title or "Exploits" in title:
        hook = "Autonomous agents are breaking traditional vulnerability triage."
    elif "Voice" in title or "Turn Detection" in title or "Scribe" in title:
        hook = "Real-time voice agents finally fixed the awkward silence problem."
    elif "Video" in title or "Omni" in title:
        hook = "Programmable AI video generation just became accessible to everyday developers."
    elif "Verification" in title or "Turing" in title or "Math" in title:
        hook = "Formal verification is emerging as the critical trust layer for autonomous code."
    else:
        hook = "Something significant just shifted in enterprise AI engineering."

    p1 = sentences[0] + "." if len(sentences) > 0 else explanation
    p2 = sentences[1] + "." if len(sentences) > 1 else ""
    p3 = sentences[2] + "." if len(sentences) > 2 else ""

    if "Price" in title or "Pricing" in title or "$0." in title or "MoE" in title or "Carbon" in title:
        q1 = "Are you routing high-volume agent subtasks to lighter models yet, or still relying on a single frontier model?"
        q2 = "What has been the biggest drop in your team's inference bill this quarter? Let's compare notes below."
    elif "Git" in title or "Code" in title or "Pando" in title:
        q1 = "How is your team's CI/CD pipeline handling the surge in agent-generated pull requests?"
        q2 = "Is your Git backend holding up, or are merge conflicts becoming the new bottleneck? Drop your thoughts below."
    elif "Security" in title or "Cyber" in title or "Flaws" in title:
        q1 = "When models can find kernel exploits in minutes, can human security teams realistically keep up without autonomous defenders?"
        q2 = "How are you verifying AI-generated security patches in production today? Curious how other teams approach this."
    elif "Voice" in title or "Audio" in title or "Scribe" in title:
        q1 = "Have you tried context-aware turn detection for voice bots, or are you still relying on silence timers?"
        q2 = "What is the biggest barrier keeping voice agents from feeling truly human in your apps? Let's discuss."
    else:
        q1 = "How is your team adjusting architectural roadmaps around this change?"
        q2 = "What is your biggest open question or bottleneck with this shift? Drop it in the comments below."

    post_lines = [
        hook,
        "",
        f"{clean_title} just dropped, and the numbers are worth analyzing:",
        "",
        p1,
        "",
        p2 if p2 else "",
        "",
        p3 if p3 else "",
        "",
        "Two questions for engineers and founders building in this space:",
        f"1. {q1}",
        f"2. {q2}",
        "",
        "Drop your perspective or current stack in the comments below, let's talk.",
        "",
        "Technical documentation and benchmark source link in the first comment."
    ]

    clean_draft = "\n".join([line for line in post_lines if line])
    return humanize_text(clean_draft)

def calculate_schedule_times(start_date=None, total_posts=10):
    if not start_date:
        start_date = datetime.now() + timedelta(days=1)
    
    times = []
    cur_date = start_date
    posts_scheduled = 0
    day_idx = 0

    while posts_scheduled < total_posts:
        cfg = SLOT_CONFIG[day_idx % len(SLOT_CONFIG)]
        
        # Morning slot
        m_h_min, m_m_min, m_h_max, m_m_max = cfg["morning"]
        m_h = random.randint(m_h_min, m_h_max)
        m_m = random.randint(min(m_m_min, m_m_max), max(m_m_min, m_m_max))
        dt_morning = cur_date.replace(hour=m_h, minute=m_m, second=0, microsecond=0)
        times.append(dt_morning)
        posts_scheduled += 1

        if posts_scheduled >= total_posts:
            break

        # Afternoon slot
        a_h_min, a_m_min, a_h_max, a_m_max = cfg["afternoon"]
        a_h = random.randint(a_h_min, a_h_max)
        a_m = random.randint(min(a_m_min, a_m_max), max(a_m_min, a_m_max))
        dt_afternoon = cur_date.replace(hour=a_h, minute=a_m, second=0, microsecond=0)
        times.append(dt_afternoon)
        posts_scheduled += 1

        cur_date += timedelta(days=1)
        day_idx += 1

    return times

def build_queue():
    BASE_DIR.mkdir(parents=True, exist_ok=True)
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    rows = fetch_sheet_rows()
    pending = [r for r in rows if r.get("Status", "").strip().lower() != "done"]
    
    # Take first topic (already published today) + next 9 topics
    topics_to_schedule = pending[:10]
    
    # Check existing queue
    queue = []
    if QUEUE_FILE.exists():
        with open(QUEUE_FILE, "r", encoding="utf-8") as f:
            queue = json.load(f)

    # Exclude already published
    existing_published_titles = {p["title"] for p in queue if p.get("status") == "published"}

    # Assign schedule starting tomorrow
    tomorrow = datetime.now() + timedelta(days=1)
    sched_times = calculate_schedule_times(start_date=tomorrow, total_posts=len(topics_to_schedule))

    new_queue = [p for p in queue if p.get("status") == "published"]
    next_id = max([p["id"] for p in new_queue], default=0) + 1

    for i, row in enumerate(topics_to_schedule):
        title = row.get("Topic", "").strip()
        if title in existing_published_titles:
            continue

        explanation = row.get("Explanation", "").strip()
        link = row.get("Source Link", "").strip()
        sched_dt = sched_times[i] if i < len(sched_times) else tomorrow + timedelta(days=i)

        post_type = determine_post_type(row)

        if post_type == "A":
            img_filename = f"card_topic_{next_id:02d}.png"
            img_path = IMAGES_DIR / img_filename
            theme = THEMES[i % len(THEMES)]

            # Render image via render_card.py
            p1 = f"{title.split(':')[0]}."
            p2 = f"New AI architecture breakthrough announced."
            p3 = f"Production benchmarks show major speed and cost improvements."

            cmd = [
                sys.executable,
                str(RENDER_SCRIPT),
                "--output", str(img_path),
                "--theme", theme,
                "--p1", p1,
                "--p2", p2,
                "--p3", p3,
                "--showcase-title", title[:32].upper(),
                "--showcase-tag", "VERIFIED BENCHMARK"
            ]
            subprocess.run(cmd, check=True)
            post_text = generate_post_content_a(title, explanation, link)
            final_img_path = str(img_path)
        else:
            # Post B: Text-only high-engagement with conversation questions
            post_text = generate_post_content_b(title, explanation, link)
            final_img_path = None

        item = {
            "id": next_id,
            "title": title,
            "scheduled_for": sched_dt.strftime("%Y-%m-%d %H:%M:%S"),
            "scheduled_iso": sched_dt.isoformat(),
            "status": "scheduled",
            "post_type": post_type,
            "image_path": final_img_path,
            "post_text": post_text,
            "source_link": link
        }
        new_queue.append(item)
        print(f"Scheduled #{next_id:02d} [Post {post_type}]: '{title[:40]}...' for {sched_dt.strftime('%b %d at %I:%M %p')}")
        next_id += 1

    with open(QUEUE_FILE, "w", encoding="utf-8") as f:
        json.dump(new_queue, f, indent=2)

    print(f"\n✅ Total queue built: {len(new_queue)} posts in {QUEUE_FILE}")

if __name__ == "__main__":
    build_queue()
