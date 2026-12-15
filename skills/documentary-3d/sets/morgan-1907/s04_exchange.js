// SCENE 4 — a magic lantern projects the real NYSE photograph; a wall clock in front ticks toward the close (crimson hands).
import { plaster } from './kit.js';
import { clock } from './props.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.05);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, map: plaster(6, [3, 2]), roughness: 0.95 })); wall.position.set(0, 3.0, -6); wall.receiveShadow = true; scene.add(wall);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -1; scene.add(fl);
  const img = (await E.loadTex('assets/nyse.jpg')).image; const S = 1600;
  const pt = E.canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const sc = Math.min(S / img.width, S / img.height) * 0.98; const w = img.width * sc, h = img.height * sc; g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h); });
  const lens = new THREE.Vector3(0.5, 1.4, 2.0), C = new THREE.Vector3(-0.3, 2.8, -6), D = lens.distanceTo(C), ang = 0.24;
  const proj = new THREE.SpotLight(0xffffff, 230, 30, ang, 0.08, 1.2); proj.position.copy(lens); proj.target.position.copy(C); proj.map = pt; proj.castShadow = true; proj.shadow.mapSize.set(2048, 2048); proj.shadow.camera.near = 0.3; scene.add(proj, proj.target);
  const sc = Math.min(S / img.width, S / img.height) * 0.98, iw = img.width * sc / S, ih = img.height * sc / S;
  const fwd = C.clone().sub(lens).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), upv = new THREE.Vector3().crossVectors(right, fwd).normalize(), tA = Math.tan(ang);
  const wallPt = (u, v) => { const d = fwd.clone().addScaledVector(right, (u - 0.5) * iw * 2 * tA).addScaledVector(upv, (0.5 - v) * ih * 2 * tA); const s2 = (C.z - lens.z) / d.z; return new THREE.Vector2(lens.x + d.x * s2, lens.y + d.y * s2); };
  const dust = E.flakes(800, [-1.5, 1.8, 1.0, 3.6, -5.5, 1.8], { size: 0.007, mode: 'dust', bright: 0.6, lights: [lens, new THREE.Vector3(0, 2.4, -2)], glowK: 3.5, sway: 0.2 }); scene.add(dust);
  const bm = E.beam(D, D * tA * 1.2, { r0: 0.06, intensity: 0.008, falloff: 0.25 }); bm.position.copy(lens); bm.lookAt(C); bm.rotateX(-Math.PI / 2); scene.add(bm);
  // ink ring around the columns (photo uv ≈ 0.48, 0.55)
  const c0 = wallPt(0.485, 0.56), c1 = wallPt(0.485 + 0.14, 0.56 - 0.17);
  const ring = E.inkRibbon(E.handEllipse(c0.x, c0.y, Math.abs(c1.x - c0.x), Math.abs(c1.y - c0.y), { seed: 9 }), 0.03, { gain: 2.6, rough: 0.3 }); ring.position.z = C.z + 0.01; scene.add(ring);
  // the wall clock in the foreground
  const ck = clock(0.42, env); ck.position.set(1.65, 2.05, -0.4); ck.rotation.y = -0.25; scene.add(ck);
  const ckL = new THREE.SpotLight(0xffffff, 14, 6, 0.4, 0.8, 2); ckL.position.set(2.2, 3.2, 1.2); ckL.target.position.copy(ck.position); scene.add(ckL, ckL.target);
  const tEx = E.cue('exchange', 20.66), tMin = E.cue('minutes', 21.62);
  E.sfx(def.start, 'projector', 0.9); E.sfx(tEx, 'ink', 0.6); for (let k = 0; k < 4; k++) E.sfx(def.start + 0.4 + k * 0.95, 'tock', 0.5);
  const keys = [{ t: 0, p: [1.9, 1.75, 3.4], l: [-0.1, 2.5, -6] }, { t: 3.9, p: [1.1, 1.95, 1.6], l: [-0.4, 2.75, -6] }];
  return {
    scene, camera: cam, look: { exposure: 1.0, bloom: 0.3, bloomThr: 1.6, streak: 0.15, vignette: 0.45, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); dust.userData.set(t);
      proj.intensity = 230 * (0.97 + 0.03 * Math.sin(t * 37.0) * Math.sin(t * 11.0));
      const sec = Math.floor((u + 0.4) / 0.95); ck.userData.set(2, 16 + sec * 0.0 + Math.min(sec, 4) * 1);   // minute hand clicks forward
      ring.userData.set(E.eio(E.k(t, tEx, tEx + 0.8))); },
    lookAt(t) { const f = E.lerp(cam.position.distanceTo(ck.position), Math.abs(cam.position.z - C.z), E.sine(E.k(t, tEx - 0.4, tEx + 0.4))) ; return { focus: f, aperture: 20, maxBlur: 16 }; },
  };
}
