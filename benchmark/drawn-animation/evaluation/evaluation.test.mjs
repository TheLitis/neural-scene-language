import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aggregate, validateBallot } from './aggregate.mjs';
import { criteria, orderFor, viewerManifest } from './common.mjs';
import { auditControlled, createControlledPlan, durationWithinBudget } from './controlled.mjs';

test('complete order blocks balance each position and every ordered neighbor', () => {
  for (const size of [2, 3, 5, 6]) {
    const items = Array.from({ length: size }, (_, index) => index);
    const blockSize = size % 2 ? size * 2 : size;
    const positions = items.map(() => items.map(() => 0));
    const neighbors = items.map(() => items.map(() => 0));
    for (let index = 0; index < blockSize; index++) {
      const order = orderFor(items, index);
      assert.equal(new Set(order).size, size);
      order.forEach((item, position) => {
        positions[item][position]++;
        if (position) neighbors[order[position - 1]][item]++;
      });
    }
    positions.forEach(counts => counts.forEach(count => assert.equal(count, blockSize / size)));
    neighbors.forEach((counts, first) => counts.forEach((count, second) =>
      assert.equal(count, first === second ? 0 : blockSize / size)));
  }
});

const key = {
  version: 1, batch: 'example',
  scenes: [{ id: 'one', title: 'Scene one', cohort: 'shared-art', model: 'model', control: 'matched', arms: ['nsl', 'js-api'] }],
  slots: [0, 1].map(index => ({
    id: 'viewer-' + index,
    scenes: [{
      id: 'one', number: '01', prompt: 'A sample story',
      clips: orderFor(['nsl', 'js-api'], index).map((arm, position) =>
        ({ label: ['A', 'B'][position], arm, sha256: 'secret', video: 'private.mp4', duration: 6 })),
    }],
  })),
};

function ballot(slot, mode) {
  const manifest = viewerManifest(key.batch, slot);
  return {
    version: manifest.version, batch: manifest.batch, ballot: manifest.ballot,
    scenes: [{
      number: '01', preference: 'A', note: '',
      clips: slot.scenes[0].clips.map(({ label, arm }) => ({
        label,
        playback: mode === 'observed' ? { mode, ended: true, coverage: 0.96 } :
          { mode, watchedEntireClipAtNormalSpeed: true },
        scores: Object.fromEntries(Object.keys(criteria).map(criterion => [criterion, arm === 'nsl' ? 5 : 2])),
      })),
    }],
  };
}

test('viewer manifest exports only generic scene and clip identifiers', () => {
  const manifest = viewerManifest(key.batch, key.slots[0]);
  assert.deepEqual(manifest.scenes, [{
    number: '01', prompt: 'A sample story',
    clips: [
      { label: 'A', duration: 6, file: 'clips/01-a.mp4' },
      { label: 'B', duration: 6, file: 'clips/01-b.mp4' },
    ],
  }]);
});

test('different orderings map local labels to arms and keep attested evidence separate', () => {
  const report = aggregate(key, [
    { filename: 'first.json', ballot: ballot(key.slots[0], 'observed') },
    { filename: 'second.json', ballot: ballot(key.slots[1], 'attested') },
  ]);
  assert.equal(report.acceptedBallots, 2);
  assert.equal(report.fullyObservedBallots, 1);
  assert.deepEqual(report.scenes[0].preferences, { nsl: 1, 'js-api': 1, tie: 0, unsure: 0 });
  assert.deepEqual(report.scenes[0].byArm.nsl.orderPositions, [1, 1]);
  assert.deepEqual(report.scenes[0].byArm.nsl.playback, { observed: 1, attested: 1 });
  assert.deepEqual(report.scenes[0].pairwise[0].comparison.motion, { first: 2, tie: 0, second: 0 });
  assert.equal(report.scenes[0].observedOnlyPairwise[0].ratingsCompared, 1);
});

test('rejects short watches, invalid scores, incomplete coverage and duplicate submissions', () => {
  const complete = ballot(key.slots[0], 'observed');
  const incomplete = structuredClone(complete);
  incomplete.scenes = [];
  assert.throws(() => validateBallot(key, incomplete), /incomplete/);
  incomplete.scenes = structuredClone(complete.scenes);
  incomplete.scenes[0].clips[0].playback.coverage = 0.9499;
  assert.throws(() => validateBallot(key, incomplete), /playback evidence/);
  incomplete.scenes[0].clips[0].playback.coverage = 0.95;
  incomplete.scenes[0].clips[0].scores.motion = 8;
  assert.throws(() => validateBallot(key, incomplete), /Invalid rating/);
  const duplicate = aggregate(key, [{ filename: 'a', ballot: complete }, { filename: 'b', ballot: complete }]);
  assert.equal(duplicate.acceptedBallots, 0);
  assert.equal(duplicate.scenes[0].pairwise[0].ratingsCompared, 0);
  assert.equal(duplicate.rejected.length, 2);
});

test('replays archived local edits and retains the observed wrong refusal in matched controls', () => {
  const result = auditControlled();
  assert.equal(result.scenes.length, 2);
  assert.ok(result.scenes.every(({ protocol }) => protocol.timeoutMs === 240_000));
  assert.equal(Object.values(result.scenes[0].byArm).every(arm => arm.passedEdits === 3), true);
  const moonseed = result.scenes[1].byArm;
  assert.equal(moonseed.nsl.passedEdits, 2);
  assert.equal(moonseed.nsl.chain.at(-1).outcome, 'wrong refusal');
  assert.equal(moonseed.nsl.chain.at(-1).before, moonseed.nsl.chain.at(-1).after);
  assert.equal(moonseed['js-api'].passedEdits, 3);
  assert.equal(result.scenes.flatMap(({ byArm }) => Object.values(byArm).flatMap(({ turns }) => turns)).length, 30);
});

test('fresh paired runs require the matching frozen plan and cannot reuse historical run metadata', () => {
  const plan = createControlledPlan();
  assert.deepEqual(plan.protocol.methods, ['nsl', 'svg-js', 'js-api']);
  assert.equal(plan.protocol.timeoutMs, null);
  assert.deepEqual(plan.protocol.outputLimits, { draft: 12_000, revision: 12_000, edit: 4_000 });
  assert.ok(plan.scenes.every(({ orderedEdits }) => orderedEdits.length === 3));
  assert.ok(plan.files.some(({ file }) => file === 'src/project.mjs'));
  const paths = Object.fromEntries(plan.scenes.map(({ scene }) =>
    [scene, new URL(`../../episode/${scene}/comparison/recorded/`, import.meta.url)]));
  const locations = Object.fromEntries(Object.entries(paths).map(([scene, path]) => [scene, fileURLToPath(path)]));
  assert.throws(() => auditControlled(locations), /sealed plan/);
  assert.throws(() => auditControlled(locations, plan), /Run settings differ|retain the sealed prompt/);
  const changed = structuredClone(plan);
  changed.protocol.outputLimits.edit++;
  assert.throws(() => auditControlled(locations, changed), /matching source, model and settings/);
});

test('uncapped fresh turns can exceed the old deadline and historical turns still respect it', () => {
  assert.ok(durationWithinBudget(900_000, null));
  assert.ok(durationWithinBudget(240_000, 240_000));
  assert.equal(durationWithinBudget(240_001, 240_000), false);
  assert.equal(durationWithinBudget(1, undefined), false);
  assert.equal(durationWithinBudget(1, 0), false);
  assert.equal(durationWithinBudget(-1, null), false);
});
