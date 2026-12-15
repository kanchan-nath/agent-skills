// One Small Lie cast (sheets/cast.jpg): classic blocky R6-style avatars, matte plastic, reference faces (black pupils).
// buildCast2() → { avatars: { max, pa, judge, tommy, mayor, salesman, crowd1..crowd8 }, gull }
// Extra API: every cast2 avatar accepts pose({ scale }) (uniform, multiplies the squash scale);
//   pa.hat (straw hat, hidden) + pa.hatOn('head' | 'hand' | false); salesman.thumb (thumbs-up, hidden, right hand);
//   judge.glasses, judge.rosette, mayor.hat, max.cap; gull: see makeGull().
// Debug only (URL, no effect without them): &castexpr=shocked,scared  &castfocus=max,pa  &castids=crowd5,crowd6
//   &castry=30  &castcarry=1  &castgull=flap,legs,beak,fold,ry
import * as THREE from 'three';
import { Avatar, plastic, fabric, rbox, headGeometry } from './avatar.js';
import { canvas, tex, seams } from '../core/tex.js';

const D = Math.PI / 180;
const HEAD_N = 3.4, HEAD_BEV = 0.3; // squarer classic R6 head

// ---- matte materials (reference: soft matte plastic, low clearcoat) ----
const matte = (color, extra = {}) => plastic(color, { roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.5, ...extra });
const cloth = (color, extra = {}) => fabric(color, { roughness: 0.84, sheen: 0.22, sheenRoughness: 0.7, bumpScale: 0.25, ...extra });
const hairMat = (color) => plastic(color, { roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45 });
function paint(fn, w = 256, h = 512) { const c = canvas(w, h); fn(c.getContext('2d'), w, h); return c; }
const clothMap = (fn, w, h) => cloth(0xffffff, { map: tex(paint(fn, w, h)) });
const fillC = (col, a = 0.1) => (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); seams(x, w, h, a); };
/** BoxGeometry face order: +x, -x, +y (top), -y (bottom), +z (front), -z (back) */
function torsoMats(front, back, side, top, bottom) {
  const m = (p) => (typeof p === 'function' ? clothMap(p, 512, 512) : cloth(p));
  const s = m(side), b = m(back);
  return [s, s, top !== undefined ? m(top) : s, bottom !== undefined ? m(bottom) : s, m(front), b];
}

// ---- painted patterns ----
function plaid(x, w, h, base, band, line, cell, alpha = 0.55) {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  x.fillStyle = band; x.globalAlpha = alpha;
  for (let i = 0; i < w / cell + 1; i += 2) x.fillRect(i * cell, 0, cell, h);
  for (let j = 0; j < h / cell + 1; j += 2) x.fillRect(0, j * cell, w, cell);
  x.globalAlpha = 1;
  if (line) { x.strokeStyle = line; x.lineWidth = 2; for (let i = 0; i < w / cell + 1; i++) { x.beginPath(); x.moveTo(i * cell + cell / 2, 0); x.lineTo(i * cell + cell / 2, h); x.stroke(); } for (let j = 0; j < h / cell + 1; j++) { x.beginPath(); x.moveTo(0, j * cell + cell / 2); x.lineTo(w, j * cell + cell / 2); x.stroke(); } }
}
const buffalo = (x, w, h, cell = 40) => plaid(x, w, h, '#c3222b', '#140c0e', 'rgba(0,0,0,0.18)', cell, 0.62);
const orangeCheck = (x, w, h) => {
  x.fillStyle = '#f2862a'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,214,150,0.85)'; x.lineWidth = 5;
  for (let i = 0; i < w; i += 44) { x.beginPath(); x.moveTo(i + 10, 0); x.lineTo(i + 10, h); x.stroke(); }
  for (let j = 0; j < h; j += 44) { x.beginPath(); x.moveTo(0, j + 10); x.lineTo(w, j + 10); x.stroke(); }
  x.strokeStyle = 'rgba(160,60,10,0.45)'; x.lineWidth = 2;
  for (let i = 0; i < w; i += 44) { x.beginPath(); x.moveTo(i + 30, 0); x.lineTo(i + 30, h); x.stroke(); }
  for (let j = 0; j < h; j += 44) { x.beginPath(); x.moveTo(0, j + 30); x.lineTo(w, j + 30); x.stroke(); }
};
function denim(x, w, h, col = '#3d6eaa') {
  x.fillStyle = col; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 2;
  for (let i = -h; i < w; i += 7) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); }
}
function stitch(x, pts, col = 'rgba(240,190,110,0.85)', lw = 3) { x.strokeStyle = col; x.lineWidth = lw; x.setLineDash([9, 7]); x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); x.setLineDash([]); }
const jeansMat = (col = '#3f72b5') => clothMap((x, w, h) => { denim(x, w, h, col); stitch(x, [[w * 0.12, 0], [w * 0.12, h]]); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, h * 0.94, w, h * 0.06); });
const plainPants = (col) => clothMap((x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(w * 0.12, 0, 4, h); x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, h * 0.95, w, h * 0.05); });
function vNeck(x, w, h, col, depth = 0.13) { x.fillStyle = col; x.beginPath(); x.moveTo(w * 0.36, 0); x.lineTo(w * 0.5, h * depth); x.lineTo(w * 0.64, 0); x.closePath(); x.fill(); }
function crewNeck(x, w, h) { x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = 8; x.beginPath(); x.ellipse(w / 2, 0, w * 0.17, h * 0.07, 0, 0, Math.PI); x.stroke(); }
/** suit / blazer front: shirt V, tie, lapels, button */
function blazerFront(x, w, h, bg, { tie = '#111', lapel = 'rgba(0,0,0,0.22)', button = '#222' } = {}) {
  bg(x, w, h);
  x.fillStyle = '#f7f7f5'; x.beginPath(); x.moveTo(w * 0.36, 0); x.lineTo(w * 0.5, h * 0.52); x.lineTo(w * 0.64, 0); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.08)'; x.beginPath(); x.moveTo(w * 0.42, 0); x.lineTo(w * 0.5, h * 0.06); x.lineTo(w * 0.58, 0); x.fill(); // collar shade
  x.fillStyle = tie; x.beginPath(); x.moveTo(w * 0.47, h * 0.03); x.lineTo(w * 0.53, h * 0.03); x.lineTo(w * 0.515, h * 0.085); x.lineTo(w * 0.54, h * 0.44); x.lineTo(w * 0.5, h * 0.5); x.lineTo(w * 0.46, h * 0.44); x.lineTo(w * 0.485, h * 0.085); x.closePath(); x.fill();
  x.strokeStyle = lapel; x.lineWidth = 7;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w * (0.5 + s * 0.17), 0); x.lineTo(w * (0.5 + s * 0.22), h * 0.2); x.lineTo(w * (0.5 + s * 0.1), h * 0.3); x.lineTo(w * 0.5, h * 0.55); x.stroke(); }
  x.beginPath(); x.moveTo(w * 0.5, h * 0.55); x.lineTo(w * 0.5, h); x.stroke();
  x.fillStyle = button; x.beginPath(); x.arc(w * 0.53, h * 0.66, 9, 0, 7); x.fill();
  seams(x, w, h, 0.12);
}

// ---- accessories ----
function puffCluster(mat, r, n = 7, seed = 1, seg = 18) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, rr = r * (0.55 + ((i * 37 + seed * 11) % 7) / 18);
    const m = new THREE.Mesh(new THREE.SphereGeometry(rr, seg, Math.round(seg * 0.7)), mat);
    m.position.set(Math.cos(a) * r * 0.5, Math.sin(a * 1.7) * r * 0.35, Math.sin(a) * r * 0.5); g.add(m);
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, seg + 4, seg), mat));
  return g;
}
/** hair for the squircle heads: crown down to the hairline + a back block (its front half sits inside the head) */
function hairCap(av, mat, { line = 0.2, back = 0.8, thick = 0.12, crown = true, sideFwd = 0.05 } = {}) {
  const { hw, hh, hd } = av.dims, g = new THREE.Group();
  const hl = hh / 2 - hh * line, ch = hh / 2 - hl + thick + 0.08;
  if (crown) { const c = new THREE.Mesh(headGeometry(hw + thick * 2, ch, hd + thick * 2, HEAD_N, Math.min(ch * 0.48, HEAD_BEV + 0.02), 48, 6), mat); c.position.y = hl + ch / 2; g.add(c); }
  const bh = hh * back, bd = hd * (0.5 + sideFwd) + thick;
  const bk = new THREE.Mesh(headGeometry(hw + thick * 1.8, bh, bd, HEAD_N, 0.14, 48, 4), mat);
  bk.position.set(0, hh / 2 - bh / 2 + thick * 0.3, -(hd / 2 + thick) + bd / 2); g.add(bk);
  g.position.y = hh / 2; av.headPivot.add(g);
  return g;
}
/** breaks the straight crown edge over the forehead with a row of soft puffs */
function hairline(av, mat, { line = 0.2, thick = 0.12, n = 5, r = 0.17, span = 0.8, sz = 0.55, lift = 0 } = {}) {
  const { hw, hh, hd } = av.dims, y = hh - hh * line + r * 0.35 + lift;
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : i / (n - 1) - 0.5, x = u * hw * span;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * (1 - Math.abs(u) * 0.3), 14, 10), mat);
    m.position.set(x, y - Math.abs(u) * 0.04, frontZ(av, x) + thick * 0.35); m.scale.set(1.25, 1, sz); av.headPivot.add(m);
  }
}
function glasses(color, { r = 0.17, gap = 0.08, thick = 0.035, y = 0, z = 0, temple = 0.6, lens = true } = {}) {
  const g = new THREE.Group(); const mat = matte(color, { roughness: 0.35, clearcoat: 0.4 });
  const lm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.05, clearcoat: 1, depthWrite: false });
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 10, 40), mat); ring.position.x = s * (r + gap / 2); ring.rotation.y = s * 0.12; g.add(ring);
    if (lens) { const l = new THREE.Mesh(new THREE.CircleGeometry(r, 32), lm); l.position.copy(ring.position); l.rotation.y = ring.rotation.y; l.renderOrder = 3; l.castShadow = false; g.add(l); }
    const tp = new THREE.Mesh(rbox(0.04, 0.05, temple, 0.015), mat); tp.position.set(s * (2 * r + gap / 2 + 0.01), 0.02, -temple / 2 - 0.02); tp.rotation.y = -s * 0.1; g.add(tp);
  }
  const br = new THREE.Mesh(new THREE.TorusGeometry(gap / 2 + 0.01, thick * 0.8, 8, 16, Math.PI), mat); br.position.y = 0.02; g.add(br);
  g.position.set(0, y, z);
  return g;
}
/** face decal eye height (canvas y 236) in headPivot coordinates */
const eyeY = (av) => av.dims.hh / 2 + (0.5 - 236 / 512) * av.dims.hh;
/** z of the head's front surface at offset x (superellipse section) */
const frontZ = (av, x) => (av.dims.hd / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (av.dims.hw / 2), HEAD_N)), 1 / HEAD_N);
function cuffs(av, color = 0xf7f7f5) {
  const m = matte(color); const { aw, ad, ah } = av.dims; const sf = av.def.sleeve.frac;
  for (const s of ['L', 'R']) { const c = new THREE.Mesh(rbox(aw * 1.05, 0.11, ad * 1.05, 0.04), m); c.position.y = aw / 2 - ah * sf + 0.03; av.arms[s].piv.add(c); }
}
function sneakerMats(top, sole = '#f4f4f2', laces = '#ffffff') {
  const side = cloth(0xffffff, { map: tex(paint((x, w, h) => { x.fillStyle = top; x.fillRect(0, 0, w, h); x.fillStyle = sole; x.fillRect(0, h * 0.62, w, h * 0.38); x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(0, h * 0.6, w, h * 0.04); }, 128, 64)) });
  const up = cloth(0xffffff, { map: tex(paint((x, w, h) => { x.fillStyle = top; x.fillRect(0, 0, w, h); x.fillStyle = laces; for (let i = 0; i < 3; i++) x.fillRect(w * 0.28, h * (0.42 + i * 0.16), w * 0.44, h * 0.07); }, 64, 128)) });
  const bot = matte(new THREE.Color(sole));
  return [side, side, up, bot, side, side];
}

// ---- character definitions ----
const SK = { max: 0xf6c0a8, pa: 0xefb898, judge: 0xf8cbb8, tommy: 0xf3bfa5, mayor: 0xf6c6b2, salesman: 0xf2bc9f };
const REF = { pupil: 'black', brow: '#3b2416', browW: 10, mouthScale: 1.08, eyeR: 67, eyeGap: 96, pupilR: 25 };

function maxDef() {
  return {
    id: 'max', skin: SK.max, head: [1.38, 1.26, 1.26], torso: [1.72, 1.44, 0.86], arm: [0.82, 1.44, 0.82], leg: [0.84, 1.3, 0.86],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats((x, w, h) => {
      fillC('#f5c71e')(x, w, h); crewNeck(x, w, h);
      const P = [[300, 120], [196, 286], [258, 286], [214, 420], [330, 244], [266, 244], [312, 120]];
      x.fillStyle = '#e02a2a'; x.strokeStyle = '#a3141b'; x.lineWidth = 6; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke();
    }, fillC('#f5c71e'), '#f5c71e') },
    sleeve: { frac: 0.56, mat: cloth(0xf5c71e) },
    legs: [{ frac: 1.0, mat: jeansMat() }], shoe: { mat: sneakerMats('#d9262b'), h: 0.3, len: 0.16 },
    face: { ...REF, brow: '#4a2c17' },
    acc(av) {
      const { hw, hh, hd } = av.dims; const hm = hairMat(0x5a3420), red = matte(0xd8262b, { roughness: 0.5 });
      hairCap(av, hm, { line: 0.25, back: 0.72, thick: 0.08, crown: false, sideFwd: 0.12 });
      for (const s of [-1, 1]) { const t = puffCluster(hm, 0.16, 5, s + 4, 12); t.scale.set(0.5, 1.0, 1.0); t.position.set(s * (hw / 2 + 0.0), hh * 0.72, hd * 0.12); av.headPivot.add(t); } // tufts by the temples
      const cap = new THREE.Group(); const cb = hh * 0.79; // cap bottom (headPivot y), just above the brows
      const crown = new THREE.Mesh(headGeometry(hw * 1.06, 0.66, hd * 1.08, 2.8, 0.33, 48, 8), red); crown.position.y = cb + 0.31; cap.add(crown);
      const brim = new THREE.Mesh(rbox(hw * 0.74, 0.07, 0.6, 0.03), red); brim.position.set(0, cb + 0.07, -hd * 0.54 - 0.25); brim.rotation.x = 0.2; cap.add(brim);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), red); btn.position.y = cb + 0.65; cap.add(btn);
      // snapback opening at the front (cap worn backwards): hair poking out over the strap
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24, 0, Math.PI), matte(0x3a2214)); hole.position.set(0, cb + 0.09, hd * 0.545); cap.add(hole);
      const tuft = puffCluster(hm, 0.12, 6, 7, 12); tuft.scale.set(1.3, 0.75, 0.45); tuft.position.set(0, cb + 0.15, hd * 0.535); cap.add(tuft);
      const strap = new THREE.Mesh(rbox(0.5, 0.07, 0.06, 0.02), red); strap.position.set(0, cb + 0.06, hd * 0.55); cap.add(strap);
      av.headPivot.add(cap); av.cap = cap;
    },
  };
}
function paDef() {
  const overallsFront = (x, w, h) => {
    buffalo(x, w, h);
    x.save(); x.beginPath(); x.rect(w * 0.27, h * 0.3, w * 0.46, h); x.rect(0, h * 0.8, w, h); x.clip(); denim(x, w, h); x.restore();
    for (const s of [-1, 1]) { x.save(); x.beginPath(); x.moveTo(w * (0.5 + s * 0.29), 0); x.lineTo(w * (0.5 + s * 0.37), 0); x.lineTo(w * (0.5 + s * 0.23), h * 0.31); x.lineTo(w * (0.5 + s * 0.15), h * 0.31); x.closePath(); x.clip(); denim(x, w, h); x.restore(); }
    stitch(x, [[w * 0.29, h * 0.32], [w * 0.71, h * 0.32], [w * 0.71, h * 0.8], [w * 0.29, h * 0.8], [w * 0.29, h * 0.32]]);
    stitch(x, [[w * 0.38, h * 0.42], [w * 0.62, h * 0.42], [w * 0.62, h * 0.6], [w * 0.5, h * 0.64], [w * 0.38, h * 0.6], [w * 0.38, h * 0.42]]);
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(w * 0.27, h * 0.3, w * 0.46, 6);
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(w * 0.45, 0, w * 0.1, h * 0.06); // collar shade
  };
  const overallsBack = (x, w, h) => {
    buffalo(x, w, h);
    x.save(); x.beginPath(); x.rect(0, h * 0.8, w, h); for (const s of [-1, 1]) { x.moveTo(w * (0.5 + s * 0.36), 0); x.lineTo(w * (0.5 + s * 0.24), 0); x.lineTo(w * (0.5 - s * 0.3), h * 0.82); x.lineTo(w * (0.5 - s * 0.18), h * 0.82); x.closePath(); } x.clip(); denim(x, w, h); x.restore();
  };
  const overallsSide = (x, w, h) => { buffalo(x, w, h); x.save(); x.beginPath(); x.rect(0, h * 0.8, w, h); x.clip(); denim(x, w, h); x.restore(); };
  return {
    id: 'pa', skin: SK.pa, head: [1.42, 1.34, 1.3], torso: [2.38, 2.05, 1.12], arm: [1.06, 2.05, 1.06], leg: [1.16, 2.2, 1.12],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(overallsFront, overallsBack, overallsSide, buffalo, (x, w, h) => denim(x, w, h)) },
    sleeve: { frac: 0.86, mat: clothMap((x, w, h) => buffalo(x, w, h, 36)) },
    legs: [{ frac: 1.0, mat: clothMap((x, w, h) => { denim(x, w, h); stitch(x, [[w * 0.1, 0], [w * 0.1, h]]); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, h * 0.94, w, h * 0.06); }) }],
    shoe: { color: 0x5b3920, mat: matte(0x5b3920, { roughness: 0.6 }), h: 0.44, len: 0.2 },
    face: { ...REF, brow: '#3f2414', browW: 12, mustache: '#5b3520', mustacheStyle: 'bushy', mustacheScale: 1.1 },
    acc(av) {
      const { hw, hh, tw, th, td } = av.dims; const hm = hairMat(0x5a3420);
      hairCap(av, hm, { line: 0.17, back: 0.86, thick: 0.13, sideFwd: 0.1 }); hairline(av, hm, { line: 0.17, thick: 0.13, n: 3, r: 0.25, sz: 0.42, span: 0.62, lift: 0.04 });
      const pomp = puffCluster(hm, 0.36, 8, 3, 14); pomp.scale.set(1.55, 0.55, 1.15); pomp.position.set(-0.05, hh + 0.12, 0.08); av.headPivot.add(pomp);
      for (const s of [-1, 1]) { const p = puffCluster(hm, 0.24, 6, s + 9, 12); p.scale.set(0.75, 1.0, 1.2); p.position.set(s * (hw / 2 + 0.07), hh * 0.8, -0.02); av.headPivot.add(p); }
      // brass buttons on the bib corners
      const brass = plastic(0xd4a531, { roughness: 0.3, metalness: 0.7, clearcoat: 0.3 });
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), brass); b.rotation.x = Math.PI / 2; b.position.set(s * tw * 0.18, th * 0.17, td / 2 + 0.02); av.torso.add(b); }
      // straw hat (hidden): worn on the head or held at the right hand
      const straw = cloth(0xffffff, { map: tex(paint((x, w, h) => { x.fillStyle = '#e2b563'; x.fillRect(0, 0, w, h); for (let j = 0; j < h; j += 8) for (let i = 0; i < w; i += 16) { x.fillStyle = (i / 16 + j / 8) % 2 ? 'rgba(150,100,30,0.35)' : 'rgba(255,235,170,0.4)'; x.fillRect(i + (j % 16 ? 8 : 0), j, 12, 6); } }, 256, 128), { repeat: [3, 1] }), roughness: 0.9, sheen: 0.1 });
      const hat = new THREE.Group();
      hat.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.06, 40), straw));
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.62, 32), straw); top.position.y = 0.33; hat.add(top);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.885, 0.885, 0.15, 32, 1, true), matte(0x1c1a19)); band.position.y = 0.1; hat.add(band);
      hat.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      av.hat = hat;
      av.hatOn = (where) => {
        hat.visible = !!where; pomp.visible = where !== 'head';
        if (where === 'hand') { av.hand('R').add(hat); hat.position.set(0, -0.15, 0.7); hat.rotation.set(Math.PI / 2, 0, 0); }
        else if (where) { av.headPivot.add(hat); hat.position.set(0, hh + 0.14, 0); hat.rotation.set(-0.05, 0, 0); }
      };
      av.hatOn('head'); av.hatOn(false);
    },
  };
}
function judgeDef() {
  const lav = '#b89be8';
  const front = (x, w, h) => {
    fillC(lav, 0.14)(x, w, h);
    x.fillStyle = '#f2ecfa'; x.fillRect(w * 0.488, h * 0.12, w * 0.024, h); // placket
    x.fillStyle = 'rgba(80,50,140,0.18)'; x.fillRect(0, h * 0.9, w, h * 0.1); // ribbed hem
    for (let i = 0; i < w; i += 10) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i, h * 0.9, 3, h * 0.1); }
    x.fillStyle = '#ffffff'; x.strokeStyle = 'rgba(120,100,160,0.6)'; x.lineWidth = 3;
    for (const y of [0.3, 0.5, 0.7]) { x.beginPath(); x.arc(w * 0.5, h * y, 12, 0, 7); x.fill(); x.stroke(); }
    for (const s of [-1, 1]) { // white peter-pan collar
      x.beginPath(); x.moveTo(w * 0.5, h * 0.02); x.lineTo(w * (0.5 + s * 0.2), 0); x.quadraticCurveTo(w * (0.5 + s * 0.24), h * 0.13, w * (0.5 + s * 0.04), h * 0.15); x.closePath(); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = 'rgba(150,130,180,0.7)'; x.stroke();
    }
  };
  return {
    id: 'judge', skin: SK.judge, head: [1.32, 1.26, 1.24], torso: [2.0, 1.82, 1.0], arm: [0.95, 1.82, 0.95], leg: [0.98, 1.92, 1.0],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(front, fillC(lav, 0.14), lav) }, sleeve: { frac: 0.86, mat: cloth(0xb89be8) },
    legs: [{ frac: 1.0, mat: cloth(0x6b46a8) }], shoe: { color: 0x3c2560, mat: matte(0x3c2560), h: 0.24, len: 0.12 },
    face: { ...REF, brow: '#bdb7c2', browW: 8, eyeR: 62, eyeGap: 94, pupilR: 23 },
    acc(av) {
      const { hw, hh, hd, lh, tw, th, td } = av.dims; const hm = hairMat(0xeeeef0);
      hairCap(av, hm, { line: 0.17, back: 0.66, thick: 0.15, sideFwd: 0.14 }); hairline(av, hm, { line: 0.17, thick: 0.15, n: 6, r: 0.18, span: 0.85 });
      for (const s of [-1, 1]) { const p = puffCluster(hm, 0.3, 7, s + 2, 14); p.scale.set(0.7, 0.85, 1.15); p.position.set(s * (hw / 2 + 0.06), hh * 0.82, -0.06); av.headPivot.add(p); }
      const bun = puffCluster(hm, 0.36, 8, 5, 14); bun.scale.set(1, 0.85, 1); bun.position.set(0, hh + 0.38, -0.12); av.headPivot.add(bun);
      const g = glasses(0x121212, { r: 0.2, gap: 0.06, thick: 0.036, y: eyeY(av), z: frontZ(av, 0.24) + 0.07, temple: hd * 0.62 }); av.headPivot.add(g); av.glasses = g;
      // skirt over the upper legs
      const skirt = new THREE.Mesh(rbox(tw * 1.03, lh * 0.66, td * 1.08, 0.08), cloth(0x7a52b8)); skirt.position.y = -lh * 0.33 + 0.02; av.hips.add(skirt);
      // blue rosette pin (her left chest)
      const ros = new THREE.Group(); const blue = matte(0x2457c9), gold = matte(0xf1c232);
      for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), blue); const a = (i / 12) * Math.PI * 2; p.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0); p.scale.z = 0.5; ros.add(p); }
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), blue); disc.rotation.x = Math.PI / 2; ros.add(disc);
      const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 20), gold); mid.rotation.x = Math.PI / 2; mid.position.z = 0.02; ros.add(mid);
      for (const s of [-1, 1]) { const t = new THREE.Mesh(rbox(0.09, 0.3, 0.03, 0.01), blue); t.position.set(s * 0.06, -0.26, -0.01); t.rotation.z = s * 0.25; ros.add(t); }
      ros.position.set(tw * 0.24, th * 0.15, td / 2 + 0.035); av.torso.add(ros); av.rosette = ros;
    },
  };
}
function tommyDef() {
  const green = '#2f7d3c';
  const front = (x, w, h) => {
    fillC(green, 0.14)(x, w, h);
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 8; x.beginPath(); x.moveTo(w * 0.3, 0); x.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.7, 0); x.stroke(); // hood opening
    x.strokeStyle = '#f4f4f4'; x.lineWidth = 9; x.lineCap = 'round';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w * (0.5 + s * 0.08), h * 0.1); x.lineTo(w * (0.5 + s * 0.085), h * 0.4); x.stroke(); x.fillStyle = '#dcdcdc'; x.fillRect(w * (0.5 + s * 0.085) - 6, h * 0.4, 12, 18); }
    x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * 0.26, h * 0.9); x.lineTo(w * 0.32, h * 0.62); x.lineTo(w * 0.68, h * 0.62); x.lineTo(w * 0.74, h * 0.9); x.stroke(); // pocket
    x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(0, h * 0.92, w, h * 0.08);
  };
  const back = (x, w, h) => { fillC(green, 0.14)(x, w, h); x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(0, h * 0.92, w, h * 0.08); };
  return {
    id: 'tommy', skin: SK.tommy, head: [1.32, 1.26, 1.24], torso: [1.95, 1.8, 0.98], arm: [0.92, 1.8, 0.92], leg: [0.95, 1.96, 0.98],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(front, back, green) }, sleeve: { frac: 0.88, mat: cloth(0x2f7d3c) },
    legs: [{ frac: 1.0, mat: plainPants('#8d9198') }], shoe: { mat: sneakerMats('#9a9ea6', '#f2f2f0', '#e8e8e8'), h: 0.3, len: 0.16 },
    face: { ...REF, brow: '#1b1716', browW: 10, braces: true },
    acc(av) {
      const { hw, hh, hd, th, td, tw } = av.dims; const hm = hairMat(0x1d1b1c);
      hairCap(av, hm, { line: 0.19, back: 0.78, thick: 0.12, sideFwd: 0.1 });
      // spiky messy hair: low-poly cones over the crown + a fringe
      const cone = new THREE.ConeGeometry(0.17, 0.5, 5);
      let k = 0;
      for (let ring = 0; ring < 3; ring++) {
        const n = [9, 7, 3][ring];
        for (let i = 0; i < n; i++, k++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.6 + 0.2, rad = [0.62, 0.42, 0.15][ring];
          const m = new THREE.Mesh(cone, hm); const jit = ((k * 53) % 11) / 11;
          const px = Math.cos(a) * hw * rad, pz = Math.sin(a) * hd * rad * 0.95;
          m.position.set(px, hh + 0.06 + ring * 0.07, pz);
          const out = new THREE.Vector3(px, 0.9 - ring * 0.25 + jit * 0.3, pz).normalize();
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out); m.scale.setScalar(0.85 + jit * 0.5);
          av.headPivot.add(m);
        }
      }
      for (let i = 0; i < 5; i++) { // fringe flicks over the forehead (kept above the brows)
        const m = new THREE.Mesh(cone, hm); const x = (i - 2) * hw * 0.17;
        m.position.set(x, hh * 0.93, hd / 2 + 0.06); m.rotation.set(1.9 + (i % 2) * 0.25, 0, (i - 2) * 0.22); m.scale.set(0.9, 0.62, 0.9); av.headPivot.add(m);
      }
      const hood = new THREE.Mesh(rbox(tw * 0.62, 0.42, 0.36, 0.14), cloth(0x2b7337)); hood.position.set(0, th - 0.02, -td / 2 - 0.08); av.hips.add(hood);
    },
  };
}
function mayorDef() {
  const grey = '#6e7279';
  const sash = (x, w, h, back) => {
    x.save(); const a = Math.atan2(h * 0.95, w * 0.75) * (back ? -1 : 1);
    x.translate(back ? w * 0.6 : w * 0.4, h * 0.5); x.rotate(a);
    const L = h * 1.6, Wd = w * 0.2;
    x.fillStyle = '#d8262e'; x.fillRect(-L / 2, -Wd / 2, L, Wd);
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(-L / 2, Wd / 2 - 8, L, 8); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(-L / 2, -Wd / 2, L, 6);
    if (!back) { x.fillStyle = '#ffffff'; x.font = `900 ${Math.round(Wd * 0.62)}px Montserrat, Arial Black, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MAYOR', -w * 0.04, 2); }
    x.restore();
  };
  const front = (x, w, h) => { blazerFront(x, w, h, fillC(grey, 0.12), { tie: '#151515', lapel: 'rgba(0,0,0,0.25)', button: '#2a2a2a' }); sash(x, w, h, false); };
  const back = (x, w, h) => { fillC(grey, 0.12)(x, w, h); sash(x, w, h, true); };
  return {
    id: 'mayor', skin: SK.mayor, head: [1.34, 1.28, 1.26], torso: [2.18, 1.95, 1.06], arm: [1.0, 1.95, 1.0], leg: [1.06, 2.12, 1.06],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(front, back, grey) }, sleeve: { frac: 0.84, mat: cloth(0x6e7279) },
    legs: [{ frac: 1.0, mat: plainPants('#5f6369') }], shoe: { color: 0x161616, mat: matte(0x161616, { roughness: 0.35, clearcoat: 0.4 }), h: 0.26, len: 0.2 },
    face: { ...REF, brow: '#cfcfcf', browW: 10, mustache: '#f6f6f4', mustacheStyle: 'handlebar', mustacheScale: 1.25 },
    acc(av) {
      const { hw, hh, hd } = av.dims; const hm = hairMat(0xe9e9ea);
      hairCap(av, hm, { line: 0.24, back: 0.6, thick: 0.1, crown: false, sideFwd: 0.12 });
      for (const s of [-1, 1]) { const p = puffCluster(hm, 0.2, 6, s + 6, 12); p.scale.set(0.7, 0.8, 1.2); p.position.set(s * (hw / 2 + 0.03), hh * 0.72, -0.02); av.headPivot.add(p); }
      cuffs(av);
      const black = matte(0x1b1b1d, { roughness: 0.45, clearcoat: 0.25 });
      const hat = new THREE.Group();
      hat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.07, 40), black));
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.56, 1.0, 36), black); crown.position.y = 0.53; hat.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.575, 0.57, 0.16, 36, 1, true), matte(0x3a3a3e)); band.position.y = 0.14; hat.add(band);
      hat.scale.z = hd / hw; hat.position.y = hh + 0.03; av.headPivot.add(hat); av.hat = hat;
    },
  };
}
function salesmanDef() {
  const front = (x, w, h) => blazerFront(x, w, h, orangeCheck, { tie: '#7a3a1c', lapel: 'rgba(120,45,5,0.45)', button: '#7a3a1c' });
  return {
    id: 'salesman', skin: SK.salesman, head: [1.38, 1.3, 1.28], torso: [2.16, 1.95, 1.06], arm: [1.0, 1.95, 1.0], leg: [1.06, 2.1, 1.06],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(front, (x, w, h) => { orangeCheck(x, w, h); seams(x, w, h, 0.12); }, orangeCheck) },
    sleeve: { frac: 0.84, mat: clothMap(orangeCheck) },
    legs: [{ frac: 1.0, mat: plainPants('#5c3a26') }], shoe: { color: 0x3a2416, mat: matte(0x3a2416, { roughness: 0.4, clearcoat: 0.35 }), h: 0.26, len: 0.2 },
    face: { ...REF, brow: '#3f2414', browW: 10 },
    acc(av) {
      const { hw, hh, hd, ad } = av.dims; const hm = plastic(0x5e3620, { roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2 }); // slicked = a bit shinier
      hairCap(av, hm, { line: 0.15, back: 0.78, thick: 0.1, sideFwd: 0.1 });
      const quiff = new THREE.Mesh(headGeometry(hw * 0.92, 0.34, hd * 0.7, HEAD_N, 0.15, 40, 4), hm); quiff.position.set(0.08, hh + 0.12, 0.2); quiff.rotation.set(0.25, 0, -0.08); av.headPivot.add(quiff);
      cuffs(av);
      const th = new THREE.Group();
      const thumb = new THREE.Mesh(rbox(0.22, 0.22, 0.42, 0.08), av.skinMat); thumb.position.set(0.18, -0.02, ad / 2 + 0.12); th.add(thumb);
      th.visible = false; av.hand('R').add(th); av.thumb = th;
    },
  };
}

// ---- townsfolk ----
const CROWD = [
  { skin: 0xf2c0a6, shirt: '#8fcdf0', top: 'tee', pants: '#2f4f86', hair: 'short', hairC: 0x4b2e1c, h: 5.4, shoe: 0x2b2b2b },
  { skin: 0xf7cdb9, shirt: '#f6a9c4', top: 'blouse', pants: '#e9e2d0', hair: 'bob', hairC: 0xe4c278, h: 5.1, shoe: 0xffffff, girl: true },
  { skin: 0xd99d80, shirt: '#b5e09d', top: 'polo', pants: '#c9b48a', hair: 'cap', hairC: 0x1f1a18, cap: 0x2f62c8, h: 5.3, shoe: 0x6b4428 },
  { skin: 0xf1bca2, shirt: '#c9b2f4', top: 'cardigan', pants: '#4b4f8a', hair: 'bun', hairC: 0x8a3f24, h: 5.0, shoe: 0x4a2c1a, girl: true, glasses: 0x8a5a2b },
  { skin: 0xebb39a, shirt: '#ffd98c', top: 'stripes', pants: '#3e6fb0', hair: 'bald', hairC: 0x9a9a9a, h: 5.5, shoe: 0x2b2b2b, glasses: 0x1a1a1a, mustache: '#8d8d8d' },
  { skin: 0xc58a6a, shirt: '#9fdacf', top: 'tee', pants: '#6b5a4a', hair: 'long', hairC: 0x1d1917, h: 5.2, shoe: 0xffffff, girl: true },
  { skin: 0xf6c8b3, shirt: '#ffb68f', top: 'button', pants: '#7d8590', hair: 'curly', hairC: 0x2b1b14, h: 5.35, shoe: 0x3a3a3a },
  { skin: 0xefb9a0, shirt: '#f2efe6', top: 'overalls', pants: '#6aa0d8', hair: 'pony', hairC: 0xc98a3c, h: 5.05, shoe: 0xf06a6a, girl: true },
];
function crowdDef(i) {
  const c = CROWD[i], id = 'crowd' + (i + 1);
  const hh = c.girl ? 1.24 : 1.3, lh = c.h * 0.4, th = c.h - lh - hh, tw = c.girl ? 1.85 : 2.1;
  const sh = c.shirt, dark = 'rgba(0,0,0,0.16)';
  const front = (x, w, h) => {
    fillC(sh, 0.12)(x, w, h);
    if (c.top === 'tee') crewNeck(x, w, h);
    if (c.top === 'polo') { vNeck(x, w, h, dark, 0.16); x.fillStyle = 'rgba(255,255,255,0.7)'; for (const y of [0.08, 0.14]) { x.beginPath(); x.arc(w / 2, h * y, 7, 0, 7); x.fill(); } }
    if (c.top === 'blouse') { vNeck(x, w, h, '#ffffff', 0.12); for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc((k * 97) % w, ((k * 61) % 9) / 9 * h * 0.8 + h * 0.18, 9, 0, 7); x.fill(); } }
    if (c.top === 'cardigan') { x.fillStyle = '#ffffff'; x.fillRect(w * 0.4, 0, w * 0.2, h); x.fillStyle = dark; x.fillRect(w * 0.39, 0, 6, h); x.fillRect(w * 0.61 - 6, 0, 6, h); }
    if (c.top === 'stripes') { x.fillStyle = 'rgba(255,255,255,0.75)'; for (let y = 30; y < h; y += 64) x.fillRect(0, y, w, 22); crewNeck(x, w, h); }
    if (c.top === 'button') { x.fillStyle = dark; x.fillRect(w * 0.495, h * 0.05, 5, h); x.fillStyle = '#ffffff'; for (const y of [0.2, 0.4, 0.6, 0.8]) { x.beginPath(); x.arc(w * 0.53, h * y, 7, 0, 7); x.fill(); } vNeck(x, w, h, dark, 0.08); x.strokeStyle = dark; x.lineWidth = 4; x.strokeRect(w * 0.18, h * 0.22, w * 0.18, h * 0.14); }
    if (c.top === 'overalls') { crewNeck(x, w, h); x.save(); x.beginPath(); x.rect(w * 0.26, h * 0.32, w * 0.48, h); x.rect(0, h * 0.8, w, h); x.clip(); denim(x, w, h, '#6aa0d8'); x.restore(); for (const s of [-1, 1]) { x.fillStyle = '#6aa0d8'; x.beginPath(); x.moveTo(w * (0.5 + s * 0.3), 0); x.lineTo(w * (0.5 + s * 0.37), 0); x.lineTo(w * (0.5 + s * 0.24), h * 0.33); x.lineTo(w * (0.5 + s * 0.17), h * 0.33); x.fill(); } }
  };
  const stripes = (x, w, h) => { x.fillStyle = sh; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.75)'; for (let y = 30; y < h; y += 64) x.fillRect(0, y, w, 22); };
  return {
    id, skin: c.skin, head: [c.girl ? 1.3 : 1.36, hh, c.girl ? 1.22 : 1.26], torso: [tw, th, c.girl ? 0.94 : 1.02], arm: [tw * 0.46, th, tw * 0.46], leg: [tw * 0.49, lh, c.girl ? 0.96 : 1.02],
    headN: HEAD_N, headBevel: HEAD_BEV,
    shirt: { mats: torsoMats(front, c.top === 'stripes' ? stripes : fillC(sh, 0.12), c.top === 'stripes' ? stripes : sh) },
    sleeve: { frac: ['tee', 'polo', 'stripes'].includes(c.top) ? 0.5 : 0.86, mat: c.top === 'stripes' ? clothMap(stripes) : cloth(new THREE.Color(sh)) },
    legs: [{ frac: 1.0, mat: c.top === 'overalls' ? jeansMat('#6aa0d8') : plainPants(c.pants) }], shoe: { mat: matte(c.shoe), h: 0.26, len: 0.16 },
    face: { ...REF, brow: '#' + new THREE.Color(c.hair === 'bald' ? 0x6b6b6b : c.hairC).multiplyScalar(0.8).getHexString(), lashes: c.girl, blush: c.girl, mustache: c.mustache },
    acc(av) {
      const { hw, hh: H, hd } = av.dims; const hm = hairMat(c.hairC);
      if (c.hair === 'short') { hairCap(av, hm, { line: 0.18, back: 0.75, thick: 0.1 }); const q = puffCluster(hm, 0.22, 6, i, 12); q.scale.set(1.6, 0.5, 1.2); q.position.set(0, H + 0.08, 0.1); av.headPivot.add(q); }
      if (c.hair === 'bob') hairCap(av, hm, { line: 0.16, back: 1.0, thick: 0.14, sideFwd: 0.3 });
      if (c.hair === 'bun') { hairCap(av, hm, { line: 0.17, back: 0.8, thick: 0.12 }); const b = puffCluster(hm, 0.3, 7, i, 12); b.position.set(0, H + 0.3, -0.15); av.headPivot.add(b); }
      if (c.hair === 'cap') {
        hairCap(av, hm, { line: 0.3, back: 0.6, thick: 0.07, crown: false, sideFwd: 0.1 });
        const cm = matte(c.cap); const cb = H * 0.78;
        const cr = new THREE.Mesh(headGeometry(hw * 1.1, 0.58, hd * 1.1, HEAD_N, 0.28, 40, 5), cm); cr.position.y = cb + 0.29; av.headPivot.add(cr);
        const br = new THREE.Mesh(rbox(hw * 0.8, 0.07, 0.6, 0.03), cm); br.position.set(0, cb + 0.04, hd * 0.55 + 0.24); br.rotation.x = -0.1; av.headPivot.add(br);
      }
      if (c.hair === 'bald') { const r = hairCap(av, hm, { line: 0.42, back: 0.42, thick: 0.06, crown: false, sideFwd: 0.14 }); r.position.y -= H * 0.12; }
      if (c.hair === 'long') { hairCap(av, hm, { line: 0.16, back: 1.0, thick: 0.12, sideFwd: 0.22 }); const l = new THREE.Mesh(rbox(hw + 0.2, 1.0, 0.24, 0.1), hm); l.position.set(0, -0.1, -hd / 2 - 0.08); av.headPivot.add(l); }
      if (c.hair === 'curly') { hairCap(av, hm, { line: 0.17, back: 0.72, thick: 0.12 }); for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.2 + (k % 3) * 0.03, 12, 9), hm); p.position.set(Math.cos(a) * hw * 0.45, H + 0.08 + (k % 2) * 0.08, Math.sin(a) * hd * 0.42 - 0.03); av.headPivot.add(p); } }
      if (c.hair === 'pony') { hairCap(av, hm, { line: 0.17, back: 0.75, thick: 0.12 }); const p = puffCluster(hm, 0.24, 6, i, 12); p.scale.set(0.8, 1.6, 0.8); p.position.set(0, H * 0.65, -hd / 2 - 0.3); av.headPivot.add(p); }
      if (c.glasses) { const g = glasses(c.glasses, { r: 0.155, gap: 0.08, thick: 0.03, y: eyeY(av), z: frontZ(av, 0.22) + 0.06, temple: hd * 0.6 }); av.headPivot.add(g); av.glasses = g; }
    },
  };
}

// ---- seagull ----
/** blocky low-poly seagull. root = body centre. pose({ x, y, z, ry, rx, rz (degrees, yaw→pitch→roll), flap 0..1 (wingbeat
 *  phase), beak 0..1 (open), legs 0..1 (tucked → hanging down to grab), fold 0..1 (wings folded along the body, for
 *  standing), visible }). gull.standY = body-centre height above the ground when standing (legs 1). gull.carry = Group
 *  under the feet: parent a tiny Max (scale 0.12) at its origin and his shoulders sit in the gull's toes. */
function makeGull() {
  const root = new THREE.Group(); root.name = 'gull';
  const white = matte(0xf6f6f3), grey = matte(0xa9b0b9), tip = matte(0x2b2e34), yellow = matte(0xf6c21c, { roughness: 0.45 }), feet = matte(0xf3b11e, { roughness: 0.5 }), black = plastic(0x0b0b0c, { roughness: 0.15, clearcoat: 1 });
  const body = new THREE.Group(); root.add(body);
  body.add(new THREE.Mesh(rbox(0.96, 0.86, 1.8, 0.24, 4), white));
  const mantle = new THREE.Mesh(rbox(0.9, 0.1, 1.1, 0.05), grey); mantle.position.set(0, 0.4, -0.2); body.add(mantle); // grey back
  const head = new THREE.Group(); head.position.set(0, 0.55, 0.78); body.add(head);
  head.add(new THREE.Mesh(rbox(0.78, 0.76, 0.8, 0.2, 4), white));
  const beakU = new THREE.Mesh(rbox(0.32, 0.16, 0.5, 0.05), yellow); beakU.position.set(0, -0.05, 0.6); head.add(beakU);
  const hook = new THREE.Mesh(rbox(0.3, 0.12, 0.1, 0.04), yellow); hook.position.set(0, -0.1, 0.83); head.add(hook);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.36); head.add(jaw);
  const beakL = new THREE.Mesh(rbox(0.28, 0.1, 0.44, 0.04), yellow); beakL.position.set(0, 0, 0.2); jaw.add(beakL);
  const spot = new THREE.Mesh(rbox(0.1, 0.04, 0.08, 0.015), matte(0xe0342c)); spot.position.set(0, -0.045, 0.32); jaw.add(spot);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), black); e.position.set(s * 0.385, 0.08, 0.12); e.scale.x = 0.5; head.add(e);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), matte(0xffffff)); sh.position.set(s * 0.41, 0.11, 0.15); head.add(sh);
  }
  const tail = new THREE.Mesh(rbox(0.74, 0.14, 0.62, 0.05), white); tail.position.set(0, 0.16, -1.08); tail.rotation.x = -0.18; body.add(tail);
  const tailTip = new THREE.Mesh(rbox(0.7, 0.13, 0.14, 0.04), tip); tailTip.position.set(0, 0.22, -1.38); tailTip.rotation.x = -0.18; body.add(tailTip);
  const wings = {};
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.47, 0.26, 0.1); body.add(piv);
    const inner = new THREE.Mesh(rbox(1.0, 0.1, 0.92, 0.04), grey); inner.position.x = s * 0.5; piv.add(inner);
    const op = new THREE.Group(); op.position.x = s * 0.98; piv.add(op);
    const outer = new THREE.Mesh(rbox(0.72, 0.09, 0.74, 0.035), grey); outer.position.set(s * 0.36, 0, -0.08); op.add(outer);
    const wt = new THREE.Mesh(rbox(0.38, 0.085, 0.58, 0.03), tip); wt.position.set(s * 0.88, 0, -0.14); op.add(wt);
    const dot = new THREE.Mesh(rbox(0.12, 0.09, 0.12, 0.02), white); dot.position.set(s * 0.92, 0.005, -0.12); op.add(dot); // white mirror spot
    wings[s] = { piv, op };
  }
  const legs = {};
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.24, -0.36, 0.08); body.add(piv);
    const shin = new THREE.Mesh(rbox(0.1, 0.56, 0.1, 0.03), feet); shin.position.y = -0.28; piv.add(shin);
    const foot = new THREE.Group(); foot.position.y = -0.58; piv.add(foot);
    const web = new THREE.Mesh(rbox(0.24, 0.05, 0.3, 0.02), feet); web.position.set(0, 0, 0.1); foot.add(web);
    for (const t of [-1, 0, 1]) { const toe = new THREE.Mesh(rbox(0.06, 0.06, 0.2, 0.02), feet); toe.position.set(t * 0.1, 0, 0.27); toe.rotation.y = t * 0.25; foot.add(toe); }
    legs[s] = { piv, foot };
  }
  const carry = new THREE.Group(); carry.name = 'gullCarry'; carry.position.set(0, -1.17, 0.22); body.add(carry);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const gull = {
    root, body, head, jaw, wings, legs, carry, standY: 0.97,
    pose(p = {}) {
      root.visible = p.visible ?? true;
      root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
      root.rotation.set((p.rx ?? 0) * D, (p.ry ?? 0) * D, (p.rz ?? 0) * D, 'YXZ');
      const ph = (p.flap ?? 0) * Math.PI * 2, fold = p.fold ?? 0;
      const up = (Math.sin(ph) * 42 + 6) * (1 - fold) - 12 * fold, tipA = Math.sin(ph - 0.7) * 26 * (1 - fold);
      for (const s of [-1, 1]) {
        wings[s].piv.rotation.set(0, s * 84 * fold * D, s * up * D, 'XYZ');
        wings[s].op.rotation.set(0, 0, s * tipA * D);
        wings[s].piv.position.y = 0.26 - 0.08 * fold;
      }
      jaw.rotation.x = (p.beak ?? 0) * 0.62;
      head.rotation.x = -(p.beak ?? 0) * 0.15;
      const lg = p.legs ?? 0;
      for (const s of [-1, 1]) { legs[s].piv.rotation.x = (82 * (1 - lg) - 6 * lg) * D; legs[s].foot.rotation.x = (-70 * (1 - lg)) * D; }
    },
  };
  gull.pose({});
  root.visible = false;
  return gull;
}

// ---- build ----
export function buildCast2() {
  const defs = { max: maxDef(), pa: paDef(), judge: judgeDef(), tommy: tommyDef(), mayor: mayorDef(), salesman: salesmanDef() };
  for (let i = 0; i < 8; i++) defs['crowd' + (i + 1)] = crowdDef(i);
  const avatars = {};
  for (const [k, d] of Object.entries(defs)) {
    d.skinCss = '#' + new THREE.Color(d.skin).getHexString();
    const av = new Avatar(d);
    const sm = av.skinMat; sm.roughness = 0.52; sm.clearcoat = 0.18; sm.clearcoatRoughness = 0.45; // matte skin (reference)
    if (!k.startsWith('crowd')) { av.faceCanvas.width = av.faceCanvas.height = 1024; av._faceKey = ''; av.pose({}); } // crisp faces in close-ups
    av.update = (p) => { if (p.scale != null) av.root.scale.multiplyScalar(p.scale); };
    avatars[k] = av;
  }
  const gull = makeGull();
  debugHooks(avatars, gull);
  return { avatars, gull };
}

/** URL-gated helpers for the cast lab (no effect without the params) */
function debugHooks(avatars, gull) {
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  const ex = q.get('castexpr'), foc = q.get('castfocus'), ids = q.get('castids'), ry = q.get('castry'), carry = q.get('castcarry'), gp = q.get('castgull');
  if (!ex && !foc && !ids && !ry && !carry && !gp) return;
  const LAB = ['max', 'pa', 'judge', 'tommy', 'mayor', 'salesman', 'crowd1', 'crowd2', 'crowd3', 'crowd4'];
  const exprs = ex ? ex.split(',') : null, focus = foc ? foc.split(',') : null, swap = ids ? ids.split(',') : null;
  const orig = {}; for (const [k, av] of Object.entries(avatars)) orig[k] = av.pose.bind(av);
  const adjust = (k, p, slot) => {
    p = { ...p };
    if (exprs) p.face = { ...(p.face || {}), expr: exprs[slot % exprs.length] };
    if (ry) p.ry = (p.ry ?? 0) + +ry;
    return p;
  };
  for (const [k, av] of Object.entries(avatars)) {
    av.pose = (p) => {
      const slot = LAB.indexOf(k);
      if (focus && slot >= 0 && k === LAB[0]) focus.forEach((f, j) => orig[f](adjust(f, { ...p, x: j === 0 ? -6.4 : 6.4, z: 30, visible: true }, j)));
      if (focus) { if (!focus.includes(k)) orig[k]({ ...p, visible: false }); return; }
      if (swap && slot >= 0) { if (!swap.includes(k)) orig[k]({ ...p, visible: false }); if (swap[slot]) orig[swap[slot]](adjust(swap[slot], p, slot)); return; }
      orig[k](adjust(k, p, Math.max(0, slot)));
      if (carry && k === 'max') { gull.carry.add(av.root); av.root.position.set(0, 0, 0); av.root.rotation.set(0, 0, 0); av.root.scale.setScalar(0.12); av.root.visible = true; }
    };
  }
  if (gp || carry) {
    const [f, l, b, fo, r] = (gp || '').split(',').map((v) => (v === '' || v == null ? null : +v));
    const og = gull.pose;
    gull.pose = (p) => og({ ...p, ...(f != null ? { flap: f } : {}), legs: l ?? (carry ? 1 : p.legs), ...(b != null ? { beak: b } : {}), ...(fo != null ? { fold: fo } : {}), ...(r != null ? { ry: r } : {}) });
  }
}
