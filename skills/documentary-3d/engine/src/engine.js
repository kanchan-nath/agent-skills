// Silver Noir 3D documentary engine — one three.js renderer, one scene module per shot, a frame-exact clock.
// Look (../../silver-noir-style/STYLE.md): black-and-white silver world, ONE ink (crimson) survives the grade,
// 2.39:1 picture inside 16:9, depth of field, anamorphic streaks, haze, grain. Capture contract = window.OP.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
export { THREE };

export const W = 1920, H = 1080, FPS = 30;
export const ASPECT_PICTURE = 2.39;
export const BAR = Math.round((H - W / ASPECT_PICTURE) / 2);       // 138 px bars
export const INK_HEX = '#C8102E', IVORY_HEX = '#F2EEE6';
export const INK = new THREE.Color(INK_HEX);
export const IVORY = new THREE.Color(IVORY_HEX);

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const k = (t, a, b) => clamp((t - a) / (b - a));
export const sstep = (a, b, t) => { const x = k(t, a, b); return x * x * (3 - 2 * x); };
export const eo = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const ei = (x) => Math.pow(clamp(x), 3);
export const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const sine = (x) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- words (data/words.json from the narration) ----------
export const WORDS = [];
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
/** start time of the spoken word nearest `near` seconds (e.g. cue('billionaire', 9)) */
export function cue(word, near, end = false) {
  const n = norm(word); let best = null, bd = 1e9;
  for (const x of WORDS) if (norm(x.w).startsWith(n)) { const d = Math.abs(x.s - near); if (d < bd) { bd = d; best = x; } }
  if (!best || bd > 3) { console.warn('cue not found', word, near); return near; }
  return end ? best.e : best.s;
}

// ---------- renderer + targets ----------
export let renderer, gltf;
const T = {};       // render targets
const Q = {};       // full-screen passes
export const SOUND = [];   // sound cues the scenes declare: {t, type, gain}
export function sfx(t, type, gain = 1) { SOUND.push({ t: +t.toFixed(3), type, gain }); }

export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // the grade pass encodes
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = true;
  const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const dt = new THREE.DepthTexture(W, H); dt.type = THREE.FloatType;
  T.scene = new THREE.WebGLRenderTarget(W, H, { ...hf, samples: 4, depthTexture: dt });
  T.dof = new THREE.WebGLRenderTarget(W, H, hf);
  T.b1 = new THREE.WebGLRenderTarget(W / 4, H / 4, hf); T.b2 = new THREE.WebGLRenderTarget(W / 4, H / 4, hf);
  T.b3 = new THREE.WebGLRenderTarget(W / 8, H / 8, hf); T.b4 = new THREE.WebGLRenderTarget(W / 8, H / 8, hf);
  T.s1 = new THREE.WebGLRenderTarget(W / 4, H / 4, hf); T.s2 = new THREE.WebGLRenderTarget(W / 4, H / 4, hf);
  T.outA = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter }); T.outB = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter });
  Q.dof = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tD: { value: null }, near: { value: 0.1 }, far: { value: 100 }, focus: { value: 5 }, aperture: { value: 0 }, maxBlur: { value: 14 }, res: { value: new THREE.Vector2(W, H) } }, vertexShader: VS, fragmentShader: DOF_FS }));
  Q.bright = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, thr: { value: 1.0 } }, vertexShader: VS, fragmentShader: BRIGHT_FS }));
  Q.blur = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: BLUR_FS }));
  Q.grade = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: {
    tC: { value: null }, tB: { value: null }, tB2: { value: null }, tS: { value: null }, frame: { value: 0 }, exposure: { value: 1 }, bloom: { value: 0.5 }, streak: { value: 0.35 },
    fade: { value: 1 }, vignette: { value: 0.35 }, grain: { value: 0.05 }, contrast: { value: 1.1 }, inkKeep: { value: 1 }, bar: { value: BAR / H }, lift: { value: 0.0 }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: VS, fragmentShader: GRADE_FS }));
  Q.mix = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, tB: { value: null }, m: { value: 0 } }, vertexShader: VS, fragmentShader: MIX_FS }));
  gltf = new GLTFLoader();
}

/** Render one shot (its scene + camera + look) into outA/outB; returns the target. */
export function renderShot(shot, t, frame, target = 'outA') {
  const L = { focus: 5, aperture: 0, maxBlur: 14, exposure: 1, bloom: 0.5, bloomThr: 1.0, streak: 0.35, fade: 1, vignette: 0.35, grain: 0.05, contrast: 1.1, lift: 0, ...(shot.look || {}) };
  if (shot.lookAt) Object.assign(L, shot.lookAt(t) || {});
  L.streak *= 0.4; L.bloom *= 0.8;   // keep highlights from smearing over words
  const DBG = location.search; if (DBG.includes('nodof')) L.aperture = 0; if (DBG.includes('nobloom')) { L.bloom = 0; L.streak = 0; }
  renderer.setRenderTarget(T.scene); renderer.clear();
  renderer.render(shot.scene, shot.camera);
  // depth of field
  const dm = Q.dof.material.uniforms;
  dm.tC.value = T.scene.texture; dm.tD.value = T.scene.depthTexture; dm.near.value = shot.camera.near; dm.far.value = shot.camera.far;
  dm.focus.value = L.focus; dm.aperture.value = L.aperture; dm.maxBlur.value = L.maxBlur;
  renderer.setRenderTarget(T.dof); Q.dof.render(renderer);
  // bloom (round) + anamorphic streak (horizontal)
  Q.bright.material.uniforms.tC.value = T.dof.texture; Q.bright.material.uniforms.thr.value = L.bloomThr;
  renderer.setRenderTarget(T.b1); Q.bright.render(renderer);
  const blur = (src, dst, x, y) => { Q.blur.material.uniforms.tC.value = src.texture; Q.blur.material.uniforms.dir.value.set(x / src.width, y / src.height); renderer.setRenderTarget(dst); Q.blur.render(renderer); };
  blur(T.b1, T.s1, 2, 0); blur(T.s1, T.s2, 5, 0); blur(T.s2, T.s1, 11, 0); blur(T.s1, T.s2, 23, 0);   // streak in s2
  blur(T.b1, T.b2, 1.2, 0); blur(T.b2, T.b1, 0, 1.2); blur(T.b1, T.b2, 2.4, 0); blur(T.b2, T.b1, 0, 2.4); // glow in b1
  blur(T.b1, T.b3, 2, 0); blur(T.b3, T.b4, 0, 2); blur(T.b4, T.b3, 4, 0); blur(T.b3, T.b4, 0, 4);         // wide glow in b4
  const g = Q.grade.material.uniforms;
  g.tC.value = T.dof.texture; g.tB.value = T.b1.texture; g.tB2.value = T.b4.texture; g.tS.value = T.s2.texture; g.frame.value = frame;
  for (const key of ['exposure', 'bloom', 'streak', 'fade', 'vignette', 'grain', 'contrast', 'lift']) g[key].value = L[key];
  renderer.setRenderTarget(T[target]); Q.grade.render(renderer);
  if (shot.overlay) { renderer.autoClear = false; renderer.render(shot.overlay.scene, shot.overlay.camera); renderer.autoClear = true; }
  return T[target];
}
export function present(m = 0) {
  Q.mix.material.uniforms.tA.value = T.outA.texture; Q.mix.material.uniforms.tB.value = T.outB.texture; Q.mix.material.uniforms.m.value = m;
  renderer.setRenderTarget(null); Q.mix.render(renderer);
}

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const DOF_FS = `
#include <packing>
uniform sampler2D tC, tD; uniform float near, far, focus, aperture, maxBlur; uniform vec2 res; varying vec2 vUv;
float coc(vec2 uv){ float d = texture2D(tD, uv).x; float z = -perspectiveDepthToViewZ(d, near, far); return clamp(abs(1.0/focus - 1.0/max(z, 0.01)) * aperture, 0.0, maxBlur); }
void main(){
  vec4 c0 = texture2D(tC, vUv); float c = coc(vUv);
  if (c < 0.6) { gl_FragColor = c0; return; }
  vec3 acc = c0.rgb; float wsum = 1.0;
  const float GA = 2.39996323;
  for (int i = 1; i < 48; i++) {
    float r = sqrt(float(i) / 48.0) * c; float a = float(i) * GA;
    vec2 o = vec2(cos(a), sin(a)) * r / res;
    float cs = coc(vUv + o);
    float w = clamp(cs - r + 1.0, 0.0, 1.0);
    vec3 s = texture2D(tC, vUv + o).rgb;
    float l = dot(s, vec3(0.333)); w *= 1.0 + smoothstep(1.2, 4.0, l) * 2.0;   // bright bokeh read stronger
    acc += s * w; wsum += w;
  }
  gl_FragColor = vec4(acc / wsum, 1.0);
}`;
const BRIGHT_FS = `uniform sampler2D tC; uniform float thr; varying vec2 vUv;
void main(){ vec3 c = vec3(0.0); for (int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c += texture2D(tC, vUv + vec2(float(x),float(y))/vec2(1920.,1080.)*1.5).rgb; c/=9.0;
  float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr*1.8, l), 1.0); }`;
const BLUR_FS = `uniform sampler2D tC; uniform vec2 dir; varying vec2 vUv;
void main(){ vec3 c = texture2D(tC, vUv).rgb * 0.2270270270;
  c += texture2D(tC, vUv + dir*1.3846153846).rgb * 0.3162162162; c += texture2D(tC, vUv - dir*1.3846153846).rgb * 0.3162162162;
  c += texture2D(tC, vUv + dir*3.2307692308).rgb * 0.0702702703; c += texture2D(tC, vUv - dir*3.2307692308).rgb * 0.0702702703;
  gl_FragColor = vec4(c, 1.0); }`;
const GRADE_FS = `
uniform sampler2D tC, tB, tB2, tS; uniform float frame, exposure, bloom, streak, fade, vignette, grain, contrast, bar, lift; uniform vec2 res; varying vec2 vUv;
float hash(vec2 p){ p = fract(p*vec2(443.897, 441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 uv = vUv;
  vec3 c = texture2D(tC, uv).rgb;
  vec3 b = texture2D(tB, uv).rgb * 0.7 + texture2D(tB2, uv).rgb * 0.6;
  vec3 s = texture2D(tS, uv).rgb;
  c += b * bloom + s * streak * vec3(0.92, 0.96, 1.0);
  c *= exposure;
  // the one ink: strong crimson keeps its colour, everything else becomes silver
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float sat = (mx - mn) / (mx + 1e-4);
  float red = smoothstep(0.26, 0.5, sat) * smoothstep(0.04, 0.2, (c.r - max(c.g, c.b)) / (mx + 1e-4));
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 mono = vec3(lum);
  vec3 col = mix(mono, c * 1.05, red);
  col = aces(col * 0.95);
  // silver curve: deep blacks, gentle shoulder
  col = clamp((col - 0.5) * contrast + 0.5 + lift, 0.0, 1.0);
  vec2 p = uv - 0.5; p.x *= res.x / res.y;
  col *= 1.0 - vignette * smoothstep(0.35, 1.05, length(p));
  col = srgb(col);
  float n = hash(uv * res + frame * 17.13) - 0.5; float n2 = hash(uv * res * 0.5 + frame * 3.7) - 0.5;
  col += (n * 0.7 + n2 * 0.5) * grain * (1.0 - 0.5 * col);
  col *= fade;
  if (uv.y < bar || uv.y > 1.0 - bar) col = vec3(0.0);
  gl_FragColor = vec4(col, 1.0);
}`;
const MIX_FS = `uniform sampler2D tA, tB; uniform float m; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, m), 1.0); }`;

/** a screen overlay in pixel units (origin = frame centre, +y up), drawn after the grade: captions, end titles */
export function overlay() { const scene = new THREE.Scene(); const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10); return { scene, camera }; }

// ---------- cameras ----------
/** vertical fov for a full-frame focal length, measured on the 2.39 picture (36 mm wide) */
export function lensFov(mm) { const hfov = 2 * Math.atan(18 / mm); return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / (W / H))); }
export function makeCamera(mm = 35, near = 0.05, far = 200) { const c = new THREE.PerspectiveCamera(lensFov(mm), W / H, near, far); return c; }
/** keys: [{t, p:[x,y,z], l:[x,y,z], mm?, roll?}] — smooth (sine) between keys, linear-ish speed through the middle */
export function camPath(cam, keys, t, ease = sine) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const x = b.t > a.t ? ease(k(t, a.t, b.t)) : 0;
  const P = (q) => new THREE.Vector3(...q);
  cam.position.copy(P(a.p).lerp(P(b.p), x));
  const look = P(a.l).lerp(P(b.l), x); cam.lookAt(look);
  if (a.roll != null || b.roll != null) cam.rotateZ(THREE.MathUtils.degToRad(lerp(a.roll || 0, b.roll || 0, x)));
  if (a.mm || b.mm) { cam.fov = lensFov(lerp(a.mm || b.mm, b.mm || a.mm, x)); cam.updateProjectionMatrix(); }
  return look;
}

// ---------- textures ----------
const texLoader = new THREE.TextureLoader();
const TEX = {};
export function tex(src, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const key = src + (repeat ? repeat.join('x') : '');
  if (TEX[key]) return TEX[key];
  const t = texLoader.load(src); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  TEX[key] = t; return t;
}
export const loadTex = (src, opt = {}) => new Promise((res, rej) => texLoader.load(src, (t) => { if (opt.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => rej(new Error('texture ' + src))));
export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/** tileable value-noise fbm drawn into a canvas (grey), deterministic */
export function noiseTex(w, h, { seed = 1, scale = 8, oct = 5, lo = 0, hi = 255, repeat = null, srgb = false, contrast = 1 } = {}) {
  const r = rng(seed); const G = 64; const grid = Array.from({ length: G * G }, () => r());
  const val = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const s = (q) => q * q * (3 - 2 * q);
    const g = (i, j) => grid[((j % G + G) % G) * G + ((i % G + G) % G)];
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1); return lerp(lerp(a, b, s(xf)), lerp(c, d, s(xf)), s(yf)); };
  return canvasTex(w, h, (ctx) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0, amp = 0.5, f = scale / w; let per = scale;
      for (let o = 0; o < oct; o++) { v += amp * val((x * f) % per, (y * f * w / w) % per); f *= 2; per *= 2; amp *= 0.5; }
      v = clamp((v - 0.5) * contrast + 0.5); const q = lo + (hi - lo) * v; const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = q; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, { srgb, repeat });
}

// ---------- text (ivory serif) ----------
export const FONTS = { serif: 'Bodoni Moda', italic: 'Bodoni Moda Italic', play: 'Playfair', playItalic: 'Playfair Italic' };
export async function loadFonts() {
  const list = [['Bodoni Moda', 'fonts/BodoniModa.ttf', {}], ['Bodoni Moda Italic', 'fonts/BodoniModa-Italic.ttf', {}], ['Playfair', 'fonts/PlayfairDisplay.ttf', {}], ['Playfair Italic', 'fonts/PlayfairDisplay-Italic.ttf', {}]];
  for (const [name, url, d] of list) { const f = new FontFace(name, `url(${url})`, { weight: '400 900', ...d }); await f.load(); document.fonts.add(f); }
}
/** a text texture: {tex, w, h} (w/h = aspect). tracking in em. */
export function textTex(text, { font = FONTS.play, size = 220, weight = 600, tracking = 0.12, color = IVORY_HEX, pad = 0.25 } = {}) {
  const m = document.createElement('canvas').getContext('2d'); m.font = `${weight} ${size}px "${font}"`;
  const chars = [...text]; const tr = tracking * size;
  const widths = chars.map((ch) => m.measureText(ch).width); const tw = widths.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
  const P = pad * size; const w = Math.ceil(tw + P * 2), h = Math.ceil(size * 1.35 + P * 2);
  const t = canvasTex(w, h, (g) => { g.font = `${weight} ${size}px "${font}"`; g.fillStyle = color; g.textBaseline = 'alphabetic'; let x = P;
    for (let i = 0; i < chars.length; i++) { g.fillText(chars[i], x, P + size * 1.0); x += widths[i] + tr; } });
  return { tex: t, aspect: w / h, w, h };
}
/** a plane with text that can be revealed (left→right mask sweep) and faded. height = cap-ish height of the plane in units */
export function textPlane(text, height, opt = {}) {
  const T0 = textTex(text, opt);
  const mat = new THREE.MeshBasicMaterial({ map: T0.tex, transparent: true, depthWrite: false, fog: opt.fog ?? true, side: THREE.DoubleSide });
  mat.color.setScalar(opt.gain ?? 1.6);
  mat.userData.u = { uReveal: { value: 1 }, uSoft: { value: 0.12 }, uRise: { value: 0 } };
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, mat.userData.u);
    s.fragmentShader = 'uniform float uReveal; uniform float uSoft;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float rv = smoothstep(vMapUv.x - uSoft, vMapUv.x, uReveal * (1.0 + uSoft));
      diffuseColor.a *= rv;`); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(height * T0.aspect, height), mat);
  m.renderOrder = opt.order ?? 5;
  m.userData.set = (reveal, opacity = 1) => { mat.userData.u.uReveal.value = reveal; mat.opacity = opacity; m.visible = opacity > 0.001 && reveal > 0.001; };
  m.userData.width = height * T0.aspect;
  return m;
}

// ---------- ink (crimson grease pencil / ink line, revealed along its length) ----------
/** pts: array of Vector2 in a plane (local x,y), returns a flat ribbon Mesh in XY (z=0) with uProg reveal */
export function inkRibbon(pts2, width, { gain = 1.25, rough = 0.35, seed = 3 } = {}) {
  const pos = [], uv = [], idx = []; let L = 0; const acc = [0];
  for (let i = 1; i < pts2.length; i++) { L += pts2[i].distanceTo(pts2[i - 1]); acc.push(L); }
  const r = rng(seed);
  for (let i = 0; i < pts2.length; i++) {
    const a = pts2[Math.max(0, i - 1)], b = pts2[Math.min(pts2.length - 1, i + 1)];
    const d = new THREE.Vector2().subVectors(b, a).normalize(); const n = new THREE.Vector2(-d.y, d.x);
    const taper = Math.min(1, acc[i] / (width * 3), (L - acc[i]) / (width * 3)) * 0.5 + 0.5;
    const ww = width * (0.85 + 0.3 * r()) * taper * 0.5;
    pos.push(pts2[i].x + n.x * ww, pts2[i].y + n.y * ww, 0, pts2[i].x - n.x * ww, pts2[i].y - n.y * ww, 0);
    uv.push(acc[i] / L, 1, acc[i] / L, 0);
    if (i > 0) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uProg: { value: 0 }, uCol: { value: INK.clone().multiplyScalar(gain) }, uRough: { value: rough }, uOp: { value: 1 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uProg, uRough, uOp; uniform vec3 uCol; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ if (vU.x > uProg) discard;
        float edge = smoothstep(0.0, 0.14, vU.y) * (1.0 - smoothstep(0.86, 1.0, vU.y));
        float grain = 1.0 - uRough * h(floor(vec2(vU.x*900., vU.y*12.)));
        float a = edge * grain * uOp; if (a < 0.02) discard;
        gl_FragColor = vec4(uCol, a); }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 8; m.userData.set = (p, op = 1) => { mat.uniforms.uProg.value = p; mat.uniforms.uOp.value = op; m.visible = p > 0.001 && op > 0.001; };
  m.userData.length = L;
  return m;
}
/** a hand-drawn ellipse (1.12 turns, wobble), centre c, radii rx ry, in 2D */
export function handEllipse(cx, cy, rx, ry, { turns = 1.12, start = 2.3, seed = 7, n = 120, wob = 0.05 } = {}) {
  const r = rng(seed); const ph = r() * 6.28, ph2 = r() * 6.28; const out = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = start + u * turns * Math.PI * 2; const s = 1 + wob * Math.sin(a * 2 + ph) + wob * 0.6 * Math.sin(a * 3 + ph2) + u * 0.04;
    out.push(new THREE.Vector2(cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s)); }
  return out;
}

// ---------- materials + lighting helpers ----------
/** add a silver rim (fresnel) to a standard material — back-lit silhouettes */
export function rimify(mat, strength = 1, color = 0xdfe3e8, power = 3) {
  mat.userData.rim = { uRim: { value: strength }, uRimCol: { value: new THREE.Color(color) }, uRimPow: { value: power } };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { prev && prev(s, r); Object.assign(s.uniforms, mat.userData.rim);
    s.fragmentShader = 'uniform float uRim; uniform vec3 uRimCol; uniform float uRimPow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), uRimPow); totalEmissiveRadiance += uRimCol * fr * uRim; }`); };
  mat.needsUpdate = true; return mat;
}
/** environment for reflections: a dark room with a few soft light cards */
export function nightEnv(cards = [[0, 6, -8, 8, 3, 3], [-9, 3, 2, 3, 6, 1.2], [9, 4, 0, 3, 5, 0.8]]) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x020203);
  for (const [x, y, z, w, h, e] of cards) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(e, e, e), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); }
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.04); pm.dispose(); return rt.texture;
}
/** soft volumetric cone (light beam / lamp glow): apex at origin pointing -Y, length L, end radius R */
export function beam(L, R, { r0 = 0.04, intensity = 1, color = 0xffffff, noise = true, falloff = 1.2 } = {}) {
  const g = new THREE.CylinderGeometry(r0, R, L, 64, 32, true); g.translate(0, -L / 2, 0);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uI: { value: intensity }, uCol: { value: new THREE.Color(color) }, uL: { value: L }, uT: { value: 0 }, uFall: { value: falloff } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vW;
      void main(){ vY = -position.y; vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz; vN = normalMatrix * normal; vW = position; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uI, uL, uT, uFall; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vW;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float along = clamp(vY / uL, 0.0, 1.0); float fall = 1.0 / (1.0 + uFall * along * 6.0) * smoothstep(0.0, 0.06, along) * (1.0 - smoothstep(0.85, 1.0, along));
        float n = 0.65 + 0.7 * vn(vW * 1.6 + vec3(0.0, uT * 0.25, uT * 0.12));
        gl_FragColor = vec4(uCol * uI * edge * fall * n, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 6; m.userData.mat = mat; return m;
}
/** a flat glow sprite (lamp bulb halo) */
export function glow(size, intensity = 2, color = 0xffffff) {
  const t = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { srgb: false });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(color).multiplyScalar(intensity), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  m.scale.setScalar(size); return m;
}

// ---------- particles (rain / snow / dust), all positions from t ----------
/** rain: N streaks in a box [x0,x1]x[y0,y1]x[z0,z1]; lights = Vector3[] that make nearby drops glow (back-lit rain) */
export function rain(N, box, { speed = 9, len = 0.35, width = 0.014, wind = 0.6, lights = [], base = 0.10, glowK = 3.5, seed = 11 } = {}) {
  const quad = new THREE.PlaneGeometry(1, 1); const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
  const r = rng(seed); const s = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { s[i * 4] = r(); s[i * 4 + 1] = r(); s[i * 4 + 2] = r(); s[i * 4 + 3] = 0.7 + 0.6 * r(); }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const L = lights.slice(0, 6); while (L.length < 6) L.push(new THREE.Vector3(0, -999, 0));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uMin: { value: new THREE.Vector3(box[0], box[2], box[4]) }, uMax: { value: new THREE.Vector3(box[1], box[3], box[5]) }, uSpeed: { value: speed }, uLen: { value: len }, uW: { value: width }, uWind: { value: wind }, uLights: { value: L }, uBase: { value: base }, uGlow: { value: glowK }, uOp: { value: 1 } },
    vertexShader: `attribute vec4 seed; uniform float uT, uSpeed, uLen, uW, uWind; uniform vec3 uMin, uMax; uniform vec3 uLights[6]; uniform float uBase, uGlow; varying float vA; varying vec2 vUv;
      void main(){ vec3 sz = uMax - uMin; float sp = uSpeed * seed.w;
        vec3 c = uMin + vec3(seed.x, 0.0, seed.z) * sz; float y = mod(seed.y * sz.y - sp * uT, sz.y); c.y = uMin.y + y; c.x += uWind * (sz.y - y) / sp * 0.5; c.x = uMin.x + mod(c.x - uMin.x, sz.x);
        vec3 axis = normalize(vec3(uWind / sp, -1.0, 0.0));
        vec3 camDir = normalize(cameraPosition - c); vec3 side = normalize(cross(axis, camDir));
        vec3 p = c + axis * position.y * uLen * seed.w + side * position.x * uW;
        float g = uBase; for (int i = 0; i < 6; i++){ float d = distance(c, uLights[i]); g += uGlow / (1.0 + d*d*0.6); }
        float dc = distance(c, cameraPosition); vA = g * smoothstep(0.4, 1.6, dc); vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float vA; varying vec2 vUv; uniform float uOp; void main(){ float e = 1.0 - abs(vUv.x - 0.5) * 2.0; float t = smoothstep(0.0, 0.5, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y)); gl_FragColor = vec4(vec3(0.85, 0.88, 0.92) * vA * e * t * uOp, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 7; m.userData.mat = mat; m.userData.set = (t) => { mat.uniforms.uT.value = t; }; return m;
}
/** soft round flakes / dust motes drifting; mode 'snow' falls, 'dust' floats */
export function flakes(N, box, { size = 0.03, speed = 0.6, sway = 0.25, mode = 'snow', bright = 1.2, seed = 5, lights = [], glowK = 0, beamAxis = null } = {}) {
  const quad = new THREE.PlaneGeometry(1, 1); const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
  const r = rng(seed); const s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = r();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const L = lights.slice(0, 4); while (L.length < 4) L.push(new THREE.Vector3(0, -999, 0));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uMin: { value: new THREE.Vector3(box[0], box[2], box[4]) }, uMax: { value: new THREE.Vector3(box[1], box[3], box[5]) }, uSize: { value: size }, uSpeed: { value: speed }, uSway: { value: sway }, uFall: { value: mode === 'snow' ? 1 : 0 }, uBright: { value: bright }, uLights: { value: L }, uGlow: { value: glowK }, uOp: { value: 1 } },
    vertexShader: `attribute vec4 seed; uniform float uT, uSize, uSpeed, uSway, uFall, uBright, uGlow; uniform vec3 uMin, uMax; uniform vec3 uLights[4]; varying float vA; varying vec2 vUv;
      void main(){ vec3 sz = uMax - uMin; float t = uT;
        vec3 c = uMin + seed.xyz * sz;
        c.y = uMin.y + mod(seed.y * sz.y - uFall * uSpeed * (0.6 + 0.8*seed.w) * t + (1.0-uFall) * sin(t*0.3 + seed.w*6.28) * 0.2, sz.y);
        c.x += sin(t * (0.4 + seed.w) + seed.x * 30.0) * uSway; c.z += cos(t * (0.3 + seed.w * 0.5) + seed.z * 30.0) * uSway * 0.6;
        vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        float s = uSize * (0.5 + seed.w);
        vec3 p = c + (camR * position.x + camU * position.y) * s;
        float g = 1.0; for (int i = 0; i < 4; i++){ float d = distance(c, uLights[i]); g += uGlow / (1.0 + d*d*0.8); }
        float dc = distance(c, cameraPosition); vA = uBright * g * smoothstep(0.25, 1.2, dc) * (0.5 + 0.5 * seed.x); vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float vA; varying vec2 vUv; uniform float uOp; void main(){ float d = length(vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, d); a *= a; gl_FragColor = vec4(vec3(1.0) * vA * a * uOp, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 7; m.userData.mat = mat; m.userData.set = (t) => { mat.uniforms.uT.value = t; }; return m;
}
/** drifting haze / steam card (soft noise, additive, faces +z), slow drift */
let _hazeTex;
export function hazeCard(w, h, { opacity = 0.12, color = 0xb8bcc2, seed = 2 } = {}) {
  _hazeTex = _hazeTex || canvasTex(512, 256, (g, W2, H2) => {
    const r = rng(9); g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 160; i++) { const x = r() * W2, y = H2 * (0.25 + 0.5 * r()), rad = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const fade = g.createLinearGradient(0, 0, 0, H2); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.3, 'rgba(0,0,0,0)'); fade.addColorStop(0.7, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'source-over'; g.fillStyle = fade; g.fillRect(0, 0, W2, H2);
    const fx = g.createLinearGradient(0, 0, W2, 0); fx.addColorStop(0, 'rgba(0,0,0,1)'); fx.addColorStop(0.2, 'rgba(0,0,0,0)'); fx.addColorStop(0.8, 'rgba(0,0,0,0)'); fx.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fx; g.fillRect(0, 0, W2, H2);
  }, { srgb: false });
  const t = _hazeTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.offset.x = rng(seed)();
  const mat = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(color).multiplyScalar(opacity * 8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = 4;
  m.userData.set = (time, speed = 0.01) => { t.offset.x = (rng(seed)() + time * speed) % 1; }; return m;
}

// ---------- wet floor: lit dark base + additive mirror with puddle mask and rain ripples ----------
export function wetFloor(w, d, { reflect = 0.9, rough = 0.85, base = 0x0b0b0c, seed = 4, ripples = true, puddle = 0.55 } = {}) {
  const grp = new THREE.Group();
  const bump = noiseTex(512, 512, { seed, scale: 16, oct: 5, repeat: [w / 6, d / 6] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: 0.0, bumpMap: bump, bumpScale: 0.6, envMapIntensity: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);
  const mask = noiseTex(512, 512, { seed: seed + 7, scale: 6, oct: 4, contrast: 2.4, repeat: [w / 10, d / 10] });
  const shader = { name: 'WetMirror', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tMask: { value: mask }, uRep: { value: new THREE.Vector2(w / 10, d / 10) }, uT: { value: 0 }, uRef: { value: reflect }, uPud: { value: puddle }, uRip: { value: ripples ? 1 : 0 } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUvR; varying vec2 vUv; void main(){ vUv = uv; vUvR = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse, tMask; uniform vec2 uRep; uniform float uT, uRef, uPud, uRip; varying vec4 vUvR; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      vec2 ripple(vec2 uv){ vec2 g = uv * 60.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5; vec2 o = vec2(0.0);
        float ph = fract(uT * 1.3 + h(id) * 7.0); vec2 c = vec2(h(id+1.3), h(id+2.7)) - 0.5; float d = length(f - c * 0.6);
        float ring = sin((d - ph * 0.5) * 60.0) * smoothstep(0.5 * ph + 0.02, 0.5 * ph - 0.02, d) * (1.0 - ph); o = normalize(f - c * 0.6 + 1e-4) * ring * 0.004; return o * uRip; }
      void main(){ float m = texture2D(tMask, vUv * uRep).r; float pud = smoothstep(uPud - 0.12, uPud + 0.08, m);
        vec2 dist = ripple(vUv * uRep) + (texture2D(tMask, vUv * uRep * 7.0).r - 0.5) * 0.004 * (1.0 - pud);
        vec4 r = texture2DProj(tDiffuse, vec4(vUvR.xy + dist * vUvR.w, vUvR.zw));
        float k = mix(0.18, 1.0, pud) * uRef;
        gl_FragColor = vec4(r.rgb * k, 1.0); }` };
  const mirror = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: W / 2, textureHeight: H / 2, clipBias: 0.003, shader, multisample: 0 });
  mirror.material.transparent = true; mirror.material.blending = THREE.AdditiveBlending; mirror.material.depthWrite = false;
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.002; grp.add(mirror);
  grp.userData.set = (t) => { mirror.material.uniforms.uT.value = t; };
  grp.userData.mirror = mirror; return grp;
}

// ---------- paper / prints ----------
/** an archive record as paper: slightly curled plane with the image; returns Mesh (local XY plane, faces +z) */
export function paper(texture, width, aspect, { curl = 0.02, seed = 1, rough = 0.85, emissive = 0, border = 0, color = 0xffffff } = {}) {
  const h = width / aspect; const g = new THREE.PlaneGeometry(width, h, 24, 24); const p = g.attributes.position; const r = rng(seed); const ph = r() * 6.28;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / width, y = p.getY(i) / h; p.setZ(i, curl * width * (Math.pow(Math.abs(x) * 2, 3) * 0.6 + Math.pow(Math.abs(y) * 2, 3) * 0.3 + 0.15 * Math.sin(x * 4 + ph) * Math.sin(y * 3 + ph))); }
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: texture, roughness: rough, metalness: 0, color, side: THREE.DoubleSide });
  if (emissive > 0) { mat.emissiveMap = texture; mat.emissive = new THREE.Color(1, 1, 1).multiplyScalar(emissive); }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.userData.h = h; return m;
}

// ---------- glTF cast ----------
const GLB = {};
export async function loadCast(url) {
  if (!GLB[url]) GLB[url] = new Promise((res, rej) => gltf.load(url, (g) => res(g.scene), undefined, rej));
  const s = await GLB[url]; return s.clone(true);
}
/** normalise a cast model: feet at y=0, height h, centred on x/z; darken + rim for silhouettes */
export function fitCast(obj, h = 1.85, { dark = 0.35, rim = 0.0, rimPow = 3 } = {}) {
  const box = new THREE.Box3().setFromObject(obj); const size = box.getSize(new THREE.Vector3()); const sc = h / size.y;
  obj.scale.multiplyScalar(sc); const b2 = new THREE.Box3().setFromObject(obj); const c = b2.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b2.min.y;
  const holder = new THREE.Group(); holder.add(obj);
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const m = o.material.clone(); m.color.multiplyScalar(dark); m.roughness = 0.75; m.metalness = 0; if (rim > 0) rimify(m, rim, 0xdfe3e8, rimPow); o.material = m; } });
  return holder;
}
