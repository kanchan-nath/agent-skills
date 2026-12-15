// SCENE 8 — 4:45 in the morning: the mantel clock on the library table, crimson hands, burnt-down candles; $25,000,000.
import { library, clock } from './props.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.06);
  const env = E.nightEnv([[0, 4, -2, 2, 2, 2.5], [-6, 2, 2, 2, 3, 0.4]]); scene.environment = env;
  const cam = E.makeCamera(40, 0.03, 40);
  const L = library(E, scene, env, { dawn: false }); const Y = L.tableY; L.glows.forEach((g) => g.scale.setScalar(0.12)); L.spots.forEach((s) => (s.intensity = 35));
  // mantel clock: a dark case with the face
  const caseM = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.3, metalness: 0.4, envMap: env });
  const cg = new THREE.Group(); const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.16), caseM); box.position.y = 0.2; cg.add(box);
    const ck = clock(0.13, env, { rim: true }); ck.position.set(0, 0.3, 0.085); cg.add(ck); ck.userData.set(4, 45);
  cg.position.set(0.05, Y, -1.4); cg.rotation.y = 0.1; cg.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(cg);
  // candles burnt down + papers
  const wax = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.6 });
  for (const [x, z, h] of [[-0.45, -1.2, 0.07], [-0.32, -1.55, 0.05], [0.5, -1.7, 0.09]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 20), wax); c.position.set(x, Y + h / 2, z); c.castShadow = true; scene.add(c);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.015, 24), caseM); s.position.set(x, Y + 0.008, z); scene.add(s); }
  const paperT = E.canvasTex(512, 700, (g) => { g.fillStyle = '#8f8d88'; g.fillRect(0, 0, 512, 700); g.fillStyle = 'rgba(30,30,30,.55)'; for (let y = 60; y < 660; y += 22) g.fillRect(40, y, 300 + (y * 37 % 130), 3); });
  for (const [x, z, r] of [[-0.45, -1.75, 0.3], [0.45, -1.85, -0.2], [0.25, -1.55, 0.05]]) { const p = E.paper(paperT, 0.3, 512 / 700, { curl: 0.02, seed: Math.round(x * 10) + 5 }); p.rotation.x = -Math.PI / 2; p.rotation.z = r; p.position.set(x, Y + 0.004, z); scene.add(p); }
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 12), caseM); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.6; pen.position.set(0.3, Y + 0.012, -1.3); scene.add(pen);
  const hand = new THREE.SpotLight(0xffffff, 14, 4, 0.5, 0.8, 2); hand.position.set(-0.8, Y + 1.0, -0.4); hand.target.position.set(0.05, Y + 0.25, -1.4); scene.add(hand, hand.target);
  // words
  const t445 = E.cue('four', 35.3), t25 = E.cue('twentyfive', 38.24);
  const time = E.textPlane('4:45 A.M.', 0.16, { tracking: 0.18, gain: 1.4, weight: 600 }); time.position.set(-0.42, Y + 0.6, -2.0); scene.add(time);
  const big = E.textPlane('$25,000,000', 0.2, { tracking: 0.06, gain: 1.5, weight: 600 }); big.position.set(0.5, Y + 0.6, -2.1); scene.add(big);
  const rule = E.inkRibbon([new THREE.Vector2(-big.userData.width * 0.4, 0), new THREE.Vector2(big.userData.width * 0.4, 0.002)], 0.008, { gain: 3, rough: 0.1 }); rule.position.set(0.5, Y + 0.48, -2.09); scene.add(rule);
  E.sfx(def.start, 'room', 0.5); E.sfx(t445, 'chime', 0.7); E.sfx(t25, 'swell', 0.6);
  const target = new THREE.Vector3(0.05, Y + 0.28, -1.4);
  const keys = [{ t: 0, p: [-0.75, Y + 0.5, 0.45], l: [0.0, Y + 0.32, -1.6] }, { t: 5.8, p: [0.5, Y + 0.55, 0.35], l: [0.1, Y + 0.36, -1.7] }];
  return {
    scene, camera: cam, look: { exposure: 1.1, bloom: 0.25, bloomThr: 2.0, streak: 0.0, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); L.lamps.forEach((b) => (b.userData.mat.uniforms.uT.value = t)); L.fire.intensity = 4 * (0.85 + 0.15 * Math.sin(t * 7.3));
      time.userData.set(E.eo(E.k(t, t445, t445 + 0.7)), E.k(t, t445, t445 + 0.4)); time.quaternion.copy(cam.quaternion);
      big.userData.set(E.eo(E.k(t, t25, t25 + 0.8)), E.k(t, t25, t25 + 0.4)); big.quaternion.copy(cam.quaternion); rule.quaternion.copy(cam.quaternion); rule.userData.set(E.eio(E.k(t, t25 + 0.4, t25 + 1.0))); },
    lookAt() { return { focus: cam.position.distanceTo(target), aperture: 12, maxBlur: 12 }; },
  };
}
