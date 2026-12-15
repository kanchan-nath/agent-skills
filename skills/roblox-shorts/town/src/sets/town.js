// The town of "One Small Lie": one outdoor scene with the whole town (sheets/town.jpg, look: bright pastel
// daylight, soft shadows, matte plastic, simple low-poly Roblox houses). Units: studs, ground y = 0, camera side is +Z.
//   Town square (x -45..45, z -65..55): GIANT PUMPKIN FAIR around the origin, town hall on its north edge (z -64..-42).
//   School block x 50..110 z 0..60 (faces +Z), park x 50..110 z 60..120, Max's house x 110..170 z 0..60 (backyard faces
//   +Z, the street run is the sidewalk along its south edge), car lot x -110..-50 z 0..60. Houses fill every other block.
// Repeated things (houses, windows, trees, pickets, cars, pies, flags, grass tufts) are InstancedMesh; one-off solid
// colour parts are merged into a few vertex-coloured meshes. Deterministic (hash()).
import * as THREE from 'three';
import { rbox } from '../chars/avatar.js';
import { canvas, tex, woodPlanks } from '../core/tex.js';
import { hash } from '../core/util.js';

const R = (i) => hash(i * 7.913 + 0.37);
const pick = (arr, i) => arr[Math.floor(R(i) * arr.length) % arr.length];
const FONT = (px) => `${px}px "Lilita One", "Arial Black", Arial, sans-serif`;

// ---------------------------------------------------------------- geometry helpers
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function M(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
}
/** box whose UVs are in world units / unit (textures tile at the same size on every face) */
function uvBox(w, h, d, unit = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / unit, uv.getY(i) * dims[f][1] / unit); }
  return g;
}
function fromTris(P) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length * 2).fill(0), 2));
  g.computeVertexNormals(); return g;
}
/** merges many (geometry, matrix, colour) into one vertex-coloured BufferGeometry */
class Merge {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.n = 0; }
  add(geo, m, color = 0xffffff) {
    const p = geo.attributes.position, nr = geo.attributes.normal, uv = geo.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(color), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nr, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
      if (uv) this.uv.push(uv.getX(i), uv.getY(i)); else this.uv.push(0, 0);
      this.col.push(c.r, c.g, c.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(geo.index.getX(i) + this.n);
    else for (let i = 0; i < p.count; i++) this.idx.push(i + this.n);
    this.n += p.count; return this;
  }
  geo(keepColor = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (keepColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// ---------------------------------------------------------------- canvas textures
function grassTex() {
  const s = 512, c = canvas(s, s), x = c.getContext('2d');
  x.fillStyle = '#62b043'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 2200; i++) {
    const l = 38 + R(i) * 16, a = 0.10 + R(i + 9) * 0.18;
    x.fillStyle = `hsla(${96 + R(i + 3) * 18}, 52%, ${l}%, ${a})`;
    x.fillRect(R(i + 1) * s, R(i + 2) * s, 2 + R(i + 4) * 3, 4 + R(i + 5) * 7);
  }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,200,${0.03 + R(i + 77) * 0.04})`; x.beginPath(); x.arc(R(i + 70) * s, R(i + 71) * s, 20 + R(i + 72) * 50, 0, 7); x.fill(); }
  return c;
}
function roadTex() { // u across the road (0..1 = 10 studs), v along it (1 = 10 studs)
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#5d6370'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const v = 80 + R(i + 300) * 30; x.fillStyle = `rgba(${v},${v + 4},${v + 14},0.35)`; x.fillRect(R(i + 301) * 256, R(i + 302) * 256, 2, 2); }
  x.fillStyle = '#f4f1e6'; x.fillRect(124, 30, 8, 110); // centre dash
  x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(8, 0, 4, 256); x.fillRect(244, 0, 4, 256); // edge lines
  return c;
}
function stoneTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#d4d6da'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(90,95,110,0.22)'; x.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.stroke(); }
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(120,120,130,${R(i + 900) * 0.1})`; x.fillRect(R(i + 901) * 256, R(i + 902) * 256, 3, 3); }
  return c;
}
function brickTex() {
  const c = canvas(512, 512), x = c.getContext('2d');
  x.fillStyle = '#e9d9cc'; x.fillRect(0, 0, 512, 512);
  const rows = 16, bh = 512 / rows, bw = 512 / 6;
  for (let r = 0; r < rows; r++) for (let k = -1; k < 7; k++) {
    const off = r % 2 ? bw / 2 : 0, v = R(r * 31 + k);
    x.fillStyle = `rgb(${178 + v * 30},${74 + v * 18},${58 + v * 12})`;
    x.fillRect(k * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
  }
  return c;
}
function sidingTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, i * 32, 0, i * 32 + 32); g.addColorStop(0, 'rgba(0,0,0,0.0)'); g.addColorStop(0.82, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.20)'); x.fillStyle = g; x.fillRect(0, i * 32, 256, 32); }
  return c;
}
function gingham() {
  const s = 256, c = canvas(s, s), x = c.getContext('2d'), n = 4, cw = s / n;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
  x.fillStyle = 'rgba(214,30,40,0.62)';
  for (let i = 0; i < n; i += 2) { x.fillRect(i * cw, 0, cw, s); x.fillRect(0, i * cw, s, cw); }
  return c;
}
function stripes(a, b, n = 8, w = 512, h = 64) {
  const c = canvas(w, h), x = c.getContext('2d');
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * w / n, 0, w / n + 1, h); }
  return c;
}
function windowTex() {
  const c = canvas(128, 160), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 160);
  const g = x.createLinearGradient(0, 14, 0, 146); g.addColorStop(0, '#d9efff'); g.addColorStop(1, '#8cc4ea');
  x.fillStyle = g; x.fillRect(14, 14, 100, 132);
  x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(22, 140); x.lineTo(60, 20); x.lineTo(78, 20); x.lineTo(40, 140); x.fill();
  x.fillStyle = '#ffffff'; x.fillRect(59, 14, 10, 132); x.fillRect(14, 74, 100, 10);
  return c;
}
function doorTex() {
  const c = canvas(128, 256), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 256);
  x.fillStyle = '#e6e6e6'; x.fillRect(10, 10, 108, 246);
  x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = 4;
  x.strokeRect(24, 30, 80, 80); x.strokeRect(24, 130, 80, 100);
  x.fillStyle = '#c9a34a'; x.beginPath(); x.arc(100, 140, 7, 0, 7); x.fill();
  return c;
}
function dirtTex() {
  const s = 512, c = canvas(s, s), x = c.getContext('2d');
  x.fillStyle = '#7a5134'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 1400; i++) { const l = 22 + R(i + 1200) * 22; x.fillStyle = `hsla(26, 40%, ${l}%, ${0.25 + R(i + 1201) * 0.4})`; x.beginPath(); x.arc(R(i + 1202) * s, R(i + 1203) * s, 1.5 + R(i + 1204) * 6, 0, 7); x.fill(); }
  return c;
}
function hayTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#e2c066'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { x.strokeStyle = `rgba(${150 + R(i) * 80},${110 + R(i + 1) * 60},40,${0.25 + R(i + 2) * 0.4})`; x.lineWidth = 1 + R(i + 3) * 2; const px = R(i + 4) * 256, py = R(i + 5) * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 18 + R(i + 6) * 20, py + (R(i + 7) - 0.5) * 6); x.stroke(); }
  x.fillStyle = 'rgba(120,80,30,0.35)'; x.fillRect(0, 60, 256, 6); x.fillRect(0, 190, 256, 6);
  return c;
}
function lotTex() { // car lot asphalt with parking lines, mapped over x -102..-58, z 8..52 (canvas y = z - 8)
  const s = 1024, c = canvas(s, s), x = c.getContext('2d'), k = s / 44;
  x.fillStyle = '#626a77'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) { const v = 85 + R(i + 2000) * 30; x.fillStyle = `rgba(${v},${v + 4},${v + 12},0.4)`; x.fillRect(R(i + 2001) * s, R(i + 2002) * s, 2, 2); }
  x.fillStyle = '#f2f2ee';
  for (const zr of [[9.5, 19.5], [20.5, 30.5]]) for (let i = 0; i <= 7; i++) { const lx = (i * 6 + 1) * k; x.fillRect(lx - 3, zr[0] * k, 6, (zr[1] - zr[0]) * k); }
  x.fillRect(1 * k, 30.6 * k, 42 * k, 5); // stop line
  x.fillStyle = 'rgba(255,255,255,0.85)';
  for (const ax of [10, 30]) { const cx = ax * k, cy = 37 * k; x.beginPath(); x.moveTo(cx + 60, cy - 14); x.lineTo(cx - 20, cy - 14); x.lineTo(cx - 20, cy - 34); x.lineTo(cx - 64, cy); x.lineTo(cx - 20, cy + 34); x.lineTo(cx - 20, cy + 14); x.lineTo(cx + 60, cy + 14); x.fill(); }
  return c;
}
function sandTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#ead7a4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(150,120,70,${R(i + 3000) * 0.2})`; x.fillRect(R(i + 3001) * 256, R(i + 3002) * 256, 2, 2); }
  return c;
}
function signTex(w, h, bg, fg, text, px, opts = {}) {
  const c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (opts.border) { x.strokeStyle = opts.border; x.lineWidth = opts.bw || 14; x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth); }
  x.font = FONT(px); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = fg; x.fillText(text, w / 2, h / 2 + px * 0.06, w * 0.92);
  return c;
}
function drawPumpkin(x, cx, cy, r) {
  x.fillStyle = '#e8731c';
  for (const [dx, sx] of [[-0.45, 0.55], [0.45, 0.55], [0, 0.62]]) { x.beginPath(); x.ellipse(cx + dx * r, cy, r * sx, r * 0.82, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(150,60,10,0.6)'; x.lineWidth = r * 0.07;
  for (const dx of [-0.32, 0.32]) { x.beginPath(); x.ellipse(cx + dx * r, cy, r * 0.25, r * 0.78, 0, 0, 7); x.stroke(); }
  x.fillStyle = '#3f8a2c'; x.fillRect(cx - r * 0.09, cy - r * 1.12, r * 0.18, r * 0.36);
  x.beginPath(); x.ellipse(cx + r * 0.28, cy - r * 0.9, r * 0.28, r * 0.12, -0.4, 0, 7); x.fill();
}
function bannerTex() {
  const w = 2048, h = 360, c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#e8731c'; x.lineWidth = 16; x.strokeRect(16, 16, w - 32, h - 32);
  x.strokeStyle = '#f6c48d'; x.lineWidth = 5; x.strokeRect(40, 40, w - 80, h - 80);
  drawPumpkin(x, 170, 190, 95); drawPumpkin(x, w - 170, 190, 95);
  x.font = FONT(205); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#8a3a08'; x.strokeText('GIANT PUMPKIN FAIR', w / 2, h / 2 + 12, w - 460);
  x.fillStyle = '#f08a24'; x.fillText('GIANT PUMPKIN FAIR', w / 2, h / 2 + 12, w - 460);
  return c;
}
function fanTex() { // patriotic half-disc bunting: blue centre, red/white pleats (hangs from the top edge)
  const w = 512, h = 256, c = canvas(w, h), x = c.getContext('2d');
  const cx = w / 2, cy = 0, n = 14;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#d8343a'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 250, (i / n) * Math.PI, ((i + 1) / n) * Math.PI); x.closePath(); x.fill(); }
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, 120, 0, Math.PI); x.fill();
  x.fillStyle = '#2c56b8'; x.beginPath(); x.arc(cx, cy, 108, 0, Math.PI); x.fill();
  x.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI; x.beginPath(); x.arc(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, 9, 0, 7); x.fill(); }
  return c;
}
function clockTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
  x.strokeStyle = '#2b2f38'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  x.fillStyle = '#2b2f38'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillRect(128 + Math.cos(a) * 92 - 5, 128 + Math.sin(a) * 92 - 5, 10, 10); }
  x.lineCap = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.stroke();
  x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(178, 150); x.stroke();
  return c;
}
function sealTex() {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#d4a632'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
  x.strokeStyle = '#a77b17'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke();
  x.fillStyle = '#f1cf6b'; x.font = FONT(110); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 128, 132);
  return c;
}
/** MISSING poster: drawn boy with messy black hair, green hoodie, braces smile */
function posterTex() {
  const w = 768, h = 1024, c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = '#f8f5ec'; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, 700); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,100,60,0.18)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#16181d'; x.font = FONT(168); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillText('MISSING', w / 2, 178, w - 60);
  const px = 154, py = 214, pw = 460, ph = 460, cx = w / 2;
  x.fillStyle = '#2b2f38'; x.fillRect(px - 8, py - 8, pw + 16, ph + 16);
  const bg = x.createLinearGradient(0, py, 0, py + ph); bg.addColorStop(0, '#bfe0f7'); bg.addColorStop(1, '#e7f3fb'); x.fillStyle = bg; x.fillRect(px, py, pw, ph);
  x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip();
  // hoodie
  x.fillStyle = '#3ea04e'; x.beginPath(); x.moveTo(cx - 200, py + ph); x.lineTo(cx - 190, py + 380); x.quadraticCurveTo(cx - 180, py + 330, cx - 110, py + 325); x.lineTo(cx + 110, py + 325); x.quadraticCurveTo(cx + 180, py + 330, cx + 190, py + 380); x.lineTo(cx + 200, py + ph); x.fill();
  x.fillStyle = '#2f8540'; x.beginPath(); x.moveTo(cx - 95, py + 325); x.quadraticCurveTo(cx, py + 395, cx + 95, py + 325); x.lineTo(cx + 70, py + 325); x.quadraticCurveTo(cx, py + 368, cx - 70, py + 325); x.fill();
  x.strokeStyle = '#e9efe9'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 24, py + 360); x.lineTo(cx - 30, py + 420); x.moveTo(cx + 24, py + 360); x.lineTo(cx + 30, py + 420); x.stroke();
  x.fillStyle = '#2f8540'; x.fillRect(cx - 60, py + 420, 120, 40);
  // head (rounded square, Roblox style)
  const hx = cx - 92, hy = py + 120, hs = 184;
  x.fillStyle = '#e8b994'; x.fillRect(cx - 34, hy + hs + 4, 68, 24);
  x.fillStyle = '#f1c9a3'; x.beginPath(); x.roundRect(hx, hy, hs, hs + 10, 40); x.fill();
  // messy spiky black hair
  x.fillStyle = '#17181c'; x.beginPath(); x.moveTo(hx - 14, hy + 70);
  for (const [dx, dy] of [[-10, 10], [10, -34], [34, 2], [56, -46], [80, -4], [104, -50], [128, -6], [150, -40], [168, 4], [196, -18], [200, 40], [198, 74]]) x.lineTo(hx + dx, hy + dy);
  x.lineTo(hx + 170, hy + 46); x.lineTo(hx + 140, hy + 62); x.lineTo(hx + 118, hy + 40); x.lineTo(hx + 92, hy + 64); x.lineTo(hx + 64, hy + 42); x.lineTo(hx + 40, hy + 66); x.lineTo(hx + 16, hy + 50); x.lineTo(hx + 4, hy + 96); x.closePath(); x.fill();
  // eyes: white, black outline, black pupils, shine; thick brows
  for (const ex of [cx - 42, cx + 42]) {
    x.fillStyle = '#ffffff'; x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.ellipse(ex, hy + 104, 22, 27, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#111'; x.beginPath(); x.ellipse(ex + 3, hy + 108, 11, 14, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 7, hy + 101, 4, 0, 7); x.fill();
    x.fillStyle = '#17181c'; x.fillRect(ex - 24, hy + 66, 48, 9);
  }
  // braces smile
  x.fillStyle = '#7a2a2a'; x.beginPath(); x.moveTo(cx - 52, hy + 146); x.quadraticCurveTo(cx, hy + 206, cx + 52, hy + 146); x.closePath(); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx - 48, hy + 148); x.quadraticCurveTo(cx, hy + 178, cx + 48, hy + 148); x.closePath(); x.fill();
  x.strokeStyle = '#8e97a6'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 44, hy + 154); x.quadraticCurveTo(cx, hy + 170, cx + 44, hy + 154); x.stroke();
  x.fillStyle = '#9aa3b2'; for (let i = -3; i <= 3; i++) x.fillRect(cx + i * 13 - 3, hy + 154 + (9 - i * i) * 0.75, 7, 7);
  x.restore();
  x.fillStyle = '#16181d'; x.font = FONT(140); x.fillText('TOMMY', w / 2, 830, w - 80);
  x.font = FONT(58); x.fillStyle = '#c02a2a'; x.fillText('LAST SEEN:', w / 2, 905);
  x.fillStyle = '#16181d'; x.fillText('DOING HOMEWORK', w / 2, 968, w - 80);
  x.fillStyle = 'rgba(236,226,190,0.85)'; // tape
  for (const [tx, ty, a] of [[60, 30, -0.6], [w - 60, 30, 0.6], [60, h - 30, 0.6], [w - 60, h - 30, -0.6]]) { x.save(); x.translate(tx, ty); x.rotate(a); x.fillRect(-70, -22, 140, 44); x.restore(); }
  return c;
}

// ---------------------------------------------------------------- reusable geometries
function prismGeo() { // gable fill: ridge along X, base y 0 spanning x,z -0.5..0.5, peak y 1
  return fromTris([[-.5, 0, .5], [.5, 0, .5], [.5, 1, 0], [-.5, 0, .5], [.5, 1, 0], [-.5, 1, 0], [.5, 0, -.5], [-.5, 0, -.5], [-.5, 1, 0], [.5, 0, -.5], [-.5, 1, 0], [.5, 1, 0], [.5, 0, .5], [.5, 0, -.5], [.5, 1, 0], [-.5, 0, -.5], [-.5, 0, .5], [-.5, 1, 0], [-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5]]);
}
function roofShellGeo(t = 0.08) { // two thick slopes, open gable ends
  const q = (a, b, c, d) => [a, b, c, a, c, d], dn = (p) => [p[0], p[1] - t, p[2]];
  const A = [-.5, 0, .5], B = [.5, 0, .5], R1 = [.5, 1, 0], R0 = [-.5, 1, 0], C = [.5, 0, -.5], D = [-.5, 0, -.5];
  return fromTris([...q(A, B, R1, R0), ...q(C, D, R0, R1), ...q(dn(B), dn(A), dn(R0), dn(R1)), ...q(dn(D), dn(C), dn(R1), dn(R0)),
    ...q(dn(A), dn(B), B, A), ...q(dn(C), dn(D), D, C), ...q(dn(B), dn(R1), R1, B), ...q(dn(R1), dn(C), C, R1), ...q(dn(R0), dn(A), A, R0), ...q(dn(D), dn(R0), R0, D)]);
}
function canopyGeo() {
  const m = new Merge(), s = new THREE.SphereGeometry(1, 12, 9);
  m.add(s, M(0, 0, 0, 0, 1.15, 1.0, 1.15)); m.add(s, M(0.75, -0.35, 0.3, 0, 0.8, 0.72, 0.8)); m.add(s, M(-0.6, -0.3, -0.45, 0, 0.85, 0.75, 0.85)); m.add(s, M(-0.2, 0.55, 0.35, 0, 0.75, 0.7, 0.75));
  return m.geo(false);
}
function pumpkinGeo() {
  const m = new Merge(), s = new THREE.SphereGeometry(0.6, 24, 14), p = s.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), f = 0.9 + 0.1 * Math.abs(Math.cos(a * 4)); p.setXYZ(i, v.x * f, v.y * 0.78, v.z * f); }
  s.computeVertexNormals();
  m.add(s, M(0, 0.47, 0), 0xf07f1e);
  m.add(new THREE.CylinderGeometry(0.06, 0.09, 0.32, 8), M(0.02, 1.02, 0, 0, 1, 1, 1, 0, 0.25), 0x5c7a2a);
  return m.geo();
}
function pieGeo() { // plate (blue) + crust + filling; filling top at y 0.35, plate diameter 2.4
  const m = new Merge();
  const prof = [[0, 0], [0.86, 0], [0.92, 0.04], [1.12, 0.13], [1.2, 0.15], [1.17, 0.18], [1.08, 0.165], [0.9, 0.09], [0, 0.09]].map(([a, b]) => new THREE.Vector2(a, b));
  m.add(new THREE.LatheGeometry(prof, 40), M(0, 0, 0), 0x3d7fd6);
  m.add(new THREE.CylinderGeometry(0.93, 0.8, 0.25, 32), M(0, 0.215, 0), 0xd99a4e);
  m.add(new THREE.CylinderGeometry(0.82, 0.82, 0.04, 32), M(0, 0.33, 0), 0xe5762a);
  const tor = new THREE.TorusGeometry(0.86, 0.09, 8, 36), tp = tor.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < tp.count; i++) { v.fromBufferAttribute(tp, i); const a = Math.atan2(v.y, v.x), k = 1 + 0.05 * Math.sin(a * 22); tp.setXYZ(i, v.x * k, v.y * k, v.z * (1 + 0.25 * Math.sin(a * 22))); }
  tor.computeVertexNormals();
  m.add(tor, M(0, 0.34, 0, 0, 1, 1, 1, Math.PI / 2), 0xe0a45a);
  return m.geo();
}
function flagGeo() { return fromTris([[-0.42, 0, 0], [0.42, 0, 0], [0, -0.95, 0]]); }
function tuftGeo() {
  const P = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, dx = Math.cos(a), dz = Math.sin(a), bw = 0.03, lean = 0.08;
    P.push([-dz * bw, 0, dx * bw], [dz * bw, 0, -dx * bw], [dx * lean, 0.3 + 0.08 * (i % 2), dz * lean]); }
  return fromTris(P);
}
function leafGeo() { // lobed pumpkin leaf ~1.1 across lying flat (XZ), stem end at origin, extends toward -Z
  const sh = new THREE.Shape(); const n = 6;
  sh.moveTo(0, 0);
  for (let i = 0; i <= n; i++) { const a = Math.PI * (-0.1 + 1.2 * i / n), r = 0.5 + 0.09 * (i % 2); sh.lineTo(Math.cos(a) * r, 0.5 + Math.sin(a) * r * 0.9); }
  sh.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.1 * Math.sin(Math.min(1, -z / 1.0) * Math.PI) - 0.06 * x * x); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- the town
export function buildTown(renderer) {
  const scene = new THREE.Scene();
  const SKY_TOP = new THREE.Color(0x3f8fe0), SKY_MID = new THREE.Color(0x77b6ef), SKY_HOR = new THREE.Color(0xd2e8f8);
  scene.background = SKY_HOR.clone();
  scene.fog = new THREE.Fog(0xcfe4f4, 150, 560);
  const L = new THREE.Vector3(0.42, 0.8, 0.5).normalize(); // toward the sun: high, front-right (camera side is lit)

  // environment: outdoor gradient (sky, bright sun, green ground) for soft plastic speculars
  {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
    const sg = new THREE.SphereGeometry(50, 32, 16), p = sg.attributes.position, col = [];
    const g0 = new THREE.Color(0x5f9a48), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; if (y >= 0) c.copy(SKY_HOR).lerp(SKY_TOP, Math.min(1, y * 1.4)); else c.copy(SKY_HOR).lerp(g0, Math.min(1, -y * 4)); col.push(c.r, c.g, c.b); }
    sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sb = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.5, 7.5) })); sb.position.copy(L).multiplyScalar(40); es.add(sb);
    scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.55;
  }

  // ---- lights ----
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x93b874, 1.05); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.7); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0002; sun.shadow.radius = 2.5; sun.shadow.intensity = 0.85;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xbcd6ff, 0.55); scene.add(fill); scene.add(fill.target);

  // ---- materials ----
  const std = (color, rough = 0.62, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const mVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const mVC2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const mInst = std(0xffffff, 0.62);
  const mInst2 = std(0xffffff, 0.62, { side: THREE.DoubleSide });
  const grassT = tex(grassTex(), { repeat: [1600 / 9, 1600 / 9] });
  const mGrass = std(0xffffff, 0.95, { map: grassT });
  const mRoad = std(0xffffff, 0.9, { map: tex(roadTex()), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mWalk = std(0xffffff, 0.85, { map: tex(stoneTex()) });
  const mBrick = std(0xffffff, 0.8, { map: tex(brickTex()) });
  const mSiding = std(0x6f9fe6, 0.65, { map: tex(sidingTex()) });
  const mWin = std(0xffffff, 0.35, { map: tex(windowTex()) });
  const mDoor = std(0xffffff, 0.55, { map: tex(doorTex()) });
  const mGing = std(0xffffff, 0.75, { map: tex(gingham()) });
  const mTent = std(0xffffff, 0.7, { map: tex(stripes('#ff8a2a', '#fffaf2', 12)), side: THREE.DoubleSide });
  const mHay = std(0xffffff, 0.9, { map: tex(hayTex()) });
  const mDirt = std(0xffffff, 0.95, { map: tex(dirtTex()) });
  const mWood = std(0xffffff, 0.6, { map: tex(woodPlanks(512)) });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x4fb2e6, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const flat = (mat) => { mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -3; return mat; };

  const add = (obj, cast = true, recv = true) => { obj.castShadow = cast; obj.receiveShadow = recv; scene.add(obj); return obj; };
  const inst = (geo, mat, items, cast = true, recv = true) => {
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => { im.setMatrixAt(i, it.m); if (it.c != null) im.setColorAt(i, new THREE.Color(it.c)); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); return add(im, cast, recv);
  };
  const S = new Merge(); // solid vertex-coloured static parts
  const S2 = new Merge(); // double-sided (thin/custom) parts
  const box = (w, h, d, x, y, z, c, ry = 0) => S.add(new THREE.BoxGeometry(w, h, d), M(x, y, z, ry), c);
  const cyl = (r0, r1, h, x, y, z, c, seg = 12) => S.add(new THREE.CylinderGeometry(r0, r1, h, seg), M(x, y, z), c);
  const sph = (r, x, y, z, c) => S.add(new THREE.SphereGeometry(r, 14, 10), M(x, y, z), c);
  const brick = new Merge(), stone = new Merge(), siding = new Merge(), wood = new Merge();

  // instance lists
  const L_body = [], L_gable = [], L_roof = [], L_flat = [], L_win = [], L_door = [], L_trunk = [], L_canopy = [], L_bush = [], L_lamp = [];
  const L_carBody = [], L_carGlass = [], L_carWheel = [], L_pie = [], L_pumpkin = [], L_hay = [], L_flag = [], L_picket = [], L_tuft = [], L_leaf = [], L_bench = [];
  const WALLS = [0xf4b9c9, 0xb9d9f6, 0xcbbcf0, 0xf7e3a4, 0xbfe8c9, 0xf6caa3, 0xfafafa, 0xd5dbe6, 0x9fc6f6, 0xf3aaa3, 0xe8d0f2, 0xc7eef0];
  const ROOFS = [0xd2504a, 0x4b78c9, 0x5f6672, 0x8c5a3d, 0x34558f, 0xc0463c, 0x7a5fa8];
  const LEAVES = [0x4f9e3a, 0x5aab3f, 0x468f35, 0x63b346, 0x3f8a3a];
  const tree = (x, z, s = 1, k = 0) => {
    const h = (2.6 + R(k + 11) * 1.4) * s;
    L_trunk.push({ m: M(x, h / 2, z, 0, s, h, s), c: 0x8a5a3a });
    const cs = (2.6 + R(k + 12) * 1.2) * s;
    L_canopy.push({ m: M(x, h + cs * 0.75, z, R(k + 13) * 6.28, cs, cs * (0.9 + R(k + 14) * 0.25), cs), c: pick(LEAVES, k + 15) });
  };
  const bush = (x, z, s = 1, k = 0) => L_bush.push({ m: M(x, 0.45 * s, z, R(k) * 6, 1.25 * s, 0.95 * s, 1.1 * s), c: pick([0x3f8f35, 0x4a9a3a, 0x3a8231], k + 1) });
  const win = (x, y, z, ry, w = 2.6, h = 3.2) => L_win.push({ m: M(x, y, z, ry, w, h, 1) });
  const door = (x, y, z, ry, c, w = 3, h = 6.6) => L_door.push({ m: M(x, y + h / 2, z, ry, w, h, 1), c });

  // ================================================================ ground, roads, sidewalks
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), mGrass); ground.rotation.x = -Math.PI / 2; ground.position.set(30, 0, 25);
  add(ground, false, true);
  const XR = [-290, -230, -170, -110, -50, 50, 110, 170, 230, 290, 350];
  const ZR = [-250, -190, -130, -70, 0, 60, 120, 180, 240, 300];
  const SQ = [-50, 50, -70, 60];
  const inSq = (x, z) => x > SQ[0] && x < SQ[1] && z > SQ[2] && z < SQ[3];
  const roadPos = [], roadUv = [], roadIdx = [];
  const quad = (x0, z0, x1, z1, dir) => {
    const n = roadPos.length / 3, y = 0.02;
    roadPos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    if (dir === 'x') roadUv.push(0, x0 / 10, 0, x1 / 10, 1, x1 / 10, 1, x0 / 10);
    else if (dir === 'z') roadUv.push(0, z0 / 10, 1, z0 / 10, 1, z1 / 10, 0, z1 / 10);
    else roadUv.push(0.2, 0.02, 0.21, 0.02, 0.21, 0.03, 0.2, 0.03); // plain asphalt (intersection)
    roadIdx.push(n, n + 3, n + 2, n, n + 2, n + 1);
  };
  const segs = [];
  for (const X of XR) for (let j = 0; j < ZR.length - 1; j++) { const z0 = ZR[j] + 5, z1 = ZR[j + 1] - 5; if (inSq(X, (z0 + z1) / 2)) continue; quad(X - 5, z0, X + 5, z1, 'z'); segs.push([X, (z0 + z1) / 2, 'z']); }
  for (const Z of ZR) for (let i = 0; i < XR.length - 1; i++) { const x0 = XR[i] + 5, x1 = XR[i + 1] - 5; if (inSq((x0 + x1) / 2, Z)) continue; quad(x0, Z - 5, x1, Z + 5, 'x'); segs.push([(x0 + x1) / 2, Z, 'x']); }
  for (const X of XR) for (const Z of ZR) quad(X - 5, Z - 5, X + 5, Z + 5, null);
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(roadPos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(roadIdx);
    add(new THREE.Mesh(g, mRoad), false, true);
  }
  const cells = [];
  for (let i = 0; i < XR.length - 1; i++) for (let j = 0; j < ZR.length - 1; j++) {
    const c = [XR[i], XR[i + 1], ZR[j], ZR[j + 1]];
    if (inSq((c[0] + c[1]) / 2, (c[2] + c[3]) / 2)) continue; cells.push(c);
  }
  cells.push([...SQ]);
  const walkFrame = (x0, x1, z0, z1) => { // sidewalk ring, 3 wide, 0.3 high
    const h = 0.3, y = h / 2, w = x1 - x0, d = z1 - z0;
    stone.add(uvBox(w, h, 3, 4), M((x0 + x1) / 2, y, z0 + 1.5));
    stone.add(uvBox(w, h, 3, 4), M((x0 + x1) / 2, y, z1 - 1.5));
    stone.add(uvBox(3, h, d - 6, 4), M(x0 + 1.5, y, (z0 + z1) / 2));
    stone.add(uvBox(3, h, d - 6, 4), M(x1 - 1.5, y, (z0 + z1) / 2));
  };
  for (const c of cells) walkFrame(c[0] + 5, c[1] - 5, c[2] + 5, c[3] - 5);

  // ================================================================ generic houses
  const SPECIAL = [[50, 110, 0, 60], [50, 110, 60, 120], [110, 170, 0, 60], [-110, -50, 0, 60], SQ];
  const isSpecial = (c) => SPECIAL.some((s) => s[0] === c[0] && s[1] === c[1] && s[2] === c[2] && s[3] === c[3]);
  const TOWERS = new Set(['-170,-190', '-110,-190', '50,-190', '110,-190', '170,-130', '-230,-130', '230,-190', '-50,-250', '50,-250']);
  let hk = 1;
  const house = (cx, cz, face, w, d, h, k) => { // face +1: front faces +Z, -1: faces -Z
    const wall = pick(WALLS, k), roof = pick(ROOFS, k + 1), ry = face > 0 ? 0 : Math.PI;
    L_body.push({ m: M(cx, h / 2, cz, 0, w, h, d), c: wall });
    if (R(k + 2) < 0.78) { const rh = 3.6 + R(k + 3) * 1.6; L_gable.push({ m: M(cx, h, cz, 0, w, rh, d), c: wall }); L_roof.push({ m: M(cx, h - 0.15, cz, 0, w + 0.8, rh + 0.3, d + 1.3), c: roof }); }
    else L_flat.push({ m: M(cx, h + 0.3, cz, 0, w + 0.5, 0.6, d + 0.5), c: roof });
    const fz = cz + face * (d / 2 + 0.08), bz = cz - face * (d / 2 + 0.08), st = h > 10 ? 2 : 1;
    const ds = R(k + 4) < 0.5 ? -1 : 1, dx = ds * w * 0.12;
    door(cx + dx, 0, fz, ry, pick([0xffffff, 0xd2504a, 0x3f6fc4, 0x3f9a5a, 0xf2c14e], k + 5), 2.8, 5.8);
    for (let s = 0; s < st; s++) {
      const y = 4.3 + s * 7;
      win(cx - ds * w * 0.3, y, fz, ry);
      if (s > 0) win(cx + dx, y, fz, ry);
      else if (w > 11) win(cx + ds * w * 0.38, y, fz, ry, 2.0, 3.0);
      win(cx - w * 0.25, y, bz, ry + Math.PI); win(cx + w * 0.25, y, bz, ry + Math.PI);
      win(cx + w / 2 + 0.08, y, cz, Math.PI / 2); win(cx - w / 2 - 0.08, y, cz, -Math.PI / 2);
    }
    stone.add(uvBox(1.8, 0.1, 4.2, 4), M(cx + dx, 0.05, fz + face * 2.1)); // front path
    bush(cx - w / 2 + 0.8, fz + face * 1.0, 0.9, k + 6); bush(cx + w / 2 - 0.8, fz + face * 1.0, 0.9, k + 7);
  };
  for (const c of cells) {
    if (isSpecial(c)) continue;
    const [X0, X1, Z0, Z1] = c, key = `${X0},${Z0}`;
    if (TOWERS.has(key)) { // pastel tower blocks (skyline)
      const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, k = hk++ * 17;
      const h = 40 + R(k) * 45, w = 20 + R(k + 1) * 8;
      L_body.push({ m: M(cx, h / 2, cz, 0, w, h, w), c: pick([0xc9b8f2, 0xbfe8d2, 0xf2f2f2, 0xb7d6f5, 0xf7d9e3], k + 2) });
      L_flat.push({ m: M(cx, h + 0.4, cz, 0, w + 0.6, 0.8, w + 0.6), c: 0xe3e6ec });
      for (let f = 0; f < Math.floor(h / 7); f++) for (const [ox, oz, r] of [[0, w / 2 + 0.08, 0], [w / 2 + 0.08, 0, Math.PI / 2], [-w / 2 - 0.08, 0, -Math.PI / 2], [0, -w / 2 - 0.08, Math.PI]]) for (let q = -1; q <= 1; q++) {
        const along = q * w * 0.3, ax = r === 0 || r === Math.PI; win(cx + ox + (ax ? along : 0), 5 + f * 7, cz + oz + (ax ? 0 : along), r, 3.2, 4.2);
      }
      for (let t = 0; t < 4; t++) tree(cx + (t % 2 ? 1 : -1) * (w / 2 + 6), cz + (t < 2 ? -1 : 1) * (w / 2 + 6), 1, k + t * 5);
      continue;
    }
    const ix0 = X0 + 8, ix1 = X1 - 8, n = Math.max(2, Math.floor((ix1 - ix0) / 14.5)), lw = (ix1 - ix0) / n;
    for (const face of [-1, 1]) for (let i = 0; i < n; i++) {
      const k = hk++ * 13;
      if (R(k + 9) < 0.06) { tree(ix0 + lw * (i + 0.5), face < 0 ? Z0 + 18 : Z1 - 18, 1.1, k); continue; } // empty lot
      const w = Math.min(lw - 3, 9.5 + R(k) * 3), d = 8.5 + R(k + 1) * 2.5, h = R(k + 2) < 0.3 ? 15 : 8.2 + R(k + 3) * 0.8;
      const cx = ix0 + lw * (i + 0.5) + (R(k + 4) - 0.5) * 1.2;
      const cz = face < 0 ? Z0 + 12 + d / 2 : Z1 - 12 - d / 2;
      house(cx, cz, -face, w, d, h, k);
      const by = face < 0 ? cz + d / 2 + 5 + R(k + 5) * 4 : cz - d / 2 - 5 - R(k + 5) * 4;
      if (R(k + 6) < 0.8) tree(cx + (R(k + 7) - 0.5) * lw * 0.6, by, 0.9 + R(k + 8) * 0.35, k);
    }
    const mz = (Z0 + Z1) / 2;
    for (let t = 0; t < 2; t++) { const k = hk++ * 13; tree(ix0 + (ix1 - ix0) * (0.25 + 0.5 * t) + (R(k) - 0.5) * 6, mz + (R(k + 1) - 0.5) * 6, 1.0, k); }
  }
  // countryside beyond the grid: tree clumps
  for (let i = 0, n = 0; i < 900 && n < 300; i++) {
    const a = R(i + 5000) * Math.PI * 2, r = 300 + R(i + 5001) * 200;
    const x = 30 + Math.cos(a) * r * 1.1, z = 25 + Math.sin(a) * r;
    if (Math.abs(x - 30) < 328 && Math.abs(z - 25) < 282) continue;
    tree(x, z, 1.2 + R(i + 5002) * 0.8, i + 5003); n++;
  }
  // parked cars along some streets
  const CARC = [0xd94040, 0x3d6fd1, 0xf2c230, 0x8a5cc7, 0x46a35a, 0xf08a2c, 0xf4f4f4, 0x2fb3b0, 0x5d6370];
  const car = (x, z, ry, c) => { L_carBody.push({ m: M(x, 0, z, ry), c }); L_carGlass.push({ m: M(x, 0, z, ry) }); L_carWheel.push({ m: M(x, 0, z, ry) }); };
  segs.forEach(([x, z, dir], i) => {
    if (R(i + 7000) > 0.35) return;
    if (z === 60 && x > 95 && x < 185) return; // keep the street-run road clear
    if ((x === 110 || x === 50 || x === -50 || x === 170) && z > -80 && z < 130) return;
    const off = (R(i + 7001) - 0.5) * 30, side = R(i + 7002) < 0.5 ? -1 : 1;
    if (dir === 'x') car(x + off, z + side * 2.7, side > 0 ? Math.PI / 2 : -Math.PI / 2, pick(CARC, i));
    else car(x + side * 2.7, z + off, side > 0 ? Math.PI : 0, pick(CARC, i));
  });

  // ================================================================ TOWN SQUARE: town hall, plaza, poster
  stone.add(uvBox(64, 0.12, 18, 4), M(0, 0.06, -45)); // plaza
  stone.add(uvBox(8, 0.12, 30, 4), M(0, 0.06, -21)); // path town hall -> fair arch
  brick.add(uvBox(60, 16, 12, 6), M(0, 8, -58));
  box(61, 1.0, 13, 0, 16.5, -58, 0xf4f1ea); box(60.4, 0.6, 12.4, 0, 0.3, -58, 0xe4e0d8); // cornice + base
  box(60.6, 0.5, 0.5, 0, 8.2, -51.85, 0xf4f1ea); // storey band
  for (const sx of [-1, 1]) for (const wx of [14, 22]) { win(sx * wx, 4.6, -51.9, 0, 3.0, 4.2); win(sx * wx, 12.0, -51.9, 0, 3.0, 4.2); }
  for (const wx of [-5, 5]) win(wx, 12.0, -51.9, 0, 2.6, 3.6);
  door(0, 1.2, -51.9, 0, 0x6b4a2e, 5, 7.6);
  box(22, 1.2, 7, 0, 0.6, -48.5, 0xf2efe8); // portico floor z -52..-45
  for (let k = 0; k < 3; k++) box(22, 0.4 * (k + 1), 3 - k, 0, 0.2 * (k + 1), -45 + (3 - k) / 2, 0xe9e6de); // steps down to z -42
  for (const cx of [-8.4, -2.8, 2.8, 8.4]) { cyl(0.75, 0.75, 12.6, cx, 7.5, -46.4, 0xfafafa, 20); box(2, 0.5, 2, cx, 1.45, -46.4, 0xf2efe8); box(2, 0.5, 2, cx, 13.6, -46.4, 0xf2efe8); }
  box(22.4, 2.2, 7.4, 0, 14.95, -48.6, 0xf7f5ef);
  S.add(prismGeo(), M(0, 16.05, -48.6, Math.PI / 2, 7.6, 4.6, 23), 0xf7f5ef); // pediment faces +Z
  S2.add(roofShellGeo(0.06), M(0, 15.95, -48.6, Math.PI / 2, 8.2, 4.9, 23.6), 0xcfd3da);
  const thSign = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), std(0xffffff, 0.6, { map: tex(signTex(1024, 128, '#f7f5ef', '#3a3f4a', 'TOWN HALL', 104)) }));
  thSign.position.set(0, 14.95, -44.84); add(thSign, false, true);
  const mFan = std(0xffffff, 0.7, { map: tex(fanTex()), alphaTest: 0.5, side: THREE.DoubleSide });
  const fanGeo = new THREE.PlaneGeometry(4.4, 2.2);
  for (const [x, y, z, s] of [[-5.6, 13.0, -46.0, 1], [0, 13.0, -46.0, 1], [5.6, 13.0, -46.0, 1], [-14, 8.0, -51.7, 0.85], [-22, 8.0, -51.7, 0.85], [14, 8.0, -51.7, 0.85], [22, 8.0, -51.7, 0.85]]) {
    const f = new THREE.Mesh(fanGeo, mFan); f.position.set(x, y - 1.1 * s, z); f.scale.setScalar(s); add(f, true, true);
  }
  // podium with a mic on a stand (a jellybean-size mayor stands ON the top)
  const POD = [0, 0, -39.5], PODH = 3.9;
  wood.add(uvBox(2.6, PODH - 0.15, 1.8, 3), M(POD[0], (PODH - 0.15) / 2, POD[2]));
  wood.add(uvBox(2.9, 0.15, 2.1, 3), M(POD[0], PODH - 0.075, POD[2]));
  wood.add(uvBox(3.0, 0.25, 2.2, 3), M(POD[0], 0.125, POD[2]));
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), std(0xffffff, 0.35, { map: tex(sealTex()), metalness: 0.3 }));
  seal.position.set(POD[0], 2.3, POD[2] + 0.92); add(seal, false, true);
  const micX = POD[0], micZ = POD[2] + 0.62;
  cyl(0.16, 0.2, 0.06, micX, PODH + 0.03, micZ, 0x2b2d33, 16);
  cyl(0.025, 0.025, 0.75, micX, PODH + 0.4, micZ, 0x3a3d44, 8);
  S.add(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8), M(micX, PODH + 0.86, micZ - 0.1, 0, 1, 1, 1, -0.7), 0x3a3d44);
  S.add(new THREE.CapsuleGeometry(0.07, 0.16, 4, 10), M(micX, PODH + 0.98, micZ - 0.24, 0, 1, 1, 1, -1.15), 0x1d1f24);
  // MISSING poster on a lamp post in the plaza (brick wing behind)
  const POST = [-17, -44];
  L_lamp.push({ m: M(POST[0], 0, POST[1]) });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), std(0xffffff, 0.75, { map: tex(posterTex()) }));
  poster.position.set(POST[0], 5.2, POST[1] + 0.28); add(poster, true, true);
  box(2.5, 3.3, 0.04, POST[0], 5.2, POST[1] + 0.24, 0xe8e2d2);
  for (const [x, z] of [[-43, -30], [43, -30], [-43, 0], [43, 0], [-43, 30], [43, 30], [-28, 53], [28, 53], [17, -44], [-30, -36], [30, -36]]) L_lamp.push({ m: M(x, 0, z) });
  for (const [x, z, ry] of [[-38, -40, 0], [38, -40, 0], [-41, 15, Math.PI / 2], [41, 15, -Math.PI / 2]]) L_bench.push({ m: M(x, 0, z, ry) });
  for (let z = -36; z <= 48; z += 12) { tree(-40, z + 4, 1.05, 800 + z); tree(40, z, 1.05, 900 + z); }
  for (const x of [-38, -26, 26, 38]) tree(x, 50, 1.0, 1000 + x);
  for (const [x, z] of [[-36, -56], [36, -56], [-40, -47], [40, -47]]) tree(x, z, 0.95, 1100 + x + z);
  for (const x of [-30, -24, 24, 30]) bush(x, -51, 1.2, 1200 + x);

  // ================================================================ GIANT PUMPKIN FAIR (origin)
  const TABLE = [0, 2.6, 0], TL = 14, TD = 2.6;
  const mkTable = (cx, cz, len, dep, ry) => {
    const g = new THREE.Mesh(uvBox(len + 0.3, 2.15, dep + 0.3, 2), mGing);
    g.position.set(cx, 2.6 - 2.15 / 2, cz); g.rotation.y = ry; add(g, true, true);
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const [lx, lz] of [[-len / 2 + 0.4, -dep / 2 + 0.4], [len / 2 - 0.4, -dep / 2 + 0.4], [-len / 2 + 0.4, dep / 2 - 0.4], [len / 2 - 0.4, dep / 2 - 0.4]])
      box(0.25, 0.5, 0.25, cx + lx * c + lz * s, 0.25, cz - lx * s + lz * c, 0x8a6a4a);
  };
  mkTable(0, 0, TL, TD, 0);
  const pies = [];
  const pie = (x, y, z, s = 1, ry = 0) => { L_pie.push({ m: M(x, y, z, ry, s, s, s) }); pies.push([+x.toFixed(2), +(y + 0.35 * s).toFixed(3), +z.toFixed(2)]); };
  for (const x of [-5.7, -2.85, 5.7]) pie(x, 2.6, 0.15, 1, R(x) * 6);
  const heroPie = [0, 2.6, 0.15], nextPie = [2.85, 2.6, 0.15];
  for (const sx of [-1, 1]) { // side display tables along Z, two rows of smaller pies each
    mkTable(sx * 13.5, 3, 12, 4.4, Math.PI / 2);
    for (let i = 0; i < 6; i++) for (const r of [-1, 1]) pie(sx * 13.5 + r * 1.05, 2.6, -2 + i * 2, 0.8, i + r);
  }
  for (const x of [-4.6, 4.6]) { // white chairs behind the table (not at the judge spot)
    box(1.4, 0.15, 1.3, x, 1.6, -2.7, 0xf4f4f4); box(1.4, 1.6, 0.15, x, 2.45, -3.3, 0xf4f4f4);
    for (const [lx, lz] of [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]]) box(0.12, 1.6, 0.12, x + lx, 0.8, -2.7 + lz, 0xdadada);
  }
  // banner arch behind the judge
  const ARCH_Z = -7.5, ARCH_X = 9.0, BAN_Y = 8.2;
  for (const sx of [-1, 1]) {
    S.add(rbox(0.8, 11.4, 0.8, 0.12), M(sx * ARCH_X, 5.7, ARCH_Z), 0xfbfbf8);
    sph(0.6, sx * ARCH_X, 11.7, ARCH_Z, 0xfbfbf8);
    box(1.4, 0.5, 1.4, sx * ARCH_X, 0.25, ARCH_Z, 0xe6e3dc);
  }
  box(ARCH_X * 2, 0.4, 0.4, 0, 9.85, ARCH_Z, 0xfbfbf8);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 0.12), [std(0xf6f2e8), std(0xf6f2e8), std(0xf6f2e8), std(0xf6f2e8), std(0xffffff, 0.7, { map: tex(bannerTex()) }), std(0xf6f2e8)]);
  banner.position.set(0, BAN_Y, ARCH_Z + 0.1); add(banner, true, true);
  for (const sx of [-1, 1]) cyl(0.04, 0.04, 0.4, sx * 7.4, 9.75, ARCH_Z + 0.1, 0xb0b0b0, 6);
  // striped tents (4-sided canopies) with pie / pumpkin counters
  const TENTS = [[-13.5, -13], [13.5, -13], [-28, -1], [28, -1], [-27, 16], [27, 16]];
  const tentRoof = new THREE.ConeGeometry(4 * Math.SQRT2, 3.0, 4, 1, true); tentRoof.rotateY(Math.PI / 4);
  const tentVal = new THREE.CylinderGeometry(4 * Math.SQRT2 + 0.02, 4 * Math.SQRT2 + 0.02, 0.9, 4, 1, true); tentVal.rotateY(Math.PI / 4);
  const tentM = new Merge();
  TENTS.forEach(([x, z], i) => {
    tentM.add(tentRoof, M(x, 8.5, z)); tentM.add(tentVal, M(x, 6.55, z));
    for (const [px, pz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) cyl(0.12, 0.12, 7.0, x + px, 3.5, z + pz, 0xfbfbf8, 8);
    sph(0.25, x, 10.05, z, 0xff8a2a);
    const ry = Math.abs(z) > Math.abs(x) * 0.8 ? (z < 0 ? 0 : Math.PI) : Math.atan2(-x, -z), cx = x + Math.sin(ry) * 2.2, cz = z + Math.cos(ry) * 2.2; // counter faces the fair
    mkTable(cx, cz, 6, 2.2, ry);
    if (i < 4) { for (const o of [-2, 0, 2]) pie(cx + Math.cos(ry) * o, 2.6, cz - Math.sin(ry) * o, 0.75, i * 3 + o); }
    else { for (const o of [-1.8, 0, 1.8]) L_pumpkin.push({ m: M(cx + Math.cos(ry) * o, 2.6, cz - Math.sin(ry) * o, R(i + o) * 6, 1.3, 1.3, 1.3) }); }
  });
  add(new THREE.Mesh(tentM.geo(false), mTent), true, true);
  // hay bales + small pumpkins
  for (const [x, y, z, ry] of [[-8.8, 0.7, 2.4, 0.3], [-8.8, 0.7, 4.2, 0.1], [-8.8, 2.1, 3.3, 0.2], [8.8, 0.7, 2.4, -0.2], [8.8, 0.7, 4.2, 0.1], [-11.3, 0.7, -7.0, 0], [11.3, 0.7, -7.0, 0], [-20, 0.7, 5, 1.3], [20, 0.7, 5, -1.3], [-22, 0.7, -14, 0.4], [22, 0.7, -14, -0.4], [-14, 0.7, 13, 0.6], [14, 0.7, 13, -0.6], [-33, 0.7, 6, 1.5], [33, 0.7, 6, 1.5]]) L_hay.push({ m: M(x, y, z, ry) });
  [[-8.8, 1.4, 4.2, 1.0], [-8.8, 2.8, 3.3, 0.8], [8.8, 1.4, 2.4, 1.1], [8.8, 1.4, 4.2, 0.7], [-11.3, 1.4, -7.0, 1.2], [11.3, 1.4, -7.0, 1.0], [-9.8, 0, -6.2, 0.9], [9.6, 0, -6.0, 1.3], [-9.6, 0, 6.2, 0.8], [9.8, 0, 6.4, 1.0], [-20, 1.4, 5, 1.1], [20, 1.4, 5, 1.0], [-19, 0, 7, 1.4], [21, 0, 7.2, 0.8],
    [-14, 1.4, 13, 1.0], [14, 1.4, 13, 1.2], [-22, 1.4, -14, 0.9], [22, 1.4, -14, 1.1], [-7.4, 0, -9.8, 1.5], [7.6, 0, -9.6, 1.4], [-3, 0, -8.6, 1.0], [3.4, 0, -8.8, 1.2], [-33, 1.4, 6, 1.1], [33, 1.4, 6, 1.0], [-5.5, 0, 14, 0.7], [6, 0, 15, 0.9]]
    .forEach(([x, y, z, s], i) => L_pumpkin.push({ m: M(x, y, z, R(i + 40) * 6, s, s, s) }));
  // bunting strings (catenaries) with triangular flags
  const FLAGC = [0xe23b3b, 0xf6c231, 0x3a78d8, 0x45b05a, 0xff8a2a, 0x9b62d6, 0xf27bb0, 0xffffff];
  const strM = new Merge(); let fk = 0;
  const bunting = (a, b, sag, spacing = 1.15, scale = 1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.ceil(A.distanceTo(B) / spacing));
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3().lerpVectors(A, B, u).add(new THREE.Vector3(0, -sag * 4 * u * (1 - u), 0))); }
    strM.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 4), new THREE.Matrix4(), 0xf2f2f2);
    const ry = Math.atan2(-(B.z - A.z), B.x - A.x);
    for (let i = 1; i < n; i++) { const u = i / n, p = new THREE.Vector3().lerpVectors(A, B, u); p.y -= sag * 4 * u * (1 - u); L_flag.push({ m: M(p.x, p.y, p.z, ry, scale, scale, scale), c: FLAGC[fk++ % FLAGC.length] }); }
  };
  const peak = (i) => [TENTS[i][0], 10.0, TENTS[i][1]];
  bunting([-ARCH_X, 11.3, ARCH_Z], [ARCH_X, 11.3, ARCH_Z], 0.6);
  bunting([-ARCH_X, 11.1, ARCH_Z], peak(0), 0.8); bunting([ARCH_X, 11.1, ARCH_Z], peak(1), 0.8);
  bunting(peak(0), peak(2), 1.0); bunting(peak(1), peak(3), 1.0); bunting(peak(2), peak(4), 1.2); bunting(peak(3), peak(5), 1.2);
  bunting(peak(4), peak(5), 2.0, 1.3);
  bunting(peak(0), [-14, 12.0, -36], 1.2); bunting(peak(1), [14, 12.0, -36], 1.2);
  for (const sx of [-1, 1]) L_lamp.push({ m: M(sx * 14, 0, -36, 0, 1, 1.3, 1) });
  const crowd = [];
  for (const [z, xs] of [[4.8, [-6.5, -3.5, 3.5, 6.5]], [7.6, [-8, -5, -2, 2, 5, 8]], [10.4, [-6.5, -3.5, 0, 3.5, 6.5]]]) for (const x of xs) crowd.push([x, 0, z]);

  // ================================================================ MAX'S HOUSE + BACKYARD (x 110..170, z 0..60)
  const MH = { x0: 132, x1: 148, z0: 12, z1: 24, h: 14 };
  const mhx = (MH.x0 + MH.x1) / 2, mhz = (MH.z0 + MH.z1) / 2, mhw = MH.x1 - MH.x0, mhd = MH.z1 - MH.z0;
  siding.add(uvBox(mhw, MH.h, mhd, 4), M(mhx, MH.h / 2, mhz));
  S.add(prismGeo(), M(mhx, MH.h, mhz, 0, mhw, 5.2, mhd), 0x6f9fe6);
  S2.add(roofShellGeo(0.06), M(mhx, MH.h - 0.15, mhz, 0, mhw + 1.0, 5.6, mhd + 1.6), 0x5b6474);
  for (const [x, z] of [[MH.x0, MH.z0], [MH.x1, MH.z0], [MH.x0, MH.z1], [MH.x1, MH.z1]]) box(0.5, MH.h, 0.5, x, MH.h / 2, z, 0xffffff); // corner trim
  box(mhw + 0.2, 0.5, mhd + 0.2, mhx, 0.25, mhz, 0xe9e9ee); // foundation
  const BD = [136, 0, MH.z1]; // back door (faces +Z, into the backyard)
  door(BD[0], 0.0, MH.z1 + 0.1, 0, 0xffffff, 3.2, 7.0);
  box(4.0, 0.45, 0.35, BD[0], 7.2, MH.z1 + 0.18, 0xffffff);
  S.add(rbox(4.6, 0.12, 2.6, 0.05), M(BD[0], 0.06, MH.z1 + 1.5), 0x9b6b47); // mat / low step
  for (const [x, y] of [[142.5, 4.4], [134, 11.2], [139.5, 11.2], [145, 11.2]]) win(x, y, MH.z1 + 0.1, 0, 2.8, 3.4);
  win(mhx - 4, 4.4, MH.z0 - 0.1, Math.PI, 2.8, 3.4); win(mhx + 4, 4.4, MH.z0 - 0.1, Math.PI, 2.8, 3.4); win(mhx, 11.2, MH.z0 - 0.1, Math.PI, 2.8, 3.4);
  door(mhx, 0, MH.z0 - 0.1, Math.PI, 0xd2504a, 3.2, 7.0);
  for (const s of [-1, 1]) { win(mhx + s * (mhw / 2 + 0.1), 4.4, mhz, s * Math.PI / 2, 2.6, 3.2); win(mhx + s * (mhw / 2 + 0.1), 11.2, mhz, s * Math.PI / 2, 2.6, 3.2); }
  // white picket fence around the backyard
  const FZ = 49.5, FX0 = 119, FX1 = 161;
  const fenceRun = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.85), ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) { const u = i / n; L_picket.push({ m: M(ax + (bx - ax) * u, 0, az + (bz - az) * u, ry) }); }
    for (const y of [0.9, 2.3]) S.add(new THREE.BoxGeometry(len, 0.28, 0.12), M((ax + bx) / 2 - Math.sin(ry) * 0.13, y, (az + bz) / 2 - Math.cos(ry) * 0.13, ry), 0xf7f7f4);
  };
  fenceRun(FX0, FZ, FX1, FZ); fenceRun(FX0, MH.z1, FX0, FZ); fenceRun(FX1, MH.z1, FX1, FZ); fenceRun(FX0, MH.z1, MH.x0 - 0.3, MH.z1); fenceRun(MH.x1 + 0.3, MH.z1, FX1, MH.z1);
  // pumpkin patch: dirt bed, vines, leaves, a few small pumpkins
  const PS = [147, 0.22, 36];
  const dg = rbox(13, 0.44, 10.5, 0.2); { const uv = dg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2.1); }
  const dirt = new THREE.Mesh(dg, mDirt); dirt.position.set(PS[0], 0.0, PS[2]); add(dirt, false, true);
  const vineM = new Merge();
  for (let v = 0; v < 9; v++) {
    const a = v / 9 * Math.PI * 2 + 0.3, pts = [];
    for (let s = 0; s <= 8; s++) { const r = 2.0 + s * 0.5, aa = a + Math.sin(s * 0.9 + v) * 0.25; pts.push(new THREE.Vector3(PS[0] + Math.cos(aa) * r, 0.26 + 0.04 * Math.sin(s + v), PS[2] + Math.sin(aa) * r * 0.78)); }
    vineM.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 5), new THREE.Matrix4(), 0x4f8a2a);
    for (let s = 2; s <= 8; s++) { const p = pts[s], k = v * 10 + s, sc = 0.9 + R(k + 1) * 0.6; L_leaf.push({ m: M(p.x, 0.27, p.z, R(k) * 6.28, sc, sc, sc), c: pick([0x4c9a34, 0x5aa83c, 0x43892e], k) }); }
    if (v % 3 === 1) { const p = pts[7]; L_pumpkin.push({ m: M(p.x, 0.2, p.z, R(v) * 6, 0.8, 0.8, 0.8) }); }
  }
  add(new THREE.Mesh(vineM.geo(), mVC), true, true);
  for (let x = FX0 + 2; x < FX1 - 1; x += 3.2) bush(x, FZ - 1.2, 1.0 + R(x) * 0.3, x);
  for (let z = MH.z1 + 3; z < FZ - 2; z += 4.5) bush(FX0 + 1.2, z, 0.9, z);
  tree(157, 29, 1.15, 77); tree(123, 30, 1.0, 78);
  for (let i = 0; i < 2600; i++) { // grass tufts in the yard (mouse-size Max shots)
    const x = FX0 + 0.5 + R(i + 9000) * (FX1 - FX0 - 1), z = MH.z1 + 1 + R(i + 9001) * (FZ - MH.z1 - 1.5);
    if (Math.abs(x - PS[0]) < 7.2 && Math.abs(z - PS[2]) < 5.9) continue;
    const s = 0.7 + R(i + 9002) * 0.9; L_tuft.push({ m: M(x, 0, z, R(i + 9003) * 6, s, s * (0.8 + R(i + 9004) * 0.6), s), c: pick([0x5daa3e, 0x6bb848, 0x4f9a36, 0x78c04f], i) });
  }
  for (let i = 0; i < 1100; i++) { // strip between the fence and the sidewalk (street run)
    const x = 115.5 + R(i + 9500) * 49, z = FZ + 0.25 + R(i + 9501) * 2.2, s = 0.6 + R(i + 9502) * 0.9;
    L_tuft.push({ m: M(x, 0, z, R(i + 9503) * 6, s, s * (0.8 + R(i + 9504) * 0.6), s), c: pick([0x5daa3e, 0x6bb848, 0x4f9a36], i) });
  }
  box(4, 3.4, 3.4, 124, 1.7, 45.5, 0xd2504a); S.add(prismGeo(), M(124, 3.4, 45.5, 0, 4.6, 1.6, 4.0), 0xf4f4f4); // shed
  bush(130, MH.z0 - 1.2, 1.1, 501); bush(150, MH.z0 - 1.2, 1.1, 502);
  stone.add(uvBox(2.2, 0.1, MH.z0 - 8, 4), M(mhx, 0.05, (MH.z0 + 8) / 2));
  for (const [x, z] of [[116, 12], [164, 12], [116, 40], [164, 40]]) tree(x, z, 1.0, x + z);

  // ================================================================ SCHOOL (x 50..110, z 0..60, faces +Z)
  const SC = { z0: 14, z1: 30 };
  for (const [x0, x1] of [[58, 72], [88, 102]]) {
    brick.add(uvBox(x1 - x0, 14, SC.z1 - SC.z0, 6), M((x0 + x1) / 2, 7, (SC.z0 + SC.z1) / 2));
    box(x1 - x0 + 0.6, 0.8, SC.z1 - SC.z0 + 0.6, (x0 + x1) / 2, 14.4, (SC.z0 + SC.z1) / 2, 0xf1efe9);
    for (let i = 0; i < 3; i++) for (const y of [4.5, 10.5]) win(x0 + 2.4 + i * ((x1 - x0 - 4.8) / 2), y, SC.z1 + 0.1, 0, 2.8, 3.6);
  }
  box(17, 19, 19, 80, 9.5, 23, 0xf3f2ee); box(17.8, 0.9, 19.8, 80, 19.4, 23, 0xe2e2e2);
  box(7, 4, 6, 80, 21.5, 23, 0xf3f2ee); S.add(prismGeo(), M(80, 23.5, 23, Math.PI / 2, 6.6, 2.4, 7.6), 0xcfd3da);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), std(0xffffff, 0.5, { map: tex(clockTex()) })); clock.position.set(80, 21.4, 26.06); add(clock, false, true);
  for (let i = 0; i < 3; i++) win(74.6 + i * 5.4, 14.8, 32.6, 0, 2.6, 3.4);
  box(17.4, 1.4, 4, 80, 10.4, 34.4, 0xf3f2ee); // portico roof
  for (const cx of [73.2, 77.7, 82.3, 86.8]) cyl(0.6, 0.6, 9.7, cx, 4.85, 35.6, 0xfafafa, 18);
  box(17.4, 0.4, 5.4, 80, 0.2, 34.6, 0xe9e6de);
  const scSign = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 1.25), std(0xffffff, 0.55, { map: tex(signTex(2048, 164, '#2d5cb8', '#ffffff', 'MAPLE GROVE SCHOOL', 128, { border: '#f2f2f2', bw: 10 })) }));
  scSign.position.set(80, 10.4, 36.46); add(scSign, false, true);
  for (const dx of [-3.4, 0, 3.4]) { const dm = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 6.6), std(0x1e2533, 0.25, { envMapIntensity: 1 })); dm.position.set(80 + dx, 3.7, 32.56); add(dm, false, true); box(0.3, 6.9, 0.2, 80 + dx + 1.6, 3.85, 32.6, 0xfafafa); }
  stone.add(uvBox(8, 0.1, 15.6, 4), M(80, 0.05, 44.2));
  for (const [x0, x1] of [[58.5, 75], [85, 101.5]]) { // black iron fence along the front
    const n = Math.round((x1 - x0) / 0.6);
    for (let i = 0; i <= n; i++) cyl(0.06, 0.06, 3.0, x0 + (x1 - x0) * i / n, 1.5, 49.5, 0x1d1f24, 5);
    for (const y of [0.5, 2.6]) box(x1 - x0, 0.15, 0.12, (x0 + x1) / 2, y, 49.5, 0x1d1f24);
  }
  cyl(0.15, 0.18, 16, 64, 8, 42, 0xdddddd, 10); sph(0.3, 64, 16.1, 42, 0xd4a632);
  S2.add(new THREE.PlaneGeometry(3.6, 2.2), M(65.85, 14.6, 42), 0x2f7fd4);
  for (let x = 59; x < 102; x += 2.6) if (x < 70 || x > 90) bush(x, 31.4, 1.0, x * 3);
  for (const [x, z] of [[61, 41], [99, 41], [61, 9.5], [99, 9.5], [70, 45], [90, 45]]) tree(x, z, 1.05, x + z);

  // ================================================================ PARK (x 50..110, z 60..120)
  const POND = [90, 96], PR = [11, 7.5];
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), mWater); water.rotation.x = -Math.PI / 2; water.scale.set(PR[0], PR[1], 1); water.position.set(POND[0], 0.06, POND[1]); add(water, false, true);
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, s = 0.7 + R(i + 60) * 0.5; S.add(new THREE.DodecahedronGeometry(0.6), M(POND[0] + Math.cos(a) * (PR[0] + 0.3), 0.1, POND[1] + Math.sin(a) * (PR[1] + 0.3), R(i) * 6, s, 0.5 * s, s), pick([0xc9c4b8, 0xb5b0a6, 0xd8d3c6], i)); }
  for (const [x, z] of [[86, 94], [94, 99], [91, 92.5]]) S2.add(new THREE.CircleGeometry(0.7, 12), M(x, 0.16, z, 0, 1, 1, 1, -Math.PI / 2), 0x4c9a34);
  const mPath = flat(std(0xffffff, 0.9, { map: tex(sandTex()) }));
  const pathM = new Merge();
  pathM.add(new THREE.PlaneGeometry(4, 22), M(80, 0.02, 79, 0, 1, 1, 1, -Math.PI / 2)); pathM.add(new THREE.PlaneGeometry(36, 4), M(80, 0.02, 84, 0, 1, 1, 1, -Math.PI / 2));
  pathM.add(new THREE.PlaneGeometry(20, 16), M(70, 0.02, 99, 0, 1, 1, 1, -Math.PI / 2)); // playground sand
  add(new THREE.Mesh(pathM.geo(false), mPath), false, true);
  { // playground: slide tower, swings, seesaw
    const px = 65, pz = 97;
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cyl(0.15, 0.15, 5, px + dx, 2.5, pz + dz, 0x3a78d8, 8);
    box(2.8, 0.3, 2.8, px, 3.6, pz, 0xf2c230); S.add(new THREE.ConeGeometry(2.2, 1.6, 4), M(px, 5.8, pz, Math.PI / 4), 0xe23b3b);
    S.add(new THREE.BoxGeometry(6.6, 0.2, 1.6), M(px + 4.1, 1.85, pz, 0, 1, 1, 1, 0, -0.52), 0xf2c230);
    for (const sz of [-0.8, 0.8]) S.add(new THREE.BoxGeometry(6.6, 0.5, 0.15), M(px + 4.1, 2.1, pz + sz, 0, 1, 1, 1, 0, -0.52), 0xff8a2a);
    for (let s = 0; s < 6; s++) box(1.8, 0.15, 0.25, px - 2.0, 0.6 * s + 0.4, pz, 0x3a78d8, Math.PI / 2);
    const sx = 73, sz = 104;
    for (const dx of [-4, 4]) for (const dz of [-1.2, 1.2]) S.add(new THREE.CylinderGeometry(0.13, 0.13, 6.4, 8), M(sx + dx, 3.0, sz + dz, 0, 1, 1, 1, dz > 0 ? -0.2 : 0.2), 0xe23b3b);
    S.add(new THREE.CylinderGeometry(0.15, 0.15, 8.4, 8), M(sx, 6.05, sz, 0, 1, 1, 1, 0, Math.PI / 2), 0xe23b3b);
    for (const dx of [-1.6, 1.6]) { for (const o of [-0.5, 0.5]) cyl(0.03, 0.03, 4.4, sx + dx + o, 3.85, sz, 0x9aa0a8, 4); box(1.3, 0.15, 0.6, sx + dx, 1.6, sz, 0x2b2d33); }
    box(6, 0.25, 0.7, 72, 0.9, 92.5, 0x45b05a, 0.3); cyl(0.3, 0.4, 0.8, 72, 0.4, 92.5, 0xf2c230, 8);
  }
  for (const [x, z, ry] of [[70, 88.2, 0], [100, 80, -Math.PI / 2], [86, 108.5, Math.PI]]) L_bench.push({ m: M(x, 0, z, ry) });
  for (const [x, z] of [[58.5, 70], [58.5, 82], [102, 70], [102, 80], [62, 111], [74, 112], [102, 110], [97, 73], [60.5, 88], [101, 88], [80, 112], [92, 112]]) tree(x, z, 1.05 + R(x + z) * 0.3, x * 7 + z);
  for (const [x, z] of [[88, 71], [72, 71], [96, 108]]) L_lamp.push({ m: M(x, 0, z) });

  // ================================================================ CAR LOT (x -110..-50, z 0..60)
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), flat(std(0xffffff, 0.85, { map: tex(lotTex()) })));
  lot.rotation.x = -Math.PI / 2; lot.position.set(-80, 0.03, 30); add(lot, false, true);
  box(32, 9, 9, -80, 4.5, 12.5, 0xf6f6f3); box(33, 0.8, 10, -80, 9.4, 12.5, 0xe3e6ea); box(33, 1.6, 0.4, -80, 8.4, 17.15, 0x2d5cb8);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(26, 5.8), std(0x9fc8e8, 0.15, { envMapIntensity: 1.3 })); g.position.set(-80, 3.4, 17.02); add(g, false, true);
    for (let i = 0; i <= 5; i++) box(0.3, 6, 0.3, -93 + i * 5.2, 3.3, 17.1, 0xfafafa); }
  const lotSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), std(0xffffff, 0.55, { map: tex(signTex(1400, 220, '#ffffff', '#d83a3a', 'MAPLE MOTORS', 170, { border: '#2d5cb8', bw: 16 })) }));
  lotSign.position.set(-80, 11.2, 17.0); add(lotSign, false, true); box(14.4, 2.5, 0.3, -80, 11.2, 16.8, 0x2d5cb8); for (const dx of [-5, 5]) box(0.3, 1.8, 0.3, -80 + dx, 9.6, 16.8, 0x9aa0a8);
  let ci = 0;
  for (const z of [22.5, 33.5]) for (let i = 0; i < 7; i++) car(-98 + i * 6, z, 0, CARC[(ci++ * 5) % CARC.length]);
  for (const [x, z] of [[-102, 9], [-58, 9], [-102, 51], [-58, 51]]) L_lamp.push({ m: M(x, 0, z, 0, 1, 1.2, 1) });
  bunting([-102, 11.2, 51], [-58, 11.2, 51], 1.8);
  bunting([-102, 11.2, 9], [-102, 11.2, 51], 1.6); bunting([-58, 11.2, 9], [-58, 11.2, 51], 1.6);
  bunting([-102, 11.2, 51], [-80, 9.8, 17.4], 1.6); bunting([-58, 11.2, 51], [-80, 9.8, 17.4], 1.6);
  const LANE = [[-62, 0.05, 44.5], [-98, 0.05, 44.5]];

  // ================================================================ build instanced + merged meshes
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  inst(unitBox, mInst, L_body);
  inst(prismGeo(), mInst2, L_gable);
  inst(roofShellGeo(0.08), mInst2, L_roof);
  inst(unitBox, mInst, L_flat);
  { const g = new THREE.BoxGeometry(1, 1, 0.16); inst(g, mWin, L_win, false, true); inst(g, mDoor, L_door, false, true); }
  inst(new THREE.CylinderGeometry(0.32, 0.42, 1, 7), mInst, L_trunk);
  inst(canopyGeo(), std(0xffffff, 0.78), L_canopy);
  inst(new THREE.SphereGeometry(1, 10, 8), std(0xffffff, 0.8), L_bush);
  { // lamp post: base, pole, collar, globe
    const m = new Merge(); m.add(new THREE.CylinderGeometry(0.4, 0.5, 0.6, 10), M(0, 0.3, 0), 0x22252b); m.add(new THREE.CylinderGeometry(0.2, 0.22, 9, 10), M(0, 4.8, 0), 0x22252b);
    m.add(new THREE.CylinderGeometry(0.32, 0.22, 0.5, 10), M(0, 9.4, 0), 0x22252b); m.add(new THREE.SphereGeometry(0.55, 14, 10), M(0, 10.1, 0), 0xfff6dc);
    inst(m.geo(), mVC, L_lamp);
  }
  { // car parts: body+cabin (instance colour), glass band, wheels + lights (vertex colours)
    const b = new Merge(); b.add(rbox(4.6, 2.1, 10, 0.55), M(0, 1.75, 0)); b.add(rbox(4.1, 1.9, 5.4, 0.5), M(0, 3.5, -0.6));
    inst(b.geo(false), std(0xffffff, 0.4, { envMapIntensity: 0.9 }), L_carBody);
    inst(rbox(4.18, 1.25, 5.55, 0.35), std(0x2a3d5c, 0.15, { envMapIntensity: 1.4 }), L_carGlass.map((it) => ({ m: it.m.clone().multiply(M(0, 3.45, -0.6)) })));
    const w = new Merge(), wg = new THREE.CylinderGeometry(0.9, 0.9, 0.7, 16), hg = new THREE.CylinderGeometry(0.45, 0.45, 0.74, 12);
    for (const [x, z] of [[-2.05, 3.1], [2.05, 3.1], [-2.05, -3.1], [2.05, -3.1]]) { w.add(wg, M(x, 0.9, z, 0, 1, 1, 1, 0, Math.PI / 2), 0x1f2126); w.add(hg, M(x, 0.9, z, 0, 1, 1, 1, 0, Math.PI / 2), 0xd8dbe0); }
    for (const sx of [-1.5, 1.5]) { w.add(new THREE.BoxGeometry(0.9, 0.5, 0.12), M(sx, 2.0, 5.0), 0xfff6d0); w.add(new THREE.BoxGeometry(0.9, 0.45, 0.12), M(sx, 2.0, -5.0), 0xe23b3b); }
    w.add(new THREE.BoxGeometry(4.5, 0.45, 0.35), M(0, 1.0, 5.0), 0xcfd3d8); w.add(new THREE.BoxGeometry(4.5, 0.45, 0.35), M(0, 1.0, -5.0), 0xcfd3d8);
    inst(w.geo(), mVC, L_carWheel);
  }
  inst(pieGeo(), mVC, L_pie);
  inst(pumpkinGeo(), std(0xffffff, 0.5, { vertexColors: true }), L_pumpkin);
  inst(rbox(2.6, 1.4, 1.6, 0.22), mHay, L_hay);
  inst(flagGeo(), mInst2, L_flag, false, false);
  { const m = new Merge(); m.add(new THREE.BoxGeometry(0.5, 3.0, 0.15), M(0, 1.5, 0)); m.add(new THREE.ConeGeometry(0.36, 0.5, 4), M(0, 3.25, 0, Math.PI / 4, 1, 1, 0.3)); inst(m.geo(false), std(0xf8f8f5, 0.55), L_picket); }
  inst(tuftGeo(), mInst2, L_tuft, false, false);
  inst(leafGeo(), mInst2, L_leaf, true, true);
  { const m = new Merge(); for (let i = 0; i < 3; i++) m.add(new THREE.BoxGeometry(5, 0.18, 0.5), M(0, 1.6, -0.55 + i * 0.55), 0xb07a4c); for (let i = 0; i < 2; i++) m.add(new THREE.BoxGeometry(5, 0.5, 0.15), M(0, 2.3 + i * 0.6, -0.9, 0, 1, 1, 1, -0.15), 0xb07a4c);
    for (const x of [-2.2, 2.2]) m.add(new THREE.BoxGeometry(0.2, 1.6, 1.4), M(x, 0.8, -0.1), 0x2b2d33); inst(m.geo(), mVC, L_bench); }
  add(new THREE.Mesh(S.geo(), mVC), true, true);
  add(new THREE.Mesh(S2.geo(), mVC2), true, true);
  add(new THREE.Mesh(brick.geo(false), mBrick), true, true);
  add(new THREE.Mesh(stone.geo(false), mWalk), true, true);
  add(new THREE.Mesh(siding.geo(false), mSiding), true, true);
  add(new THREE.Mesh(wood.geo(false), mWood), true, true);
  add(new THREE.Mesh(strM.geo(), mVC), false, false);

  // ================================================================ sky dome + clouds (follow the camera) + near clouds
  const skyRig = new THREE.Group(); scene.add(skyRig);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 16), new THREE.ShaderMaterial({
    uniforms: { top: { value: SKY_TOP }, mid: { value: SKY_MID }, hor: { value: SKY_HOR } }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, hor; varying vec3 vDir; void main(){ float h = vDir.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.85, h)); gl_FragColor = vec4(c * 1.05, 1.0); }',
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; skyRig.add(dome);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdfe9f5, emissiveIntensity: 0.45, fog: false });
  const cloud = (m, cx, cy, cz, s, k) => {
    const sg = new THREE.SphereGeometry(1, 18, 12), n = 5 + Math.floor(R(k) * 3);
    for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 2, r = (1 - Math.abs(u) * 0.45) * (0.8 + R(k + i) * 0.35); m.add(sg, M(cx + u * 2.1 * s, cy + (r - 1) * 0.6 * s + R(k + i + 9) * 0.4 * s, cz + (R(k + i + 3) - 0.5) * 1.2 * s, 0, r * s * 1.1, r * s * 0.85, r * s)); }
    m.add(sg, M(cx - 0.3 * s, cy + 0.55 * s, cz, 0, 1.0 * s, 0.85 * s, 0.9 * s));
  };
  const far = new Merge();
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + R(i + 400) * 0.2, d = 250 + R(i + 401) * 40; cloud(far, Math.cos(a) * d, 55 + R(i + 402) * 75, Math.sin(a) * d, 8 + R(i + 403) * 6, i * 11); }
  const farClouds = new THREE.Mesh(far.geo(false), cloudMat); farClouds.frustumCulled = false; skyRig.add(farClouds);
  const near = new Merge();
  for (let i = 0; i < 16; i++) cloud(near, -150 + R(i + 600) * 400, 58 + R(i + 601) * 22, -150 + R(i + 602) * 340, 5 + R(i + 603) * 3, i * 7 + 600);
  scene.add(new THREE.Mesh(near.geo(false), cloudMat));

  // ================================================================ shadow focus (explicit per shot, or auto-fit to the camera)
  let manual = false;
  const lx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), L).normalize(), ly = new THREE.Vector3().crossVectors(L, lx);
  const FILL_OFF = new THREE.Vector3(-50, 45, -75);
  function setShadow(cx, cz, half) {
    const sc = sun.shadow.camera, texel = (2 * half) / sun.shadow.mapSize.x;
    const c = new THREE.Vector3(cx, 0, cz);
    const a = Math.round(c.dot(lx) / texel) * texel, b = Math.round(c.dot(ly) / texel) * texel, d = c.dot(L);
    c.copy(lx).multiplyScalar(a).addScaledVector(ly, b).addScaledVector(L, d); // snapped to shadow texels (no shimmer)
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(L, 200);
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 420; sc.updateProjectionMatrix();
    sun.shadow.normalBias = Math.max(0.01, texel * 1.2); sun.shadow.bias = -0.00015;
    sun.shadow.radius = half < 12 ? 3 : 2;
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    fill.target.position.copy(c); fill.position.copy(c).add(FILL_OFF); fill.updateMatrixWorld(); fill.target.updateMatrixWorld();
  }
  const HALVES = [6, 9, 13, 18, 26, 36, 50, 70, 95, 125, 160];
  const _f = new THREE.Vector3();
  scene.onBeforeRender = (r, sc, cam) => {
    skyRig.position.copy(cam.position); skyRig.updateMatrixWorld(true);
    if (manual) return;
    cam.getWorldDirection(_f);
    const t = _f.y < -0.04 ? Math.min(-cam.position.y / _f.y, 220) : 50, k = t * 0.6;
    const need = k + t * Math.tan(THREE.MathUtils.degToRad((cam.fov || 50) / 2)) * 1.2 + 3;
    setShadow(cam.position.x + _f.x * k, cam.position.z + _f.z * k, HALVES.find((h) => h >= need) ?? 160);
  };
  setShadow(0, 0, 30);

  // ================================================================ anchors + lab cameras
  const A = {
    fair: { table: TABLE, judgeSpot: [0, 0, -2.3], heroPie, nextPie, pies, crowd, banner: [0, BAN_Y, ARCH_Z + 0.17], arch: [[-ARCH_X, 0, ARCH_Z], [ARCH_X, 0, ARCH_Z]], tents: TENTS.map(([x, z]) => [x, 0, z]), center: [0, 0, 4] },
    backyard: { pumpkinSpot: PS, door: [BD[0], 0, MH.z1 + 0.6], batSpot: [139.5, 0.05, 43.5], house: [mhx, 0, mhz], fence: { x0: FX0, x1: FX1, z0: MH.z1, z1: FZ } },
    street: { a: [164, 0.3, 53.5], b: [116, 0.3, 53.5] },
    school: { pos: [80, 0, 23], front: [80, 0, 40], sign: [80, 10.4, 36.46] },
    park: { pos: [80, 0, 90], pond: [POND[0], 0.06, POND[1]], playground: [70, 0, 99] },
    carLot: { pos: [-80, 0, 30], lane: LANE, rows: [[-98, 0, 22.5], [-62, 0, 33.5]] },
    townHall: { pos: [0, 0, -58], podium: [POD[0], PODH, POD[2]], mic: [micX, PODH + 1.0, micZ - 0.26], front: [0, 0, -33] },
    poster: { pos: [POST[0], 5.2, POST[1] + 0.28], normal: [0, 0, 1] },
    flight: [[150, 22, 62], [80, 30, 28], [80, 32, 92], [20, 40, 140], [-45, 44, 85], [-25, 32, 30], [0, 20, 8]],
  };
  const labCams = [
    { id: 'T1', pos: [0, 6.5, 27], look: [0, 4.2, -4], fov: 46, note: 'fair wide (crowd side)' },
    { id: 'T2', pos: [0.6, 4.4, 13], look: [0, 4.6, -3], fov: 42, note: 'judges table, crowd side' },
    { id: 'T3', pos: [0.4, 4.3, 4.6], look: [0, 5.9, -4], fov: 46, note: 'judge CU, banner behind' },
    { id: 'T4', pos: [1.2, 3.25, 2.1], look: [1.0, 2.8, 0.0], fov: 50, note: 'pie spots on table' },
    { id: 'T5', pos: [153, 4.6, 47.5], look: [144, 3.2, 31], fov: 50, note: 'backyard: pumpkin spot, house behind' },
    { id: 'T6', pos: [125, 5, 45], look: [150, 2.6, 34], fov: 52, note: 'backyard panel-2 view' },
    { id: 'T7', pos: [116.5, 1.1, 53.8], look: [150, 1.2, 52.8], fov: 50, note: 'street run, low' },
    { id: 'T8', pos: [80, 7, 74], look: [80, 10, 30], fov: 50, note: 'school front' },
    { id: 'T9', pos: [106, 8, 100], look: [76, 1.5, 97], fov: 52, note: 'park: pond + playground' },
    { id: 'T10', pos: [-80, 3.8, 57], look: [-80, 2.4, 32], fov: 50, note: 'car lot' },
    { id: 'T11', pos: [0, 7.5, -25], look: [0, 8, -55], fov: 50, note: 'town hall wide' },
    { id: 'T12', pos: [0.4, 5.0, -36.6], look: [0, 4.3, -39.5], fov: 50, note: 'podium + mic' },
    { id: 'T13', pos: [-16.6, 5.5, -39.5], look: [-17, 5.1, -44], fov: 46, note: 'MISSING poster' },
    { id: 'T14', pos: [150, 42, 95], look: [85, 0, 35], fov: 55, note: 'aerial: street -> school -> park' },
    { id: 'T15', pos: [45, 48, 75], look: [0, 0, 0], fov: 55, note: 'aerial: town -> fair' },
    { id: 'T16', pos: [130, 120, 230], look: [30, 0, 20], fov: 50, note: 'high aerial, whole town' },
  ];
  return {
    scene, sun, hemi, A, labCams,
    /** re-centre the sun's shadow frustum on (cx, cz), half-size `half` studs (~6 close-ups, ~120 aerials) */
    focusShadow(cx, cz, half = 30) { manual = true; setShadow(cx, cz, half); },
    /** called every frame by W.reset(): back to auto shadow-fit until the shot calls focusShadow() */
    reset() { manual = false; },
  };
}
