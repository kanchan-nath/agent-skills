"""Self test: build the shipped demo from scratch in a temp folder (cut-outs -> layout -> render) and check it.

  scripts/py scripts/selftest.py [--keep]

PASS = Apple Vision, the Python env, Chromium and the fonts all work on this Mac, the slides come out
1080x1350, and they match the demo shipped in example/out/ (small differences between macOS versions are
fine). --keep leaves the built project in the temp folder so you can look at it.
"""
import shutil, subprocess, sys, tempfile, time
from pathlib import Path

import numpy as np
from PIL import Image

S = Path(__file__).resolve().parent
REF = S.parent / 'example' / 'out'


def run(*cmd):
    r = subprocess.run([sys.executable, '-I', '-B', *map(str, cmd)], capture_output=True, text=True)
    if r.returncode:
        print(r.stdout[-2000:], r.stderr[-3000:], sep='\n')
        sys.exit(f'self test FAILED at: {Path(str(cmd[0])).name}')
    return r.stdout


def main():
    t0 = time.time()
    tmp = Path(tempfile.mkdtemp(prefix='seamless-selftest-'))
    P = Path(run(S / 'new_project.py', 'demo', '--example', '--root', tmp).strip().splitlines()[-1])
    run(S / 'prep.py', P)
    run(S / 'render.py', P)
    bad = []
    for i in range(1, 6):
        j, p = P / 'out' / f'{i:02d}.jpg', P / 'out' / f'{i:02d}.png'
        if not j.exists() or Image.open(j).size != (1080, 1350):
            bad.append(f'{j.name} missing or not 1080x1350')
            continue
        if Image.open(p).size != (2160, 2700):
            bad.append(f'{p.name} is not 2160x2700')
        if (REF / j.name).exists():
            d = np.abs(np.asarray(Image.open(j).convert('RGB'), np.int16)
                       - np.asarray(Image.open(REF / j.name).convert('RGB'), np.int16)).mean()
            print(f'  slide {i}: 1080x1350, differs from the shipped demo by {d:.1f}/255')
            if d > 15:
                bad.append(f'{j.name} looks very different from example/out/{j.name} ({d:.1f}/255): open both and compare')
    if not (P / 'out' / 'panorama.jpg').exists():
        bad.append('panorama.jpg missing')
    rep = (P / 'build' / 'report.txt').read_text()
    if 'FAIL' in rep:
        bad.append('render checks: ' + rep)
    if bad:
        print('\n'.join('  ✗ ' + b for b in bad))
        sys.exit(f'self test FAILED (project kept in {P})')
    if '--keep' in sys.argv:
        print(f'  built project: {P}')
    else:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f'self test PASS ({time.time() - t0:.0f} s)')


if __name__ == '__main__':
    main()
