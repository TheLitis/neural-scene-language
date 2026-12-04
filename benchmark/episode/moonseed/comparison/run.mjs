import { readFileSync } from 'node:fs';
import { runStudy } from '../../night-lock/comparison/run.mjs';
import * as adapters from './adapters.mjs';
import * as oracle from './oracle.mjs';

const board = {
  ...adapters.format,
  duration: 1,
  events: {},
  assets: adapters.sharedAssets,
  shots: [{ id: 'assets', start: 0, camera: { x: 297, y: 145, width: 900 } }],
  actors: [
    { id: 'greenhouse', asset: 'greenhouse' },
    { id: 'planter', asset: 'planter', transform: { x: 944, y: 619 } },
    { id: 'sunflower', asset: 'sunflower', transform: { x: 944, y: 503 } },
    { id: 'gardener', asset: 'gardener', transform: { x: 560, y: 620 } },
    { id: 'seed', asset: 'seed', transform: { x: 727, y: 605 } },
  ],
};

await runStudy({
  brief: readFileSync(new URL('./brief.md', import.meta.url), 'utf8'),
  board,
  previewTimes: [1.4, 3.48, 5.94, 6.7, 8.45, 11.06, 13.42, 15.4],
  adapters,
  oracle,
  rasterPanels: true,
  locksCamera: () => false,
  conflictReason: oracle.matchesConflictReason,
  runtimeConflict: message => /shot.*(?:after|margin).*bloom|bloom.*(?:hold|duration|window)/i.test(message),
});
