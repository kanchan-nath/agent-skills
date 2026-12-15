// SCENE 5 — a magic lantern throws the real 1904 Puck "Next!" onto a plaster wall; crimson ink traces an arm and rings the Capitol.
import { plaster } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.05);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.04));
  // room
  const wallM = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, map: plaster(4, [3, 2]), roughness: 0.95 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), wallM); wall.position.set(0, 3.0, -6); wall.receiveShadow = true; scene.add(wall);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -1; fl.receiveShadow = true; scene.add(fl);

  // the cartoon, padded square for the projector
  const img = (await E.loadTex('assets/puck_left.jpg')).image; const S = 1600; const TOP = 0.085, CROP = 0.8;
  const pt = E.canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const sc = Math.min(S / img.width, S / (img.height * CROP)) * 0.98; const w = img.width * sc, h = img.height * CROP * sc; g.drawImage(img, 0, img.height * TOP, img.width, img.height * CROP, (S - w) / 2, (S - h) / 2, w, h); });
  const lens = new THREE.Vector3(0.6, 1.35, 1.6), C = new THREE.Vector3(-0.2, 2.75, -6), D = lens.distanceTo(C);
  const ang = 0.22;
  const proj = new THREE.SpotLight(0xffffff, 230, 30, ang, 0.08, 1.2); proj.position.copy(lens); proj.target.position.copy(C); proj.map = pt; proj.castShadow = true; proj.shadow.mapSize.set(2048, 2048); proj.shadow.camera.near = 0.3; scene.add(proj, proj.target);
  // the image on the wall: half size = D*tan(ang) (perpendicular approx) → map uv to wall
  const half = D * Math.tan(ang); const sc = Math.min(S / img.width, S / (img.height * CROP)) * 0.98; const iw = img.width * sc / S, ih = img.height * CROP * sc / S;
  const vv = (v) => (v - TOP) / CROP;   // cartoon v → cropped v
  const fwd = C.clone().sub(lens).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const tA = Math.tan(ang);
  const wallPt = (u, v0) => { const v = vv(v0); const d = fwd.clone().addScaledVector(right, (u - 0.5) * iw * 2 * tA).addScaledVector(upv, (0.5 - v) * ih * 2 * tA); const s2 = (C.z - lens.z) / d.z; return new THREE.Vector2(lens.x + d.x * s2, lens.y + d.y * s2); };
  // lantern body (foreground, soft focus)
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, metalness: 0.7, roughness: 0.35, envMap: env });
  const lantern = new THREE.Group(); scene.add(lantern);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.55), bodyM); lantern.add(box);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 20), bodyM); chim.position.set(0, 0.38, 0.05); lantern.add(chim);
  const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.36, 28), bodyM); barrelL.rotation.x = Math.PI / 2; barrelL.position.z = -0.42; lantern.add(barrelL);
    lantern.position.copy(lens).add(new THREE.Vector3(0, 0, 0.62)); lantern.lookAt(C.x, C.y, C.z); lantern.rotateY(Math.PI);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.6), bodyM); stand.position.set(lens.x, 0.6, lens.z + 0.65); scene.add(stand);
  // beam + dust
  const bm = E.beam(D, half * 1.35, { r0: 0.06, intensity: 0.007, falloff: 0.25 }); bm.position.copy(lens); bm.lookAt(C); bm.rotateX(-Math.PI / 2); scene.add(bm);
  const dust = E.flakes(900, [-1.5, 1.8, 1.0, 3.6, -5.5, 1.4], { size: 0.007, mode: 'dust', bright: 0.6, lights: [lens, new THREE.Vector3(0.2, 2.2, -2)], glowK: 3.5, sway: 0.2 }); scene.add(dust);

  // ink on the wall
  const inkG = new THREE.Group(); inkG.position.z = C.z + 0.01; scene.add(inkG);
  const arm = [[0.66, 0.66], [0.56, 0.61], [0.46, 0.64], [0.40, 0.74], [0.33, 0.80], [0.25, 0.76], [0.17, 0.71], [0.07, 0.70]].map(([u, v]) => wallPt(u, v));
  const armCurve = new THREE.SplineCurve(arm); const armR = E.inkRibbon(armCurve.getPoints(120), 0.035, { gain: 2.6, rough: 0.3 }); inkG.add(armR);
  const cap = wallPt(0.145, 0.47); const capR = E.inkRibbon(E.handEllipse(cap.x, cap.y, half * 2 * iw * 0.16, half * 2 * ih * 0.15, { seed: 5 }), 0.035, { gain: 2.6, rough: 0.3 }); inkG.add(capR);
  const tArm = E.cue('arms', 22.88), tCap = E.cue('capitol', 24.2);
  E.sfx(def.start, 'projector', 0.9); E.sfx(tArm, 'ink', 0.6); E.sfx(tCap, 'ink', 0.7);

  const keys = [{ t: 0, p: [1.25, 1.42, 3.2], l: [-0.1, 2.6, -6], mm: 32 }, { t: 5.0, p: [-0.25, 2.3, -2.2], l: [-0.9, 2.65, -6], mm: 42 }];
  return {
    scene, camera: cam, look: { exposure: 1.0, bloom: 0.3, bloomThr: 1.6, streak: 0.12, vignette: 0.45, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); dust.userData.set(t); bm.userData.mat.uniforms.uT.value = t;
      proj.intensity = 230 * (0.97 + 0.03 * Math.sin(t * 37.0) * Math.sin(t * 11.0));
      armR.userData.set(E.eio(E.k(t, tArm, tArm + 1.0))); capR.userData.set(E.eio(E.k(t, tCap - 0.05, tCap + 0.6))); },
    lookAt() { const f = Math.abs(cam.position.z - C.z) / Math.max(0.2, Math.cos(0.15)); return { focus: f, aperture: 18, maxBlur: 16 }; },
  };
}
