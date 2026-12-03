import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compiler.mjs';
import { compileFor } from '../benchmark/calibration/controls.mjs';

const header = 'nsl 0.1\nscene 120 60 duration 1 fps 2 bg #eeeeee\n';
const separation = [
  'rect cart y=5 w=10 h=10 fill=#662211',
  'rect pier x=45 y=40 w=10 h=10 fill=#113366',
  'track cart.x = 0:0 -> .25:30 -> 1:0',
  'require gap(cart,pier) >= 5 from 0 to 1',
].join('\n');

test('a gap patch rejects an interframe key and preserves the accepted scene', () => {
  const scene = compile(header + separation);
  scene.applyPatch('set pier.x = 46', 0);
  const before = scene.frame(.25);
  assert.throws(() => scene.applyPatch('set pier.x = 44', 1), error => {
    assert.equal(error.code, 'E_REQUIRE');
    assert.equal(error.time, .25);
    assert.match(error.message, /gap\(cart,pier\).*pier\.left 44.*cart\.right 40.*5/);
    return true;
  });
  assert.equal(scene.revision, 1);
  assert.deepEqual(scene.frame(.25), before);
});

test('a later operand can introduce the violating breakpoint', () => {
  const source = header + [
    'rect cart y=5 w=10 h=10 fill=#662211',
    'rect pier y=40 w=10 h=10 fill=#113366',
    'track cart.x = 0:10 -> 1:15',
    'track pier.x = 0:45 -> .625:26 -> 1:45',
    'require gap(cart,pier) >= 3 from 0 to 1',
  ].join('\n');
  assert.throws(() => compile(source), {
    code: 'E_REQUIRE', time: .625,
  });
});

test('coverage inspects both ends of a closed interval and interior keys', () => {
  const shapes = [
    'circle cargo y=5 r=2 fill=#662211',
    'rect screen w=10 h=10 fill=#113366',
    'track cargo.x = 0:5 -> .25:12 -> .5:5',
    '',
  ].join('\n');
  compile(header + shapes + 'require covered(cargo,screen) from .5 to 1');
  assert.throws(() => compile(header + shapes + 'require covered(cargo,screen) from .1 to .49'), {
    code: 'E_REQUIRE', time: .25,
  });
  assert.throws(() => compile(header + shapes + 'require covered(cargo,screen) from .05 to .15'), {
    code: 'E_REQUIRE', time: .15,
  });
});

test('affine binds combine keys across tracks and resolve named crossing times', () => {
  const shapes = [
    'rect cart y=5 h=10 fill=#662211',
    'rect pier y=40 w=10 h=10 fill=#113366',
    'rect guide y=40 w=1 h=1 fill=#113366',
    'track guide.x = 0:0 -> 1:20',
    'track cart.w = 0:4 -> .25:8 -> 1:4',
    'track pier.x = 0:30 -> .6:10 -> 1:30',
    'let scale = sin(0) + max(1,2)',
    'let target = guide.x / scale - (2 - (cart.w + 1))',
    'bind cart.x = target',
    'event start = crossing(guide.x, 10)',
    'let to = .3',
    'let from = .25',
    '',
  ].join('\n');
  const source = header + shapes +
    'require gap(cart,pier) >= 1 + from from start + to to 1';
  compile(source);
  assert.throws(() => compile(source.replace('start + to to 1', 'start to 1')), {
    code: 'E_REQUIRE', time: .5,
  });
});

test('unsupported dynamics and invalid interval arguments return typed diagnostics', () => {
  const shapes = [
    'rect cart y=5 w=10 h=10 fill=#662211',
    'rect pier y=40 w=10 h=10 fill=#113366',
    'rect guide y=40 w=1 h=1 fill=#113366',
    'track guide.x = 0:1 -> 1:2',
    'bind pier.x = 60 + guide.x',
    '',
  ].join('\n');
  for (const expression of ['sin(guide.x)', 'max(guide.x,1)', 'guide.x * guide.x', '1 / guide.x']) {
    const source = header + shapes + 'bind cart.x = ' + expression + '\n';
    compile(source + 'require gap(cart,pier) >= 5 from .25 to .25');
    assert.throws(() => compile(source + 'require gap(cart,pier) >= 5 from 0 to 1'), {
      code: 'E_INTERVAL',
    });
  }
  const source = header + shapes + 'bind cart.x = guide.x\n';
  assert.throws(() => compile(source + 'require gap(cart,pier) >= -1 from 0 to 1'), { code: 'E_INTERVAL' });
  assert.throws(() => compile(source + 'require gap(cart,pier) >= 0 from .5 to .25'), { code: 'E_INTERVAL' });
  assert.throws(() => compile(source + 'require gap(cart,pier) >= 0 from 0 to 2'), { code: 'E_TIME' });
  assert.throws(() => compile(source + 'require gap(cart,pier) >= guide.x from 0 to 1'), { code: 'E_CONSTANT' });
  assert.throws(() => compile(source + 'require gap(cart,pier) >= 0 from guide.x to 1'), { code: 'E_CONSTANT' });
});

test('the JavaScript interface uses both interval proofs', () => {
  const script = minimum => `
function build({scene, rect, track, coveredDuring, gap}) {
  scene({width:120,height:60,duration:1,fps:2,bg:"#eeeeee"});
  rect("cart",{y:5,w:10,h:10,fill:"#662211"});
  rect("pier",{x:45,y:40,w:10,h:10,fill:"#113366"});
  rect("screen",{x:29,y:4,w:12,h:12,fill:"#223344"});
  track("cart.x",[[0,0],[.25,30],[1,0]]);
  coveredDuring("cart","screen",.245,.27);
  gap("cart","pier",${minimum},0,1);
}`;
  compileFor('js', script(5));
  assert.throws(() => compileFor('js', script(6)), { code: 'E_REQUIRE', time: .25 });
});
