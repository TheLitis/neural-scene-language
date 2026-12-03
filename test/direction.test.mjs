import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';
import { compileDirection } from '../src/direction.mjs';
import { renderSvg } from '../src/render.mjs';

const source = `nsl 0.1
scene 160 90 duration 4 fps 24 bg #FFFFFF
circle carrier y=45 r=2 fill=#555555
track carrier.x = 0:20 -> 1.1:120 -> 3:40 -> 4:40
circle prop r=1 fill=#000000
attach prop to carrier
circle timing x=1 r=1 fill=#FFFFFF
event cue = timing.x`;

const shots = [
  { id: 'wide', start: { at: 0 } },
  { id: 'contact', start: { event: 'cue' }, focus: ['prop'], width: 60, margin: 10 },
  { id: 'hold', start: { at: 3 } },
];

test('exact framing includes the motion peak between displayed samples', () => {
  const scene = compile(source, { exact: true });
  assert.deepEqual(scene.anchorBoundsExact(['prop'], '1', '3'), {
    left: '40', right: '120', top: '45', bottom: '45',
  });
  const direction = compileDirection(scene, shots);
  const cut = direction.at('1');
  assert.equal(direction.at('99/100').id, 'wide');
  assert.equal(cut.id, 'contact');
  assert.equal(direction.at('3').id, 'hold');
  assert.equal(direction.at('4').id, 'hold');
  assert.deepEqual(cut.viewportExact, { x: '30', y: '135/8', width: '100', height: '225/4' });
  assert.match(renderSvg(scene.frame('1'), 1, cut.viewport), /viewBox="30 16.875 100 56.25"/);
});

test('retiming requires a fresh shot plan and impossible framing is rejected', () => {
  const scene = compile(source, { exact: true });
  const previous = compileDirection(scene, shots);
  scene.applyPatch('set timing.x = 2', 0);
  assert.throws(() => previous.at('2'), { code: 'E_REVISION' });
  const next = compileDirection(scene, shots);
  assert.equal(next.at('3/2').id, 'wide');
  assert.equal(next.at('2').id, 'contact');
  assert.equal(next.at('2').viewportExact.width, '1180/19');
  assert.throws(() => compileDirection(scene, [shots[0], { ...shots[1], margin: 70 }, shots[2]]), { code: 'E_FRAMING' });
  assert.throws(() => compileDirection(scene, [shots[0], shots[2], shots[1]]), { code: 'E_DIRECTION' });
  assert.throws(() => scene.anchorBoundsExact(['missing'], 0, 1), { code: 'E_REF' });
  assert.throws(() => scene.anchorBoundsExact(['prop'], 1, 0), { code: 'E_INTERVAL' });
});
