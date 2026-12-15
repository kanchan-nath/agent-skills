"""Demo: "summer photo dump". Makes every asset carousel.html uses. Run:  scripts/py scripts/prep.py <project>
Photos: media/me/ (the person's own photos, here CC0 stand-ins), props + surfaces: media/raw/ (SOURCES.md)."""
import seamkit as S

# ---- the person cut-out: Apple's person matte keeps every petal of the crown; the photo ends at the chest,
#      so the layout lets her bleed off the bottom edge (the flat edge is never on canvas)
S.person('friend', 'me/02-flowers.jpg', backdrop=True)   # plain yellow wall: keys it out of the gaps between the leaves

# ---- props shot on white: Vision mask + white key, so nothing of the studio background survives
S.prop('coffee', 'raw/coffee.jpg')
S.prop('grapes', 'raw/grapes.jpg', choke=2, fringe=2, sat=1.12, bright=1.04)   # small old photo: pull in its pale rim, a little fresher
S.sticker('strawberry', 'raw/strawberry.jpg')                        # die-cut sticker: smooth white border baked in
S.prop('lemon', 'raw/lemon.jpg', keep=(0, 0, 1290, 1153))          # the whole lemon (left half of the photo)
S.sticker('lemon-half', 'raw/lemon.jpg', keep=(1290, 0, 2400, 1153))  # the cut half, as a die-cut sticker

# ---- the digicam with a photo on its screen: corners measured with  scripts/py scripts/grid.py <project> raw/camera.jpg
#      (then a 10 px grid around each corner). The wrist strap is dropped, the outline straightened.
S.device('camera', 'raw/camera.jpg', screen=[(392, 470), (1316, 706), (1316, 1527), (400, 1262)],
         inside='me/06-dog.jpg', centering=(0.72, 0.45), radius=10, drop=[(2079, 1090, 2400, 1230), (2092, 900, 2400, 1500)], smooth=2)

# ---- an already cut-out PNG (transparent background): used as is, one cherry kept
S.prop('cherry', 'raw/cherries.png', keep=(930, 0, 1500, 760), fringe=2)   # its own edge had a pale rim

# ---- grounds: a real photo or a real surface on every slide, never the flat placeholder
S.photo('bg-coast', 'me/01-coast.jpg', size=(2160, 2700), centering=(0.5, 0.62))
S.surface('bg-sand', 'raw/sand.jpg', bright=1.03, contrast=0.85, sat=0.95, blur=1.4)     # calmer, no sponge look at 1:1
S.photo('bg-palms', 'me/03-palms.jpg', size=(2160, 2700), centering=(0.5, 0.5), warmth=0.035)   # takes the lavender out of the sky
S.photo('bg-huts', 'me/04-huts.jpg', size=(2160, 2700), centering=(0.3, 0.5))
S.marble('bg-marble', 'raw/marble.jpg', vein=150, gamma=0.55)

# ---- photos that sit inside frames (the Photo Booth window)
S.photo('booth-shot', 'me/05-camera-girl.jpg', size=(1600, 1200), centering=(0.42, 0.35))
