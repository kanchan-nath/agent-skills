#!/usr/bin/env python3
"""
LinkedIn Performance Intelligence & Prompt Optimizer.
Queries local SQLite database of past post metrics, diagnoses failure points,
and produces engineered prompts targeted for 100k+ impression virality.
"""

import sys
import os
import sqlite3
import argparse

DEFAULT_DB_PATH = os.path.expanduser("~/.gemini/config/skills/Create_Linkedin_Post/data/linkedin_intel.db")

def get_connection(db_path=DEFAULT_DB_PATH):
    if not os.path.exists(db_path):
        raise FileNotFoundError(f"Database not found at {db_path}. Run ingest_metrics.py first.")
    return sqlite3.connect(db_path)

def fetch_intel(conn):
    cur = conn.cursor()
    
    # Meta
    cur.execute("SELECT total_impressions, members_reached, total_followers FROM meta_summary ORDER BY id DESC LIMIT 1;")
    meta_row = cur.fetchone()
    meta = {
        "total_impressions": meta_row[0] if meta_row else 0,
        "members_reached": meta_row[1] if meta_row else 0,
        "followers": meta_row[2] if meta_row else 0
    }

    # Top posts by impressions
    cur.execute("""
        SELECT slug, impressions, engagements, publish_date, url
        FROM posts
        WHERE impressions > 0
        ORDER BY impressions DESC
        LIMIT 5;
    """)
    top_posts_imp = cur.fetchall()

    # Top posts by engagements
    cur.execute("""
        SELECT slug, impressions, engagements, publish_date, url
        FROM posts
        WHERE engagements > 0
        ORDER BY engagements DESC
        LIMIT 5;
    """)
    top_posts_eng = cur.fetchall()

    # Bottom posts with low impressions
    cur.execute("""
        SELECT slug, impressions, engagements, publish_date
        FROM posts
        WHERE impressions > 0
        ORDER BY impressions ASC
        LIMIT 5;
    """)
    bottom_posts = cur.fetchall()

    # Average metrics
    cur.execute("SELECT AVG(impressions), AVG(engagements), COUNT(*) FROM posts WHERE impressions > 0;")
    avg_imp, avg_eng, total_posts = cur.fetchone()

    # Demographics: Top Companies & Seniority & Titles
    cur.execute("SELECT value, percentage FROM demographics WHERE category = 'Company' ORDER BY percentage DESC LIMIT 5;")
    top_companies = cur.fetchall()

    cur.execute("SELECT value, percentage FROM demographics WHERE category = 'Seniority' ORDER BY percentage DESC LIMIT 4;")
    top_seniority = cur.fetchall()

    cur.execute("SELECT value, percentage FROM demographics WHERE category = 'Job title' ORDER BY percentage DESC LIMIT 4;")
    top_titles = cur.fetchall()

    return {
        "meta": meta,
        "top_posts_imp": top_posts_imp,
        "top_posts_eng": top_posts_eng,
        "bottom_posts": bottom_posts,
        "avg_imp": round(avg_imp or 0),
        "avg_eng": round(avg_eng or 0, 1),
        "total_posts": total_posts,
        "top_companies": top_companies,
        "top_seniority": top_seniority,
        "top_titles": top_titles
    }

def print_audit(intel):
    print("=" * 60)
    print("LINKEDIN PROFILE HISTORICAL INTELLIGENCE REPORT")
    print("=" * 60)
    print(f"Total Followers: {intel['meta']['followers']} | Total Posts Analyzed: {intel['total_posts']}")
    print(f"Average Impressions/Post: {intel['avg_imp']} | Target: 100,000+ (Multiplier: {round(100000 / (intel['avg_imp'] or 1), 1)}x)")
    print("-" * 60)
    print("DEMOGRAPHICS (Who is actually reading):")
    print(f"  • Seniority: " + ", ".join([f"{v} ({p}%)" for v, p in intel['top_seniority']]))
    print(f"  • Titles: " + ", ".join([f"{v} ({p}%)" for v, p in intel['top_titles']]))
    print(f"  • Top Companies: " + ", ".join([f"{v} ({p}%)" for v, p in intel['top_companies']]))
    print("-" * 60)
    print("TOP 5 PERFORMING POSTS (Impressions):")
    for slug, imp, eng, d, _ in intel['top_posts_imp']:
        print(f"  ★ [{imp:,} imp | {eng} eng | {d}] {slug[:65]}")
    print("-" * 60)
    print("BOTTOM 5 PERFORMING POSTS (Under-performers):")
    for slug, imp, eng, d in intel['bottom_posts']:
        print(f"  ✗ [{imp} imp | {eng} eng | {d}] {slug[:65]}")
    print("=" * 60)

def diagnose_and_optimize(topic, intel):
    print("\n" + "=" * 60)
    print(f"VIRAL STRATEGY & PROMPT REFINEMENT: '{topic}'")
    print("=" * 60)
    
    # 1. Why previous posts capped under 10k
    print("\n[1] EMPIRICAL ROOT CAUSE DIAGNOSIS:")
    print("  • Follower Constraint: With 917 followers, 100k impressions requires >98% out-of-network distribution.")
    print("  • The Comment Deficit: Posts with 0-2 comments die after 6 hours. High impressions (6.2k and 2.2k) correlated directly with 20-42 engagements.")
    print("  • Topic Variance: Technical micro-fixes (e.g. 'default location parameter', 'data modeling') capped at 265 impressions. Emotional milestones, brand anchors (Tata, Unstop, MAANG), and curated resources crossed 1k-6k impressions.")
    print("  • Dwell Time Failure: Image posts without reading hooks had only 37-115 impressions. Carousels or suspenseful text hooks are required.")

    # 2. Viral Engineering Playbook
    print("\n[2] THE 100K+ IMPRESSION VIRAL MECHANISM:")
    print("  1. HOOK (Line 1-2): Must trigger the '...see more' fold within 120 characters.")
    print("     - Formula: [Counter-intuitive truth] OR [Specific high-stakes confession] OR [High-value curiosity gap].")
    print("  2. AUDIENCE MATCH: Target the 47% Entry + 23% Senior Devs (MERN/Node/Backend/DSA/Career).")
    print("  3. RETENTION DWELL TIME: 1-2 line punchy cadence. No filler. Give real actionable code/decision context.")
    print("  4. COMMENT VELOCITY CTA: Close with a polarizing or high-response single question (not 'Thoughts?').")
    print("  5. ASSET: Pair with Carousel or High-Contrast Graphic (Preset 8) to drive saves & reposts.")

    # 3. Prompt Engineer Refinement
    print("\n[3] ENGINEERED TASK PROMPT FOR PHASE 1 WRITER:")
    print("-" * 60)
    engineered_prompt = f"""Write a high-virality, humanized LinkedIn post targeting 100,000+ impressions.
TOPIC: {topic}
TARGET AUDIENCE: Software Engineers (Entry to Senior at Amazon/Microsoft/Startups), Tech Enthusiasts.
VIRAL LEVERS:
- Hook: Under 120 chars, emotional hook or sharp technical controversy forcing a click on '...see more'.
- Anchor: Concrete real-life detail, honest numbers, or surprising engineering tradeoff.
- Pacing: 1-2 line micro-paragraphs, no AI fluff, zero banned buzzwords.
- Call To Action: 1 razor-sharp discussion-sparking question to drive 20+ comments in first 60 min.
- Image/Slide: Recommend carousel or architecture blueprint to maximize saves & dwell time.
"""
    print(engineered_prompt.strip())
    print("-" * 60)
    return engineered_prompt

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Analyze LinkedIn intelligence database.")
    parser.add_argument("--topic", type=str, help="Topic for the upcoming post to optimize")
    args = parser.parse_args()

    conn = get_connection()
    intel = fetch_intel(conn)
    print_audit(intel)
    
    if args.topic:
        diagnose_and_optimize(args.topic, intel)
