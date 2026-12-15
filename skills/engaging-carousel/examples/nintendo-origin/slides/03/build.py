"""Slide 03 — the detours. "In the sixties, Hiroshi Yamauchi tried everything. A taxi company. Instant rice. All failed. Then came toys."
Every time comes from the voice (data/03.words.json). Every picture appears once in the whole carousel."""
import os, sys
sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *

V = Words('../../data/03.words.json')
U, K = 'media/use', 'media/clips'
c = Comp(10.0)
T = {k: fr(V.t(w)) for k, w in dict(hiroshi='Hiroshi', tried='tried', a='A', company='company.', instant='Instant', rice='rice.',
                                     all_='All', then='Then', toys='toys.').items()}

# 0.00 "In the sixties," — Nintendo's all-plastic playing cards (amber): still a card company
still(c, 0, T['hiroshi'], f'{U}/plastic_cards.jpg', z=1, push=1.07)
captions(c, [([('In', 0.0), ('the', V.t('the')), ('sixties,', V.t('sixties,'))], T['hiroshi'], 'serif')])
finish(c, 0, T['hiroshi'], grid=True)

# 1.37 "Hiroshi Yamauchi tried everything." — his real Wikipedia record, "3rd President of Nintendo" marked on "tried"
s = 600 / 642
focus_card(c, T['hiroshi'], T['a'], f'{U}/wp_hiroshi.png', z=1, card_w=600, y=560,
           mark=(round(26 * s), round(764 * s), round(592 * s), round(40 * s), T['tried']), light=True)
captions(c, [(V.span('Hiroshi', 'everything.'), T['a'])], y='86%')

# 3.53 "A taxi company." — taxis at night (moving, teal), punched on "company"
broll(c, T['a'], T['instant'], f'{K}/taxi.mp4', z=1, rate=0.05, focus_in=5, punches=[(T['company'], 1.16)])
sfx(c, T['a'], 'click')
captions(c, [(V.span('A', 'company.'), T['instant'])])

# 4.93 "Instant rice." — a bowl of rice, then rice falling in slow motion on "rice"
still(c, T['instant'], T['rice'], f'{U}/rice.jpg', z=1, push=1.08)
tile_reveal(c, T['instant'], f'{U}/rice.jpg', z=2, seed=4)
broll(c, T['rice'], T['all_'], f'{K}/rice_fall.mp4', z=1, rate=0.04)
sfx(c, T['rice'], 'click')
captions(c, [(V.span('Instant', 'rice.'), T['all_'])])
finish(c, T['instant'], T['all_'], grid=False)

# 6.20 "All failed." — black, the voice alone (the bed cuts out)
black(c, T['all_'], T['then'], z=1)
captions(c, [(V.span('All', 'failed.'), T['then'], 'serif')])
c.bed(T['all_'] - 0.02, T['then'] - 0.04, -70, 0.012)

# 7.33 "Then came toys." — the beat back; Nintendo's Ultra Machine, tiled in
still(c, T['then'], 10.0, f'{U}/ultra_machine.jpg', z=1, push=1.07)
tile_reveal(c, T['then'], f'{U}/ultra_machine.jpg', z=2, seed=6)
captions(c, [(V.span('Then', 'toys.'), 10.0, 'big')], y='70%')
finish(c, T['then'], 10.0, grid=True)
swipe_cue(c, 9.05, 10.0)

c.write('index.html', title='03 the detours')
c.write_cues('cues.json')
print('03 built', len(c.cues), 'cues')
