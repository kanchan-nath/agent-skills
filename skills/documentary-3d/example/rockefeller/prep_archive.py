"""Archive records -> black-and-white textures in assets/ (the Silver Noir world has no colour but the ink).
   python3 tools/prep_archive.py            (reads archive/, writes assets/)"""
from PIL import Image, ImageOps, ImageEnhance
import os
A, O = 'archive', 'assets'
def bw(src, dst, maxw=2048, contrast=1.12, crop=None, gamma=1.0):
    im = Image.open(os.path.join(A, src)).convert('RGB')
    if crop: W, H = im.size; im = im.crop((int(crop[0]*W), int(crop[1]*H), int(crop[2]*W), int(crop[3]*H)))
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    g = ImageOps.autocontrast(im.convert('L'), cutoff=0.4)
    g = ImageEnhance.Contrast(g).enhance(contrast)
    if gamma != 1.0: g = g.point(lambda v: 255 * (v / 255) ** gamma)
    g.convert('RGB').save(os.path.join(O, dst), quality=90); print(dst, g.size)
os.makedirs(O, exist_ok=True)
bw('certificate_1882.jpg', 'cert_1882.jpg', 2048, 1.25)
bw('certificate_1897.jpg', 'cert_1897.jpg', 2048, 1.2)
bw('puck_next_1904.jpg', 'puck.jpg', 3000, 1.15)
bw('jdr_portrait_1895.jpg', 'jdr_1895.jpg', 1200)
bw('jdr_head_1913.jpg', 'jdr_1913.jpg', 1216)
bw('tarbell_1904.jpg', 'tarbell.jpg', 640)
bw('roosevelt_1904.jpg', 'roosevelt.jpg', 1200)
bw('standard_oil_works_1889.jpg', 'works_1889.jpg', 2048, 1.2)
bw('triumph_hill_derricks.jpg', 'derricks.jpg', 760)
bw('wells_tanks_derrick_gilmor.jpg', 'wells.jpg', 760)
bw('map_ny_finley_1827.jpg', 'map_1827.jpg', 3000, 1.3, gamma=1.1)
# the 1910 full-length cut-out (Apple Vision mask from tools/cutout.swift) in black and white, trimmed to the figure
im = Image.open(os.path.join(O, 'jdr_full_cut_raw.png')).convert('RGBA')
a = im.getchannel('A'); bbox = a.getbbox(); im = im.crop(bbox)
g = ImageEnhance.Contrast(ImageOps.autocontrast(im.convert('L'), cutoff=0.5)).enhance(1.15)
out = Image.merge('RGBA', (g, g, g, im.getchannel('A'))); out.save(os.path.join(O, 'jdr_full_cut.png')); print('jdr_full_cut.png', out.size)
