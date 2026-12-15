"""seamkit: cut-outs with zero leftover background, plus sized photos and surfaces, for a seamless carousel.

A project's build/prep.py starts with `import seamkit as S` and is run with
    scripts/py scripts/prep.py <project>
which puts this file on the path and points it at the project. Photo paths are relative to the project's
media/ folder ('me/IMG_0412.jpg', 'raw/coffee.jpg') or absolute. Everything lands in build/assets/.

High level (one line per asset):
  S.person(name, photo, ...)        person cut-out: Apple's person matte for hair + the instance mask for the body
  S.prop(name, photo, ...)          object cut-out: Vision mask (+ a studio key for shots on white/grey)
  S.sticker(name, photo, ...)       the same, with a smooth white die-cut border baked in
  S.device(name, photo, screen=[TL, TR, BR, BL], inside=photo2, ...)  object with a photo warped into its screen
  S.photo(name, photo, size=None, centering=(.5, .5))   sized photo: a slide ground, or the picture in a frame
  S.surface(name, photo, ...)       rug / wood / sand / tiles ground, 2160x2700
  S.marble(name, photo, ...)        marble ground toned to white with soft grey veins
  S.done()                          writes build/assets/info.json and the magenta QA sheets in build/qa/

Low level (for odd cases): load_rgb, vision_alpha, person_alpha, white_key, clean, soften, defringe,
decontaminate, guided, tighten, choke, main_body, into_screen, save_cutout, save_photo, grid.

Vision runs once per photo and is cached in cutouts/ (re-run only when the photo changes).
Apple Vision = macOS 14+. HEIC is converted with `sips`; photos over 4000 px are worked on at 4000 px.
"""
import glob, json, os, subprocess, sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
HOME = Path(os.environ.get('SEAMLESS_HOME', Path.home() / '.seamless-carousel'))
MAX_CUT = 2600          # longest side of a saved cut-out (enough for 2x renders at ~1300 css px)
WORK_MAX = 4000         # photos bigger than this are worked on at this size
P = MEDIA = CUT = A = QA = None
info, made = {}, []


# ------------------------------------------------------------------ project + files
def use(project):
    """Point the library at a project folder (scripts/prep.py does this for you)."""
    global P, MEDIA, CUT, A, QA
    P = Path(project).resolve()
    MEDIA, CUT, A, QA = P / 'media', P / 'cutouts', P / 'build' / 'assets', P / 'build' / 'qa'
    for d in (CUT, A, QA):
        d.mkdir(parents=True, exist_ok=True)
    old = A / 'info.json'
    if old.exists():
        info.update(json.loads(old.read_text()))
    return P


def _need():
    if P is None:
        sys.exit('seamkit: no project. Run prep with:  scripts/py scripts/prep.py <project>')


def _orig(path):
    _need()
    p = Path(path)
    p = p if p.is_absolute() else MEDIA / p
    if not p.exists():
        sys.exit(f'seamkit: photo not found: {p}')
    return p


def _key(path):
    """Cache name for a photo's Vision masks: folder + name, so me/camera.jpg and raw/camera.jpg never mix."""
    p = _orig(path)
    return f'{p.parent.name}-{p.stem}'


def src(path):
    """The working copy of a photo: HEIC -> JPEG (sips), huge photos -> 4000 px. Vision and numpy both read
    this copy, so their pixels line up."""
    p = _orig(path)
    heic = p.suffix.lower() in ('.heic', '.heif')
    big = False
    if not heic:
        with Image.open(p) as im:
            big = max(im.size) > WORK_MAX
    if not (heic or big):
        return p
    out = CUT / f'{_key(p)}.work.jpg'
    if out.exists() and out.stat().st_mtime >= p.stat().st_mtime:
        return out
    tmp = p
    if heic:
        tmp = CUT / f'{_key(p)}.heic.jpg'
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '95', str(p), '--out', str(tmp)],
                       check=True, capture_output=True)
    im = ImageOps.exif_transpose(Image.open(tmp)).convert('RGB')
    s = min(1, WORK_MAX / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(out, quality=95)
    if tmp != p:
        tmp.unlink(missing_ok=True)
    return out


def load_rgb(path, denoise=0):
    """The photo as an RGB array. denoise=4..10 cleans sensor grain (old product shots) before cutting."""
    rgb = np.asarray(ImageOps.exif_transpose(Image.open(src(path))).convert('RGB'))
    if denoise:
        rgb = cv2.fastNlMeansDenoisingColored(np.ascontiguousarray(rgb), None, denoise, denoise, 7, 21)
    return rgb


# ------------------------------------------------------------------ Apple Vision (cached)
def tool(name):
    """Compiled by setup.sh into ~/.seamless-carousel/bin, else the prebuilt universal binary we ship."""
    for c in (HOME / 'bin' / name, HERE / 'vision' / 'prebuilt' / name):
        if c.exists() and os.access(c, os.X_OK):
            return str(c)
    sys.exit(f'seamkit: Apple Vision tool "{name}" is missing. Run:  bash {HERE / "setup.sh"}')


def _fresh(out, photo):
    return out.exists() and out.stat().st_mtime >= Path(photo).stat().st_mtime


def _run(cmd, what):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode == 3:
        return False
    if r.returncode != 0:
        sys.exit(f'seamkit: {what} failed ({r.returncode}): {r.stderr.strip()}')
    return True


def vision_alpha(path, instances=None):
    """Apple Vision subject mask ("lift subject"), 0..1 float, the photo's size. `instances`: None = every
    subject Vision found, merged; or a list like [1] / [1, 3] to keep only some (see cutouts/<folder>-<name>.inst-N.png)."""
    s, key = src(path), _key(path)
    prefix = CUT / f'{key}.inst'
    pattern = f'{glob.escape(key)}.inst-*.png'
    found = sorted(CUT.glob(pattern))
    if not found or not _fresh(found[0], s):
        for f in found:
            f.unlink()
        if not _run([tool('cutout_instances'), str(s), str(prefix)], 'cutout_instances'):
            print(f'  ! Vision found no subject in {s.name}')
            return np.zeros(Image.open(s).size[::-1], np.float32)
        found = sorted(CUT.glob(pattern))
    keep = [f for f in found if instances is None or int(f.stem.rsplit('-', 1)[1]) in instances]
    a = None
    for f in keep:
        x = np.asarray(Image.open(f).convert('RGBA'))[..., 3].astype(np.float32) / 255
        a = x if a is None else np.maximum(a, x)
    if a is None:
        sys.exit(f'seamkit: instances={instances} matches none of {[f.name for f in found]}')
    if len(found) > 1:
        print(f'  · {s.name}: Vision found {len(found)} subjects, using {instances or "all"}')
    return a


def person_alpha(path):
    """Apple Vision person segmentation (accurate), 0..1 float, the photo's size. Best on hair."""
    s = src(path)
    out = CUT / f'{_key(path)}.person.png'
    if not _fresh(out, s):
        if not _run([tool('person_matte'), str(s), str(out)], 'person_matte'):
            sys.exit(f'seamkit: no person found in {s.name}')
    m = np.asarray(Image.open(out).convert('L')).astype(np.float32) / 255
    h, w = Image.open(s).size[::-1]
    if m.shape != (h, w):
        m = cv2.resize(m, (w, h), interpolation=cv2.INTER_LINEAR)
    return m


# ------------------------------------------------------------------ matte maths
def guided(I, p, r=8, eps=1e-4):
    """He et al. guided filter: a coarse matte snaps to the photo's real edges."""
    I = I.astype(np.float32) / 255 if I.dtype == np.uint8 else I
    p = p.astype(np.float32)
    box = lambda x: cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
    gray = cv2.cvtColor(I, cv2.COLOR_RGB2GRAY) if I.ndim == 3 else I
    mI, mp = box(gray), box(p)
    a = (box(gray * p) - mI * mp) / (box(gray * gray) - mI * mI + eps)
    b = mp - a * mI
    return np.clip(box(a) * gray + box(b), 0, 1)


def decontaminate(rgb, alpha, inset=3, radius=6, fringe=0):
    """Recolour only the see-through rim (alpha < 0.97) from pixels at least `inset` px inside the solid
    subject, so whatever was behind it (sky, a dark ceiling, a sunlit wall) can't show as a rim.
    fringe=N also recolours the outermost N px of the solid part (a pale rim left by a white studio background)."""
    solid = (alpha > 0.97).astype(np.uint8)
    k = inset + fringe
    core = cv2.erode(solid, np.ones((2 * k + 1, 2 * k + 1), np.uint8)).astype(np.float32)
    rim = (alpha > 0.002) & (alpha <= 0.97)
    if fringe:
        rim |= (alpha > 0.97) & (cv2.erode(solid, np.ones((2 * fringe + 1, 2 * fringe + 1), np.uint8)) == 0)
    den = cv2.GaussianBlur(core, (0, 0), radius) + 1e-5
    out = rgb.astype(np.float32).copy()
    for c in range(3):
        fill = cv2.GaussianBlur(rgb[..., c].astype(np.float32) * core, (0, 0), radius) / den
        out[..., c][rim] = fill[rim]
    return np.clip(out, 0, 255).astype(np.uint8)


def defringe(rgb, alpha, radius=7):
    """Replace colour on the semi-transparent rim with the subject's own nearby colour (wider than decontaminate)."""
    solid = (alpha > 0.97).astype(np.float32)
    den = cv2.GaussianBlur(solid, (0, 0), radius) + 1e-4
    out = rgb.astype(np.float32).copy()
    rim = (alpha <= 0.97) & (den > 0.01)
    for c in range(3):
        fill = cv2.GaussianBlur(rgb[..., c].astype(np.float32) * solid, (0, 0), radius) / den
        out[..., c][rim] = fill[rim]
    return np.clip(out, 0, 255).astype(np.uint8)


def tighten(alpha, floor=0.12):
    """Drop faint wisps (alpha below `floor`) and rescale the rest."""
    return np.clip((alpha - floor) / (1 - floor), 0, 1)


def choke(alpha, px=1.5):
    """Pull the matte in by ~px pixels (removes the contaminated outermost band)."""
    a = np.clip(alpha, 0, 1).astype(np.float32)
    k = max(1, int(round(px)))
    e = cv2.erode(a, np.ones((2 * k + 1, 2 * k + 1), np.uint8))
    return cv2.GaussianBlur(e, (0, 0), 0.7)


def white_key(rgb, sat_min=38, dark_max=150):
    """Object pixels on a white / light-grey studio background: anything saturated or dark."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    return ((hsv[..., 1] > sat_min) | (hsv[..., 2] < dark_max)).astype(np.uint8)


def clean(mask, min_island=0.002, max_hole=0.004):
    """Drop specks and islands, fill small holes (highlights), keep big real holes (a cup handle).
    Sizes are fractions of the whole photo's area."""
    m = (np.asarray(mask) > 0.5).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    area = m.size
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= min_island * area:
            keep[lab == i] = 1
    inv = 1 - keep
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        touches = x == 0 or y == 0 or x + w == inv.shape[1] or y + h == inv.shape[0]
        if not touches and a < max_hole * area:
            keep[lab == i] = 1
    return keep


def soften(binary, soft_alpha=None, choke=1):
    """Binary mask -> alpha: choke by `choke` px, then a light feather. Where a soft (Vision) alpha exists
    inside the mask, keep its finer edge."""
    k = np.ones((2 * choke + 1, 2 * choke + 1), np.uint8)
    b = cv2.erode(binary, k) if choke else binary
    a = cv2.GaussianBlur(b.astype(np.float32), (0, 0), 0.9)
    if soft_alpha is not None and soft_alpha.max() > 0:
        a = np.minimum(a, cv2.erode(soft_alpha, k) if choke else soft_alpha)
    return np.clip(a, 0, 1)


def main_body(alpha, floor=0.2):
    """Keep only alpha connected to the biggest blob: stray strands and specks in the sky go."""
    n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > floor).astype(np.uint8), 8)
    if n <= 1:
        return alpha
    keep = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.float32)
    return alpha * cv2.dilate(keep, np.ones((9, 9), np.uint8))


def backdrop_key(rgb, alpha, known_bg, tol=7, min_chroma=18, max_spread=8):
    """For photos on a plain *coloured* backdrop (a painted wall, coloured studio paper, clear blue sky): removes
    the little gaps of backdrop the masks keep (between leaves, fingers, curls). The backdrop colour is estimated
    locally from `known_bg` pixels (so gradients and vignettes don't matter) and compared by hue/chroma with a
    tight tolerance: a gap in shadow is darker but the same colour, while leaves, petals, skin and shadows on the
    subject differ in hue and stay. Refuses white/grey backdrops (no colour to key on) and busy ones."""
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    H, W = alpha.shape
    k = max(1, max(H, W) // 750)                       # estimate at low resolution, then upsample
    small = lambda x: cv2.resize(x, (W // k, H // k), interpolation=cv2.INTER_AREA)
    kb = small(known_bg.astype(np.float32))
    if kb.sum() < 2000 / (k * k):
        print('  ! backdrop key: too little backdrop visible, skipped')
        return alpha
    sig = max(H, W) / k / 30
    den = cv2.GaussianBlur(kb, (0, 0), sig) + 1e-6
    loc = np.dstack([cv2.resize(cv2.GaussianBlur(small(lab[..., c]) * kb, (0, 0), sig) / den, (W, H)) for c in range(3)])
    chroma = float(np.median(np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)[known_bg]))
    if chroma < min_chroma:
        print(f'  ! backdrop key: backdrop has no colour to key on (chroma {chroma:.0f} < {min_chroma}), skipped')
        return alpha
    dab = np.hypot(lab[..., 1] - loc[..., 1], lab[..., 2] - loc[..., 2])
    spread = float(np.percentile(dab[known_bg], 90))
    if spread > max_spread:
        print(f'  ! backdrop key: backdrop is not plain (spread {spread:.1f} > {max_spread}), skipped')
        return alpha
    dL = lab[..., 0] - loc[..., 0]
    t = tol + spread
    w = np.clip((dab - t) / (0.5 * t), 0, 1)           # 0 = backdrop colour
    w = np.where((dL > 12) | (dL < -90), 1, w)          # much brighter than the backdrop, or near black: subject
    out = np.minimum(alpha, alpha * cv2.GaussianBlur(w.astype(np.float32), (0, 0), 0.8))
    print(f'  · backdrop key: removed {int(((alpha > 0.5) & (out < 0.5)).sum())} px of backdrop colour '
          f'(backdrop chroma {chroma:.0f}, spread {spread:.1f})')
    return out


def _boxes(alpha, keep=None, drop=None):
    """keep / drop: (x0, y0, x1, y1) boxes in photo pixels (a list of them is fine). Zero alpha outside the
    keep boxes and inside the drop boxes, e.g. a wrist strap, a railing, a second person."""
    a = alpha.copy()
    one = lambda b: b if b and isinstance(b[0], (list, tuple)) else ([b] if b else [])
    if keep:
        m = np.zeros_like(a)
        for x0, y0, x1, y1 in one(keep):
            m[int(y0):int(y1), int(x0):int(x1)] = 1
        a *= m
    for x0, y0, x1, y1 in one(drop):
        a[int(y0):int(y1), int(x0):int(x1)] = 0
    return a


# ------------------------------------------------------------------ saving
def save_cutout(name, rgb, alpha, rotate=0, flip=False, max_side=MAX_CUT, kind='obj', fringe=0):
    """Recolour the rim, crop to the subject, optional rotate / mirror, cap the size, save build/assets/<name>.png."""
    rgb = decontaminate(rgb, alpha, fringe=fringe)
    im = Image.fromarray(np.dstack([rgb, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), 'RGBA')
    bbox = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        sys.exit(f'seamkit: cut-out "{name}" is empty (the mask removed everything)')
    im = im.crop(bbox)
    if flip:
        im = ImageOps.mirror(im)
    if rotate:
        im = im.rotate(rotate, expand=True, resample=Image.BICUBIC)
    s = min(1, max_side / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(A / f'{name}.png', optimize=True)
    info[name] = dict(kind=kind, w=im.width, h=im.height, bbox=list(bbox), scale=round(s, 4),
                      src=[int(alpha.shape[1]), int(alpha.shape[0])], rotate=rotate, flip=bool(flip))
    made.append((name, kind))
    print(f'cutout  {name:16s} {im.width}x{im.height}  ({kind})')
    return A / f'{name}.png'


def tone(im, bright=1.0, contrast=1.0, sat=1.0, warmth=0.0):
    """Gentle grading: brightness / contrast / saturation factors, warmth +0.03..0.08 takes a blue or lavender
    cast out (negative cools). Only to fix a cast or make a ground calmer, never to restyle someone's photos."""
    im = ImageEnhance.Brightness(im).enhance(bright) if bright != 1 else im
    im = ImageEnhance.Contrast(im).enhance(contrast) if contrast != 1 else im
    im = ImageEnhance.Color(im).enhance(sat) if sat != 1 else im
    if warmth:
        a = np.asarray(im).astype(np.float32)
        a[..., 0] *= 1 + warmth; a[..., 1] *= 1 + warmth * 0.35; a[..., 2] *= 1 - warmth
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return im


def save_photo(name, path, size=None, centering=(0.5, 0.5), max_side=3400, quality=94, **grade):
    """A photo for a slide ground (size=(2160, 2700)) or for a frame. centering moves the crop (0..1, 0..1).
    grade: bright=, contrast=, sat=, warmth= (see tone())."""
    im = ImageOps.exif_transpose(Image.open(src(path))).convert('RGB')
    if size:
        im = ImageOps.fit(im, size, Image.LANCZOS, centering=centering)
    if grade:
        im = tone(im, **grade)
    s = min(1, max_side / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(A / f'{name}.jpg', quality=quality)
    info[name] = dict(kind='photo', w=im.width, h=im.height)
    print(f'photo   {name:16s} {im.width}x{im.height}')
    return A / f'{name}.jpg'


photo = save_photo


# ------------------------------------------------------------------ high level
def person(name, path, hair_until='auto', hair_floor=0.3, body_floor=0.12, radius=6, eps=2e-4,
           instances=None, keep=None, drop=None, rotate=0, flip=False, denoise=0, backdrop=False, fringe=0,
           fill_gate=0):
    """Person cut-out, the reference recipe. Apple's person matte (best on hair) is snapped to the photo with a
    guided filter; above the hairline it gets a firm floor (no sky wisps), below it is merged with the choked
    Vision instance mask (holds chin, arms and clothes); then a 1 px choke, stray strands dropped, rim recoloured.

    hair_until: where the hair zone ends. 'auto' (default) picks the row in the head where the two masks agree
                best (forehead, jaw), so the merge never cuts through hair, a hat or a flower crown. Or a fraction of
                the person's height from the top of their head (0.16 = standing shot), or a pixel row (> 1).
    keep / drop: boxes in photo pixels to keep / erase (a railing, a hand you will hide anyway, a second person).
    Hands that touch something (a railing, a glass, another person) never cut cleanly: hide them in the layout
    behind an object or a sticker instead of erasing them here.
    If hair shows see-through (purple on the magenta sheet), the hair zone reaches too low: set hair_until lower.
    backdrop=True: the photo has a plain backdrop (studio paper, a wall, clear sky); its colour is keyed out
    near the edges, where the masks tend to keep little gaps of it (between leaves, fingers, curls).
    fill_gate=0.05: the instance mask may only fill in where the person matte sees some person, so it can't paste
    back bits of background. It also drops what only the instance mask holds (a backpack, a held phone), so it
    is off by default."""
    rgb = load_rgb(path, denoise)
    pm = person_alpha(path)
    va = vision_alpha(path, instances)
    ys = np.nonzero((pm > 0.5).any(1))[0]
    if not len(ys):
        sys.exit(f'seamkit: no person in {path}')
    top, bot = int(ys[0]), int(ys[-1])
    rows = np.arange(rgb.shape[0], dtype=np.float32)[:, None]
    a0 = np.where(pm < 0.02, 0, guided(rgb, pm, r=radius, eps=eps))
    v = choke(va, 4)
    if fill_gate:
        v = v * np.clip((pm - fill_gate) / fill_gate, 0, 1)
    if hair_until == 'auto':                         # the row where person matte and instance mask agree best
        lo, hi = top + int(0.06 * (bot - top)), top + int(0.26 * (bot - top))   # within the head
        dis = np.abs(v - tighten(a0, body_floor)).sum(1) / (np.maximum(v, a0).sum(1) + 1)
        dis = cv2.blur(dis.astype(np.float32)[:, None], (1, 41))[:, 0]
        hl = lo + int(np.argmin(dis[lo:hi]))
    else:
        hl = int(hair_until) if hair_until > 1 else int(top + hair_until * (bot - top))
    a = np.where(rows < hl, tighten(a0, hair_floor), tighten(a0, body_floor))
    a = choke(np.maximum(a, v * np.clip((rows - hl) / 40.0, 0, 1)), 1)
    print(f'  · {name}: hair zone ends at row {hl} ({(hl - top) / max(1, bot - top):.0%} of the person)')
    a = main_body(a)
    if backdrop:
        a = backdrop_key(rgb, a, (pm < 0.02) & (va < 0.02))
    a = _boxes(a, keep, drop)
    return save_cutout(name, rgb, a, rotate=rotate, flip=flip, kind='person', fringe=fringe)


def prop(name, path, key='white', max_hole=0.004, min_island=0.002, instances=None, keep=None, drop=None,
         sat_min=38, dark_max=150, choke=1, rotate=0, flip=False, rgb=None, denoise=0, backdrop=False, fringe=0,
         smooth=0, bright=1.0, sat=1.0):
    """Object cut-out. Start from Vision's mask; for a studio shot on white or light grey (key='white') also
    count every saturated or dark pixel as object, so parts Vision drops (a saucer, a stem) come back and
    white specks go. key=None: Vision only, keeping its soft edge (objects on busy backgrounds).
    max_hole: holes smaller than this fraction of the photo are filled (glare); bigger ones stay (a cup handle).
    Use 0.0003 for things with real see-through gaps (sunglasses between the lenses).
    A grey shadow or noisy floor next to the object gets keyed as object (ragged rim on the magenta sheet):
    use key=None there, or drop= a box over the shadow. A pale outline left by the white background: choke=2
    and/or fringe=2. backdrop=True: key out a plain coloured backdrop near the edges (see person()).
    smooth=2..4 straightens a wobbly outline on hard, man-made things (a camera, a phone, a cup).
    bright= / sat= lift a dull object a little (1.05-1.2)."""
    if rgb is None:
        im0 = ImageOps.exif_transpose(Image.open(src(path)))
        if im0.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im0.info:
            al = np.asarray(im0.convert('RGBA'))[..., 3].astype(np.float32) / 255
            if (al < 0.04).mean() > 0.05:           # already cut out: trust its own transparency
                print(f'  · {Path(path).name}: already has a transparent background, using it as is')
                return save_cutout(name, load_rgb(path, denoise), _boxes(al, keep, drop), rotate=rotate, flip=flip,
                                   fringe=fringe)
    rgb = load_rgb(path, denoise) if rgb is None else rgb
    if bright != 1 or sat != 1:
        rgb = np.asarray(tone(Image.fromarray(rgb), bright=bright, sat=sat))
    va = _boxes(vision_alpha(path, instances), keep, drop)
    sm = (lambda m: (cv2.GaussianBlur(m.astype(np.float32), (0, 0), smooth) > 0.5).astype(np.uint8)) if smooth else (lambda m: m)
    if key:
        m = np.maximum((va > 0.5).astype(np.uint8), _boxes(white_key(rgb, sat_min, dark_max).astype(np.float32),
                                                           keep, drop).astype(np.uint8))
        a = soften(sm(clean(m, min_island, max_hole)), choke=choke)
    else:
        a = soften(sm(clean(va, min_island, max_hole)), None if smooth else va, choke=choke)
    if backdrop:
        a = backdrop_key(rgb, a, va < 0.02)
    return save_cutout(name, rgb, a, rotate=rotate, flip=flip, fringe=fringe)


def sticker(name, path, border=0.03, **kw):
    """A die-cut sticker: the cut-out (made like prop(), same options) with a smooth white border baked in.
    The border follows the outline but rounds off spikes (leaf tips, stems), like a real die-cut, instead of the
    ragged edge a CSS outline gives. border = its width as a fraction of the sticker's longest side.
    In carousel.html use cut(src, 'sticker'), which only adds the soft shadow."""
    out = prop(name, path, **kw)
    im = Image.open(out).convert('RGBA')
    b = max(4, int(border * max(im.size)))
    pad = b + 6
    big = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0)); big.alpha_composite(im, (pad, pad))
    a = (np.asarray(big)[..., 3] > 128).astype(np.uint8)
    o = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * b + 1, 2 * b + 1)))
    o = (cv2.GaussianBlur(o.astype(np.float32), (0, 0), b / 2.5) > 0.5).astype(np.float32)   # round the spikes
    o = np.maximum(o, a)
    o = cv2.GaussianBlur(o, (0, 0), 0.8)
    white = Image.fromarray(np.dstack([np.full(o.shape + (3,), 255, np.uint8), (o * 255).astype(np.uint8)]), 'RGBA')
    white.alpha_composite(big)
    white.save(out, optimize=True)
    info[name].update(kind='sticker', w=white.width, h=white.height)
    info[name].pop('src', None)                       # padded: no photo border left to check
    made[-1] = (name, 'sticker')
    print(f'sticker {name:16s} {white.width}x{white.height}  (white die-cut border {b} px)')
    return out


def into_screen(rgb, quad, inside, radius=16, sheen=0.16):
    """Warp the `inside` photo (an RGB array) into the screen `quad` [TL, TR, BR, BL] of `rgb`, with rounded
    corners and a faint glass sheen top-left."""
    H, W = rgb.shape[:2]; ph, pw = inside.shape[:2]
    Mx = cv2.getPerspectiveTransform(np.float32([[0, 0], [pw, 0], [pw, ph], [0, ph]]), np.float32(quad))
    warped = cv2.warpPerspective(inside, Mx, (W, H), flags=cv2.INTER_CUBIC).astype(np.float32)
    mask = np.zeros((ph, pw), np.uint8)
    cv2.rectangle(mask, (radius, 0), (pw - radius, ph), 255, -1)
    cv2.rectangle(mask, (0, radius), (pw, ph - radius), 255, -1)
    for cx, cy in [(radius, radius), (pw - radius, radius), (radius, ph - radius), (pw - radius, ph - radius)]:
        cv2.circle(mask, (cx, cy), radius, 255, -1)
    m = cv2.warpPerspective(cv2.GaussianBlur(mask, (0, 0), 1.2), Mx, (W, H)).astype(np.float32)[..., None] / 255
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x0, y0 = quad[0]; x1, y1 = quad[2]
    t = np.clip(((xx - x0) / (x1 - x0) + (yy - y0) / (y1 - y0)) / 2, 0, 1)[..., None]
    warped = warped * 0.94 + 255 * np.clip(sheen - t * 0.4, 0, 1)
    return np.clip(rgb * (1 - m) + warped * m, 0, 255).astype(np.uint8)


def device(name, path, screen, inside, centering=(0.5, 0.5), radius=16, key=None, denoise=0, **kw):
    """A camera / phone / laptop cut out with a photo inside its screen. `screen`: the 4 screen corners in the
    device photo's pixels [TL, TR, BR, BL]; measure them with  scripts/py scripts/grid.py <photo>  (then a fine
    grid around each corner). `inside`: the photo that goes on the screen (cropped to the screen's shape).
    key=None by default: devices are grey/silver, which a white key cannot tell from their shadow."""
    rgb = load_rgb(path, denoise)
    q = np.float32(screen)
    sw = (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2
    sh = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2
    k = 1.25
    pic = np.asarray(ImageOps.fit(ImageOps.exif_transpose(Image.open(src(inside))).convert('RGB'),
                                  (int(sw * k), int(sh * k)), Image.LANCZOS, centering=centering))
    rgb = into_screen(rgb, screen, pic, radius=radius)
    return prop(name, path, key=key, rgb=rgb, **kw)


def surface(name, path, box=None, bright=1.0, contrast=1.0, sat=1.0, blur=0.0, size=(2160, 2700), warmth=0.0):
    """A real surface for a slide ground (rug, wood, sand, tiles, linen): crop `box` (photo pixels; default the
    biggest 4:5 centre crop), tone it down so props on top read, save 2160x2700. A texture that looks harsh or
    sponge-like at 1:1: blur=1.2..2 and contrast=0.85."""
    im = ImageOps.exif_transpose(Image.open(src(path))).convert('RGB')
    im = im.crop(box) if box else im
    im = ImageOps.fit(im, size, Image.LANCZOS)
    im = tone(im, bright, contrast, sat, warmth)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    im.save(A / f'{name}.jpg', quality=94)
    info[name] = dict(kind='surface', w=im.width, h=im.height)
    print(f'surface {name:16s} {im.width}x{im.height}')
    return A / f'{name}.jpg'


def marble(name, path, box=None, lo_pct=0.3, hi_pct=97, base=247, vein=105, gamma=0.7, size=(2160, 2700)):
    """Marble photos are often dim, beige and noisy: smooth, neutralise, and map the tones so the base reads
    white and the veins stay soft grey (percentiles, so nothing clips into flat patches)."""
    im = ImageOps.exif_transpose(Image.open(src(path))).convert('RGB')
    im = ImageOps.fit(im.crop(box) if box else im, size, Image.LANCZOS)
    g = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)).convert('L'), np.float32)
    lo, hi = np.percentile(g, lo_pct), np.percentile(g, hi_pct)
    v = vein + np.clip((g - lo) / (hi - lo + 1e-6), 0, 1) ** gamma * (base - vein)
    Image.fromarray(np.stack([v * 0.996, v * 0.996, v], -1).astype(np.uint8)).save(A / f'{name}.jpg', quality=94)
    info[name] = dict(kind='surface', w=size[0], h=size[1])
    print(f'surface {name:16s} {size[0]}x{size[1]} (marble)')
    return A / f'{name}.jpg'


# ------------------------------------------------------------------ QA helpers
def qa_sheet(out, pngs, tile_h=800):
    """Cut-outs on loud magenta, so any leftover background, halo or hole is obvious."""
    tiles = []
    for f in pngs:
        im = Image.open(f).convert('RGBA')
        bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox() or (0, 0, im.width, im.height)
        im = im.crop((max(0, bb[0] - 20), max(0, bb[1] - 20), bb[2] + 20, bb[3] + 20))
        bg = Image.new('RGBA', im.size, (255, 0, 255, 255)); bg.alpha_composite(im)
        s = tile_h / bg.height
        tiles.append(bg.resize((max(1, round(bg.width * s)), tile_h), Image.LANCZOS).convert('RGB'))
    rows, row, w = [], [], 0
    for t in tiles:                                   # wrap at ~3000 px so the sheet stays readable
        if row and w + t.width > 3000:
            rows.append(row); row, w = [], 0
        row.append(t); w += t.width + 10
    rows.append(row)
    W = max(sum(t.width + 10 for t in r) for r in rows)
    sheet = Image.new('RGB', (W, len(rows) * (tile_h + 10)), (20, 20, 20))
    for j, r in enumerate(rows):
        x = 0
        for t in r:
            sheet.paste(t, (x, j * (tile_h + 10))); x += t.width + 10
    sheet.save(out, quality=90)
    return out


def edge_tiles(png, outdir, size=640, n=4):
    """1:1 crops on magenta where problems hide: the top of the subject (hair), its left / right extremes, and
    the most ragged stretch of edge. Returns the paths."""
    im = Image.open(png).convert('RGBA'); a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 128)
    if not len(ys):
        return []
    pts = [(xs[np.argmin(ys)], ys.min()), (xs.min(), ys[np.argmin(xs)]), (xs.max(), ys[np.argmax(xs)])]
    edge = cv2.Canny((a > 128).astype(np.uint8) * 255, 50, 150).astype(np.float32)
    dens = cv2.boxFilter(edge, -1, (size // 2, size // 2))
    yy, xx = np.unravel_index(np.argmax(dens), dens.shape); pts.append((xx, yy))
    bg = Image.new('RGBA', im.size, (255, 0, 255, 255)); bg.alpha_composite(im); bg = bg.convert('RGB')
    out, size = [], min(size, im.width, im.height)
    for k, (x, y) in enumerate(pts[:n]):
        x0 = int(np.clip(x - size // 2, 0, im.width - size)); y0 = int(np.clip(y - size // 4, 0, im.height - size))
        p = Path(outdir) / f'{Path(png).stem}-edge{k + 1}.jpg'
        bg.crop((x0, y0, x0 + size, y0 + size)).save(p, quality=92); out.append(p)
    return out


def grid(path, out=None, box=None, step=None):
    """Draw a labelled pixel grid on a photo (or on a `box` crop of it, enlarged) so screen corners and
    crop boxes can be read off. Returns the path of the grid image."""
    im = ImageOps.exif_transpose(Image.open(src(path))).convert('RGB')
    x0, y0 = (box[0], box[1]) if box else (0, 0)
    if box:
        im = im.crop(box)
    step = step or (20 if box else 100)
    z = max(1, int(1200 / max(im.size))) if box else 1
    s = min(1.0, 2000 / max(im.size)) if not box else z
    im = im.resize((int(im.width * s), int(im.height * s)), Image.NEAREST if box else Image.LANCZOS)
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.load_default(size=26 if box else 30)
    except TypeError:                                  # Pillow < 10.1
        font = ImageFont.load_default()
    for gx in range((x0 // step + 1) * step, x0 + int(im.width / s), step):
        X = (gx - x0) * s; major = gx % (step * 5) == 0
        d.line([(X, 0), (X, im.height)], fill=(255, 0, 80) if major else (0, 220, 255), width=2 if major else 1)
        if major or box:
            d.text((X + 3, 3), str(gx), fill=(255, 255, 0), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    for gy in range((y0 // step + 1) * step, y0 + int(im.height / s), step):
        Y = (gy - y0) * s; major = gy % (step * 5) == 0
        d.line([(0, Y), (im.width, Y)], fill=(255, 0, 80) if major else (0, 220, 255), width=2 if major else 1)
        if major or box:
            d.text((3, Y + 3), str(gy), fill=(255, 255, 0), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    out = Path(out) if out else (QA or Path('.')) / f'grid-{Path(path).stem}{"-%d-%d" % (box[0], box[1]) if box else ""}.jpg'
    im.save(out, quality=88)
    return out


def done():
    """Write build/assets/info.json and the QA sheets for every cut-out made in this run:
    build/qa/cutouts.jpg (all of them on magenta) and build/qa/<name>-edge*.jpg (1:1 crops of the edges)."""
    (A / 'info.json').write_text(json.dumps(info, indent=1))
    pngs = [A / f'{n}.png' for n, _ in made]
    if pngs:
        for f in QA.glob('*-edge*.jpg'):
            f.unlink()
        sheet = qa_sheet(QA / 'cutouts.jpg', pngs)
        tiles = [t for p in pngs for t in edge_tiles(p, QA)]
        print(f'\nQA: look at {sheet} and the {len(tiles)} edge crops in {QA}/ (magenta = background).')
        print('    Any pixel of old background, a light or dark rim, a hole or a stray strand = fix it before layout.')
    return info
