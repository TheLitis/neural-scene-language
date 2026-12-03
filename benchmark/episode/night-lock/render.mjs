import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { exportScene } from '../../../src/export.mjs';
import { projectComparisonSvg, projectSheet } from '../../../src/project-cli.mjs';
import { renderPng } from '../../../src/render.mjs';
import { auditNightLock } from './audit.mjs';

if (!process.argv[2]) throw new Error('Provide an output directory for Night Lock');
const directory = resolve(process.argv[2]);
mkdirSync(directory, { recursive: true });

const { before, after, witness } = auditNightLock();
const handoff = after.inspect().events.exchange;
const comparison = time => projectComparisonSvg(before, after, time);
const samples = [0.85, 2.45, 3.95, 4.9, 5.65, 6, 6.42, 8.5, 9.9, 11.4];
writeFileSync(join(directory, 'night-lock-audit.json'), JSON.stringify(witness, null, 2) + '\n');
exportScene(join(directory, 'night-lock-handoff.png'), after, comparison, handoff);
writeFileSync(join(directory, 'night-lock-storyboard.png'), renderPng(projectSheet(after, samples)));

if (!process.argv.includes('--stills-only')) {
  exportScene(join(directory, 'night-lock.mp4'), after, time => after.svg(time));
  const clip = { fps: after.fps, duration: 4 };
  exportScene(join(directory, 'night-lock-before-after.mp4'), clip, time => comparison(time + handoff - 1.65));
}
console.log(directory);
