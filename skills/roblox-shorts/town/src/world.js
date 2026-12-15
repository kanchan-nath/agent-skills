// All sets + casts + props. world.use(set) moves the avatars (and the camera key light) into that set's scene.
import * as THREE from 'three';
import { buildKitchen, COUNTER } from './sets/kitchen.js';
import { buildBedroom } from './sets/bedroom.js';
import { buildTown } from './sets/town.js';
import { buildCast } from './chars/cast.js';
import { buildCast2 } from './chars/cast2.js';
import { makeSlice, makePizzaBox, makeWholePizza, makeSparkles } from './props/props.js';
import { makeProps2 } from './props/props2.js';

export async function buildWorld(renderer) {
  const k = buildKitchen(renderer);
  const bed = buildBedroom(renderer);
  const town = buildTown(renderer);
  const cast = buildCast();
  const c2 = buildCast2();
  Object.assign(cast, c2.avatars);
  const P = makeProps2();
  for (const o of Object.values(P.items)) if (o && o.isObject3D && !o.parent) town.scene.add(o);
  if (c2.gull) town.scene.add(c2.gull.root);
  const box = makePizzaBox(); box.rotation.y = -Math.PI / 2; k.scene.add(box);
  const slice = makeSlice(); k.scene.add(slice);
  const pizza = makeWholePizza(); k.scene.add(pizza);
  const sparkles = makeSparkles(7); k.scene.add(sparkles);
  const key = new THREE.DirectionalLight(0xffffff, 0); // soft camera-side key so faces read in any light
  const sets = { kitchen: { ...k, keyDefault: 0 }, bedroom: { ...bed, keyDefault: 1.3, keyColor: 0xdfe6ff }, town: { ...town, keyDefault: 0.5 } };
  const W = { ...k, sets, cast, gull: c2.gull, P, box, slice, pizza, sparkles, key, COUNTER, bedroom: bed, kitchen: k, town };
  W.use = (name) => {
    const s = sets[name];
    for (const a of Object.values(cast)) if (a.root.parent !== s.scene) s.scene.add(a.root);
    if (W.gull && W.gull.root.parent !== s.scene) s.scene.add(W.gull.root);
    if (key.parent !== s.scene) { s.scene.add(key); s.scene.add(key.target); }
    W.active = name; W.scene = s.scene; W.set = s;
  };
  W.reset = () => {
    for (const a of Object.values(cast)) { a.root.visible = false; a.root.scale.set(1, 1, 1); if (a.shades) a.shades.visible = false; if (a.cane) a.cane.rotation.set(0, 0, 0); }
    if (W.gull) W.gull.root.visible = false;
    box.visible = false; slice.visible = false; pizza.visible = false; sparkles.visible = false;
    k.setOven(0, 0); bed.reset(); town.reset?.(); P.reset?.();
  };
  W.use('town');
  return W;
}
