// THE PANIC OF 1907 — the binding shot plan (SHOTPLAN.md) as code; starts from the narration's word clock.
import * as s01 from './scenes/s01_wallst.js';
import * as s02 from './scenes/s02_vault.js';
import * as s03 from './scenes/s03_knickerbocker.js';
import * as s04 from './scenes/s04_exchange.js';
import * as s05 from './scenes/s05_coins.js';
import * as s06 from './scenes/s06_library.js';
import * as s07 from './scenes/s07_door.js';
import * as s08 from './scenes/s08_clock445.js';
import * as s09 from './scenes/s09_panic.js';
import * as s10 from './scenes/s10_vitrine.js';
import * as s11 from './scenes/s11_act.js';
import * as s12 from './scenes/s12_dawn.js';

export const SHOTS = [
  { id: 'S01', start: 0.0, tech: 'Wall Street · rain · Meshy Morgan · name', build: s01.build },
  { id: 'S02', start: 9.5, tech: 'open vault · empty shelves', build: s02.build },
  { id: 'S03', start: 14.95, tech: 'light table · Knickerbocker + 1907 crowd · ink', build: s03.build },
  { id: 'S04', start: 20.1, tech: 'magic lantern · NYSE · clock', build: s04.build },
  { id: 'S05', start: 23.9, tech: '20 coin stacks · $20,000,000', build: s05.build },
  { id: 'S06', start: 27.8, tech: 'the library · bankers · Morgan', build: s06.build },
  { id: 'S07', start: 32.45, tech: 'door · key turns · crimson tassel', build: s07.build },
  { id: 'S08', start: 35.0, tech: 'mantel clock 4:45 · $25,000,000', build: s08.build },
  { id: 'S09', start: 40.7, tech: 'PANIC crumbles · the key', build: s09.build },
  { id: 'S10', start: 42.55, tech: 'vitrine · Steichen portrait · 70', build: s10.build },
  { id: 'S11', start: 47.05, tech: 'Federal Reserve Act 1913 · ink ring', build: s11.build },
  { id: 'S12', start: 52.4, xin: 0.6, tech: 'library at dawn · key · end title', build: s12.build },
];
export const DURATION = 57.5;
