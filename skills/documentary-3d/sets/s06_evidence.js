// SCENE 6 — records pinned in a dark glass case: Ida Tarbell, Rockefeller, the works. Rack focus her → him; a crimson thread joins them.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x08090a, 0.05);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(60, 0.05, 40); scene.add(cam);
  scene.add(new THREE.HemisphereLight(0xb0b4ba, 0x050505, 0.05));
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x232426, map: E.noiseTex(512, 512, { seed: 31, scale: 40, oct: 3, lo: 90, hi: 140, srgb: true, repeat: [3, 2] }), roughness: 1 }));
  felt.position.set(0, 1.5, 0); felt.receiveShadow = true; scene.add(felt);
  const frameM = new THREE.MeshStandardMaterial({ color: 0x18191b, metalness: 0.7, roughness: 0.35, envMap: env });
  for (const [w, h, x, y] of [[4.3, 0.06, 0, 2.83], [4.3, 0.06, 0, 0.17], [0.06, 2.72, -2.12, 1.5], [0.06, 2.72, 2.12, 1.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), frameM); b.position.set(x, y, 0.2); scene.add(b); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.62), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.06, envMap: env, envMapIntensity: 2.5, depthWrite: false }));
  glass.position.set(0, 1.5, 0.4); glass.renderOrder = 3; scene.add(glass);

  const pinM = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.2, envMap: env });
  const pinAt = (x, y) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), pinM); p.position.set(x, y, 0.035); p.castShadow = true; scene.add(p); return p.position.clone(); };
  const put = async (src, w, x, y, rz, z = 0.012) => { const t = await E.loadTex(src); const m = E.paper(t, w, t.image.width / t.image.height, { curl: 0.025, seed: Math.round(x * 10 + 5) }); m.position.set(x, y, z); m.rotation.z = rz; scene.add(m); return m; };
  await put('assets/works_1889.jpg', 1.05, 0.15, 2.25, 0.04);
  await put('assets/cert_1897.jpg', 1.1, -1.25, 0.75, -0.05);
  const tar = await put('assets/tarbell.jpg', 0.52, -1.05, 1.62, -0.04, 0.02);
  const jdr = await put('assets/jdr_1895.jpg', 0.62, 1.15, 1.35, 0.05, 0.02);
  await put('assets/derricks.jpg', 0.7, 1.45, 0.45, 0.06);
  const pT = pinAt(-1.06, 1.62 + 0.38), pJ = pinAt(1.16, 1.35 + 0.42);

  // the crimson thread (tube, revealed along its length)
  const mid = pT.clone().lerp(pJ, 0.5); mid.y -= 0.32; mid.z += 0.06;
  const curve = new THREE.CatmullRomCurve3([pT.clone().setZ(0.045), new THREE.Vector3(E.lerp(pT.x, mid.x, 0.5), E.lerp(pT.y, mid.y, 0.75), 0.07), mid, new THREE.Vector3(E.lerp(mid.x, pJ.x, 0.5), E.lerp(mid.y, pJ.y, 0.25), 0.07), pJ.clone().setZ(0.045)]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.0045, 8, false), new THREE.MeshStandardMaterial({ color: E.INK, emissive: E.INK, emissiveIntensity: 0.9, roughness: 0.6 }));
  tube.castShadow = true; scene.add(tube); const idxN = tube.geometry.index.count;

  const key = new THREE.SpotLight(0xffffff, 40, 12, 0.55, 0.75, 2); key.position.set(-2.6, 3.8, 2.4); key.target.position.set(0, 1.4, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);
  const kick = new THREE.SpotLight(0xffffff, 14, 10, 0.4, 0.8, 2); kick.position.set(2.8, 2.6, 2.6); kick.target.position.set(1.1, 1.3, 0); scene.add(kick, kick.target);

  // lower-left caption, screen-locked
  const OV = E.overlay();
  const capT = E.textPlane('Ida M. Tarbell — McClure’s, 1902–1904', 54, { font: E.FONTS.playItalic, weight: 400, tracking: 0.03, gain: 1.05, fog: false });
  capT.geometry.translate(capT.userData.width / 2, 0, 0); capT.position.set(-840, -330, 0); OV.scene.add(capT);
  const rule = E.inkRibbon([new THREE.Vector2(0, 0), new THREE.Vector2(120, 0)], 2.2, { gain: 1, rough: 0 }); rule.position.set(-822, -362, 0); OV.scene.add(rule);

  const tIda = E.cue('ida', 26.26), tExp = E.cue('exposing', 27.92), tHow = E.cue('how', 28.62);
  E.sfx(def.start, 'room', 0.5); E.sfx(tExp, 'thread', 0.7);
  const keys = [{ t: 0, p: [-0.95, 1.55, 4.6], l: [-0.75, 1.5, 0] }, { t: 4.7, p: [0.6, 1.5, 4.4], l: [0.45, 1.45, 0] }];
  const fT = (c) => c.position.distanceTo(new THREE.Vector3(-1.05, 1.62, 0)), fJ = (c) => c.position.distanceTo(new THREE.Vector3(1.15, 1.35, 0));
  return {
    scene, camera: cam, overlay: OV, look: { exposure: 1.0, bloom: 0.35, bloomThr: 1.3, streak: 0.3, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, E.sine);
      const p = E.eio(E.k(t, tExp, tExp + 1.0)); tube.geometry.setDrawRange(0, Math.floor(idxN * p / 6) * 6); tube.visible = p > 0.002;
      const c = E.k(t, tIda, tIda + 0.5) * (1 - E.k(t, 29.3, 29.7)); capT.userData.set(E.eo(E.k(t, tIda, tIda + 0.7)), c); rule.userData.set(E.eio(E.k(t, tIda + 0.2, tIda + 0.8)), c); },
    lookAt(t) { const r = E.sine(E.k(t, tHow - 0.3, tHow + 0.5)); return { focus: E.lerp(fT(cam), fJ(cam), r), aperture: 40, maxBlur: 16 }; },
  };
}
