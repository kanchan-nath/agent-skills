"""Makes every asset build/carousel.html uses, in build/assets/. Run:  scripts/py scripts/prep.py <project>
Then LOOK at build/qa/cutouts.jpg and build/qa/*-edge*.jpg: magenta = background. Any leftover background, a
light or dark rim, a hole or a stray strand gets fixed here (see the options below) before any layout work.
Paths are relative to media/: me/ = the person's own photos, raw/ = props and surfaces from find_media.py.
A finished example: the skill's example/build/prep.py. Every option is documented in scripts/seamkit.py.
Replace each PHOTO / prop name below with a real file, delete the lines you don't need, keep the names in sync
with carousel.html.
"""
import seamkit as S

# ---- the person, cut out (Apple's person matte for hair + Vision's mask for the body)
#   backdrop=True    a plain *coloured* wall / paper / blue sky behind them: keys it out of gaps between leaves,
#                    fingers, curls (it refuses white, grey and busy backgrounds)
#   hair_until=0.2   only if the magenta sheet shows see-through hair (default 'auto' finds the row itself)
#   drop=(x0, y0, x1, y1)  erase a railing, a second person... (photo pixels; scripts/grid.py shows them)
S.person('person', 'me/PHOTO-OF-THE-PERSON.jpg')

# ---- props shot on white or light grey: Vision mask + white key, nothing of the studio background survives
#   choke=2, fringe=2   a pale outline left on the magenta sheet
#   key=None            a grey shadow / noisy floor got cut along with the object
#   keep=/drop= boxes   one object out of a photo of several (or instances=[1] from cutouts/<name>.inst-N.png)
#   max_hole=0.0003     things with real see-through gaps (sunglasses between the lenses)
#   smooth=2            straighten a wobbly outline on hard things (cameras, phones, cups)
#   a PNG that is already cut out (transparent background) is used as is
S.prop('prop-top', 'raw/PROP-1.jpg')
S.prop('prop-hang', 'raw/PROP-2.jpg')
S.prop('prop-bottom', 'raw/PROP-3.jpg')
S.sticker('sticker-1', 'raw/STICKER-1.jpg')       # die-cut: smooth white border baked in
S.sticker('sticker-2', 'raw/STICKER-2.jpg')

# ---- the digicam with one of their photos on its screen. Measure the 4 screen corners [TL, TR, BR, BL]:
#   scripts/py scripts/grid.py <project> raw/camera.jpg              (whole photo, 100 px grid)
#   scripts/py scripts/grid.py <project> raw/camera.jpg x0 y0 x1 y1  (one corner, 10-20 px grid)
#   a wrist strap: drop= a box over it, starting exactly at the camera's edge
S.device('camera', 'raw/camera.jpg', screen=[(0, 0), (100, 0), (100, 75), (0, 75)],
         inside='me/PHOTO-FOR-THE-SCREEN.jpg', centering=(0.5, 0.45), smooth=2)

# ---- grounds: a real photo or a real surface on every slide (never the flat placeholder)
S.photo('bg-1', 'me/PHOTO-1.jpg', size=(2160, 2700), centering=(0.5, 0.5))   # centering moves the 4:5 crop;
#                                                       warmth=0.03 takes a blue/lavender cast out of a sky
S.surface('bg-2', 'raw/RUG-OR-WOOD.jpg')          # rug, wooden table, sand, tiles; harsh at 1:1? blur=1.4, contrast=0.85
S.photo('bg-3', 'me/PHOTO-3.jpg', size=(2160, 2700))
S.photo('bg-4', 'me/PHOTO-4.jpg', size=(2160, 2700))
S.marble('bg-5', 'raw/MARBLE.jpg')                                            # toned to white, soft grey veins

# ---- photos that sit inside frames (Photo Booth window: 4:3)
S.photo('booth-shot', 'me/SELFIE.jpg', size=(1600, 1200), centering=(0.5, 0.4))
