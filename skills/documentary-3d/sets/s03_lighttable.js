// SCENE 3 — the real 1882 Standard Oil Trust certificate on a glowing light table; crimson grease pencil; rivals swallowed one by one.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x070708, 0.12);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(50, 0.03, 40);
  scene.add(new THREE.HemisphereLight(0xb0b4ba, 0x050505, 0.08));
  // the table: dark frame + glowing top
  const frameM = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.4, metalness: 0.4, envMap: env });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 2.2), frameM); tb.position.y = 0.86; scene.add(tb);
  const glowTop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(0.55) }));
  glowTop.rotation.x = -Math.PI / 2; glowTop.position.y = 0.921; scene.add(glowTop);
  const legs = [[-1.55, -0.95], [1.55, -0.95], [-1.55, 0.95], [1.55, 0.95]]; for (const [x, z] of legs) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), frameM); l.position.set(x, 0.4, z); scene.add(l); }
  const up = new THREE.PointLight(0xffffff, 0.8, 4, 2); up.position.set(0, 1.0, 0); scene.add(up);
  const key = new THREE.SpotLight(0xffffff, 14, 10, 0.5, 0.7, 2); key.position.set(-2.2, 3.4, -1.2); key.target.position.set(0, 0.9, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);

  const Y = 0.925;
  const lay = (m, x, z, rz, dy = 0) => { m.rotation.x = -Math.PI / 2; m.rotation.z = rz; m.position.set(x, Y + dy, z); scene.add(m); return m; };
  const tCert = await E.loadTex('assets/cert_1882.jpg');
  const cert = lay(E.paper(tCert, 1.55, 2048 / 1082, { curl: 0.012, seed: 2, emissive: 0.1 }), 0.05, 0.05, 0.06, 0.012);
  lay(E.paper(await E.loadTex('assets/works_1889.jpg'), 0.95, 2048 / 1588, { curl: 0.02, seed: 4, emissive: 0.08 }), -1.05, -0.55, -0.18, 0.004);
  lay(E.paper(await E.loadTex('assets/cert_1897.jpg'), 1.0, 2048 / 1105, { curl: 0.015, seed: 6, emissive: 0.08 }), 1.0, -0.62, 0.22, 0.002);
  // the three rivals that slide under the certificate
  const rivalsT = [await E.loadTex('assets/derricks.jpg'), await E.loadTex('assets/wells.jpg'), await E.loadTex('assets/works_1889.jpg')];
  const rivals = rivalsT.map((tx, i) => { const m = E.paper(tx, 0.42, tx.image.width / tx.image.height, { curl: 0.02, seed: 10 + i, emissive: 0.08 }); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
  const rivalFrom = [[1.45, 0.62, 0.35], [1.25, 0.86, -0.28], [0.55, 0.92, 0.5]];
  const rivalTo = [[0.25, 0.05, 0.1], [0.05, 0.12, -0.05], [-0.1, 0.0, 0.08]];
  const tR = [E.cue('one', 13.5), E.cue('by', 13.86), E.cue('one', 14.08)];

  // crimson grease pencil around STANDARD OIL TRUST (heading at ~x .35–.72, y .07–.20 of the sheet)
  const W0 = 1.55, H0 = 1.55 / (2048 / 1082);
  const cx = (0.535 - 0.5) * W0, cy = (0.5 - 0.135) * H0;
  const ring = E.inkRibbon(E.handEllipse(cx, cy, W0 * 0.215, H0 * 0.105, { seed: 3, wob: 0.035 }), 0.011, { gain: 2.4, rough: 0.35 });
  ring.position.z = 0.004; cert.add(ring);
  const tInk = E.cue('standard', 11.04);
  E.sfx(def.start, 'room', 0.5); E.sfx(tInk, 'pencil', 0.9); tR.forEach((t) => E.sfx(t - 0.1, 'slide', 0.7));

  const keys = [{ t: 0, p: [-1.55, 1.75, 1.95], l: [-0.2, 0.93, 0.0] }, { t: 4.6, p: [0.85, 1.7, 2.0], l: [0.35, 0.93, 0.0] }];
  return {
    scene, camera: cam, look: { exposure: 0.85, bloom: 0.3, bloomThr: 1.5, streak: 0.25, vignette: 0.5, grain: 0.05, contrast: 1.14 },
    update(t, u) {
      E.camPath(cam, keys, u, (x) => x);
      ring.userData.set(E.eio(E.k(t, tInk, tInk + 0.75)));
      rivals.forEach((m, i) => { const a = E.eio(E.k(t, tR[i] - 0.25, tR[i] + 0.12)); const f = rivalFrom[i], to = rivalTo[i];
        m.position.set(E.lerp(f[0], to[0], a), Y + 0.006 - i * 0.0005, E.lerp(f[1], to[1], a)); m.rotation.z = E.lerp(f[2], to[2], a); m.visible = a < 0.995; });
    },
    lookAt() { return { focus: cam.position.distanceTo(new THREE.Vector3(0.1, Y, 0.05)), aperture: 16, maxBlur: 14 }; },
  };
}
