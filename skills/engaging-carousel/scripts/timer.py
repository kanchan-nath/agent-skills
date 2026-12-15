"""How long has this carousel taken? (new_carousel.py started the clock in timer.json.)

  scripts/py scripts/timer.py <project>            minutes so far
  scripts/py scripts/timer.py <project> --claim N  record the number the narration will SAY (story.json "minutes")
  scripts/py scripts/timer.py <project> --final    total time; fails if it is more than the claimed number

A carousel that says how long it took must say the truth. Claim a number just before voicing the last slide
(minutes so far + ~3 for the last render and checks, rounded UP), finish, then run --final: if the real total went
past the claim, re-voice that slide with the real number (voice.py --only NN) and re-render it (render.py --only NN).
"""
import json, math, sys, time
from pathlib import Path

P = Path(sys.argv[1]); t = json.loads((P / 'timer.json').read_text())
mins = (time.time() - t['started']) / 60
S = json.loads((P / 'story.json').read_text())
if '--claim' in sys.argv:
    n = int(sys.argv[sys.argv.index('--claim') + 1]); S['minutes'] = n; (P / 'story.json').write_text(json.dumps(S, indent=1))
    print(f'{mins:.1f} min so far; the narration will say {n} minutes')
elif '--final' in sys.argv:
    t['finished'] = time.time(); t['minutes'] = round(mins, 1); (P / 'timer.json').write_text(json.dumps(t, indent=1))
    claim = S.get('minutes')
    print(f'total {mins:.1f} min (started {t["started_iso"]}); claimed {claim}')
    if claim is not None and math.ceil(mins) > int(claim):
        print(f'OVER: the carousel says {claim} but it took {math.ceil(mins)}. Re-voice and re-render the last slide.'); sys.exit(1)
else:
    print(f'{mins:.1f} min so far')
