import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { compile } from '../../../../src/compiler.mjs';
import { compileDirection } from '../../../../src/direction.mjs';
import { frameTimes } from '../../../../src/export.mjs';
import { rational as q } from '../../../../src/rational.mjs';
import { renderPng, renderSvg } from '../../../../src/render.mjs';
import { renderPrint } from './print-look.mjs';

const { values } = parseArgs({ options: { frames: { type: 'string' }, stills: { type: 'string' } } });
const source = readFileSync(new URL('../depot-reveal.nsl', import.meta.url));
const shotSpecs = JSON.parse(readFileSync(new URL('shots.json', import.meta.url), 'utf8'));
const original = compile(source, { exact: true });
const edited = compile(source, { exact: true });
edited.applyPatch('set timing.x = 35', 0);
const motion = { original, edited };
const shotPlans = Object.fromEntries(Object.entries(motion).map(([name, scene]) => [name, compileDirection(scene, shotSpecs)]));
const times = [...frameTimes(original.duration, original.fps, original.durationExact)];

function verifyComposition(scene, plan) {
  for (const time of [...times, scene.durationExact]) {
    const shot = plan.at(time);
    if (!shot.focus.length) continue;
    const { margin } = shotSpecs.find(({ id }) => id === shot.id);
    const bounds = Object.fromEntries(Object.entries(shot.viewportExact).map(([key, value]) => [key, q.from(value)]));
    const padding = q.from(margin);
    for (const shape of scene.frameExact(time).shapes.filter(({ id }) => shot.focus.includes(id))) {
      for (const [axis, span] of [['x', 'width'], ['y', 'height']]) {
        const point = q.from(shape[axis]);
        assert.ok(q.cmp(point, q.add(bounds[axis], padding)) >= 0, `${shot.id}: ${shape.id} is too close to the leading edge`);
        assert.ok(q.cmp(point, q.sub(q.add(bounds[axis], bounds[span]), padding)) <= 0,
          `${shot.id}: ${shape.id} is too close to the trailing edge`);
      }
    }
  }
}

for (const [name, plan] of Object.entries(shotPlans)) verifyComposition(motion[name], plan);
assert.deepEqual(shotPlans.original.shots.map(({ id }) => id), shotPlans.edited.shots.map(({ id }) => id));
for (let i = 1; i < shotSpecs.length; i++) {
  assert.ok(q.cmp(q.from(shotPlans.edited.shots[i].start), q.from(shotPlans.original.shots[i].start)) > 0);
}
assert.throws(() => compileDirection(original, shotSpecs.map((spec, i) => i === 1 ? { ...spec, margin: 280 } : spec)),
  { code: 'E_FRAMING' });

if (values.stills) {
  mkdirSync(values.stills, { recursive: true });
  const time = '5/2';
  const state = original.frame(time);
  const { viewport } = shotPlans.original.at(time);
  const base = structuredClone(state);
  writeFileSync(join(values.stills, 'vector.png'), renderPng(renderSvg(state, 1, viewport)));
  writeFileSync(join(values.stills, 'print.png'), renderPng(renderPrint(state, viewport)));
  assert.deepEqual(state, base);
}

if (values.frames) {
  mkdirSync(values.frames, { recursive: true });
  for (const [name, scene] of Object.entries(motion)) {
    for (let i = 0; i < times.length; i += 2) {
      const time = times[i];
      const { viewport } = shotPlans[name].at(time);
      const data = renderPng(renderPrint(scene.frame(time), viewport));
      writeFileSync(join(values.frames, `${name}-${String(i).padStart(4, '0')}.png`), data);
    }
  }
}

const summarize = plan => plan.shots.map(({ id, start, viewportExact }) => ({ id, start, viewportExact }));
console.log(JSON.stringify({ original: summarize(shotPlans.original), edited: summarize(shotPlans.edited),
  checkedPosesPerRevision: times.length + 1, infeasibleMargin: 'E_FRAMING' }, null, 2));
