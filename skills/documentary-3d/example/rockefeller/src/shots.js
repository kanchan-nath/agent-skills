// The binding shot plan (SHOTPLAN.md) as code: one entry per scene, start times from the narration's word clock.
import * as s01 from './scenes/s01_yard.js';
import * as s02 from './scenes/s02_vitrine.js';
import * as s03 from './scenes/s03_lighttable.js';
import * as s04 from './scenes/s04_barrels.js';
import * as s05 from './scenes/s05_projector.js';
import * as s06 from './scenes/s06_evidence.js';
import * as s07 from './scenes/s07_boardroom.js';
import * as s08 from './scenes/s08_split.js';
import * as s09 from './scenes/s09_titan.js';
import * as s10 from './scenes/s10_map.js';
import * as s11 from './scenes/s11_farmhouse.js';

export const SHOTS = [
  { id: 'S01', start: 0.0, tech: 'yard · rain · Meshy cast · name', build: s01.build },
  { id: 'S02', start: 6.6, tech: 'vitrine · real 1910 photo cut-out', build: s02.build },
  { id: 'S03', start: 10.2, tech: 'light table · 1882 certificate · ink ring', build: s03.build },
  { id: 'S04', start: 14.45, tech: 'ten barrels · nine inked · 90%', build: s04.build },
  { id: 'S05', start: 20.15, tech: 'magic lantern · Puck 1904 · ink', build: s05.build },
  { id: 'S06', start: 25.1, tech: 'evidence case · Tarbell · thread', build: s06.build },
  { id: 'S07', start: 29.7, tech: 'boardroom · lamp swings', build: s07.build },
  { id: 'S08', start: 32.45, tech: 'certificate → 34 → portrait', build: s08.build },
  { id: 'S09', start: 40.7, tech: 'TITAN crumbles · coin', build: s09.build },
  { id: 'S10', start: 44.3, tech: '1827 map · pin · Richford', build: s10.build },
  { id: 'S11', start: 47.35, xin: 0.6, tech: 'farmhouse in snow · end title', build: s11.build },
];
export const DURATION = 58.5;
