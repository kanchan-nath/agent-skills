// SCENE 5 — twenty stacks of coins rise one after another under one lamp: $20,000,000 in a quarter of an hour.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060607); scene.fog = new THREE.FogExp2(0x0b0c0d, 0.07);
  const env = E.nightEnv([[0, 5, 0, 3, 2, 3], [-6, 2, 4, 2, 4, 0.8], [6, 2, 4, 2, 4, 0.8]]); scene.environment = env;
  const cam = E.makeCamera(40, 0.05, 80);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.06));
  const floor = E.wetFloor(30, 24, { reflect: 0.6, puddle: -1, ripples: false, rough: 0.35, seed: 31 }); scene.add(floor);
  const coinM = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 0.9, roughness: 0.32, envMap: env, envMapIntensity: 2.2 });
  const coinG = new THREE.CylinderGeometry(0.11, 0.11, 0.016, 40);
  const N = 20, cols = 10, gap = 0.36; const stacks = []; const r = E.rng(20);
  for (let i = 0; i < N; i++) { const col = i % cols, row = Math.floor(i / cols); const n = 22 + Math.floor(r() * 8);
    const inst = new THREE.InstancedMesh(coinG, coinM, n); inst.castShadow = true; inst.receiveShadow = true; const m = new THREE.Matrix4();
    for (let k = 0; k < n; k++) { m.makeRotationY(r() * 6.28); m.setPosition((r() - 0.5) * 0.008, 0.008 + k * 0.0165, (r() - 0.5) * 0.008); inst.setMatrixAt(k, m); }
    inst.position.set(-gap * (cols - 1) / 2 + col * gap + (row ? gap / 2 : 0), 0, row ? -0.42 : 0); scene.add(inst); stacks.push({ inst, n, i: row * cols + col }); }
  const lampY = 3.0; const spot = new THREE.SpotLight(0xffffff, 240, 12, 0.9, 0.6, 2); spot.position.set(0, lampY, 0.3); spot.target.position.set(0, 0, -0.2); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; scene.add(spot, spot.target);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide, envMap: env })); shade.position.set(0, lampY + 0.1, 0.3); scene.add(shade);
  const bulb = E.glow(0.45, 3.0); bulb.position.set(0, lampY - 0.02, 0.3); scene.add(bulb);
  const bm = E.beam(2.9, 2.6, { r0: 0.3, intensity: 0.04, falloff: 0.5 }); bm.position.set(0, lampY, 0.3); scene.add(bm);
  const front = new THREE.SpotLight(0xffffff, 30, 10, 0.7, 0.9, 2); front.position.set(0, 1.4, 3); front.target.position.set(0, 0.25, 0); scene.add(front, front.target);
  const rim = new THREE.SpotLight(0xffffff, 60, 16, 0.6, 0.8, 2); rim.position.set(0, 3.5, -5); rim.target.position.set(0, 0.3, 0); scene.add(rim, rim.target);
  const big = E.textPlane('$20,000,000', 0.62, { tracking: 0.06, gain: 1.5, weight: 600 }); big.position.set(0, 1.12, -2.6); scene.add(big);
  const rule = E.inkRibbon([new THREE.Vector2(-big.userData.width * 0.4, 0), new THREE.Vector2(big.userData.width * 0.4, 0.004)], 0.025, { gain: 3, rough: 0.1 }); rule.position.set(0, 0.73, -2.58); scene.add(rule);
  const min = E.textPlane('15 MINUTES', 0.2, { tracking: 0.32, gain: 1.3, weight: 500 }); min.position.set(0, 1.62, -2.55); scene.add(min);
  const tRaise = E.cue('raised', 24.32), tTw = E.cue('twenty', 25.08), tQ = E.cue('quarter', 26.86);
  const t0 = tRaise, t1 = 27.4; stacks.forEach((s) => { s.at = t0 + (s.i / N) * (t1 - t0); });
  E.sfx(def.start, 'room', 0.4); stacks.forEach((s, k) => { if (k % 2 === 0) E.sfx(s.at, 'coins', 0.35); }); E.sfx(tTw, 'swell', 0.6);
  const keys = [{ t: 0, p: [-2.6, 0.55, 2.3], l: [-0.6, 0.35, -0.2] }, { t: 3.9, p: [1.3, 0.75, 2.5], l: [0.2, 0.55, -0.6] }];
  return {
    scene, camera: cam, look: { exposure: 1.0, bloom: 0.45, bloomThr: 1.3, streak: 0.45, vignette: 0.45, grain: 0.05, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x); floor.userData.set(t); bm.userData.mat.uniforms.uT.value = t;
      for (const s of stacks) { const a = E.eo(E.k(t, s.at, s.at + 0.35)); s.inst.count = Math.max(0, Math.round(s.n * a)); s.inst.visible = s.inst.count > 0; }
      big.userData.set(E.eo(E.k(t, tTw, tTw + 0.8)), E.k(t, tTw, tTw + 0.4)); rule.userData.set(E.eio(E.k(t, tTw + 0.4, tTw + 1.0)));
      min.userData.set(E.eo(E.k(t, tQ, tQ + 0.6)), E.k(t, tQ, tQ + 0.3)); },
    lookAt() { return { focus: cam.position.distanceTo(new THREE.Vector3(0, 0.3, -0.2)), aperture: 22, maxBlur: 14 }; },
  };
}
