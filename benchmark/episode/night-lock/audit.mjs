import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { nightLock } from './film.mjs';

const tolerance = 1e-6;
const movedExchange = { x: 638, y: 375 };
const contactPairs = {
  runnerGrip: ['runner.hand', 'lantern.leftGrip'],
  keeperGrip: ['keeper.hand', 'lantern.rightGrip'],
  movingBrace: ['runner.sole', 'platform.footing'],
  pierBrace: ['keeper.sole', 'pierFoot'],
  movingRearBrace: ['runner.backSole', 'platform.rearFooting'],
  pierRearBrace: ['keeper.backSole', 'pierRearFoot'],
  socketBrace: ['keeper.sole', 'socketFoot'],
  socketRearBrace: ['keeper.backSole', 'socketRearFoot'],
};

function frameTimes(start, end, fps) {
  const times = new Set([start, end]);
  for (let frame = Math.ceil(start * fps); frame / fps < end; frame++) {
    times.add(frame / fps);
  }
  return [...times].sort((a, b) => a - b);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function hashSvg(scene, time) {
  return createHash('sha256').update(scene.svg(time)).digest('hex');
}

function auditScene(scene, project) {
  const { contacts, visibility, events } = scene.inspect();
  const frames = new Map();
  function positions(time) {
    if (!frames.has(time)) {
      const { drawn, shot } = scene.frame(time);
      frames.set(time, { poses: Object.fromEntries(drawn), shot });
    }
    return frames.get(time);
  }
  function worldPoint(time, reference) {
    if (Object.hasOwn(project.points, reference)) return project.points[reference];
    const [actor, anchor] = reference.split('.');
    const point = positions(time).poses[actor]?.anchors[anchor];
    assert.ok(point, `Missing audit anchor ${reference}`);
    return point;
  }
  const measurements = Object.entries(contactPairs).map(([id, [source, target]]) => {
    const contact = contacts.find(item => item.id === id);
    assert.ok(contact, `Missing contact ${id}`);
    assert.equal(contact.source, source);
    const times = frameTimes(contact.start, contact.end, scene.fps);
    const targetAtStart = worldPoint(times[0], target);
    const maxSeparation = Math.max(...times.map(time => distance(worldPoint(time, source), worldPoint(time, target))));
    assert.ok(maxSeparation < tolerance, `${id} lost contact by ${maxSeparation} scene units`);
    return {
      id,
      source,
      target,
      start: contact.start,
      end: contact.end,
      samples: times.length,
      maxSeparation,
      maxTargetDisplacement: Math.max(...times.map(time => distance(worldPoint(time, target), targetAtStart))),
      shots: [...new Set(times.map(time => positions(time).shot))],
    };
  });
  const measured = Object.fromEntries(measurements.map(contact => [contact.id, contact]));
  const runner = measured.runnerGrip;
  const keeper = measured.keeperGrip;
  for (const id of ['movingBrace', 'movingRearBrace']) {
    assert.ok(measured[id].maxTargetDisplacement > 20, `The ${id} support must move during the contact`);
  }
  const start = Math.max(runner.start, keeper.start);
  const end = Math.min(runner.end, keeper.end);
  assert.ok(end - start >= 0.6 && events.exchange >= start && events.exchange <= end,
    'Both grips must overlap for at least 0.6 s and include the exchange');
  const overlapTimes = frameTimes(start, end, scene.fps);
  const minGripSeparation = Math.min(...overlapTimes.map(time =>
    distance(worldPoint(time, runner.target), worldPoint(time, keeper.target))));
  assert.ok(minGripSeparation > 10, 'The workers must use distinct grips');
  const lampAtExchange = worldPoint(events.exchange, 'lantern.glass');
  assert.ok(distance(lampAtExchange, project.points.exchange) < tolerance, 'The lamp misses the editable exchange point');
  for (const target of ['runner.cuff', 'keeper.cuff', 'lantern.glass']) {
    const rule = project.visibility.find(item => item.target === target);
    assert.ok(rule?.minInk > 0 && rule.occluders?.includes('craneScreen'), `Missing exposed-ink check for ${target}`);
    const report = visibility.find(item => item.id === rule.id);
    assert.ok(report?.samples > 1, `Missing visibility samples for ${target}`);
    assert.ok(report.minMargin >= (rule.margin ?? 0), `${target} is too close to the camera edge`);
    assert.ok(report.minOpacity >= (rule.minOpacity ?? 0.05), `${target} lacks target opacity`);
    assert.ok(report.maxCoverage <= (rule.maxCoverage ?? 0.25), `${target} is covered by the foreground`);
    assert.ok(report.minInk >= rule.minInk, `${target} lacks exposed ink`);
  }
  return {
    contacts: measurements,
    overlap: { start, end, duration: end - start, samples: overlapTimes.length, minGripSeparation },
    exchangeTime: events.exchange,
    lampAtExchange,
    visibility,
  };
}

function rejected(state, edit, pattern, time) {
  const acceptedBytes = JSON.stringify({ revision: state.revision, project: state.project });
  const acceptedFrame = hashSvg(state.scene, time);
  let diagnostic;
  assert.throws(() => patchProject(state, edit), error => {
    diagnostic = error.message;
    return error instanceof RangeError && pattern.test(diagnostic);
  });
  assert.equal(JSON.stringify({ revision: state.revision, project: state.project }), acceptedBytes);
  assert.equal(hashSvg(state.scene, time), acceptedFrame);
  return { edit, diagnostic, unchangedState: true, unchangedFrame: true };
}

const pointEdit = value => ({ op: 'setPoint', id: 'exchange', value });

export function auditNightLock() {
  const original = { revision: 0, project: nightLock, scene: compileProject(nightLock) };
  const expected = structuredClone(nightLock);
  const before = auditScene(original.scene, original.project);
  const edit = { revision: 0, ops: [pointEdit(movedExchange)] };
  const moved = patchProject(original, edit);
  assert.deepEqual(original.project, expected);
  expected.points.exchange = movedExchange;
  assert.deepEqual(moved.project, expected);
  const after = auditScene(moved.scene, moved.project);
  const shift = distance(before.lampAtExchange, after.lampAtExchange);
  assert.ok(shift > 10, 'The valid edit must move the handoff measurably');

  const cover = nightLock.actors.find(actor => actor.id === 'craneScreen');
  assert.ok(cover, 'The scene must provide a foreground actor for the occlusion rejection');
  const failures = {
    unreachable: rejected(moved, {
      revision: 1, ops: [pointEdit({ x: 950, y: 110 })],
    }, /contact (runnerGrip|keeperGrip).*reach/i, after.exchangeTime),
    mixedOcclusion: rejected(moved, {
      revision: 1,
      ops: [pointEdit(nightLock.points.exchange), {
        op: 'setActor', id: cover.id,
        value: { ...cover, transform: { ...cover.transform, ...nightLock.points.exchange } },
      }],
    }, /visibility.*foreground coverage|visibility.*target ink/i, after.exchangeTime),
    staleRevision: rejected(moved, edit, /revision conflict/i, after.exchangeTime),
  };
  const retime = { revision: 1, ops: [{ op: 'setEvent', id: 'exchange', value: 6.24 }] };
  const retimed = patchProject(moved, retime);
  assert.deepEqual(retimed.project, { ...moved.project, events: { ...moved.project.events, exchange: 6.24 } });
  const retimedWitness = auditScene(retimed.scene, retimed.project);
  assert.deepEqual(retimedWitness.lampAtExchange, after.lampAtExchange);
  assert.ok(Math.abs(retimedWitness.overlap.duration - after.overlap.duration) < tolerance,
    'Retiming shortened or lengthened the dual grip');
  const restore = {
    revision: 2,
    ops: [pointEdit(nightLock.points.exchange), { op: 'setEvent', id: 'exchange', value: nightLock.events.exchange }],
  };
  const restored = patchProject(retimed, restore);
  assert.deepEqual(restored.project, nightLock);
  assert.equal(restored.revision, 3);
  assert.equal(hashSvg(restored.scene, before.exchangeTime), hashSvg(original.scene, before.exchangeTime));
  const witness = { before, after, accepted: { edit, revision: moved.revision, shift }, failures,
    retimed: { edit: retime, revision: retimed.revision, ...retimedWitness },
    restored: { edit: restore, revision: restored.revision, matchesOriginal: true } };
  return { before: original.scene, after: moved.scene, witness };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const { witness } = auditNightLock();
  const json = JSON.stringify(witness, null, 2) + '\n';
  if (process.argv[2]) writeFileSync(resolve(process.argv[2]), json);
  else process.stdout.write(json);
}
