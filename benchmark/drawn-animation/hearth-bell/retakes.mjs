import assert from 'node:assert/strict';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { makeProject, sleevePatch } from './scene.mjs';

const releaseTimes = { grip: 1.6, lift: 2.88, release: 3.31 };
const shotOrder = scene => scene.inspect().shots.map(shot => shot.id);
const offset = { x: 8, y: 3 };
const event = (id, value) => ({ op: 'setEvent', id, value });
const point = (id, x, y) => ({ op: 'setPoint', id, value: { x, y } });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const png = (scene, time) => renderPng(scene.svg(time));

export function measureContacts(scene) {
  const { events, points, visibility } = scene.inspect();
  const times = new Set([0, scene.duration, events.grip, events.lift, events.release]);
  for (let frame = 0; frame / scene.fps < scene.duration; frame++) times.add(frame / scene.fps);
  let maximumGripError = 0;
  let maximumSupportError = 0;
  let gripSamples = 0;
  for (const time of times) {
    const poses = new Map(scene.frame(time).drawn);
    const keeper = poses.get('keeper').anchors;
    for (const anchor of ['bootBack', 'bootFront']) {
      maximumSupportError = Math.max(maximumSupportError, gap(keeper[anchor], points[anchor]));
    }
    if (time >= events.grip && time <= events.release) {
      const handle = poses.get('cover').anchors.ring;
      maximumGripError = Math.max(maximumGripError, gap(keeper.grip, handle));
      gripSamples++;
    }
  }
  const witness = { maximumGripError, maximumSupportError, gripSamples, supportSamples: times.size,
    minimumVisibleGripInk: visibility.find(check => check.id === 'seeClasp').minInk,
    minimumVisibleReactionInk: visibility.find(check => check.id === 'seeReaction').minInk };
  assert.ok(maximumGripError < 1e-8 && maximumSupportError < 1e-8);
  assert.ok(witness.minimumVisibleGripInk >= .82 && witness.minimumVisibleReactionInk >= .8);
  return witness;
}

export function runRetakeSeries() {
  const project = makeProject();
  const initial = { revision: 0, project, scene: compileProject(project) };
  let accepted = initial;
  const steps = [];
  function apply(id, ops, check) {
    const prior = accepted;
    const payload = { revision: prior.revision, ops };
    const witness = JSON.stringify(prior.project);
    accepted = patchProject(prior, payload);
    const evidence = check(prior.scene, accepted.scene);
    assert.equal(JSON.stringify(prior.project), witness);
    steps.push({ id, accepted: true, patch: payload, revision: accepted.revision,
      evidence, contacts: measureContacts(accepted.scene) });
  }
  function reject(id, ops, reason) {
    const payload = { revision: accepted.revision, ops };
    const before = JSON.stringify(accepted.project);
    const picture = accepted.scene.svg(2.2);
    let message;
    assert.throws(() => patchProject(accepted, payload), error => {
      message = error.message;
      return reason.test(message);
    });
    assert.equal(JSON.stringify(accepted.project), before);
    assert.equal(accepted.scene.svg(2.2), picture);
    steps.push({ id, accepted: false, patch: payload, revision: accepted.revision, message,
      priorStatePreserved: true });
  }

  apply('redraw-working-sleeve', sleevePatch(initial.revision).ops, (before, after) => {
    const [window] = after.inspect().drawingOverrides;
    assert.equal(before.svg(window.end), after.svg(window.end));
    let unchangedFrames = 0;
    let changedWindowFrames = 0;
    for (let index = 0; index / before.fps < before.duration; index++) {
      const time = index / before.fps;
      const inside = time >= window.start && time < window.end;
      assert.equal(before.svg(time) !== after.svg(time), inside, `Retake locality at ${time}s`);
      if (inside) changedWindowFrames++;
      else unchangedFrames++;
    }
    assert.ok(!png(before, 2.24).equals(png(after, 2.24)));
    assert.ok(png(before, window.end).equals(png(after, window.end)));
    return { window, unchangedFrames, changedWindowFrames, visibleInteriorChange: true };
  });
  const localized = accepted;
  reject('overlapping-sleeve-override', [{ op: 'setDrawingOverride', id: 'keeper', override: 'collision',
    value: { layer: 'forearm', drawing: 'strainFolds', start: 2.05, end: 2.37 } }], /overlap/i);

  apply('relocate-lift-path', [
    point('shutterHome', project.points.shutterHome.x + offset.x, project.points.shutterHome.y + offset.y),
    point('shutterOpen', project.points.shutterOpen.x + offset.x, project.points.shutterOpen.y + offset.y),
  ], (before, after) => {
    const moved = [];
    for (const time of [1.6, 2.24, 2.9]) {
      const original = new Map(before.frame(time).drawn).get('cover').anchors.ring;
      const revised = new Map(after.frame(time).drawn).get('cover').anchors.ring;
      const delta = { x: revised.x - original.x, y: revised.y - original.y };
      assert.ok(gap(delta, offset) < 1e-8);
      moved.push({ time, delta });
    }
    assert.ok(!png(before, 2.24).equals(png(after, 2.24)));
    return { offset, moved };
  });
  reject('unreachable-ring', [point('shutterOpen', 691, 73)], /outside the chain reach/i);

  apply('delay-lift-and-release', Object.entries(releaseTimes).map(([id, value]) => event(id, value)), (before, after) => {
    const earlier = before.inspect();
    const updated = after.inspect();
    const window = updated.drawingOverrides[0];
    assert.equal(window.start, 1.92);
    assert.equal(window.end, 2.84);
    for (const [id, value] of Object.entries(releaseTimes)) assert.equal(updated.events[id], value);
    return { eventsBefore: earlier.events, eventsAfter: updated.events, window };
  });
  reject('release-too-soon', [event('lift', 3.21)], /release must follow lift by at least/i);

  apply('swap-reaction-and-flower-inserts', [event('look', 4.57), event('flower', 3.8)], (before, after) => {
    assert.deepEqual(shotOrder(before), ['liftWide', 'keeperClose', 'flowerClose']);
    assert.deepEqual(shotOrder(after), ['liftWide', 'flowerClose', 'keeperClose']);
    assert.equal(after.frame(3.9).shot, 'flowerClose');
    assert.equal(after.frame(4.65).shot, 'keeperClose');
    return { cutsBefore: before.inspect().shots, cutsAfter: after.inspect().shots };
  });
  reject('squeeze-both-inserts', [event('look', 4.11)], /fixed order or minimum duration/i);

  return { initial, localized, final: accepted, report: {
    acceptedEdits: steps.filter(step => step.accepted).length,
    correctRefusals: steps.filter(step => !step.accepted).length,
    initialContacts: measureContacts(initial.scene),
    initialShots: initial.scene.inspect().shots, finalShots: accepted.scene.inspect().shots, steps,
  } };
}
