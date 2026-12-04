import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));

test('project review publishes a framed visual brief and a local patch produces the next review', t => {
  const temp = realpathSync(tmpdir());
  const directory = mkdtempSync(join(temp, 'nsl-review-cli-'));
  t.after(() => {
    const target = realpathSync(directory);
    assert.equal(dirname(target), temp);
    assert.match(basename(target), /^nsl-review-cli-/);
    rmSync(target, { recursive: true });
  });

  function run(...args) {
    const result = spawnSync(process.execPath, [cli, 'project', ...args], { encoding: 'utf8' });
    assert.ifError(result.error);
    return result;
  }
  function succeed(...args) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
  }

  const source = join(directory, 'source.json');
  const project = join(directory, 'project.json');
  const preview = join(directory, 'preview.png');
  const first = join(directory, 'first');
  const next = join(directory, 'next');
  const invalid = join(directory, 'invalid');
  const patch = join(directory, 'patch.json');
  writeFileSync(source, JSON.stringify({
    width: 48, height: 32, fps: 24, duration: 1, events: {},
    assets: { drawing: { layers: [{ id: 'mug', shapes: [
      { type: 'rect', x: 8, y: 8, width: 20, height: 12, fill: '#f0d7b5', stroke: '#5d4a39', strokeWidth: 2 },
    ] }] } },
    actors: [{ id: 'prop', asset: 'drawing' }],
    shots: [{ id: 'wide', start: 0 }],
  }));
  const review = ['--time', '0.5', '--crop', '8,6,16,14', '--layer', 'prop.mug'];
  succeed('init', source, project);
  const accepted = readFileSync(project);
  succeed('preview', project, preview, '--time', '0.5');
  succeed('review', project, first, ...review);
  const frame = readFileSync(join(first, 'frame.png'));
  const crop = readFileSync(join(first, 'crop.png'));
  const firstManifest = JSON.parse(readFileSync(join(first, 'manifest.json'), 'utf8'));
  assert.deepEqual(frame, readFileSync(preview));
  assert.deepEqual([crop.readUInt32BE(16), crop.readUInt32BE(20)], [16, 14]);
  assert.equal(firstManifest.revision, 0);
  assert.equal(firstManifest.time, 0.5);
  assert.ok(firstManifest.images.includes('layer.png'));
  assert.deepEqual(readFileSync(project), accepted);
  assert.notEqual(run('review', project, first, ...review).status, 0);
  assert.deepEqual(readFileSync(join(first, 'frame.png')), frame);
  assert.notEqual(run('review', project, invalid, '--crop', '0,0,49,32').status, 0);
  assert.ok(!existsSync(invalid));

  writeFileSync(patch, JSON.stringify({ revision: 0, ops: [{
    op: 'insertShape', id: 'drawing', layer: 'mug', index: 1,
    value: { type: 'ellipse', cx: 16, cy: 12, rx: 5, ry: 2, fill: '#a66e52' },
  }] }));
  succeed('apply', project, patch);
  succeed('review', project, next, ...review);
  const nextManifest = JSON.parse(readFileSync(join(next, 'manifest.json'), 'utf8'));
  assert.equal(nextManifest.revision, 1);
  assert.notDeepEqual(readFileSync(join(next, 'crop.png')), crop);
  assert.notEqual(run('apply', project, patch).status, 0);
  assert.equal(JSON.parse(readFileSync(project, 'utf8')).revision, 1);
});
