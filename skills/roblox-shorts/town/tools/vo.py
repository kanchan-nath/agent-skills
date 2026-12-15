"""Multi-voice narration.   Run it through the skill CLI:  node <skill>/scripts/roblox.mjs voice <project> [--engine kokoro|elevenlabs]
script.json -> data/narration.wav (48 kHz stereo) + data/lines.json (every line's start/end, speaker, sfx slot)
            + data/words.json (every word's start/end, for the one-word captions).
Engines:
  kokoro      (default) free, local, offline. Model files in ROBLOX_KOKORO_DIR (setup downloads them).
  elevenlabs  better voices, paid by the user's own ElevenLabs account. Needs ELEVENLABS_API_KEY in the environment.
              Per voice in script.json you may set "eleven": "<voice_id>" (from the ElevenLabs Voice Library);
              without it a default premade voice is picked from the Kokoro voice's gender/accent.
A line with "sfx" leaves sfx_len seconds of room after it (the sound effect goes there in the mix).
Word times are estimated from each line's own audio (syllables over the voiced span, ~70 ms average error)."""
import json, os, re, subprocess, sys, urllib.request, urllib.error
from pathlib import Path
import numpy as np

SR = 24000
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
KDIR = Path(os.environ.get('ROBLOX_KOKORO_DIR', str(Path.home() / '.roblox-shorts' / 'kokoro')))

# ElevenLabs premade voices used when a voice has no "eleven" id (change them in script.json for your own picks)
EL_DEFAULT = {'am': 'TX3LPaxmHKxFdv7VOQHJ',   # Liam   (young US male)
              'af': 'cgSgspJ2msm6clMCkdW9',   # Jessica (young US female)
              'bm': 'JBFqnCBsd6RMkjVDRZzb',   # George (British male)
              'bf': 'Xb7hH8MSUJpSbSDYk0k2'}   # Alice  (British female)


def trim(a):
    nz = np.where(np.abs(a) > 0.01)[0]
    return a[max(0, nz[0] - int(0.03 * SR)): nz[-1] + int(0.08 * SR)] if len(nz) else a


class KokoroTTS:
    def __init__(self):
        from kokoro_onnx import Kokoro
        m, v = KDIR / 'kokoro-v1.0.onnx', KDIR / 'voices-v1.0.bin'
        if not m.exists() or not v.exists():
            sys.exit(f'Kokoro model files missing in {KDIR}: run  node <skill>/scripts/roblox.mjs setup')
        self.k = Kokoro(str(m), str(v))

    def say(self, text, vc):
        a, sr = self.k.create(text, voice=vc['voice'], speed=vc.get('speed', 1.0), lang='en-gb' if vc['voice'][0] == 'b' else 'en-us')
        a = np.asarray(a, np.float32)
        if sr != SR:
            a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a).astype(np.float32)
        return a


class ElevenTTS:
    def __init__(self):
        self.key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
        if not self.key:
            sys.exit('ElevenLabs needs your API key: set ELEVENLABS_API_KEY (or use the free default: --engine kokoro)')
        self.model = os.environ.get('ELEVENLABS_MODEL', 'eleven_multilingual_v2')

    def say(self, text, vc):
        vid = vc.get('eleven') or EL_DEFAULT.get(vc.get('voice', 'am')[:2], EL_DEFAULT['am'])
        body = {'text': text, 'model_id': self.model,
                'voice_settings': {'stability': vc.get('stability', 0.45), 'similarity_boost': 0.8, 'style': vc.get('style', 0.3),
                                   'use_speaker_boost': True, 'speed': max(0.7, min(1.2, vc.get('speed', 1.0)))}}
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=pcm_24000',
                                     data=json.dumps(body).encode('utf-8'), method='POST',
                                     headers={'xi-api-key': self.key, 'Content-Type': 'application/json', 'Accept': 'audio/pcm'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = r.read()
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]
            sys.exit(f'ElevenLabs said {e.code} for voice {vid}: {msg}\n'
                     '(401 = wrong key, 402/quota = out of credits, 404 = voice id not in your account: put "eleven": "<voice_id>" in script.json)')
        return np.frombuffer(raw[: len(raw) // 2 * 2], '<i2').astype(np.float32) / 32768.0


def word_times(text, a, t0):
    """Spread the words of one line over its voiced span by syllables, with a little room after commas and full stops.
    Measured against Whisper word times on a 98 s Kokoro narration: ~70 ms average error (2 frames)."""
    words = text.split()
    if not words:
        return []
    syl = lambda w: max(1, len(re.findall(r'[aeiouy]+', w.lower()))) + 0.3 * len(re.sub(r'[^a-z0-9]', '', w.lower()))
    pause = lambda w: 1.2 if re.search(r'[.!?]["\')]*$', w) else 0.7 if re.search(r'[,;:]["\')]*$', w) else 0.0
    fr = int(0.01 * SR); n = len(a) // fr
    rms = np.array([np.sqrt(np.mean(a[i * fr:(i + 1) * fr] ** 2)) for i in range(n)]) if n else np.zeros(0)
    on = rms > max(0.012, rms.max() * 0.06) if n else rms
    first = np.argmax(on) * fr / SR if n and on.any() else 0.0
    last = (n - np.argmax(on[::-1])) * fr / SR if n and on.any() else len(a) / SR
    wts = [syl(w) + pause(w) for w in words]; wts[-1] -= pause(words[-1])
    tot = sum(wts); acc = 0.0; out = []
    for w, wt in zip(words, wts):
        s = first + (last - first) * acc / tot; acc += wt
        e = first + (last - first) * (acc - pause(w)) / tot
        out.append({'w': w, 's': round(t0 + s, 3), 'e': round(t0 + e, 3)})
    return out


def main(P, engine='kokoro', only=None):
    P = Path(P)
    cfg = json.loads((P / 'script.json').read_text(encoding='utf-8'))
    tts = ElevenTTS() if engine == 'elevenlabs' else KokoroTTS()
    if only is not None:   # voice test: one line -> data/voice_test.wav
        a = trim(tts.say(only, next(iter(cfg['voices'].values()))))
        wav = P / 'data' / 'voice_test.wav'
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '48000', str(wav)],
                       input=(np.clip(a, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
        print(f'VOICE OK {wav} {len(a) / SR:.2f}s ({engine})'); return
    out = [np.zeros(int(0.25 * SR), np.float32)]; pos = len(out[0]); meta = []; words = []
    for i, ln in enumerate(cfg['lines']):
        vc = cfg['voices'][ln['v']]
        a = trim(tts.say(ln['text'], vc)) * vc.get('gain', 1.0)
        m = {'i': i, 'v': ln['v'], 'text': ln['text'], 'start': round(pos / SR, 3), 'end': round((pos + len(a)) / SR, 3)}
        for w in word_times(ln['text'], a, pos / SR):
            words.append({'i': len(words), 'w': w['w'], 'line': i, 's': w['s'], 'e': w['e']})
        out.append(a); pos += len(a)
        if ln.get('sfx'):
            z = np.zeros(int(ln.get('sfx_len', 0.45) * SR), np.float32)
            m['sfx'] = ln['sfx']; m['sfx_at'] = round(pos / SR + 0.03, 3); out.append(z); pos += len(z)
        z = np.zeros(int(ln.get('gap', 0.2) * SR), np.float32); out.append(z); pos += len(z)
        meta.append(m)
        print(f"{m['start']:6.2f} {m['end']:6.2f} [{m['v']}] {ln['text']}" + (f"  <{m['sfx']} @{m['sfx_at']}>" if 'sfx' in m else ''), flush=True)
    out.append(np.zeros(int(1.2 * SR), np.float32))
    y = np.concatenate(out); y = y / max(1e-6, np.abs(y).max()) * 0.89
    wav = P / 'data' / 'narration.wav'
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '48000', '-ac', '2', str(wav)],
                   input=(y * 32767).astype('<i2').tobytes(), check=True)
    (P / 'data' / 'lines.json').write_text(json.dumps({'duration': round(len(y) / SR, 3), 'lines': meta}, indent=1), encoding='utf-8')
    (P / 'data' / 'words.json').write_text(json.dumps(words, indent=0), encoding='utf-8')
    print(f'{wav}  {len(y) / SR:.2f}s  {len(meta)} lines  {len(words)} words  ({engine})')


if __name__ == '__main__':
    args = sys.argv[1:]
    eng = args[args.index('--engine') + 1] if '--engine' in args else 'kokoro'
    test = args[args.index('--test') + 1] if '--test' in args else None
    main(args[0], eng, test)
