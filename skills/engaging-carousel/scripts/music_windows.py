"""Pick a 10 s window of the background track for every slide, so the beat does something on purpose.

  scripts/py scripts/music_windows.py <project>            print the windows + write them into story.json
  scripts/py scripts/music_windows.py <project> --dry-run  print only

Reads story.json (music.file, slide_dur, slides) and data/NN.words.json.
- Slide 1: the track's biggest DROP (energy jump) lands on the first word of the hook's SECOND sentence ("Wait." /
  drop on "This carousel..."), the Editor V1 move: a quiet first beat, then the beat slams in.
- The other slides: windows from the track's steady, loud stretches (the beat runs under the voice), each starting
  on a beat, spread so neighbouring slides don't play the same bars.
The windows are a starting point: a build can still cut the bed (c.bed) under a punchline.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

SR = 22050


def main():
    P = Path(sys.argv[1]); dry = '--dry-run' in sys.argv
    S = json.loads((P / 'story.json').read_text())
    mu = S.get('music') or {}
    if not mu.get('file'):
        sys.exit('story.json has no music.file')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(P / mu['file']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32); dur = len(y) / SR
    h = SR // 20                                               # 50 ms frames
    e = np.array([np.sqrt(np.mean(y[i:i + h] ** 2) + 1e-12) for i in range(0, len(y) - h, h)]); db = 20 * np.log10(e)
    sm = np.convolve(db, np.ones(10) / 10, mode='same')        # 0.5 s smoothing
    # beat period from the onset autocorrelation
    flux = np.maximum(np.diff(db), 0); ac = np.correlate(flux - flux.mean(), flux - flux.mean(), 'full')[len(flux) - 1:]
    lags = np.arange(len(ac)) * 0.05; ok = (lags > 0.3) & (lags < 1.0); beat = float(lags[ok][np.argmax(ac[ok])])
    sd = float(S.get('slide_dur', 10.0)); n = len(S['slides'])
    # the drop: the frame where the next 1.5 s stays loud compared with the 1 s before it (quiet -> the beat slams
    # in and STAYS; an isolated hit followed by a break is not a drop), not inside the last slide_dur seconds
    cs = np.concatenate([[0], np.cumsum(db)]); lim = int((dur - sd) / 0.05)
    rise = np.array([(cs[i + 30] - cs[i]) / 30 - (cs[i] - cs[i - 20]) / 20 for i in range(20, min(lim, len(db) - 30))])
    drop = (int(np.argmax(rise)) + 20) * 0.05
    W = json.loads((P / 'data' / f"{S['slides'][0]['id']}.words.json").read_text())
    ends = [i for i, w in enumerate(W) if w['w'].endswith(('.', '?', '!'))]
    anchor = W[ends[0] + 1]['s'] if ends and ends[0] + 1 < len(W) else 1.0
    win = {S['slides'][0]['id']: round(max(0.0, drop - anchor), 3)}
    # the others: loud + steady 10 s windows on the beat grid, greedy, avoiding the slide-1 window
    starts = np.arange(0, max(0.01, dur - sd), beat)
    def score(t):
        a, b = int(t / 0.05), int((t + sd) / 0.05); seg = sm[a:b]
        return seg.mean() - 0.5 * seg.std() if len(seg) else -999
    taken = [win[S['slides'][0]['id']]]
    for s in S['slides'][1:]:
        best = max((t for t in starts if all(abs(t - u) >= sd * 0.6 for u in taken)), key=score, default=float(starts[0]))
        win[s['id']] = round(float(best), 3); taken.append(best)
    print(f'track {dur:.1f}s, beat {beat:.3f}s (~{60 / beat:.0f} BPM), drop at {drop:.2f}s → slide 1 lands it on word {anchor:.2f}s')
    for sid, t in win.items():
        print(f'  {sid}: {t:6.2f} → {t + sd:6.2f}')
    if not dry:
        S['music']['windows'] = win; (P / 'story.json').write_text(json.dumps(S, indent=1)); print('written to story.json')


if __name__ == '__main__':
    main()
