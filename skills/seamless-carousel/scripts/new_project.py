"""Make a new seamless carousel project.

  scripts/py scripts/new_project.py <slug>              a fresh project from template/
  scripts/py scripts/new_project.py <slug> --example    a copy of the finished demo (to study it, or to test)
  ... [--root DIR]                                      put it somewhere else

Projects live in <project root>/seamless-carousels/<slug>/, where the project root is the folder that holds
.claude/ (worked out from where this skill is installed), else the current folder:
  media/me/      the photos the person hands over (only these photos of them go in the carousel)
  media/raw/     props and surfaces (find_media.py --get saves them here and credits them in SOURCES.md)
  cutouts/       Apple Vision masks (a cache, safe to delete)
  build/         prep.py (makes the assets), carousel.html (the layout), assets/, qa/, zoom/
  out/           01.jpg ... 05.jpg (post these), 01.png ... (2x masters), panorama.jpg
Prints the project folder.
"""
import re, shutil, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]


def project_root():
    s = SKILL
    if s.parent.name == 'skills' and s.parent.parent.name == '.claude' and s.parents[2] != Path.home():
        return s.parents[2]
    return Path.cwd()


def main():
    a = sys.argv[1:]
    root = None
    if '--root' in a:
        i = a.index('--root'); root = Path(a[i + 1]).expanduser().resolve(); del a[i:i + 2]
    example = '--example' in a
    a = [x for x in a if not x.startswith('--')]
    if not a:
        sys.exit(__doc__)
    slug = re.sub(r'[^a-z0-9]+', '-', a[0].lower()).strip('-') or 'carousel'
    P = (root or project_root()) / 'seamless-carousels' / slug
    if P.exists() and any(P.iterdir()):
        sys.exit(f'{P} already exists: pick another name, or work in it.')
    for d in ('media/me', 'media/raw', 'media/search', 'cutouts', 'build/assets', 'build/qa', 'out'):
        (P / d).mkdir(parents=True, exist_ok=True)
    if example:
        E = SKILL / 'example'
        for d in ('me', 'raw'):
            for f in (E / 'media' / d).iterdir():
                shutil.copy2(f, P / 'media' / d / f.name)
        for f in ('build/prep.py', 'build/carousel.html', 'SOURCES.md', 'CAPTION.txt'):
            shutil.copy2(E / f, P / f)
    else:
        T = SKILL / 'template'
        shutil.copy2(T / 'prep.py', P / 'build' / 'prep.py')
        shutil.copy2(T / 'carousel.html', P / 'build' / 'carousel.html')
        (P / 'SOURCES.md').write_text(
            '# Sources\n\nThe person\'s own photos are in media/me/ (no credit needed). Every prop and surface below came '
            'from a free source; CC BY / CC BY-SA need the credit in the caption (scripts/credits.py writes it).\n\n'
            '| file | title | author | licence | page | fetched |\n|---|---|---|---|---|---|\n')
        (P / 'CAPTION.txt').write_text('')
    print(P)


if __name__ == '__main__':
    main()
