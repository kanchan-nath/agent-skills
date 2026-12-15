"""Render the seamless carousel (build/carousel.html) and slice it into Instagram slides, with checks.

  scripts/py scripts/render.py <project> --guides   layout pass: build/preview.jpg (1x, seams + safe zone drawn)
  scripts/py scripts/render.py <project>            final: out/NN.jpg (1080x1350, q95, sRGB), out/NN.png (2x
                                                    masters), out/panorama.jpg, and 1:1 zoom tiles in build/zoom/
Checks (also saved to build/report.txt):
  FAIL  an image did not load · magenta showing on a slide (= a spot with no ground: the flat-placeholder look)
  WARN  a seam with nothing crossing it · slide-1 text outside x 86-994 (the profile-grid crop) ·
        a cut-out's flat edge (where its photo ended) left on canvas instead of bleeding off or being hidden
A FAIL stops before anything is written to out/.
"""
import json, shutil, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageCms
from playwright.sync_api import sync_playwright

W, H, SAFE = 1080, 1350, (86, 994)
SCRIPTS = Path(__file__).resolve().parent

LAYOUT_JS = """() => {
  const stage = document.getElementById('stage'); const s = stage.getBoundingClientRect();
  const items = [];
  for (const n of stage.children) {
    if (n.classList.contains('guide')) continue;
    const r = n.getBoundingClientRect(); const img = n.tagName === 'IMG' ? n : n.querySelector('img');
    const m = (n.style.transform || '').match(/rotate\\(([-\\d.]+)deg\\)/);
    const words = [];                                  // word boxes in text items, to keep seams between words
    if (/\\b(loc|bubble|txt|text)\\b/.test(n.className)) {
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        const re = /\\S+/g; let mm;
        while ((mm = re.exec(t.textContent))) {
          const rg = document.createRange(); rg.setStart(t, mm.index); rg.setEnd(t, mm.index + mm[0].length);
          const q = rg.getBoundingClientRect(); words.push([mm[0], q.left - s.left, q.right - s.left]);
        }
      }
    }
    items.push({cls: n.className, src: img ? img.getAttribute('src') : null, text: (n.innerText || '').trim().slice(0, 60),
                x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, z: +getComputedStyle(n).zIndex || 0,
                rot: m ? +m[1] : 0, words, flip: /scaleX\\(-1\\)/.test(n.style.transform || ''), hidden_edge: n.dataset.edgeHidden || null});
  }
  const broken = [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src'));
  return {slides: +stage.dataset.slides || 5, items, broken};
}"""


def shoot(html, scale, guides):
    with sync_playwright() as pw:
        try:
            b = pw.chromium.launch()
        except Exception as e:                          # no Playwright Chromium: try the user's Google Chrome
            try:
                b = pw.chromium.launch(channel='chrome')
            except Exception:
                sys.exit(f'Chromium did not start ({str(e).splitlines()[0]}).\nRun:  bash {SCRIPTS / "setup.sh"}')
        pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=scale)
        pg.goto(html.as_uri() + ('?guides=1' if guides else ''))
        n = pg.evaluate('+document.getElementById("stage").dataset.slides || 5')
        pg.set_viewport_size({'width': W * n, 'height': H})
        pg.wait_for_load_state('networkidle')
        pg.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => null)))')
        pg.evaluate('document.fonts.ready.then(() => true)')
        pg.wait_for_timeout(400)
        lay = pg.evaluate(LAYOUT_JS)
        shot = html.parent / ('preview.png' if guides else 'panorama.png')
        pg.locator('#stage').screenshot(path=str(shot))
        b.close()
    return Image.open(shot).convert('RGB'), lay, shot


def flat_edges(png, meta=None):
    """Sides of a cut-out where its photo ended. Exact when prep recorded it (the cut-out touches that border
    of its source photo); otherwise a long straight run of solid pixels on the asset's border."""
    if meta and 'src' in meta and not meta.get('rotate'):
        x0, y0, x1, y1 = meta['bbox']; W0, H0 = meta['src']
        a = np.asarray(Image.open(png).convert('RGBA'))[..., 3] > 128
        run = {'bottom': a[-3:].any(0).mean(), 'top': a[:3].any(0).mean(), 'left': a[:, :3].any(1).mean(), 'right': a[:, -3:].any(1).mean()}
        touch = {'bottom': y1 >= H0 - 2, 'top': y0 <= 2, 'left': x0 <= 2, 'right': x1 >= W0 - 2}
        sides = [k for k in run if touch[k] and run[k] > 0.05]
        if meta.get('flip'):
            sides = [{'left': 'right', 'right': 'left'}.get(k, k) for k in sides]
        return sides
    a = np.asarray(Image.open(png).convert('RGBA'))[..., 3] > 128
    sides = {'bottom': a[-3:].any(0).mean(), 'top': a[:3].any(0).mean(), 'left': a[:, :3].any(1).mean(), 'right': a[:, -3:].any(1).mean()}
    return [k for k, v in sides.items() if v > 0.14]


def checks(P, im, lay, scale):
    n, items = lay['slides'], lay['items']
    fails, warns = [], []
    for s in lay['broken']:
        fails.append(f'image did not load: {s} (run prep, or fix the file name in carousel.html)')
    a = np.asarray(im.resize((W * n // 4, H // 4), Image.NEAREST)).astype(int)
    mag = (a[..., 0] > 235) & (a[..., 1] < 40) & (a[..., 2] > 235)
    for i in range(n):
        m = mag[:, i * W // 4:(i + 1) * W // 4]
        if m.mean() > 0.001:
            ys, xs = np.nonzero(m)
            fails.append(f'slide {i + 1}: {m.mean():.1%} has no ground (magenta) around x {xs.min() * 4}-{xs.max() * 4}, '
                         f'y {ys.min() * 4}-{ys.max() * 4} of that slide. Every slide needs a full-bleed photo or surface')
    solid = [t for t in items if 'bg' not in t['cls'].split()]
    for k in range(1, n):
        x = k * W
        if not any(t['x'] < x - 24 and t['x'] + t['w'] > x + 24 for t in solid):
            warns.append(f'seam {k} (slides {k}|{k + 1}, x={x}): nothing crosses it. Put an object, sticker or window across')
    for t in solid:
        c = t['cls'].split()
        if t['x'] < W and set(c) & {'bubble', 'tile', 'loc', 'txt', 'text'}:
            l = t['x'] - (14 if 'in' in c else 0); r = t['x'] + t['w'] + (14 if 'out' in c else 0)
            if l < SAFE[0] - 1 or r > SAFE[1] + 1:
                warns.append(f'slide 1 text "{t["text"]}" spans x {l:.0f}-{r:.0f}: keep it inside {SAFE[0]}-{SAFE[1]} '
                             '(the profile grid crops slide 1 to 3:4)')
    for t in solid:                                   # a seam through a word reads as a glitch
        for word, l, r in t.get('words') or []:
            for k in range(1, n):
                if l + 2 < k * W < r - 2:
                    warns.append(f'seam {k} (x={k * W}) cuts through the word "{word}" (x {l:.0f}-{r:.0f}): move '
                                 'that item so the seam falls between two words, or off it')
    for t in solid:                                   # a sliver of a cut-out poking across a seam looks like a mistake
        png = P / 'build' / (t['src'] or '')
        if 'cut' not in t['cls'].split() or not t['src'] or not png.exists() or abs(t['rot']) > 25:
            continue
        al = np.asarray(Image.open(png).convert('RGBA'))[..., 3].astype(np.float32)
        cols = al.sum(0)[::-1] if t.get('flip') else al.sum(0)
        for k in range(1, n):
            x = k * W
            if t['x'] < x < t['x'] + t['w']:
                c = int((x - t['x']) / t['w'] * len(cols))
                left, right = cols[:c], cols[c:]
                minor = min(left.sum(), right.sum()) / max(cols.sum(), 1)
                side = left if left.sum() < right.sum() else right
                wide = (side > 0.02 * cols.max()).sum() * t['w'] / len(cols)     # visible width in px past the seam
                if 0 < minor and (minor < 0.04 or wide < 90):
                    warns.append(f'{Path(t["src"]).name}: only a sliver ({wide:.0f} px, {minor:.0%}) of it pokes across '
                                 f'seam {k} (x={x}). Move it fully onto one slide, or let a real part of it cross')
    try:
        info = json.loads((P / 'build' / 'assets' / 'info.json').read_text())
    except Exception:
        info = {}
    for t in solid:
        if 'cut' not in t['cls'].split() or not t['src'] or t['hidden_edge']:
            continue
        png = (P / 'build' / t['src'])
        if not png.exists():
            continue
        if abs(t['rot']) > 25:
            continue
        for side in flat_edges(png, info.get(Path(t['src']).stem)):
            if t.get('flip') and side in ('left', 'right'):
                side = 'right' if side == 'left' else 'left'
            ex = {'bottom': t['y'] + t['h'] >= H - 2, 'top': t['y'] <= 2, 'left': t['x'] <= 2, 'right': t['x'] + t['w'] >= W * n - 2}[side]
            if ex:
                continue
            mx, my = {'bottom': (t['x'] + t['w'] / 2, t['y'] + t['h'] - 6), 'top': (t['x'] + t['w'] / 2, t['y'] + 6),
                      'left': (t['x'] + 6, t['y'] + t['h'] / 2), 'right': (t['x'] + t['w'] - 6, t['y'] + t['h'] / 2)}[side]
            cover = any(o is not t and o['z'] > t['z'] and o['x'] <= mx <= o['x'] + o['w'] and o['y'] <= my <= o['y'] + o['h']
                        for o in solid)
            if not cover:
                warns.append(f'{Path(t["src"]).name}: its flat {side} edge (where the photo ended) is on canvas near '
                             f'x={mx:.0f}, y={my:.0f}. Bleed it off the {side} edge or hide it behind an object '
                             '(then add data-edge-hidden="1" to that element)')
    return fails, warns


def zoom_tiles(P, im, lay, scale, tile=1000):
    """1:1 crops of the 2x render around every cut-out, one set per slide, for the close-up check."""
    Z = P / 'build' / 'zoom'
    shutil.rmtree(Z, ignore_errors=True); Z.mkdir(parents=True)
    out = []
    for t in lay['items']:
        if 'cut' not in t['cls'].split() or not t['src']:
            continue
        name = Path(t['src']).stem
        x0, y0 = max(0, t['x']), max(0, t['y'])
        x1, y1 = min(W * lay['slides'], t['x'] + t['w']), min(H, t['y'] + t['h'])
        for s in range(lay['slides']):
            sx0, sx1 = max(x0, s * W), min(x1, (s + 1) * W)
            if sx1 - sx0 < 30 or y1 - y0 < 30:
                continue
            X0, X1, Y0, Y1 = int(sx0 * scale), int(sx1 * scale), int(y0 * scale), int(y1 * scale)
            nx, ny = -(-(X1 - X0) // tile), -(-(Y1 - Y0) // tile)
            k = 0
            for j in range(ny):
                for i in range(nx):
                    bx0 = X0 + (X1 - X0) * i // nx; bx1 = X0 + (X1 - X0) * (i + 1) // nx
                    by0 = Y0 + (Y1 - Y0) * j // ny; by1 = Y0 + (Y1 - Y0) * (j + 1) // ny
                    k += 1
                    p = Z / f'{s + 1:02d}-{name}-{k}.jpg'
                    im.crop((bx0, by0, bx1, by1)).save(p, quality=92)
                    out.append(p)
    return out


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if not a:
        sys.exit(__doc__)
    P = Path(a[0]).resolve()
    guides = '--guides' in sys.argv
    scale = 1 if guides else 2
    html = P / 'build' / 'carousel.html'
    if not html.exists():
        sys.exit(f'no {html}')
    im, lay, shot = shoot(html, scale, guides)
    n = lay['slides']
    assert im.size == (W * n * scale, H * scale), im.size
    (P / 'build' / 'layout.json').write_text(json.dumps(lay, indent=1))
    fails, warns = checks(P, im, lay, scale)
    report = [f'FAIL  {f}' for f in fails] + [f'WARN  {w}' for w in warns]
    (P / 'build' / 'report.txt').write_text('\n'.join(report) + '\n' if report else 'all checks passed\n')
    for line in report:
        print(line)
    if guides:
        im.save(P / 'build' / 'preview.jpg', quality=88)
        print(f'preview {P / "build" / "preview.jpg"}  ({im.width}x{im.height}, seams red, slide-1 safe zone dashed)')
        sys.exit(1 if fails else 0)
    if fails:
        sys.exit('\nNot written: fix the FAIL lines above first.')
    out = P / 'out'; out.mkdir(exist_ok=True)
    for f in out.glob('[0-9][0-9].*'):
        if int(f.stem) > n:
            f.unlink()
    srgb = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
    im.resize((W * n // 2, H // 2), Image.LANCZOS).save(out / 'panorama.jpg', quality=92, icc_profile=srgb)
    for i in range(n):
        s = im.crop((i * W * scale, 0, (i + 1) * W * scale, H * scale))
        s.save(out / f'{i + 1:02d}.png', icc_profile=srgb)
        j = s.resize((W, H), Image.LANCZOS)
        j.save(out / f'{i + 1:02d}.jpg', quality=95, subsampling=0, icc_profile=srgb)
        assert Image.open(out / f'{i + 1:02d}.jpg').size == (W, H)
        print(f'{i + 1:02d}  {out / f"{i + 1:02d}.jpg"}  1080x1350  (+ {s.width}x{s.height} png)')
    print(f'panorama  {out / "panorama.jpg"}')
    tiles = zoom_tiles(P, im, lay, scale)
    print(f'zoom      {len(tiles)} 1:1 crops of the 2x slides around every cut-out in {P / "build" / "zoom"}/')
    shot.unlink(missing_ok=True)
    if warns:
        print(f'\n{len(warns)} warning(s) above: fix them or be sure they are deliberate.')


if __name__ == '__main__':
    main()
