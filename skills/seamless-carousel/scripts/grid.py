"""Draw a labelled pixel grid on a photo, to read off screen corners (for S.device) or crop boxes.

  scripts/py scripts/grid.py <project> <photo> [x0 y0 x1 y1] [--step N]

<photo> is relative to the project's media/ folder (raw/camera.jpg) or absolute. Without a box: the whole
photo with a line every 100 px (labels every 500). With a box: that crop enlarged with a line every 20 px,
for exact corners. Writes build/qa/grid-<name>[...].jpg and prints its path; open it and read the numbers.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seamkit as S  # noqa: E402

a = sys.argv[1:]
if len(a) < 2:
    sys.exit(__doc__)
step = None
if '--step' in a:
    i = a.index('--step'); step = int(a[i + 1]); del a[i:i + 2]
S.use(a[0])
box = tuple(int(v) for v in a[2:6]) if len(a) >= 6 else None
print(S.grid(a[1], box=box, step=step))
