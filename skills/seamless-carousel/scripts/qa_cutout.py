"""Show cut-outs on loud magenta so any leftover background, halo or hole is obvious.

  scripts/py scripts/qa_cutout.py <out.jpg> <cutout.png> [...]          one sheet, tiles 800 px tall
  scripts/py scripts/qa_cutout.py <out.jpg> <cutout.png> [...] --edges  + 1:1 crops of each one's edges

prep.py already writes build/qa/cutouts.jpg and the edge crops for every cut-out it makes; use this for
cut-outs made some other way.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seamkit as S  # noqa: E402

a = [x for x in sys.argv[1:] if x != '--edges']
if len(a) < 2:
    sys.exit(__doc__)
out = Path(a[0])
print(S.qa_sheet(out, a[1:]))
if '--edges' in sys.argv:
    for p in a[1:]:
        for t in S.edge_tiles(p, out.parent):
            print(t)
