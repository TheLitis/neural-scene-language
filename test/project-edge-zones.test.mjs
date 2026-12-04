import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';

const rect = (x, y, width, height) => ({ type: 'rect', x, y, width, height });
const zone = { id: 'lost', mask: rect(10, 2, 27, 46), radius: 2, feather: 2 };

function fixture() {
  return {
    width: 80, height: 50, fps: 12, duration: 1.5, events: { move: 1 }, background: '#000000',
    assets: { shape: {
      anchors: { edge: { layer: 'paper', x: 18, y: 25 } },
      layers: [{ id: 'paper', shapes: [{ ...rect(17, 12, 41, 24), fill: '#f0dac8' }],
        clip: rect(20, 10, 40, 30), edgeZones: [zone] }],
    } },
    actors: [{ id: 'actor', asset: 'shape', path: [
      { at: 0, x: 0, y: 0 }, { at: 'move', x: 8, y: 0 },
    ] }],
    shots: [{ id: 'wide', start: 0 }],
  };
}

function raster(scene, time) {
  const image = new Resvg(scene.svgFrame(scene.frame(time), 'edge', { actor: 'actor', background: false })).render();
  return {
    png: image.asPng(),
    alpha: (x, y) => image.pixels[(y * image.width + x) * 4 + 3],
  };
}

test('one local edge loses its hard contour while the opposite edge stays sharp', () => {
  const source = fixture();
  const scene = compileProject(source);
  const start = raster(scene, 0);
  assert.ok(start.alpha(18, 25) > 24 && start.alpha(18, 25) < 120);
  assert.ok(start.alpha(20, 25) < 230);
  assert.equal(start.alpha(39, 25), 255);
  assert.equal(start.alpha(57, 25), 255);
  assert.equal(start.alpha(58, 25), 0);

  const moved = raster(scene, 1);
  assert.equal(moved.alpha(26, 25), start.alpha(18, 25));
  assert.equal(moved.alpha(66, 25), 0);
  const review = renderProjectReview(scene, { time: 1, layer: 'actor.paper' });
  assert.deepEqual(review.images['layer.png'], moved.png);
  assert.deepEqual(review.view.layer.edgeZones, [{ id: 'lost', radius: 2, feather: 2 }]);

  const later = patchProject({ revision: 0, project: source }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'move', value: 1.25 }],
  });
  assert.deepEqual(raster(later.scene, 1.25).png, moved.png);
});

test('the visibility raster checks the softened edge and rejects a removed treatment atomically', () => {
  const project = fixture();
  project.visibility = [{ id: 'fadedInk', target: 'actor.edge', start: 0, minInk: 0.1 }];
  const result = compileProject(project).inspect().visibility[0];
  assert.ok(result.minInk >= 0.1 && result.minInk < 0.5);
  const asset = structuredClone(project.assets.shape);
  delete asset.layers[0].edgeZones;
  assert.throws(() => patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setAsset', id: 'shape', value: asset }],
  }), /target ink/);
  assert.deepEqual(project.assets.shape.layers[0].edgeZones, [zone]);
});

test('a clipped softened layer exits the camera without leaving a raster mark', () => {
  const project = fixture();
  project.actors[0].path[1].x = 160;
  const frame = raster(compileProject(project), 1);
  const { pixels } = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50">
    <image width="80" height="50" href="data:image/png;base64,${frame.png.toString('base64')}"/>
  </svg>`).render();
  assert.ok(pixels.every(channel => channel === 0));
});

test('invalid edge masks and blur settings fail compilation', () => {
  for (const invalid of [
    { ...zone, radius: 0 }, { ...zone, feather: -1 }, { ...zone, mask: { type: 'rect', width: Infinity, height: 3 } },
  ]) {
    const source = fixture();
    source.assets.shape.layers[0].edgeZones = [invalid];
    assert.throws(() => compileProject(source), /edgeZones/);
  }
});
