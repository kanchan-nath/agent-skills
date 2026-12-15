// SCENE 2 — no central bank: an open vault, its steel shelves empty, one bulb, dust.
import { vaultDoor } from './props.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.06);
  const env = E.nightEnv([[0, 5, 2, 3, 2, 2.5], [-5, 2, 4, 2, 3, 0.6]]); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.08));
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8d90, metalness: 0.35, roughness: 0.45, envMap: env, map: E.noiseTex(512, 512, { seed: 2, scale: 20, oct: 4, lo: 110, hi: 200, srgb: true, repeat: [2, 2] }) });
  // the wall with a round opening (a ring of boxes) and the room behind
  const R = 1.45;
  const wall = new THREE.Mesh(new THREE.RingGeometry(R, 9, 96, 1), new THREE.MeshStandardMaterial({ color: 0x2b2c2e, roughness: 0.6, metalness: 0.4, envMap: env })); wall.position.set(0, 1.6, 0); scene.add(wall);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.7, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a6d70, metalness: 0.9, roughness: 0.3, envMap: env, side: THREE.DoubleSide })); collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.6, -0.35); scene.add(collar);
  const door = vaultDoor(env, R * 0.98); const hinge = new THREE.Group(); hinge.position.set(R, 1.6, 0.25); scene.add(hinge); door.position.set(-R * 0.98, 0, 0.25); hinge.add(door);
  // inside: an empty room of steel drawers and shelves
  const room = new THREE.Group(); room.position.z = -0.7; scene.add(room);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1b, metalness: 0.5, roughness: 0.35, envMap: env })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -4); fl.receiveShadow = true; room.add(fl);
  for (const side of [-1, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.95), steel); d.position.set(side * 2.2, 0.4 + j * 0.62, -1.2 - i * 1.0); d.castShadow = d.receiveShadow = true; room.add(d);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.2), steel); h.position.set(side * 2.15, 0.4 + j * 0.62, -1.2 - i * 1.0); room.add(h); }
  for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.6), steel); s.position.set(0, 0.6 + j * 0.7, -7.2); s.castShadow = s.receiveShadow = true; room.add(s); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), steel); back.position.set(0, 1.8, -7.55); room.add(back);
  const sideW = []; for (const side of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.7 })); w.position.set(side * 2.3, 1.8, -4); w.rotation.y = -side * Math.PI / 2; room.add(w); }
  const bulbP = new THREE.Vector3(0, 2.5, -4.0); const bulb = E.glow(0.45, 3.0); bulb.position.copy(bulbP); room.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5), new THREE.MeshStandardMaterial({ color: 0x111111 })); cord.position.set(0, 3.0, -4.0); cord.scale.y = 1.6; room.add(cord);
  const pl = new THREE.SpotLight(0xffffff, 260, 10, 1.3, 0.6, 2); pl.position.copy(bulbP); pl.target.position.set(0, 0, -4); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); room.add(pl, pl.target);
  const fillD = new THREE.PointLight(0xffffff, 14, 6, 2); fillD.position.set(0.6, 2.2, 2.5); scene.add(fillD);
  const key = new THREE.SpotLight(0xffffff, 40, 12, 0.5, 0.8, 2); key.position.set(4, 4, 4); key.target.position.set(1.2, 1.6, 0.3); scene.add(key, key.target);
  const dust = E.flakes(500, [-1.8, 1.8, 0.3, 3.4, -7, 1.5], { size: 0.008, mode: 'dust', bright: 0.9, lights: [new THREE.Vector3(0, 3.0, -4.7)], glowK: 3 }); scene.add(dust);
  E.sfx(def.start, 'void', 0.6); E.sfx(def.start + 0.2, 'creak', 0.5);
  const keys = [{ t: 0, p: [-0.5, 1.55, 3.6], l: [0, 1.5, -3] }, { t: 5.5, p: [0.0, 1.55, 0.4], l: [0, 1.35, -6] }];
  return {
    scene, camera: cam, look: { exposure: 1.25, bloom: 0.45, bloomThr: 1.3, streak: 0.45, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); dust.userData.set(t); hinge.rotation.y = -1.25 - 0.05 * E.sine(E.k(u, 0, 5)); },
    lookAt() { return { focus: Math.max(1.5, cam.position.distanceTo(new THREE.Vector3(0, 1.4, -4.7))), aperture: 18, maxBlur: 14 }; },
  };
}
