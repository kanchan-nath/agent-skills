// SCENE 7 — a very long boardroom table under one hanging lamp; the president (foreground, soft) faces Rockefeller at the far end.
import { woodPlanks } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.06);
  const env = E.nightEnv([[0, 5, 0, 2, 2, 3], [-6, 2, -4, 2, 3, 0.3]]); scene.environment = env;
  const cam = E.makeCamera(45, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.12));
  const woodT = woodPlanks(7, { planks: 6, dark: 30, light: 60, vertical: true }); woodT.wrapS = woodT.wrapT = THREE.RepeatWrapping; woodT.repeat.set(1, 4);
  const tableM = new THREE.MeshStandardMaterial({ color: 0x5a5a5a, map: woodT, roughness: 0.22, metalness: 0.1, envMap: env, envMapIntensity: 1.2 });
  const L = 9.0, Wt = 1.5;
  const top = new THREE.Mesh(new THREE.BoxGeometry(Wt, 0.07, L), tableM); top.position.set(0, 0.78, -0.5); top.castShadow = top.receiveShadow = true; scene.add(top);
  const legM = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 });
  for (const z of [-4.6, -0.5, 3.6]) for (const x of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.09), legM); l.position.set(x, 0.375, z); scene.add(l); }
  const chairM = new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.55, envMap: env });
  for (let z = -4.2; z <= 3.2; z += 0.9) for (const sx of [-1, 1]) { const g = new THREE.Group(); const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.48), chairM); seat.position.y = 0.48; const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.75, 0.06), chairM); back.position.set(0, 0.86, sx * 0.22);
    g.add(seat, back); g.position.set(sx * 1.05, 0, z); g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(g); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.6, envMap: env })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: 0x4a4b4d, roughness: 0.9 })); backWall.position.set(0, 3, -7.2); backWall.receiveShadow = true; scene.add(backWall);
  // the president's real portrait on the right wall, near us
  const trT = await E.loadTex('assets/roosevelt.jpg'); const tr = E.paper(trT, 0.7, 1200 / 1584, { curl: 0.0 }); tr.position.set(2.38, 1.9, 1.6); tr.rotation.y = -Math.PI / 2; scene.add(tr);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7 / (1200 / 1584) + 0.12, 0.82), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6, roughness: 0.3, envMap: env })); fr.position.set(2.42, 1.9, 1.6); scene.add(fr);
  const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: 0.9 })); sideWall.position.set(2.45, 3, -0.5); sideWall.rotation.y = -Math.PI / 2; scene.add(sideWall);
  const picLight = new THREE.SpotLight(0xffffff, 40, 5, 0.45, 0.8, 2); picLight.position.set(1.6, 3.0, 1.6); picLight.target.position.set(2.4, 1.9, 1.6); scene.add(picLight, picLight.target);

  // Rockefeller at the far end, the president's dark shoulder in the foreground
  const jdr = E.fitCast(await E.loadCast('assets/rockefeller.glb'), 1.85, { dark: 0.25, rim: 0.25 }); jdr.position.set(0, 0, -5.6); scene.add(jdr);
  const presM = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 });
  const pres = new THREE.Group(); const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.6, 8, 24), presM); torso.scale.set(1.25, 1, 0.75); torso.position.y = 1.15; const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), presM); head.position.y = 1.78; head.scale.set(1, 1.15, 1);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 16), presM); neck.position.y = 1.6; pres.add(torso, head, neck); pres.position.set(-0.55, 0, 4.05); scene.add(pres);

  // the lamp over the middle of the table (it swings on "break")
  const pivot = new THREE.Group(); pivot.position.set(0, 4.2, -1.2); scene.add(pivot);
  const shadeM = new THREE.MeshStandardMaterial({ color: 0x202123, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide, envMap: env });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.0), shadeM); cord.position.y = -1.0; pivot.add(cord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 40, 1, true), shadeM); shade.position.y = -2.1; pivot.add(shade);
  const bulb = E.glow(0.45, 3.2); bulb.position.y = -2.22; pivot.add(bulb);
  const spot = new THREE.SpotLight(0xffffff, 380, 14, 0.95, 0.6, 2); spot.position.y = -2.2; pivot.add(spot); const tgt = new THREE.Object3D(); tgt.position.y = -6; pivot.add(tgt); spot.target = tgt; spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004;
  const bm = E.beam(2.0, 1.8, { r0: 0.25, intensity: 0.05, falloff: 0.4 }); bm.position.y = -2.2; pivot.add(bm);
  const backL = new THREE.SpotLight(0xffffff, 320, 14, 0.5, 0.7, 2); backL.position.set(0.3, 3.5, -7.0); backL.target.position.set(0, 1.2, -5.4); scene.add(backL, backL.target);
  for (const z of [-3.6, 1.4]) { const s2 = new THREE.SpotLight(0xffffff, 60, 8, 0.8, 0.9, 2); s2.position.set(0, 3.6, z); s2.target.position.set(0, 0.8, z); scene.add(s2, s2.target); }
  const wallWash = new THREE.SpotLight(0xffffff, 140, 12, 1.1, 1, 2); wallWash.position.set(0, 5, -3.5); wallWash.target.position.set(0, 2.2, -7.2); scene.add(wallWash, wallWash.target);
  const dust = E.flakes(260, [-1.5, 1.5, 0.8, 3.6, -3, 0.6], { size: 0.008, mode: 'dust', bright: 1.2, lights: [new THREE.Vector3(0, 2.0, -1.2)], glowK: 2.5 }); scene.add(dust);

  const tBreak = E.cue('break', 31.34);
  E.sfx(def.start, 'room', 0.5); E.sfx(tBreak, 'creak', 0.8);
  const keys = [{ t: 0, p: [0.3, 1.12, 5.2], l: [0, 1.3, -5.6] }, { t: 2.8, p: [0.22, 1.08, 4.3], l: [0, 1.35, -5.6] }];
  return {
    scene, camera: cam, look: { exposure: 1.2, bloom: 0.4, bloomThr: 1.4, streak: 0.4, vignette: 0.5, grain: 0.055, contrast: 1.14 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x); dust.userData.set(t); bm.userData.mat.uniforms.uT.value = t;
      const s = t - tBreak; pivot.rotation.z = s > 0 ? 0.16 * Math.sin(s * 3.2) * Math.exp(-s * 0.7) : 0.012 * Math.sin(t * 1.3); pivot.rotation.x = s > 0 ? 0.05 * Math.sin(s * 3.2 + 1) * Math.exp(-s * 0.7) : 0; },
    lookAt() { return { focus: cam.position.distanceTo(jdr.position) - 0.2, aperture: 30, maxBlur: 18 }; },
  };
}
