"""Slide 02 — the start. "It began in eighteen eighty-nine in Kyoto. Fusajiro Yamauchi made hanafuda, Japanese playing cards."
Every time comes from the voice (data/02.words.json). Every picture appears once in the whole carousel."""
import os, sys
sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *

V = Words('../../data/02.words.json')
U, K = 'media/use', 'media/clips'
c = Comp(10.0)
T = {k: fr(V.t(w)) for k, w in dict(eighteen='eighteen', in2='in', kyoto='Kyoto.', fusajiro='Fusajiro', yamauchi='Yamauchi', made='made',
                                     japanese='Japanese', cards='cards.').items()}
T['in2'] = fr(V.t('in', 2))

# 0.00 "It began in 1889" — the 1889 Nintendo storefront in Kyoto (B&W); 1889 in chrome serif on "eighteen"
still(c, 0, T['in2'], f'{U}/store_1889.jpg', z=1, push=1.08)
keyword(c, T['eighteen'], T['in2'], '1889', z=40, y=980, kind='title', size=190)
captions(c, [([('It', 0.0), ('began', V.t('began')), ('in', V.t('in'))], T['eighteen'])], y='72%')
finish(c, 0, T['in2'], grid=True)

# 1.53 "in Kyoto." — a Kyoto temple (moving, amber)
broll(c, T['in2'], T['fusajiro'], f'{K}/kyoto.mp4', z=1, rate=0.05, focus_in=6)
sfx(c, T['in2'], 'click')
captions(c, [(V.span('in', 'Kyoto.', after=1.4), T['fusajiro'])])

# 3.17 "Fusajiro Yamauchi" — his real Wikipedia record: 1st President of Nintendo, in office from September 23, 1889
focus_card(c, T['fusajiro'], T['made'], f'{U}/wp_fusajiro.png', z=1, card_w=760, y=600,
           mark=(round(140 * 760 / 644), round(222 * 760 / 644), round(365 * 760 / 644), round(44 * 760 / 644), T['yamauchi']), light=True)
captions(c, [(V.span('Fusajiro', 'Yamauchi'), T['made'])], y='86%')

# 4.40 "made hanafuda," — the cards land one by one (four real hanafuda photos), a click each
cards = [(f'{U}/card_hf{k}.jpg', x, y, 420, r, T['made'] + 0.05 + (k - 1) * 0.26) for k, (x, y, r) in
         zip(range(1, 5), [(320, 470, -6), (770, 500, 5), (330, 900, 4), (760, 930, -5)])]
pop_collage(c, T['made'], T['japanese'], cards, z=1)
captions(c, [(V.span('made', 'hanafuda,'), T['japanese'])])

# 5.80 "Japanese playing cards." — Nintendo's own early Showa deck (Mushibana), amber
still(c, T['japanese'], 7.55, f'{U}/mushibana.jpg', z=1, push=1.08)
tile_reveal(c, T['japanese'], f'{U}/mushibana.jpg', z=2, seed=7)
captions(c, [(V.span('Japanese', 'cards.'), 10.0, 'serif')], y='74%')
finish(c, T['japanese'], 7.55, grid=False)

# tail — the brass plate: THE NINTENDO PLAYING CARD CO., KYOTO, JAPAN
still(c, 7.55, 10.0, f'{U}/plate.jpg', z=1, push=1.06)
tile_reveal(c, 7.55, f'{U}/plate.jpg', z=2, seed=9)
finish(c, 7.55, 10.0, grid=False)
swipe_cue(c, 9.05, 10.0)

c.write('index.html', title='02 the start')
c.write_cues('cues.json')
print('02 built', len(c.cues), 'cues')
