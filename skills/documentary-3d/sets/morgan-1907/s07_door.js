// SCENE 7 — "And locked the door." Close on a tall panelled door: the key turns, the bolt slides, the crimson tassel swings.
import { key } from './props.js';
import { woodPlanks } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.08);
  const env = E.nightEnv([[0, 3, 3, 2, 2, 2.5], [3, 1, 2, 1.5, 2, 0.8]]); scene.environment = env;
  const cam = E.makeCamera(65, 0.02, 30);
  const doorFill = new THREE.SpotLight(0xffffff, 70, 6, 0.7, 1, 2); doorFill.position.set(-1.5, 2.6, 2.4); doorFill.target.position.set(0, 1.4, 0); scene.add(doorFill, doorFill.target);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.06));
  const wt = woodPlanks(14, { planks: 4, dark: 28, light: 55, vertical: true });
  const doorM = new THREE.MeshStandardMaterial({ map: wt, color: 0x8a8a8a, roughness: 0.45, envMap: env, envMapIntensity: 0.6 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.8, 0.08), doorM); door.position.set(0, 1.4, 0); door.receiveShadow = true; scene.add(door);
  const panelM = new THREE.MeshStandardMaterial({ map: wt, color: 0x6a6a6a, roughness: 0.4, envMap: env });
  for (const [y, h] of [[2.15, 0.9], [0.75, 1.1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.85, h, 0.03), panelM); p.position.set(0, y, 0.05); scene.add(p); }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.0, 0.06), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })); frame.position.set(0, 1.45, -0.04); scene.add(frame);
  const brass = new THREE.MeshStandardMaterial({ color: 0xbdbfc2, metalness: 1, roughness: 0.25, envMap: env, envMapIntensity: 1.4 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.015), brass); plate.position.set(0.45, 1.15, 0.05); scene.add(plate);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), brass); knob.position.set(0.45, 1.24, 0.1); scene.add(knob);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.position.set(0.45, 1.08, 0.058); scene.add(hole);
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), brass); bolt.position.set(0.58, 1.08, 0.04); scene.add(bolt);
  const k = key(env); const kp = new THREE.Group(); kp.position.set(0.45, 1.08, 0.06); scene.add(kp);
  k.rotation.y = -Math.PI / 2; k.position.z = 0.1; kp.add(k);   // shaft points into the door (−z)
  const keyL = new THREE.SpotLight(0xffffff, 60, 5, 0.5, 0.7, 2); keyL.position.set(-0.6, 2.2, 1.6); keyL.target.position.set(0.45, 1.08, 0); keyL.castShadow = true; keyL.shadow.mapSize.set(2048, 2048); keyL.shadow.bias = -0.0003; scene.add(keyL, keyL.target);
  const rim = new THREE.SpotLight(0xffffff, 10, 5, 0.6, 0.9, 2); rim.position.set(1.8, 1.4, 0.6); rim.target.position.set(0.45, 1.08, 0); scene.add(rim, rim.target);
  const dust = E.flakes(200, [-0.2, 1.0, 0.6, 1.6, 0.1, 1.2], { size: 0.004, mode: 'dust', bright: 0.7 }); scene.add(dust);
  const tLock = E.cue('locked', 33.3);
  E.sfx(tLock - 0.05, 'lock', 1.0);
  const keys = [{ t: 0, p: [-0.75, 1.32, 1.6], l: [0.4, 1.1, 0] }, { t: 2.6, p: [-0.45, 1.2, 1.25], l: [0.45, 1.08, 0] }];
  return {
    scene, camera: cam, look: { exposure: 1.1, bloom: 0.4, bloomThr: 1.3, streak: 0.35, vignette: 0.55, grain: 0.055, contrast: 1.14 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); dust.userData.set(t);
      const a = E.eio(E.k(t, tLock - 0.15, tLock + 0.35)); kp.rotation.z = -a * Math.PI / 2;
      bolt.position.x = 0.58 + 0.08 * E.eo(E.k(t, tLock + 0.2, tLock + 0.4));
      const s = Math.max(0, t - (tLock + 0.3)); k.userData.tassel.rotation.x = 0.35 * Math.sin(s * 7) * Math.exp(-s * 1.6) * (t > tLock + 0.3 ? 1 : 0); },
    lookAt() { return { focus: cam.position.distanceTo(new THREE.Vector3(0.45, 1.05, 0.1)), aperture: 40, maxBlur: 18 }; },
  };
}
