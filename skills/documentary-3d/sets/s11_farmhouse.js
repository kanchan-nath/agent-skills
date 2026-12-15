// SCENE 11 — night, falling snow, a plank farmhouse with one lit window; slow push to the window; ROCKEFELLER; fade out.
import { woodPlanks } from './kit.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0c0e); scene.fog = new THREE.FogExp2(0x15171a, 0.045);
  const env = E.nightEnv([[0, 8, -6, 10, 4, 0.35]]); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 120);
  scene.add(new THREE.HemisphereLight(0x9aa2ad, 0x0b0b0c, 0.35));
  const moon = new THREE.DirectionalLight(0xd6dce4, 1.1); moon.position.set(-8, 12, -6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); scene.add(moon);
  // snow ground with drifts
  const g = new THREE.PlaneGeometry(80, 80, 120, 120); const p = g.attributes.position; const r = E.rng(3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.12 * Math.sin(x * 0.7 + Math.sin(y * 0.5)) + 0.08 * Math.sin(y * 1.3 + x * 0.2) + 0.05 * Math.sin(x * 2.1 + y * 1.7)); }
  g.computeVertexNormals();
  const snowM = new THREE.MeshStandardMaterial({ color: 0xbfc3c8, roughness: 0.95, bumpMap: E.noiseTex(512, 512, { seed: 5, scale: 40, oct: 4, repeat: [12, 12] }), bumpScale: 0.25 });
  const ground = new THREE.Mesh(g, snowM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // the farmhouse
  const house = new THREE.Group(); scene.add(house);
  const plank = woodPlanks(4, { planks: 14, dark: 36, light: 70 }); plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 1);
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, map: plank, roughness: 0.9 });
  const HW = 5.0, HD = 3.6, HH = 2.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(HW, HH, HD), wallM); body.position.y = HH / 2; body.castShadow = body.receiveShadow = true; house.add(body);
  const roofM = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, roughness: 0.9 });
  const roofShape = new THREE.Shape(); roofShape.moveTo(-HD / 2 - 0.35, 0); roofShape.lineTo(0, 1.6); roofShape.lineTo(HD / 2 + 0.35, 0); roofShape.lineTo(-HD / 2 - 0.35, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: HW + 0.5, bevelEnabled: false }), roofM); roof.rotation.y = Math.PI / 2; roof.position.set(-(HW + 0.5) / 2, HH, 0); roof.castShadow = true; house.add(roof);
  const gableM = new THREE.MeshStandardMaterial({ color: 0x6e6e6e, map: plank, roughness: 0.9 });
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 0.45), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 })); chim.position.set(1.5, HH + 1.2, -0.4); chim.castShadow = true; house.add(chim);
  const trimM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.06), trimM); door.position.set(-1.2, 0.95, HD / 2 + 0.02); house.add(door);
  // windows: one lit, one dark
  const winLit = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.95), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(1.6) })); winLit.position.set(1.1, 1.45, HD / 2 + 0.012); house.add(winLit);
  const winDark = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.95), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1, metalness: 0.5, envMap: env })); winDark.position.set(2.4 - 0.2, 1.45, HD / 2 + 0.012); winDark.position.x = -2.15 + 0.0; winDark.visible = false; house.add(winDark);
  for (const [w, h, x, y] of [[0.05, 0.95, 1.1, 1.45], [0.85, 0.05, 1.1, 1.45], [1.0, 0.07, 1.1, 1.95], [1.0, 0.07, 1.1, 0.95], [0.07, 1.07, 0.6, 1.45], [0.07, 1.07, 1.6, 1.45]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), trimM); b.position.set(x, y, HD / 2 + 0.035); house.add(b); }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.18), roofM); sill.position.set(1.1, 0.93, HD / 2 + 0.09); house.add(sill);
  const inLight = new THREE.PointLight(0xffffff, 9, 8, 2); inLight.position.set(1.1, 1.4, HD / 2 + 0.5); scene.add(inLight);
  const pool = new THREE.SpotLight(0xffffff, 26, 10, 0.7, 0.8, 2); pool.position.set(1.1, 1.5, HD / 2 - 0.3); pool.target.position.set(1.3, 0, HD / 2 + 3.5); pool.castShadow = true; scene.add(pool, pool.target);
  const halo = E.glow(1.2, 0.5); halo.position.set(1.1, 1.45, HD / 2 + 0.15); house.add(halo);
  // fence, woodpile, bare trees
  const postM = new THREE.MeshStandardMaterial({ color: 0x1f1f20, roughness: 0.9 });
  for (let x = -7; x <= 7; x += 1.4) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), postM); post.position.set(x, 0.5, 5.4 + 0.1 * Math.sin(x)); post.rotation.z = 0.04 * Math.sin(x * 3); post.castShadow = true; scene.add(post);
    if (x < 7) { for (const y of [0.45, 0.85]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.05), postM); rail.position.set(x + 0.7, y, 5.4); rail.castShadow = true; scene.add(rail); } } }
  for (let i = 0; i < 18; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 10), postM); l.rotation.z = Math.PI / 2; l.position.set(-3.6 + (i % 6) * 0.0, 0.11 + Math.floor(i / 6) * 0.19, HD / 2 - 0.2 - (i % 6) * 0.21); l.position.x = -3.3; scene.add(l); }
  const treeM = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 });
  const tree = (x, z, h, seed) => { const rr = E.rng(seed); const grp = new THREE.Group();
    const branch = (p, dir, len, rad, depth) => { const end = p.clone().addScaledVector(dir, len); const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.7, rad, len, 6), treeM); m.position.copy(p).lerp(end, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.castShadow = true; grp.add(m);
      if (depth > 0) for (let k = 0; k < 3; k++) { const nd = dir.clone().add(new THREE.Vector3((rr() - 0.5) * 1.3, rr() * 0.5, (rr() - 0.5) * 1.3)).normalize(); branch(end, nd, len * (0.6 + rr() * 0.2), rad * 0.62, depth - 1); } };
    branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), h * 0.45, 0.16, 4); grp.position.set(x, 0, z); scene.add(grp); };
  tree(-6.2, -1.5, 6.5, 2); tree(6.8, -2.5, 7.5, 5); tree(-9, -6, 6, 8); tree(9.5, 1.5, 5.5, 11);
  const snow = E.flakes(5000, [-10, 10, 0, 9, -8, 16], { size: 0.035, speed: 0.55, sway: 0.35, mode: 'snow', bright: 0.8, lights: [new THREE.Vector3(1.1, 1.45, HD / 2 + 0.6)], glowK: 3 }); scene.add(snow);
  const haze = E.hazeCard(40, 10, { opacity: 0.03 }); haze.position.set(0, 3, -10); scene.add(haze);

  // end title (overlay, after the grade)
  const OV = E.overlay();
  const title = E.textPlane('ROCKEFELLER', 120, { tracking: 0.32, gain: 1.0, weight: 500, fog: false }); title.position.set(0, 10, 0); OV.scene.add(title);
  const rule = E.inkRibbon([new THREE.Vector2(-130, 0), new THREE.Vector2(130, 0)], 3, { gain: 1, rough: 0 }); rule.position.set(0, -78, 0); OV.scene.add(rule);

  const tLamp = E.cue('lamp', 49.28), tLight = E.cue('light', 53.44), tEnd = 54.9;
  E.sfx(def.start, 'wind', 1); E.sfx(tLamp, 'flare', 0.5); E.sfx(tLight, 'swell', 0.8); E.sfx(55.7, 'end', 1);
  const keys = [{ t: 0, p: [-0.6, 1.5, 15.5], l: [0.3, 1.6, 0] }, { t: 8.3, p: [0.95, 1.5, 6.2], l: [1.1, 1.45, HD / 2] }];
  return {
    scene, camera: cam, overlay: OV, look: { exposure: 1.0, bloom: 0.45, bloomThr: 1.5, streak: 0.25, vignette: 0.45, grain: 0.06, contrast: 1.1 },
    update(t, u) { E.camPath(cam, keys, u, (x) => E.lerp(x, E.sine(x), 0.4)); snow.userData.set(t); haze.userData.set(t);
      const flare = 1 + 0.5 * Math.exp(-Math.max(0, t - tLamp) * 3) * (t > tLamp ? 1 : 0) + 0.45 * E.sine(E.k(t, tLight - 0.2, tLight + 1.4));
      const flick = 1 + 0.025 * Math.sin(t * 9.1) * Math.sin(t * 5.3);
      winLit.material.color.setScalar(1.6 * flare * flick); inLight.intensity = 9 * flare * flick; pool.intensity = 26 * flare * flick; halo.material.color.setScalar(0.5 * flare);
      const ti = E.k(t, 55.7, 56.6), fo = 1 - E.sine(E.k(t, 58.0, 58.5)); title.userData.set(E.eo(ti), ti * fo); rule.userData.set(E.eio(E.k(t, 56.1, 56.9)), fo); },
    lookAt(t) { return { focus: cam.position.distanceTo(new THREE.Vector3(1.1, 1.45, HD / 2)), aperture: 18, maxBlur: 14, fade: 1 - E.sine(E.k(t, tEnd, 55.6)), bloom: 0.45 + 0.25 * E.sine(E.k(t, tLight - 0.2, tLight + 1.4)) }; },
  };
}
