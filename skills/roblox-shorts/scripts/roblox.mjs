#!/usr/bin/env node
// Roblox Shorts CLI: one entry point that works the same on Windows, macOS and Linux (no shell scripts, no WSL).
//   node roblox.mjs setup [--no-voice]        private Python (numpy, scipy, soundfile, kokoro-onnx) + the Kokoro voice model; prints READY
//   node roblox.mjs doctor                    what's there and what's missing
//   node roblox.mjs selftest                  voices a test line, renders a 30 s piece of "One Small Lie" with sound; prints SELFTEST PASSED
//   node roblox.mjs new <name|folder> --format town|family      a new project in ~/roblox-shorts/<name> (town = In This Town story)
//   node roblox.mjs voice   <project> [--engine kokoro|elevenlabs] [--test "one line"]   script.json -> narration + line/word times
//   node roblox.mjs sound   <project> [--film id]                 synthesized music + foley (tools/sound_<film>.py -> data/sound_<film>.json)
//   node roblox.mjs preview <project> [--film id] [--shots all|A1,A2] [--per 1] [--times 1.2,3.4] [--from s --to s --every 1]
//                                     [--lab town|cast|props|kitchen|bedroom] [--cols 6] [--scale 0.2] [--out file.jpg]   contact sheet
//   node roblox.mjs frames  <project> --times 1.2,3.4 [--film id]  full-size frames (review/frames/)
//   node roblox.mjs check   <project> [--film id] [--shots A1,A2]  every shot renders? errors + ms per frame
//   node roblox.mjs render  <project> [--film id] [--from s] [--to s] [--draft] [--workers 4] [--out file.mp4]
//   node roblox.mjs inspect <file.mp4>                             duration, loudness, a contact sheet of the MP4
//   node roblox.mjs serve   <project> [--port 8191]                 open the player in your browser (scrub, play, shot list)
// Projects live in ~/roblox-shorts (ROBLOX_SHORTS_PROJECTS). Tools live in ~/.roblox-shorts (ROBLOX_SHORTS_HOME): venv/, kokoro/.
// Overrides: ROBLOX_PY (a python with the packages), ROBLOX_FFMPEG_DIR, CHROME (browser exe), ELEVENLABS_API_KEY.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync, renameSync, createWriteStream, createReadStream } from 'node:fs';
import { join, resolve, dirname, basename, delimiter, isAbsolute, extname, sep } from 'node:path';
import { homedir, platform } from 'node:os';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = dirname(HERE);
const WIN = platform() === 'win32';
const MAC = platform() === 'darwin';
const HOME = homedir();
const DATA = process.env.ROBLOX_SHORTS_HOME || join(HOME, '.roblox-shorts');
const PROJECTS = process.env.ROBLOX_SHORTS_PROJECTS || join(HOME, 'roblox-shorts');
const VENV = join(DATA, 'venv');
const PY_PACKAGES = ['numpy', 'scipy', 'soundfile', 'kokoro-onnx>=0.4,<0.7'];
const KOKORO_URL = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/';
const KOKORO_FILES = [['kokoro-v1.0.onnx', 300e6], ['voices-v1.0.bin', 25e6]];
const exe = (n) => n + (WIN ? '.exe' : '');
const t0 = Date.now();

// ------------------------------------------------------------------ finding tools
function which(name) {
  for (const d of (process.env.PATH || process.env.Path || '').split(delimiter)) {
    if (!d) continue;
    for (const n of WIN ? [name + '.exe', name + '.cmd', name] : [name]) {
      const p = join(d.replace(/^"|"$/g, ''), n);
      try { if (statSync(p).isFile()) return p; } catch { /* not here */ }
    }
  }
  return null;
}
function subdirs(dir) { try { return readdirSync(dir).map((n) => join(dir, n)).filter((p) => statSync(p).isDirectory()); } catch { return []; } }
function ffDirs() {
  const d = [];
  if (process.env.ROBLOX_FFMPEG_DIR) d.push(process.env.ROBLOX_FFMPEG_DIR);
  d.push(join(DATA, 'bin'));
  if (WIN) {
    const la = process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local');
    d.push(join(la, 'Microsoft', 'WinGet', 'Links'));
    // winget's Gyan.FFmpeg unpacks to Packages\Gyan.FFmpeg_...\ffmpeg-<ver>-full_build\bin (PATH only updates in a NEW terminal)
    for (const pkg of subdirs(join(la, 'Microsoft', 'WinGet', 'Packages')).filter((p) => /ffmpeg/i.test(basename(p))))
      for (const b of subdirs(pkg)) d.push(join(b, 'bin'));
    d.push('C:\\ffmpeg\\bin', join(process.env.ProgramFiles || 'C:\\Program Files', 'ffmpeg', 'bin'),
      join(process.env.ProgramData || 'C:\\ProgramData', 'chocolatey', 'bin'), join(HOME, 'scoop', 'shims'));
  } else d.push('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/snap/bin');
  return d;
}
function ffbin(name, quiet = false) {
  const onPath = which(name);
  if (onPath) return onPath;
  for (const d of ffDirs()) { const p = join(d, exe(name)); if (existsSync(p)) return p; }
  if (quiet) return null;
  console.error(`${name} not found. Install it: ${hint('ffmpeg')}  (then open a NEW terminal, or set ROBLOX_FFMPEG_DIR)`);
  process.exit(1);
}
function findBrowser() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  const env = process.env, pf = env.ProgramFiles || 'C:\\Program Files', pf86 = env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const la = env.LOCALAPPDATA || join(HOME, 'AppData', 'Local');
  const c = WIN ? [join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(la, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')]
    : MAC ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', join(HOME, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  return c.find((p) => existsSync(p)) || null;
}
function hint(what) {
  return {
    ffmpeg: WIN ? 'winget install Gyan.FFmpeg' : MAC ? 'brew install ffmpeg  (or a static build from evermeet.cx)' : 'sudo apt install ffmpeg',
    python: WIN ? 'winget install Python.Python.3.12' : MAC ? 'brew install python@3.12  (or the installer from python.org)' : 'sudo apt install python3 python3-venv',
    node: WIN ? 'winget install OpenJS.NodeJS.LTS' : MAC ? 'brew install node  (or the installer from nodejs.org)' : 'install Node 22+ from nodejs.org',
    chrome: WIN ? 'winget install Google.Chrome  (Microsoft Edge also works)' : 'install Google Chrome from google.com/chrome',
  }[what];
}
const venvPython = () => join(VENV, WIN ? 'Scripts' : 'bin', exe('python'));
function python(quiet = false) {
  if (process.env.ROBLOX_PY && existsSync(process.env.ROBLOX_PY)) return process.env.ROBLOX_PY;
  if (existsSync(venvPython())) return venvPython();
  if (quiet) return null;
  console.error('No Roblox Shorts Python yet: run  node roblox.mjs setup'); process.exit(1);
}
// a Python 3.10-3.13 to make the venv from (kokoro-onnx needs >= 3.10); the Windows Store "python" stub fails the test and is skipped
function basePython() {
  const cands = WIN
    ? [['py', '-3.12'], ['py', '-3.11'], ['py', '-3.13'], ['py', '-3.10'], ['py', '-3'], ['python'], ['python3']]
    : [['python3.12'], ['python3.11'], ['python3.13'], ['python3.10'], ['python3'], ['python']];
  for (const c of cands) {
    const r = spawnSync(c[0], [...c.slice(1), '-c', 'import sys, venv; print(sys.version_info[0], sys.version_info[1])'], { encoding: 'utf8', windowsHide: true });
    if (r.error || r.status !== 0) continue;
    const [maj, min] = (r.stdout || '').trim().split(' ').map(Number);
    if (maj === 3 && min >= 10 && min <= 13) return c;
  }
  return null;
}
function findUv() {
  const c = [which('uv'), join(HOME, '.local', 'bin', exe('uv')), join(HOME, '.cargo', 'bin', exe('uv'))];
  return c.find((p) => p && existsSync(p)) || null;
}
function kokoroDir() {
  const ok = (d) => KOKORO_FILES.every(([f, min]) => { try { return statSync(join(d, f)).size > min; } catch { return false; } });
  // reuse a copy another free skill already downloaded (no second 330 MB download)
  for (const d of [join(DATA, 'kokoro'), join(HOME, '.faceless-videos', 'kokoro'), join(HOME, '.vox-style-video', 'kokoro')]) if (ok(d)) return d;
  return null;
}

// ------------------------------------------------------------------ running things
function toolEnv(extra = {}) {
  const dirs = [];
  for (const n of ['ffmpeg', 'ffprobe']) { const p = ffbin(n, true); if (p && !dirs.includes(dirname(p))) dirs.push(dirname(p)); }
  // Windows spells it "Path": keep ONE key with the original spelling, or the child may get the old value
  const env = { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };
  const keys = Object.keys(env).filter((k) => k.toUpperCase() === 'PATH');
  const key = keys[0] || 'PATH';
  const old = keys.length ? env[key] : '';
  for (const k of keys) delete env[k];
  env[key] = [...dirs, old].filter(Boolean).join(delimiter);
  const f = ffbin('ffmpeg', true); if (f) env.FFMPEG = f;
  const b = findBrowser(); if (b) env.CHROME = b;
  const k = kokoroDir(); env.ROBLOX_KOKORO_DIR = k || join(DATA, 'kokoro');
  if (!env.ELEVENLABS_API_KEY) { try { env.ELEVENLABS_API_KEY = readFileSync(join(DATA, 'elevenlabs_key.txt'), 'utf8').trim(); } catch { /* none saved */ } }
  return { ...env, ...extra };
}
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: opts.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit', shell: false, encoding: 'utf8', windowsHide: true, maxBuffer: 64 << 20, ...opts });
  if (r.error) { console.error(`could not start ${cmd}: ${r.error.message}`); process.exit(1); }
  if (r.status !== 0 && !opts.allowFail) {
    console.error(`${basename(cmd)} failed (exit ${r.status})`); if (opts.capture) console.error((r.stderr || r.stdout || '').slice(-3000));
    process.exit(r.status || 1);
  }
  return r;
}
function ff(args) { run(ffbin('ffmpeg'), ['-v', 'error', '-y', ...args]); }
function py(script, args, opts = {}) { return run(python(), ['-X', 'utf8', '-I', script, ...args], { env: toolEnv(), ...opts }); }
function capture(P, args, qs = '', extraEnv = {}, opts = {}) {
  return run(process.execPath, [join(P, 'tools', 'capture.mjs'), ...args], { env: toolEnv({ QS: qs, ...extraEnv }), ...opts });
}
function opt(name, def) { const i = process.argv.indexOf(`--${name}`); return i > 0 && process.argv[i + 1] !== undefined && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : def; }
// a list option: "--shots A1,A2" or "--shots A1 A2" (PowerShell may split an unquoted A1,A2 into separate arguments)
function optList(name, def) {
  const i = process.argv.indexOf(`--${name}`); if (i < 0) return def;
  const v = []; for (let k = i + 1; k < process.argv.length && !process.argv[k].startsWith('--'); k++) v.push(process.argv[k]);
  return v.length ? v.join(',').replace(/,+/g, ',') : def;
}
const flag = (name) => process.argv.includes(`--${name}`);
function duration(file) {
  const r = run(ffbin('ffprobe'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { capture: true });
  return parseFloat(r.stdout);
}
function loudness(file) {
  const r = run(ffbin('ffmpeg'), ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { capture: true });
  const s = r.stderr || '';
  const I = [...s.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop(), P = [...s.matchAll(/Peak:\s+(-?[\d.]+|-inf) dBFS/g)].pop();
  return { I: I ? parseFloat(I[1]) : NaN, peak: P ? parseFloat(P[1]) : NaN };
}
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';

// ------------------------------------------------------------------ projects
function projectDir(arg, mustExist = true) {
  if (!arg || arg.startsWith('--')) { console.error('which project? e.g.  node roblox.mjs <command> <project name or folder>'); process.exit(1); }
  const D = isAbsolute(arg) || arg.includes('/') || arg.includes('\\') || arg.startsWith('.') ? resolve(arg) : join(PROJECTS, arg);
  if (mustExist && !existsSync(join(D, 'index.html'))) { console.error(`not a Roblox Shorts project: ${D} (make one with: node roblox.mjs new <name> --format town)`); process.exit(1); }
  return D;
}
function projectInfo(D) {
  let j = {}; try { j = JSON.parse(readFileSync(join(D, 'roblox.json'), 'utf8')); } catch { /* old project */ }
  const format = j.format || (existsSync(join(D, 'src', 'sets', 'town.js')) ? 'town' : 'family');
  return { format, film: opt('film', j.film || (format === 'town' ? 'lie' : 'car')) };
}
function newProject(D, format) {
  if (!['town', 'family'].includes(format)) { console.error('--format town (In This Town narrated story) or --format family (Block Family 30 s short)'); process.exit(1); }
  if (existsSync(D) && readdirSync(D).length) {
    if (!flag('force')) { console.error(`${D} already exists (pick another name, or add --force to replace it)`); process.exit(1); }
    rmSync(D, { recursive: true, force: true, maxRetries: 5 });
  }
  mkdirSync(D, { recursive: true });
  if (format === 'family') cpSync(join(SKILL, 'template'), D, { recursive: true });
  else {
    cpSync(join(SKILL, 'town'), D, { recursive: true, filter: (s) => !s.startsWith(join(SKILL, 'town', 'sheets')) });
    for (const sub of ['vendor', 'fonts']) cpSync(join(SKILL, 'template', sub), join(D, sub), { recursive: true });
  }
  for (const sub of ['renders', 'review', 'data']) mkdirSync(join(D, sub), { recursive: true });
  writeFileSync(join(D, 'roblox.json'), JSON.stringify({ format, film: format === 'town' ? 'lie' : 'car', made: new Date().toISOString().slice(0, 10) }, null, 1) + '\n', 'utf8');
  if (format === 'town') ensureNarration(D, true);
  console.log(`${D}\n  format: ${format === 'town' ? 'In This Town (narrated story; example film "lie" = One Small Lie)' : 'Block Family 30 s (example films "car" and "pizza")'}`);
  return D;
}
// the example narration ships compressed (narration.m4a); the engine reads data/narration.wav
function ensureNarration(D, quiet = false) {
  const wav = join(D, 'data', 'narration.wav'), m4a = join(D, 'data', 'narration.m4a');
  if (existsSync(wav)) return wav;
  if (!existsSync(m4a)) { if (!quiet) { console.error(`no narration yet: run  node roblox.mjs voice ${D}`); process.exit(1); } return null; }
  if (!ffbin('ffmpeg', true)) return null;
  ff(['-i', m4a, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', wav]);
  return wav;
}
function sound(D, info) {
  const { format, film } = info;
  if (format === 'town') {
    ensureNarration(D);
    const gen = join(D, 'tools', `sound_${film}.py`);
    if (existsSync(gen)) py(gen, [D]);
    if (!existsSync(join(D, 'data', `sound_${film}.json`))) { console.error(`no sound plan: write tools/sound_${film}.py (copy tools/sound_lie.py) or data/sound_${film}.json`); process.exit(1); }
    py(join(D, 'tools', 'mix.py'), [D, film]);
  } else {
    if (existsSync(join(D, 'data', `sound_${film}.json`))) py(join(D, 'tools', 'mix.py'), [D, film]);
    else py(join(D, 'tools', 'mix.py'), [D]);
  }
}
// town: narration + music ducked under it + foley -> data/final_mix.wav (-14 LUFS, -1.5 dBTP), ending at `to` with a short fade
function finalMix(D, to) {
  const L = JSON.parse(readFileSync(join(D, 'data', 'lines.json'), 'utf8'));
  const end = Math.min(to ?? L.duration, L.duration);
  const fade = Math.min(0.35, end / 4);
  const fc = '[0:a]aresample=48000,apad,asplit=2[v][key];[1:a]volume=0.42,apad[m];[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[md];' +
    '[2:a]volume=0.75,apad[f];[v][md][f]amix=inputs=3:normalize=0:duration=first,' +
    `atrim=0:${end.toFixed(3)},afade=t=out:st=${(end - fade).toFixed(3)}:d=${fade.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000`;
  ff(['-i', join(D, 'data', 'narration.wav'), '-i', join(D, 'data', 'music.wav'), '-i', join(D, 'data', 'fx.wav'), '-filter_complex', fc,
    '-t', end.toFixed(3), '-ac', '2', '-c:a', 'pcm_s16le', join(D, 'data', 'final_mix.wav')]);
  return { wav: join(D, 'data', 'final_mix.wav'), end };
}
function familyMaster(D, film) {
  const raw = existsSync(join(D, 'data', `mix_${film}.wav`)) && existsSync(join(D, 'data', `sound_${film}.json`)) ? join(D, 'data', `mix_${film}.wav`) : join(D, 'data', 'mix.wav');
  const out = join(D, 'data', `mix_${film}_master.wav`);
  ff(['-i', raw, '-af', 'loudnorm=I=-14.5:TP=-2:LRA=11,alimiter=limit=0.75:level=false:attack=1:release=60,aresample=48000', '-c:a', 'pcm_s16le', out]);
  return out;
}
function inspect(file, sheetOut) {
  const d = duration(file);
  const v = run(ffbin('ffprobe'), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name', '-of', 'csv=p=0', file], { capture: true }).stdout.trim();
  const a = run(ffbin('ffprobe'), ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', file], { capture: true }).stdout.trim();
  const { I, peak } = a ? loudness(file) : { I: NaN, peak: NaN };
  const sheet = sheetOut || file.replace(/\.mp4$/i, '') + '_sheet.jpg';
  const every = d > 45 ? 2 : 1, n = Math.ceil(d / every);
  ff(['-i', file, '-vf', `fps=1/${every},scale=216:-2,tile=10x${Math.ceil(n / 10)}`, '-frames:v', '1', '-q:v', '4', sheet]);
  console.log(`MP4 ${file}\n  ${d.toFixed(2)} s · video ${v} · audio ${a || 'NONE'} · loudness ${I} LUFS · peak ${peak} dBFS\n  contact sheet (1 frame every ${every} s): ${sheet}`);
  if (a && (I < -17 || I > -11)) console.log('  WARNING: loudness should be about -14 LUFS');
  if (a && peak > -0.5) console.log('  WARNING: peak above -0.5 dBFS');
  return { d, v, a, I, peak, sheet };
}

// ------------------------------------------------------------------ setup / doctor
function check() {
  const rows = [];
  const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
  rows.push(['node 22+', nodeMajor >= 22, `node ${process.version}`, hint('node')]);
  const b = findBrowser(); rows.push(['Chrome or Edge', !!b, b || '', hint('chrome')]);
  for (const n of ['ffmpeg', 'ffprobe']) { const p = ffbin(n, true); rows.push([n, !!p, p || '', hint('ffmpeg')]); }
  const p = python(true);
  let pyOk = false, pyMsg = 'not made yet (setup makes it)';
  if (p) {
    const r = spawnSync(p, ['-X', 'utf8', '-c', 'import numpy, scipy, soundfile, kokoro_onnx; print("ok")'], { encoding: 'utf8', windowsHide: true });
    pyOk = (r.stdout || '').trim() === 'ok'; pyMsg = pyOk ? p : `${p}: packages missing (run setup)`;
  }
  rows.push(['python + packages', pyOk, pyMsg, 'node roblox.mjs setup']);
  const k = kokoroDir(); rows.push(['Kokoro voice model', !!k || flag('no-voice'), k || (flag('no-voice') ? 'skipped (--no-voice)' : 'not downloaded yet (setup does it, ~330 MB)'), 'node roblox.mjs setup']);
  return rows;
}
function printRows(rows) {
  for (const [name, ok, info, fix] of rows) console.log(`  ${ok ? 'OK     ' : 'MISSING'} ${name}${info ? '  ' + info : ''}${ok ? '' : `\n          fix: ${fix}`}`);
  return rows.every((r) => r[1]);
}
async function download(url, dest) {
  const part = dest + '.part';
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`download failed ${res.status}: ${url}`);
  const total = parseInt(res.headers.get('content-length') || '0', 10); let got = 0, last = 0;
  const body = Readable.fromWeb(res.body);
  body.on('data', (c) => { got += c.length; if (total && got - last > total / 10) { last = got; process.stdout.write(`    ${Math.round(got / total * 100)}%\n`); } });
  await pipeline(body, createWriteStream(part));
  renameSync(part, dest);
}
async function setup() {
  console.log(`Roblox Shorts setup (${platform()}, tools in ${DATA})`);
  mkdirSync(DATA, { recursive: true });
  let rows = check();
  const pyRow = rows.find((r) => r[0] === 'python + packages');
  if (!pyRow[1]) {
    if (!existsSync(venvPython())) {
      const base = basePython(), uv = base ? null : findUv();
      if (base) { console.log(`  making a private Python in ${VENV} (from ${base.join(' ')})`); run(base[0], [...base.slice(1), '-m', 'venv', VENV]); }
      else if (uv) { console.log(`  making a private Python 3.12 in ${VENV} (with uv)`); run(uv, ['venv', '--seed', '--python', '3.12', VENV]); }
      else { printRows(rows); console.log(`  MISSING python 3.10-3.13\n          fix: ${hint('python')}`); console.log('Fix the MISSING lines, then run setup again.'); process.exit(1); }
    }
    console.log(`  installing ${PY_PACKAGES.join(', ')} (a few minutes the first time)`);
    run(venvPython(), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '--upgrade', 'pip']);
    run(venvPython(), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', ...PY_PACKAGES]);
  }
  if (!flag('no-voice') && !kokoroDir()) {
    const kd = join(DATA, 'kokoro'); mkdirSync(kd, { recursive: true });
    for (const [f] of KOKORO_FILES) {
      if (existsSync(join(kd, f))) continue;
      console.log(`  downloading the free Kokoro voice model: ${f}`);
      await download(KOKORO_URL + f, join(kd, f));
    }
  }
  rows = check();
  const ok = printRows(rows);
  console.log(ok ? 'READY' : 'Fix the MISSING lines, then run setup again.');
  process.exit(ok ? 0 : 1);
}

// ------------------------------------------------------------------ commands
function preview(D) {
  const info = projectInfo(D);
  const lab = opt('lab');
  const qs = lab ? `&lab=${lab}` : `&film=${info.film}`;
  const scale = opt('scale', '0.2'), cols = opt('cols', '6');
  const name = lab ? `lab_${lab}` : `${info.film}_${optList('shots') ? optList('shots').replace(/[^\w,]/g, '').slice(0, 30).replace(/,/g, '-') : opt('from') ? `${opt('from')}-${opt('to')}` : optList('times') ? 'times' : 'all'}`;
  const out = resolve(opt('out', join(D, 'review', `${name}.jpg`)));
  let times = optList('times');
  if (!times && opt('from') !== undefined && !lab) {
    const a = parseFloat(opt('from')), b = parseFloat(opt('to', String(a + 10))), ev = parseFloat(opt('every', '1'));
    const ts = []; for (let t = a + ev / 2; t < b; t += ev) ts.push(t.toFixed(2)); times = ts.join(',');
  }
  if (times) capture(D, ['sheet', out, times, cols, scale], qs);
  else capture(D, ['scenes', out, optList('shots', 'all'), opt('per', '1'), scale], qs, { SHEET_COLS: cols });
  console.log(`PREVIEW ${out}  (open it and look: feet on the ground, faces visible, nothing inside walls, captions readable)`);
}
function render(D) {
  const info = projectInfo(D);
  const from = parseFloat(opt('from', '0'));
  const toArg = opt('to') !== undefined ? parseFloat(opt('to')) : undefined;
  const out = resolve(opt('out', join(D, 'renders', `${info.film}${from || toArg ? `_${from}-${toArg ?? 'end'}` : ''}${flag('draft') ? '_draft' : ''}.mp4`)));
  mkdirSync(dirname(out), { recursive: true });
  console.log(`[${secs()}] sound: music + foley for "${info.film}"`);
  sound(D, info);
  let audio, end = toArg;
  if (info.format === 'town') { const m = finalMix(D, toArg); audio = m.wav; end = m.end; } else audio = familyMaster(D, info.film);
  console.log(`[${secs()}] picture: ${from} s -> ${end ?? 'end'}${flag('draft') ? ' (draft, half size)' : ''}`);
  capture(D, ['video', out, String(from), end === undefined ? '-1' : String(end), opt('workers', '4'), '--audio', ...(flag('draft') ? ['--draft'] : [])], `&film=${info.film}`, { AUDIO: audio });
  console.log(`[${secs()}] check`);
  const r = inspect(out);
  console.log(`RENDERED ${out}`);
  return r;
}
async function selftest() {
  const rows = check();
  if (!rows.every((r) => r[1])) { printRows(rows); console.error('SELFTEST FAILED: run  node roblox.mjs setup  first'); process.exit(1); }
  const T = join(PROJECTS, '_selftest');
  console.log(`selftest in ${T}`);
  rmSync(T, { recursive: true, force: true, maxRetries: 5 });
  newProject(T, 'town');
  console.log(`[${secs()}] voice: one test line with Kokoro (free, local)`);
  py(join(T, 'tools', 'vo.py'), [T, '--engine', 'kokoro', '--test', 'In this town, every lie makes you shrink.']);
  const vt = join(T, 'data', 'voice_test.wav');
  if (!existsSync(vt) || duration(vt) < 1) { console.error('SELFTEST FAILED: the voice test made no audio'); process.exit(1); }
  // the first ~30 s of One Small Lie: cut just before line 13 ("Did you break my pumpkin?"), right after the SMASH
  const L = JSON.parse(readFileSync(join(T, 'data', 'lines.json'), 'utf8'));
  const to = +(L.lines[12].start - 0.1).toFixed(3);
  const out = join(T, 'renders', 'one_small_lie_30s.mp4');
  process.argv.push('--to', String(to), '--out', out);
  const r = render(T);
  const sheet = join(T, 'review', 'selftest_sheet.jpg');
  ff(['-i', out, '-vf', 'fps=1,scale=216:-2,tile=10x3', '-frames:v', '1', '-q:v', '4', sheet]);
  const okDur = Math.abs(r.d - to) < 0.4, okAud = !!r.a, okLoud = r.I > -17 && r.I < -11;
  if (!okDur || !okAud || !okLoud) { console.error(`SELFTEST FAILED: duration ${r.d} (want ${to}), audio '${r.a}', loudness ${r.I}`); process.exit(1); }
  console.log(`SELFTEST PASSED: ${out} (${r.d.toFixed(1)} s, ${r.v}, audio ${r.a}, ${r.I} LUFS) · sheet ${sheet} · voice test ${vt} · total ${secs()}`);
}
function serve(D) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
  const port = parseInt(opt('port', '8191'), 10), info = projectInfo(D);
  http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const f = resolve(join(D, u === '/' ? 'index.html' : u));
    if (!(f + sep).startsWith(D + sep) && f !== D || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    createReadStream(f).pipe(res);
  }).listen(port, '127.0.0.1', () => console.log(`open http://127.0.0.1:${port}/?film=${info.film}   (space = play, [ ] = shots, ?shot=A1, ?lab=town|cast|props)  Ctrl+C to stop`));
}

// ------------------------------------------------------------------ main
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'setup') await setup();
else if (cmd === 'doctor') { const ok = printRows(check()); console.log(ok ? 'READY' : 'Run  node roblox.mjs setup'); }
else if (cmd === 'selftest') await selftest();
else if (cmd === 'new') newProject(projectDir(arg, false), opt('format', 'town'));
else if (cmd === 'voice') {
  const D = projectDir(arg);
  if (projectInfo(D).format !== 'town') { console.error('voice is for In This Town stories (Block Family shorts have no narration)'); process.exit(1); }
  py(join(D, 'tools', 'vo.py'), [D, '--engine', opt('engine', 'kokoro'), ...(opt('test') ? ['--test', opt('test')] : [])]);
}
else if (cmd === 'sound') { const D = projectDir(arg); sound(D, projectInfo(D)); }
else if (cmd === 'preview' || cmd === 'sheet') preview(projectDir(arg));
else if (cmd === 'frames') { const D = projectDir(arg); capture(D, ['frames', join(D, 'review', 'frames'), optList('times', '0.5')], `&film=${projectInfo(D).film}`); }
else if (cmd === 'check') { const D = projectDir(arg); const r = capture(D, ['check', ...(optList('shots') ? [optList('shots')] : [])], `&film=${projectInfo(D).film}`, {}, { allowFail: true }); console.log(r.status === 0 ? 'CHECK OK' : 'CHECK FOUND ERRORS (above): fix them before rendering'); process.exit(r.status); }
else if (cmd === 'render') render(projectDir(arg));
else if (cmd === 'inspect') { if (!arg || !existsSync(arg)) { console.error('inspect <file.mp4>'); process.exit(1); } inspect(resolve(arg)); }
else if (cmd === 'serve') serve(projectDir(arg));
else console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 19).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
