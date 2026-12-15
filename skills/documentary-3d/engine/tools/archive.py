"""Real archive records for the film, from Wikimedia Commons (Library of Congress, NYPL, DPLA scans are mirrored there).
Every file is checked for a free licence (public domain, CC0, CC BY, CC BY-SA) and logged in archive/SOURCES.md.

  python3 tools/archive.py search "Standard Oil Trust certificate"          titles of matching files
  python3 tools/archive.py get "File:Standard Oil Trust 1882.jpg" cert_1882   → archive/cert_1882.jpg + SOURCES.md row
  python3 tools/archive.py bw cert_1882 [--max 2048] [--contrast 1.15] [--crop l,t,r,b]   → assets/cert_1882.jpg (black and white)
  python3 tools/archive.py cut person_full                                  → assets/person_full.png (Apple Vision cut-out, b/w)

Commons rate-limits bursts (HTTP 429): the tool waits and retries. Use a generic user agent; never send personal details.
"""
import json, os, sys, time, subprocess, urllib.parse, urllib.request
UA = 'DocumentaryResearch/1.0 (archive lookup for an educational film)'
API = 'https://commons.wikimedia.org/w/api.php?'
FREE = ('public domain', 'pd', 'cc0', 'cc by', 'cc-by', 'no restrictions')

def call(params, tries=6):
    for a in range(tries):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(params), headers={'User-Agent': UA}), timeout=40))
        except Exception as e:
            time.sleep(4 + a * 4)
    raise SystemExit('commons did not answer')

def fetch(url, tries=8):
    for a in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=90).read()
        except Exception:
            time.sleep(6 + a * 6)
    raise SystemExit('download failed: ' + url)

def search(q):
    d = call({'action': 'query', 'list': 'search', 'srnamespace': 6, 'srlimit': 15, 'format': 'json', 'srsearch': q})
    for r in d['query']['search']:
        if not r['title'].lower().endswith(('.pdf', '.djvu', '.tif', '.tiff', '.webm', '.ogv')): print(r['title'])

def get(title, name):
    d = call({'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': '2400', 'format': 'json', 'titles': title})
    pg = next(iter(d['query']['pages'].values())); ii = pg['imageinfo'][0]; m = ii.get('extmetadata', {})
    g = lambda k: (m.get(k, {}).get('value', '') or '').replace('\n', ' ')
    lic = g('LicenseShortName')
    if not any(f in lic.lower() for f in FREE): raise SystemExit(f'NOT FREE ({lic}) — pick another record: {title}')
    url = ii.get('thumburl') or ii['url']
    os.makedirs('archive', exist_ok=True); ext = os.path.splitext(url.split('?')[0])[1].lower() or '.jpg'
    out = f'archive/{name}{ext}'; data = fetch(url); open(out, 'wb').write(data)
    import re; strip = lambda h: re.sub('<[^>]+>', '', h).strip()[:140]
    row = f"| `{name}{ext}` | {title[5:]} | {strip(g('DateTimeOriginal'))} | {strip(g('Artist'))} | {lic} | https://commons.wikimedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))} |\n"
    src = 'archive/SOURCES.md'
    if not os.path.exists(src): open(src, 'w').write('# Archive records (all real, all free to use)\n\n| file | record | date | author | licence | source |\n|---|---|---|---|---|---|\n')
    open(src, 'a').write(row); print(out, lic)

def bw(name, maxw=2048, contrast=1.15, crop=None):
    from PIL import Image, ImageOps, ImageEnhance
    src = next(f for f in os.listdir('archive') if os.path.splitext(f)[0] == name)
    im = Image.open('archive/' + src).convert('RGB')
    if crop: W, H = im.size; im = im.crop((int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H)))
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    g = ImageEnhance.Contrast(ImageOps.autocontrast(im.convert('L'), cutoff=0.4)).enhance(contrast)
    os.makedirs('assets', exist_ok=True); g.convert('RGB').save(f'assets/{name}.jpg', quality=90); print(f'assets/{name}.jpg', g.size)

def cut(name):
    from PIL import Image, ImageOps, ImageEnhance
    src = next(f for f in os.listdir('archive') if os.path.splitext(f)[0] == name)
    here = os.path.dirname(os.path.abspath(__file__)); raw = f'assets/{name}_raw.png'; os.makedirs('assets', exist_ok=True)
    subprocess.run(['swift', os.path.join(here, 'cutout.swift'), 'archive/' + src, raw], check=True)
    im = Image.open(raw).convert('RGBA'); im = im.crop(im.getchannel('A').getbbox())
    g = ImageEnhance.Contrast(ImageOps.autocontrast(im.convert('L'), cutoff=0.5)).enhance(1.15)
    Image.merge('RGBA', (g, g, g, im.getchannel('A'))).save(f'assets/{name}.png'); os.remove(raw); print(f'assets/{name}.png', im.size)

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(0)
    opt = lambda k, d: (a[a.index(k) + 1] if k in a else d)
    if a[0] == 'search': search(' '.join(a[1:]))
    elif a[0] == 'get': get(a[1], a[2])
    elif a[0] == 'bw': bw(a[1], int(opt('--max', 2048)), float(opt('--contrast', 1.15)), [float(x) for x in opt('--crop', '').split(',')] if '--crop' in a else None)
    elif a[0] == 'cut': cut(a[1])
    else: print(__doc__)
