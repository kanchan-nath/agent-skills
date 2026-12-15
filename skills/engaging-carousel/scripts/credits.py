"""The credit line for the post caption, from SOURCES.md: every CC BY / CC BY-SA picture that made it into a slide.

  scripts/py scripts/credits.py <project>

Only files actually referenced by a slide (slides/*/index.html → media/use/<name>... traced back to media/raw/<name>)
are credited. Public domain, CC0 and Mixkit need no credit and are left out.
"""
import re, sys
from pathlib import Path

P = Path(sys.argv[1])
used_html = ' '.join(p.read_text() for p in P.glob('slides/*/index.html'))
prep = (P / 'prep.py').read_text() if (P / 'prep.py').exists() else ''
rows = [l.split('|')[1:-1] for l in (P / 'SOURCES.md').read_text().splitlines() if l.startswith('| ') and not l.startswith('| file') and not l.startswith('|---')]
out = []
for f, title, author, lic, page, _ in [[c.strip() for c in r] + [''] * (6 - len(r)) for r in rows]:
    if not re.search(r'CC BY', lic):
        continue
    # used if a treated file made from this raw file appears in a slide
    names = re.findall(r"'(\w+)':\s*\('" + re.escape(f) + r"\.", prep)
    if not any(f'/{n}.' in used_html or f'card_{n}.' in used_html or f'/{n}_g' in used_html for n in names) and f'/{f}.' not in used_html:
        continue
    out.append(f"{title.rsplit('.', 1)[0][:60]} by {author.splitlines()[0] if author else 'unknown'} ({lic})")
print('Photos via Wikimedia Commons: ' + '; '.join(out) + '.' if out else 'No credits needed.')
