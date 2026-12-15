// SCENE 8 — 1911: the real 1897 trust certificate splits into 34 pieces; they turn over and become his 1913 portrait, bigger.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x040405); scene.fog = new THREE.FogExp2(0x08090a, 0.035);
  const env = E.nightEnv(); scene.environment = env;
  const cam = E.makeCamera(40, 0.05, 80);
  scene.add(new THREE.HemisphereLight(0xb0b4ba, 0x050505, 0.12));
  const tC = await E.loadTex('assets/cert_1897.jpg'), tP = await E.loadTex('assets/jdr_1913.jpg');
  const CW = 3.3, CH = CW / (2048 / 1105), PH = 3.5, PW = PH * (1216 / 1536);
  const COLS = 17, ROWS = 2, r = E.rng(34);
  const tiles = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const g = new THREE.Group();
    const mk = (tex, u0, v0, u1, v1, back) => { const geo = new THREE.PlaneGeometry(1, 1); const uv = geo.attributes.uv; uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0, emissiveMap: tex, emissive: new THREE.Color(0.12, 0.12, 0.12) })); if (back) m.rotation.y = Math.PI; m.position.z = back ? -0.002 : 0.002; m.castShadow = true; g.add(m); return m; };
    const u0 = i / COLS, u1 = (i + 1) / COLS, v0 = 1 - (j + 1) / ROWS, v1 = 1 - j / ROWS;
    const front = mk(tC, u0, v0, u1, v1, false), back = mk(tP, u0, v0, u1, v1, true);
    const A = { x: -CW / 2 + (i + 0.5) * CW / COLS, y: 1.9 + CH / 2 - (j + 0.5) * CH / ROWS, sx: CW / COLS, sy: CH / ROWS };
    const B = { x: -PW / 2 + (i + 0.5) * PW / COLS, y: 1.9 + PH / 2 - (j + 0.5) * PH / ROWS - 0.05, sx: PW / COLS, sy: PH / ROWS };
    const D = { x: A.x * 1.9 + (r() - 0.5) * 1.6, y: A.y + (r() - 0.5) * 1.8, z: -0.5 - r() * 3.5, rx: (r() - 0.5) * 1.6, ry: (r() - 0.5) * 2.2, rz: (r() - 0.5) * 1.2 };
    tiles.push({ g, A, B, D, d0: r() * 0.5, d1: (i / COLS) * 0.45 + r() * 0.2 }); scene.add(g);
  }
  // light: top key + rim
  const key = new THREE.SpotLight(0xffffff, 60, 20, 0.6, 0.7, 2); key.position.set(-2.5, 6, 4); key.target.position.set(0, 1.9, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const rim = new THREE.SpotLight(0xffffff, 40, 20, 0.7, 0.8, 2); rim.position.set(3, 3, -5); rim.target.position.set(0, 1.9, 0); scene.add(rim, rim.target);
  const front = new THREE.DirectionalLight(0xffffff, 0.5); front.position.set(0, 2, 6); scene.add(front);
  const dust = E.flakes(700, [-4, 4, -0.5, 4.5, -5, 2], { size: 0.01, mode: 'dust', bright: 0.8, sway: 0.25 }); scene.add(dust);
  const haze = E.hazeCard(16, 6, { opacity: 0.02 }); haze.position.set(0, 2, -6); scene.add(haze);

  const y1911 = E.textPlane('1911', 0.28, { tracking: 0.25, gain: 1.4 }); y1911.position.set(-1.9, 3.15, 0.3); scene.add(y1911);
  const n34 = E.textPlane('34', 1.3, { tracking: 0.02, gain: 1.0, weight: 700, color: E.INK_HEX }); n34.position.set(2.3, 2.2, -1.2); scene.add(n34);
  const tY = E.cue('nineteen', 32.74), tSplit = E.cue('split', 35.14), t34 = E.cue('thirty', 36.54), tRich = E.cue('only', 38.68);
  E.sfx(def.start, 'void', 0.6); E.sfx(tSplit, 'crack', 1); E.sfx(t34, 'hit', 0.6); E.sfx(tRich, 'flip', 0.8); E.sfx(tRich + 1.0, 'settle', 0.7);

  const keys = [{ t: 0, p: [0.0, 1.95, 6.2], l: [0, 1.9, 0] }, { t: 3.2, p: [0.25, 1.95, 5.6], l: [0, 1.9, 0] }, { t: 6.0, p: [0.6, 2.0, 7.4], l: [0.2, 1.9, -1] }, { t: 8.3, p: [0.0, 1.95, 6.0], l: [0, 1.95, 0] }];
  return {
    scene, camera: cam, look: { exposure: 1.05, bloom: 0.35, bloomThr: 1.3, streak: 0.3, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) {
      E.camPath(cam, keys, u, E.sine); dust.userData.set(t); haze.userData.set(t);
      for (const T of tiles) {
        const s = E.eo(E.k(t, tSplit + T.d0 * 0.4, tSplit + 0.9 + T.d0 * 0.6));     // apart
        const b = E.eio(E.k(t, tRich + T.d1, tRich + 0.85 + T.d1));               // back together as the portrait
        const fl = 0.02 * Math.sin(t * 0.8 + T.d0 * 9);
        const x = E.lerp(E.lerp(T.A.x, T.D.x, s), T.B.x, b), y = E.lerp(E.lerp(T.A.y, T.D.y, s), T.B.y, b) + fl * (1 - b), z = E.lerp(E.lerp(0, T.D.z, s), 0.2, b);
        T.g.position.set(x, y, z);
        T.g.rotation.set(E.lerp(T.D.rx * s, 0, b), E.lerp(T.D.ry * s + (s * 0.05 * Math.sin(t)), Math.PI, b), E.lerp(T.D.rz * s, 0, b));
        T.g.scale.set(E.lerp(T.A.sx, T.B.sx, b) * 0.995, E.lerp(T.A.sy, T.B.sy, b) * 0.995, 1);
      }
      y1911.userData.set(E.eo(E.k(t, tY, tY + 0.7)), E.k(t, tY, tY + 0.4) * (1 - E.k(t, tRich - 0.4, tRich)));
      n34.userData.set(E.eo(E.k(t, t34, t34 + 0.6)), E.k(t, t34, t34 + 0.3) * (1 - E.k(t, tRich - 0.3, tRich + 0.1)));
    },
    lookAt(t) { return { focus: cam.position.distanceTo(new THREE.Vector3(0, 1.9, 0)), aperture: 20, maxBlur: 14 }; },
  };
}
