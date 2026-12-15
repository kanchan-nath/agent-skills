"""Slide 01 — hook. "Nintendo is one hundred and thirty seven years old. For most of that time, it never made a video game."
Every time comes from the voice (data/01.words.json). Every picture appears once in the whole carousel."""
import os, sys
sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *

V = Words('../../data/01.words.json')
U = 'media/use'
c = Comp(10.0)
T = {k: fr(V.t(w)) for k, w in dict(one='one', old='old.', for_='For', it='it', never='never', a='a', video='video').items()}

# 0.00 "Nintendo is" — the cover: Nintendo's Kyoto headquarters (teal), the real Nintendo mark, SOUND ON
still(c, 0, T['one'], f'{U}/hq_modern.jpg', z=1, push=1.06)
svg_mark(c, 0, T['one'], open('../../media/logos/nintendo.svg').read(), z=40, width=620, y=600, blur_in=False)
sound_on(c, 0, 3.0)
captions(c, [([('Nintendo', 0.0), ('is', V.t('is'))], T['one'])], y='74%')
c.bed(0, T['one'] - 0.04, -8)
finish(c, 0, T['one'], grid=True)

# 1.13 "one hundred and thirty seven years old." — the beat drops; the 1930 headquarters door, the years counting up
_, door = still(c, T['one'], T['old'], f'{U}/hq_1930.jpg', z=1, push=1.08)
c.pre.append(f'gsap.set("#{door}",{{filter:"brightness(.6)"}});')
tile_reveal(c, T['one'], f'{U}/hq_1930.jpg', z=2, seed=3)
count_up(c, T['one'], T['old'], 0, 137, z=40, t_run=T['one'] + 0.15, run=1.1, fmt='{}', y=600, size=260, tick_every=1000)
captions(c, [(V.span('one', 'old.'), T['old'] + 0.6)], y='76%')
finish(c, T['one'], T['old'], grid=True)

# 2.90 "old." — the old three-storey headquarters in Kyoto (amber)
still(c, T['old'], T['for_'], f'{U}/hq_old.jpg', z=1, push=1.07)
tile_reveal(c, T['old'], f'{U}/hq_old.jpg', z=2, seed=5)
finish(c, T['old'], T['for_'], grid=False)

# 3.73 "For most of that time," — what Nintendo actually sold: a sheet of its own card products
still(c, T['for_'], T['it'], f'{U}/cards_poster.jpg', z=1, push=1.10)
sfx(c, T['for_'], 'click')
captions(c, [(V.span('For', 'time,'), T['it'])])
finish(c, T['for_'], T['it'], grid=False)

# 5.20 "it never made" — consoles flick past (they all came later); 5.87 "a video game." — the Switch 2
strobe(c, T['it'], T['a'], [f'{U}/switch.jpg', f'{U}/gameboy.jpg', f'{U}/nes.jpg', f'{U}/gba.jpg', f'{U}/famicom.jpg'], z=1, step_frames=4, tracker=False)
still(c, T['a'], 10.0, f'{U}/switch2.jpg', z=1, push=1.08)
sfx(c, T['a'], 'click')
captions(c, [(V.span('it', 'made'), T['a']), (V.span('a', 'game.'), 10.0, 'big')])
finish(c, T['a'], 10.0, grid=False)
swipe_cue(c, 9.05, 10.0)

c.write('index.html', title='01 hook')
c.write_cues('cues.json')
print('01 built', len(c.cues), 'cues')
