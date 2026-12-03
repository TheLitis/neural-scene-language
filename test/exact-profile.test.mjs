import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { compile } from '../src/compiler.mjs';
import { frameTimes } from '../src/export.mjs';

const exact = { exact: true };
const header = 'nsl 0.1\nscene 150 40 duration 1 fps 20 bg #FFFFFF\n';
const cancellation = header + `
rect left x=10 y=2 w=10 h=10 fill=#333333
rect right y=2 w=10 h=10 fill=#666666
let base = 10000000000000000
bind right.x = 22 - ((base + 1) - base)
require gap(left,right) >= 2 from 0 to 1`;

const shape = (pose, id) => pose.shapes.find(item => item.id === id);

test('exact interval checks reject the cancellation witness while legacy mode is unchanged', () => {
  const legacy = compile(cancellation);
  assert.equal(shape(legacy.frame(0), 'right').x, 22);
  assert.throws(() => compile(cancellation, exact), (error) => {
    assert.equal(error.code, 'E_REQUIRE');
    assert.equal(String(error.time), '0');
    assert.match(error.message, /gap\(left,right\)/);
    return true;
  });
  const unguarded = cancellation.replace('>= 2', '>= 1');
  assert.equal(shape(compile(unguarded, exact).frameExact(0), 'right').x, '21');
});

test('exact interpolation keeps a constant track and its amplified binding constant', () => {
  const source = header + `
rect guide y=2 w=1 h=1 fill=#333333
rect left y=4 w=1 h=10 fill=#333333
rect right x=3 y=4 w=10 h=10 fill=#666666
track guide.x = 0:100 -> 1:100
bind left.x = (guide.x - 100) * 10000000000
require gap(left,right) >= 2 from 0 to 1`;
  const legacy = compile(source);
  assert.ok(shape(legacy.frame(0.059), 'left').x > 0.000001);
  const scene = compile(source, exact);
  for (const time of [0.059, '0.059', '59/1000']) {
    const pose = scene.frameExact(time);
    assert.equal(pose.time, '59/1000');
    assert.equal(shape(pose, 'left').x, '0');
    assert.equal(shape(scene.frame(time), 'left').x, 0);
  }
});

test('decimal tangency passes exactly and tiny real overlaps cannot hide in tolerance', () => {
  const source = header + `
rect left x=.1 y=2 w=.2 h=1 fill=#333333
rect right x=.3 y=2 w=.2 h=1 fill=#666666
require gap(left,right) >= 0 from 0 to 1`;
  const scene = compile(source, exact);
  assert.equal(shape(scene.frameExact(0), 'left').x, '1/10');
  assert.equal(shape(scene.frameExact(0), 'left').w, '1/5');
  assert.equal(shape(scene.frameExact(0), 'right').x, '3/10');
  const overlap = source.replace('x=.3', 'x=.299999999999999999999999999999');
  assert.doesNotThrow(() => compile(overlap));
  assert.throws(() => compile(overlap, exact), { code: 'E_REQUIRE' });
});

test('derived rational events distinguish close keys and reject fractional-time edits atomically', () => {
  const source = header + `
rect probe y=2 w=1 h=1 fill=#333333
rect left x=0 y=5 w=1 h=1 fill=#333333
rect right y=5 w=1 h=1 fill=#666666
rect marker x=4 y=2 w=1 h=1 fill=#333333
track probe.x = 0:0 -> 1:3
event near = .333333333333333333333333333333
event hit = crossing(probe.x,1)
event open = max(hit, near)
track right.x = near:3 -> open:2 -> 1:3
require gap(left,right) >= 1 from 0 to 1`;
  assert.throws(() => compile(source), { code: 'E_TRACK' });
  const scene = compile(source, exact);
  assert.equal(scene.eventExact('hit'), '1/3');
  assert.equal(scene.eventExact('open'), '1/3');
  assert.equal(scene.eventExact('near'), '333333333333333333333333333333/1000000000000000000000000000000');
  const before = scene.frameExact('1/3');
  assert.equal(shape(before, 'probe').x, '1');
  assert.equal(shape(before, 'right').x, '2');
  assert.equal(shape(scene.frameExact('.333333333333333333333333333333'), 'right').x, '3');
  assert.equal(shape(scene.frameExact(1 / 3), 'right').x, '3');

  assert.throws(() => scene.applyPatch([
    'set marker.x = 5',
    'set left.w = 1.000000000000000000000000000001',
  ].join('\n'), 0), (error) => {
    assert.equal(error.code, 'E_REQUIRE');
    assert.equal(String(error.time), '1/3');
    return true;
  });
  assert.equal(scene.revision, 0);
  assert.deepEqual(scene.frameExact('1/3'), before);
  scene.applyPatch('set marker.x = 5', 0);
  assert.equal(scene.revision, 1);
  assert.equal(shape(scene.frameExact('1/3'), 'marker').x, '5');
});

test('exact checking visits the internal key of an unguarded shape dimension', () => {
  const source = header + `
rect cart y=2 h=1 fill=#333333
track cart.w = 0:1 -> .125:0 -> 1:1`;
  const legacy = compile(source);
  assert.equal(shape(legacy.frame(0), 'cart').w, 1);
  assert.equal(shape(legacy.frame(1), 'cart').w, 1);
  assert.throws(() => compile(source, exact), (error) => {
    assert.equal(error.code, 'E_DOMAIN');
    assert.equal(String(error.time), '1/8');
    return true;
  });
});

test('the exact fragment accepts rational static operations and rejects unsupported dynamics', () => {
  const body = header + `
rect guide y=2 w=1 h=1 fill=#333333
rect mark y=6 w=1 h=1 fill=#666666
track guide.x = 0:0 -> 1:4
`;
  const scene = compile(body + 'bind mark.x = guide.x / 3 + max(sin(0),cos(0))', exact);
  assert.equal(shape(scene.frameExact('1/2'), 'mark').x, '5/3');
  for (const expression of ['guide.x * guide.x', '1 / (guide.x + 1)', 'sin(guide.x)', 'sin(.125)', 'max(guide.x,1)']) {
    const source = body + 'bind mark.x = ' + expression;
    assert.doesNotThrow(() => compile(source));
    assert.throws(() => compile(source, exact), { code: 'E_EXACT' }, expression);
  }
});

test('component and patch literals preserve digits beyond the precision of binary64', () => {
  const source = header + `
component marker(position)
  rect body x=@position y=2 w=1 h=1 fill=#333333
end
use marker as remote (9007199254740993.125)`;
  const scene = compile(source, exact);
  assert.equal(shape(scene.frameExact(0), 'remote_body').x, '72057594037927945/8');
  assert.equal(shape(scene.frame(0), 'remote_body').x, 9007199254740994);
  scene.applyPatch('set remote_body.x = 9007199254740993.25', 0);
  assert.equal(shape(scene.frameExact(0), 'remote_body').x, '36028797018963973/4');
});

test('checking a huge exact value remains valid and preview reports its projection limit', () => {
  const huge = '1' + '0'.repeat(310);
  const source = header + `rect cart x=${huge} y=2 w=1 h=1 fill=#333333`;
  const scene = compile(source, exact);
  assert.equal(shape(scene.frameExact(0), 'cart').x, huge);
  assert.throws(() => scene.frame(0), { code: 'E_NUMBER' });
});

test('the orbital relay keeps its certified revision after an exact interframe failure', () => {
  const source = readFileSync(new URL('../examples/orbital-relay.nsl', import.meta.url), 'utf8');
  const scene = compile(source, exact);
  scene.applyPatch([
    'set hangar.x = 497',
    'set releaseGate.x = 609',
    'set lead_hull.w = 72',
  ].join('\n'), 0);
  const time = '485/108';
  const before = scene.frameExact(time);
  assert.equal(shape(before, 'lead_hull').x, '511');
  assert.throws(() => scene.applyPatch('set releaseGate.x = 162', 1), error => {
    assert.equal(error.code, 'E_REQUIRE');
    assert.equal(String(error.time), time);
    assert.match(error.message, /273337\/540/);
    return true;
  });
  assert.equal(scene.revision, 1);
  assert.deepEqual(scene.frameExact(time), before);
});

test('exact export schedules samples by rational duration, including below the float resolution', () => {
  const clip = duration => compile([
    'nsl 0.1',
    `scene 12 12 duration ${duration} fps 2 bg #FFFFFF`,
    'rect cart y=2 w=1 h=1 fill=#333333',
  ].join('\n'), exact);
  const later = clip('.500000000000000000000000000001');
  const ending = clip('.5');
  const sample = scene => [...frameTimes(scene.duration, scene.fps, scene.durationExact)]
    .map(time => scene.frameExact(time).time);
  assert.equal(later.duration, ending.duration);
  assert.deepEqual(sample(later), ['0', '1/2']);
  assert.deepEqual(sample(ending), ['0']);
});

test('CLI check selects the exact profile through the usual entry point', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nsl-exact-check-'));
  try {
    const file = join(directory, 'scene.nsl');
    writeFileSync(file, cancellation, 'utf8');
    const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));
    const check = (...args) => spawnSync(process.execPath, [cli, 'check', file, ...args], { encoding: 'utf8' });
    const ordinary = check();
    assert.equal(ordinary.status, 0, ordinary.stderr);
    const strict = check('--exact');
    assert.notEqual(strict.status, 0);
    assert.match(strict.stderr, /E_REQUIRE/);
    writeFileSync(file, cancellation.replace('>= 2', '>= 1'), 'utf8');
    const valid = check('--exact');
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /OK/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('CLI still render accepts a rational time in exact mode', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nsl-exact-render-'));
  try {
    const file = join(directory, 'scene.nsl');
    const output = join(directory, 'frame.svg');
    writeFileSync(file, header + 'rect cart y=2 w=1 h=1 fill=#333333\ntrack cart.x = 0:0 -> 1:3', 'utf8');
    const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [cli, 'render', file, output, '--exact', '--time', '1/3'], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(output, 'utf8'), /id="cart"[^>]+x="1"/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
