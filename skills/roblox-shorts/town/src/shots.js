// Film router: ?film=lie (default). Labs: ?lab=town | cast | props | kitchen | bedroom
import { blinkAt } from './chars/avatar.js';
import { buildLie } from './films/lie.js';

const FILMS = { lie: buildLie };
export function buildShots(W) {
  const q = new URLSearchParams(location.search);
  return (FILMS[q.get('film') || 'lie'])(W);
}

export function buildLab(W, which) {
  const mk = (cams, set, pre) => {
    const shots = cams.map((c, i) => ({ id: c.id || 'L' + i, set, start: i, note: c.note || c.id || '', setup: (W, lt) => { pre?.(W, lt, c); return { cam: { pos: c.pos, look: c.look, fov: c.fov ?? 50, near: c.near }, look: { focus: c.focus ?? 10, aper: c.aper ?? 0.0 }, key: c.key }; } }));
    shots.cues = []; if (shots.length) shots[shots.length - 1].end = shots.length; return shots;
  };
  if (which === 'town') return mk(W.town.labCams || [], 'town');
  if (which === 'props') return mk(W.P.labCams || [], 'town', (W) => W.P.labPose?.(W));
  if (which === 'cast') {
    const ids = ['max', 'pa', 'judge', 'tommy', 'mayor', 'salesman', 'crowd1', 'crowd2', 'crowd3', 'crowd4'].filter((k) => W.cast[k]);
    const pose = (W, lt) => {
      ids.forEach((k, i) => W.cast[k].pose({ x: (i - (ids.length - 1) / 2) * 3.2, z: 30, ry: 0, face: { expr: i % 2 ? 'happy' : 'neutral', blink: blinkAt(lt, i) } }));
      if (W.gull) W.gull.pose({ x: 0, y: 9, z: 28, ry: 0, flap: (lt * 3) % 1 });
    };
    return mk([
      { id: 'C1', pos: [0, 5, 52], look: [0, 3, 30], fov: 40, note: 'lineup' },
      { id: 'C2', pos: [-6.4, 4.4, 37], look: [-6.4, 4.0, 30], fov: 40, note: 'close left' },
      { id: 'C3', pos: [6.4, 4.4, 37], look: [6.4, 4.0, 30], fov: 40, note: 'close right' },
      { id: 'C4', pos: [0, 9, 36], look: [0, 9, 28], fov: 40, note: 'gull' },
    ], 'town', pose);
  }
  const set = which === 'bedroom' ? 'bedroom' : 'kitchen';
  return mk([{ id: 'K1', pos: set === 'bedroom' ? [9, 9, 10] : [0, 7, 22], look: set === 'bedroom' ? [-2, 3, -4] : [0, 4, -4], fov: 64 }], set);
}
