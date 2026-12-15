// SCENE 4 — ten barrels under one lamp; a crimson band paints nine of them; 90% in the haze.
import { barrel } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060607); scene.fog = new THREE.FogExp2(0x0b0c0d, 0.07);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 80);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const floor = E.wetFloor(40, 30, { reflect: 0.7, puddle: 0.45, seed: 12, ripples: false }); scene.add(floor);

  const N = 10, gap = 0.78, x0 = -gap * (N - 1) / 2;
  const bands = [];
  const inkM = new THREE.MeshStandardMaterial({ color: E.INK, emissive: E.INK, emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.1 });
  for (let i = 0; i < N; i++) {
    const b = barrel(env, { seed: 20 + i, color: 0x3a3b3e }); b.position.set(x0 + i * gap, 0, (i % 2) * 0.06); b.rotation.y = i * 0.7; scene.add(b);
    if (i < 9) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.297, 0.297, 0.17, 48, 1, true), inkM); band.position.set(b.position.x, 0.45, b.position.z); scene.add(band); bands.push(band); }
  }
  // the hanging lamp
  const lampY = 3.1;
  const shadeM = new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide, envMap: env });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 40, 1, true), shadeM); shade.position.set(0, lampY, 0.2); scene.add(shade);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3), shadeM); cord.position.set(0, lampY + 1.6, 0.2); scene.add(cord);
  const bulb = E.glow(0.5, 3.5); bulb.position.set(0, lampY - 0.12, 0.2); scene.add(bulb);
  const spot = new THREE.SpotLight(0xffffff, 120, 14, 0.95, 0.65, 2); spot.position.set(0, lampY - 0.1, 0.2); spot.target.position.set(0, 0, 0.1); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; scene.add(spot, spot.target);
  const bm = E.beam(3.1, 3.0, { r0: 0.3, intensity: 0.045, falloff: 0.5 }); bm.position.set(0, lampY - 0.1, 0.2); scene.add(bm);
  const rim = new THREE.SpotLight(0xffffff, 40, 20, 0.6, 0.8, 2); rim.position.set(0, 4, -6); rim.target.position.set(0, 0.5, 0); scene.add(rim, rim.target);
  const dust = E.flakes(220, [-1.6, 1.6, 0.4, 3.0, -0.8, 1.2], { size: 0.007, mode: 'dust', bright: 0.8, lights: [new THREE.Vector3(0, 2.6, 0.2)], glowK: 2.5 }); scene.add(dust);

  const y1880 = E.textPlane('1880', 0.34, { tracking: 0.2, gain: 1.4 }); y1880.position.set(-2.9, 1.55, -1.4); scene.add(y1880);
  const big = E.textPlane('90%', 1.45, { tracking: 0.02, gain: 1.5, weight: 600 }); big.position.set(0.9, 1.95, -4.4); scene.add(big);
  const cap = E.textPlane('OF U.S. OIL REFINING · 1880', 0.2, { tracking: 0.25, gain: 1.3, weight: 500 }); cap.position.set(0.9, 0.95, -4.35); scene.add(cap);

  const t1880 = E.cue('eighteen', 15.24), tNine = E.cue('nine', 17.0), tBar = E.cue('barrels', 18.3);
  E.sfx(def.start, 'room', 0.5); E.sfx(t1880, 'tick', 0.4); for (let i = 0; i < 9; i++) E.sfx(tNine + i * 0.105, 'brush', 0.35); E.sfx(tBar, 'swell', 0.7);
  const keys = [{ t: 0, p: [-4.9, 0.95, 4.4], l: [-1.4, 0.72, -0.5] }, { t: 5.8, p: [2.6, 1.05, 4.9], l: [0.6, 1.05, -1.6] }];
  return {
    scene, camera: cam, look: { exposure: 1.0, bloom: 0.45, bloomThr: 1.25, streak: 0.45, vignette: 0.45, grain: 0.05, contrast: 1.12 },
    update(t, u) {
      E.camPath(cam, keys, u, (x) => x); dust.userData.set(t); floor.userData.set(t); bm.userData.mat.uniforms.uT.value = t;
      bands.forEach((b, i) => { const a = E.eo(E.k(t, tNine + i * 0.105, tNine + i * 0.105 + 0.22)); b.scale.set(1, Math.max(0.001, a), 1); b.visible = a > 0.001; });
      y1880.userData.set(E.eo(E.k(t, t1880, t1880 + 0.6)), E.k(t, t1880, t1880 + 0.3));
      big.userData.set(E.eo(E.k(t, tBar, tBar + 0.9)), E.k(t, tBar, tBar + 0.5)); big.position.y = 1.95 - 0.2 * (1 - E.eo(E.k(t, tBar, tBar + 1.2)));
      cap.userData.set(E.eo(E.k(t, tBar + 0.35, tBar + 1.1)), E.k(t, tBar + 0.35, tBar + 0.7));
    },
    lookAt() { return { focus: cam.position.distanceTo(new THREE.Vector3(0, 0.5, 0)), aperture: 20, maxBlur: 14 }; },
  };
}
