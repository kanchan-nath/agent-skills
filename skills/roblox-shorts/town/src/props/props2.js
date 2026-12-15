// Props for "One Small Lie" (sheets/town.jpg panel 6 + ENGINE.md "Props").
// makeProps2() → { items, reset(), labCams, labPose(W) }. Units = studs, y up, ground y = 0, items face +Z.
// Every item is a THREE.Group hidden by reset(); the film positions / shows it. Deterministic (hash / rnd only).
//   pumpkin    ~8.0 wide × 6.0 tall body (7.2 with stem). Origin = bottom centre on the ground.
//              userData.smash(u) u 0..1: 0 intact, >0 burst (21 shell chunks, pulp, 90 seeds, shell bits) → settled pile by ~0.75.
//              Pile reach ≈ radius 11 around the origin. userData.top = stem base (local).
//   bat        2.6 long along +Y, origin = knob end. userData.grip (hand), userData.tip. Lying: rotation.z = ±π/2, y = 0.13.
//   ball       r 0.125, origin = centre.
//   pieHero / pieNext  plate Ø2.55, pie Ø1.95, origin = plate bottom centre. userData.surfaceY = 0.31 (filling top, flat).
//              pieNext has a hole at local (x 0.28, z 0.12) (userData.hole) with cracks.
//   spoon      pie server 1.62 along +Y, origin = handle butt, blade flat in XY (thin along Z), blade offset to −Z.
//              Lying blade-down on a table: rotation.x = −π/2 (+ rotation.z = yaw), y = 0.088.
//              userData.grip = hand point (0, 0.3, 0), userData.tip.
//   jellybean  0.55 long (X) × 0.3, lying on its side, origin = bottom centre. Stand it up: rotation.z = π/2, y = 0.275.
//   toyCar     1.2 long (Z) × 0.68 wide × 0.75 tall, faces +Z, origin = ground centre. userData.seat = top of the seat cushion
//              (an avatar at scale s sits with root.y = seat.y − dims.lh·s, legs 90°).
//   ribbon     rosette Ø0.72 + tails, 1.0 tall, faces +Z (text reads from +Z), origin = rosette centre, back at z ≈ −0.05.
//   cake       Ø1.9 cake on a Ø2.3 plate, 0.92 tall (+ topper plaque to 1.55, candles), origin = plate bottom centre, faces +Z.
//              Front-right wedge eaten (layers visible from the front). userData.setLit(k) = candle flames.
//   nightlight plug-in moon 0.55 tall, origin = back centre (on the wall), faces +Z. userData.setOn(k) glow + PointLight.
//   seeds      30 seeds + pulp, origin = top centre of an avatar head (fits a ~1.3-wide head). On Max put it on top of the cap:
//              y = new Box3().setFromObject(max.root).max.y (the lab does this).
//   crumbs     ~110 crust crumbs 0.04–0.12, scattered r ≤ 0.8 around the origin with a clear spot (r 0.07) AT the origin
//              for crumb-size Max. Origin = the surface they lie on (put it at pie position + surfaceY).
//   poof       burst for a 4-stud kid (ring r ≈ 2.5, up to y ≈ 3.5), origin = ground centre. userData.update(u) 0..1.
import * as THREE from 'three';
import { plastic, fabric, rbox } from '../chars/avatar.js';
import { canvas, tex } from '../core/tex.js';
import { hash, clamp, lerp, sstep, E } from '../core/util.js';

const TAU = Math.PI * 2;
const rnd = (i) => hash(i * 7.31 + 0.17);
const matte = (color, extra = {}) => plastic(color, { roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.4, ...extra });
const C = (hex) => new THREE.Color(hex);
const Y = new THREE.Vector3(0, 1, 0);
function finish(g, cast = true) { g.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } }); return g; }

// ---------------------------------------------------------------- geometry helpers
/** grid surface fn(u, v, out) for u, v in [0,1]. Front faces = side of dP/du × dP/dv (flip swaps). */
function gridGeo(nu, nv, fn, { color = null, normal = null, uv = null, flip = false, wrapU = false, wrapV = false } = {}) {
  const n = (nu + 1) * (nv + 1);
  const pos = new Float32Array(n * 3), uvs = new Float32Array(n * 2), cols = new Float32Array(n * 3).fill(1);
  const nor = normal ? new Float32Array(n * 3) : null;
  const p = new THREE.Vector3(), c = new THREE.Color(), t = new THREE.Vector2();
  let k = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
    const u = i / nu, v = j / nv;
    fn(u, v, p); pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
    if (uv) { uv(u, v, t); uvs[k * 2] = t.x; uvs[k * 2 + 1] = t.y; } else { uvs[k * 2] = u; uvs[k * 2 + 1] = v; }
    if (color) { color(u, v, c); cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b; }
    if (normal) { normal(u, v, p); nor[k * 3] = p.x; nor[k * 3 + 1] = p.y; nor[k * 3 + 2] = p.z; }
  }
  const idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
    if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx);
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  else {
    g.computeVertexNormals();
    const N = g.attributes.normal.array, avg = (a, b) => { for (let q = 0; q < 3; q++) { const m = (N[a * 3 + q] + N[b * 3 + q]) / 2; N[a * 3 + q] = N[b * 3 + q] = m; } };
    if (wrapU) for (let j = 0; j <= nv; j++) avg(j * (nu + 1), j * (nu + 1) + nu);
    if (wrapV) for (let i = 0; i <= nu; i++) avg(i, nv * (nu + 1) + i);
    if (wrapU || wrapV) for (let q = 0; q < n; q++) { const l = Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1; N[q * 3] /= l; N[q * 3 + 1] /= l; N[q * 3 + 2] /= l; }
  }
  return g;
}
/** merge geometries that all have position/normal (uv, color optional) */
function merge(geos) {
  let n = 0, m = 0;
  for (const g of geos) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1), idx = new Uint32Array(m);
  let vo = 0, io = 0;
  for (const g of geos) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
    if (g.attributes.color) col.set(g.attributes.color.array, vo * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo; else for (let i = 0; i < c; i++) idx[io++] = vo + i;
    vo += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
/** planar top-down UVs for a shape geometry still in the XY plane, radius R → [0,1] */
function planarUV(g, R) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5); return g; }
function tube(points, r, seg = 24, rs = 6) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, rs, false); }

// ---------------------------------------------------------------- textures
function speckle(w, h, base, dots, seed = 1) {
  const c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (const [n, col, r0, r1] of dots) for (let i = 0; i < n; i++) {
    x.fillStyle = col; x.beginPath(); x.ellipse(rnd(seed * 997 + i) * w, rnd(seed * 991 + i + 0.5) * h, r0 + rnd(i + seed) * (r1 - r0), (r0 + rnd(i + seed + 3) * (r1 - r0)) * 0.8, rnd(i) * 3, 0, TAU); x.fill();
  }
  return c;
}
let _crust = null;
const crustCanvas = () => (_crust ||= speckle(256, 256, '#efefef', [[260, 'rgba(150,80,25,0.16)', 3, 9], [500, 'rgba(110,55,15,0.18)', 0.8, 2.2], [220, 'rgba(255,255,255,0.55)', 0.8, 2]], 3));

// ---------------------------------------------------------------- GIANT PUMPKIN
const PK = { R: 4.0, H: 7.6, N: 12, groove: 0.09, T: 0.34 };
const yRaw = (ph) => { const cp = Math.cos(ph); return PK.H / 2 * (1 + cp) + (cp < 0 ? 0.07 * PK.H * cp * cp : 0) + 0.35 * Math.exp(-(((Math.PI - ph) / 0.4) ** 2)) - 1.1 * Math.exp(-((ph / 0.42) ** 2)); };
let PK_Y0 = Infinity; for (let i = 0; i <= 600; i++) PK_Y0 = Math.min(PK_Y0, yRaw(Math.PI * i / 600));
const PK_C = new THREE.Vector3(0, yRaw(Math.PI / 2) - PK_Y0, 0);
const lobeOf = (a) => Math.floor(((((a / TAU) % 1) + 1) % 1) * PK.N);
function pkPoint(a, ph, out) {
  const s = Math.abs(Math.sin(PK.N * a / 2));
  const lobe = (1 - PK.groove * (1 - Math.pow(s, 0.45))) * (1 + 0.05 * s * (rnd(lobeOf(a) + 11) - 0.5));
  const r = PK.R * Math.pow(Math.max(Math.sin(ph), 0), 0.72) * lobe;
  return out.set(r * Math.cos(a), yRaw(ph) - PK_Y0, r * Math.sin(a));
}
const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _tu = new THREE.Vector3(), _tv = new THREE.Vector3();
function pkNormal(a, ph, out) {
  if (ph < 0.012) return out.set(0, 1, 0);
  if (ph > Math.PI - 0.012) return out.set(0, -1, 0);
  const e = 1e-3;
  pkPoint(a + e, ph, _p1); pkPoint(a - e, ph, _p2); _tu.subVectors(_p1, _p2);
  pkPoint(a, ph + e, _p1); pkPoint(a, ph - e, _p2); _tv.subVectors(_p1, _p2);
  return out.crossVectors(_tu, _tv).normalize();
}
const SK = { lobe: C(0xf68a2a), groove: C(0xc0530e), top: C(0xeaa23e), bot: C(0xb5521a) };
function skinColor(a, ph, c) {
  const s = Math.abs(Math.sin(PK.N * a / 2));
  c.copy(SK.groove).lerp(SK.lobe, Math.pow(s, 0.5)).multiplyScalar(0.95 + 0.1 * rnd(lobeOf(a) + 5));
  if (ph > 2.1) c.lerp(SK.bot, sstep(2.1, Math.PI, ph) * 0.55);
  if (ph < 0.55) c.lerp(SK.top, (1 - ph / 0.55) * 0.45);
  return c;
}
const FL = { a: C(0xf2a03a), b: C(0xf6b54e), edge: C(0xf9c463) };
function inward(p) { _p1.subVectors(p, PK_C); const l = _p1.length(); return p.copy(PK_C).addScaledVector(_p1, Math.max(0.05, 1 - PK.T / l)); }

// chunk tiling: bands in φ, pieces in a; jagged shared boundaries so the pieces tile the shell exactly
const PHI = [0, 0.5, 1.02, 1.64, 2.42, Math.PI];
const BANDS = [{ n: 1, kind: 'cap' }, { n: 6, kind: 'fly' }, { n: 7, kind: 'fly' }, { n: 6, kind: 'petal' }, { n: 1, kind: 'base' }];
function phiB(b, a) {
  if (b === 0) return 0; if (b === PHI.length - 1) return Math.PI;
  return PHI[b] + 0.065 * Math.sin(3 * a + b * 1.7) + 0.04 * Math.sin(7 * a + b * 0.9) + 0.024 * Math.sin(17 * a + b * 2.3) + 0.014 * Math.sin(37 * a + b);
}
function aB(b, k, ph) {
  const n = BANDS[b].n, kk = ((k % n) + n) % n, wrap = Math.floor(k / n);
  const base = (kk + 0.37 * b) / n * TAU + wrap * TAU;
  return n === 1 ? base : base + 0.1 * Math.sin(ph * 9 + kk * 1.3 + b) + 0.045 * Math.sin(ph * 23 + kk * 2.7 + b * 0.5) + 0.02 * Math.sin(ph * 51 + kk);
}
function apAt(b, k, s, t) {
  const mid = (PHI[b] + PHI[b + 1]) / 2;
  let a = lerp(aB(b, k, mid), aB(b, k + 1, mid), s), ph = 0;
  for (let it = 0; it < 4; it++) { ph = lerp(phiB(b, a), phiB(b + 1, a), t); a = lerp(aB(b, k, ph), aB(b, k + 1, ph), s); }
  return [a, lerp(phiB(b, a), phiB(b + 1, a), t)];
}
function chunkGeo(b, k) {
  const n = BANDS[b].n;
  const nu = Math.max(6, Math.ceil((TAU / n) / (TAU / 144))), nv = Math.max(6, Math.ceil((PHI[b + 1] - PHI[b] + 0.1) / (Math.PI / 72)));
  const AP = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) AP.push(apAt(b, k, i / nu, j / nv));
  const get = (s, t) => AP[Math.round(t * nv) * (nu + 1) + Math.round(s * nu)];
  const uvf = (s, t, o) => { const [a, ph] = get(s, t); o.set(a / TAU, ph / Math.PI); };
  const outer = gridGeo(nu, nv, (s, t, p) => { const [a, ph] = get(s, t); pkPoint(a, ph, p); }, {
    color: (s, t, c) => { const [a, ph] = get(s, t); skinColor(a, ph, c); }, normal: (s, t, o) => { const [a, ph] = get(s, t); pkNormal(a, ph, o); }, uv: uvf });
  const flesh = (s, t, c) => { const [a, ph] = get(s, t); c.copy(FL.a).lerp(FL.b, 0.5 + 0.5 * Math.sin(a * 7 + ph * 5)); };
  const clean = (s, t, o) => o.set(0.0015, 0.5); // flesh samples the clean white strip of the skin texture (no streaks)
  const inner = gridGeo(nu, nv, (s, t, p) => { const [a, ph] = get(s, t); inward(pkPoint(a, ph, p)); }, { flip: true, color: flesh, uv: clean });
  const parts = [outer, inner];
  const edge = (len, at) => gridGeo(len, 1, (u, v, p) => { const [s, t] = at(u); const [a, ph] = get(s, t); pkPoint(a, ph, p); if (v > 0.5) inward(p); }, { color: (u, v, c) => c.copy(v > 0.5 ? FL.b : FL.edge), uv: clean });
  if (b !== 0) parts.push(edge(nu, (u) => [u, 0]));
  if (b !== BANDS.length - 1) parts.push(edge(nu, (u) => [u, 1]));
  if (n > 1) { parts.push(edge(nv, (u) => [0, u])); parts.push(edge(nv, (u) => [1, u])); }
  const g = merge(parts);
  // centroid + mean outward normal of the skin
  const op = outer.attributes.position, on = outer.attributes.normal, cen = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < op.count; i++) { cen.x += op.getX(i); cen.y += op.getY(i); cen.z += op.getZ(i); nrm.x += on.getX(i); nrm.y += on.getY(i); nrm.z += on.getZ(i); }
  cen.divideScalar(op.count); nrm.normalize();
  g.translate(-cen.x, -cen.y, -cen.z);
  return { g, cen, nrm, a: apAt(b, k, 0.5, 0.5)[0] };
}
function stemGeo() {
  const H = 1.45, tw = 1.4;
  const ridge = (u, v) => Math.cos(6 * (u * TAU + tw * v));
  const rad = (v) => 0.24 + 0.16 * (1 - v) + 0.34 * Math.pow(1 - v, 5);
  const ctr = (v) => [0.42 * v * v, 0.12 * v * v];
  const side = gridGeo(60, 18, (u, v, p) => { const a = u * TAU, r = rad(v) * (1 + 0.13 * ridge(u, v)), [cx, cz] = ctr(v); p.set(cx + r * Math.cos(a), v * H - 0.1 * v * v, cz + r * Math.sin(a)); },
    { flip: true, wrapU: true, color: (u, v, c) => c.copy(C(0x3d6a20)).lerp(C(0x6e9a36), 0.5 + 0.5 * ridge(u, v)).lerp(C(0x8a7a3a), sstep(0.85, 1, v) * 0.5) });
  const top = gridGeo(60, 3, (u, v, p) => { const a = u * TAU, r = rad(1) * (1 + 0.13 * ridge(u, 1)) * (1 - v), [cx, cz] = ctr(1); p.set(cx + r * Math.cos(a), H - 0.1 + 0.03 * v, cz + r * Math.sin(a)); },
    { flip: true, color: (u, v, c) => c.copy(C(0xcdb98a)).lerp(C(0xa8955e), 0.5 + 0.5 * Math.sin(u * 40)) });
  return merge([side, top]);
}
let _leaf = null;
function leafParts() {
  if (_leaf) return _leaf;
  const c = canvas(512, 256), x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#7cbb52'); gr.addColorStop(0.7, '#4f9a35'); gr.addColorStop(1, '#3a7d27');
  x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 5; i++) { // main veins at the 5 lobe centres (polar texture: x = angle, y = radius)
    const t = [-0.8, -0.4, 0, 0.4, 0.8][i] * Math.PI, px = (t + Math.PI) / TAU * 512;
    x.strokeStyle = 'rgba(205,240,160,0.85)'; x.lineWidth = 5; x.beginPath(); x.moveTo(px, 256); x.lineTo(px, 22); x.stroke();
    x.strokeStyle = 'rgba(190,230,150,0.45)'; x.lineWidth = 2;
    for (let k = 1; k < 5; k++) { const y0 = 256 - k * 46; x.beginPath(); x.moveTo(px, y0); x.lineTo(px - 26, y0 - 40); x.moveTo(px, y0); x.lineTo(px + 26, y0 - 40); x.stroke(); }
  }
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(30,70,20,${0.05 + rnd(i) * 0.08})`; x.fillRect(rnd(i + 9) * 512, rnd(i + 19) * 256, 3, 3); }
  const S = 1.3;
  const rL = (t) => { let r = 0.72 + 0.28 * Math.pow(Math.abs(Math.cos(2.5 * t)), 0.6); r *= 1 - 0.55 * Math.exp(-(((Math.PI - Math.abs(t)) / 0.32) ** 2)); return r * (1 + 0.03 * Math.sin(38 * t)); };
  const base = rL(Math.PI) * S;
  const geo = gridGeo(110, 10, (u, v, p) => { const t = -Math.PI + u * TAU, r = rL(t) * v * S; p.set(r * Math.sin(t), r * Math.cos(t) + base, S * (0.13 * v * v - 0.05 * v ** 4 + 0.035 * Math.sin(5 * t + 1) * v * v)); });
  const mat = new THREE.MeshPhysicalMaterial({ map: tex(c), vertexColors: true, roughness: 0.62, clearcoat: 0.1, side: THREE.DoubleSide });
  return (_leaf = { geo, mat });
}

function makePumpkin() {
  const g = new THREE.Group(); g.name = 'pumpkin';
  // skin texture: one tile per lobe (soft vertical streaks + pores) → map + bump
  const sc = canvas(128, 512), x = sc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 18; i++) { const px = 10 + rnd(i) * 108; x.strokeStyle = rnd(i + 4) > 0.5 ? 'rgba(255,240,215,0.5)' : 'rgba(190,120,60,0.14)'; x.lineWidth = 2 + rnd(i + 2) * 6; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 6, 170, px - 6, 340, px + 2, 512); x.stroke(); }
  for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(140,70,15,${0.08 + rnd(i + 7) * 0.1})`; x.beginPath(); x.arc(rnd(i + 1) * 128, rnd(i + 2) * 512, 0.6 + rnd(i + 3) * 1.4, 0, TAU); x.fill(); }
  x.fillStyle = '#fff'; x.fillRect(0, 0, 5, 512);
  const skinTex = tex(sc, { repeat: [PK.N, 1] }), bump = tex(sc, { repeat: [PK.N, 1], srgb: false });
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: skinTex, bumpMap: bump, bumpScale: 0.35, roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.35 });
  const shellMat = skin.clone(); shellMat.side = THREE.DoubleSide;
  const stemMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, clearcoat: 0.1 });
  const topY = pkPoint(0, 0, new THREE.Vector3()).y;
  const sGeo = stemGeo();

  const intact = new THREE.Mesh(gridGeo(144, 72, (u, v, p) => pkPoint(u * TAU, v * Math.PI, p), { normal: (u, v, n) => pkNormal(u * TAU, v * Math.PI, n), color: (u, v, c) => skinColor(u * TAU, v * Math.PI, c) }), skin);
  const stemA = new THREE.Mesh(sGeo, stemMat); stemA.position.y = topY - 0.12; intact.add(stemA);
  g.add(intact);

  // leaves + vines on the ground (always shown)
  const L = leafParts();
  for (let i = 0; i < 5; i++) {
    const al = (i / 5) * TAU + 0.5 + (rnd(i + 40) - 0.5) * 0.5;
    const lg = new THREE.Group(); lg.position.set(Math.cos(al) * 2.35, 0.05, Math.sin(al) * 2.35); lg.rotation.y = -al - Math.PI / 2;
    const lm = new THREE.Mesh(L.geo, L.mat); lm.rotation.x = -Math.PI / 2 + 0.08; lm.rotation.z = (rnd(i + 50) - 0.5) * 0.5;
    lm.scale.setScalar(0.85 + rnd(i + 60) * 0.35); lg.add(lm); g.add(lg);
  }
  const vineMat = matte(0x4f8a2e, { roughness: 0.6, clearcoat: 0.05 });
  for (let v = 0; v < 2; v++) {
    const a0 = v ? 2.3 : 5.2, pts = [];
    for (let i = 0; i <= 8; i++) { const r = 2.2 + i * 0.55, a = a0 + Math.sin(i * 0.9 + v) * 0.25 + i * 0.05; pts.push([Math.cos(a) * r, 0.07, Math.sin(a) * r]); }
    g.add(new THREE.Mesh(tube(pts, 0.07, 40, 6), vineMat));
    const [ex, , ez] = pts[8], curl = []; // curly tendril at the tip
    for (let i = 0; i <= 30; i++) { const t = i / 30, th = t * 4 * Math.PI, r = 0.22 * (1 - 0.7 * t); curl.push([ex + Math.cos(a0) * t * 0.6 + Math.cos(th) * r * Math.sin(a0), 0.12 + r + Math.sin(th) * r, ez + Math.sin(a0) * t * 0.6 - Math.cos(th) * r * Math.cos(a0)]); }
    g.add(new THREE.Mesh(tube(curl, 0.022, 60, 5), vineMat));
  }

  // shell chunks
  const chunkG = new THREE.Group(); chunkG.visible = false; g.add(chunkG);
  const chunks = []; let ci = 0;
  for (let b = 0; b < BANDS.length; b++) for (let k = 0; k < BANDS[b].n; k++, ci++) {
    const { g: geo, cen, nrm, a } = chunkGeo(b, k);
    const mesh = new THREE.Mesh(geo, shellMat); mesh.position.copy(cen); chunkG.add(mesh);
    const c = { mesh, kind: BANDS[b].kind, p0: cen.clone() };
    if (c.kind === 'petal') {
      c.hinge = pkPoint(a, phiB(4, a) - 0.05, new THREE.Vector3());
      c.axis = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      c.th = 0.35 + 0.45 * rnd(ci * 5 + 9);
    } else if (c.kind !== 'base') {
      const ang = b === 0 ? 0.9 : Math.atan2(cen.z, cen.x) + (rnd(ci * 5 + 1) - 0.5) * 0.5;
      c.dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
      const rf = b === 0 ? 6.6 : b === 1 ? 8.2 + 2.2 * rnd(ci * 5 + 2) : 6.3 + 1.5 * rnd(ci * 5 + 2);
      const up = b === 0 || rnd(ci * 5 + 3) > 0.4;
      c.qf = new THREE.Quaternion().setFromUnitVectors(nrm, up ? Y : new THREE.Vector3(0, -1, 0));
      if (b === 0) c.qf.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.35));
      c.qf.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, rnd(ci * 5 + 4) * TAU));
      let minY = Infinity; const pp = geo.attributes.position, tv = new THREE.Vector3();
      for (let i = 0; i < pp.count; i++) { tv.fromBufferAttribute(pp, i).applyQuaternion(c.qf); minY = Math.min(minY, tv.y); }
      c.pf = new THREE.Vector3(c.dir.x * rf, -minY - 0.02, c.dir.z * rf);
      c.delay = 0.004 + 0.03 * rnd(ci * 7 + 1); c.dur = 0.34 + 0.14 * rnd(ci * 7 + 2);
      c.arc = b === 0 ? 5.5 : b === 1 ? 3 + 2.5 * rnd(ci * 7 + 3) : 1.6 + 1.6 * rnd(ci * 7 + 3);
      c.axis = new THREE.Vector3(rnd(ci * 7 + 4) - 0.5, rnd(ci * 7 + 5) - 0.5, rnd(ci * 7 + 6) - 0.5).normalize();
      c.spin = (2 + 3 * rnd(ci * 7 + 8)) * (rnd(ci * 7 + 9) > 0.5 ? 1 : -1);
      c.hop = 0.2 + 0.3 * rnd(ci * 3 + 1); c.slide = 0.25 + 0.45 * rnd(ci * 3 + 2);
    }
    if (b === 0) { const st = new THREE.Mesh(sGeo, stemMat); st.position.set(-cen.x, topY - 0.12 - cen.y, -cen.z); mesh.add(st); }
    chunks.push(c);
  }

  // pulp mound + strands inside the opened bowl
  const pulp = new THREE.Group(); pulp.visible = false; g.add(pulp);
  const pulpMat = matte(0xe8821f, { roughness: 0.4, clearcoat: 0.22, clearcoatRoughness: 0.25 });
  const strandMat = matte(0xf2a23a, { roughness: 0.4, clearcoat: 0.22 });
  const blob = new THREE.IcosahedronGeometry(1, 3);
  const mound = [];
  for (let i = 0; i < 26; i++) {
    const r = 2.1 * Math.sqrt(rnd(i + 200)), a = rnd(i + 210) * TAU, s = 0.34 + 0.26 * rnd(i + 220);
    const m = new THREE.Mesh(blob, pulpMat); m.position.set(Math.cos(a) * r, 0.42 + (2.2 - r) * 0.3, Math.sin(a) * r); m.scale.set(s * 1.35, s * 0.42, s); m.rotation.y = a; pulp.add(m); mound.push(m);
  }
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + rnd(i + 300) * 0.4, r1 = 2.9 + 0.6 * rnd(i + 310), y1 = 1.4 + 0.8 * rnd(i + 320);
    pulp.add(new THREE.Mesh(tube([[Math.cos(a) * 0.4, 1.25, Math.sin(a) * 0.4], [Math.cos(a + 0.2) * 1.7, 1.0 + 0.3 * rnd(i + 330), Math.sin(a + 0.2) * 1.7], [Math.cos(a + 0.1) * r1, y1, Math.sin(a + 0.1) * r1]], 0.035 + 0.025 * rnd(i + 340), 16, 5), strandMat));
  }
  // flying things: pulp splats (meshes), seeds + shell bits (instanced)
  const flyers = [];
  const ballistic = (i, p0, pf, o) => Object.assign({ p0, pf, delay: 0.01 + 0.06 * rnd(i + 1), dur: 0.28 + 0.22 * rnd(i + 2), arc: 1.4 + 3.2 * rnd(i + 3),
    axis: new THREE.Vector3(rnd(i + 4) - 0.5, rnd(i + 5) - 0.5, rnd(i + 6) - 0.5).normalize(), spin: 5 + 9 * rnd(i + 7), qf: new THREE.Quaternion().setFromAxisAngle(Y, rnd(i + 8) * TAU) }, o);
  for (let i = 0; i < 12; i++) {
    const a = rnd(i + 400) * TAU, rf = 3.6 + 4.2 * rnd(i + 410), r = 0.22 + 0.16 * rnd(i + 420);
    const m = new THREE.Mesh(blob, pulpMat); pulp.add(m);
    flyers.push(ballistic(i * 11 + 500, new THREE.Vector3(Math.cos(a) * 0.6, 2.4, Math.sin(a) * 0.6), new THREE.Vector3(Math.cos(a) * rf, 0.05, Math.sin(a) * rf), { mesh: m, r }));
  }
  const seedIM = new THREE.InstancedMesh(SEED().geo, SEED().mat, 90); seedIM.visible = false; g.add(seedIM);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 20; i++) { // seeds stuck in the pulp mound (static)
    const m = mound[i % mound.length], d = new THREE.Vector3(rnd(i + 600) - 0.5, 0.6 + rnd(i + 610), rnd(i + 620) - 0.5).normalize();
    _v.set(d.x * m.scale.x, d.y * m.scale.y, d.z * m.scale.z).add(m.position);
    _q.setFromUnitVectors(Y, d).multiply(_q2.setFromAxisAngle(Y, rnd(i + 630) * TAU));
    seedIM.setMatrixAt(i, _m.compose(_v, _q, _s.set(1, 1, 1)));
  }
  for (let i = 20; i < 90; i++) {
    const a = rnd(i + 700) * TAU, rf = 3.0 + 7.0 * Math.pow(rnd(i + 710), 1.3), r0 = 1.4 * rnd(i + 720);
    flyers.push(ballistic(i * 13 + 800, new THREE.Vector3(Math.cos(a) * r0, 1.2 + 2.6 * rnd(i + 730), Math.sin(a) * r0), new THREE.Vector3(Math.cos(a) * rf, 0.022, Math.sin(a) * rf), { im: seedIM, i }));
  }
  const bitIM = new THREE.InstancedMesh(rbox(1, 1, 1, 0.3, 2), matte(0xffffff, { roughness: 0.5 }), 18); bitIM.visible = false; g.add(bitIM);
  for (let i = 0; i < 18; i++) {
    const a = rnd(i + 900) * TAU, ph = 0.5 + 1.2 * rnd(i + 910), p0 = pkPoint(a, ph, new THREE.Vector3()), rf = 4.6 + 5.5 * rnd(i + 920);
    const sz = 0.3 + 0.35 * rnd(i + 930);
    bitIM.setColorAt(i, rnd(i + 940) > 0.35 ? SK.lobe : FL.b);
    flyers.push(ballistic(i * 17 + 1000, p0, new THREE.Vector3(Math.cos(a) * rf, sz * 0.16, Math.sin(a) * rf), { im: bitIM, i, scale: new THREE.Vector3(sz, sz * 0.35, sz * 0.8) }));
  }
  bitIM.instanceColor.needsUpdate = true;
  finish(g);

  function smash(u) {
    u = clamp(u ?? 0);
    const on = u > 0;
    intact.visible = !on; chunkG.visible = pulp.visible = seedIM.visible = bitIM.visible = on;
    for (const c of chunks) {
      if (c.kind === 'base') continue;
      if (c.kind === 'petal') {
        _q.setFromAxisAngle(c.axis, -c.th * E.back(clamp((u - 0.008) / 0.22)));
        c.mesh.position.copy(c.p0).sub(c.hinge).applyQuaternion(_q).add(c.hinge); c.mesh.quaternion.copy(_q);
        continue;
      }
      const s = clamp((u - c.delay) / c.dur);
      _v.set(lerp(c.p0.x, c.pf.x, s), lerp(c.p0.y, c.pf.y, s) + c.arc * 4 * s * (1 - s), lerp(c.p0.z, c.pf.z, s));
      const b = clamp((u - c.delay - c.dur) / 0.1);
      if (b > 0) { _v.y += c.hop * 4 * b * (1 - b); _v.x += c.dir.x * c.slide * E.out(b); _v.z += c.dir.z * c.slide * E.out(b); }
      _q.identity().slerp(c.qf, E.io2(s)); _q2.setFromAxisAngle(c.axis, c.spin * Math.sin(Math.PI * s));
      c.mesh.position.copy(_v); c.mesh.quaternion.multiplyQuaternions(_q2, _q);
    }
    for (const f of flyers) {
      const s = clamp((u - f.delay) / f.dur);
      _v.set(lerp(f.p0.x, f.pf.x, s), lerp(f.p0.y, f.pf.y, s) + f.arc * 4 * s * (1 - s), lerp(f.p0.z, f.pf.z, s));
      _q.identity().slerp(f.qf, s); _q2.setFromAxisAngle(f.axis, f.spin * s * (1 - s) * 4); _q.premultiply(_q2);
      if (f.mesh) {
        const k = sstep(0.88, 1, s), r = f.r;
        f.mesh.position.copy(_v); f.mesh.quaternion.copy(_q); f.mesh.scale.set(r * lerp(1, 1.7, k), r * lerp(1, 0.3, k), r * lerp(1, 1.35, k));
      } else f.im.setMatrixAt(f.i, _m.compose(_v, _q, f.scale || _s.set(1, 1, 1)));
    }
    seedIM.instanceMatrix.needsUpdate = true; bitIM.instanceMatrix.needsUpdate = true;
  }
  smash(0.5); smash(0); // fill instance matrices
  g.userData.smash = smash; g.userData.top = new THREE.Vector3(0, topY, 0);
  return g;
}

// ---------------------------------------------------------------- seeds (shared)
let _seed = null;
function SEED() {
  if (_seed) return _seed;
  const geo = new THREE.SphereGeometry(1, 14, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 0.1, p.getY(i) * 0.022, p.getZ(i) * 0.064 * (1 - 0.32 * (x * 0.5 + 0.5))); }
  geo.computeVertexNormals();
  return (_seed = { geo, mat: matte(0xf0e3c0, { roughness: 0.45, clearcoat: 0.25 }) });
}

// ---------------------------------------------------------------- bat + ball
function makeBat() {
  const g = new THREE.Group(); g.name = 'bat';
  const prof = [[0, 0], [0.085, 0], [0.112, 0.018], [0.12, 0.05], [0.1, 0.085], [0.064, 0.11], [0.057, 0.3], [0.057, 0.7], [0.063, 1.0], [0.08, 1.35], [0.108, 1.7], [0.126, 2.0], [0.131, 2.3], [0.129, 2.47], [0.115, 2.555], [0.08, 2.594], [0.03, 2.604], [0, 2.605]].map(([r, y]) => new THREE.Vector2(r, y));
  const c = canvas(128, 512), x = c.getContext('2d'); x.fillStyle = '#e4b679'; x.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 40; i++) { const px = rnd(i) * 128; x.strokeStyle = `rgba(${rnd(i + 1) > 0.5 ? '150,95,45' : '250,215,160'},${0.12 + rnd(i + 2) * 0.18})`; x.lineWidth = 1 + rnd(i + 3) * 3; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 5, 170, px - 5, 340, px, 512); x.stroke(); }
  const wood = new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), wood));
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.0615, 0.0615, 0.55, 24, 1, true), fabric(0x2a2a30, { roughness: 0.9 })); tape.position.y = 0.42; g.add(tape);
  g.userData.grip = new THREE.Vector3(0, 0.35, 0); g.userData.tip = new THREE.Vector3(0, 2.6, 0);
  return finish(g);
}
function makeBall() {
  const g = new THREE.Group(); g.name = 'ball';
  const R = 0.125;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), matte(0xf5f2ea, { roughness: 0.6, clearcoat: 0.1 })));
  const k = 0.22, M = 46, seam = (t, o) => o.set((1 - k) * Math.cos(t) + k * Math.cos(3 * t), (1 - k) * Math.sin(t) - k * Math.sin(3 * t), 2 * Math.sqrt(k * (1 - k)) * Math.sin(2 * t));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), matte(0xd5262b, { roughness: 0.55 }), M * 2);
  const p = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), d = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(), s = new THREE.Matrix4();
  for (let i = 0; i < M; i++) {
    const t = (i + 0.5) / M * TAU;
    seam(t, p); seam(t + 1e-3, T); seam(t - 1e-3, N); T.sub(N).normalize(); N.copy(p).normalize(); B.crossVectors(N, T);
    for (const sd of [-1, 1]) {
      d.copy(B).multiplyScalar(sd).addScaledVector(T, 0.75).normalize(); z.crossVectors(d, N);
      m.makeBasis(d, N, z).multiply(s.makeScale(0.019, 0.005, 0.0055)).setPosition(N.x * R * 1.001 + B.x * sd * 0.0105, N.y * R * 1.001 + B.y * sd * 0.0105, N.z * R * 1.001 + B.z * sd * 0.0105);
      im.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m);
    }
  }
  g.add(im);
  const sp = []; for (let i = 0; i < 120; i++) { seam(i / 120 * TAU, p); sp.push(p.clone().multiplyScalar(R * 0.999)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp, true), 240, 0.0022, 5, true), matte(0xd9c8c0, { roughness: 0.7 })));
  return finish(g);
}

// ---------------------------------------------------------------- pies + server + crumbs
const PIE = { fillR: 0.875, surfaceY: 0.31, plateTop: 0.075, N: 26 };
let _pie = null;
function pieShared() {
  if (_pie) return _pie;
  const plateProf = [[0, 0], [0.95, 0], [1.0, 0.012], [1.07, 0.05], [1.17, 0.1], [1.25, 0.13], [1.275, 0.143], [1.262, 0.154], [1.18, 0.13], [1.04, 0.089], [0.96, 0.077], [0, 0.075]].map(([r, y]) => new THREE.Vector2(r, y));
  const plate = new THREE.LatheGeometry(plateProf, 72), pp = plate.attributes.position, pc = new Float32Array(pp.count * 3);
  const well = C(0x9fcaf3), rim = C(0x3d7fd6), tmp = new THREE.Color();
  for (let i = 0; i < pp.count; i++) { const r = Math.hypot(pp.getX(i), pp.getZ(i)); tmp.copy(well).lerp(rim, sstep(0.9, 1.12, r)); pc[i * 3] = tmp.r; pc[i * 3 + 1] = tmp.g; pc[i * 3 + 2] = tmp.b; }
  plate.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const plateMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.3, clearcoatRoughness: 0.15 });
  const N = PIE.N;
  const wall = gridGeo(144, 6, (u, v, p) => { const a = u * TAU, r = lerp(0.84, 0.955, v) * (1 + 0.014 * Math.cos(36 * a)); p.set(r * Math.cos(a), lerp(PIE.plateTop, 0.34, v), r * Math.sin(a)); },
    { flip: true, wrapU: true, color: (u, v, c) => c.copy(C(0xe9b46c)).lerp(C(0xcc8640), v), uv: (u, v, o) => o.set(u * 12, v) });
  const wave = (a) => { const c = Math.cos(N * a); return Math.sign(c) * Math.pow(Math.abs(c), 0.6); };
  const rimG = gridGeo(N * 8, 18, (u, v, p) => {
    const a = u * TAU, b = v * TAU, w0 = wave(a), cb = Math.cos(b), sb = Math.sin(b), out = Math.max(0, cb);
    const w = 0.102 * (1 + 0.36 * w0 * out * out), h = 0.074 * (1 + 0.1 * w0), r = 0.928 + 0.01 * w0 + w * cb;
    p.set(r * Math.cos(a), 0.352 + h * sb + 0.014 * w0 * Math.max(0, sb), r * Math.sin(a));
  }, { flip: true, wrapU: true, wrapV: true, uv: (u, v, o) => o.set(u * N, v * 2),
    color: (u, v, c) => { const toast = (0.5 + 0.5 * wave(u * TAU)) * Math.pow(Math.max(0, Math.sin(v * TAU)), 0.6); c.copy(C(0xe8b062)).lerp(C(0xb4652a), toast * 0.95); } });
  const crustMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tex(crustCanvas()), bumpMap: tex(crustCanvas(), { srgb: false }), bumpScale: 0.8, roughness: 0.62, clearcoat: 0.08 });
  const fillMat = (hole) => new THREE.MeshPhysicalMaterial({ map: tex(fillingCanvas(hole)), roughness: 0.2, clearcoat: 0.3, clearcoatRoughness: 0.08 });
  return (_pie = { plate, plateMat, wall, rimG, crustMat, fillMat });
}
function fillingCanvas(hole) {
  const S = 1024, c = canvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#ea8a30'); g.addColorStop(0.72, '#e2802a'); g.addColorStop(0.9, '#cf6a1f'); g.addColorStop(1, '#b6561a');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 180; i++) { x.fillStyle = rnd(i) > 0.5 ? 'rgba(255,175,90,0.09)' : 'rgba(170,80,20,0.08)'; x.beginPath(); x.ellipse(rnd(i + 1) * S, rnd(i + 2) * S, 20 + rnd(i + 3) * 70, 12 + rnd(i + 4) * 40, rnd(i + 5) * 3, 0, TAU); x.fill(); }
  for (let i = 0; i < 70; i++) { x.strokeStyle = 'rgba(150,70,20,0.28)'; x.lineWidth = 1.5; x.beginPath(); x.arc(rnd(i + 31) * S, rnd(i + 37) * S, 2 + rnd(i + 41) * 5, 0, TAU); x.stroke(); }
  if (hole) { // cracks radiating from the hole
    const hx = (hole.x / (2 * PIE.fillR) + 0.5) * S, hy = (1 - (-hole.z / (2 * PIE.fillR) + 0.5)) * S;
    x.strokeStyle = 'rgba(110,45,10,0.7)'; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      let a = k / 6 * TAU + rnd(k + 70) * 0.8, px = hx + Math.cos(a) * 60, py = hy + Math.sin(a) * 40;
      const len = 50 + rnd(k + 80) * 120;
      x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < 6; s++) { a += (rnd(k * 9 + s) - 0.5) * 0.9; px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; x.lineTo(px, py); }
      x.lineWidth = 4; x.stroke();
    }
  }
  return c;
}
function makePie(withHole) {
  const g = new THREE.Group(); g.name = withHole ? 'pieNext' : 'pieHero';
  const P = pieShared();
  g.add(new THREE.Mesh(P.plate, P.plateMat));
  g.add(new THREE.Mesh(P.wall, P.crustMat));
  g.add(new THREE.Mesh(P.rimG, P.crustMat));
  const hole = withHole ? new THREE.Vector3(0.28, 0, 0.12) : null;
  const disc = new THREE.Shape(); disc.absarc(0, 0, PIE.fillR, 0, TAU, false);
  let holePts = null;
  if (hole) {
    holePts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = 1 + 0.35 * (rnd(i + 90) - 0.5); holePts.push(new THREE.Vector2(hole.x + Math.cos(a) * 0.17 * r, -hole.z + Math.sin(a) * 0.1 * r)); }
    disc.holes.push(new THREE.Path(holePts));
  }
  const fg = planarUV(new THREE.ShapeGeometry(disc, 96), PIE.fillR); fg.rotateX(-Math.PI / 2);
  const fill = new THREE.Mesh(fg, P.fillMat(hole)); fill.position.y = PIE.surfaceY; g.add(fill);
  if (hole) {
    const D = 0.1, sh = 0.62, cx = hole.x, cz = hole.z;
    const at = (u, v, p) => { const n = holePts.length, f = u * n, i0 = Math.floor(f) % n, i1 = (i0 + 1) % n, t = f - Math.floor(f); const x = lerp(holePts[i0].x, holePts[i1].x, t), z = -lerp(holePts[i0].y, holePts[i1].y, t); const k = lerp(1, sh, v); p.set(cx + (x - cx) * k, PIE.surfaceY - D * v, cz + (z - cz) * k); };
    const goo = matte(0xb0501a, { roughness: 0.25, clearcoat: 0.3, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(gridGeo(holePts.length * 3, 2, at), goo));
    const floor = new THREE.Shape(holePts.map((p) => new THREE.Vector2(cx + (p.x - cx) * sh, -cz + (p.y + cz) * sh)));
    const flg = new THREE.ShapeGeometry(floor); flg.rotateX(-Math.PI / 2); const fl = new THREE.Mesh(flg, matte(0x9a4314, { roughness: 0.3 })); fl.position.y = PIE.surfaceY - D; g.add(fl);
  }
  g.userData.surfaceY = PIE.surfaceY; if (hole) g.userData.hole = hole.clone().setY(PIE.surfaceY);
  return finish(g);
}
function makeServer() {
  const g = new THREE.Group(); g.name = 'spoon';
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe3e7ec, metalness: 0.45, roughness: 0.26, clearcoat: 0.3, clearcoatRoughness: 0.1 });
  const s = new THREE.Shape();
  s.moveTo(-0.07, 0); s.lineTo(-0.2, 0.1); s.lineTo(-0.215, 0.2); s.lineTo(-0.075, 0.64); s.quadraticCurveTo(0, 0.77, 0.075, 0.64);
  for (let i = 1; i <= 11; i++) { const t = i / 11; s.lineTo(lerp(0.075, 0.215, t) + (i % 2 ? 0.014 : 0), lerp(0.64, 0.2, t)); }
  s.lineTo(0.2, 0.1); s.lineTo(0.07, 0); s.closePath();
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 10 });
  const blade = new THREE.Mesh(bg, steel); blade.position.set(0, 0.86, -0.078); g.add(blade);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.165, 12), steel); neck.position.set(0, 0.805, -0.035); neck.rotation.x = -0.4636; g.add(neck);
  const handle = new THREE.Mesh(rbox(0.12, 0.7, 0.075, 0.035), matte(0x2f6fd6, { roughness: 0.4, clearcoat: 0.3 })); handle.position.y = 0.37; g.add(handle);
  const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), steel); fer.position.y = 0.735; fer.scale.z = 0.7; g.add(fer);
  g.userData.grip = new THREE.Vector3(0, 0.3, 0); g.userData.tip = new THREE.Vector3(0, 1.62, -0.07);
  return finish(g);
}
function makeCrumbs() {
  const g = new THREE.Group(); g.name = 'crumbs';
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tex(crustCanvas()), bumpMap: tex(crustCanvas(), { srgb: false }), bumpScale: 0.6, roughness: 0.65, clearcoat: 0.05 });
  const a = new THREE.InstancedMesh(rbox(1, 1, 1, 0.3, 2), mat, 84), b = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.62, 0), mat, 28);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  const put = (im, i, seed) => {
    const r = 0.07 + 0.73 * Math.pow(rnd(seed + 1), 1.5), an = rnd(seed + 2) * TAU, sz = lerp(0.04, 0.12, Math.pow(rnd(seed + 3), 1.4));
    s.set(sz * (0.8 + 0.5 * rnd(seed + 4)), sz * (0.5 + 0.35 * rnd(seed + 5)), sz * (0.7 + 0.5 * rnd(seed + 6)));
    p.set(Math.cos(an) * r, s.y * 0.42, Math.sin(an) * r);
    q.setFromEuler(e.set((rnd(seed + 7) - 0.5) * 0.5, rnd(seed + 8) * TAU, (rnd(seed + 9) - 0.5) * 0.5));
    im.setMatrixAt(i, m.compose(p, q, s)); im.setColorAt(i, c.set(0xe6ad60).lerp(C(0xbd7431), rnd(seed + 10)));
  };
  for (let i = 0; i < 84; i++) put(a, i, i * 13 + 1);
  for (let i = 0; i < 28; i++) put(b, i, i * 17 + 2000);
  a.instanceColor.needsUpdate = b.instanceColor.needsUpdate = true;
  g.add(a, b);
  return finish(g);
}

// ---------------------------------------------------------------- jellybean, toy car
function makeJellybean() {
  const g = new THREE.Group(); g.name = 'jellybean';
  const geo = new THREE.SphereGeometry(1, 48, 24), p = geo.attributes.position, n = geo.attributes.normal;
  const sx = 0.275, sy = 0.15, sz = 0.155, k = 0.075;
  let minY = Infinity;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    p.setXYZ(i, x * sx, y * sy + k * x * x, z * sz); minY = Math.min(minY, y * sy + k * x * x);
    const tx = nx / sx - 2 * k * x * ny / (sx * sy), ty = ny / sy, tz = nz / sz, l = Math.hypot(tx, ty, tz); n.setXYZ(i, tx / l, ty / l, tz / l);
  }
  geo.translate(0, -minY, 0);
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xe1202b, roughness: 0.16, clearcoat: 0.3, clearcoatRoughness: 0.05, sheen: 0.3, sheenColor: new THREE.Color(0xff8080) })));
  return finish(g);
}
function makeToyCar() {
  const g = new THREE.Group(); g.name = 'toyCar';
  const red = matte(0xe23a2f, { roughness: 0.38, clearcoat: 0.3 }), tire = matte(0x26262b, { roughness: 0.75, clearcoat: 0 }), hub = matte(0xf6d23c), grey = matte(0xc9ced6, { metalness: 0.3 }), seatM = fabric(0x2c3346), lamp = new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffe27a, emissiveIntensity: 0.6, roughness: 0.3 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  add(rbox(0.64, 0.24, 1.2, 0.09), red, 0, 0.28, 0);
  add(rbox(0.6, 0.15, 0.42, 0.07), red, 0, 0.43, 0.37);
  add(rbox(0.6, 0.22, 0.28, 0.08), red, 0, 0.46, -0.45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 28), tire, sx * 0.335, 0.15, sz * 0.38, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.078, 0.078, 0.106, 20), hub, sx * 0.335, 0.15, sz * 0.38, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.112, 12), grey, sx * 0.335, 0.15, sz * 0.38, 0, 0, Math.PI / 2);
  }
  add(rbox(0.42, 0.07, 0.3, 0.03), seatM, 0, 0.425, -0.16);
  add(rbox(0.42, 0.3, 0.07, 0.03), seatM, 0, 0.57, -0.33, -0.15);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.4, roughness: 0.05, clearcoat: 0.3, depthWrite: false });
  add(new THREE.BoxGeometry(0.5, 0.19, 0.012), glass, 0, 0.6, 0.165, -0.38);
  add(rbox(0.54, 0.03, 0.035, 0.012), grey, 0, 0.69, 0.13, -0.38);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), grey, 0, 0.52, 0.1, -0.6);
  add(new THREE.TorusGeometry(0.085, 0.016, 8, 28), tire, 0, 0.6, 0.05, -0.5);
  add(rbox(0.68, 0.07, 0.07, 0.03), grey, 0, 0.2, 0.62);
  add(rbox(0.68, 0.07, 0.07, 0.03), grey, 0, 0.2, -0.62);
  for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.05, 16, 10), lamp, sx * 0.2, 0.32, 0.6).scale.set(1, 1, 0.6);
  g.userData.seat = new THREE.Vector3(0, 0.46, -0.16);
  return finish(g);
}

// ---------------------------------------------------------------- ribbon (MOST HONEST KID)
function makeRibbon() {
  const g = new THREE.Group(); g.name = 'ribbon';
  const ring = (r0, r1, z, hex, N, seed) => {
    const tri = (t) => 2 * Math.abs(2 * (t - Math.floor(t + 0.5))) - 1;
    const geo = gridGeo(N * 4, 4, (u, v, p) => { const a = u * TAU, r = lerp(r0, r1 + 0.012 * Math.cos(N * a + seed), v); p.set(r * Math.cos(a), r * Math.sin(a), z + 0.018 * tri(u * N) * (0.25 + v) - 0.02 * v); }, { flip: true, wrapU: true });
    return new THREE.Mesh(geo, fabric(hex, { side: THREE.DoubleSide, sheen: 0.9, sheenRoughness: 0.35, roughness: 0.55, bumpScale: 0.2 }));
  };
  const tailS = new THREE.Shape(); tailS.moveTo(-0.075, 0); tailS.lineTo(0.075, 0); tailS.lineTo(0.075, -0.58); tailS.lineTo(0, -0.5); tailS.lineTo(-0.075, -0.58); tailS.closePath();
  const tg = new THREE.ExtrudeGeometry(tailS, { depth: 0.012, bevelEnabled: false, steps: 1, curveSegments: 4 });
  const tmat = fabric(0x2858c8, { sheen: 0.9, sheenRoughness: 0.35, roughness: 0.55, bumpScale: 0.2 });
  for (const sx of [-1, 1]) { const t = new THREE.Mesh(tg, tmat); t.position.set(sx * 0.07, -0.08, -0.05); t.rotation.z = sx * 0.28; g.add(t); }
  g.add(ring(0.17, 0.36, -0.02, 0x2453bd, 36, 0));
  g.add(ring(0.15, 0.265, 0.025, 0x3f7ff0, 30, 1));
  const c = canvas(512, 512), x = c.getContext('2d');
  x.fillStyle = '#e5ad2f'; x.beginPath(); x.arc(256, 256, 256, 0, TAU); x.fill();
  x.fillStyle = '#1f43a6'; x.beginPath(); x.arc(256, 256, 226, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(255,220,120,0.9)'; x.lineWidth = 5; x.setLineDash([10, 10]); x.beginPath(); x.arc(256, 256, 206, 0, TAU); x.stroke(); x.setLineDash([]);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const [txt, y, sz] of [['MOST', 160, 104], ['HONEST', 262, 116], ['KID', 364, 112]]) {
    x.font = `${sz}px "Lilita One", "Montserrat", sans-serif`; x.lineWidth = 14; x.strokeStyle = '#102a70'; x.strokeText(txt, 256, y); x.fillStyle = '#ffd84a'; x.fillText(txt, 256, y);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 64), new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.45, clearcoat: 0.3 })); disc.position.z = 0.045; g.add(disc);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 48), matte(0xe5ad2f)); back.rotation.x = Math.PI / 2; back.position.z = 0.023; g.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 64), new THREE.MeshPhysicalMaterial({ color: 0xf0b938, metalness: 0.35, roughness: 0.3, clearcoat: 0.3 })); rim.position.z = 0.045; g.add(rim);
  return finish(g);
}

// ---------------------------------------------------------------- birthday cake
function makeCake() {
  const g = new THREE.Group(); g.name = 'cake';
  const R = 0.95, H = 0.82, Y0 = 0.07, D = THREE.MathUtils.degToRad;
  const th0 = D(125), th1 = D(350); // remaining arc (three.js cylinder θ: 0 → +Z, x = r·sinθ); eaten wedge = front-right
  const plateProf = [[0, 0], [1.0, 0], [1.06, 0.02], [1.15, 0.055], [1.17, 0.07], [1.12, 0.075], [0, 0.07]].map(([r, y]) => new THREE.Vector2(r, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(plateProf, 72), matte(0xf7f3ee, { roughness: 0.3, clearcoat: 0.3 })));
  const frost = matte(0xf6a8c3, { roughness: 0.55, clearcoat: 0.12 });
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true, th0, th1 - th0), frost); side.position.y = Y0 + H / 2; g.add(side);
  const top = new THREE.Shape(); top.moveTo(0, 0);
  for (let i = 0; i <= 72; i++) { const th = lerp(th0, th1, i / 72); top.lineTo(R * Math.sin(th), -R * Math.cos(th)); }
  top.closePath();
  const tg = planarUV(new THREE.ShapeGeometry(top), R); tg.rotateX(-Math.PI / 2);
  const tc = speckle(256, 256, '#f7b0c9', [[40, 'rgba(255,255,255,0.18)', 10, 30], [40, 'rgba(220,110,150,0.10)', 8, 24]], 5);
  const topM = new THREE.Mesh(tg, new THREE.MeshPhysicalMaterial({ map: tex(tc), roughness: 0.55, clearcoat: 0.12 })); topM.position.y = Y0 + H; g.add(topM);
  // cut faces: sponge / jam / cream layers, frosting skin at top + rim
  const cc = canvas(256, 256), x = cc.getContext('2d');
  const band = (y0, y1, col) => { x.fillStyle = col; x.fillRect(0, 256 * (1 - y1), 256, 256 * (y1 - y0)); };
  band(0, 1, '#f3d48c'); band(0.27, 0.33, '#e0466e'); band(0.33, 0.37, '#fff7ee'); band(0.6, 0.66, '#e0466e'); band(0.66, 0.7, '#fff7ee'); band(0.93, 1, '#f6a8c3');
  for (let i = 0; i < 260; i++) { const yy = rnd(i + 5) * 256; if (yy < 18) continue; x.fillStyle = `rgba(190,140,60,${0.25 + rnd(i) * 0.3})`; x.beginPath(); x.arc(rnd(i + 3) * 240, yy, 1 + rnd(i + 4) * 2.5, 0, TAU); x.fill(); }
  x.fillStyle = '#f6a8c3'; x.fillRect(244, 0, 12, 256);
  const cutMat = new THREE.MeshPhysicalMaterial({ map: tex(cc), roughness: 0.7, side: THREE.DoubleSide });
  for (const th of [th0, th1]) {
    const geo = new THREE.BufferGeometry(), xx = R * Math.sin(th), zz = R * Math.cos(th);
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, Y0, 0, xx, Y0, zz, xx, Y0 + H, zz, 0, Y0 + H, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, cutMat));
  }
  // piping: white kisses along the top rim, pink pearls along the bottom
  const kiss = new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.08, 0.03], [0.06, 0.07], [0.034, 0.1], [0.012, 0.13], [0, 0.135]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
  const nk = 26, km = new THREE.InstancedMesh(kiss, matte(0xfff6f1, { roughness: 0.5 }), nk), pm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), matte(0xfbd3e1, { roughness: 0.45 }), 34);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < nk; i++) { const th = lerp(th0 + 0.06, th1 - 0.06, i / (nk - 1)); q.setFromAxisAngle(Y, i * 0.7); km.setMatrixAt(i, m.compose(new THREE.Vector3((R - 0.08) * Math.sin(th), Y0 + H - 0.01, (R - 0.08) * Math.cos(th)), q, new THREE.Vector3(1, 1, 1))); }
  for (let i = 0; i < 34; i++) { const th = lerp(th0 + 0.04, th1 - 0.04, i / 33); pm.setMatrixAt(i, m.makeTranslation(R * Math.sin(th), Y0 + 0.045, R * Math.cos(th))); }
  g.add(km, pm);
  // plaque "HAPPY BIRTHDAY / GRANDMA" stuck in the back of the cake
  const pc = canvas(1024, 440), px = pc.getContext('2d');
  px.textAlign = 'center'; px.textBaseline = 'middle'; px.lineJoin = 'round';
  for (const [t, y, s] of [['HAPPY BIRTHDAY', 140, 138], ['GRANDMA', 310, 168]]) { px.font = `${s}px "Lilita One", "Montserrat", sans-serif`; px.lineWidth = 16; px.strokeStyle = '#ffffff'; px.strokeText(t, 512, y); px.fillStyle = '#d23a72'; px.fillText(t, 512, y); }
  const plaque = new THREE.Group(); plaque.position.set(-0.05, Y0 + H + 0.42, -0.42); plaque.rotation.x = -0.12; g.add(plaque);
  for (const sx of [-0.3, 0.3]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8), matte(0xfff8ee)); st.position.set(sx, -0.33, -0.01); plaque.add(st); }
  plaque.add(new THREE.Mesh(rbox(1.08, 0.46, 0.05, 0.03), matte(0xfff3e4, { roughness: 0.45, clearcoat: 0.2 })));
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.43), new THREE.MeshPhysicalMaterial({ map: tex(pc), transparent: true, roughness: 0.4, clearcoat: 0.3, polygonOffset: true, polygonOffsetFactor: -2 })); decal.position.z = 0.028; plaque.add(decal);
  // candles + flames
  const flames = [];
  const sc = canvas(64, 256), sx = sc.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, 64, 256);
  for (let i = -4; i < 12; i++) { sx.fillStyle = '#7fb6f2'; sx.beginPath(); sx.moveTo(0, i * 32); sx.lineTo(64, i * 32 + 40); sx.lineTo(64, i * 32 + 54); sx.lineTo(0, i * 32 + 14); sx.fill(); }
  const candleM = matte(0xffffff, { map: tex(sc), roughness: 0.5 });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }), coreM = new THREE.MeshBasicMaterial({ color: 0xfff6d8, toneMapped: false });
  const fGeo = new THREE.SphereGeometry(1, 16, 12); { const fp = fGeo.attributes.position; for (let i = 0; i < fp.count; i++) { const yy = fp.getY(i); const k = yy > 0 ? 1 - 0.75 * yy : 1; fp.setXYZ(i, fp.getX(i) * k, yy * (yy > 0 ? 1.9 : 1), fp.getZ(i) * k); } fGeo.computeVertexNormals(); }
  for (const [cx, cz] of [[-0.8, 0.14], [-0.74, -0.28], [-0.6, 0.5]]) {
    const cg = new THREE.Group(); cg.position.set(cx, Y0 + H, cz); g.add(cg);
    const cm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.3, 16), candleM); cm.position.y = 0.15; cg.add(cm);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 6), matte(0x222222)); wick.position.y = 0.32; cg.add(wick);
    const fl = new THREE.Mesh(fGeo, flameM); fl.scale.setScalar(0.03); fl.position.y = 0.37; cg.add(fl);
    const core = new THREE.Mesh(fGeo, coreM); core.scale.setScalar(0.014); core.position.y = 0.358; cg.add(core);
    flames.push(fl, core);
  }
  // crumbs where the wedge was eaten
  const cm2 = new THREE.InstancedMesh(rbox(1, 1, 1, 0.3, 2), matte(0xffffff, { roughness: 0.7 }), 16), cl = new THREE.Color();
  for (let i = 0; i < 16; i++) {
    const th = lerp(D(-5), D(115), rnd(i + 70)), r = 0.3 + 0.78 * rnd(i + 71), s = 0.05 + 0.06 * rnd(i + 72);
    q.setFromAxisAngle(Y, rnd(i + 73) * TAU); cm2.setMatrixAt(i, m.compose(new THREE.Vector3(r * Math.sin(th), 0.075 + s * 0.35, r * Math.cos(th)), q, new THREE.Vector3(s, s * 0.8, s * 1.1)));
    cm2.setColorAt(i, cl.set(rnd(i + 74) > 0.3 ? 0xf1cf86 : 0xf6a8c3));
  }
  cm2.instanceColor.needsUpdate = true; g.add(cm2);
  finish(g); for (const f of flames) f.castShadow = false;
  g.userData.setLit = (k = 1) => { for (const f of flames) f.visible = k > 0.01; };
  return g;
}

// ---------------------------------------------------------------- moon nightlight
function crescent(r0, r1, cx, cy, n = 40) {
  const mod = (v) => ((v % TAU) + TAU) % TAU;
  const d = Math.hypot(cx, cy), x0 = (d * d + r0 * r0 - r1 * r1) / (2 * d), dl = Math.acos(clamp(x0 / r0, -1, 1)), pc = Math.atan2(cy, cx);
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const t = pc + dl + (TAU - 2 * dl) * i / n; if (i) s.lineTo(r0 * Math.cos(t), r0 * Math.sin(t)); else s.moveTo(r0 * Math.cos(t), r0 * Math.sin(t)); }
  const Ex = r0 * Math.cos(pc - dl), Ey = r0 * Math.sin(pc - dl), Sx = r0 * Math.cos(pc + dl), Sy = r0 * Math.sin(pc + dl);
  const gE = Math.atan2(Ey - cy, Ex - cx), gS = Math.atan2(Sy - cy, Sx - cx);
  let span = mod(gS - gE); const dir = mod(pc + Math.PI - gE) < span ? 1 : -1; if (dir < 0) span = TAU - span;
  for (let i = 1; i < n; i++) { const t = gE + dir * span * i / n; s.lineTo(cx + r1 * Math.cos(t), cy + r1 * Math.sin(t)); }
  s.closePath();
  return s;
}
function makeNightlight() {
  const g = new THREE.Group(); g.name = 'nightlight';
  const plug = new THREE.Mesh(rbox(0.3, 0.4, 0.1, 0.045), matte(0xf4f1ea, { roughness: 0.45 })); plug.position.set(0, 0, 0.05); g.add(plug);
  const moonM = new THREE.MeshStandardMaterial({ color: 0xffe48a, emissive: 0xffc24a, emissiveIntensity: 0.1, roughness: 0.45 });
  const mg = new THREE.ExtrudeGeometry(crescent(0.27, 0.225, 0.13, 0.05), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 3, curveSegments: 24 });
  const moon = new THREE.Mesh(mg, moonM); moon.position.set(-0.02, 0.03, 0.12); g.add(moon);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 14, Math.PI), matte(0x8a5a1c)); eye.rotation.z = Math.PI; eye.position.set(-0.161, 0.006, 0.2); g.add(eye);
  const gc = canvas(128, 128), gx = gc.getContext('2d'), gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,214,140,0.9)'); gr.addColorStop(0.35, 'rgba(255,190,100,0.35)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.position.set(-0.05, 0.02, 0.22); glow.scale.setScalar(1.0); g.add(glow);
  const light = new THREE.PointLight(0xffb45e, 0, 6, 1.7); light.position.set(0, 0.05, 0.6); g.add(light);
  finish(g);
  g.userData.light = light;
  g.userData.setOn = (k = 1) => { k = clamp(k); moonM.emissiveIntensity = 0.1 + 0.85 * k; glow.material.opacity = 0.35 * k; glow.visible = k > 0.01; light.intensity = 1.6 * k; light.visible = k > 0.01; };
  g.userData.setOn(0);
  return g;
}

// ---------------------------------------------------------------- seeds on Max's head, poof
function makeHeadSeeds() {
  const g = new THREE.Group(); g.name = 'seeds';
  const S = SEED(), n = 30, im = new THREE.InstancedMesh(S.geo, S.mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), ax = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = (rnd(i * 3 + 1) - 0.5) * 1.16, z = (rnd(i * 3 + 2) - 0.5) * 1.12;
    const ex = Math.max(0, Math.abs(x) - 0.42), ez = Math.max(0, Math.abs(z) - 0.42), e = Math.min(0.19, Math.hypot(ex, ez));
    const drop = 0.2 - Math.sqrt(0.04 - e * e), tilt = Math.asin(e / 0.2);
    p.set(x, 0.018 - drop + 0.012 * (i % 3), z);
    ax.set(ez * Math.sign(z), 0, -ex * Math.sign(x)); if (ax.lengthSq() > 0) ax.normalize(); else ax.set(1, 0, 0);
    q.setFromAxisAngle(ax, tilt).multiply(q2.setFromAxisAngle(Y, rnd(i + 40) * TAU)).multiply(q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (rnd(i + 41) - 0.5) * 0.4));
    im.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
  g.add(im);
  const pulpM = matte(0xf2952c, { roughness: 0.3, clearcoat: 0.3 }), blob = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(blob, pulpM); const s = 0.07 + 0.06 * rnd(i + 80); b.position.set((rnd(i + 81) - 0.5) * 0.8, 0.02, (rnd(i + 82) - 0.5) * 0.8); b.scale.set(s * 1.4, s * 0.5, s); b.rotation.y = rnd(i + 83) * 3; g.add(b); }
  const strM = matte(0xf7b648, { roughness: 0.35, clearcoat: 0.3 });
  g.add(new THREE.Mesh(tube([[0.3, 0.03, 0.1], [0.55, 0.0, 0.18], [0.66, -0.12, 0.22], [0.68, -0.38, 0.2]], 0.028, 20, 5), strM));
  g.add(new THREE.Mesh(tube([[-0.25, 0.03, -0.2], [-0.55, 0.0, -0.3], [-0.66, -0.15, -0.32], [-0.67, -0.3, -0.28]], 0.024, 20, 5), strM));
  g.add(new THREE.Mesh(tube([[-0.1, 0.03, 0.25], [-0.2, 0.01, 0.52], [-0.24, -0.08, 0.63], [-0.26, -0.2, 0.65]], 0.02, 20, 5), strM));
  return finish(g);
}
function starTex(points) {
  const c = canvas(128, 128), x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,210,0.9)'); gr.addColorStop(0.4, 'rgba(255,230,120,0.25)'); gr.addColorStop(1, 'rgba(255,230,120,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  x.beginPath();
  const n = points * 2, ro = 58, ri = points === 5 ? 24 : 9;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * Math.PI / points, r = i % 2 ? ri : ro; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  x.closePath(); x.fillStyle = points === 5 ? '#ffe04a' : '#ffffff'; x.fill();
  if (points === 5) { x.lineWidth = 5; x.strokeStyle = '#fff6c0'; x.stroke(); }
  return new THREE.CanvasTexture(c);
}
function makePoof() {
  const g = new THREE.Group(); g.name = 'poof';
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 1, transparent: true, depthWrite: false });
  const lump = (x, y, z, r) => new THREE.IcosahedronGeometry(r, 2).translate(x, y, z);
  const geo = merge([lump(0, 0, 0, 1), lump(0.75, -0.2, 0.15, 0.7), lump(-0.7, -0.25, -0.1, 0.68), lump(0.1, 0.45, -0.35, 0.6)]), puffs = [];
  const RINGS = [[14, 0.3, 0.25, 2.9], [11, 1.6, 0.5, 2.6], [8, 2.9, 0.45, 2.2]]; // [count, y, y jitter, end radius]
  let i = 0;
  RINGS.forEach(([n, y0, yj, r1], ring) => { for (let k = 0; k < n; k++, i++) {
    const m = new THREE.Mesh(geo, puffMat); g.add(m);
    puffs.push({ m, a: (k + ring * 0.5) / n * TAU + (rnd(i) - 0.5) * 0.3, y: y0 + rnd(i + 3) * yj, r1: r1 + rnd(i + 5) * 0.6, s: (ring === 0 ? 0.36 : 0.42) + rnd(i + 7) * 0.22, d: rnd(i + 9) * 0.06 });
  } });
  const t5 = starTex(5), t4 = starTex(4), stars = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 ? t4 : t5, transparent: true, depthWrite: false, toneMapped: false })); g.add(sp);
    const a = rnd(i + 100) * TAU, el = (rnd(i + 101) - 0.3) * 1.2;
    stars.push({ sp, dir: new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), r1: 1.6 + 1.6 * rnd(i + 102), s: (i % 3 ? 0.7 : 1.1) * (0.7 + 0.5 * rnd(i + 103)), d: rnd(i + 104) * 0.12, spin: (rnd(i + 105) - 0.5) * 6 });
  }
  g.userData.update = (u) => {
    u = clamp(u ?? 0); const live = u > 0 && u < 1;
    puffMat.opacity = 1 - sstep(0.2, 0.72, u);
    for (const p of puffs) {
      const k = clamp((u - p.d) / (1 - p.d)), r = lerp(0.55, p.r1, E.outExpo(k)), s = p.s * E.out(clamp(k * 5)) * (1 - 0.6 * k);
      p.m.visible = live && s > 0.001; p.m.position.set(Math.cos(p.a) * r, p.y + 0.9 * k, Math.sin(p.a) * r); p.m.scale.setScalar(Math.max(s, 1e-4)); p.m.rotation.set(0, -p.a, 0);
    }
    for (const st of stars) {
      const k = clamp((u - st.d) / (0.9 - st.d)), tw = 0.75 + 0.25 * Math.sin(k * 30 + st.spin * 3);
      const s = st.s * Math.sin(Math.PI * clamp(k * 1.15)) * tw;
      st.sp.visible = live && s > 0.001; st.sp.position.set(0, 1.9, 0).addScaledVector(st.dir, 1.3 + st.r1 * E.out(k)); st.sp.scale.setScalar(Math.max(s, 1e-4));
      st.sp.material.rotation = st.spin * k; st.sp.material.opacity = 1 - sstep(0.7, 1, k);
    }
  };
  g.userData.update(0);
  return g;
}

// ---------------------------------------------------------------- the kit + lab
export function makeProps2() {
  const items = {
    pumpkin: makePumpkin(), bat: makeBat(), ball: makeBall(), pieHero: makePie(false), pieNext: makePie(true), spoon: makeServer(),
    jellybean: makeJellybean(), toyCar: makeToyCar(), ribbon: makeRibbon(), cake: makeCake(), nightlight: makeNightlight(),
    seeds: makeHeadSeeds(), crumbs: makeCrumbs(), poof: makePoof(),
  };
  for (const o of Object.values(items)) o.visible = false;
  // hides everything and restores default states (transforms are left to the film)
  const reset = () => {
    for (const o of Object.values(items)) o.visible = false;
    items.pumpkin.userData.smash(0); items.poof.userData.update(0); items.nightlight.userData.setOn(0); items.cake.userData.setLit(1);
  };

  // ---- lab: props in a row at z ≈ 60 (x −18 … 28), kids for scale. Each lab cam applies its own state + shadow focus
  // (through getters on cam.pos / cam.look, which shots.js reads right after labPose in the same frame).
  let labW = null, labExtra = null;
  const kids = {};
  const sY = PIE.surfaceY;
  const pose = (a, p, s = 1) => { if (!a) return; a.pose(p); a.root.scale.multiplyScalar(s); };
  const applyCam = (W, o) => {
    W.town?.focusShadow?.(...o.sh);
    if (o.smash != null) items.pumpkin.userData.smash(o.smash);
    if (o.poof != null) items.poof.userData.update(o.poof);
    if (o.kidA !== undefined && kids.A) { if (o.kidA) pose(kids.A, { x: o.kidA[0], z: o.kidA[1], ry: o.kidA[2], face: { expr: o.kidA[3] || 'happy' } }); else kids.A.root.visible = false; }
    if (o.seeds && kids.A) { // seeds sit on top of whatever the head wears (cap / hair)
      kids.A.root.updateMatrixWorld(true); const top = new THREE.Box3().setFromObject(kids.A.root).max.y;
      items.seeds.visible = true; items.seeds.position.set(o.kidA[0], top - 0.01, o.kidA[1]); items.seeds.rotation.set(0, 0, 0);
    }
  };
  const val = (v) => (typeof v === 'function' ? v() : v);
  const lc = (id, pos, look, fov, note, o = {}) => {
    const c = { id, fov, note, near: o.near, focus: o.focus, aper: o.aper };
    Object.defineProperty(c, 'pos', { enumerable: true, get() { if (labW) applyCam(labW, o); return val(pos); } });
    Object.defineProperty(c, 'look', { enumerable: true, get() { return val(look); } });
    return c;
  };
  const headY = () => items.seeds.position.y;
  const shP = [-14, 56, 14], shS = (x, z, h = 4) => [x, z, h], watch = [-4.5, 64, -40, 'shocked'];
  const labCams = [
    lc('P1', [-4, 6, 83], [-11.8, 2.8, 56], 40, 'pumpkin + 4-stud kid', { sh: [-12, 56, 9], smash: 0 }),
    lc('P2', [-12.2, 8.8, 61.5], [-14, 5.8, 55.5], 40, 'stem + skin', { sh: [-14, 55, 6], smash: 0 }),
    lc('P3', [-4, 6.5, 69], [-13, 2.6, 55], 50, 'smash 0.05', { sh: shP, smash: 0.05, kidA: watch }),
    lc('P4', [-4, 6.5, 69], [-13, 2.6, 55], 50, 'smash 0.18', { sh: shP, smash: 0.18, kidA: watch }),
    lc('P5', [-4, 6.5, 69], [-13, 2.6, 55], 50, 'smash 0.35', { sh: shP, smash: 0.35, kidA: watch }),
    lc('P6', [-6, 18, 68], [-14, 0, 55], 50, 'smash 1 pile (above)', { sh: shP, smash: 1, kidA: watch }),
    lc('P7', [-2, 2.6, 68], [-12.5, 1.2, 55.5], 45, 'smash 1 pile low', { sh: shP, smash: 1, kidA: [-10.6, 59.6, 35, 'shocked'] }),
    lc('B1', [-5.0, 2.2, 67.5], [-5.0, 0.6, 62], 50, 'bat + ball + kid', { sh: shS(-5.5, 61.5, 5), kidA: [-5.6, 59.4, 0, 'happy'] }),
    lc('B2', [-3.75, 0.42, 62.45], [-3.8, 0.13, 61.9], 40, 'ball macro', { sh: shS(-3.8, 61.9, 2), near: 0.02 }),
    lc('PI1', [0.75, 3.0, 64.7], [0.75, 0.2, 61.05], 50, 'pie + server', { sh: shS(1, 61, 3) }),
    lc('PI2', [3.0, 0.95, 61.6], [3.05, 0.45, 60.15], 40, 'x0.12 kid at the crack', { sh: shS(3, 60.2, 2), near: 0.02 }),
    lc('PI3', [0, 0.44, 60.52], [0, 0.37, 60.1], 45, 'x0.035 kid in crumbs', { sh: shS(0, 60.1, 1.5), near: 0.01 }),
    lc('PI4', [0.75, 0.6, 61.25], [0.35, 0.36, 60.6], 40, 'crust macro', { sh: shS(0.4, 60.5, 2), near: 0.02 }),
    lc('J1', [6.75, 1.0, 63.4], [6.65, 0.2, 61.4], 40, 'jellybean', { sh: shS(6.6, 61.4, 2) }),
    lc('J2', [9.9, 1.0, 62.6], [9.0, 0.45, 60.6], 40, 'car + x0.18 driver', { sh: shS(9, 60.6, 2.5) }),
    lc('R1', [12, 0.8, 63.4], [12, 0.62, 61], 40, 'ribbon', { sh: shS(12, 61, 2.5) }),
    lc('C1', [15.5, 2.3, 64.6], [15.5, 0.85, 60], 40, 'cake front', { sh: shS(15.5, 60, 3) }),
    lc('C2', [18.2, 2.0, 62.6], [15.5, 0.6, 60], 40, 'cake cut', { sh: shS(15.5, 60, 3) }),
    lc('N1', [19.5, 1.25, 62.3], [19.5, 0.9, 59.2], 40, 'nightlight on', { sh: shS(19.5, 59.5, 2) }),
    lc('S1', () => [22.5, headY() + 1.7, 62.3], () => [22.5, headY() - 0.35, 60], 40, 'seeds on Max (cap top)', { sh: shS(22.5, 60, 3), kidA: [22.5, 60, 0, 'shocked'], seeds: true }),
    lc('F1', [26.5, 2.6, 70], [26.5, 2.0, 60], 45, 'poof 0.12', { sh: shS(26.5, 60, 5), poof: 0.12 }),
    lc('F2', [26.5, 2.6, 70], [26.5, 2.0, 60], 45, 'poof 0.45', { sh: shS(26.5, 60, 5), poof: 0.45 }),
  ];
  const labPose = (W) => {
    labW = W;
    if (!labExtra) {
      labExtra = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.3), matte(0x9fb2cf, { roughness: 0.8, clearcoat: 0 })); wall.position.set(19.5, 1.2, 59.0); wall.castShadow = wall.receiveShadow = true; labExtra.add(wall);
      W.town.scene.add(labExtra);
      const pref = ['max', 'lilbro', 'tommy', 'lilsis', 'crowd1', 'crowd2', 'crowd3', 'crowd4', 'mom', 'dad', 'granny', 'pa', 'judge', 'mayor', 'salesman'].filter((k) => W.cast[k]);
      ['A', 'tiny', 'crumb', 'car', 'poof'].forEach((r, i) => { if (pref[i]) kids[r] = W.cast[pref[i]]; });
    }
    const I = items, show = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };
    show(I.pumpkin, -14, 0, 55); I.pumpkin.userData.smash(0);
    show(I.bat, -6.6, 0.13, 61.8, 0, -0.3, -Math.PI / 2);
    show(I.ball, -3.8, 0.125, 61.9);
    show(I.pieHero, 0, 0, 60); show(I.pieNext, 3, 0, 60);
    show(I.crumbs, 0, sY, 60.1);
    show(I.spoon, 2.0, 0.088, 61.75, -Math.PI / 2, 0, Math.PI / 2);
    show(I.jellybean, 6.6, 0, 61.4, 0, 0.4, 0);
    show(I.toyCar, 9, 0, 60.6, 0, 0.45, 0);
    show(I.ribbon, 12, 0.75, 61);
    show(I.cake, 15.5, 0, 60); I.cake.userData.setLit(1);
    show(I.nightlight, 19.5, 0.9, 59.15); I.nightlight.userData.setOn(1);
    show(I.poof, 26.5, 0, 60); I.poof.userData.update(0.3);
    pose(kids.A, { x: -8, z: 59, ry: -25, face: { expr: 'happy' } });
    pose(kids.tiny, { x: 2.92, y: sY, z: 60.32, ry: 25, face: { expr: 'shocked' } }, 0.12);
    pose(kids.crumb, { x: 0, y: sY, z: 60.1, ry: 0, face: { expr: 'scared' } }, 0.035);
    if (kids.car) {
      const car = I.toyCar; car.updateMatrixWorld(true); const st = car.localToWorld(car.userData.seat.clone()), s = 0.18;
      pose(kids.car, { x: st.x, y: st.y - kids.car.dims.lh * s, z: st.z, ry: car.rotation.y * 180 / Math.PI, legL: 90, legR: 90, armL: [70, 0, 0], armR: [70, 0, 0], face: { expr: 'grin' } }, s);
    }
    pose(kids.poof, { x: 26.5, z: 60, ry: 0, face: { expr: 'happy' } });
  };
  return { items, reset, labCams, labPose };
}
