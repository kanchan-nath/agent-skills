"""The photo-credit line for the caption, from the project's SOURCES.md.

  scripts/py scripts/credits.py <project>

Credits every CC BY / CC BY-SA picture that build/prep.py actually uses. Public domain, CC0 and the person's
own photos need no credit and are left out. SOURCES.md rows look like (find_media.py --get writes them):
  | file | title | author | licence | page | fetched |
"""
import re, sys
from pathlib import Path

if len(sys.argv) < 2:
    sys.exit(__doc__)
P = Path(sys.argv[1])
src = (P / 'SOURCES.md').read_text() if (P / 'SOURCES.md').exists() else ''
prep = (P / 'build' / 'prep.py').read_text() if (P / 'build' / 'prep.py').exists() else ''
out, free = [], 0
for line in src.splitlines():
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    if not line.startswith('|') or len(c) < 4 or c[0] in ('file', '') or set(c[0]) <= set('-: '):
        continue
    name, title, author, lic = c[:4]
    if not re.search(r'/' + re.escape(name) + r'\.', prep):
        continue                                    # downloaded but not used
    if not re.search(r'CC[ -]?BY', lic, re.I):
        free += 1
        continue
    author = re.sub(r'\s+', ' ', author).strip() or 'unknown'
    out.append(f"{re.sub(r'[.](jpe?g|png|tiff?|webp)$', '', title, flags=re.I)[:60]} by {author} ({lic})")
if out:
    print('photo credits: ' + ' · '.join(out) + ', via Wikimedia Commons')
else:
    print(f'No credits needed ({free} free pictures: public domain / CC0, plus the person\'s own photos).')
