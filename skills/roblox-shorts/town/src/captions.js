// One word at a time, on the voice (reference style): big white rounded caps, dark edge + drop shadow, ~80% down.
// Sound-effect words (ZIP! BOING! SPLAT! ...) pop in yellow on their sound. Data: data/words.json + data/lines.json.
import { clamp, E } from './core/util.js';

const SFX_WORD = { zip: ['ZIP!'], boing: ['BOING!'], boing2: ['BOING!', 'BOING!'], smash: ['SMASH!'], whoosh: ['WHOOSH!'], splat: ['SPLAT!'] };
let TRACK = null;

export function buildCaptions(words, lines) {
  const W = words.map((w, i) => ({ text: w.w.replace(/[.,!?;:"]+$/g, '').replace(/^["']+/, '').toUpperCase(), s: w.s, e: w.e, i }));
  const items = [];
  for (let i = 0; i < W.length; i++) {
    const w = W[i], nx = W[i + 1];
    let end = nx ? nx.s : w.e + 0.5;
    if (nx && nx.s - w.e > 0.45) end = w.e + 0.28; // a pause: let the word go
    items.push({ text: w.text, s: w.s - 0.03, e: end - 0.03, sfx: false });
  }
  for (const ln of lines.lines) {
    if (!ln.sfx) continue;
    (SFX_WORD[ln.sfx] || [ln.sfx.toUpperCase() + '!']).forEach((txt, k) => items.push({ text: txt, s: ln.sfx_at + k * 0.36, e: ln.sfx_at + k * 0.36 + (k ? 0.42 : 0.4), sfx: true }));
  }
  // SFX words win over speech words in their window
  items.sort((a, b) => a.s - b.s);
  TRACK = items;
  return items;
}

function outlined(ctx, text, x, y, size, fill) {
  ctx.font = `${size}px "Lilita One", "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.16; ctx.shadowOffsetY = size * 0.08;
  ctx.strokeStyle = 'rgba(18,18,30,0.95)'; ctx.lineWidth = size * 0.16; ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

export function drawCaptions(ctx, Wd, Hd, t, opt = {}) {
  if (!TRACK || opt.off) return;
  const sfx = TRACK.find((c) => c.sfx && t >= c.s && t < c.e);
  let cur = sfx;
  if (!cur) for (let i = TRACK.length - 1; i >= 0; i--) { const c = TRACK[i]; if (!c.sfx && t >= c.s && t < c.e) { cur = c; break; } }
  if (!cur) return;
  const u = clamp((t - cur.s) / (cur.sfx ? 0.12 : 0.09));
  const s = cur.sfx ? 0.4 + 0.75 * E.back(u) : 0.82 + 0.18 * E.back(u);
  let size = cur.sfx ? 150 : 118;
  ctx.save();
  ctx.font = `${size}px "Lilita One", sans-serif`;
  const wpx = ctx.measureText(cur.text).width; if (wpx > Wd * 0.86) size *= (Wd * 0.86) / wpx;
  ctx.translate(Wd / 2, Hd * (opt.y ?? 0.795)); ctx.scale(s, s); if (cur.sfx) ctx.rotate(-0.06);
  outlined(ctx, cur.text, 0, 0, size, cur.sfx ? '#ffe03a' : '#ffffff');
  ctx.restore();
}
