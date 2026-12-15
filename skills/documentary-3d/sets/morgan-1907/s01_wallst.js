// SCENE 1 — Wall Street at night in the rain; Morgan small and back-lit at the end of the street; his name between the columns.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080a); scene.fog = new THREE.FogExp2(0x0d0e10, 0.028);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(28, 0.1, 160);
  scene.add(new THREE.HemisphereLight(0x9aa0a8, 0x050505, 0.07));
  const floor = E.wetFloor(80, 90, { reflect: 1.0, puddle: 0.5, seed: 7 }); floor.position.z = -15; scene.add(floor);
  // streetcar rails
  const railM = new THREE.MeshStandardMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.25, envMap: env });
  for (const x of [-0.75, 0.75, -2.15, -0.65]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 80), railM); r.position.set(x + (x < -1 ? 0 : 0), 0.01, -20); if (x === -0.65) r.position.x = -2.15 + 1.5; scene.add(r); }
  // street walls: tall stone buildings with lit windows
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a4b4e, roughness: 0.75, map: E.noiseTex(512, 512, { seed: 3, scale: 12, oct: 5, lo: 90, hi: 170, srgb: true, repeat: [4, 6] }) });
  const winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(0.32) }); const r = E.rng(17);
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const h = 14 + r() * 14, d = 7 + r() * 3, z = -4 - i * 8.5; const b = new THREE.Mesh(new THREE.BoxGeometry(6, h, d), stone); b.position.set(side * 8.5, h / 2, z); b.receiveShadow = true; scene.add(b);
    for (let y = 2.5; y < h - 1; y += 2.4) for (let k = 0; k < 3; k++) if (z < -20 && r() < 0.08) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), winM); w.position.set(side * 5.49, y, z - d / 2 + 1.2 + k * (d - 2.4) / 2); w.rotation.y = -side * Math.PI / 2; scene.add(w); }
    // cornices
    const c = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, d + 0.4), stone); c.position.set(side * 8.5, h, z); scene.add(c);
  }
  // the bank front at the end of the street: steps, eight columns, pediment
  const bank = new THREE.Group(); const marble = new THREE.MeshStandardMaterial({ color: 0x9c9ea2, roughness: 0.55, envMap: env, envMapIntensity: 0.5 });
  for (let s = 0; s < 6; s++) { const st = new THREE.Mesh(new THREE.BoxGeometry(14 - s * 0.3, 0.22, 2.6 - s * 0.35), marble); st.position.set(0, 0.11 + s * 0.22, -s * 0.17); bank.add(st); }
  for (let i = 0; i < 8; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.2, 32), marble); col.position.set(-6 + i * (12 / 7), 1.32 + 4.6, -1.2); col.castShadow = true; bank.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), marble); cap.position.set(col.position.x, 10.7, -1.2); bank.add(cap); }
  const ent = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 2.2), marble); ent.position.set(0, 11.55, -1.2); bank.add(ent);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 2.0, 3, 1), marble); ped.rotation.z = Math.PI / 2; ped.rotation.y = Math.PI / 2; ped.scale.set(1, 1, 0.38); ped.position.set(0, 13.1, -1.2); bank.add(ped);
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(13, 10.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.8 })); wallB.position.set(0, 5.6, -3.3); bank.add(wallB);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(1.6) })); door.position.set(0, 3.4, -3.04); bank.add(door);
  bank.position.set(0, 0, -34); scene.add(bank);
  // back light out of the bank door, street lamps, rain
  const back = new THREE.SpotLight(0xffffff, 520, 60, 0.38, 0.7, 2); back.position.set(0, 3.6, -36.5); back.target.position.set(0.4, 0, -14); back.castShadow = true; back.shadow.mapSize.set(2048, 2048); back.shadow.bias = -0.0004; back.shadow.camera.near = 2; scene.add(back, back.target);
  const halo = E.glow(9, 0.7); halo.position.set(0, 3.4, -36.6); scene.add(halo);
  const lampPos = [];
  for (const [x, z] of [[-4.6, -6], [4.6, -12], [-4.6, -19], [4.6, -26]]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.2, 12), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.6, roughness: 0.4 })); post.position.set(x, 2.1, z); scene.add(post);
    const g = E.glow(0.45, 2.0); g.position.set(x, 4.25, z); scene.add(g); const pl = new THREE.PointLight(0xffffff, 22, 12, 2); pl.position.set(x, 4.1, z); scene.add(pl); lampPos.push(new THREE.Vector3(x, 4.2, z)); }
  const hz = []; for (const [x, y, z, w, h, o, s] of [[0, 4, -30, 30, 10, 0.03, 1], [0, 1.4, -16, 20, 3, 0.012, 2]]) { const c = E.hazeCard(w, h, { opacity: o, seed: s }); c.position.set(x, y, z); scene.add(c); hz.push(c); }
  const rainN = E.rain(3600, [-7, 7, 0, 9, -24, 1.5], { speed: 10, len: 0.5, width: 0.014, wind: 0.7, lights: [new THREE.Vector3(0, 3.4, -33), ...lampPos], base: 0.02, glowK: 1.8 }); scene.add(rainN);
  // Morgan, from behind
  const jpm = E.fitCast(await E.loadCast('assets/morgan.glb'), 1.82, { dark: 0.22 }); jpm.position.set(0.5, 0, -13.5); jpm.rotation.y = Math.PI + 0.1; scene.add(jpm);
  // words
  const oct = E.textPlane('OCTOBER 1907', 0.5, { tracking: 0.3, gain: 1.4 }); oct.geometry.translate(oct.userData.width / 2, 0, 0); oct.position.set(-4.3, 4.6, -12); scene.add(oct);
  const name = E.textPlane('J. PIERPONT MORGAN', 0.8, { tracking: 0.13, gain: 1.6 }); name.position.set(0.3, 4.4, -24); scene.add(name);
  const rule = E.inkRibbon([new THREE.Vector2(-name.userData.width * 0.42, 0), new THREE.Vector2(name.userData.width * 0.42, 0.01)], 0.04, { gain: 3.2, rough: 0.1 }); rule.position.set(0.3, 3.75, -23.95); scene.add(rule);
  const tOct = E.cue('october', 0.44), tName = E.cue('j', 7.74) - 0.1, tRule = E.cue('morgan', 8.24);
  E.sfx(def.start, 'rain_in', 1); E.sfx(tName, 'swell', 0.8); E.sfx(tRule, 'ink', 0.5);
  const keys = [{ t: 0, p: [0.0, 0.5, 4.0], l: [0.35, 1.6, -14] }, { t: 9.8, p: [0.2, 0.6, -5.5], l: [0.45, 1.9, -14] }];
  return {
    scene, camera: cam, look: { exposure: 0.95, bloom: 0.5, bloomThr: 1.3, streak: 0.5, vignette: 0.42, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x); floor.userData.set(t); rainN.userData.set(t); hz.forEach((c, i) => c.userData.set(t, 0.004 + i * 0.002));
      oct.userData.set(E.eo(E.k(t, tOct, tOct + 0.9)), E.k(t, tOct, tOct + 0.5) * (1 - E.k(t, 6.6, 7.2)));
      const rv = E.eo(E.k(t, tName, tName + 1.1)); name.userData.set(rv, E.k(t, tName, tName + 0.6)); name.position.y = 4.4 - (1 - rv) * 0.3;
      rule.userData.set(E.eio(E.k(t, tRule, tRule + 0.55))); },
    lookAt() { return { focus: cam.position.distanceTo(jpm.position), aperture: 34, maxBlur: 16 }; },
  };
}
