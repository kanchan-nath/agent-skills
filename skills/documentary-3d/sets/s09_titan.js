// SCENE 9 — TITAN stands on a wet black floor; on "almost nothing" the letters crumble to dust and leave one spinning coin.
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.05);
  const env = E.nightEnv([[0, 6, -2, 4, 2, 3], [-5, 2, 3, 2, 3, 0.6], [5, 2, 3, 2, 3, 0.6]]); scene.environment = env;
  const cam = E.makeCamera(35, 0.02, 60);
  scene.add(new THREE.HemisphereLight(0xaab0b8, 0x050505, 0.05));
  const floor = E.wetFloor(30, 30, { reflect: 0.9, puddle: 0.35, seed: 21, ripples: false }); scene.add(floor);

  // letters as separate planes standing on the floor
  const word = 'TITAN', H0 = 1.55; const letters = []; let x = 0; const gapL = 0.1;
  const parts = [...word].map((ch) => { const p = E.textPlane(ch, H0, { tracking: 0, gain: 1.7, weight: 600, pad: 0.12 }); return p; });
  const total = parts.reduce((a, p) => a + p.userData.width, 0) + gapL * (parts.length - 1);
  x = -total / 2;
  for (const p of parts) { p.position.set(x + p.userData.width / 2, H0 * 0.43, -3); x += p.userData.width + gapL; scene.add(p); letters.push(p); }
  // dust sampled inside each glyph
  const N = 9000; const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), del = new Float32Array(N); const r = E.rng(9);
  let n = 0;
  for (let li = 0; li < letters.length && n < N; li++) {
    const L = letters[li]; const img = L.material.map.image; const cw = img.width, ch = img.height; const data = img.getContext('2d').getImageData(0, 0, cw, ch).data;
    const want = Math.floor(N / letters.length); let tries = 0, got = 0;
    while (got < want && tries < want * 40 && n < N) { tries++; const px = Math.floor(r() * cw), py = Math.floor(r() * ch); if (data[(py * cw + px) * 4 + 3] < 128) continue;
      const lx = (px / cw - 0.5) * L.userData.width, ly = (0.5 - py / ch) * H0;
      pos[n * 3] = L.position.x + lx; pos[n * 3 + 1] = L.position.y + ly; pos[n * 3 + 2] = -3 + (r() - 0.5) * 0.04;
      vel[n * 3] = (r() - 0.5) * 0.35; vel[n * 3 + 1] = r() * 0.25; vel[n * 3 + 2] = (r() - 0.3) * 0.35; del[n] = (L.position.x + lx + total / 2) / total * 0.55 + r() * 0.12; n++; got++; }
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 3), 3)); pg.setAttribute('vel', new THREE.BufferAttribute(vel.slice(0, n * 3), 3)); pg.setAttribute('del', new THREE.BufferAttribute(del.slice(0, n), 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: -1 } },
    vertexShader: `attribute vec3 vel; attribute float del; uniform float uT; varying float vA;
      void main(){ float s = max(0.0, uT - del); vec3 p = position + vel * s + vec3(0.0, -2.2, 0.0) * s * s * 0.5; p.y = max(p.y, 0.005);
        vA = (uT < del ? 0.0 : 1.0) * (1.0 - smoothstep(1.2, 2.2, s)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = 2.2 * (6.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = 1.0 - smoothstep(0.2, 0.5, length(c)); if (vA * a < 0.01) discard; gl_FragColor = vec4(vec3(1.6) * vA * a, 1.0); }` });
  const dust = new THREE.Points(pg, pm); dust.frustumCulled = false; scene.add(dust);

  // the coin
  const coinM = new THREE.MeshStandardMaterial({ color: 0xd8dadd, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.6, bumpMap: E.noiseTex(256, 256, { seed: 4, scale: 30, oct: 3 }), bumpScale: 0.3 });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 64), coinM); coin.castShadow = true;
  const coinG = new THREE.Group(); coinG.add(coin); coinG.position.set(0.25, 0, 0.2); scene.add(coinG);

  const key = new THREE.SpotLight(0xffffff, 70, 16, 0.55, 0.6, 2); key.position.set(-1.5, 5, 1.5); key.target.position.set(0, 0.7, -3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const back = new THREE.SpotLight(0xffffff, 80, 18, 0.6, 0.7, 2); back.position.set(0, 3, -9); back.target.position.set(0, 0.5, -2); scene.add(back, back.target);
  const coinL = new THREE.SpotLight(0xffffff, 18, 6, 0.3, 0.6, 2); coinL.position.set(0.6, 2.4, 1.0); coinL.target.position.copy(coinG.position); scene.add(coinL, coinL.target);
  const haze = E.hazeCard(18, 5, { opacity: 0.03 }); haze.position.set(0, 1.5, -6); scene.add(haze);
  const motes = E.flakes(400, [-3, 3, 0.1, 3, -4, 1], { size: 0.008, mode: 'dust', bright: 0.8 }); scene.add(motes);

  const tTitan = E.cue('titan', 41.34), tNothing = E.cue('almost', 42.98), tCoin = tNothing + 0.35;
  E.sfx(def.start, 'void', 0.5); E.sfx(tNothing, 'crumble', 0.9); E.sfx(tCoin, 'coin', 1.0);
  const keys = [{ t: 0, p: [0.0, 0.55, 4.6], l: [0, 0.75, -3] }, { t: 2.2, p: [0.1, 0.45, 3.4], l: [0.05, 0.55, -3] }, { t: 3.6, p: [0.32, 0.2, 1.05], l: [0.25, 0.02, 0.2] }];
  return {
    scene, camera: cam, look: { exposure: 1.05, bloom: 0.45, bloomThr: 1.2, streak: 0.5, vignette: 0.45, grain: 0.055, contrast: 1.14 },
    update(t, u) {
      E.camPath(cam, keys, u, E.sine); floor.userData.set(t); haze.userData.set(t); motes.userData.set(t);
      const c0 = tNothing - def.start; pm.uniforms.uT.value = t - tNothing;
      letters.forEach((L, i) => { const d = tNothing + (i / letters.length) * 0.55; const o = 1 - E.k(t, d - 0.05, d + 0.35); L.userData.set(E.eo(E.k(t, def.start - 1, def.start + 0.01)), o); });
      // the spinning coin: on its edge, spin slows, wobble grows, falls flat
      const s = Math.max(0, t - tCoin), T = 1.6; const p = Math.min(1, s / T);
      coinG.visible = t > tCoin - 0.02;
      const tilt = E.lerp(Math.PI / 2 * 0.98, 0, E.ei(p)) ; const spin = 22 * s - 5 * s * s;
      coin.rotation.set(0, 0, 0); coinG.rotation.set(0, spin, 0); coin.rotation.x = tilt; coin.position.y = 0.09 * Math.sin(tilt) + 0.006;
      if (p >= 1) { coin.rotation.x = 0; coin.position.y = 0.006 + 0.002 * Math.exp(-(s - T) * 12) * Math.sin((s - T) * 60); }
    },
    lookAt(t) { const f = E.lerp(cam.position.distanceTo(new THREE.Vector3(0, 0.75, -3)), cam.position.distanceTo(coinG.position), E.sine(E.k(t, tNothing, tNothing + 0.9))); return { focus: f, aperture: 26, maxBlur: 18 }; },
  };
}
