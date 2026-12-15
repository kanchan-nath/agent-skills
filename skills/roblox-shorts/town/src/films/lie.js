// "ONE SMALL LIE" — 98 s, 9:16. In Max's town every lie makes you shrink (zip) and every truth makes you grow (boing).
// Timing comes from data/lines.json (narration) — shot starts are tied to line starts / sfx times, never typed seconds.
import * as THREE from 'three';
import { E, clamp, lerp, spline, hash } from '../core/util.js';
import { blinkAt, walk } from '../chars/avatar.js';

const D2R = Math.PI / 180;
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const SEED = { max: 1, pa: 5, judge: 3, tommy: 7, mayor: 2, salesman: 4 };

// ---------- size of Max over the story (zip = shrink, boing = grow) ----------
let L = null; // lines
const sfxAt = (i) => L[i].sfx_at;
function sizeKeys() {
  return [[0, 1], [sfxAt(13), 0.8], [sfxAt(16), 0.55], [sfxAt(18), 0.3], [sfxAt(21), 0.12], [sfxAt(33), 0.035],
    [sfxAt(39), 0.12], [sfxAt(40), 0.35], [sfxAt(41), 0.7], [sfxAt(41) + 0.36, 1.0], [sfxAt(52), 0.8]];
}
let SK = null;
function maxS(t) {
  let k = 0; for (let i = 0; i < SK.length; i++) if (t >= SK[i][0]) k = i;
  if (k === 0) return SK[0][1];
  const prev = SK[k - 1][1], cur = SK[k][1], grow = cur > prev, dur = grow ? 0.34 : 0.22;
  const u = clamp((t - SK[k][0]) / dur);
  if (u >= 1) return cur;
  const e = grow ? E.back(u) : E.in(u) * 0.7 + E.out(u) * 0.3;
  return prev * Math.pow(cur / prev, e);
}
function lastChange(t) {
  let k = -1; for (let i = 1; i < SK.length; i++) if (t >= SK[i][0]) k = i;
  if (k < 0) return null; return { t0: SK[k][0], prev: SK[k - 1][1], cur: SK[k][1], dt: t - SK[k][0] };
}

// ---------- helpers ----------
const talkAmp = (who, t) => { for (const l of L) if (l.v === who && t >= l.start && t < l.end) return Math.abs(Math.sin((t - l.start) * 16.5)) * 0.9 + 0.1; return 0; };
function put(W, id, p, t, s = 1) {
  const a = W.cast[id]; if (!a) return null;
  const who = { max: 'M', pa: 'D', judge: 'J', tommy: 'T' }[id];
  const tk = p.mute ? 0 : who ? talkAmp(who, t) : 0;
  const face = { blink: blinkAt(t, SEED[id] ?? 6), talk: tk, ...(p.face || {}) };
  a.pose({ ...p, face, hop: (p.hop ?? 0) + Math.sin(t * 2.2 + (SEED[id] ?? 0)) * 0.02 });
  a.root.scale.multiplyScalar(s);
  return a;
}
function putMax(W, p, t, sOverride) {
  const s = sOverride ?? maxS(t);
  const ch = lastChange(t); let squash = p.squash ?? 0;
  if (ch && sOverride == null && ch.dt < 0.4) squash += (ch.cur < ch.prev ? 0.25 : -0.2) * Math.sin(clamp(ch.dt / 0.4) * Math.PI) * (1 - ch.dt / 0.4);
  const a = put(W, 'max', { ...p, squash }, t, s);
  return { a, s };
}
const H_MAX = 4.0;
function poof(W, at, scale, t, t0, dur = 0.55) {
  const pf = W.P.items.poof; if (!pf) return;
  const u = (t - t0) / dur; if (u < 0 || u > 1) { pf.visible = false; return; }
  if (pf.parent !== W.scene) W.scene.add(pf);
  pf.visible = true; pf.position.set(...at); pf.scale.setScalar(scale); pf.userData.update?.(u);
}
const cam = (pos, look, fov = 40, extra = {}) => ({ pos, look, fov, ...extra });
const LOOK = (focus, k = 0.004, extra = {}) => ({ focus, aper: k * focus, exposure: 1.0, sat: 1.08, contrast: 0.06, warm: 0.12, sharp: 0.3, vignette: 0.1, tone: 0, ...extra });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const orbit = (target, yaw, pitch, d) => [target[0] + Math.sin(yaw * D2R) * Math.cos(pitch * D2R) * d, target[1] + Math.sin(pitch * D2R) * d, target[2] + Math.cos(yaw * D2R) * Math.cos(pitch * D2R) * d];
const shadow = (W, x, z, half) => W.town.focusShadow?.(x, z, half);
const show = (W, name, pos, ry = 0, s = 1) => { const o = W.P.items[name]; if (!o) return null; if (o.parent !== W.scene) W.scene.add(o); o.visible = true; o.position.set(...pos); o.rotation.set(0, ry * D2R, 0); o.scale.setScalar(s); return o; };

export function buildLie(W) {
  L = W.data.lines.lines; SK = sizeKeys();
  const A = W.town.A;
  const S = []; S.set = 'town';
  const st = (i) => L[i].start;
  const wt = (i, w, k = 0) => { const ws = W.data.words.filter((x) => x.line === i && x.w.toLowerCase().replace(/[^a-z']/g, '').startsWith(w)); return (ws[k] || ws[0] || { s: st(i) }).s; };
  const add = (id, start, note, setup, set = 'town') => S.push({ id, start: Math.max(0, start - 0.05), note, set, setup });

  const F = A.fair, BY = A.backyard;
  const hp = F.heroPie, np = F.nextPie;
  const pieSurf = () => (W.P.items.pieHero?.userData.surfaceY ?? 0.35);
  const heroTop = () => [hp[0], hp[1] + pieSurf(), hp[2]];
  const nextTop = () => { const h = W.P.items.pieNext?.userData.hole; return h ? [np[0] + h.x, np[1] + h.y, np[2] + h.z] : [np[0], np[1] + pieSurf(), np[2]]; };
  const judgeP = F.judgeSpot;
  const pk = BY.pumpkinSpot;
  const maxSpot = [pk[0] - 10.5, 0, pk[2] + 7.5];   // left lawn, cameras stay inside the fence (z < 49.5)
  const paSpot = [pk[0] - 17, 0, pk[2] + 2];
  const facing = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]) / D2R;

  S.pre = (W, t) => {
    if (W.active !== 'town') return;
    show(W, 'pieHero', hp); show(W, 'pieNext', np);
    const pumpkin = show(W, 'pumpkin', pk, 15);
    if (pumpkin) pumpkin.userData.smash?.(t < L[11].sfx_at ? 0 : clamp((t - L[11].sfx_at) / 0.9));
  };

  // ======================= HOOK (flash-forward) =======================
  add('H1', 0, 'hook: Max sly close-up, backyard', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 10);
    put(W, 'max', { x: maxSpot[0], z: maxSpot[2], ry: 8, face: { expr: lt < 0.5 ? 'grin' : 'sly' }, head: [0, -10, 0], mute: true }, t);
    const look = [maxSpot[0], 3.2, maxSpot[2]], c = orbit(look, 14 - lt * 6, 4, 6.8 - lt * 0.6);
    return { cam: cam(c, look, 38), look: LOOK(dist(c, look), 0.006) };
  });
  add('H2', st(0) + 1.35, 'hook: Dad towering, suspicious', (W, lt, t) => {
    shadow(W, paSpot[0], paSpot[2], 10);
    put(W, 'pa', { x: paSpot[0], z: paSpot[2], ry: 20, face: { expr: 'sideeye' }, armL: [10, 30, 0], armR: [10, 30, 0], mute: true }, t);
    const look = [paSpot[0], 4.6, paSpot[2]], c = add3(look, [1.6, -2.8 + lt * 0.3, 6.6]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.005) };
  });
  add('H3', wt(0, 'ended'), 'hook: tiny Max by giant boots', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 6);
    const m = [maxSpot[0], 0, maxSpot[2] - 1];
    put(W, 'max', { x: m[0], z: m[2], ry: 160, head: [-35, 0, 0], face: { expr: 'worried', look: [0, 1] }, armL: [20, 20, 0], armR: [20, 20, 0], mute: true }, t, 0.12);
    put(W, 'pa', { x: m[0] - 0.6, z: m[2] - 1.5, ry: 10, face: { expr: 'angry' }, mute: true }, t);
    const look = [m[0], 0.3, m[2]], c = [m[0] + 0.25, 0.5, m[2] + 2.9 - lt * 0.25];
    return { cam: cam(c, [m[0] - 0.3, 1.5, m[2] - 1.2], 50, { near: 0.01 }), look: LOOK(dist(c, look), 0.008) };
  });
  const flightPos = (u) => spline(A.flight, clamp(u));
  const gullAt = (W, u, t, extra = {}) => {
    const p = flightPos(u), p2 = flightPos(Math.min(1, u + 0.01));
    const ry = Math.atan2(p2[0] - p[0], p2[2] - p[2]) / D2R;
    W.gull.pose({ x: p[0], y: p[1], z: p[2], ry, rx: extra.rx ?? 0, rz: extra.rz ?? Math.sin(t * 1.3) * 8, flap: (t * 3.2) % 1, beak: extra.beak ?? 0, legs: extra.legs ?? 1, visible: true });
    W.gull.root.updateMatrixWorld(true);
    return { p, ry };
  };
  const carried = (W, t, s = 0.12) => {
    const v = new THREE.Vector3(); W.gull.carry.getWorldPosition(v);
    const ry = W.gull.root.rotation.y / D2R, sw = Math.sin(t * 5.1) * 10;
    put(W, 'max', { x: v.x, y: v.y, z: v.z, ry, armL: [175, 8, 0], armR: [175, 8, 0], legL: 20 + sw, legR: -10 - sw, face: { expr: 'worried' }, mute: true }, t, s);
    return [v.x, v.y, v.z];
  };
  add('H4', wt(0, 'seagull'), 'hook: gull carries tiny Max over town', (W, lt, t) => {
    const { p } = gullAt(W, 0.25 + lt * 0.05, t); const m = carried(W, t);
    shadow(W, p[0], p[2], 60);
    const c = add3(p, [2.6, -0.4, 2.2]);
    return { cam: cam(c, add3(m, [0, -0.2, 0]), 48, { near: 0.02, far: 900 }), look: LOOK(dist(c, m), 0.006) };
  });
  add('H5', st(1), 'hook: Max drops into the pie', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 5);
    const u = clamp(lt / 0.75), y = lerp(4.5, top[1], E.in(u));
    put(W, 'max', { x: top[0], y, z: top[2], ry: 0, armL: [170, 30, 0], armR: [170, 30, 0], legL: 25, legR: -15, face: { expr: 'terrified' }, mute: true, squash: u >= 1 ? 0.25 * Math.exp(-(lt - 0.75) * 8) : 0 }, t, 0.12);
    poof(W, top, 0.14, t, st(1) + 0.72, 0.5);
    const c = add3(top, [0.9, 1.1, 1.8]);
    return { cam: cam(c, add3(top, [0, 0.5, 0]), 45, { near: 0.01 }), look: LOOK(dist(c, top), 0.008) };
  });
  add('H6', wt(1, 'right'), 'hook: judge + spoon looming over the pie', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 8);
    put(W, 'max', { x: top[0], y: top[1], z: top[2], ry: 180, head: [-40, 0, 0], face: { expr: 'worried', look: [0, 1] }, armL: [40, 30, 0], armR: [40, 30, 0], mute: true }, t, 0.12);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: 18, head: [20, 0, 0], face: { expr: 'smug', look: [0, -0.6] }, armR: [70 + lt * 20, 10, 0], mute: true }, t);
    const sp = show(W, 'spoon', add3(top, [0.25, 2.9 - lt * 0.6, -1.5])); if (sp) sp.rotation.set(2.2, 0, 0.15);
    const c = add3(top, [0.45, 0.14, 1.1]);
    return { cam: cam(c, add3(top, [-0.1, 1.0, -1.5]), 62, { near: 0.01 }), look: LOOK(1.0, 0.012) };
  });

  // ======================= THE RULE =======================
  add('R1', st(2), 'aerial: the town, every lie makes you shrink', (W, lt) => {
    shadow(W, F.table[0], F.table[2], 120);
    const look = [F.table[0], 2, F.table[2]], c = orbit(look, 30 + lt * 4, 38, 95 - lt * 6);
    return { cam: cam(c, look, 40, { far: 900 }), look: LOOK(dist(c, look), 0.0) };
  });
  add('R2', st(3), 'a townsman shrinks mid-sentence', (W, lt, t) => {
    const base = [F.table[0] + 6, 0, F.table[2] + 12]; shadow(W, base[0], base[2], 8);
    const s = lt < 0.55 ? 1 : Math.pow(0.3, E.out(clamp((lt - 0.55) / 0.25)));
    put(W, 'crowd2', { x: base[0], z: base[2], ry: -20, face: { expr: lt < 0.55 ? 'grin' : 'shocked' }, armR: [60, 10, 0] }, t, s);
    put(W, 'crowd5', { x: base[0] - 2.4, z: base[2] + 0.6, ry: 40, face: { expr: lt < 0.55 ? 'sideeye' : 'shocked' } }, t);
    poof(W, base, 1.0, t, t - lt + 0.5, 0.55);
    const look = [base[0] - 1.2, 2.8, base[2] + 0.3], c = add3(look, [0.3, 0.6, 13]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.004) };
  });
  add('R3', st(4), 'mayor the size of a jellybean on his podium', (W, lt, t) => {
    const pd = A.townHall.podium; shadow(W, pd[0], pd[2], 6);
    put(W, 'mayor', { x: pd[0] - 0.12, y: pd[1], z: pd[2], ry: 0, armR: [150 + Math.sin(t * 9) * 25, 20, 0], face: { expr: 'grin' } }, t, 0.13);
    const jb = show(W, 'jellybean', [pd[0] + 0.3, pd[1] + 0.275, pd[2]]); if (jb) jb.rotation.set(0, 0, Math.PI / 2);
    const look = [pd[0] + 0.1, pd[1] + 0.35, pd[2]], c = add3(look, [0.5, 0.25, 2.6 - lt * 0.5]);
    return { cam: cam(c, look, 38, { near: 0.01 }), look: LOOK(dist(c, look), 0.01) };
  });
  add('R4', st(5), 'car salesman in a toy car on the lot', (W, lt, t) => {
    const [a, b] = A.carLot.lane; const u = clamp(lt / 2.1), p = mix3(a, b, u);
    shadow(W, p[0], p[2], 10);
    const ry = facing(a, b);
    const car = show(W, 'toyCar', p, ry); if (car) car.updateMatrixWorld(true);
    const seat = car?.userData.seat ? car.localToWorld(V3(car.userData.seat.toArray ? car.userData.seat.toArray() : car.userData.seat)) : V3(add3(p, [0, 0.25, 0]));
    put(W, 'salesman', { x: seat.x, y: seat.y - (W.cast.salesman?.dims.lh ?? 1.9) * 0.18, z: seat.z, ry, legL: 80, legR: 80, armR: [150, 30, 0], armL: [70, 5, 0], face: { expr: 'grin' } }, t, 0.18);
    const look = add3(p, [0, 0.45, 0]), c = add3(p, [Math.sin(ry * D2R) * 3.0 + 1.4, 0.9, Math.cos(ry * D2R) * 3.0 + 1.6]);
    return { cam: cam(c, look, 40, { near: 0.01 }), look: LOOK(dist(c, look), 0.008) };
  });
  const posterShot = (W, lt, d0, d1) => {
    const P = A.poster; shadow(W, P.pos[0], P.pos[2], 8);
    const n = P.normal, d = lerp(d0, d1, E.io(clamp(lt / 2.4)));
    const c = add3(P.pos, [n[0] * d + 0.3, n[1] * d + 0.1, n[2] * d]);
    return { cam: cam(c, P.pos, 40), look: LOOK(d, 0.004) };
  };
  add('R5', st(6), 'missing poster: Tommy', (W, lt) => posterShot(W, lt, 7, 4.5));
  add('R6', st(7), 'poster close: nobody has seen him', (W, lt) => posterShot(W, lt, 2.6, 2.1));

  // ======================= SETUP =======================
  add('F1', st(8), 'the Giant Pumpkin Fair', (W, lt, t) => {
    shadow(W, F.table[0], F.table[2], 30);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, face: { expr: 'happy' }, mute: true }, t);
    F.crowd.slice(0, 10).forEach((c, i) => put(W, 'crowd' + (1 + (i % 8)), { x: c[0], z: c[2], ry: 180 + (hash(i) - 0.5) * 30, face: { expr: i % 3 ? 'happy' : 'grin' }, armR: i % 4 === 0 ? [140 + Math.sin(t * 6 + i) * 20, 20, 0] : [0, 0, 0] }, t));
    const look = add3(F.banner, [0, -3, 0]), c = add3(F.table, [-4 + lt * 1.5, 7, 26]);
    return { cam: cam(c, look, 42), look: LOOK(dist(c, F.table), 0.002) };
  });
  add('F2', st(9), 'Dad and his car-sized pumpkin', (W, lt, t) => {
    shadow(W, pk[0], pk[2], 14);
    put(W, 'pa', { x: pk[0] - 7.5, z: pk[2] + 1.5, ry: 25, armL: [0, 25, 0], armR: [120, 40, 0], face: { expr: 'grin' }, mute: true }, t);
    const look = [pk[0] - 4.2, 3.0, pk[2]], c = [pk[0] - 14.5 + lt * 0.6, 3.6, pk[2] + 12.6];
    return { cam: cam(c, look, 44), look: LOOK(dist(c, look), 0.003) };
  });
  const dadClose = (W, lt, t, expr, extra = {}) => {
    shadow(W, paSpot[0], paSpot[2], 8);
    put(W, 'pa', { x: paSpot[0], z: paSpot[2], ry: facing(paSpot, maxSpot), face: { expr }, ...extra }, t);
    return { look: [paSpot[0], 5.0, paSpot[2]], fr: facing(paSpot, maxSpot) };
  };
  add('F3', st(10), 'Dad: one thing', (W, lt, t) => {
    const { look, fr } = dadClose(W, lt, t, 'smug', { armR: [95, 5, 0], mute: true });
    const c = orbit(look, fr + 10, -8, 7.4 - lt * 0.4);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('F4', wt(10, 'don'), "Dad: DON'T. TOUCH. IT.", (W, lt, t) => {
    const { look, fr } = dadClose(W, lt, t, 'angry', { armR: [100, 0, 0], lean: 10, mute: true });
    const beats = [0, wt(10, 'touch') - wt(10, 'don'), wt(10, 'it') - wt(10, 'don')];
    const k = Math.max(0, beats.filter((b) => lt >= b - 0.02).length - 1), d = [7.0, 5.6, 4.4][k] - (lt - beats[k]) * 0.2;
    const c = orbit(look, fr, -6, d);
    return { cam: cam(c, look, 40, { shake: 0.4 }), look: LOOK(d, 0.007) };
  });
  const holdBat = (a) => { const bat = W.P.items.bat; if (bat && a) { a.hand('R').add(bat); bat.visible = true; bat.position.set(0, -0.1, 0.1); bat.rotation.set(-1.4, 0, 0); bat.scale.setScalar(1); } };
  add('F5', st(11), 'Max with a bat, sly', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 8);
    const a = put(W, 'max', { x: maxSpot[0], z: maxSpot[2], ry: -25, armR: [80, -10, 0], armL: [80, 10, 0], face: { expr: 'sly', look: [-0.7, 0] }, mute: true }, t);
    holdBat(a);
    const look = [maxSpot[0], 2.9, maxSpot[2]], c = orbit(look, -10, 2, 6.0 - lt * 0.5);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('F6', wt(11, 'right'), 'swing! the ball flies at the pumpkin', (W, lt, t) => {
    shadow(W, pk[0], pk[2], 14);
    const sw = E.outExpo(clamp(lt / 0.18));
    const a = put(W, 'max', { x: maxSpot[0], z: maxSpot[2], ry: facing(maxSpot, pk) + 90 - sw * 140, twist: -sw * 40, armR: [80 + sw * 20, -10, 0], armL: [80, 10, 0], face: { expr: 'grin' }, mute: true }, t);
    holdBat(a);
    const u = clamp((lt - 0.12) / 0.5), from = [maxSpot[0] - 0.5, 3.2, maxSpot[2]], to = [pk[0] + 1.5, 3.0, pk[2] + 2.5];
    show(W, 'ball', [lerp(from[0], to[0], u), lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * 0.8, lerp(from[2], to[2], u)]);
    const look = [pk[0], 3.0, pk[2]], c = [maxSpot[0] - 4.2, 4.2, maxSpot[2] + 3.0];
    return { cam: cam(c, look, 46), look: LOOK(dist(c, look), 0.002), mb: lt > 0.05 && lt < 0.3 ? 4 : 1 };
  });
  add('F7', L[11].sfx_at - 0.02, 'SMASH', (W, lt) => {
    shadow(W, pk[0], pk[2], 14);
    const look = [pk[0], 2.5, pk[2]], c = add3(look, [5, 2.5 + lt * 0.3, 11 + lt * 0.5]);
    return { cam: cam(c, look, 46, { shake: lt < 0.5 ? 2.2 * (1 - lt / 0.5) : 0.1 }), look: LOOK(dist(c, look), 0.002), flash: lt < 0.08 ? 0.5 * (1 - lt / 0.08) : 0 };
  });

  // ======================= THE LIES =======================
  const maxTiny = (W, t, p) => putMax(W, { x: maxSpot[0], z: maxSpot[2], ry: facing(maxSpot, paSpot), ...p }, t);
  const maxSeeds = (a, on) => { const sd = W.P.items.seeds; if (!sd || !a || !on) return; a.headPivot.add(sd); sd.visible = true; sd.position.set(0, a.dims.hh + 0.42, -0.05); sd.rotation.set(0, 0, 0); sd.scale.setScalar(1); };
  add('D1', st(12), 'Dad: did you break my pumpkin?', (W, lt, t) => {
    const { look, fr } = dadClose(W, lt, t, 'angry', { armL: [30, 50, 0], armR: [30, 50, 0], lean: 6 });
    const c = orbit(look, fr - 15, -10, 6.8 - lt * 0.5);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  const maxReact = (W, lt, t, expr, armP = {}, camD = 3.6, yaw = 0, pitch = 6) => {
    shadow(W, maxSpot[0], maxSpot[2], 8);
    const { a, s } = maxTiny(W, t, { face: { expr }, head: [-8 * (1 - maxS(t)), 0, 0], ...armP });
    maxSeeds(a, t > L[11].sfx_at);
    const h = H_MAX * s, look = [maxSpot[0], h * 0.85, maxSpot[2]];
    const fr = facing(maxSpot, paSpot), c = orbit(look, fr + yaw, pitch, camD * 1.5 * Math.max(s, 0.3));
    return { cam: cam(c, look, 40, { near: 0.01 }), look: LOOK(dist(c, look), 0.007), h, look3: look };
  };
  add('D2', st(13), 'Max: NO!', (W, lt, t) => maxReact(W, lt, t, 'shout', { armL: [40, 40, 0], armR: [40, 40, 0], head: [0, Math.sin(lt * 30) * 15, 0] }, 3.4, 10));
  add('D3', sfxAt(13), 'ZIP: a foot shorter', (W, lt, t) => { const r = maxReact(W, lt, t, 'shocked', {}, 6, 25, 4); poof(W, maxSpot, 0.55, t, sfxAt(13)); return r; });
  add('D4', st(14), 'I shrank a foot, Dad towers', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 10);
    maxTiny(W, t, { face: { expr: 'shocked', look: [0, -0.8] }, head: [25, 0, 0], armL: [20, 30, 0], armR: [20, 30, 0] });
    put(W, 'pa', { x: paSpot[0], z: paSpot[2], ry: facing(paSpot, maxSpot), face: { expr: 'angry' }, mute: true }, t);
    const look = [paSpot[0], 3.4, paSpot[2]], c = [maxSpot[0] + 3.0, 3.0, maxSpot[2] + 3.8];
    return { cam: cam(c, look, 42), look: LOOK(dist(c, look), 0.003) };
  });
  add('D5', st(15), 'Dad: then who did?', (W, lt, t) => {
    const { look, fr } = dadClose(W, lt, t, 'sideeye', { armL: [70, -35, 0], armR: [70, -35, 0] });
    const c = orbit(look, fr + 18, -14, 6.6 - lt * 0.4);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('D6', st(16), 'Max: a meteor (points up)', (W, lt, t) => maxReact(W, lt, t, 'grin', { armR: [170, 10, 0], head: [-15, 0, 0] }, 3.6, -15));
  add('D7', sfxAt(16), 'ZIP', (W, lt, t) => { const r = maxReact(W, lt, t, 'terrified', {}, 5, 30, 10); poof(W, maxSpot, 0.42, t, sfxAt(16)); return r; });
  add('D8', st(17), "Dad: meteors aren't orange (low angle)", (W, lt, t) => {
    const { look, fr } = dadClose(W, lt, t, 'smug', { armL: [70, -35, 0], armR: [70, -35, 0], head: [12, 0, 0] });
    const c = orbit(add3(look, [0, -1.2, 0]), fr, -30, 7.4);
    return { cam: cam(c, look, 44), look: LOOK(dist(c, look), 0.005) };
  });
  add('D9', st(18), 'Max: this one was (shrug)', (W, lt, t) => maxReact(W, lt, t, 'grin', { armL: [40, 60, 0], armR: [40, 60, 0], head: [-20, 0, 8] }, 3.6, 12));
  add('D10', sfxAt(18), 'ZIP', (W, lt, t) => { const r = maxReact(W, lt, t, 'terrified', {}, 5, -30, 10); poof(W, maxSpot, 0.3, t, sfxAt(18)); return r; });
  add('D11', st(19), "cat-sized next to Dad's boots", (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 6);
    const p2 = [maxSpot[0] - 1.6, 0, maxSpot[2] - 0.4];
    put(W, 'pa', { x: p2[0], z: p2[2], ry: facing(p2, maxSpot), face: { expr: 'angry' }, mute: true }, t);
    const { a } = maxTiny(W, t, { face: { expr: 'worried', look: [-0.4, 0.8] }, head: [-30, 20, 0], ry: facing(maxSpot, p2) });
    maxSeeds(a, true);
    const look = [maxSpot[0] - 0.4, 0.8, maxSpot[2]], c = [maxSpot[0] + 0.3, 1.0, maxSpot[2] + 3.4 - lt * 0.3];
    return { cam: cam(c, [maxSpot[0] - 0.2, 1.6, maxSpot[2] - 0.6], 52, { near: 0.01 }), look: LOOK(dist(c, look), 0.006) };
  });
  add('D12', st(20), 'Dad leans in: seeds in my hair', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 6);
    const p2 = [maxSpot[0] - 1.8, 0, maxSpot[2] - 0.2];
    put(W, 'pa', { x: p2[0], z: p2[2], ry: facing(p2, maxSpot), lean: 35, head: [30, 0, 0], face: { expr: 'smug', look: [0, -0.8] }, mute: true }, t);
    const { a } = maxTiny(W, t, { face: { expr: 'grin', look: [0, 0.6] }, head: [-20, 0, 0], ry: facing(maxSpot, p2) });
    maxSeeds(a, true);
    const s = maxS(t), top = [maxSpot[0], H_MAX * s + 0.1, maxSpot[2]];
    const c = add3(top, [0.5 - lt * 0.1, 0.95, 1.5 - lt * 0.2]);
    return { cam: cam(c, add3(top, [0, -0.15, 0]), 44, { near: 0.01 }), look: LOOK(dist(c, top), 0.008) };
  });
  add('D13', st(21), "Max: that's popcorn!", (W, lt, t) => maxReact(W, lt, t, 'shout', { armL: [120, 30, 0], armR: [120, 30, 0] }, 3.4, -8));
  add('D14', sfxAt(21), 'ZIP: mouse-sized', (W, lt, t) => { const r = maxReact(W, lt, t, 'shocked', {}, 5.5, 20, 12); poof(W, maxSpot, 0.16, t, sfxAt(21)); return r; });
  add('D15', st(22), 'mouse-sized among the pumpkin chunks', (W, lt, t) => {
    shadow(W, maxSpot[0], maxSpot[2], 6);
    put(W, 'pa', { x: paSpot[0] + 1.5, z: paSpot[2] - 0.5, ry: facing(paSpot, maxSpot), face: { expr: 'shocked' }, mute: true }, t);
    maxTiny(W, t, { face: { expr: 'worried', look: [0, 0.6] }, head: [-15, 0, 0], ry: 150 });
    const look = [maxSpot[0], 0.25, maxSpot[2]], c = add3(look, [0.3, 0.85, 1.35 - lt * 0.15]);
    return { cam: cam(c, add3(look, [-0.05, 0.12, -0.2]), 58, { near: 0.01 }), look: LOOK(dist(c, look), 0.01) };
  });

  // ======================= THE SEAGULL =======================
  const street = A.street;
  add('X1', st(23), 'I had to fix this (determined)', (W, lt, t) => {
    const p = street.a; shadow(W, p[0], p[2], 6);
    put(W, 'max', { x: p[0], y: p[1], z: p[2], ry: facing(street.a, street.b) + 30, face: { expr: 'angry' }, armL: [10, 10, 0], armR: [10, 10, 0], mute: true }, t, 0.12);
    const look = [p[0], 0.4, p[2]], c = orbit(look, facing(street.a, street.b) + 40, 2, 1.25 - lt * 0.2);
    return { cam: cam(c, look, 42, { near: 0.01 }), look: LOOK(dist(c, look), 0.01) };
  });
  const runPos = (t) => mix3(street.a, street.b, clamp((t - st(24)) / 4.5) * 0.6);
  add('X2', st(24), 'running along the sidewalk', (W, lt, t) => {
    const p = runPos(t), fr = facing(street.a, street.b); shadow(W, p[0], p[2], 8);
    put(W, 'max', { x: p[0], y: p[1], z: p[2], ry: fr, ...walk(t * 16, 50), face: { expr: 'angry' }, lean: 10, mute: true }, t, 0.12);
    const look = add3(p, [0, 0.3, 0]), c = orbit(look, fr + 70, 5, 1.6);
    return { cam: cam(c, look, 44, { near: 0.01 }), look: LOOK(dist(c, look), 0.01) };
  });
  add('X3', st(25), 'the seagull swoops down', (W, lt, t) => {
    const p = runPos(t), fr = facing(street.a, street.b); shadow(W, p[0], p[2], 10);
    put(W, 'max', { x: p[0], y: p[1], z: p[2], ry: fr, ...walk(t * 16, 50), face: { expr: 'angry' }, mute: true }, t, 0.12);
    const u = E.in(clamp(lt / 1.3)), g = mix3(add3(p, [-6, 9, -10]), add3(p, [0, 0.9, 0]), u);
    W.gull.pose({ x: g[0], y: g[1], z: g[2], ry: facing(g, p), rx: 25, flap: (t * 2.5) % 1, beak: 0.6, legs: u, visible: true });
    const c = add3(p, [0.8, 0.12, 1.4]);
    return { cam: cam(c, add3(p, [-1.2, 2.6, -3]), 62, { near: 0.01 }), look: LOOK(1.6, 0.008) };
  });
  add('X4', sfxAt(25) - 0.1, 'grabbed! lift-off', (W, lt, t) => {
    const p0 = runPos(sfxAt(25)), fr = facing(street.a, street.b); shadow(W, p0[0], p0[2], 12);
    const up = E.in(clamp(lt / 0.7)), g = add3(p0, [lt * 1.5, 0.75 + up * 4, lt * 1.0]);
    W.gull.pose({ x: g[0], y: g[1], z: g[2], ry: fr, rx: -20, flap: (t * 4) % 1, beak: 0.2, legs: 1, visible: true }); W.gull.root.updateMatrixWorld(true);
    carried(W, t);
    const c = add3(p0, [4.5, 1.2, 5.5]);
    return { cam: cam(c, add3(g, [0, -0.6, 0]), 48, { near: 0.01 }), look: LOOK(dist(c, g), 0.004), mb: 3 };
  });
  const T_F0 = st(26) - 0.1, T_F1 = st(29) + 0.25;
  const fu = (t) => clamp((t - T_F0) / (T_F1 - T_F0));
  const flight = (W, t, extra) => { const { p, ry } = gullAt(W, fu(t), t, extra); const m = carried(W, t); shadow(W, p[0], p[2], 70); return { p, m, ry }; };
  add('X5', st(26), 'over the school', (W, lt, t) => {
    const { p, m, ry } = flight(W, t);
    const fw = [Math.sin(ry * D2R), 0, Math.cos(ry * D2R)], c = add3(p, [-fw[0] * 5 + fw[2] * 1.5, 2.6, -fw[2] * 5 - fw[0] * 1.5]);
    return { cam: cam(c, add3(m, [fw[0] * 6, -5, fw[2] * 6]), 52, { near: 0.02, far: 900 }), look: LOOK(dist(c, m), 0.003) };
  });
  add('X6', wt(26, 'over', 1), 'over the park (top-down)', (W, lt, t) => {
    const { p } = flight(W, t);
    const c = add3(p, [0.8, 9.5, 1.6]);
    return { cam: cam(c, add3(p, [0, -10, 0]), 55, { near: 0.02, far: 900 }), look: LOOK(dist(c, p), 0.0) };
  });
  add('X7', wt(26, 'over', 2), 'Max dangling, scared, town far below', (W, lt, t) => {
    const { m, ry } = flight(W, t);
    const mm = add3(m, [0, 0.22, 0]), c = add3(mm, [Math.cos((ry + 60) * D2R) * 1.3, 0.1, -Math.sin((ry + 60) * D2R) * 1.3]);
    return { cam: cam(c, add3(mm, [0, -0.15, 0]), 45, { near: 0.01, far: 900 }), look: LOOK(dist(c, mm), 0.01) };
  });
  add('X8', wt(26, 'whole'), 'super wide aerial', (W, lt, t) => {
    const { p } = flight(W, t);
    const c = add3(p, [18, 14, 22]);
    return { cam: cam(c, add3(p, [0, -6, 0]), 50, { far: 900 }), look: LOOK(dist(c, p), 0.0) };
  });
  add('X9', st(27), 'gull spots the fair', (W, lt, t) => {
    const { p } = flight(W, t, { beak: 0.4 });
    const c = add3(p, [2.5, 4.5, 6.5]);
    return { cam: cam(c, mix3(p, F.table, 0.6), 50, { near: 0.02, far: 900 }), look: LOOK(dist(c, F.table), 0.0) };
  });
  add('X10', st(28), 'a hundred pumpkin pies!', (W, lt, t) => {
    flight(W, t, { beak: 0.8 });
    shadow(W, F.table[0], F.table[2], 14);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, face: { expr: 'happy' }, mute: true }, t);
    const look = F.table, c = add3(look, [lt * 1.5, 9 - lt * 1.2, 5]);
    return { cam: cam(c, look, 45), look: LOOK(dist(c, look), 0.002) };
  });
  add('X11', st(29), 'it let go: falling', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 6);
    const u = clamp(lt / (sfxAt(29) - st(29) + 0.04)), y = lerp(top[1] + 9, top[1], E.in(u));
    put(W, 'max', { x: top[0], y, z: top[2], ry: lt * 200, armL: [170, 40, 0], armR: [170, 40, 0], legL: 30, legR: -20, face: { expr: 'terrified' }, mute: true }, t, 0.12);
    const c = [top[0] + 0.4, top[1] + 11, top[2] + 0.8];
    return { cam: cam(c, top, 30, { near: 0.02 }), look: LOOK(Math.max(1, dist(c, top) - 3), 0.003) };
  });
  add('X12', sfxAt(29), 'SPLAT into the pie', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 5);
    put(W, 'max', { x: top[0], y: top[1] - 0.04, z: top[2], ry: 20, squash: 0.35 * Math.exp(-lt * 6), armL: [100, 60, 0], armR: [100, 60, 0], face: { expr: 'shocked' }, mute: true }, t, 0.12);
    poof(W, top, 0.16, t, sfxAt(29), 0.5);
    const c = add3(top, [0.7, 0.35, 1.2]);
    return { cam: cam(c, add3(top, [0, 0.2, 0]), 42, { near: 0.01, shake: lt < 0.3 ? 1.5 : 0.1 }), look: LOOK(dist(c, top), 0.01) };
  });
  add('X13', st(30), 'in the pie, the giant judge behind', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 8);
    put(W, 'max', { x: top[0], y: top[1], z: top[2], ry: 180, head: [-35, 0, 0], face: { expr: 'worried', look: [0, 1] }, mute: true }, t, 0.12);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: 8 + lt * 4, head: [15, 0, 0], face: { expr: 'shocked', look: [0, -0.7] }, mute: true }, t);
    const c = add3(top, [0.6, 0.32, 1.7 - lt * 0.15]);
    return { cam: cam(c, add3(top, [-0.2, 1.7, -2.0]), 60, { near: 0.01 }), look: LOOK(dist(c, top), 0.008) };
  });

  // ======================= THE JUDGE =======================
  add('J1', st(31), 'judge: is that a raisin?', (W, lt, t) => {
    const top = heroTop(); shadow(W, judgeP[0], judgeP[2], 8);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: 22, head: [22, 0, 0], face: { expr: 'smug', look: [0, -0.8] } }, t);
    const head = [judgeP[0], 4.3, judgeP[2] + 1.2], c = add3(top, [0.25, 0.2, 1.3]);
    return { cam: cam(c, head, 58 - lt * 4, { near: 0.01 }), look: LOOK(dist(c, head), 0.005) };
  });
  add('J2', st(32), 'the spoon rises (low angle from the pie)', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 6);
    put(W, 'max', { x: top[0], y: top[1], z: top[2], ry: 180, head: [-40, 0, 0], face: { expr: 'worried', look: [0, 1] }, mute: true }, t, 0.12);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: 20, armR: [60 + lt * 60, 5, 0], face: { expr: 'happy' }, mute: true }, t);
    const sp = show(W, 'spoon', add3(top, [0.2, 1.9 + E.io(clamp(lt)) * 1.4, -1.45])); if (sp) sp.rotation.set(2.0 + E.io(clamp(lt)) * 0.3, 0, 0.15);
    const c = add3(top, [0.8, 0.22, 0.8]);
    return { cam: cam(c, add3(top, [-0.2, 2.0, -1.4]), 62, { near: 0.01 }), look: LOOK(0.8, 0.01) };
  });
  add('J3', st(33), "Max: no! I'm a jellybean!", (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 4);
    put(W, 'max', { x: top[0], y: top[1], z: top[2], ry: 160, armL: [150 + Math.sin(t * 20) * 25, 30, 0], armR: [150 - Math.sin(t * 20) * 25, 30, 0], face: { expr: 'shout' }, hop: Math.abs(Math.sin(t * 12)) * 0.03 }, t, 0.12);
    const c = add3(top, [-0.3, 0.42, -0.85]);
    return { cam: cam(c, add3(top, [0, 0.34, 0]), 44, { near: 0.01 }), look: LOOK(dist(c, top), 0.012) };
  });
  const crumbShot = (W, lt, t, p = {}, c0 = [0.12, 0.08, 0.32], fov = 40) => {
    const top = heroTop(); shadow(W, top[0], top[2], 3);
    show(W, 'crumbs', top);
    const { s } = putMax(W, { x: top[0], y: top[1], z: top[2], ry: 10, face: { expr: 'worried' }, mute: true, ...p }, t);
    const h = H_MAX * s, look = add3(top, [0, h * 0.6, 0]), c = add3(look, c0);
    return { cam: cam(c, look, fov, { near: 0.005 }), look: LOOK(dist(c, look), 0.015), h, look3: look };
  };
  add('J4', sfxAt(33), 'ZIP: crumb-sized', (W, lt, t) => { const r = crumbShot(W, lt, t, { face: { expr: 'shocked' } }, [0.3, 0.2, 0.8]); poof(W, heroTop(), 0.12, t, sfxAt(33)); return r; });
  add('J5', st(34), 'crumb among crumbs', (W, lt, t) => crumbShot(W, lt, t, { face: { expr: 'worried', look: [0.6, 0.3] }, head: [-10, 30, 0] }, [0.25 - lt * 0.03, 0.06, 0.32], 44));
  add('J6', st(35), 'one more lie and I vanish', (W, lt, t) => crumbShot(W, lt, t, { face: { expr: 'crying' } }, [0.0, 0.03, 0.28 - lt * 0.02], 36));
  add('J6b', wt(35, 'brother'), 'flash: missing poster', (W, lt) => posterShot(W, lt, 2.2, 1.9));
  add('J7', st(36), 'then it hit me', (W, lt, t) => {
    const r = crumbShot(W, lt, t, { face: { expr: 'shocked', look: [0, 0.5] } }, [0.04, 0.0, 0.2], 34);
    poof(W, add3(r.look3, [0, r.h * 0.5, 0]), 0.03, t, st(36) + 0.1, 0.6);
    return r;
  });
  add('J8', st(37), 'orbit: the truth must make you grow', (W, lt, t) => {
    const r = crumbShot(W, lt, t, { face: { expr: 'grin', look: [0, 0.3] }, ry: 0 }, [0, 0, 0.3]);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: 20, head: [20, 0, 0], face: { expr: 'smug', look: [0, -0.8] }, mute: true }, t);
    const c = orbit(r.look3, -25 + lt * 20, 8, 0.42);
    return { ...r, cam: cam(c, r.look3, 42, { near: 0.005 }) };
  });
  add('J9', st(38), 'deep breath', (W, lt, t) => {
    const inhale = Math.sin(clamp(lt / 1.2) * Math.PI);
    return crumbShot(W, lt, t, { face: { expr: lt < 1.2 ? 'neutral' : 'angry' }, squash: -inhale * 0.15, armL: [inhale * 40, 30, 0], armR: [inhale * 40, 30, 0] }, [0.02, 0.02, 0.24 - lt * 0.05], 36);
  });

  // ======================= THE TRUTHS =======================
  add('T1', st(39), 'I SMASHED THE PUMPKIN!', (W, lt, t) => crumbShot(W, lt, t, { face: { expr: 'shout' }, armL: [150, 40, 0], armR: [150, 40, 0], head: [-15, 0, 0], mute: false }, [0.15, 0.2, 0.45], 46));
  const growShot = (W, lt, t, k, d0) => {
    const top = heroTop(); shadow(W, top[0], top[2], 6);
    const { s } = putMax(W, { x: top[0], y: top[1], z: top[2], ry: 10, face: { expr: 'grin' }, armL: [150, 40, 0], armR: [150, 40, 0], mute: true }, t);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, lean: -5 - k * 6, face: { expr: 'shocked' }, mute: true }, t);
    poof(W, top, s, t, t - lt, 0.5);
    const h = H_MAX * s, look = add3(top, [0, h * 0.55, 0]), c = add3(look, [h * 0.4, h * 0.1, d0 * Math.max(h, 0.5)]);
    return { cam: cam(c, look, 42, { near: 0.01 }), look: LOOK(dist(c, look), 0.008) };
  };
  add('T2', sfxAt(39), 'BOING', (W, lt, t) => growShot(W, lt, t, 0, 2.2));
  add('T3', st(40), "flashback: eating grandma's cake", (W, lt, t) => {
    const K = W.kitchen, cake = W.P.items.cake;
    if (cake) { K.scene.add(cake); cake.visible = true; cake.position.set(1.7, W.COUNTER, 0.4); cake.rotation.set(0, -0.4, 0); cake.scale.setScalar(1); }
    put(W, 'max', { x: -0.6, z: -2.6, ry: 15, armR: [95, -10, 0], armL: [60, 10, 0], face: { expr: lt % 0.5 < 0.25 ? 'chew' : 'happy', talk: Math.abs(Math.sin(t * 9)) }, mute: true }, t);
    const look = [0.5, 4.1, -1.2], c = add3(look, [0.6, 0.7, 8.5]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.005, { sat: 0.75, warm: 0.7, vignette: 0.35, exposure: 1.05 }) };
  }, 'kitchen');
  add('T4', sfxAt(40), 'BOING', (W, lt, t) => growShot(W, lt, t, 1, 2.4));
  add('T5', st(41), 'flashback: asleep with a nightlight', (W, lt, t) => {
    const B = W.bedroom, nl = W.P.items.nightlight;
    if (nl) { B.scene.add(nl); nl.visible = true; nl.position.set(-7.7, 2.3, -10.8); nl.rotation.set(0, 0, 0); nl.scale.setScalar(1.6); nl.userData.setOn?.(1); }
    const a = put(W, 'max', { x: -10.6, y: 2.35, z: -5.2, ry: 0, face: { expr: 'closed' }, mute: true, squash: Math.sin(t * 2) * 0.02 }, t);
    if (a) a.root.rotation.x = -Math.PI / 2;
    const look = [-10.6, 2.6, -8.5], c = [-10.5, 6.0 - lt * 0.15, -7.2];
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.005, { sat: 0.95, warm: 0.35, vignette: 0.45, exposure: 0.78 }), key: 0.1 };
  }, 'bedroom');
  add('T6', sfxAt(41), 'BOING BOING: back to full size on the table', (W, lt, t) => {
    const top = heroTop(); shadow(W, top[0], top[2], 10);
    putMax(W, { x: top[0], y: top[1], z: top[2], ry: 10, face: { expr: 'grin' }, armL: [160, 40, 0], armR: [160, 40, 0], mute: true }, t);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2] - lt * 0.6, ry: 0, lean: -14, face: { expr: 'shocked' }, armL: [60, 30, 0], armR: [60, 30, 0], mute: true }, t);
    poof(W, top, 1.0, t, sfxAt(41) + 0.36, 0.55);
    const look = add3(top, [0, 2.5, -0.5]), c = add3(look, [3.5, 0.8, 9]);
    return { cam: cam(c, look, 44, { shake: 0.6 }), look: LOOK(dist(c, look), 0.003) };
  });

  // ======================= AFTER =======================
  const crowdAll = (W, t, expr, arms) => F.crowd.slice(0, 10).forEach((c, i) => put(W, 'crowd' + (1 + (i % 8)), { x: c[0], z: c[2], ry: 180 + (hash(i) - 0.5) * 30, face: { expr }, ...(arms ? arms(i) : {}) }, t));
  const frontSpot = [F.table[0] + 1.5, 0, F.table[2] + 3.2];
  add('A1', st(42), 'the whole fair gasped', (W, lt, t) => {
    shadow(W, F.table[0], F.table[2], 20);
    crowdAll(W, t, 'shocked', (i) => ({ armL: [60 + (i % 3) * 20, 20, 0], armR: [60, 20, 0], lean: -6 }));
    const look = [0, 3.4, 7.5], c = [0.4, 6.4, -5.5];
    return { cam: cam(c, look, 50), look: LOOK(dist(c, look), 0.002) };
  });
  add('A2', st(43), 'back to normal!', (W, lt, t) => {
    shadow(W, frontSpot[0], frontSpot[2], 10);
    put(W, 'max', { x: frontSpot[0], z: frontSpot[2], ry: 0, armL: [160, 30, 0], armR: [160, 30, 0], face: { expr: 'grin' }, hop: Math.abs(Math.sin(lt * 7)) * 0.4, mute: true }, t);
    put(W, 'judge', { x: judgeP[0], z: judgeP[2], ry: 0, face: { expr: 'happy' }, mute: true }, t);
    const look = [frontSpot[0], 3.2, frontSpot[2]], c = add3(look, [1.2, -0.6, 7 - lt]);
    return { cam: cam(c, add3(look, [0, 0.8, 0]), 44), look: LOOK(dist(c, look), 0.004) };
  });
  const tommyS = (t) => (t < sfxAt(47) ? 0.035 : t < sfxAt(47) + 0.34 ? 0.035 * Math.pow(1 / 0.035, E.back(clamp((t - sfxAt(47)) / 0.34))) : 1);
  const tommyIn = (W, t, p = {}) => { const top = nextTop(); show(W, 'crumbs', top, 40); return put(W, 'tommy', { x: top[0] + 0.05, y: top[1], z: top[2], ry: 10, face: { expr: 'grin' }, ...p }, t, tommyS(t)); };
  add('A3', st(44), 'a tiny voice from the next pie', (W, lt, t) => {
    const top = nextTop(); shadow(W, top[0], top[2], 6);
    tommyIn(W, t, { armR: [160 + Math.sin(t * 14) * 25, 30, 0], face: { expr: 'grin' }, mute: true });
    put(W, 'max', { x: frontSpot[0], z: frontSpot[2], ry: facing(frontSpot, top), face: { expr: 'shocked' }, mute: true }, t);
    const look = add3(top, [0, 0.07, 0]), c = add3(look, [-0.6 + lt * 0.4, 0.3, 1.2 - lt * 0.35]);
    return { cam: cam(c, look, 40, { near: 0.005 }), look: LOOK(dist(c, look), 0.012) };
  });
  add('A4', st(45), 'it was my brother!', (W, lt, t) => {
    shadow(W, frontSpot[0], frontSpot[2], 8);
    put(W, 'max', { x: frontSpot[0], z: frontSpot[2], ry: facing(frontSpot, nextTop()), face: { expr: 'shocked' }, armL: [60, 40, 0], armR: [60, 40, 0], mute: true }, t);
    const look = [frontSpot[0], 3.3, frontSpot[2]], c = orbit(look, facing(frontSpot, nextTop()) + 10, 0, 6.0 - lt * 0.5);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('A5', st(46), 'two whole years on pie crust', (W, lt, t) => {
    const top = nextTop(); shadow(W, top[0], top[2], 4);
    tommyIn(W, t, { face: { expr: 'happy' }, armR: [150 + Math.sin(t * 10) * 20, 20, 0], mute: true });
    const look = add3(top, [0, 0.09, 0]), c = add3(look, [0.12 - lt * 0.03, 0.03, 0.45]);
    return { cam: cam(c, look, 40, { near: 0.005 }), look: LOOK(dist(c, look), 0.015) };
  });
  add('A6', st(47), 'Tommy: I never did my homework!', (W, lt, t) => {
    const top = nextTop(); shadow(W, top[0], top[2], 4);
    tommyIn(W, t, { armL: [160, 30, 0], armR: [160, 30, 0], face: { expr: 'shout' } });
    const look = add3(top, [0, 0.09, 0]), c = add3(look, [-0.1, 0.05, 0.45]);
    return { cam: cam(c, look, 40, { near: 0.005 }), look: LOOK(dist(c, look), 0.015) };
  });
  add('A7', sfxAt(47), 'BOING: Tommy is back', (W, lt, t) => {
    const top = nextTop(); shadow(W, top[0], top[2], 10);
    tommyIn(W, t, { armL: [160, 30, 0], armR: [160, 30, 0], face: { expr: 'grin' }, mute: true });
    poof(W, top, 1.0, t, sfxAt(47), 0.5);
    const look = add3(top, [0, 2.8, 0]), c = add3(look, [3, 0.2, 12.5]);
    return { cam: cam(c, look, 44), look: LOOK(dist(c, look), 0.003) };
  });
  add('A8', st(48), 'he was back! high five', (W, lt, t) => {
    shadow(W, frontSpot[0], frontSpot[2], 10);
    const tp = [frontSpot[0] - 3.2, 0, frontSpot[2]], five = E.out(clamp(lt / 0.35));
    put(W, 'tommy', { x: tp[0], z: tp[2], ry: 70, armR: [90 + five * 70, -10, 0], face: { expr: 'grin' }, mute: true }, t);
    put(W, 'max', { x: frontSpot[0] - 0.4, z: frontSpot[2], ry: -70, armL: [90 + five * 70, -10, 0], face: { expr: 'grin' }, mute: true }, t);
    const look = [frontSpot[0] - 1.8, 3.8, frontSpot[2]], c = add3(look, [0.5, 0, 8]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.004) };
  });
  const pinRibbon = (a, front) => { const rb = W.P.items.ribbon; if (!rb || !a) return; a.torso.add(rb); rb.visible = true; rb.position.set(front ? -0.45 : 0.45, 0.25, (a.dims.td / 2 + 0.05)); rb.rotation.set(0, 0, 0); rb.scale.setScalar(0.85); };
  add('A9', st(49), 'the judge pins the ribbon', (W, lt, t) => {
    shadow(W, frontSpot[0], frontSpot[2], 8);
    const jp = [frontSpot[0] - 2.6, 0, frontSpot[2] + 1.0];
    put(W, 'judge', { x: jp[0], z: jp[2], ry: 90, lean: 14, armR: [75, 0, 0], armL: [60, 0, 0], face: { expr: 'happy' }, mute: true }, t);
    const a = put(W, 'max', { x: frontSpot[0], z: frontSpot[2] + 1.0, ry: -90, face: { expr: 'grin' }, mute: true }, t);
    pinRibbon(a, true);
    const look = [frontSpot[0] - 1.3, 3.6, frontSpot[2] + 1.0], c = add3(look, [0.6, 0.2, 9.5 - lt * 0.4]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.004) };
  });
  add('A10', wt(49, 'most'), 'MOST HONEST KID ribbon close-up', (W, lt, t) => {
    shadow(W, frontSpot[0], frontSpot[2], 6);
    const a = put(W, 'max', { x: frontSpot[0], z: frontSpot[2], ry: 0, face: { expr: 'grin' }, mute: true }, t);
    pinRibbon(a, true);
    const look = [frontSpot[0] - 0.3, 2.9, frontSpot[2]], c = add3(look, [0.4, 0.3, 3.6 - lt * 0.3]);
    return { cam: cam(c, add3(look, [0, 0.4, 0]), 40), look: LOOK(dist(c, look), 0.008) };
  });
  const hugSpot = frontSpot;
  add('A11', st(50), 'Dad hugs Max', (W, lt, t) => {
    shadow(W, hugSpot[0], hugSpot[2], 8);
    const u = E.io(clamp(lt / 0.6));
    put(W, 'pa', { x: hugSpot[0] - 0.2, z: hugSpot[2] - 1.25, ry: 0, lean: 15 * u, armL: [70 * u, -20 * u, 0], armR: [70 * u, -20 * u, 0], face: { expr: 'happy' }, mute: true }, t);
    pinRibbon(put(W, 'max', { x: hugSpot[0], z: hugSpot[2] - 0.2, ry: 0, armL: [80 * u, -10, 0], armR: [80 * u, -10, 0], face: { expr: 'closed' }, mute: true }, t), true);
    const look = [hugSpot[0], 3.8, hugSpot[2] - 0.8], c = add3(look, [4.5, 0.2, 5.5]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.004) };
  });
  add('A12', st(51), "Dad: promise you'll never lie again?", (W, lt, t) => {
    shadow(W, hugSpot[0], hugSpot[2], 8);
    put(W, 'pa', { x: hugSpot[0] - 0.2, z: hugSpot[2] - 1.25, ry: 0, lean: 15, armL: [70, -20, 0], armR: [70, -20, 0], face: { expr: 'happy' } }, t);
    pinRibbon(put(W, 'max', { x: hugSpot[0], z: hugSpot[2] - 0.2, ry: 0, armL: [80, -10, 0], armR: [80, -10, 0], face: { expr: 'happy' }, mute: true }, t), true);
    const look = [hugSpot[0] - 0.2, 5.0, hugSpot[2] - 1.25], c = add3(look, [-1.4, 1.6, 5.2 - lt * 0.3]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('A13', st(52), 'Max: I promise...', (W, lt, t) => {
    shadow(W, hugSpot[0], hugSpot[2], 8);
    put(W, 'pa', { x: hugSpot[0] - 0.2, z: hugSpot[2] - 1.25, ry: 0, lean: 15, armL: [70, -20, 0], armR: [70, -20, 0], face: { expr: 'happy' }, mute: true }, t);
    putMax(W, { x: hugSpot[0], z: hugSpot[2] - 0.2, ry: 0, armL: [80, -10, 0], armR: [80, -10, 0], face: { expr: 'grin' }, head: [-10, 0, 0] }, t);
    const look = [hugSpot[0], 3.4, hugSpot[2]], c = orbit(look, 12, 4, 5.4 - lt * 0.4);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.006) };
  });
  add('A14', sfxAt(52), 'ZIP. Dad side-eye. The end', (W, lt, t) => {
    shadow(W, hugSpot[0], hugSpot[2], 8);
    put(W, 'pa', { x: hugSpot[0] - 0.2, z: hugSpot[2] - 1.25, ry: 0, lean: 15, armL: [70, -20, 0], armR: [70, -20, 0], face: { expr: 'sideeye', look: [0, -0.9] }, mute: true }, t);
    putMax(W, { x: hugSpot[0], z: hugSpot[2] - 0.2, ry: 0, armL: [80, -10, 0], armR: [80, -10, 0], face: { expr: lt < 0.5 ? 'shocked' : 'grin', look: [0, 0.6] }, head: [-15, 0, 0], mute: true }, t);
    poof(W, [hugSpot[0], 0, hugSpot[2] - 0.2], 1.0, t, sfxAt(52));
    const look = [hugSpot[0] - 0.1, 4.0, hugSpot[2] - 0.8], c = add3(look, [5.0, 0.0, 6.5 - lt * 0.4]);
    return { cam: cam(c, look, 40), look: LOOK(dist(c, look), 0.004) };
  });

  S.sort((a, b) => a.start - b.start);
  S[S.length - 1].end = W.data.lines.duration;
  S.cues = [];
  return S;
}
