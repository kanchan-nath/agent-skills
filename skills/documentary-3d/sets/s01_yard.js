// SCENE 1 — the refinery yard at night in the rain; Rockefeller small and back-lit; his name rises in the haze.
import { tank, barrel, derrick } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080a); scene.fog = new THREE.FogExp2(0x0d0e10, 0.03);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(28, 0.1, 160);
  scene.add(new THREE.HemisphereLight(0x9aa0a8, 0x050505, 0.06));

  // floor
  const floor = E.wetFloor(80, 80, { reflect: 1.0, puddle: 0.5, seed: 4 }); floor.position.z = -10; scene.add(floor);

  // the cast, seen from behind
  const jdr = E.fitCast(await E.loadCast('assets/rockefeller.glb'), 1.85, { dark: 0.22, rim: 0.0 });
  jdr.position.set(0.55, 0, -8.6); jdr.rotation.y = Math.PI + 0.12; scene.add(jdr);

  // tanks, columns, pipes, derricks far back
  const t1 = tank(env, 4.2, 7.5, 1); t1.position.set(-6.6, 0, -17); t1.rotation.y = 0.4; scene.add(t1);
  const t2 = tank(env, 4.6, 8.2, 2); t2.position.set(7.6, 0, -18.5); t2.rotation.y = -0.6; scene.add(t2);
  const t3 = tank(env, 3.2, 6, 5); t3.position.set(-15, 0, -26); scene.add(t3);
  for (const tk of [t1, t2, t3]) tk.traverse((o) => { if (o.isMesh && o.material.bumpMap) E.rimify(o.material, 0.5, 0xdfe3e8, 4); });
  for (const [x, y, z, i] of [[-1.2, 5.5, -11, 22], [2.4, 6, -12, 22], [-12, 3, -12, 14]]) { const p = new THREE.PointLight(0xffffff, i, 14, 2); p.position.set(x, y, z); scene.add(p); }
  const colM = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.6, roughness: 0.5, envMap: env });
  const bulbs = [];
  for (const [x, z, h, r] of [[-1.8, -34, 16, 0.7], [1.6, -38, 19, 0.9], [4.2, -33, 13, 0.55], [-4.5, -40, 21, 1.0], [10, -42, 17, 0.8]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), colM); c.position.set(x, h / 2, z); scene.add(c);
    for (let y = 3; y < h; y += 4.5) { const b = E.glow(0.28, 2.2); b.position.set(x + r * 0.9, y, z + r); scene.add(b); bulbs.push(b.position.clone()); }
  }
  const pipeM = new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.45, envMap: env });
      const dm = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9 });
  for (const [x, z, h] of [[-22, -45, 11], [18, -48, 12], [24, -40, 9]]) { const d = derrick(h, 2.6, dm); d.position.set(x, 0, z); scene.add(d); }

  // foreground: barrels near the lens (soft focus)
  const bars = [[-2.6, 0.2, 0.2], [-3.2, -0.4, 1.1], [2.9, -1.4, 2.2]];
  for (const [x, z, ry] of bars) { const b = barrel(env, { seed: 3 }); b.position.set(x, 0, z); b.rotation.y = ry; scene.add(b); }
  const lying = barrel(env, { seed: 8 }); lying.rotation.z = Math.PI / 2; lying.position.set(-2.1, 0.29, -1.6); scene.add(lying);

  // light: the glow between the tanks behind him (back light), refinery lamps, cold fill
  const back = new THREE.SpotLight(0xffffff, 420, 60, 0.33, 0.7, 2); back.position.set(0.4, 5.2, -22); back.target.position.set(0.5, 0, -7.5); back.castShadow = true;
  back.shadow.mapSize.set(2048, 2048); back.shadow.bias = -0.0004; back.shadow.camera.near = 4; back.shadow.camera.far = 40; scene.add(back, back.target);
  const haloBack = E.glow(16, 0.7); haloBack.position.set(0.4, 3.2, -27); scene.add(haloBack);
  const haloCore = E.glow(4.5, 1.8); haloCore.position.set(0.4, 2.2, -25.5); scene.add(haloCore);
  for (const [x, y, z, i] of [[-8, 9, -24, 30], [9, 10, -27, 28], [-2, 13, -36, 45]]) { const p = new THREE.PointLight(0xffffff, i, 40, 1.7); p.position.set(x, y, z); scene.add(p); }
  const fill = new THREE.DirectionalLight(0xc8d0da, 0.12); fill.position.set(-5, 6, 8); scene.add(fill);
  const beamB = E.beam(20, 5.5, { r0: 1.0, intensity: 0.03, falloff: 0.6 }); beamB.position.set(0.4, 5.2, -22); beamB.lookAt(0.6, 0, -4); beamB.rotateX(-Math.PI / 2); scene.add(beamB);

  // steam + haze layers
  const hz = [];
  for (const [x, y, z, w, h, o, s] of [[0, 3.5, -31, 30, 10, 0.03, 1], [-5, 1.4, -13, 18, 4, 0.012, 2], [5, 5.5, -36, 34, 12, 0.025, 3]]) {
    const c = E.hazeCard(w, h, { opacity: o, seed: s }); c.position.set(x, y, z); scene.add(c); hz.push(c); }

  // rain
  const lightsForRain = [new THREE.Vector3(0.4, 2.5, -24), new THREE.Vector3(0.4, 4.0, -20), ...bulbs.slice(0, 4)];
  const rainN = E.rain(5200, [-9, 9, 0, 9, -22, 1.5], { speed: 10, len: 0.5, width: 0.016, wind: 0.8, lights: lightsForRain, base: 0.03, glowK: 3.2 });
  if (!location.search.includes("norain")) scene.add(rainN);

  // the name
  const name = E.textPlane('JOHN D. ROCKEFELLER', 0.62, { tracking: 0.13, weight: 600, gain: 1.6 }); name.position.set(0.45, 3.1, -11.2); scene.add(name);
  const rulePts = [new THREE.Vector2(-name.userData.width * 0.42, 0), new THREE.Vector2(name.userData.width * 0.42, 0.01)];
  const rule = E.inkRibbon(rulePts, 0.03, { gain: 3.2, rough: 0.1 }); rule.position.set(0.45, 2.62, -11.15); scene.add(rule);

  const S = def.start, tName = E.cue('john', 4.7) - 0.15, tRule = E.cue('rockefeller', 5.5);
  E.sfx(S, 'rain_in', 1); E.sfx(tName, 'swell', 0.8); E.sfx(tRule, 'ink', 0.5);

  const keys = [{ t: 0, p: [0.0, 0.42, 2.6], l: [0.35, 1.25, -9] }, { t: 7.2, p: [0.15, 0.55, -1.6], l: [0.45, 1.45, -9] }];
  return {
    scene, camera: cam, look: { exposure: 0.95, bloom: 0.5, bloomThr: 1.3, streak: 0.55, vignette: 0.4, grain: 0.055, contrast: 1.12 },
    update(t, u) {
      E.camPath(cam, keys, u, (x) => x);   // linear push from frame one
      floor.userData.set(t); rainN.userData.set(t); hz.forEach((c, i) => c.userData.set(t, 0.004 + i * 0.002));
      beamB.userData.mat.uniforms.uT.value = t;
      const rv = E.eo(E.k(t, tName, tName + 1.1)); name.userData.set(rv, E.k(t, tName, tName + 0.6)); name.position.y = 3.1 + (1 - rv) * -0.25;
      rule.userData.set(E.eio(E.k(t, tRule, tRule + 0.55)));
    },
    lookAt(t) { const d = cam.position.distanceTo(jdr.position) ; return { focus: d, aperture: 34, maxBlur: 16 }; },
  };
}
