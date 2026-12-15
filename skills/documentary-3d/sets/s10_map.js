// SCENE 10 — the real 1827 Finley map of New York on a dark desk under a low lamp; a crimson pin drops on Richford; 1839.
import { woodPlanks } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x08090a, 0.08);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(35, 0.01, 40);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const wt = woodPlanks(12, { planks: 7, dark: 22, light: 48 }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 2);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: 0x777777, map: wt, roughness: 0.35, envMap: env, envMapIntensity: 0.6 })); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);
  const mt = await E.loadTex('assets/map_1827.jpg'); const MW = 2.7, MA = 3000 / 2336, MH = MW / MA;
  const map = E.paper(mt, MW, MA, { curl: 0.01, seed: 3, rough: 0.9 }); map.rotation.x = -Math.PI / 2; map.position.y = 0.004; scene.add(map);
  const at = (u, v) => new THREE.Vector3((u - 0.5) * MW, 0.006, (v - 0.5) * MH);   // map uv → desk
  const R = at(0.43, 0.555);
  // the lamp: low, from the left, raking across the paper
  const lamp = new THREE.SpotLight(0xffffff, 55, 9, 0.75, 0.65, 2); lamp.position.set(-2.4, 1.0, -0.6); lamp.target.position.set(0.2, 0, 0.1); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0003; scene.add(lamp, lamp.target);
  const shadeM = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide, envMap: env });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 40, 1, true), shadeM); shade.position.copy(lamp.position); shade.lookAt(lamp.target.position); shade.rotateX(-Math.PI / 2); scene.add(shade);
  const bulb = E.glow(0.32, 2.4); bulb.position.copy(lamp.position).lerp(lamp.target.position, 0.05); scene.add(bulb);
  const fill = new THREE.DirectionalLight(0xffffff, 0.08); fill.position.set(2, 3, 3); scene.add(fill);
  // the pin
  const pin = new THREE.Group(); const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0006, 0.09, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: 0.25, envMap: env })); needle.position.y = 0.045;
  const headM = new THREE.MeshStandardMaterial({ color: E.INK, emissive: E.INK, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.1, envMap: env });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 24, 16), headM); head.position.y = 0.095; pin.add(needle, head); pin.traverse((o) => { o.castShadow = true; }); pin.position.copy(R); scene.add(pin);
  const ring = E.inkRibbon(E.handEllipse(0, 0, 0.07, 0.05, { seed: 8, wob: 0.06 }), 0.006, { gain: 2.4, rough: 0.3 }); ring.rotation.x = -Math.PI / 2; ring.position.copy(R).setY(0.0075); scene.add(ring);
  // words, lying on the paper beside the pin
  const place = E.textPlane('Richford, New York', 0.06, { font: E.FONTS.playItalic, weight: 400, tracking: 0.02, gain: 1.15, color: '#f2eee6' });
  place.geometry.translate(place.userData.width / 2, 0, 0); place.position.set(R.x + 0.075, 0.16, R.z); scene.add(place);
  const year = E.textPlane('1839', 0.075, { weight: 600, tracking: 0.12, gain: 1.3 }); year.geometry.translate(year.userData.width / 2, 0, 0); year.position.set(R.x + 0.075, 0.07, R.z); scene.add(year);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })); bg.rotation.x = -Math.PI / 2; bg.scale.set(place.userData.width + 0.08, 0.24, 1); bg.position.set(R.x + 0.06 + place.userData.width / 2, 0.007, R.z + 0.02); bg.visible = false;

  const tR = E.cue('richford', 44.62), tY = E.cue('eighteen', 45.92);
  E.sfx(def.start, 'room', 0.4); E.sfx(tR + 0.18, 'pin', 0.9); E.sfx(tY, 'tick', 0.4);
  const keys = [{ t: 0, p: [R.x - 1.15, 0.62, R.z + 1.05], l: [R.x - 0.2, 0, R.z - 0.05] }, { t: 3.6, p: [R.x + 0.08, 0.36, R.z + 0.5], l: [R.x + 0.18, 0, R.z] }];
  return {
    scene, camera: cam, look: { exposure: 1.05, bloom: 0.4, bloomThr: 1.2, streak: 0.4, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x);
      const d = E.k(t, tR, tR + 0.22); pin.position.y = R.y + (1 - E.ei(d)) * 0.5; pin.visible = t > tR - 0.01;
      ring.userData.set(E.eio(E.k(t, tR + 0.25, tR + 0.85)));
      place.userData.set(E.k(t, tR + 0.3, tR + 1.1), E.k(t, tR + 0.3, tR + 0.5)); year.userData.set(E.eo(E.k(t, tY, tY + 0.6)), E.k(t, tY, tY + 0.3));
      place.quaternion.copy(cam.quaternion); year.quaternion.copy(cam.quaternion); },
    lookAt() { return { focus: cam.position.distanceTo(R), aperture: 10, maxBlur: 16 }; },
  };
}
