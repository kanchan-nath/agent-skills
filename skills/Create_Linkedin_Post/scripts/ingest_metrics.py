#!/usr/bin/env python3
"""
Ingests LinkedIn export CSVs into a local SQLite database for historical intelligence and prompt optimization.
Can be executed weekly whenever a new CSV is downloaded.
"""

import sys
import os
import csv
import sqlite3
import re
from datetime import datetime

DEFAULT_DB_PATH = os.path.expanduser("~/.gemini/config/skills/Create_Linkedin_Post/data/linkedin_intel.db")

def init_db(db_path):
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    
    cur.execute("""
    CREATE TABLE IF NOT EXISTS meta_summary (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        period_range TEXT,
        total_impressions INTEGER,
        members_reached INTEGER,
        total_followers INTEGER,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS daily_metrics (
        date TEXT PRIMARY KEY,
        impressions INTEGER,
        engagements INTEGER,
        new_followers INTEGER DEFAULT 0
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS posts (
        url TEXT PRIMARY KEY,
        slug TEXT,
        publish_date TEXT,
        post_type TEXT,
        impressions INTEGER,
        engagements INTEGER,
        reactions INTEGER DEFAULT 0,
        comments INTEGER DEFAULT 0,
        reposts INTEGER DEFAULT 0,
        saves INTEGER DEFAULT 0,
        sends INTEGER DEFAULT 0,
        in_network_pct REAL,
        out_network_pct REAL,
        members_reached INTEGER,
        followers_gained INTEGER
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS demographics (
        category TEXT,
        value TEXT,
        percentage REAL,
        PRIMARY KEY (category, value)
    );
    """)

    conn.commit()
    return conn

def parse_csv(csv_path, conn):
    cur = conn.cursor()
    with open(csv_path, 'r', encoding='utf-8', errors='ignore') as f:
        lines = [line.rstrip('\r\n') for line in f]

    idx = 0
    total_lines = len(lines)
    
    period = ""
    tot_imp = 0
    mem_reach = 0
    tot_followers = 0

    while idx < total_lines:
        line = lines[idx]
        if not line.strip():
            idx += 1
            continue

        parts = [p.strip() for p in next(csv.reader([line]))]
        header = parts[0] if len(parts) > 0 else ""

        if header == "Overall Performance" and len(parts) > 1:
            period = parts[1]
            idx += 1
            continue

        if header == "Impressions" and len(parts) > 1 and parts[1].isdigit():
            tot_imp = int(parts[1])
            idx += 1
            continue

        if header == "Members reached" and len(parts) > 1 and parts[1].isdigit():
            mem_reach = int(parts[1])
            idx += 1
            continue

        if header == "Date" and len(parts) >= 3 and parts[1] == "Impressions":
            idx += 1
            while idx < total_lines:
                row_line = lines[idx].strip()
                if not row_line or row_line.startswith("Post URL") or row_line.startswith("Total followers") or row_line.startswith("Top Demographics"):
                    break
                row = next(csv.reader([row_line]))
                if len(row) >= 3 and row[0] and row[1].isdigit() and row[2].isdigit():
                    d, imp, eng = row[0], int(row[1]), int(row[2])
                    cur.execute("""
                        INSERT INTO daily_metrics (date, impressions, engagements)
                        VALUES (?, ?, ?)
                        ON CONFLICT(date) DO UPDATE SET
                            impressions = excluded.impressions,
                            engagements = excluded.engagements;
                    """, (d, imp, eng))
                idx += 1
            continue

        if header == "Total followers on" or header.startswith("Total followers"):
            if len(parts) > 1 and parts[1].isdigit():
                tot_followers = int(parts[1])
            idx += 1
            continue

        if header == "Date" and len(parts) >= 2 and parts[1] == "New followers":
            idx += 1
            while idx < total_lines:
                row_line = lines[idx].strip()
                if not row_line or row_line.startswith("Post URL") or row_line.startswith("Top Demographics"):
                    break
                row = next(csv.reader([row_line]))
                if len(row) >= 2 and row[0] and row[1].isdigit():
                    d, nf = row[0], int(row[1])
                    cur.execute("""
                        INSERT INTO daily_metrics (date, impressions, engagements, new_followers)
                        VALUES (?, 0, 0, ?)
                        ON CONFLICT(date) DO UPDATE SET
                            new_followers = excluded.new_followers;
                    """, (d, nf))
                idx += 1
            continue

        # Post list detailed
        if header == "Post URL" and "Post type" in parts:
            idx += 1
            while idx < total_lines:
                row_line = lines[idx].strip()
                if not row_line or row_line.startswith("Maximum of") or row_line.startswith("Post URL") or row_line.startswith("Total followers"):
                    break
                row = next(csv.reader([row_line]))
                if len(row) >= 7 and row[0].startswith("http"):
                    url = row[0]
                    p_date = row[1]
                    p_type = row[2]
                    imp = int(row[3]) if row[3].isdigit() else 0
                    in_net = float(row[4].replace('%', '')) if len(row) > 4 and '%' in row[4] else 0.0
                    out_net = float(row[5].replace('%', '')) if len(row) > 5 and '%' in row[5] else 0.0
                    reached = int(row[6]) if len(row) > 6 and row[6].isdigit() else 0
                    fg = int(row[7]) if len(row) > 7 and row[7].isdigit() else 0
                    rx = int(row[9]) if len(row) > 9 and row[9].isdigit() else 0
                    comm = int(row[10]) if len(row) > 10 and row[10].isdigit() else 0
                    rep = int(row[11]) if len(row) > 11 and row[11].isdigit() else 0
                    sav = int(row[12]) if len(row) > 12 and row[12].isdigit() else 0
                    snd = int(row[13]) if len(row) > 13 and row[13].isdigit() else 0
                    slug = extract_slug(url)

                    cur.execute("""
                        INSERT INTO posts (url, slug, publish_date, post_type, impressions, engagements,
                                          reactions, comments, reposts, saves, sends, in_network_pct, out_network_pct,
                                          members_reached, followers_gained)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT(url) DO UPDATE SET
                            impressions = excluded.impressions,
                            reactions = excluded.reactions,
                            comments = excluded.comments,
                            reposts = excluded.reposts,
                            saves = excluded.saves,
                            sends = excluded.sends,
                            in_network_pct = excluded.in_network_pct,
                            out_network_pct = excluded.out_network_pct,
                            members_reached = excluded.members_reached,
                            followers_gained = excluded.followers_gained;
                    """, (url, slug, p_date, p_type, imp, (rx + comm + rep + sav + snd), rx, comm, rep, sav, snd, in_net, out_net, reached, fg))
                idx += 1
            continue

        # Post URL with Engagements / Impressions side-by-side
        if header == "Post URL" and len(parts) >= 6 and parts[2] == "Engagements" and parts[6] == "Impressions":
            idx += 1
            while idx < total_lines:
                row_line = lines[idx].strip()
                if not row_line or row_line.startswith("Total followers") or row_line.startswith("Top Demographics"):
                    break
                row = next(csv.reader([row_line]))
                # Left side: Engagements
                if len(row) >= 3 and row[0].startswith("http"):
                    url = row[0]
                    p_date = row[1]
                    eng = int(row[2]) if row[2].isdigit() else 0
                    slug = extract_slug(url)
                    cur.execute("""
                        INSERT INTO posts (url, slug, publish_date, impressions, engagements)
                        VALUES (?, ?, ?, 0, ?)
                        ON CONFLICT(url) DO UPDATE SET
                            engagements = excluded.engagements,
                            publish_date = coalesce(posts.publish_date, excluded.publish_date);
                    """, (url, slug, p_date, eng))

                # Right side: Impressions
                if len(row) >= 7 and row[4].startswith("http"):
                    url = row[4]
                    p_date = row[5]
                    imp = int(row[6]) if row[6].isdigit() else 0
                    slug = extract_slug(url)
                    cur.execute("""
                        INSERT INTO posts (url, slug, publish_date, impressions, engagements)
                        VALUES (?, ?, ?, ?, 0)
                        ON CONFLICT(url) DO UPDATE SET
                            impressions = excluded.impressions,
                            publish_date = coalesce(posts.publish_date, excluded.publish_date);
                    """, (url, slug, p_date, imp))
                idx += 1
            continue

        # Demographics
        if header == "Top Demographics" and len(parts) >= 3:
            idx += 1
            while idx < total_lines:
                row_line = lines[idx].strip()
                if not row_line or row_line.startswith("Date") or row_line.startswith("Total followers") or row_line.startswith("Post URL"):
                    break
                row = next(csv.reader([row_line]))
                if len(row) >= 3 and row[0]:
                    cat = row[0]
                    val = row[1]
                    pct_str = row[2].replace('%', '').strip()
                    pct = 0.5 if '<' in pct_str else (float(pct_str) if pct_str.replace('.', '', 1).isdigit() else 0.0)
                    cur.execute("""
                        INSERT INTO demographics (category, value, percentage)
                        VALUES (?, ?, ?)
                        ON CONFLICT(category, value) DO UPDATE SET
                            percentage = excluded.percentage;
                    """, (cat, val, pct))
                idx += 1
            continue

        idx += 1

    if tot_imp > 0 or tot_followers > 0:
        cur.execute("""
            INSERT INTO meta_summary (period_range, total_impressions, members_reached, total_followers)
            VALUES (?, ?, ?, ?);
        """, (period, tot_imp, mem_reach, tot_followers))

    conn.commit()

def extract_slug(url):
    m = re.search(r'kanchan-nath_([a-zA-Z0-9\-]+)-', url)
    if m:
        return m.group(1).replace('-', ' ')
    parts = url.strip('/').split('/')
    if parts:
        last = parts[-1].replace('kanchan-nath_', '')
        return re.sub(r'-[a-zA-Z0-9]+$', '', last).replace('-', ' ')
    return ""

if __name__ == "__main__":
    csv_file = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/.gemini/config/skills/Create_Linkedin_Post/data/linkedin_export_latest.csv")
    db_file = DEFAULT_DB_PATH
    if not os.path.exists(csv_file):
        print(f"Error: File {csv_file} not found")
        sys.exit(1)
    
    conn = init_db(db_file)
    parse_csv(csv_file, conn)
    
    cur = conn.cursor()
    cur.execute("SELECT count(*) FROM posts;")
    post_count = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM daily_metrics;")
    daily_count = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM demographics;")
    demo_count = cur.fetchone()[0]
    
    print(f"Ingested successfully into {db_file}")
    print(f"- Posts tracked: {post_count}")
    print(f"- Daily metric days: {daily_count}")
    print(f"- Demographics records: {demo_count}")
