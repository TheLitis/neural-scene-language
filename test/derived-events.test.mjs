import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';
import { compileFor } from '../benchmark/calibration/controls.mjs';

const header = 'nsl 0.1\nscene 120 60 duration 12 fps 24 bg #eeeeee\n';
const bodies = 'circle probe y=20 r=2 fill=#662211\nrect gate x=19 w=3 h=60 fill=#113366\n';
const source = header + bodies + [
  'rect lamp y=40 w=6 h=3 fill=#00aa55',
  'event hit = crossing(probe.x, gate.x + 1)',
  'track probe.x = 2:0 -> 6:40 -> 8:40 -> 10:0',
  'track lamp.x = hit:0 -> hit + 1:20',
].join('\n');

const property = (scene, time, id, prop) =>
  scene.frame(time).shapes.find(shape => shape.id === id)[prop];

test('crossing drives another track and re-computes atomically after a threshold edit', () => {
  const scene = compile(source);
  assert.equal(property(scene, 4.5, 'lamp', 'x'), 10);
  scene.applyPatch('set gate.x = 29', 0);
  assert.equal(property(scene, 4.5, 'lamp', 'x'), 0);
  assert.equal(property(scene, 5.5, 'lamp', 'x'), 10);
  assert.throws(() => scene.applyPatch('set gate.x = 49', 1), { code: 'E_EVENT' });
  assert.equal(scene.revision, 1);
  assert.equal(property(scene, 5.5, 'lamp', 'x'), 10);
});

test('first reach includes time zero, both directions, key contacts and plateaus', () => {
  const motion = 'track probe.x = 2:30 -> 4:10 -> 6:10 -> 8:30 -> 9:0\n';
  function eventAt(level) {
    const scene = compile(header + bodies + motion +
      'event sooner = crossing(probe.x, ' + level + ')\n' +
      'bind gate.y = sooner');
    return property(scene, 0, 'gate', 'y');
  }
  assert.equal(eventAt(30), 0);
  assert.equal(eventAt(20), 3);
  assert.equal(eventAt(10), 4);
  assert.equal(eventAt(0), 9);
  const ascent = compile(header + bodies +
    'track probe.x = 1:0 -> 5:32\n' +
    'event sooner = crossing(probe.x, 16)\n' +
    'bind gate.y = sooner');
  assert.equal(property(ascent, 0, 'gate', 'y'), 3);
});

test('crossing rejects missing, non-direct, dynamic-threshold and cyclic events', () => {
  const track = 'track probe.x = 0:0 -> 12:40\n';
  const diagnostics = [
    [track + 'event hit = crossing(probe.x, 41)', 'E_EVENT'],
    ['event hit = crossing(probe.x, 0)', 'E_TYPE'],
    [track + 'bind gate.y = probe.x\n' + 'event hit = crossing(gate.y, 0)', 'E_TYPE'],
    [track + 'event hit = crossing(probe.x, probe.x + 1)', 'E_CONSTANT'],
    ['event hit = crossing(probe.x, 1)\ntrack probe.x = hit:0 -> 10:2', 'E_CYCLE'],
    [track + 'event hit = crossing(unknown.x, 4)', 'E_REF'],
    [track + 'event hit = crossing(probe.x, 4) + 1', 'E_SYNTAX'],
    [track + 'let hit = crossing(probe.x, 4)', 'E_SYNTAX'],
  ];
  for (const [body, code] of diagnostics)
    assert.throws(() => compile(header + bodies + body), { code }, body);
});

test('extrema compose with derived times, arithmetic and existing identifiers', () => {
  const scene = compile(header + bodies + [
    'let crossing = 3',
    'let min = 5',
    'let max = 9',
    'event opens = max(crossing, min(min, max - 1))',
    'event closes = min(9, max(opens + 2, sin(0)))',
    'track probe.x = opens:1 -> closes:5',
    'bind gate.y = max(probe.x * 2, crossing)',
  ].join('\n'));
  assert.equal(property(scene, 5, 'probe', 'x'), 1);
  assert.equal(property(scene, 6, 'gate', 'y'), 6);
  assert.equal(property(scene, 7, 'probe', 'x'), 5);

  for (const call of ['min(1)', 'max(1,2,3)', 'min(,2)'])
    assert.throws(() => compile(header + bodies + 'event bad = ' + call), { code: 'E_SYNTAX' });
});

test('the JavaScript interface uses the same crossing and extrema semantics', () => {
  const js = [
    'function build({scene, rect, circle, event, track}) {',
    '  scene({width:120,height:60,duration:12,fps:24,bg:"#eeeeee"});',
    '  circle("probe",{y:20,r:2,fill:"#662211"});',
    '  rect("gate",{x:19,y:0,w:3,h:60,fill:"#113366"});',
    '  rect("lamp",{y:40,w:6,h:3,fill:"#00aa55"});',
    '  event("hit","crossing(probe.x, max(gate.x + 1, 0))");',
    '  track("probe.x",[[2,0],[6,40],[8,40],[10,0]]);',
    '  track("lamp.x",[["hit",0],["min(hit + 1, 12)",20]]);',
    '}',
  ].join('\n');
  const jsScene = compileFor('js', js);
  const nslScene = compileFor('nsl', source);
  for (const scene of [jsScene, nslScene]) scene.applyPatch('set gate.x = 29', 0);
  for (const time of [0, 4.75, 5.5, 6, 12])
    assert.deepEqual(jsScene.frame(time), nslScene.frame(time));
});
