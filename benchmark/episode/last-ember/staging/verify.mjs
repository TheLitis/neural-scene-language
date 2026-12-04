import assert from 'node:assert/strict';
import { Resvg } from '@resvg/resvg-js';
import { drawDrawnAsset } from '../../../../src/drawn-art.mjs';

const subjects = {
  hand: ['character', ['hand'], 'grasp'],
  ember: ['ember', ['cinder'], 'point'],
  lantern: ['lantern', ['lid', 'shell', 'ribbing', 'flame'], 'seat'],
};
const read = (scene, time) => {
  const { viewport, drawn } = scene.frame(time);
  return { viewport, actors: Object.fromEntries(drawn) };
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rounded = value => Math.round(value * 1000) / 1000;
const sameViewport = (a, b) => assert.ok(
  Object.keys(a).every(field => Math.abs(a[field] - b[field]) < 1e-8), 'Camera viewport must agree');

function geometry({ actors }) {
  return ['character', 'ember', 'lantern', 'heel'].map(id => {
    const { matrices, anchors: { flameCenter, ...anchors }, drawings } = actors[id];
    return { anchors, drawings, matrices: [...matrices].map(([layer, { opacity, ...matrix }]) => [layer, matrix]) };
  });
}

function layerMask({ actors }, [actor, layers, anchor]) {
  const pose = actors[actor];
  const selected = pose.compiled.layers.filter(layer => layers.includes(layer.id));
  assert.equal(selected.length, layers.length);
  const point = pose.anchors[anchor];
  const width = 384;
  const height = 272;
  const x = Math.floor(point.x) - width / 2;
  const y = Math.floor(point.y) - height / 2;
  const body = drawDrawnAsset({ ...pose, compiled: { ...pose.compiled, layers: selected } },
    'silhouette', { x, y, width, height });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
    `viewBox="${x} ${y} ${width} ${height}">${body}</svg>`;
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  let occupied = 0;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (pixels[(row * width + col) * 4 + 3] < 16) continue;
      occupied++;
      left = Math.min(left, col);
      right = Math.max(right, col);
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
    }
  }
  assert.ok(occupied > 0, `Expected visible ${actor} ink in the mask`);
  assert.ok(left > 0 && right < width - 1 && top > 0 && bottom < height - 1,
    `The ${actor} mask must fit the measurement canvas`);
  return { x, y, width, height, pixels, occupied, bounds: [left + x, top + y, right + x + 1, bottom + y + 1] };
}

function contacts(scene, frames) {
  const { events, points } = scene.inspect();
  const { release, brace, shelter } = events;
  const hand = time => read(scene, time).actors.character.drawings.hand;
  assert.equal(hand(release - 1 / scene.fps), 'closed');
  assert.equal(hand(release), 'open');
  let boot = 0;
  let grasp = 0;
  for (const [index, { actors: { character, ember } }] of frames.entries()) {
    const time = index / scene.fps;
    if (time >= brace) boot = Math.max(boot, distance(character.anchors.boot, points.footing));
    if (time >= shelter && time < release) grasp = Math.max(grasp, distance(character.anchors.grasp, ember.anchors.point));
  }
  const landingFrame = frames[(release + 0.5) * scene.fps].actors;
  const landing = distance(landingFrame.ember.anchors.point, landingFrame.lantern.anchors.seat);
  const drop = frames[(release + 0.25) * scene.fps].actors;
  const separation = distance(drop.ember.anchors.point, drop.character.anchors.grasp);
  assert.ok(Math.max(boot, grasp, landing) < 0.25);
  assert.ok(separation > 20);
  return { release, releaseFrame: release * scene.fps, boot, grasp, landing, midDropHandSeparation: separation };
}

function aperture(scene, frames) {
  const { release } = scene.inspect().events;
  const measured = [];
  for (const time of [2.875, release - 1 / 24, release, release + 0.25, release + 0.5, release + 0.75]) {
    const frame = frames[Math.round(time * scene.fps)];
    const { x, y, width } = frame.viewport;
    const height = width * scene.height / scene.width;
    const scale = scene.width / width;
    const margins = Object.fromEntries(Object.entries(subjects)
      .filter(([name]) => name !== 'ember' || time <= release + 0.5)
      .map(([name, subject]) => {
        const { bounds: [left, top, right, bottom], occupied } = layerMask(frame, subject);
        const edges = [left - x, top - y, x + width - right, y + height - bottom];
        const minMarginPx = rounded(Math.min(...edges) * scale);
        assert.ok(minMarginPx >= 12, `${name} too close to the camera edge at ${time}s (${minMarginPx}px)`);
        return [name, { minMarginPx, projectedInkAreaPx: Math.round(occupied * scale ** 2) }];
      }));
    measured.push({ time, margins });
  }
  return measured;
}

function ignition(scene) {
  for (let frame = 0; frame < scene.duration * scene.fps; frame++) {
    const roof = scene.frame(frame / scene.fps).lighting.get('roof')?.get('surface');
    const bounce = roof?.find(light => light.id === 'roofBounce');
    if (bounce) {
      assert.equal(bounce.shadows.length, 1, 'The lantern rim must occlude the first visible roof bounce');
      return { frame, strength: rounded(bounce.strength) };
    }
  }
  assert.fail('Expected a lantern bounce on the roof');
}

export function verifyStaging(scenes, edited) {
  const frames = [...scenes, edited].map(scene => {
    assert.deepEqual([scene.width, scene.height, scene.fps, scene.duration], [1280, 720, 24, 6]);
    return Array.from({ length: 145 }, (_, index) => read(scene, index / scene.fps));
  });
  for (const [index, frame] of frames[0].entries()) {
    const reference = geometry(frame);
    for (const variant of frames.slice(1, 4)) assert.deepEqual(geometry(variant[index]), reference);
    sameViewport(frames[2][index].viewport, frame.viewport);
    sameViewport(frames[3][index].viewport, frames[1][index].viewport);
    sameViewport(frames[4][index].viewport, frames[3][index].viewport);
    if (index <= 30) sameViewport(frames[3][index].viewport, frames[3][0].viewport);
    if (index / 24 >= 2.85) sameViewport(frames[3][index].viewport, frames[3].at(-1).viewport);
  }
  assert.ok(frames[3].at(-1).viewport.width < frames[3][0].viewport.width);
  const ignitionBefore = ignition(scenes[3]);
  const ignitionAfter = ignition(edited);
  assert.equal(ignitionAfter.frame - ignitionBefore.frame, 15);
  assert.equal(ignitionAfter.strength, ignitionBefore.strength);
  return {
    poseGeometryIdenticalAt145FrameTimes: true,
    cameraIdenticalAt145FrameTimesAfterRetime: true,
    finalCameraViewport: frames[3].at(-1).viewport,
    contacts: [...scenes, edited].map((scene, index) => contacts(scene, frames[index])),
    aperture: { before: aperture(scenes[3], frames[3]), after: aperture(edited, frames[4]) },
    roofBounce: { before: ignitionBefore, after: ignitionAfter, lanternRimOcclusion: true },
    measurementLimits: 'Aperture measures rasterized hand, solid cinder and lantern hardware/flame over six sampled frames per edit. Isolated ink bounds measure framing, not occlusion. Pixel samples measure local tone and rendered differences, not preference or comprehension.',
  };
}

function channelSummary(raw, scene, viewport, mask) {
  const zoom = scene.width / viewport.width;
  const [left, top, right, bottom] = mask.bounds;
  let inside = 0;
  let outside = 0;
  let insideCount = 0;
  let outsideCount = 0;
  for (let y = top - 4; y < bottom + 4; y++) {
    for (let x = left - 4; x < right + 4; x++) {
      const sampleX = Math.floor((x + 0.5 - viewport.x) * zoom);
      const sampleY = Math.floor((y + 0.5 - viewport.y) * zoom);
      assert.ok(sampleX >= 0 && sampleY >= 0 && sampleX < scene.width && sampleY < scene.height);
      const offset = (sampleY * scene.width + sampleX) * 3;
      const luma = raw[offset] * 0.2126 + raw[offset + 1] * 0.7152 + raw[offset + 2] * 0.0722;
      const alpha = mask.pixels[((y - mask.y) * mask.width + x - mask.x) * 4 + 3];
      if (alpha >= 128) {
        inside += luma;
        insideCount++;
      } else if (alpha === 0) {
        outside += luma;
        outsideCount++;
      }
    }
  }
  assert.ok(insideCount && outsideCount);
  return { insideLuma: rounded(inside / insideCount), localLumaSeparation: rounded(inside / insideCount - outside / outsideCount) };
}

export function measurePixels(scenes, decode) {
  return [2.875, 3.5, 3.917, 4.25].map(sample => {
    const time = Math.round(sample * 24) / 24;
    const rasters = scenes.map((_, index) => decode(index, time));
    assert.ok(rasters.every(raw => raw.length === 1280 * 720 * 3));
    const conditions = scenes.map((scene, index) => {
      const frame = read(scene, time);
      return Object.fromEntries(Object.entries(subjects)
        .filter(([name]) => name !== 'ember' || time <= 3.75)
        .map(([name, subject]) => {
          const mask = layerMask(frame, subject);
          return [name, channelSummary(rasters[index], scene, frame.viewport, mask)];
        }));
    });
    const change = (a, b) => {
      let sum = 0;
      for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
      return rounded(sum / a.length);
    };
    const lightingMeanAbsoluteRgb = {
      wide: change(rasters[0], rasters[2]), pushed: change(rasters[1], rasters[3]),
    };
    assert.ok(lightingMeanAbsoluteRgb.wide > 0 && lightingMeanAbsoluteRgb.pushed > 0);
    return { time, conditions, lightingMeanAbsoluteRgb };
  });
}
