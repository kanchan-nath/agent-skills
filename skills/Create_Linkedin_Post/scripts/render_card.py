#!/usr/bin/env python3
"""
Render high-converting LinkedIn post card images headlessly using Google Chrome.
Generates a 1080x1350 PNG with a vibrant solid canvas and a floating white LinkedIn card.
"""

import sys
import os
import argparse
import base64
import subprocess
import tempfile
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = SKILL_DIR / "assets"
DEFAULT_AVATAR = ASSETS_DIR / "kanchan_avatar.png"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# Color themes for the solid canvas background
CANVAS_THEMES = {
    "indigo": "radial-gradient(circle at 50% 20%, #6366F1 0%, #4338CA 55%, #312E81 100%)",
    "cobalt": "radial-gradient(circle at 50% 20%, #3B82F6 0%, #1D4ED8 55%, #1E3A8A 100%)",
    "violet": "radial-gradient(circle at 50% 20%, #8B5CF6 0%, #6D28D9 55%, #4C1D95 100%)",
    "emerald": "radial-gradient(circle at 50% 20%, #10B981 0%, #047857 55%, #064E3B 100%)",
    "slate": "radial-gradient(circle at 50% 20%, #334155 0%, #1E293B 55%, #0F172A 100%)",
    "coral": "radial-gradient(circle at 50% 20%, #F43F5E 0%, #BE123C 55%, #881337 100%)"
}

def get_avatar_data_uri(avatar_path=None):
    target = Path(avatar_path) if avatar_path else DEFAULT_AVATAR
    if not target.exists():
        # Fallback to SVG placeholder
        return ""
    with open(target, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    return f"data:image/png;base64,{b64}"

def build_card_html(
    avatar_uri,
    author_name="Kanchan Nath",
    headline="Founder @StudeQ | Building High Concurrency Backend Systems & AI Agents",
    paragraphs=None,
    showcase_title="WORKLOAD BENCHMARK ARCHITECTURE",
    showcase_tag="PRODUCTION VERIFIED",
    metrics=None,
    reactions="1,842",
    comments="264",
    reposts="92",
    likes="434",
    theme="indigo"
):
    bg_gradient = CANVAS_THEMES.get(theme.lower(), CANVAS_THEMES["indigo"])

    if not paragraphs:
        paragraphs = [
            "I stopped paying <span class='li-bold'>$800/mo</span> in cloud API bills for simple JSON parsing.",
            "Instead, I routed our production traffic to a <span class='li-highlight'>local 8B parameter model</span> running on private hardware.",
            "Latency dropped from 1,400ms down to <span class='li-bold'>38ms</span>. Zero cloud outages. Total data privacy."
        ]

    body_html = "".join([f"<p>{p}</p>" for p in paragraphs])

    if not metrics:
        metrics = [
            {
                "icon": '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
                "color_class": "icon-blue",
                "label": "Cycle Latency",
                "value": "38 ms",
                "sub": "was 1,400ms cloud"
            },
            {
                "icon": '<line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>',
                "color_class": "icon-green",
                "label": "Monthly Cloud Burn",
                "value": "$0.00",
                "sub": "90% cost savings"
            },
            {
                "icon": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
                "color_class": "icon-blue",
                "label": "Data Egress",
                "value": "0 KB",
                "sub": "Air-gapped security"
            }
        ]

    metrics_html = ""
    for m in metrics:
        metrics_html += f"""
        <div class="metric-box">
          <div class="metric-top">
            <svg class="vector-icon {m['color_class']}" viewBox="0 0 24 24">
              {m['icon']}
            </svg>
            <span class="metric-label">{m['label']}</span>
          </div>
          <div class="metric-val">{m['value']}</div>
          <div class="metric-sub">{m['sub']}</div>
        </div>
        """

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * {{
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-font-smoothing: antialiased;
  }}
  body {{
    width: 1080px;
    height: 1350px;
    background: {bg_gradient};
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    position: relative;
    overflow: hidden;
  }}

  /* Ambient background light */
  .glow-mesh {{
    position: absolute;
    width: 950px;
    height: 950px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 70%);
    top: 8%;
    left: 50%;
    transform: translate(-50%, -20%);
    pointer-events: none;
  }}

  /* Central Floating LinkedIn Card */
  .linkedin-card {{
    width: 940px;
    background: #FFFFFF;
    border-radius: 28px;
    padding: 44px 44px 32px 44px;
    box-shadow: 
      0 35px 85px -15px rgba(15, 10, 45, 0.45),
      0 10px 25px -5px rgba(15, 10, 45, 0.2),
      0 0 0 1px rgba(255, 255, 255, 0.9) inset;
    position: relative;
    z-index: 10;
  }}

  /* LinkedIn Header */
  .li-header {{
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 24px;
  }}
  .author-left {{
    display: flex;
    gap: 16px;
    align-items: center;
  }}
  .avatar-box {{
    width: 78px;
    height: 78px;
    border-radius: 50%;
    overflow: hidden;
    background: #E2E8F0;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    flex-shrink: 0;
    border: 2px solid #E2E8F0;
  }}
  .avatar-img {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 10%;
    display: block;
  }}
  .author-info {{
    display: flex;
    flex-direction: column;
    justify-content: center;
    max-width: 580px;
  }}
  .name-line {{
    display: flex;
    align-items: center;
    gap: 6px;
  }}
  .author-name {{
    font-size: 26px;
    font-weight: 700;
    color: rgba(0, 0, 0, 0.9);
    letter-spacing: -0.3px;
  }}
  .degree-badge {{
    font-size: 18px;
    color: rgba(0, 0, 0, 0.6);
    font-weight: 500;
  }}
  .author-headline {{
    font-size: 18px;
    color: rgba(0, 0, 0, 0.65);
    line-height: 1.35;
    margin-top: 2px;
    font-weight: 400;
  }}
  .time-visibility {{
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 16px;
    color: rgba(0, 0, 0, 0.55);
    margin-top: 3px;
  }}
  .globe-icon {{
    width: 15px;
    height: 15px;
    fill: rgba(0, 0, 0, 0.55);
  }}
  .header-actions {{
    display: flex;
    align-items: center;
    gap: 12px;
  }}
  .follow-btn {{
    display: flex;
    align-items: center;
    gap: 6px;
    color: #0A66C2;
    font-size: 19px;
    font-weight: 700;
    padding: 7px 16px;
    border-radius: 20px;
    border: 1.5px solid #0A66C2;
    background: #FFFFFF;
  }}
  .menu-dots {{
    width: 22px;
    height: 22px;
    fill: rgba(0, 0, 0, 0.6);
  }}

  /* LinkedIn Post Content */
  .li-body {{
    font-size: 30px;
    line-height: 1.45;
    color: rgba(0, 0, 0, 0.9);
    font-weight: 400;
    margin-bottom: 24px;
  }}
  .li-body p {{
    margin-bottom: 16px;
  }}
  .li-body p:last-child {{
    margin-bottom: 0;
  }}
  .li-bold {{
    font-weight: 700;
    color: #000000;
  }}
  .li-highlight {{
    color: #0A66C2;
    font-weight: 700;
  }}

  /* Visual Vector Showcase Widget */
  .vector-showcase {{
    background: #0F172A;
    border-radius: 20px;
    padding: 24px 28px;
    margin-bottom: 24px;
    box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.2);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }}
  .showcase-header {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }}
  .showcase-title {{
    color: #E2E8F0;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.5px;
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .status-tag {{
    background: rgba(34, 197, 94, 0.15);
    color: #4ADE80;
    border: 1px solid rgba(74, 222, 128, 0.3);
    padding: 4px 12px;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
  }}
  .metrics-grid {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
  }}
  .metric-box {{
    flex: 1;
    background: rgba(255, 255, 255, 0.04);
    border-radius: 14px;
    padding: 16px 18px;
    border: 1px solid rgba(255, 255, 255, 0.06);
  }}
  .metric-top {{
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }}
  .vector-icon {{
    width: 22px;
    height: 22px;
    stroke-width: 2;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }}
  .icon-blue {{ stroke: #38BDF8; }}
  .icon-green {{ stroke: #4ADE80; }}
  .metric-label {{
    color: #94A3B8;
    font-size: 17px;
    font-weight: 600;
  }}
  .metric-val {{
    color: #FFFFFF;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.5px;
  }}
  .metric-sub {{
    color: #64748B;
    font-size: 15px;
    font-weight: 500;
    margin-top: 2px;
  }}

  /* LinkedIn Engagement Row (Reactions cluster) */
  .li-engagement-row {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 14px;
    border-bottom: 1px solid #E5E7EB;
    margin-bottom: 14px;
  }}
  .reactions-cluster {{
    display: flex;
    align-items: center;
    gap: 8px;
  }}
  .reaction-badges-group {{
    display: flex;
    align-items: center;
  }}
  .badge-circle {{
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid #FFFFFF;
    margin-left: -5px;
  }}
  .badge-circle:first-child {{
    margin-left: 0;
  }}
  .badge-like {{ background: #0A66C2; }}
  .badge-love {{ background: #DF704D; }}
  .badge-celebrate {{ background: #44712E; }}
  .badge-insight {{ background: #E7A33E; }}
  .badge-svg {{
    width: 13px;
    height: 13px;
    fill: #FFFFFF;
  }}
  .reaction-count-text {{
    font-size: 19px;
    color: rgba(0, 0, 0, 0.6);
    font-weight: 500;
  }}
  .comments-reposts-text {{
    font-size: 18px;
    color: rgba(0, 0, 0, 0.6);
    font-weight: 500;
  }}

  /* LinkedIn Mobile Action Bar */
  .li-mobile-bottom-bar {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 4px;
  }}
  .action-user-pill {{
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }}
  .bottom-avatar {{
    width: 36px;
    height: 36px;
    border-radius: 50%;
    overflow: hidden;
    background: #E2E8F0;
    border: 1.5px solid #CBD5E1;
  }}
  .bottom-avatar-img {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 10%;
    display: block;
  }}
  .dropdown-arrow {{
    width: 12px;
    height: 12px;
    fill: rgba(0, 0, 0, 0.6);
  }}

  .li-action-item {{
    display: flex;
    align-items: center;
    gap: 8px;
    color: rgba(0, 0, 0, 0.65);
    font-size: 19px;
    font-weight: 600;
  }}
  .li-icon-svg {{
    width: 22px;
    height: 22px;
    fill: none;
    stroke: rgba(0, 0, 0, 0.65);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }}
</style>
</head>
<body>
  <div class="glow-mesh"></div>

  <!-- Central LinkedIn Card -->
  <div class="linkedin-card">
    
    <!-- LinkedIn Header with Verified Avatar -->
    <div class="li-header">
      <div class="author-left">
        <div class="avatar-box">
          <img src="{avatar_uri}" alt="{author_name}" class="avatar-img" />
        </div>
        <div class="author-info">
          <div class="name-line">
            <span class="author-name">{author_name}</span>
            <span class="degree-badge">• 1st</span>
          </div>
          <div class="author-headline">{headline}</div>
          <div class="time-visibility">
            <span>2h • Edited •</span>
            <svg class="globe-icon" viewBox="0 0 16 16">
              <path d="M8 1a7 7 0 100 14A7 7 0 008 1zM2.05 8a5.95 5.95 0 01.4-2.12h2.24a13.3 13.3 0 00-.19 2.12c0 .73.07 1.44.19 2.12H2.45A5.95 5.95 0 012.05 8zm3.64 3.12A12.06 12.06 0 015.5 8c0-1.1.07-2.14.19-3.12h4.62c.12.98.19 2.02.19 3.12 0 1.1-.07 2.14-.19 3.12H5.69zm4.62 1c-.34.92-.81 1.69-1.37 2.19-.34.3-.72.5-1.12.62a4.94 4.94 0 00.32-2.81h2.17zm1.19-1c.12-.68.19-1.39.19-2.12 0-.73-.07-1.44-.19-2.12h2.24a5.95 5.95 0 010 4.24h-2.24z"/>
            </svg>
          </div>
        </div>
      </div>

      <div class="header-actions">
        <div class="follow-btn">
          <span>+ Follow</span>
        </div>
        <svg class="menu-dots" viewBox="0 0 24 24">
          <circle cx="5" cy="12" r="2"></circle>
          <circle cx="12" cy="12" r="2"></circle>
          <circle cx="19" cy="12" r="2"></circle>
        </svg>
      </div>
    </div>

    <!-- LinkedIn Body Content -->
    <div class="li-body">
      {body_html}
    </div>

    <!-- Vector Technical Showcase Widget -->
    <div class="vector-showcase">
      <div class="showcase-header">
        <div class="showcase-title">
          <svg class="vector-icon icon-blue" viewBox="0 0 24 24">
            <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
            <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
            <line x1="6" y1="6" x2="6.01" y2="6"></line>
            <line x1="6" y1="18" x2="6.01" y2="18"></line>
          </svg>
          <span>{showcase_title}</span>
        </div>
        <div class="status-tag">{showcase_tag}</div>
      </div>

      <div class="metrics-grid">
        {metrics_html}
      </div>
    </div>

    <!-- LinkedIn Engagement Stats Row -->
    <div class="li-engagement-row">
      <div class="reactions-cluster">
        <div class="reaction-badges-group">
          <div class="badge-circle badge-like">
            <svg class="badge-svg" viewBox="0 0 24 24">
              <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/>
            </svg>
          </div>
          <div class="badge-circle badge-celebrate">
            <svg class="badge-svg" viewBox="0 0 24 24">
              <path d="M12 2l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z"/>
            </svg>
          </div>
          <div class="badge-circle badge-insight">
            <svg class="badge-svg" viewBox="0 0 24 24">
              <path d="M9 21h6v-2H9v2zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/>
            </svg>
          </div>
        </div>
        <span class="reaction-count-text">{reactions}</span>
      </div>
      <div class="comments-reposts-text">
        <span>{comments} comments • {reposts} reposts</span>
      </div>
    </div>

    <!-- LinkedIn Mobile Bottom Bar -->
    <div class="li-mobile-bottom-bar">
      <div class="action-user-pill">
        <div class="bottom-avatar">
          <img src="{avatar_uri}" alt="User" class="bottom-avatar-img" />
        </div>
        <svg class="dropdown-arrow" viewBox="0 0 24 24">
          <path d="M7 10l5 5 5-5z"/>
        </svg>
      </div>

      <div class="li-action-item">
        <svg class="li-icon-svg" viewBox="0 0 24 24">
          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
        </svg>
        <span>{likes}</span>
      </div>

      <div class="li-action-item">
        <svg class="li-icon-svg" viewBox="0 0 24 24">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
        </svg>
        <span>{comments}</span>
      </div>

      <div class="li-action-item">
        <svg class="li-icon-svg" viewBox="0 0 24 24">
          <polyline points="17 1 21 5 17 9"/>
          <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
          <polyline points="7 23 3 19 7 15"/>
          <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
        </svg>
        <span>{reposts}</span>
      </div>

      <div class="li-action-item">
        <svg class="li-icon-svg" viewBox="0 0 24 24">
          <line x1="22" y1="2" x2="11" y2="13"/>
          <polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
      </div>

      <div class="reaction-badges-group">
        <div class="badge-circle badge-like">
          <svg class="badge-svg" viewBox="0 0 24 24">
            <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/>
          </svg>
        </div>
        <div class="badge-circle badge-love">
          <svg class="badge-svg" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        </div>
        <div class="badge-circle badge-celebrate">
          <svg class="badge-svg" viewBox="0 0 24 24">
            <path d="M12 2l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z"/>
          </svg>
        </div>
      </div>

    </div>

  </div>
</body>
</html>"""

def render_image(html_str, output_png):
    output_path = Path(output_png).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(html_str)
        temp_html = f.name

    try:
        cmd = [
            CHROME_BIN,
            "--headless",
            "--disable-gpu",
            "--allow-file-access-from-files",
            f"--screenshot={output_path}",
            "--window-size=1080,1350",
            "--hide-scrollbars",
            f"file://{temp_html}"
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
        if output_path.exists():
            size_kb = output_path.stat().st_size // 1024
            print(f"✅ Rendered image: {output_path} ({size_kb} KB)")
            return True
        else:
            print("❌ Chrome exited but output PNG was not created", file=sys.stderr)
            return False
    finally:
        if os.path.exists(temp_html):
            os.remove(temp_html)

def main():
    parser = argparse.ArgumentParser(description="Headless LinkedIn Card Image Renderer")
    parser.add_argument("--output", "-o", default="output/linkedin_card.png", help="Output PNG file path")
    parser.add_argument("--theme", choices=list(CANVAS_THEMES.keys()), default="indigo", help="Canvas background theme")
    parser.add_argument("--avatar", help="Path to avatar PNG (defaults to saved user avatar)")
    parser.add_argument("--author", default="Kanchan Nath", help="Author name")
    parser.add_argument("--headline", default="Founder @StudeQ | Building High Concurrency Backend Systems & AI Agents", help="Author headline")
    parser.add_argument("--p1", help="Paragraph 1 (HTML allowed)")
    parser.add_argument("--p2", help="Paragraph 2 (HTML allowed)")
    parser.add_argument("--p3", help="Paragraph 3 (HTML allowed)")
    parser.add_argument("--showcase-title", default="WORKLOAD BENCHMARK ARCHITECTURE", help="Showcase title")
    parser.add_argument("--showcase-tag", default="PRODUCTION VERIFIED", help="Showcase badge tag")
    args = parser.parse_args()

    paragraphs = None
    if args.p1 or args.p2 or args.p3:
        paragraphs = [p for p in [args.p1, args.p2, args.p3] if p]

    avatar_uri = get_avatar_data_uri(args.avatar)

    html = build_card_html(
        avatar_uri=avatar_uri,
        author_name=args.author,
        headline=args.headline,
        paragraphs=paragraphs,
        showcase_title=args.showcase_title,
        showcase_tag=args.showcase_tag,
        theme=args.theme
    )

    success = render_image(html, args.output)
    if not success:
        sys.exit(1)

if __name__ == "__main__":
    main()
