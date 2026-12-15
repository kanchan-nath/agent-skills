// Set pieces shared by the scenes (all procedural, no binary assets).
import { THREE, canvasTex, noiseTex, rng, lerp } from '../engine.js';

/** riveted steel plates (bump) for tanks: columns x rows of plates with rivets */
export function rivetBump(cols = 12, rows = 6, seed = 3) {
  return canvasTex(1024, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const pw = w / cols, ph = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * pw + ((j % 2) ? pw / 2 : 0), y = j * ph; const v = 118 + r() * 20; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 2, y + 2, pw - 4, ph - 4);
      g.fillStyle = '#5a5a5a'; g.fillRect(x, y, pw, 2); g.fillRect(x, y, 2, ph);
      g.fillStyle = '#d0d0d0'; for (let q = 0; q < 8; q++) { g.beginPath(); g.arc(x + 6 + q * (pw - 12) / 7, y + 6, 2.2, 0, 7); g.fill(); g.beginPath(); g.arc(x + 6, y + 6 + q * (ph - 12) / 7, 2.2, 0, 7); g.fill(); }
    }
  }, { srgb: false, repeat: [1, 1] });
}
/** grime / streak map (roughness + colour variation) */
export function grime(seed = 5, repeat = [1, 1]) {
  return canvasTex(512, 512, (g, w, h) => { const r = rng(seed); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, len = 40 + r() * 300, a = 0.04 + r() * 0.12; g.fillStyle = `rgba(20,20,20,${a})`; g.fillRect(x, r() * h * 0.6, 1 + r() * 5, len); }
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(30,30,30,${0.1 + r() * 0.2})`); gr.addColorStop(1, 'rgba(30,30,30,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  }, { srgb: true, repeat });
}
export function steel(env, { color = 0x6b6e72, seed = 3, cols = 12, rows = 6, rep = [3, 1] } = {}) {
  const b = rivetBump(cols, rows, seed); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.set(...rep);
  const gm = grime(seed + 1, rep);
  return new THREE.MeshStandardMaterial({ color, map: gm, metalness: 0.55, roughness: 0.48, bumpMap: b, bumpScale: 1.2, envMap: env, envMapIntensity: 0.9 });
}
export function tank(env, r = 4, h = 7, seed = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 72, 1, true), steel(env, { seed, rep: [Math.round(r * 2), 1] })); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.02, r * 0.25, 72), steel(env, { seed: seed + 9, rep: [6, 1] })); roof.position.y = h + r * 0.125; roof.castShadow = true; g.add(roof);
  // ladder up the side + top rail
  const rail = new THREE.MeshStandardMaterial({ color: 0x222325, metalness: 0.7, roughness: 0.4, envMap: env });
  const lad = new THREE.Group(); for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, 0.04), rail); s.position.set(i ? 0.25 : -0.25, h / 2, 0); lad.add(s); }
  for (let y = 0.3; y < h; y += 0.32) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.025), rail); s.position.y = y; lad.add(s); }
  lad.position.z = r + 0.06; lad.rotation.y = 0; g.add(lad); g.userData.ladder = lad;
  const top = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.025, 6, 96), rail); top.rotation.x = Math.PI / 2; top.position.y = h + 0.55; g.add(top);
  for (let a = 0; a < 48; a++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.55, 0.03), rail); const an = a / 48 * Math.PI * 2; p.position.set(Math.cos(an) * r * 0.98, h + 0.28, Math.sin(an) * r * 0.98); g.add(p); }
  return g;
}
export function barrel(env, { color = 0x2a2b2d, h = 0.88, r = 0.29, seed = 1 } = {}) {
  const pts = []; for (let i = 0; i <= 20; i++) { const y = i / 20; pts.push(new THREE.Vector2(r * (0.93 + 0.07 * Math.sin(Math.PI * y)) , y * h)); }
  const m = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.42, envMap: env, map: grime(seed, [2, 1]) });
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), m); body.castShadow = body.receiveShadow = true; g.add(body);
  for (const y of [0.04, 0.3, 0.6, 0.86]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * (0.93 + 0.07 * Math.sin(Math.PI * y)) + 0.006, 0.012, 8, 48), m); hoop.rotation.x = Math.PI / 2; hoop.position.y = y * h; g.add(hoop); }
  const lid = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 48), m); lid.rotation.x = -Math.PI / 2; lid.position.y = h - 0.01; g.add(lid);
  g.userData.r = r; g.userData.h = h; return g;
}
/** a lattice derrick (wooden oil derrick) of height h */
export function derrick(h = 9, base = 2.2, mat) {
  const g = new THREE.Group(); const top = 0.5;
  const leg = (x0, z0, x1, z1) => { const a = new THREE.Vector3(x0, 0, z0), b = new THREE.Vector3(x1, h, z1); const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, L, 0.08), mat); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(Math.PI / 2); g.add(m); return [a, b]; };
  const B = base / 2, T = top / 2;
  const corners = [[-B, -B, -T, -T], [B, -B, T, -T], [B, B, T, T], [-B, B, -T, T]]; corners.forEach((c) => leg(...c));
  const at = (c, y) => new THREE.Vector3(lerp(c[0], c[2], y / h), y, lerp(c[1], c[3], y / h));
  const bar = (a, b) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, L), mat); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); g.add(m); };
  for (let i = 0; i < 4; i++) { const c0 = corners[i], c1 = corners[(i + 1) % 4];
    for (let y = 0.0; y < h - 0.6; y += h / 7) { bar(at(c0, y + 0.01), at(c1, y + 0.01)); bar(at(c0, y), at(c1, y + h / 7)); } }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(top + 0.3, 0.15, top + 0.3), mat); cap.position.y = h; g.add(cap);
  return g;
}
export function woodPlanks(seed = 2, { w = 1024, h = 1024, planks = 8, dark = 40, light = 90, vertical = false } = {}) {
  return canvasTex(w, h, (g) => { const r = rng(seed);
    const ph = (vertical ? w : h) / planks;
    for (let i = 0; i < planks; i++) { const v = dark + r() * (light - dark);
      g.fillStyle = `rgb(${v},${v},${v})`; vertical ? g.fillRect(i * ph, 0, ph, h) : g.fillRect(0, i * ph, w, ph);
      for (let k = 0; k < 70; k++) { const a = 0.05 + r() * 0.12; g.strokeStyle = `rgba(${r() < 0.5 ? 0 : 255},${0},${0},0)`; g.fillStyle = `rgba(0,0,0,${a})`;
        if (vertical) g.fillRect(i * ph + r() * ph, 0, 1 + r() * 2, h); else g.fillRect(0, i * ph + r() * ph, w, 1 + r() * 2); }
      g.fillStyle = 'rgba(0,0,0,0.85)'; vertical ? g.fillRect(i * ph, 0, 3, h) : g.fillRect(0, i * ph, w, 3);
    } }, { srgb: true });
}
export function plaster(seed = 4, rep = [2, 1]) { return noiseTex(512, 512, { seed, scale: 10, oct: 6, lo: 120, hi: 200, repeat: rep, srgb: true }); }
