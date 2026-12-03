import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { exportScene } from '../../../src/export.mjs';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { projectSheet } from '../../../src/project-cli.mjs';
import { renderPng } from '../../../src/render.mjs';
import { moonseed } from './film.mjs';

if (!process.argv[2]) throw new Error('Provide an output directory for Moonseed');
const directory = resolve(process.argv[2]);
mkdirSync(directory, { recursive: true });
const scene = compileProject(moonseed);
const { events, shots } = scene.inspect();
const { bloom, shelter, plant } = events;
const moved = bloom + 0.48;
const edit = { revision: 0, ops: [{ op: 'setEvent', id: 'bloom', value: moved }] };
const { project, scene: revised, revision } = patchProject({ revision: 0, project: moonseed }, edit);
assert.deepEqual(project, { ...moonseed, events: { ...moonseed.events, bloom: moved } });
assert.deepEqual(revised.inspect().shots, shots);

function bloomPhase(film, time) {
  const { sunflower, warmth } = Object.fromEntries(film.frame(time).drawn);
  const crown = sunflower.matrices.get('crown');
  return { scale: Math.hypot(crown.a, crown.b), warmth: warmth.opacity };
}

const bloomCompareTime = bloom + 0.66;
const before = bloomPhase(scene, bloomCompareTime);
const delayed = bloomPhase(revised, bloomCompareTime);
const catchup = bloomPhase(revised, bloomCompareTime + 0.48);
assert.ok(before.scale > delayed.scale + 0.2, 'The edit must postpone visible flower growth');
assert.ok(before.warmth > delayed.warmth + 0.2, 'The edit must postpone the shift in lighting');
for (const key of Object.keys(before)) {
  assert.ok(Math.abs(before[key] - catchup[key]) < 1e-8, 'The edited layer must catch up after the shift');
}

const invalidTime = shots.at(-1).start + 0.1;
assert.throws(() => patchProject({ revision, project }, {
  revision, ops: [{ op: 'setEvent', id: 'bloom', value: invalidTime }],
}), /after cue bloom/);

const contactTimes = [shelter, plant];
for (let frame = Math.ceil(shelter * scene.fps); frame / scene.fps < plant; frame++) {
  contactTimes.push(frame / scene.fps);
}
const contact = time => {
  const { gardener, seed } = Object.fromEntries(scene.frame(time).drawn);
  return Math.hypot(gardener.anchors.grasp.x - seed.anchors.point.x, gardener.anchors.grasp.y - seed.anchors.point.y);
};
const graspError = Math.max(...contactTimes.map(contact));
assert.ok(graspError < 1e-8, 'The seed lost contact with the gardener');

const layers = Object.values(moonseed.assets).flatMap(asset => asset.layers);
const recipes = layers.flatMap(layer => layer.details ?? []);
const performance = moonseed.actors.find(actor => actor.id === 'gardener').performance;
const audit = {
  duration: scene.duration,
  fps: scene.fps,
  shots,
  assets: Object.keys(moonseed.assets).length,
  artwork: {
    layers: layers.length,
    shapes: layers.reduce((sum, layer) => sum + layer.shapes.length, 0),
    brushRecipes: recipes.length,
    requestedBrushMarks: recipes.reduce((sum, recipe) => sum + recipe.count, 0),
  },
  performance: {
    poses: Object.keys(performance.poses).length,
    beats: performance.beats.length,
    delayedChannels: Object.keys(performance.delays).length,
    secondaryChannels: new Set(performance.secondary.map(entry => entry.channel)).size,
  },
  grasp: { samples: contactTimes.length, largestGap: graspError },
  bloom: { edit, revision, before: bloom, after: moved, phase: { before, delayed, catchup } },
};
writeFileSync(join(directory, 'moonseed-audit.json'), JSON.stringify(audit, null, 2) + '\n');

if (!process.argv.includes('--audit-only')) {
  const select = [1.4, 3.48, 5.94, 6.7, 8.45, plant + 0.11, bloom + 0.47, 15.4];
  writeFileSync(join(directory, 'moonseed-storyboard.png'),
    renderPng(projectSheet(scene, select, { rasterPanels: true })));
  exportScene(join(directory, 'moonseed-reveal.png'), scene, time => scene.svg(time), bloom + 1.35);
  if (!process.argv.includes('--stills-only')) {
    exportScene(join(directory, 'moonseed.mp4'), scene, time => scene.svg(time));
  }
}
console.log(directory);
