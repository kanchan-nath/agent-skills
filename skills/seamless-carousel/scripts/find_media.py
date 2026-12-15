#!/usr/bin/env python
"""find_media.py — search free, real sources for ONE idea and show the results as a numbered sheet,
so a picture is chosen by LOOKING at it, never by its title. Then fetch the pick with --get.

  scripts/py scripts/find_media.py "<query>" <project> [--kind image|video] [--src ...] [--n 8]
  scripts/py scripts/find_media.py --get <project>/media/search/<slug>.json <index> <name> <project>

Search writes <project>/media/search/<slug>.json (candidates: source, title, licence, author, page,
media url) and <slug>.jpg (the sheet). --get downloads candidate <index> to <project>/media/raw/<name>.<ext>
and appends its credit to <project>/SOURCES.md (title, author, licence, page, date fetched).

Sources (no keys, no logins):
  images   commons (Wikimedia Commons; licence per file: PD, CC0, CC BY, CC BY-SA)
           nasa    (NASA Image Library; public domain)
  videos   mixkit  (mixkit.co tag pages, Mixkit Stock Video Free License: free, commercial OK)
           commons (Wikimedia Commons video; licence per file)
           archive (archive.org moving images; Prelinger etc. mostly public domain, check each item)
           nasa    (NASA videos; public domain)
Seamless-carousel props: studio shots on white or plain grey ("<thing> white background", "<thing> isolated"),
big enough (the sheet shows the size), sharp, no flash glare, nothing see-through. Surfaces: "<berber rug|marble|
wooden table|terrazzo> texture". Public domain / CC0 first: add  hastemplate:"Cc-zero"  to the query for CC0 only,
and "Unsplash" finds the CC0 photos Unsplash gave to Commons. No strangers' faces as filler: photos of people come
only from the person making the carousel. CC BY / CC BY-SA need a credit in the caption: SOURCES.md keeps it for
you (scripts/credits.py writes the line).
"""
import argparse, datetime, json, os, re, subprocess, sys, urllib.error, urllib.parse, urllib.request
from io import BytesIO

UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'}
UA_API = {'User-Agent': 'SeamlessCarouselSkill/1.0 (personal carousel builder; python-urllib)'}


def get(url, hdr=UA, timeout=30, tries=5):
    """Wikimedia throttles browser-looking clients (HTTP 429): its own hosts get the descriptive UA, and a
    429/503 waits (Retry-After, else 2-4-8-16 s) instead of failing."""
    import time
    if 'wikimedia.org' in url or 'wikipedia.org' in url:
        hdr = UA_API
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=timeout).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or k == tries - 1:
                raise
            time.sleep(float(e.headers.get('Retry-After') or 2 ** (k + 1)))


def _strip(s):
    return re.sub(r'<[^>]+>', '', s or '').strip()


# ------------------------------------------------------------------ images
MINW = 900


def commons_image(q, n):
    u = ('https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=%d'
         '&gsrsearch=%s&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=480' % (n * 3, urllib.parse.quote(q + ' filetype:bitmap')))
    out = []
    for p in sorted((json.loads(get(u, UA_API)).get('query', {}).get('pages', {}) or {}).values(), key=lambda p: p.get('index', 0)):
        ii = p['imageinfo'][0]
        if not ii.get('mime', '').startswith('image') or ii.get('width', 0) < MINW:
            continue
        md = ii.get('extmetadata', {})
        out.append(dict(src='commons', kind='image', id=p['title'], title=p['title'][5:], licence=md.get('LicenseShortName', {}).get('value', '?'),
                        author=_strip(md.get('Artist', {}).get('value', ''))[:80], page=ii.get('descriptionurl'),
                        media=ii['url'], thumb=ii.get('thumburl'), size=f"{ii.get('width')}x{ii.get('height')}"))
        if len(out) >= n: break
    return out


def nasa_image(q, n):
    u = 'https://images-api.nasa.gov/search?media_type=image&q=' + urllib.parse.quote(q)
    out = []
    for it in json.loads(get(u, UA_API))['collection']['items'][:n]:
        m = it['data'][0]; thumb = next((l['href'] for l in it.get('links', []) if l.get('render') == 'image'), None)
        nid = m['nasa_id']
        out.append(dict(src='nasa', kind='image', id=nid, title=m.get('title', ''), licence='public domain (NASA)', author='NASA',
                        page=f'https://images.nasa.gov/details/{urllib.parse.quote(nid)}', thumb=thumb,
                        media=f'https://images-assets.nasa.gov/image/{urllib.parse.quote(nid)}/{urllib.parse.quote(nid)}~orig.jpg'))
    return out


# ------------------------------------------------------------------ videos
def mixkit(q, n):
    tag = re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')
    try:
        h = get(f'https://mixkit.co/free-stock-video/{tag}/').decode('utf8', 'ignore')
    except Exception:
        return []
    out = []
    for slug, vid in re.findall(r'href="/free-stock-video/([a-z0-9\-]+)-(\d+)/"', h):
        if any(o['id'] == vid for o in out): continue
        out.append(dict(src='mixkit', kind='video', id=vid, title=slug.replace('-', ' '), licence='Mixkit Stock Video Free License', author='Mixkit',
                        page=f'https://mixkit.co/free-stock-video/{slug}-{vid}/', media=f'https://assets.mixkit.co/videos/{vid}/{vid}-1080.mp4',
                        thumb=f'https://assets.mixkit.co/videos/{vid}/{vid}-thumb-360-0.jpg'))
        if len(out) >= n: break
    return out


def commons_video(q, n):
    u = ('https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=%d'
         '&gsrsearch=%s&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=480' % (n * 2, urllib.parse.quote(q + ' filetype:video')))
    out = []
    for p in (json.loads(get(u, UA_API)).get('query', {}).get('pages', {}) or {}).values():
        ii = p['imageinfo'][0]
        if not ii.get('mime', '').startswith('video'): continue
        md = ii.get('extmetadata', {})
        out.append(dict(src='commons', kind='video', id=p['title'], title=p['title'][5:], licence=md.get('LicenseShortName', {}).get('value', '?'),
                        author=_strip(md.get('Artist', {}).get('value', ''))[:80], page=ii.get('descriptionurl'), media=ii['url'], thumb=ii.get('thumburl')))
    return out[:n]


def archive(q, n):
    qq = f'({q}) AND mediatype:movies'
    u = ('https://archive.org/advancedsearch.php?q=' + urllib.parse.quote(qq) +
         '&fl[]=identifier&fl[]=title&fl[]=licenseurl&fl[]=downloads&sort[]=downloads+desc&rows=%d&output=json' % n)
    out = []
    for d in json.loads(get(u, UA_API))['response']['docs']:
        ident = d['identifier']
        out.append(dict(src='archive', kind='video', id=ident, title=d.get('title', ''), licence=d.get('licenseurl', 'see item'), author='archive.org',
                        page=f'https://archive.org/details/{ident}', thumb=f'https://archive.org/services/img/{ident}', media=None))
    return out


def archive_media(ident):
    md = json.loads(get(f'https://archive.org/metadata/{ident}', UA_API))
    fs = [f for f in md.get('files', []) if f['name'].lower().endswith('.mp4')]
    big = sorted(fs, key=lambda f: -int(f.get('size', 0) or 0))
    return f'https://archive.org/download/{ident}/{urllib.parse.quote(big[0]["name"])}' if big else None


def nasa_video(q, n):
    u = 'https://images-api.nasa.gov/search?media_type=video&q=' + urllib.parse.quote(q)
    out = []
    for it in json.loads(get(u, UA_API))['collection']['items'][:n]:
        m = it['data'][0]; thumb = next((l['href'] for l in it.get('links', []) if l.get('render') == 'image'), None)
        out.append(dict(src='nasa', kind='video', id=m['nasa_id'], title=m.get('title', ''), licence='public domain (NASA)', author='NASA',
                        page=f'https://images.nasa.gov/details/{urllib.parse.quote(m["nasa_id"])}', thumb=thumb, collection=it['href'], media=None))
    return out


SOURCES = {'image': {'commons': commons_image, 'nasa': nasa_image},
           'video': {'mixkit': mixkit, 'commons': commons_video, 'archive': archive, 'nasa': nasa_video}}


def sheet(cands, path):
    from PIL import Image, ImageDraw
    tw, th = 300, 300; cols = 5; rows = max(1, (len(cands) + cols - 1) // cols)
    S = Image.new('RGB', (cols * tw, rows * (th + 34)), (25, 25, 25)); d = ImageDraw.Draw(S)
    for i, c in enumerate(cands):
        x, y = (i % cols) * tw, (i // cols) * (th + 34)
        try:
            im = Image.open(BytesIO(get(c['thumb'], UA, 20))).convert('RGB'); im.thumbnail((tw, th)); S.paste(im, (x, y + 34))
        except Exception:
            d.text((x + 8, y + 120), 'no thumb', fill=(200, 80, 80))
        d.text((x + 4, y + 2), f"{i} [{c['src']}] {c['title'][:36]}", fill=(255, 220, 0))
        d.text((x + 4, y + 17), f"{(c.get('licence') or '')[:24]} {c.get('size') or ''}", fill=(170, 170, 170))
    S.save(path, quality=82)


def fetch(jpath, idx, name, project):
    cands = json.load(open(jpath)); c = cands[int(idx)]
    url = (c.get('media') or '').split('?')[0] or None     # Commons adds ?utm_... tracking to file urls
    if c['src'] == 'archive' and not url:
        url = archive_media(c['id'])
    if c['src'] == 'nasa' and c['kind'] == 'video' and not url:
        files = json.loads(get(c['collection'], UA_API)); url = next((f for f in files if f.endswith('~orig.mp4')), files[0])
    w0 = int(c.get('size', '0x0').split('x')[0])
    if c['src'] == 'commons' and c['kind'] == 'image' and w0 > 2600:
        # Ask the API for a standard-size rendition: arbitrary /2400px- thumbs return an error page, and
        # upload.wikimedia.org throttles (429) a burst of full-size originals; thumb.wikimedia.org does not.
        q = ('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=2000&titles='
             + urllib.parse.quote(c['id']))
        pg = next(iter(json.loads(get(q, UA_API))['query']['pages'].values()))
        url = pg['imageinfo'][0].get('thumburl', url).split('?')[0]
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower() or ('.mp4' if c['kind'] == 'video' else '.jpg')
    url = url.replace('http://', 'https://')
    raw = os.path.join(project, 'media', 'raw'); os.makedirs(raw, exist_ok=True)
    out = os.path.join(raw, name + ext)
    ua = UA_API if 'wikimedia.org' in url else UA
    if ext in ('.tif', '.tiff'): ext = '.jpg'
    subprocess.run(['curl', '-sSL', '--max-time', '90', '--retry', '4', '--retry-delay', '3', '-A', ua['User-Agent'], '-o', out, url], check=True)
    kind = subprocess.run(['file', '-b', '--mime-type', out], capture_output=True, text=True).stdout.strip()
    if c['src'] == 'mixkit' and not kind.startswith('video') and '-1080.mp4' in url:     # some items only have 720
        url = url.replace('-1080.mp4', '-720.mp4')
        subprocess.run(['curl', '-sSL', '--max-time', '90', '-A', UA['User-Agent'], '-o', out, url], check=True)
        kind = subprocess.run(['file', '-b', '--mime-type', out], capture_output=True, text=True).stdout.strip()
    if not (kind.startswith('image') or kind.startswith('video')):
        os.remove(out); sys.exit(f'not media ({kind}) from {url} — pick another candidate')
    line = (f"| {name} | {c['title'][:70]} | {c.get('author') or ''} | {c.get('licence') or ''} | {c.get('page') or url} | "
            f"{datetime.date.today().isoformat()} |\n")
    sp = os.path.join(project, 'SOURCES.md')
    if not os.path.exists(sp):
        open(sp, 'w').write('# Sources\n\nEvery real picture and clip in this carousel, with its licence. CC BY / CC BY-SA need the credit in '
                            'the post caption (or a comment).\n\n| file | title | author | licence | page | fetched |\n|---|---|---|---|---|---|\n')
    if f'| {name} |' not in open(sp).read():
        open(sp, 'a').write(line)
    print(out, kind)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--get':
        fetch(*sys.argv[2:6]); sys.exit(0)
    ap = argparse.ArgumentParser(); ap.add_argument('query'); ap.add_argument('project')
    ap.add_argument('--kind', default='image', choices=['image', 'video'])
    ap.add_argument('--src', default=None); ap.add_argument('--n', type=int, default=10)
    ap.add_argument('--minw', type=int, default=900, help='smallest image width kept (lower it for rare subjects)')
    a = ap.parse_args(); MINW = a.minw
    out = os.path.join(a.project, 'media', 'search'); os.makedirs(out, exist_ok=True)
    slug = re.sub(r'[^a-z0-9]+', '-', (a.kind + ' ' + a.query).lower()).strip('-')[:60]
    srcs = (a.src or ','.join(SOURCES[a.kind])).split(',')
    allc = []
    for s in srcs:
        try:
            allc += SOURCES[a.kind][s](a.query, a.n)
        except Exception as e:
            print(f'{s}: {e}', file=sys.stderr)
    json.dump(allc, open(os.path.join(out, slug + '.json'), 'w'), indent=1)
    sheet(allc, os.path.join(out, slug + '.jpg'))
    print(os.path.join(out, slug + '.jpg'))
    for i, c in enumerate(allc):
        print(i, c['src'], '|', c['title'][:64], '|', c.get('licence'), c.get('size') or '')
