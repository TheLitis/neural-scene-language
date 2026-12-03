import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';

const header = 'nsl 0.1\nscene 120 100 duration 12 fps 24 bg #eeeeee\n';
const sceneBody = `circle timing x=10 y=30 r=1 fill=#000000
rect shutter x=50 w=5 h=40 fill=#113366
circle viewer x=110 y=32 r=1 fill=#113366
circle cue x=20 y=38 r=1 fill=#113366
circle handle x=48 r=2 fill=#113366
circle hand r=2 fill=#662211
circle reaction r=1 fill=#113366
event opened = 1 + timing.y / timing.x
track shutter.y = 1:10 -> opened:10-timing.y
bind handle.y = shutter.bottom - 4
attach hand to handle
event seen = reveal(shutter, viewer, cue)
track reaction.x = seen:0 -> seen + 0.4:1`;

test('a slower shutter shifts exact reveal and preserves contact through an atomic edit', () => {
  const scene = compile(header + sceneBody, { exact: true });
  assert.equal(scene.eventExact('seen'), '12/5');
  scene.applyPatch('set timing.x = 5', 0);
  assert.equal(scene.eventExact('seen'), '19/5');
  const { shapes } = scene.frameExact('4');
  const [shutter, handle, hand, reaction] = ['shutter', 'handle', 'hand', 'reaction']
    .map(id => shapes.find(shape => shape.id === id));
  assert.equal(shutter.y, '-5');
  assert.deepEqual([hand.x, hand.y], [handle.x, handle.y]);
  assert.equal(reaction.x, '1/2');
  assert.throws(() => scene.applyPatch('set timing.y = 13', 1), { code: 'E_EVENT' });
  assert.throws(() => scene.applyPatch('set hand.x = 63', 1), { code: 'E_SOURCE' });
  assert.equal(scene.revision, 1);
  assert.equal(scene.eventExact('seen'), '19/5');
});

test('reveal reaches a grazing boundary and enforces the restricted visibility model', () => {
  const compileCase = body => compile(header + body, { exact: true });
  assert.equal(compileCase(sceneBody.replace('y=30', 'y=14')).eventExact('seen'), '12/5');
  for (const [body, code] of [
    [sceneBody.replace('x=110', 'x=40'), 'E_EVENT'],
    [sceneBody.replace('1:10', '1:37'), 'E_EVENT'],
    [sceneBody.replace('1:10', '1:-8'), 'E_EVENT'],
    [sceneBody.replace('x=110 y=32', 'x=110') + '\ntrack viewer.y = 0:32 -> 12:31', 'E_CONSTANT'],
    [sceneBody.replace('opened:10-timing.y', 'opened:10-timing.y -> 9:-12'), 'E_EVENT'],
    [sceneBody.replace('1:10', 'seen:10'), 'E_CYCLE'],
    [sceneBody + '\nattach handle to hand', 'E_SOURCE'],
    [sceneBody.replace('bind handle.y = shutter.bottom - 4\n', '').replace('handle x=48', 'handle') + '\nattach handle to hand', 'E_CYCLE'],
  ]) assert.throws(() => compileCase(body), { code }, body);
});

test('reveal and attachment resolve to each component instance', () => {
  const scene = compile(`${header}component shot()
${sceneBody}
end
use shot as depot()`, { exact: true });
  assert.equal(scene.eventExact('depot_seen'), '12/5');
  const { shapes } = scene.frame('2');
  const handle = shapes.find(shape => shape.id === 'depot_handle');
  const hand = shapes.find(shape => shape.id === 'depot_hand');
  assert.deepEqual([handle.x, handle.y], [hand.x, hand.y]);
});
