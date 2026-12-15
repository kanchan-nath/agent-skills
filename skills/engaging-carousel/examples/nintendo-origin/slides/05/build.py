"""Slide 05 — payoff + CTA. "A year later, Donkey Kong gave us Mario. And Nintendo still makes playing cards. Follow for more brand stories."
Every time comes from the voice (data/05.words.json). Every picture appears once in the whole carousel."""
import os, sys
sys.path.insert(0, os.path.expanduser('~/.claude/skills/engaging-carousel/components'))
from ec_devices import *

V = Words('../../data/05.words.json')
U = 'media/use'
c = Comp(10.0)
T = {k: fr(V.t(w)) for k, w in dict(donkey='Donkey', mario='Mario.', and_='And', playing='playing', cards='cards.', follow='Follow').items()}

# 0.00 "A year later," — the Donkey Kong arcade board (teal, halftone)
still(c, 0, T['donkey'], f'{U}/dk_pcb.jpg', z=1, push=1.07)
captions(c, [([('A', 0.0), ('year', V.t('year')), ('later,', V.t('later,'))], T['donkey'], 'serif')])
finish(c, 0, T['donkey'], grid=True)

# 1.13 "Donkey Kong gave us" — the cabinet tiles in; 2.17 "Mario." — punched in, the red word
_, cab = still(c, T['donkey'], T['and_'], f'{U}/dk_cabinet.jpg', z=1, push=1.08, origin='50% 30%')
tile_reveal(c, T['donkey'], f'{U}/dk_cabinet.jpg', z=2, seed=14)
c.at(f'tl.set("#{cab}",{{scale:1.22}},{T["mario"]:.4f});')
sfx(c, T['mario'], 'click')
captions(c, [(V.span('Donkey', 'us'), T['mario'])], y='80%')
keyword(c, T['mario'], T['and_'], 'Mario.', z=40, y=1020, kind='shock', blur_in=False)
finish(c, T['donkey'], T['and_'], grid=False)

# 3.13 "And Nintendo still makes" — a modern Nintendo hanafuda game laid out
still(c, T['and_'], T['playing'], f'{U}/koikoi.jpg', z=1, push=1.08)
tile_reveal(c, T['and_'], f'{U}/koikoi.jpg', z=2, seed=16)
captions(c, [(V.span('And', 'makes'), T['playing'])], y='80%')
finish(c, T['and_'], T['playing'], grid=False)

# 4.27 "playing cards." — the proof: nintendo.com/jp today, 花札 (hanafuda) with Mario on them, the name marked
s = 980 / 2000
focus_card(c, T['playing'], T['follow'], f'{U}/nin_hanafuda.png', z=1, card_w=980, y=580,
           mark=(round(70 * s), round(1090 * s), round(300 * s), round(120 * s), T['cards']), light=True)
captions(c, [(V.span('playing', 'cards.'), T['follow'])], y='86%')

# 5.67 "Follow for more brand stories." — the end card over the Nintendo Museum (B&W, dim), two bars assemble
_, mus = still(c, T['follow'], 10.0, f'{U}/museum.jpg', z=1, push=1.05)
c.pre.append(f'gsap.set("#{mus}",{{filter:"brightness(.42)"}});')
sfx(c, T['follow'], 'click')
captions(c, [(V.span('Follow', 'stories.'), 10.0, 'big')], y='48%')
ta = fr(V.e('stories.') + 0.15)
bl, br = c.uid('bar'), c.uid('bar')
c.clip(T['follow'], 10.0, f'<div id="{bl}" style="position:absolute;left:290px;top:900px;width:240px;height:10px;background:#fff"></div>'
                          f'<div id="{br}" style="position:absolute;left:550px;top:900px;width:240px;height:10px;background:var(--ev1-red)"></div>',
       z=50, cls='', style=f'position:absolute;left:0;top:0;width:{W}px;height:{H}px')
c.pre.append(f'gsap.set("#{bl}",{{x:-700}});gsap.set("#{br}",{{x:700}});')
c.at(f'tl.fromTo("#{bl}",{{x:-700}},{{x:0,duration:0.28,ease:"power3.out",immediateRender:false}},{ta:.4f});')
c.at(f'tl.fromTo("#{br}",{{x:700}},{{x:0,duration:0.28,ease:"power3.out",immediateRender:false}},{ta + 0.06:.4f});')
finish(c, T['follow'], 10.0, grid=False)

c.write('index.html', title='05 payoff')
c.write_cues('cues.json')
print('05 built', len(c.cues), 'cues')
