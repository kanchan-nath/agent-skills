// SCENE 2 — his real 1910 full-length photograph, cut out, standing in a spot-lit glass museum case. BILLIONAIRE on the glass.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060607); scene.fog = new THREE.FogExp2(0x0a0b0c, 0.06);
  const env = E.nightEnv([[0, 7, 0, 3, 3, 4], [-6, 2, 4, 2, 4, 0.4], [6, 2, 4, 2, 4, 0.4]]); scene.environment = env;
  const cam = E.makeCamera(32, 0.05, 80);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const floor = E.wetFloor(40, 40, { reflect: 0.45, puddle: -1, ripples: false, rough: 0.5, seed: 9 }); scene.add(floor);

  // the case: black base, glass box, thin dark frame
  const caseG = new THREE.Group(); scene.add(caseG);
  const dark = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.35, metalness: 0.2, envMap: env });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 1.0), dark); base.position.y = 0.275; base.castShadow = base.receiveShadow = true; caseG.add(base);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.08, envMap: env, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  const gw = 1.2, gh = 2.15, gd = 0.95, gy = 0.55 + gh / 2;
  for (const [w, h, x, z, ry] of [[gw, gh, 0, gd / 2, 0], [gw, gh, 0, -gd / 2, 0], [gd, gh, gw / 2, 0, Math.PI / 2], [gd, gh, -gw / 2, 0, Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); p.position.set(x, gy, z); p.rotation.y = ry; p.renderOrder = 3; caseG.add(p); }
  const frameM = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, metalness: 0.8, roughness: 0.3, envMap: env });
  for (const [x, z] of [[gw / 2, gd / 2], [-gw / 2, gd / 2], [gw / 2, -gd / 2], [-gw / 2, -gd / 2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.025, gh, 0.025), frameM); e.position.set(x, gy, z); caseG.add(e); }
  const lid = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.04, 0.06, gd + 0.04), frameM); lid.position.y = 0.55 + gh + 0.03; caseG.add(lid);

  // the photograph, cut out, on a slim stand; a slim column where his arm rests
  const tex = await E.loadTex('assets/jdr_full_cut.png'); const asp = 504 / 1172; const ph = 1.72;
  const photoM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, roughness: 0.8, side: THREE.DoubleSide });
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(ph * asp, ph), photoM); photo.position.set(-0.05, 0.6 + ph / 2, 0.05); photo.castShadow = true; caseG.add(photo);
  photo.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(ph * asp, ph), new THREE.MeshStandardMaterial({ color: 0x0c0c0d, alphaMap: tex, transparent: true, alphaTest: 0.4 }));
  backing.position.copy(photo.position); backing.position.z -= 0.006; backing.rotation.y = Math.PI; caseG.add(backing);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.22), dark); stand.position.set(-0.05, 0.575, 0.05); caseG.add(stand);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.42, 24), frameM); col.position.set(0.24, 0.6 + 0.71, 0.0); caseG.add(col);

  // the spot from above + its beam; dim cases in the dark behind
  const spot = new THREE.SpotLight(0xffffff, 90, 12, 0.36, 0.5, 2); spot.position.set(0.1, 5.2, 0.6); spot.target.position.set(0, 1.4, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0005; scene.add(spot, spot.target);
  const bm = E.beam(4.4, 0.9, { r0: 0.08, intensity: 0.06, falloff: 0.4 }); bm.position.set(0.1, 5.2, 0.6); bm.lookAt(0, 1.4, 0); bm.rotateX(-Math.PI / 2); scene.add(bm);
  const rimL = new THREE.SpotLight(0xffffff, 25, 10, 0.5, 0.8, 2); rimL.position.set(-2.5, 3, -3); rimL.target.position.set(0, 1.4, 0); scene.add(rimL, rimL.target);
  for (const [x, z] of [[-2.5, -2.4], [2.7, -3.0]]) { const c2 = caseG.clone(true); c2.remove(c2.children.find((o) => o.material === photoM)); c2.position.set(x, 0, z); c2.rotation.y = x < 0 ? 0.5 : -0.4; scene.add(c2);
    const s2 = new THREE.SpotLight(0xffffff, 55, 10, 0.32, 0.6, 2); s2.position.set(x, 5, z + 0.5); s2.target.position.set(x, 1, z); scene.add(s2, s2.target); }
  const wallB = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshStandardMaterial({ color: 0x2a2b2d, roughness: 0.95 })); wallB.position.set(0, 4, -6.5); wallB.receiveShadow = true; scene.add(wallB);
  const wash = new THREE.SpotLight(0xffffff, 120, 14, 0.7, 1, 2); wash.position.set(0, 6, -2); wash.target.position.set(0, 1.5, -6.5); scene.add(wash, wash.target);
  const fillF = new THREE.SpotLight(0xffffff, 16, 12, 0.5, 1, 2); fillF.position.set(1.5, 2.2, 5); fillF.target.position.set(0, 0.6, 0); scene.add(fillF, fillF.target);
  const dust = E.flakes(160, [-0.6, 0.6, 0.7, 2.7, -0.45, 0.45], { size: 0.006, mode: 'dust', sway: 0.1, bright: 0.9, lights: [new THREE.Vector3(0.05, 2.5, 0.3)], glowK: 2 }); scene.add(dust);

  // BILLIONAIRE etched on the front glass + crimson rule
  const word = E.textPlane('BILLIONAIRE', 0.2, { tracking: 0.2, gain: 1.4 }); word.position.set(0, 2.5, gd / 2 + 0.004); caseG.add(word);
  const rule = E.inkRibbon([new THREE.Vector2(-word.userData.width * 0.38, 0), new THREE.Vector2(word.userData.width * 0.38, 0.002)], 0.012, { gain: 3, rough: 0.1 }); rule.position.set(0, 2.38, gd / 2 + 0.005); caseG.add(rule);

  const tW = E.cue('billionaire', 9.0) - 0.1;
  E.sfx(def.start, 'gallery', 0.8); E.sfx(tW, 'etch', 0.6);
  const keys = [{ t: 0, p: [-0.95, 1.45, 6.4], l: [0, 1.5, 0] }, { t: 3.6, p: [0.45, 1.5, 5.0], l: [0, 1.55, 0] }];
  return {
    scene, camera: cam, look: { exposure: 1.15, bloom: 0.4, bloomThr: 1.3, streak: 0.35, vignette: 0.4, grain: 0.05, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x); dust.userData.set(t); bm.userData.mat.uniforms.uT.value = t; floor.userData.set(t);
      word.userData.set(E.eo(E.k(t, tW, tW + 0.8)), E.k(t, tW, tW + 0.4)); rule.userData.set(E.eio(E.k(t, tW + 0.35, tW + 0.9))); },
    lookAt() { return { focus: cam.position.distanceTo(new THREE.Vector3(0, 1.45, 0.05)), aperture: 22, maxBlur: 14 }; },
  };
}
