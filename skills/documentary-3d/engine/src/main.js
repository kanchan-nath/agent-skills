// Silver Noir 3D documentary. Boot, shot clock, preview UI and the capture contract (window.OP).
import * as E from './engine.js';
import { SHOTS, DURATION } from './shots.js';

const q = new URLSearchParams(location.search);
const CAPTURE = q.has('capture');
if (CAPTURE) document.body.classList.add('capture');
const canvas = document.getElementById('gl');
const errors = [];
const built = new Map();

async function shotAt(i) {
  if (built.has(i)) return built.get(i);
  const def = SHOTS[i];
  const p = def.build(E, def).then((s) => { s.def = def; return s; });
  built.set(i, p);
  try { return await p; } catch (e) { errors.push({ id: def.id, msg: e.message, stack: e.stack }); throw e; }
}
function indexAt(t) { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].start) i++; return i; }

async function draw(frame) {
  const t = frame / E.FPS;
  const i = indexAt(t);
  const cur = await shotAt(i);
  const local = t - SHOTS[i].start;
  try { cur.update(t, local); } catch (e) { errors.push({ id: SHOTS[i].id, msg: e.message, stack: e.stack }); }
  E.renderShot(cur, t, frame, 'outB');
  const xin = SHOTS[i].xin || 0;
  if (xin > 0 && i > 0 && local < xin) {
    const prev = await shotAt(i - 1);
    try { prev.update(t, t - SHOTS[i - 1].start); } catch (e) { errors.push({ id: SHOTS[i - 1].id, msg: e.message }); }
    E.renderShot(prev, t, frame, 'outA');
    E.present(E.sine(local / xin));
  } else E.present(1);
}

async function boot() {
  E.initRenderer(canvas);
  await E.loadFonts();
  const w = await (await fetch('data/words.json')).json();
  E.WORDS.push(...(Array.isArray(w) ? w : w.words));
  // build every shot once so sound cues are declared
  for (let i = 0; i < SHOTS.length; i++) { if (!CAPTURE || q.has('all')) await shotAt(i).catch(() => {}); }
  window.OP.ready = true;
}

const jpg = (q2 = 0.92) => canvas.toDataURL('image/jpeg', q2);
window.OP = {
  ready: false, bootError: null,
  duration: () => DURATION,
  scenes: () => SHOTS.map((s, i) => ({ id: s.id, i, start: s.start, tech: s.tech || '' })),
  async frame(f, q2 = 0.92) { await draw(f); return jpg(q2); },
  async bench(f) { const t0 = performance.now(); await draw(f); E.renderer.getContext().finish(); return performance.now() - t0; },
  errors: () => errors.map((e) => ({ id: e.id, msg: e.msg, stack: e.stack })),
  async cues() { for (let i = 0; i < SHOTS.length; i++) await shotAt(i); return E.SOUND.slice().sort((a, b) => a.t - b.t); },
  async sheet(times, cols = 4, scale = 0.25) {
    const w = Math.round(E.W * scale), h = Math.round(E.H * scale), rows = Math.ceil(times.length / cols);
    const c = document.createElement('canvas'); c.width = w * cols; c.height = h * rows; const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
    for (let n = 0; n < times.length; n++) { await draw(Math.round(times[n] * E.FPS)); g.drawImage(canvas, (n % cols) * w, Math.floor(n / cols) * h, w, h);
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect((n % cols) * w, Math.floor(n / cols) * h, 64, 18); g.fillStyle = '#ddd'; g.font = '12px monospace'; g.fillText(times[n].toFixed(2), (n % cols) * w + 4, Math.floor(n / cols) * h + 13); }
    return c.toDataURL('image/jpeg', 0.88);
  },
  async panels(times, cols, scale) { return this.sheet(times, cols, scale); },
};

// ---------- preview UI ----------
const scrub = document.getElementById('scrub'), info = document.getElementById('info'), playB = document.getElementById('play'), jump = document.getElementById('jump');
let playing = false, t0 = 0, f = 0;
const audio = document.getElementById('song');
async function show(fr) { f = Math.max(0, Math.min(Math.round(DURATION * E.FPS) - 1, fr)); await draw(f); scrub.value = (f / E.FPS).toFixed(3); const i = indexAt(f / E.FPS); info.textContent = `${(f / E.FPS).toFixed(2)} s · frame ${f} · ${SHOTS[i].id}`; }
function loop() { if (!playing) return; const fr = Math.floor((audio && !audio.paused ? audio.currentTime : (performance.now() - t0) / 1000) * E.FPS); show(fr).then(() => requestAnimationFrame(loop)); }
if (!CAPTURE) {
  scrub.max = DURATION; SHOTS.forEach((s) => { const o = document.createElement('option'); o.value = s.start; o.textContent = `${s.id} ${s.start.toFixed(2)}`; jump.appendChild(o); });
  jump.onchange = () => show(Math.round(+jump.value * E.FPS));
  scrub.oninput = () => show(Math.round(+scrub.value * E.FPS));
  playB.onclick = () => { playing = !playing; playB.textContent = playing ? '❚❚ pause' : '▶ play'; if (playing) { t0 = performance.now() - f / E.FPS * 1000; if (audio) { audio.currentTime = f / E.FPS; audio.play().catch(() => {}); } loop(); } else if (audio) audio.pause(); };
  addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); playB.onclick(); } if (e.key === 'ArrowRight') show(f + (e.shiftKey ? 30 : 1)); if (e.key === 'ArrowLeft') show(f - (e.shiftKey ? 30 : 1)); });
}
boot().then(() => { if (!CAPTURE) { const st = q.get('t') ? +q.get('t') : (q.get('shot') ? SHOTS.find((s) => s.id === q.get('shot'))?.start ?? 0 : 0); show(Math.round(st * E.FPS)); } })
  .catch((e) => { window.OP.bootError = e.message; console.error(e); });
