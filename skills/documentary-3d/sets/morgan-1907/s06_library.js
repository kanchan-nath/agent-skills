// SCENE 6 — Saturday night: the bankers at the long table in Morgan's library; Morgan stands at the far end by the fire.
import { library } from './props.js';
export async function build(E, def) {
  const { THREE } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x0a0a0b, 0.05);
  const env = E.nightEnv([[0, 4, -2, 2, 2, 2.5], [-6, 2, 2, 2, 3, 0.4]]); scene.environment = env;
  const cam = E.makeCamera(35, 0.05, 60);
  const L = library(E, scene, env, { dawn: false });
  const portrait = E.paper(await E.loadTex('assets/morgan_steichen.jpg'), 0.95, 1400 / 1793, { curl: 0 }); portrait.position.set(0, 2.55, -6.45); scene.add(portrait);
  const pl = new THREE.SpotLight(0xffffff, 18, 5, 0.4, 0.8, 2); pl.position.set(0, 3.8, -5.2); pl.target.position.set(0, 2.5, -6.45); scene.add(pl, pl.target);
  // bankers: dark seated silhouettes (soft, they are not the subject)
  const sil = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.85 }); E.rimify(sil, 0.08, 0xdfe3e8, 4);
  const seat = (x, z, face) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 6, 16), sil); t.scale.set(1.2, 1, 0.8); t.position.y = 0.92; const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), sil); h.position.y = 1.36; h.scale.set(1, 1.15, 1);
    g.add(t, h); g.position.set(x, 0, z); g.rotation.y = face; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); };
  for (const [x, z] of [[1.0, -1.5], [-1.0, -2.5], [1.0, -3.4], [-1.0, -3.4], [-1.0, -1.5]]) seat(x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  const jpm = E.fitCast(await E.loadCast('assets/morgan.glb'), 1.82, { dark: 0.3, rim: 0.35 }); jpm.position.set(0.55, 0, -5.15); jpm.rotation.y = -0.15; scene.add(jpm);
  const dust = E.flakes(300, [-1.5, 1.5, 0.9, 3.0, -4.5, 0.5], { size: 0.007, mode: 'dust', bright: 0.9, lights: [new THREE.Vector3(0, 2.2, -3.2), new THREE.Vector3(0, 2.2, -0.6)], glowK: 2.5 }); scene.add(dust);
  const tLib = E.cue('library', 32.06);
  E.sfx(def.start, 'room', 0.6); E.sfx(def.start + 0.1, 'fire', 0.7);
  const keys = [{ t: 0, p: [-1.6, 1.7, 2.8], l: [0.2, 1.3, -4.5] }, { t: 4.7, p: [-1.1, 1.6, 1.3], l: [0.4, 1.35, -5.0] }];
  return {
    scene, camera: cam, look: { exposure: 1.15, bloom: 0.45, bloomThr: 1.3, streak: 0.45, vignette: 0.5, grain: 0.055, contrast: 1.12 },
    update(t, u) { E.camPath(cam, keys, u, (x) => x); dust.userData.set(t); L.lamps.forEach((b) => (b.userData.mat.uniforms.uT.value = t));
      L.fire.intensity = 6 * (0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)); },
    lookAt() { return { focus: cam.position.distanceTo(jpm.position) - 0.2, aperture: 26, maxBlur: 16 }; },
  };
}
