"""Silver Noir 3D documentary — soundtrack, 100 % local and procedural (numpy/scipy): no samples, no AI audio.
Narration (Kokoro, data/narration.wav) on top of a slow C-minor score (cello drone, soft pad, a felt heartbeat through
the middle, sparse piano at the open and the close, a major chord at the end; plan in data/score.json) and sound design keyed to
data/cues.json (node tools/capture.mjs cues data/cues.json). Soft by design: no hats, no ticks, no glitches,
everything above ~6 kHz rolled off, the music ducks under the voice.

  ~/.claude/skills/documentary-3d/scripts/py tools/mix.py .      → data/mix.wav
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 58.5
N = int(DUR * SR)
rng = np.random.default_rng(7)
cues = json.loads((P / 'data/cues.json').read_text())

def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'low'); return signal.lfilter(b, a, x, axis=0)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x, axis=0)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x, axis=0)
def db(x): return 10 ** (x / 20)
def tt(n): return np.arange(n) / SR
def st(x, pan=0.0):
    if x.ndim == 2: return x
    return np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
def place(buf, x, t, g=1.0, pan=0.0):
    x = st(x, pan); i = int(round(t * SR))
    if i >= len(buf): return
    if i < 0: x = x[-i:]; i = 0
    x = x[: len(buf) - i]; buf[i:i + len(x)] += x * g
def env(n, a=0.005, r=0.1):
    t = tt(n); d = n / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(r, 1e-4), 0, 1)
def ramp(t0, t1, v0, v1):
    t = tt(N); return np.interp(t, [t0, t1], [v0, v1])
def reverb_ir(rt=0.7, pre=0.012, damp=3500, width=1.0):
    n = int(rt * 1.3 * SR); t = tt(n); e = np.exp(-6.9 * t / rt)
    l = lp(rng.standard_normal(n), damp) * e; r = lp(rng.standard_normal(n), damp) * e
    ir = np.zeros((n + int(pre * SR), 2)); ir[int(pre * SR):, 0] = l; ir[int(pre * SR):, 1] = l * (1 - width) + r * width
    return ir / np.sqrt((ir ** 2).sum() / 2)
def verb(x, ir, wet=0.3):
    x = st(x); y = np.stack([signal.fftconvolve(x[:, k], ir[:, k])[: len(x)] for k in range(2)], 1)
    return x * (1 - wet) + y * wet
HALL = reverb_ir(3.2, 0.03, 2400); ROOM = reverb_ir(0.7, 0.01, 2600)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def cello(midi, n, vib=4.5):
    t = tt(n); f = mf(midi); ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * vib * t))) / SR
    x = sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 9))
    return lp(x, 900, 2)
def pad(midis, n):
    t = tt(n); y = np.zeros(n)
    for m in midis:
        for d in (-0.003, 0.0, 0.004): y += np.sin(2 * np.pi * mf(m) * (1 + d) * t + rng.random() * 6) + 0.3 * np.sin(4 * np.pi * mf(m) * (1 + d) * t)
    return lp(y / (len(midis) * 3), 1400)
def piano(midi, v=1.0, dur=4.0):
    f = mf(midi); n = int(dur * SR); t = tt(n)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.001 * f * t) * np.exp(-t * 1.4) + 0.1 * np.sin(2 * np.pi * 3.003 * f * t) * np.exp(-t * 2.6)
    return lp(x * np.exp(-t * 0.9) * np.minimum(1, t / 0.006), 2200) * v
def noise(n): return rng.standard_normal(n)

music = np.zeros((N, 2)); amb = np.zeros((N, 2)); fx = np.zeros((N, 2))
C = {}
for c in cues: C.setdefault(c['type'], []).append(c['t'])
starts = sorted([(c['t'], c['type']) for c in cues if c['type'] in ('rain_in', 'gallery', 'room', 'projector', 'void', 'wind', 'dawn')])

# ---------------- score (data/score.json; a default plan when it is missing) ----------------
# {"roots": [[t, midi|null], …], "pads": [[t0, t1, [midis], dB], …], "pulse": [t0, t1, beat_s],
#  "piano": [[t, midi, vel], …], "final": [t, [midis]], "light": [t, [midis]]}
sc_path = P / 'data/score.json'
if sc_path.exists(): SC = json.loads(sc_path.read_text())
else:
    ends = C.get('end', [DUR - 3.0]); te = ends[0]
    SC = {"roots": [[0.0, 36], [DUR * 0.35, 32], [DUR * 0.55, 31], [DUR * 0.7, 36]], "pads": [[DUR * 0.1, DUR * 0.25, [51, 55, 58], -30], [DUR * 0.75, te, [51, 55, 58], -28]],
          "pulse": [DUR * 0.25, DUR * 0.55, 0.82], "piano": [[0.35, 60, 0.5], [2.0, 63, 0.42], [DUR * 0.76, 60, 0.4], [DUR * 0.8, 63, 0.35]], "final": [te, [36, 48, 55, 60, 64]]}
roots = SC['roots']
for i, (t0, m) in enumerate(roots):
    t1 = roots[i + 1][0] if i + 1 < len(roots) else DUR
    if m is None: continue
    n = int((t1 - t0 + 1.2) * SR); x = cello(m, n) * 0.7 + cello(m + 7, n) * 0.35 + cello(m - 12, n) * 0.25
    x *= env(n, 0.9, 1.2); place(music, x, t0 - 0.3, db(-20), 0.0)
for (t0, t1, ch, g) in SC.get('pads', []):
    n = int((t1 - t0 + 1.0) * SR); place(music, pad(ch, n) * env(n, 0.8, 1.0), t0, db(g))
if SC.get('pulse'):
    p0, p1, beat = SC['pulse']; t = p0
    while t < p1 - 0.15:
        n = int(0.5 * SR); tk = tt(n); f = 52 * np.exp(-tk * 9) + 40
        k = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 7) * np.minimum(1, tk / 0.004)
        g = db(-22 + 7 * (t - p0) / max(1, p1 - p0))
        place(music, lp(k, 180), t, g); place(music, lp(k, 180) * 0.45, t + 0.24, g); t += beat
for (tm, m, v) in SC.get('piano', []): place(music, piano(m, v), tm, db(-12), -0.15)
if SC.get('light'):
    tl, ch = SC['light']
    for m in ch: place(music, piano(m, 0.32, 6.0), tl + (m - ch[0]) * 0.015, db(-12), 0.1)
if SC.get('final'):
    tf, ch = SC['final']
    for m in ch: place(music, piano(m, 0.38, 7.0), tf, db(-11), 0.0)
music = verb(music, HALL, 0.42)

# ---------------- ambience per scene ----------------
for i, (t0, kind) in enumerate(starts):
    t1 = starts[i + 1][0] if i + 1 < len(starts) else DUR
    n = int((t1 - t0 + 0.25) * SR); e = env(n, 0.06, 0.25)
    if kind == 'rain_in':
        w = lp(hp(noise(n), 400), 5200) * 0.5 + lp(noise(n), 600) * 0.4
        drips = np.zeros(n)
        for _ in range(int((t1 - t0) * 18)):
            j = rng.integers(0, n - 4000); m2 = int(0.03 * SR); dt = tt(m2)
            drips[j:j + m2] += np.sin(2 * np.pi * (1200 + rng.random() * 1800) * dt) * np.exp(-dt * 120) * rng.random() * 0.6
        x = np.stack([w + drips * 0.5, lp(hp(noise(n), 400), 5200) * 0.5 + lp(noise(n), 600) * 0.4 + drips * 0.4], 1)
        place(amb, x * e[:, None], t0, db(-37))
    elif kind == 'projector':
        tk = tt(n); clat = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 15.5 * tk))) * lp(noise(n), 1800) * 0.35
        fan = lp(noise(n), 260) * 0.8 + 0.15 * np.sin(2 * np.pi * 100 * tk)
        place(amb, verb((clat + fan) * e, ROOM, 0.3), t0, db(-30), 0.3)
    elif kind in ('wind', 'void', 'dawn'):
        tk = tt(n); g = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * tk + 1) * np.sin(2 * np.pi * 0.07 * tk)
        w = bp(noise(n), 180, 1400) * g; place(amb, np.stack([w, np.roll(w, 2400)], 1) * e[:, None], t0, db(-29 if kind == 'wind' else -34))
    else:  # gallery / room tone
        x = lp(noise(n), 300) * 0.8 + lp(hp(noise(n), 300), 1200) * 0.15
        place(amb, st(x * e), t0, db(-38))

# ---------------- sound design on the cues ----------------
def swish(d, f0, f1, curve=1.0):
    n = int(d * SR); tk = tt(n); x = noise(n); y = np.zeros(n)
    for a, b in [(0, n)]:
        fc = f0 + (f1 - f0) * (tk / d) ** curve
    # one-pole sweep approximation: blend of band-passes
    lo = bp(x, max(60, f0 * 0.8), min(9000, f0 * 2.0)); hi = bp(x, max(60, f1 * 0.6), min(9000, f1 * 1.6))
    w = (tk / d); return (lo * (1 - w) + hi * w) * np.sin(np.pi * np.clip(tk / d, 0, 1)) ** 1.5
def boom(d=2.5, f=46):
    n = int(d * SR); tk = tt(n); ff = f * (1 + 0.6 * np.exp(-tk * 6)); x = np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-tk * 2.2) * np.minimum(1, tk / 0.01)
    return lp(x + lp(noise(n), 120) * np.exp(-tk * 5) * 0.5, 220)
def ring(f, d=2.2):
    n = int(d * SR); tk = tt(n); return sum(np.sin(2 * np.pi * f * r * tk) * np.exp(-tk * (2.2 + r)) / r for r in (1, 2.76, 5.4)) * np.minimum(1, tk / 0.002)
for t in C.get('ink', []): place(fx, lp(swish(0.55, 900, 2600), 5000), t, db(-30), 0.2)
for t in C.get('pencil', []): place(fx, lp(swish(0.75, 1500, 3500) * (0.7 + 0.3 * np.sign(np.sin(2 * np.pi * 9 * tt(int(0.75 * SR))))), 5200), t, db(-30))
for t in C.get('slide', []): place(fx, lp(swish(0.38, 500, 1800), 4000), t, db(-28), 0.3)
for t in C.get('brush', []): place(fx, lp(swish(0.22, 700, 2000), 4500), t, db(-32), rng.uniform(-0.5, 0.5))
for t in C.get('etch', []): place(fx, verb(lp(swish(0.9, 2000, 4200), 6000), ROOM, 0.3), t, db(-34))
for t in C.get('thread', []): place(fx, lp(swish(1.0, 1800, 900), 4000) * 0.8, t, db(-31))
for t in C.get('swell', []): n = int(1.6 * SR); tk = tt(n); place(fx, verb(lp(noise(n) * (tk / 1.6) ** 2.5, 2600) * np.minimum(1, (1.6 - tk) / 0.08), HALL, 0.5), t - 1.2, db(-30))
for t in C.get('tick', []): place(fx, verb(lp(ring(420, 0.6), 1500), ROOM, 0.4), t, db(-34))
for t in C.get('creak', []): n = int(1.1 * SR); tk = tt(n); place(fx, verb(bp(noise(n), 300, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * tk)) * np.sin(np.pi * tk / 1.1), ROOM, 0.4), t, db(-30), -0.2)
for t in C.get('crack', []): place(fx, boom(3.0, 44), t, db(-14)); place(fx, lp(swish(0.5, 1200, 3500), 5000), t, db(-26))
for t in C.get('hit', []): place(fx, boom(2.2, 52), t, db(-20))
for t in C.get('flip', []):
    for k in range(12): place(fx, lp(swish(0.12, 900, 2400), 4500), t + k * 0.07 + rng.random() * 0.03, db(-33), rng.uniform(-0.6, 0.6))
for t in C.get('settle', []): place(fx, verb(lp(ring(523.25, 2.5) + ring(659.25, 2.5) * 0.6, 3000), HALL, 0.5), t, db(-28))
for t in C.get('crumble', []): n = int(1.6 * SR); tk = tt(n); place(fx, lp(hp(noise(n), 900), 4800) * np.exp(-tk * 1.2) * (1 - np.exp(-tk * 30)), t, db(-29))
for t in C.get('coin', []):
    n = int(1.8 * SR); tk = tt(n); rate = 18 * (1 + 6 * tk / 1.8)
    spin = ring(2600, 1.8) * 0.0
    taps = np.zeros(n); ph = np.cumsum(rate) / SR
    for j in np.where(np.diff(np.floor(ph)) > 0)[0]: m2 = min(1200, n - j); taps[j:j + m2] += np.sin(2 * np.pi * 3100 * tt(m2)) * np.exp(-tt(m2) * 300)
    x = verb(lp(taps * np.clip(1 - tk / 1.8, 0, 1) + ring(1975, 1.8) * 0.5, 5500), ROOM, 0.3)
    place(fx, x, t, db(-27))
for t in C.get('pin', []): place(fx, verb(lp(ring(260, 0.5), 900) + lp(noise(int(0.05 * SR)), 1500).repeat(1)[:int(0.5 * SR)] if False else lp(ring(260, 0.5), 900), ROOM, 0.3), t, db(-24))
for t in C.get('tock', []): place(fx, verb(lp(ring(190, 0.3), 700), ROOM, 0.3), t, db(-38))
for t in C.get('coins', []):
    for k in range(3): place(fx, verb(lp(ring(2200 + rng.random() * 1400, 0.35), 5000), ROOM, 0.25), t + k * 0.05 + rng.random() * 0.03, db(-36), rng.uniform(-0.5, 0.5))
for t in C.get('fire', []):
    n = int(4.8 * SR); x = lp(noise(n), 900) * 0.5
    for _ in range(40): j = rng.integers(0, n - 2000); m2 = int(0.012 * SR); x[j:j + m2] += lp(noise(m2), 3000) * rng.random() * 1.2
    place(fx, x * env(n, 0.3, 0.6), t, db(-36))
for t in C.get('lock', []):
    for dt, f in [(0.0, 520), (0.32, 380)]: place(fx, verb(lp(ring(f, 0.35) + noise(int(0.35 * SR)) * np.exp(-tt(int(0.35 * SR)) * 60) * 0.6, 3500), ROOM, 0.35), t + dt, db(-24))
    place(fx, boom(1.2, 70) * 0.5, t + 0.34, db(-24))
for t in C.get('chime', []): place(fx, verb(lp(ring(784, 3.0) + ring(1175, 3.0) * 0.5, 3500), HALL, 0.45), t, db(-30))
for t in C.get('flare', []): place(fx, lp(swish(0.8, 300, 900), 1500), t - 0.2, db(-34))

# ---------------- voice + duck + master ----------------
v, vsr = sf.read(P / 'data/narration.wav'); v = st(v) if v.ndim == 1 else v
assert vsr == SR, vsr
voice = np.zeros((N, 2)); voice[:min(N, len(v))] = v[:N]
lvl = np.sqrt(np.maximum(lp(voice[:, 0] ** 2, 6), 0))
duck = 1 - 0.5 * np.clip(lvl / (lvl.max() * 0.25 + 1e-6), 0, 1)
music *= db(-13); amb *= db(8); fx *= db(2)
mix = voice * db(-1.5) + music * duck[:, None] + amb * (0.75 + 0.25 * duck[:, None]) + fx
mix = lp(mix, 9000)
rms = np.sqrt((mix ** 2).mean()); mix *= db(-19) / rms
pk = np.abs(mix).max()
if pk > db(-1.5): mix *= db(-1.5) / pk
fo = int(0.5 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
sf.write(P / 'data/mix.wav', mix.astype(np.float32), SR, subtype='PCM_24')
(P / 'data/stems').mkdir(exist_ok=True)
for name, x in [('voice', voice * db(-1.5)), ('music', music), ('amb', amb), ('fx', fx)]: sf.write(P / f'data/stems/{name}.wav', (x * db(-19) / rms).astype(np.float32), SR)
print(f'data/mix.wav  {DUR:.2f}s  rms {20*np.log10(np.sqrt((mix**2).mean())):.1f} dBFS  peak {20*np.log10(np.abs(mix).max()):.1f} dBFS')
