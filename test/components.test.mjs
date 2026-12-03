import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';

const head = 'nsl 0.1\nscene 160 80 duration 2 fps 20 bg #101010\n';

test('component instances have isolated names, draw order and editable literals', () => {
  const scene = compile(head + `
let gap = 2
use wagon as first (12, 31, #AA6622)
rect sign x=1 y=1 w=3 h=2 fill=#555555
use wagon as second (+44, 37, #2299CC)
component wagon(x, y, coating)
  rect shell x=@x y=@y w=23 h=6 fill=@coating
  let x = shell.right
  let M = shell.y + 2
  path stripe d="M 0 0 L 3 0 L 3 1 Z" fill=#FFEEDD
  bind stripe.x = x - gap
  bind stripe.y = M
  circle light r=1 fill=@coating
  bind light.y = shell.y
  event arrive = 2
  track light.x = 0:shell.left -> arrive:max(x, shell.x)
end
`);
  const pose = scene.frame(1);
  assert.deepEqual(pose.shapes.map(shape => shape.id), [
    'first_shell', 'first_stripe', 'first_light', 'sign',
    'second_shell', 'second_stripe', 'second_light',
  ]);
  assert.equal(pose.shapes[1].d, 'M 0 0 L 3 0 L 3 1 Z');
  assert.deepEqual(pose.shapes.slice(0, 3).map(shape => [shape.x, shape.y, shape.fill]), [
    [12, 31, '#AA6622'], [33, 33, '#FFEEDD'], [23.5, 31, '#AA6622'],
  ]);
  scene.applyPatch('set first_shell.x = 20', 0);
  const after = scene.frame(1).shapes;
  assert.deepEqual(after.slice(0, 3).map(shape => shape.x), [20, 41, 31.5]);
  assert.deepEqual(after.slice(4), pose.shapes.slice(4));
});

test('component names do not rewrite contextual function names or global references', () => {
  const scene = compile(head + `
rect globalBox x=17 w=2 h=2 fill=#123456
component module()
  let max = 4
  let crossing = 1
  circle point r=1 fill=#ABCDEF
  bind point.x = max(globalBox.x, max) + crossing
end
use module as node()
circle outside r=1 fill=#ABCDEF
bind outside.x = node_point.x
`);
  assert.deepEqual(scene.frame(0).shapes.slice(1).map(shape => shape.x), [18, 18]);
});

test('component errors identify the definition or instance line', () => {
  assert.throws(() => compile(head + 'use unknown as car ()'), { code: 'E_COMPONENT', line: 3 });
  assert.throws(() => compile(head + 'component card(x)\nrect body x=@other w=1 h=1 fill=#123456\nend\nuse card as car(2)'),
    error => error.code === 'E_COMPONENT' && error.line === 6 && /@other.+line 4/.test(error.message));
  assert.throws(() => compile(head + 'component card(x, x)\nend'), { code: 'E_COMPONENT', line: 3 });
  assert.throws(() => compile(head + 'component card(x)\nend\nuse card as car()'), { code: 'E_COMPONENT', line: 5 });
  assert.throws(() => compile(head + 'component card(x)\nend\nuse card as car(1 + 2)'), { code: 'E_COMPONENT', line: 5 });
  assert.throws(() => compile(head + 'component card()\nuse card as child()\nend'), { code: 'E_COMPONENT', line: 4 });
});

test('instances cannot reuse an alias or collide with a declared global name', () => {
  const card = 'component card()\nrect body w=1 h=1 fill=#123456\nend\n';
  assert.throws(() => compile(head + card + 'use card as car()\nuse card as car()'), { code: 'E_COMPONENT', line: 7 });
  assert.throws(() => compile(head + card + 'rect car_body w=1 h=1 fill=#101010\nuse card as car()'), {
    code: 'E_NAME', line: 7,
  });
});

test('component intervals preserve contextual separators and qualify dependent bounds', () => {
  const scene = compile(head + `
component crossingLane(origin)
  let from = 0
  let to = 2
  let clearance = 5
  rect left x=@origin w=10 h=2 fill=#123456
  rect right x=20 w=10 h=2 fill=#234567
  circle cargo x=44 y=7 r=2 fill=#345678
  rect screen x=40 y=3 w=8 h=8 fill=#456789
  require gap(left,right) >= clearance from from to to
  require covered(cargo,screen) from from to to
end
use crossingLane as lane(4)
`);
  assert.throws(() => scene.applyPatch('set lane_left.w = 12', 0), { code: 'E_REQUIRE' });
  assert.equal(scene.revision, 0);
  assert.equal(scene.frame(2).shapes[0].w, 10);
  assert.throws(() => scene.applyPatch('set lane_screen.w = 5', 0), { code: 'E_REQUIRE' });
});
