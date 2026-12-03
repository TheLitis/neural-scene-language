import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compile } from '../src/compiler.mjs';
import { exportScene, frameTimes } from '../src/export.mjs';
import { compareSvg, renderSvg } from '../src/render.mjs';

const source = readFileSync(new URL('../examples/wheel.nsl', import.meta.url));

function pixels(frame) {
  const image = new Resvg(renderSvg(frame), { font: { loadSystemFonts: false } }).render();
  const data = image.pixels;
  return (x, y) => data.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 3).toString('hex');
}

test('wheel paint, foreground coverage and rounded contour reach the correct pixels', () => {
  const scene = compile(source);
  for (const [radius, x, y] of [[20, 60, 180], [40, 80, 160]]) {
    if (radius === 40) scene.applyPatch('set wheel.r = 40', 0);
    const start = pixels(scene.frame(0));
    assert.equal(start(x, y), 'ca482d');
    assert.equal(start(x, y - 0.75 * radius), 'ffffff');
    assert.equal(start(x - radius, y - radius), 'f5f1e8');
    assert.equal(start(x, 200), '745642');
    assert.equal(pixels(scene.frame(2))(300, y), '33495c');
    assert.equal(pixels(scene.frame(4))(558, y), 'ca482d');
  }
});

test('renderer paints translated closed cubic path', () => {
  const scene = compile('nsl 0.1\nscene 40 30 duration 0 fps 24 bg #FFFFFF\n' +
    'path sail d="M 0 0 L 12 0 C 12 4 10 10 0 12 Z" x=8 y=5 fill=#31547C');
  const pixel = pixels(scene.frame(0));
  assert.equal(pixel(10, 7), '31547c');
  assert.equal(pixel(2, 2), 'ffffff');
});

test('a moving segment and its glow share coordinates through components and rendering', () => {
  const scene = compile(`nsl 0.1
scene 80 50 duration 2 fps 24 bg #000000
component fixture(radius)
segment wire x=5 y=25 w=2 fill=#808080
track wire.x2 = 0:20 -> 2:60
bind wire.y2 = wire.y
glow halo r=@radius fill=#FFFFFF
bind halo.x = wire.x2
bind halo.y = wire.y2
end
use fixture as part(8)
rect post x=30 y=12 w=20 h=26 fill=#393939
require covered(part_halo,post) at 1`, { exact: true });
  const first = scene.frame(0);
  const covered = scene.frame(1);
  assert.equal(covered.shapes[0].x2, 40);
  assert.equal(covered.shapes[1].x, 40);
  assert.equal(pixels(first)(8, 25), '808080');
  assert.equal(pixels(first)(20, 15), '000000');
  assert.ok(pixels(first)(20, 24) > pixels(first)(20, 20));
  assert.ok(pixels(first)(20, 20) > '000000');
  assert.equal(pixels(covered)(40, 25), '393939');
  assert.throws(() => scene.applyPatch('set part_halo.r = 11', 0), { code: 'E_REQUIRE' });
  const comparison = compareSvg(first, covered);
  assert.match(comparison, /fill="url\(#panel0-part_halo-gradient\)"/);
  assert.match(comparison, /fill="url\(#panel1-part_halo-gradient\)"/);
});

test('frame sampling excludes the endpoint and supports still and partial final frames', () => {
  assert.deepEqual([...frameTimes(0, 30)], [0]);
  assert.deepEqual([...frameTimes(0.25, 10)], [0, 0.1, 0.2]);
  const times = [...frameTimes(4, 30)];
  assert.equal(times.length, 120);
  assert.equal(times.at(-1), 119 / 30);
});

test('failed intermediate frame preserves existing export and cleans up staging', t => {
  const dir = mkdtempSync(join(tmpdir(), 'nsl-export-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'wheel.gif');
  writeFileSync(out, 'previous export');
  const scene = compile('nsl 0.1\nscene 8 8 duration 2 fps 1 bg #FFFFFF\n' +
    'circle dot fill=#000000\ntrack dot.x = 0:-1 -> 2:1\nbind dot.r = dot.x*dot.x');
  assert.throws(() => exportScene(out, scene, time => renderSvg(scene.frame(time))), { code: 'E_DOMAIN' });
  assert.equal(readFileSync(out, 'utf8'), 'previous export');
  assert.deepEqual(readdirSync(dir), ['wheel.gif']);
});
