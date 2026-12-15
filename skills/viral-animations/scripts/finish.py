#!/usr/bin/env python3
"""Finish a Seedance take: subtitles, music cues, upscale, fades and loudness, in one ffmpeg run.

Usage:  python3 finish.py plan.json
Needs:  ffmpeg and ffprobe on the PATH. Python 3.8+, no extra packages.

plan.json (every time is in seconds; only "video" and "out" are required):
{
  "video": "my-take-480p.mp4",
  "out": "My Story - final.mp4",
  "size": "1920x1080",              // "1920x1080" (default), "3840x2160", or "keep"
  "subtitle_style": "game",          // "game" = white bold with a black outline, "film" = small and soft, "none"
  "subtitles": [
    {"start": 0.05, "end": 2.95, "text": "Nonna, this is Jad. He wants to help!"}
  ],
  "video_audio_db": 0,               // the take's own voices and sounds
  "music": [
    {"file": "music/m1.mp3", "at": 0.0, "from": 0.0, "to": 6.05, "db": -14, "fade_in": 0, "fade_out": 0.05}
  ],
  "duck_db": -5,                      // music goes down this much while a subtitle is on screen
  "loudness": -14                     // integrated LUFS for YouTube, TikTok, Reels and Shorts
}
The // notes above are explanations only: leave them out of the real plan.json (JSON has no comments).
Relative paths are read from the folder that holds plan.json.
"""
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile


def die(msg):
    print("finish.py: " + msg, file=sys.stderr)
    sys.exit(1)


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height",
         "-of", "json", path], capture_output=True, text=True)
    if out.returncode != 0:
        die("can't read " + path + ": " + out.stderr.strip())
    info = json.loads(out.stdout)
    streams = info.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), None)
    has_audio = any(s.get("codec_type") == "audio" for s in streams)
    if v is None:
        die(path + " has no video stream")
    return float(info["format"]["duration"]), int(v["width"]), int(v["height"]), has_audio


def find_font(bold):
    names = ["Arial Bold.ttf", "arialbd.ttf", "Arial_Bold.ttf"] if bold else ["Arial.ttf", "arial.ttf"]
    dirs = ["/System/Library/Fonts/Supplemental", "/Library/Fonts", os.path.expanduser("~/Library/Fonts"),
            "C:/Windows/Fonts", "/usr/share/fonts/truetype/msttcorefonts", "/usr/share/fonts/truetype/liberation"]
    for d in dirs:
        for n in names:
            p = os.path.join(d, n)
            if os.path.isfile(p):
                return p, "Arial"
    for p, fam in [("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "DejaVu Sans"),
                   ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "DejaVu Sans")]:
        if os.path.isfile(p):
            return p, fam
    return None, "Arial"


def ass_time(t):
    t = max(0.0, t)
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return "%d:%02d:%05.2f" % (h, m, s)


def write_ass(path, subs, style, w, h, family):
    k = h / 1080.0
    if style == "film":
        # small, soft, lower third: for cinematic and emotional stories
        line = "Style: Sub,%s,%d,&H00F2F2F2,&H00F2F2F2,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,0,%.1f,2,%d,%d,%d,1" % (
            family, round(40 * k), 1.5 * k, round(120 * k), round(120 * k), round(90 * k))
    else:
        # game: big white bold with a black outline, like an old game's dialogue
        line = "Style: Sub,%s,%d,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,%.1f,%.1f,2,%d,%d,%d,1" % (
            family, round(60 * k), 4 * k, 1 * k, round(80 * k), round(80 * k), round(70 * k))
    rows = []
    for s in subs:
        text = str(s["text"]).replace("\n", "\\N").replace("{", "(").replace("}", ")")
        rows.append("Dialogue: 0,%s,%s,Sub,,0,0,0,,%s" % (ass_time(float(s["start"])), ass_time(float(s["end"])), text))
    with open(path, "w", encoding="utf-8") as f:
        f.write("[Script Info]\nScriptType: v4.00+\nPlayResX: %d\nPlayResY: %d\nWrapStyle: 0\n\n" % (w, h))
        f.write("[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, "
                "BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, "
                "Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n" + line + "\n\n")
        f.write("[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
        f.write("\n".join(rows) + "\n")


def measure(path):
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    lufs = peak = None
    for ln in meas.splitlines():
        s = ln.strip()
        try:
            if s.startswith("I:"):
                lufs = float(s.split()[1])
            if s.startswith("Peak:"):
                peak = float(s.split()[1])
        except (IndexError, ValueError):
            pass
    return lufs, peak


def main():
    if len(sys.argv) != 2:
        die("usage: python3 finish.py plan.json")
    for tool in ("ffmpeg", "ffprobe"):
        if shutil.which(tool) is None:
            die(tool + " is not installed. Mac: brew install ffmpeg · Windows: winget install ffmpeg")
    plan_path = os.path.abspath(sys.argv[1])
    base = os.path.dirname(plan_path)
    with open(plan_path, encoding="utf-8") as f:
        plan = json.load(f)

    def p(rel):
        return rel if os.path.isabs(rel) else os.path.join(base, rel)

    video = p(plan["video"])
    out = p(plan["out"])
    dur, vw, vh, has_audio = probe(video)

    size = str(plan.get("size", "1920x1080"))
    if size == "keep":
        w, h = vw, vh
    else:
        w, h = (int(x) for x in size.lower().split("x"))
    w -= w % 2
    h -= h % 2

    subs = plan.get("subtitles", [])
    style = plan.get("subtitle_style", "game" if subs else "none")
    music = plan.get("music", [])
    duck = 10 ** (float(plan.get("duck_db", -5)) / 20.0)
    loud = float(plan.get("loudness", -14))
    end_fade = min(0.6, dur / 10)

    tmp = tempfile.mkdtemp(prefix="finish-")
    try:
        inputs = ["-i", video]
        chains = []
        vchain = "[0:v]scale=%d:%d:flags=lanczos,setsar=1" % (w, h)
        if subs and style != "none":
            font, family = find_font(bold=(style != "film"))
            fdir = os.path.join(tmp, "fonts")
            os.makedirs(fdir)
            if font:
                shutil.copy(font, fdir)
            write_ass(os.path.join(tmp, "subs.ass"), subs, style, w, h, family)
            vchain += ",subtitles=subs.ass:fontsdir=fonts"
        vchain += ",fade=t=in:d=0.2,fade=t=out:st=%.3f:d=%.3f,format=yuv420p[vout]" % (dur - end_fade, end_fade)
        chains.append(vchain)

        mix = []
        if has_audio:
            chains.append("[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=%sdB[dx]" % plan.get("video_audio_db", 0))
            mix.append("[dx]")
        for i, m in enumerate(music, start=1):
            mfile = p(m["file"])
            if not os.path.isfile(mfile):
                die("music file not found: " + mfile)
            inputs += ["-i", mfile]
            start = float(m.get("from", 0))
            trim = "atrim=start=%.3f" % start + (":end=%.3f" % float(m["to"]) if "to" in m else "")
            length = (float(m["to"]) - start) if "to" in m else None
            c = "[%d:a]aresample=48000,aformat=channel_layouts=stereo,%s,asetpts=PTS-STARTPTS" % (i, trim)
            fi = float(m.get("fade_in", 0.05))
            if fi > 0:
                c += ",afade=t=in:d=%.3f" % fi
            fo = float(m.get("fade_out", 0.3))
            if fo > 0 and length:
                c += ",afade=t=out:st=%.3f:d=%.3f" % (max(0, length - fo), fo)
            c += ",volume=%sdB" % m.get("db", -8)
            at_ms = int(round(float(m.get("at", 0)) * 1000))
            if at_ms > 0:
                c += ",adelay=%d:all=1" % at_ms
            c += "[m%d]" % i
            chains.append(c)
        if music:
            labels = "".join("[m%d]" % i for i in range(1, len(music) + 1))
            bus = labels + ("amix=inputs=%d:normalize=0:duration=longest" % len(music) if len(music) > 1 else "anull")
            if subs and duck < 1:
                cond = "+".join("between(t,%.2f,%.2f)" % (float(s["start"]) - 0.15, float(s["end"]) + 0.15) for s in subs)
                bus += ",volume='if(gt(%s,0),%.4f,1)':eval=frame" % (cond, duck)
            chains.append(bus + "[mus]")
            mix.append("[mus]")
        if not mix:
            chains.append("anullsrc=r=48000:cl=stereo[sil]")
            mix.append("[sil]")
        a = "".join(mix) + ("amix=inputs=%d:normalize=0:duration=longest," % len(mix) if len(mix) > 1 else "")
        a += "apad,atrim=0:%.3f,afade=t=out:st=%.3f:d=%.3f,loudnorm=I=%.1f:TP=-1.5:LRA=11,aresample=48000[aout]" % (
            dur, dur - end_fade, end_fade, loud)
        chains.append(a)

        cmd = ["ffmpeg", "-hide_banner", "-y", "-loglevel", "error"] + inputs + [
            "-filter_complex", ";\n".join(chains), "-map", "[vout]", "-map", "[aout]", "-t", "%.3f" % dur,
            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out]
        r = subprocess.run(cmd, cwd=tmp, capture_output=True, text=True)
        if r.returncode != 0:
            die("ffmpeg failed:\n" + r.stderr[-2000:])

        lufs, peak = measure(out)
        # one-pass loudnorm can land a little low on short clips: nudge it with a gain + limiter pass
        if lufs is not None and abs(lufs - loud) > 0.4:
            fixed = os.path.join(tmp, "fixed" + os.path.splitext(out)[1])
            r = subprocess.run(["ffmpeg", "-hide_banner", "-y", "-loglevel", "error", "-i", out, "-c:v", "copy",
                                "-af", "volume=%.2fdB,alimiter=limit=0.79:level=disabled" % (loud - lufs),
                                "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", fixed],
                               capture_output=True, text=True)
            if r.returncode == 0:
                shutil.move(fixed, out)
                lufs, peak = measure(out)
        print("Done: %s (%dx%d, %.1fs, %s LUFS, peak %s dBFS)" % (out, w, h, dur, lufs, peak))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    if platform.system() == "Windows":
        os.environ.setdefault("PYTHONUTF8", "1")
    main()
