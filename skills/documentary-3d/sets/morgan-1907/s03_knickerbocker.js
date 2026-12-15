// SCENE 3 — the real Knickerbocker Trust photograph and the 1907 crowd on Wall Street on a light table; ink ring + ink line.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x070708, 0.1);
  const env = E.nightEnv(); scene.environment = null;   // paper must not mirror the room lights
  const cam = E.makeCamera(45, 0.03, 40);
  scene.add(new THREE.HemisphereLight(0xb0b4ba, 0x050505, 0.08));
  const frameM = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.4, metalness: 0.4, envMap: env });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 2.4), frameM); tb.position.y = 0.86; scene.add(tb);
  const glowTop = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(0.2) })); glowTop.rotation.x = -Math.PI / 2; glowTop.position.y = 0.921; scene.add(glowTop);
  const up = new THREE.PointLight(0xffffff, 0.6, 4, 2); up.position.set(0.3, 2.6, 1.2); scene.add(up);
  const key = new THREE.SpotLight(0xffffff, 9, 10, 0.6, 0.7, 2); key.position.set(-1.2, 3.6, 2.4); key.target.position.set(0, 0.9, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);
  const Y = 0.925;
  const lay = (m, x, z, rz, dy) => { m.rotation.x = -Math.PI / 2; m.rotation.z = rz; m.position.set(x, Y + dy, z); scene.add(m); return m; };
  const kW = 1.6, kA = 2048 / 1497, cW = 1.05, cA = 1245 / 1548;
  const kn = lay(E.paper(await E.loadTex('assets/knickerbocker.jpg'), kW, kA, { curl: 0.012, seed: 2, emissive: 0.04, rough: 1 }), -0.7, 0.05, 0.05, 0.01);
  const cr = lay(E.paper(await E.loadTex('assets/panic_crowd_1907.jpg'), cW, cA, { curl: 0.015, seed: 5, emissive: 0.04, rough: 1 }), 1.15, -0.05, -0.07, 0.012);
  lay(E.paper(await E.loadTex('assets/baker.jpg'), 0.8, 1600 / 1287, { curl: 0.02, seed: 7, emissive: 0.03, rough: 1 }), 0.2, -0.85, 0.12, 0.004);
  // ink in each print's own uv space (u → x, v from top → y)
  const P = (W, A) => (u, v) => new THREE.Vector2((u - 0.5) * W, (0.5 - v) * (W / A));
  const kp = P(kW, kA); const sign = kp(0.945, 0.43);
  const ring = E.inkRibbon(E.handEllipse(sign.x, sign.y, kW * 0.045, (kW / kA) * 0.22, { seed: 4, wob: 0.04, start: 1.2 }), 0.011, { gain: 2.4, rough: 0.3 }); ring.position.z = 0.03; kn.add(ring);
  const cp = P(cW, cA); const line = new THREE.SplineCurve([[0.30, 0.97], [0.36, 0.84], [0.42, 0.72], [0.47, 0.62], [0.53, 0.55], [0.60, 0.51]].map(([u, v]) => cp(u, v)));
  const lineR = E.inkRibbon(line.getPoints(80), 0.011, { gain: 2.4, rough: 0.3 }); lineR.position.z = 0.02; cr.add(lineR);
  const tK = E.cue('knickerbocker', 15.32), tL = E.cue('lines', 17.86);
  E.sfx(def.start, 'room', 0.5); E.sfx(tK, 'pencil', 0.9); E.sfx(tL, 'ink', 0.6);
  const keys = [{ t: 0, p: [-1.0, 2.05, 1.5], l: [-0.45, Y, 0.0] }, { t: 2.6, p: [-0.35, 2.0, 1.45], l: [-0.1, Y, 0.0] }, { t: 5.2, p: [1.1, 2.0, 1.35], l: [1.15, Y, -0.05] }];
  return {
    scene, camera: cam, look: { exposure: 1.3, bloom: 0.2, bloomThr: 2.0, streak: 0.0, vignette: 0.5, grain: 0.05, contrast: 1.14 },
    update(t, u) { E.camPath(cam, keys, u, E.sine); ring.userData.set(E.eio(E.k(t, tK, tK + 0.8))); lineR.userData.set(E.eio(E.k(t, tL + 0.2, tL + 1.4))); },
    lookAt(t) { const tgt = t < tL ? new THREE.Vector3(-0.3, Y, 0) : new THREE.Vector3(1.15, Y, 0); return { focus: cam.position.distanceTo(tgt), aperture: 14, maxBlur: 12 }; },
  };
}
