"""Slide 04 — the engineer. "Engineer Gunpei Yokoi built the Ultra Hand toy. In nineteen eighty, his Game and Watch put games in your pocket."
Every time comes from the voice (data/04.words.json). Every picture appears once in the whole carousel."""
import os, sys
sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *

V = Words('../../data/04.words.json')
U = 'media/use'
c = Comp(10.0)
T = {k: fr(V.t(w)) for k, w in dict(built='built', hand='Hand', in_='In', his='his', put='put', pocket='pocket.').items()}

# 0.00 "Engineer Gunpei Yokoi" — his real Wikipedia record and portrait ("Yokoi in 1994")
focus_card(c, 0, T['built'], f'{U}/wp_yokoi.png', z=1, card_w=560, y=580, rack=False)
captions(c, [([('Engineer', 0.0), ('Gunpei', V.t('Gunpei')), ('Yokoi', V.t('Yokoi'))], T['built'])], y='88%')

# 1.53 "built the Ultra Hand toy." — the Ultra Hand's own record: "Invented by Gunpei Yokoi", marked on "Hand"
s = 760 / 642
focus_card(c, T['built'], T['in_'], f'{U}/wp_ultrahand.png', z=1, card_w=760, y=600,
           mark=(round(20 * s), round(448 * s), round(470 * s), round(40 * s), T['hand']), light=True)
captions(c, [(V.span('built', 'toy.'), T['in_'])], y='86%')

# 3.63 "In nineteen eighty," — the Game & Watch patent drawing on paper, the words in ink above it
paper_card(c, T['in_'], T['his'], f'{U}/gw_patent.jpg', z=1, card_w=640, above=V.span('In', 'eighty,'), invert_in=0)
sfx(c, T['in_'], 'click')

# 4.93 "his Game and Watch" — the first one: Game & Watch Ball (1980)
still(c, T['his'], T['put'], f'{U}/gw_ball.jpg', z=1, push=1.08)
tile_reveal(c, T['his'], f'{U}/gw_ball.jpg', z=2, seed=8)
captions(c, [(V.span('his', 'Watch'), T['put'])], y='80%')
finish(c, T['his'], T['put'], grid=True)

# 5.97 "put games in your" — the Game & Watch line lands card by card
cards = [(f'{U}/card_{n}.jpg', x, y, 420, r, T['put'] + 0.04 + k * 0.22) for k, (n, x, y, r) in
         enumerate([('gw_chef', 320, 470, -5), ('gw_boxing', 770, 500, 4), ('gw_dk2', 330, 900, 3), ('gw_dk', 760, 930, -4)])]
pop_collage(c, T['put'], T['pocket'], cards, z=1)
captions(c, [(V.span('put', 'your'), T['pocket'])])

# 6.93 "pocket." — one in a hand (teal); tail: a whole shelf of them (B&W)
still(c, T['pocket'], 8.40, f'{U}/gw_mario_hand.jpg', z=1, push=1.08)
tile_reveal(c, T['pocket'], f'{U}/gw_mario_hand.jpg', z=2, seed=10)
captions(c, [([('pocket.', V.t('pocket.'))], 8.40, 'big')], y='70%')
still(c, 8.40, 10.0, f'{U}/gw_serie.jpg', z=1, push=1.06)
tile_reveal(c, 8.40, f'{U}/gw_serie.jpg', z=2, seed=12)
finish(c, T['pocket'], 10.0, grid=False)
swipe_cue(c, 9.05, 10.0)

c.write('index.html', title='04 the engineer')
c.write_cues('cues.json')
print('04 built', len(c.cues), 'cues')
