// SCENE 11 — the real first page of the Federal Reserve Act (23 Dec 1913) on a dark desk, low raking lamp; 1913; ink ring.
import { woodPlanks } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x08090a, 0.08);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(40, 0.01, 40);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const wt = woodPlanks(12, { planks: 7, dark: 22, light: 48 }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 2);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: 0x777777, map: wt, roughness: 0.35, envMap: env, envMapIntensity: 0.6 })); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);
  const PW = 1.3, PA = 799 / 1260, PH = PW / PA;
  const page = E.paper(await E.loadTex('assets/fed_act_1913.jpg'), PW, PA, { curl: 0.008, seed: 3, rough: 0.9 }); page.rotation.x = -Math.PI / 2; page.position.y = 0.004; scene.add(page);
  const at = (u, v) => new THREE.Vector3((u - 0.5) * PW, 0.006, (v - 0.5) * PH);
  const lamp = new THREE.SpotLight(0xffffff, 55, 9, 0.75, 0.65, 2); lamp.position.set(-2.2, 0.9, -0.9); lamp.target.position.set(0.2, 0, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0003; scene.add(lamp, lamp.target);
  const bulb = E.glow(0.3, 2.2); bulb.position.copy(lamp.position); scene.add(bulb);
  const fill = new THREE.DirectionalLight(0xffffff, 0.12); fill.position.set(2, 3, 3); scene.add(fill);
  // pen + inkwell near the page
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.5, roughness: 0.3, envMap: env });
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.22, 16), dark); pen.rotation.z = Math.PI / 2; pen.rotation.y = -0.5; pen.position.set(0.85, 0.01, 0.25); pen.castShadow = true; scene.add(pen);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 32), dark); well.position.set(0.95, 0.04, -0.35); well.castShadow = true; scene.add(well);
  // ink ring around "Federal Reserve Act" (uv ≈ 0.30, 0.50) — drawn in the page's own plane
  const c = at(0.30, 0.50);
  const ring = E.inkRibbon(E.handEllipse(0, 0, PW * 0.14, PH * 0.022, { seed: 6, wob: 0.03 }), 0.006, { gain: 2.4, rough: 0.3 }); ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, 0.0075, c.z); scene.add(ring);
  const year = E.textPlane('1913', 0.12, { tracking: 0.16, weight: 600, gain: 1.35 }); year.position.set(at(0.72, 0.28).x, 0.14, at(0.72, 0.28).z); scene.add(year);
  const tSix = E.cue('six', 47.18), tFed = E.cue('federal', 51.76);
  E.sfx(def.start, 'room', 0.4); E.sfx(tSix, 'tick', 0.35); E.sfx(tFed, 'pencil', 0.8);
  const fp = at(0.30, 0.5);
  const keys = [{ t: 0, p: [0.6, 0.55, -1.2], l: [0.1, 0, -0.35] }, { t: 4.5, p: [-0.05, 0.42, 0.75], l: [fp.x + 0.05, 0, fp.z - 0.05] }];
  return {
    scene, camera: cam, look: { exposure: 1.05, bloom: 0.4, bloomThr: 1.3, streak: 0.35, vignette: 0.5, grain: 0.055, contrast: 1.14 },
    update(t, u) { E.camPath(cam, keys, u, E.sine);
      year.userData.set(E.eo(E.k(t, tSix, tSix + 0.7)), E.k(t, tSix, tSix + 0.4)); year.quaternion.copy(cam.quaternion);
      ring.userData.set(E.eio(E.k(t, tFed - 0.25, tFed + 0.5))); },
    lookAt(t) { return { focus: cam.position.distanceTo(new THREE.Vector3(fp.x, 0, fp.z)), aperture: 12, maxBlur: 16 }; },
  };
}
