"""Example sound plan for the 'lie' film: data/lines.json + data/words.json -> data/sound_lie.json (music sections + foley cues).
   Copy it to tools/sound_<film>.py for a new story and change the cue list (line numbers refer to script.json lines, 0-based)."""
import json, sys, os
P = sys.argv[1] if len(sys.argv) > 1 else '.'
L = json.load(open(os.path.join(P, 'data/lines.json'), encoding='utf-8')); W = json.load(open(os.path.join(P, 'data/words.json'), encoding='utf-8'))
ln = L['lines']; dur = L['duration']
st = lambda i: ln[i]['start']; sx = lambda i: ln[i]['sfx_at']
def wt(i, w, k=0):
    ws = [x for x in W if x['line'] == i and x['w'].lower().strip('.,!?"\'').startswith(w)]
    return (ws[k] if len(ws) > k else ws[0])['s']
sections = [
    {"kind": "sneaky", "start": 0.0, "end": st(2) - 0.1},
    {"kind": "happy", "start": st(2), "end": st(8) - 0.1, "root": 62},
    {"kind": "sneaky", "start": st(8), "end": sx(11) - 0.05},
    {"kind": "tense", "start": st(12), "end": st(23) - 0.1, "root": 38},
    {"kind": "cool", "start": st(23), "end": st(25) - 0.05},
    {"kind": "frantic", "start": st(25), "end": sx(29) - 0.05},
    {"kind": "tense", "start": st(30), "end": st(36) - 0.05, "root": 36},
    {"kind": "choir", "start": st(36), "end": st(39) - 0.1, "notes": [62, 66, 69, 74], "gain": 0.7},
    {"kind": "happy", "start": st(39), "end": st(42) - 0.05, "root": 64},
    {"kind": "happy", "start": st(43), "end": sx(52) - 0.05, "root": 62},
]
cues = []
c = lambda t, n, g=1.0, p=0.0: cues.append({"t": round(t, 3), "name": n, "gain": g, "pan": p})
# hook
c(wt(0, 'seagull') - 0.05, 'whoosh', 0.5, 0.3); c(wt(0, 'seagull') + 0.2, 'gull', 0.5, 0.2); c(wt(0, 'seagull'), 'flap', 0.5)
c(st(1) + 0.7, 'splat', 0.55)
# rule
c(st(3) + 0.55, 'zip', 0.6, 0.2)
c(st(4) + 0.1, 'pop', 0.4); c(st(5) + 0.1, 'horn', 0.35, -0.2)
# setup
for w in ['don', 'touch', 'it']: c(wt(10, w), 'slap', 0.45)
c(wt(11, 'right') + 0.07, 'crack', 0.9); c(wt(11, 'right') + 0.12, 'whoosh', 0.35, 0.3)
c(sx(11), 'smash', 1.0); c(sx(11) + 0.05, 'boom', 0.5)
# lies
for i in (13, 16, 18, 21, 33, 52): c(sx(i), 'zip', 1.0)
c(st(14) + 0.1, 'slide_down', 0.25)
# seagull
c(st(25) + 0.2, 'gull', 0.7, -0.3); c(sx(25), 'whoosh', 0.9); c(sx(25) + 0.15, 'flap', 0.8)
for k in range(5): c(st(26) + k * 1.0, 'flap', 0.55, (-1) ** k * 0.2)
c(st(27) + 0.3, 'gull', 0.6, 0.2); c(st(28) + 0.1, 'twinkle', 0.35)
c(sx(29) - 0.45, 'slide_down', 0.4); c(sx(29), 'splat', 1.0)
# judge
c(st(32) + 0.1, 'slide_up', 0.3)
c(st(36) + 0.1, 'sparkle', 0.6); c(st(36) + 0.1, 'ding', 0.35)
# truths
c(sx(39), 'grow', 1.0); c(sx(40), 'grow', 1.0); c(sx(41), 'grow', 1.0); c(sx(41) + 0.36, 'grow', 1.0)
c(st(40) - 0.02, 'twinkle', 0.3); c(st(41) - 0.02, 'twinkle', 0.3)
c(st(42), 'gasp', 1.0)
c(sx(47), 'grow', 1.0); c(st(48) + 0.3, 'cheer', 0.8); c(st(49) + 0.2, 'confetti', 0.5)
c(sx(52) + 0.5, 'trombone', 0.6)
json.dump({"duration": dur, "sections": sections, "ducks": [], "cues": sorted(cues, key=lambda x: x['t'])}, open(os.path.join(P, 'data/sound_lie.json'), 'w', encoding='utf-8'), indent=1)
print('data/sound_lie.json', len(cues), 'cues', len(sections), 'sections')
