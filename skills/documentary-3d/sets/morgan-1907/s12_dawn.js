// SCENE 12 — dawn in the empty library: chairs pushed back, cold window light, the key with its crimson tassel on the table.
import { library, key } from './props.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0c0d); scene.fog = new THREE.FogExp2(0x15161a, 0.05);
  const env = E.nightEnv([[6, 3, -2, 2, 4, 4], [0, 5, 0, 3, 2, 0.6]]); scene.environment = env;
  const cam = E.makeCamera(35, 0.03, 60);
  const L = library(E, scene, env, { dawn: true }); const Y = L.tableY;
  const r = E.rng(4); L.chairs.forEach((c, i) => { c.position.x += Math.sign(c.position.x) * (0.25 + r() * 0.35); c.rotation.y = (r() - 0.5) * 0.7; });
  const portrait = E.paper(await E.loadTex('assets/morgan_steichen.jpg'), 0.95, 1400 / 1793, { curl: 0 }); portrait.position.set(0, 2.55, -6.45); scene.add(portrait);
  const k = key(env); k.scale.setScalar(1.3); k.rotation.x = -Math.PI / 2; k.rotation.z = 0.5; k.position.set(0.15, Y + 0.012, -0.4); scene.add(k);
  k.userData.tassel.rotation.x = Math.PI / 2; k.userData.tassel.position.set(-0.1, 0, 0.0);
  const keyL = new THREE.SpotLight(0xffffff, 14, 4, 0.35, 0.9, 2); keyL.position.set(1.2, Y + 1.6, 0.2); keyL.target.position.copy(k.position); scene.add(keyL, keyL.target);
  const dust = E.flakes(600, [-1, 4.4, 0.4, 3.6, -4.5, -0.3], { size: 0.007, mode: 'dust', bright: 1.0, lights: [new THREE.Vector3(3.2, 2.2, -2.3)], glowK: 3 }); scene.add(dust);
  const OV = E.overlay();
  const title = E.textPlane('THE PANIC OF 1907', 92, { tracking: 0.26, gain: 1.0, weight: 500, fog: false }); title.position.set(0, 12, 0); OV.scene.add(title);
  const rule = E.inkRibbon([new THREE.Vector2(-150, 0), new THREE.Vector2(150, 0)], 3, { gain: 1, rough: 0 }); rule.position.set(0, -62, 0); OV.scene.add(rule);
  const tFed = E.cue('federal', 51.76), tEnd = 54.6;
  E.sfx(def.start, 'dawn', 0.8); E.sfx(55.6, 'end', 1);
  const keys = [{ t: 0, p: [-0.6, 2.4, 3.2], l: [0.05, 0.9, -1.6] }, { t: 3.4, p: [0.12, Y + 0.6, 0.3], l: [0.15, Y, -0.42] }];
  return {
    scene, camera: cam, overlay: OV, look: { exposure: 1.3, bloom: 0.45, bloomThr: 1.3, streak: 0.35, vignette: 0.45, grain: 0.06, contrast: 1.1 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); dust.userData.set(t); L.shaft.userData.mat.uniforms.uT.value = t;
      const ti = E.k(t, 55.6, 56.4), fo = 1 - E.sine(E.k(t, 57.0, 57.5)); title.userData.set(E.eo(ti), ti * fo); rule.userData.set(E.eio(E.k(t, 55.9, 56.6)), fo); },
    lookAt(t) { return { focus: cam.position.distanceTo(k.position), aperture: 22, maxBlur: 16, fade: 1 - E.sine(E.k(t, tEnd, 55.4)) }; },
  };
}
