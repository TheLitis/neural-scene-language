import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';

const wheelSource = readFileSync(new URL('../examples/wheel.nsl', import.meta.url), 'utf8');
const header = 'nsl 0.1\nscene 600 260 duration 4 fps 30 bg #F5F1E8\n';

function wheelAt(scene, time) {
  const { shapes } = scene.frame(time);
  return shapes.find(shape => shape.id === 'wheel');
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 1e-6, `expected ${expected}, received ${actual}`);
}

test('wheel scene preserves drawing order, trajectory and no-slip rotation', () => {
  const scene = compile(wheelSource);
  assert.deepEqual([scene.width, scene.height, scene.duration, scene.fps], [600, 260, 4, 30]);
  for (const t of [0, 0.375, 1, 2, 4]) {
    const frame = scene.frame(t);
    assert.deepEqual(frame.shapes.map(shape => shape.id), ['table', 'wheel', 'mark', 'post']);
    const [, wheel, mark] = frame.shapes;
    const x = 60 + 120 * t;
    near(wheel.x, x);
    near(wheel.y, 180);
    near(mark.x, x + 15 * Math.sin(6 * t));
    near(mark.y, 180 - 15 * Math.cos(6 * t));
  }
});

test('radius edit recomputes contact, bounds, rotation and the track endpoints', () => {
  const scene = compile(wheelSource);
  assert.equal(scene.revision, 0);
  assert.equal(scene.applyPatch('set wheel.r = 40', 0), scene);
  assert.equal(scene.revision, 1);
  for (const t of [0, 1, 2, 4]) {
    const [, wheel, mark] = scene.frame(t).shapes;
    const x = 80 + 110 * t;
    near(wheel.x, x);
    near(wheel.y + wheel.r, 200);
    near(mark.x, x + 30 * Math.sin(110 * t / 40));
    near(mark.y, 160 - 30 * Math.cos(110 * t / 40));
  }
  const last = wheelAt(scene, 4);
  near(last.x + last.r, 560);
});

test('rejected edit reports conflicting bounds and retains the accepted revision', () => {
  const scene = compile(wheelSource);
  scene.applyPatch('set wheel.r = 40', 0);
  const before = scene.frame(2);
  assert.throws(() => scene.applyPatch('set wheel.fill = #00AA00\nset wheel.r = 60', 1), error => {
    assert.equal(error.code, 'E_REQUIRE');
    assert.equal(error.time, 2);
    for (const detail of ['wheel', 'post', '240', '360', '255', '345']) {
      assert.ok(error.message.includes(detail), `missing ${detail} in diagnostic: ${error.message}`);
    }
    return true;
  });
  assert.equal(scene.revision, 1);
  assert.deepEqual(scene.frame(2), before);
});

test('edits reject stale revisions, duplicate writes and computed targets', () => {
  const scene = compile(wheelSource);
  scene.applyPatch('set wheel.r = 40', 0);
  for (const [commands, revision] of [
    ['set wheel.r = 10', 0],
    ['set wheel.r = 15\nset wheel.r = 10', 1],
    ['set wheel.x = 12', 1],
    ['set wheel.y = 25', 1],
    ['set wheel.left = 25', 1],
  ]) {
    assert.throws(() => scene.applyPatch(commands, revision));
    assert.equal(scene.revision, 1);
    assert.equal(wheelAt(scene, 0).r, 40);
  }
});

test('forward references, expression precedence, named events and held track endpoints', () => {
  const scene = compile(header + [
    'track dot.x = first:basis -> last:basis+8',
    'bind dot.y = -(dot.x-1)*2 + cos(0) + 32/4/2',
    'circle dot fill=#1256AB',
    'bind dot.r = 2',
    'let basis = 16/4/2 + 3*2',
    'event last = first+2',
    'event first = 1',
  ].join('\n'));
  for (const [t, x] of [[0, 8], [1, 8], [1.5, 10], [3, 16], [4, 16]]) {
    const [dot] = scene.frame(t).shapes;
    near(dot.x, x);
    near(dot.y, -(x - 1) * 2 + 5);
  }
  for (const t of [-1, 4.1, NaN, Infinity]) assert.throws(() => scene.frame(t));
});

test('dynamic geometry is checked at the requested intermediate time', () => {
  const scene = compile(header + [
    'circle dot fill=#112233',
    'track dot.x = 0:-2 -> 4:2',
    'bind dot.r = dot.x*dot.x',
  ].join('\n'));
  near(scene.frame(0).shapes[0].r, 4);
  assert.throws(() => scene.frame(2), error => {
    assert.equal(error.time, 2);
    return true;
  });
  near(scene.frame(3).shapes[0].r, 1);
});

test('fractional coordinates, duration zero, source comments and default properties', () => {
  const source = '\uFEFF// static scene\r\nnsl 0.1\r\nscene 20 20 duration 0 fps 24 bg #FFFFFF\r\n' +
    'circle dot x=10.25 y=7.5 r=2 fill=#123456 // preserve fractions\r\n' +
    'rect block w=4 h=5 fill=#FF0000';
  const scene = compile(source);
  const [dot, block] = scene.frame(0).shapes;
  assert.deepEqual([dot.x, dot.y, block.x, block.y], [10.25, 7.5, 0, 0]);
  scene.applyPatch('set block.x = -1.75', 0);
  near(scene.frame(0).shapes[1].x, -1.75);
});

test('multiple closed subpaths and literal geometry edits', () => {
  const scene = compile(header +
    'path sail d="M 0 0 L 4 0 C 4 2 2 4 0 4 Z M 1 1 L 2 1 L 1 2 Z" fill=#135724 x=1.5');
  scene.applyPatch('set sail.d = "M 0 0 L 8 0 L 0 8 Z"\nset sail.fill = #AA1155', 0);
  const [sail] = scene.frame(0).shapes;
  assert.equal(sail.d, 'M 0 0 L 8 0 L 0 8 Z');
  assert.equal(sail.fill.toUpperCase(), '#AA1155');
  near(sail.x, 1.5);
  assert.throws(() => scene.applyPatch('set sail.d = "M 0 0 Z"', 1));
  assert.equal(scene.revision, 1);
});

test('covered accepts touching bounds and requires a later occluder', () => {
  const inside = 'circle dot r=2 x=2 y=2 fill=#112233';
  const outside = 'rect cover w=4 h=4 fill=#000000';
  const requirement = 'require covered(dot,cover) at 4';
  compile(header + [inside, outside, requirement].join('\n'));
  assert.throws(() => compile(header + [outside, inside, requirement].join('\n')));
});

test('decimal tangency survives floating-point rounding in coverage checks', () => {
  const scene = compile(header + [
    'circle disc r=0.1 x=0.2 y=0.1 fill=#112233',
    'rect cover w=0.3 h=0.2 fill=#333333',
    'require covered(disc,cover) at 0',
  ].join('\n'));
  assert.throws(() => scene.applyPatch('set cover.w = 0.29999', 0), { code: 'E_REQUIRE' });
});

const invalidScenes = {
  'cycle through a derived bound': 'circle dot r=2 fill=#112233\nbind dot.y = dot.bottom',
  'unknown reference': 'let a = missing',
  'duplicate property source': 'circle dot r=2 fill=#112233\nbind dot.r = 3',
  'duplicate object id': 'circle dot r=2 fill=#112233\nlet dot = 2',
  'missing required radius': 'circle dot fill=#112233',
  'property of the wrong shape type': 'rect box w=1 h=1 fill=#112233\nlet a = box.r',
  'arithmetic with color': 'circle dot r=2 fill=#112233\nlet a = dot.fill+1',
  'division by zero': 'circle dot fill=#112233\nbind dot.r = 1/0',
  'event depends indirectly on a track': 'circle dot r=2 fill=#112233\ntrack dot.x = 0:0 -> 4:4\nlet a = dot.left\nevent midpoint = a',
  'key value depends on another track': 'circle dot r=2 fill=#112233\ntrack dot.x = 0:1 -> 4:4\ntrack dot.y = 0:dot.x -> 4:0',
  'repeated key time': 'circle dot r=2 fill=#112233\ntrack dot.x = 0:1 -> 0:2',
  'key after scene end': 'circle dot r=2 fill=#112233\ntrack dot.x = 0:1 -> 5:2',
  'open path': 'path sail d="M 0 0 L 1 1" fill=#112233',
  'missing curve coordinates': 'path sail d="M 0 0 C 1 1 2 2 3 Z" fill=#112233',
};
for (const [reason, source] of Object.entries(invalidScenes)) {
  test(`compiler rejects ${reason}`, () => {
    assert.throws(() => compile(header + source), error => {
      assert.equal(typeof error.code, 'string', error.message);
      assert.ok(Number.isInteger(error.line) && error.line > 0, error.message);
      return true;
    });
  });
}
