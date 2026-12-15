// Props for THE PANIC OF 1907: Morgan's library (night or dawn), the key with its crimson tassel, clocks, a vault door.
import { woodPlanks } from './kit.js';
import { THREE, canvasTex, rng, INK, FONTS } from '../engine.js';

export function bookSpines(seed = 3) {
  return canvasTex(1024, 1024, (g, w, h) => { const r = rng(seed); g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let j = 0; j < rows; j++) { let x = 4; const y0 = j * rh + 10;
      while (x < w - 10) { const bw = 10 + r() * 22, bh = rh * (0.62 + r() * 0.3), v = 30 + r() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y0 + rh - 14 - bh, bw, bh);
        g.fillStyle = `rgba(230,230,230,${0.15 + r() * 0.25})`; for (const yy of [0.15, 0.8]) g.fillRect(x + 2, y0 + rh - 14 - bh * (1 - yy), bw - 4, 2); x += bw + 1 + (r() < 0.08 ? 18 : 0); }
      g.fillStyle = '#2a2a2a'; g.fillRect(0, y0 + rh - 14, w, 12); }
  }, { srgb: true });
}
export function key(env) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xc8c8c8, metalness: 1, roughness: 0.28, envMap: env, envMapIntensity: 1.4 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 12, 40), m); bow.position.x = -0.1; g.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 16), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.02; g.add(shaft);
  for (const [x, h] of [[0.075, 0.035], [0.09, 0.028], [0.06, 0.022]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.01, h, 0.006), m); b.position.set(x, -h / 2, 0); g.add(b); }
  const ink = new THREE.MeshStandardMaterial({ color: INK, emissive: INK, emissiveIntensity: 0.55, roughness: 0.7 });
  const tas = new THREE.Group(); const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), ink); tas.add(knot);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 6), ink); cord.position.y = 0.025; tas.add(cord);
  const r = rng(5); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0012, 0.07 + r() * 0.01, 4), ink); s.position.set(Math.cos(a) * 0.007, -0.04, Math.sin(a) * 0.007); s.rotation.z = Math.cos(a) * 0.12; s.rotation.x = Math.sin(a) * 0.12; tas.add(s); }
  tas.position.set(-0.1, -0.07, 0); g.add(tas); g.userData.tassel = tas;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function clockFace(hourMarks = true) {
  return canvasTex(1024, 1024, (g, w) => { const c = w / 2; g.fillStyle = '#b9b6b0'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, c - 40, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 120, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 18 : 40; g.lineWidth = i % 5 ? 4 : 9; g.beginPath(); g.moveTo(c + Math.sin(a) * (c - 46), c - Math.cos(a) * (c - 46)); g.lineTo(c + Math.sin(a) * (c - 46 - l), c - Math.cos(a) * (c - 46 - l)); g.stroke(); }
    if (hourMarks) { g.fillStyle = '#111'; g.font = `600 92px "${FONTS.play}"`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * Math.PI * 2; g.fillText(s, c + Math.sin(a) * (c - 190), c - Math.cos(a) * (c - 190)); }); }
  }, { srgb: true });
}
/** a clock: face (radius R) + hour and minute hands in ink; set(h, m) */
export function clock(R, env, { rim = true } = {}) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.6 })); g.add(face);
  if (rim) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, R * 0.06, 16, 96), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.3, envMap: env })); g.add(ring); }
  const ink = new THREE.MeshStandardMaterial({ color: INK, emissive: INK, emissiveIntensity: 0.5, roughness: 0.4 });
  const mk = (len, w) => { const p = new THREE.Group(); const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, R * 0.012), ink); h.position.y = len * 0.42; p.add(h); p.position.z = R * 0.02; g.add(p); return p; };
  const hh = mk(R * 0.55, R * 0.05), mm = mk(R * 0.8, R * 0.03); const pin = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.04, R * 0.04, R * 0.04, 20), ink); pin.rotation.x = Math.PI / 2; pin.position.z = R * 0.03; g.add(pin);
  g.userData.set = (h, m) => { mm.rotation.z = -m / 60 * Math.PI * 2; hh.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; };
  return g;
}
/** Morgan's library: shelves to the ceiling, long table, chairs, fireplace, lamps (night) or a tall window (dawn). */
export function library(E, scene, env, { dawn = false } = {}) {
  const ret = {};
  const shelvesT = bookSpines(3); shelvesT.wrapS = THREE.RepeatWrapping; shelvesT.repeat.set(3, 1);
  const shelfM = new THREE.MeshStandardMaterial({ map: shelvesT, roughness: 0.85, color: 0xbdbdbd });
  const W = 9, D = 11, Hh = 4.6;
  for (const [x, z, ry, w] of [[-W / 2, -1, Math.PI / 2, D], [W / 2, -1, -Math.PI / 2, D], [0, -6.5, 0, W]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, Hh), shelfM.clone()); s.material.map = shelvesT.clone(); s.material.map.needsUpdate = true; s.material.map.repeat.set(w / 3, 1); s.position.set(x, Hh / 2, z); s.rotation.y = ry; s.receiveShadow = true; scene.add(s); }
  const woodT = woodPlanks(7, { planks: 10, dark: 26, light: 52, vertical: true }); woodT.wrapS = woodT.wrapT = THREE.RepeatWrapping; woodT.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 2), new THREE.MeshStandardMaterial({ map: woodT, color: 0x777777, roughness: 0.4, envMap: env, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -1; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.2), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 1, map: E.noiseTex(256, 512, { seed: 8, scale: 30, oct: 3, lo: 60, hi: 110, srgb: true }) })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, -1.6); rug.receiveShadow = true; scene.add(rug);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 2), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, Hh, -1); scene.add(ceil);
  // table + chairs
  const tableT = woodPlanks(11, { planks: 5, dark: 22, light: 44, vertical: true }); tableT.wrapS = tableT.wrapT = THREE.RepeatWrapping; tableT.repeat.set(1, 3);
  const tableM = new THREE.MeshStandardMaterial({ map: tableT, color: 0x6a6a6a, roughness: 0.2, metalness: 0.05, envMap: env, envMapIntensity: 1.0 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 5.6), tableM); top.position.set(0, 0.78, -1.8); top.castShadow = top.receiveShadow = true; scene.add(top); ret.tableY = 0.82;
  const legM = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.5 });
  for (const z of [-4.3, -1.8, 0.7]) for (const x of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), legM); l.position.set(x, 0.38, z); scene.add(l); }
  const chairM = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6, envMap: env });
  ret.chairs = [];
  for (let z = -4.1; z <= 0.6; z += 0.95) for (const sx of [-1, 1]) { const g = new THREE.Group(); const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), chairM); seat.position.y = 0.48; const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, 0.07), chairM); back.position.set(0, 0.92, sx * 0.24);
    g.add(seat, back); g.position.set(sx * 1.05, 0, z); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); ret.chairs.push(g); }
  // fireplace on the back wall
  const stoneM = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 });
  const fp = new THREE.Group(); const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.4), stoneM); mantel.position.y = 1.5; fp.add(mantel);
  for (const x of [-1.05, 1.05]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.35), stoneM); p.position.set(x, 0.75, 0); fp.add(p); }
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.position.set(0, 0.65, -0.05); fp.add(hole);
  fp.position.set(0, 0, -6.3); scene.add(fp);
  const fire = new THREE.PointLight(0xffffff, dawn ? 0 : 6, 7, 2); fire.position.set(0, 0.45, -5.9); scene.add(fire); ret.fire = fire;
  const ember = E.glow(1.4, dawn ? 0 : 0.7); ember.position.set(0, 0.35, -6.1); scene.add(ember); ret.ember = ember;
  // Morgan's own portrait over the mantel (real Steichen photograph)
  ret.portraitY = 2.6;
  // lamps over the table
  ret.lamps = []; ret.glows = []; ret.spots = [];
  if (!dawn) {
    for (const z of [-3.2, -0.6]) { const shade = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.26, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f1f20, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide, envMap: env })); shade.position.set(0, 2.55, z); scene.add(shade);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 2), legM); cord.position.set(0, 3.6, z); scene.add(cord);
      const b = E.glow(0.4, 2.8); b.position.set(0, 2.43, z); scene.add(b); ret.glows.push(b);
      const s = new THREE.SpotLight(0xffffff, 160, 9, 0.95, 0.65, 2); s.position.set(0, 2.45, z); s.target.position.set(0, 0, z); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0005; scene.add(s, s.target); ret.spots.push(s);
      const bm = E.beam(2.4, 2.2, { r0: 0.25, intensity: 0.035, falloff: 0.4 }); bm.position.set(0, 2.45, z); scene.add(bm); ret.lamps.push(bm); }
    const wash = new THREE.SpotLight(0xffffff, 70, 14, 1.1, 1, 2); wash.position.set(0, 4.2, 1.5); wash.target.position.set(0, 1.6, -6.5); scene.add(wash, wash.target);
    scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.1));
  } else {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(2.2) })); win.position.set(W / 2 - 0.02, 2.2, -2.2); win.rotation.y = -Math.PI / 2; scene.add(win);
    for (const [y, z] of [[2.2, -2.2]]) { const bars = new THREE.Group(); for (const dy of [-0.5, 0.5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.6), legM); b.position.set(W / 2 - 0.05, y + dy, z); bars.add(b); } const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 0.05), legM); v.position.set(W / 2 - 0.05, y, z); bars.add(v); scene.add(bars); }
    const sun = new THREE.DirectionalLight(0xffffff, 11); sun.position.set(W / 2 + 4, 4.2, -1.4); sun.target.position.set(-1, 0, -2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 }); scene.add(sun, sun.target);
    const shaft = E.beam(7.5, 1.6, { r0: 0.9, intensity: 0.08, falloff: 0.3 }); shaft.position.set(W / 2, 3.0, -2.2); shaft.lookAt(-1.2, 0.6, -2.6); shaft.rotateX(-Math.PI / 2); scene.add(shaft); ret.shaft = shaft;
    scene.add(new THREE.HemisphereLight(0xc0c6ce, 0x0a0a0a, 2.2));
    const wf = new THREE.SpotLight(0xffffff, 220, 14, 1.0, 1, 2); wf.position.set(3.5, 3.5, -2.2); wf.target.position.set(-2, 1, -3); scene.add(wf, wf.target);
  }
  return ret;
}
/** a bank-vault door (round, bolts) standing open on a hinge at +x */
export function vaultDoor(env, R = 1.4) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x8a8d90, metalness: 0.9, roughness: 0.32, envMap: env, envMapIntensity: 1.2 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.45, 96), m); disc.rotation.x = Math.PI / 2; g.add(disc);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 20), m); b.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); b.rotation.z = a + Math.PI / 2; g.add(b); }
  for (let k = 1; k <= 3; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * (0.25 * k), 0.02, 8, 96), m); ring.position.z = 0.24; g.add(ring); }
  const wheel = new THREE.Group(); for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, R * 0.9, 12), m); sp.rotation.z = i * Math.PI / 3; wheel.add(sp); } wheel.position.z = 0.36; g.add(wheel);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g;
}
