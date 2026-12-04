import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../../../../src/project.mjs';
import { drawDrawnAsset } from '../../../../src/drawn-art.mjs';
import { compileBrushPath } from '../../../../src/drawing-brush.mjs';
import { makeStaging } from '../staging/film.mjs';
import { makeDrawnRelease } from './film.mjs';

const release = 3.25;
const movedRelease = 3.875;
const armLayers = ['nearArm', 'forearm', 'hand'];
const faceLayers = ['eyes', 'brow', 'mouth'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rounded = value => Math.round(value * 1000) / 1000;

export function buildComparison() {
  const previous = makeStaging({ camera: true, lighting: true });
  const current = { revision: 0, project: makeDrawnRelease() };
  const edit = (state, value) => patchProject(state, {
    revision: state.revision,
    ops: [{ op: 'setEvent', id: 'release', value }],
  });
  const original = structuredClone(current);
  const accepted = edit(current, movedRelease);
  const expected = { ...original.project, events: { ...original.project.events, release: movedRelease } };
  assert.deepEqual({ revision: accepted.revision, project: accepted.project }, { revision: 1, project: expected });
  const acceptedSnapshot = structuredClone({ revision: accepted.revision, project: accepted.project });
  let rejected;
  assert.throws(() => edit(accepted, 5), error => {
    rejected = error.message;
    return error instanceof RangeError && /end must follow release by at least 1\.25s/.test(rejected);
  });
  assert.deepEqual(current, original);
  assert.deepEqual({ revision: accepted.revision, project: accepted.project }, acceptedSnapshot);
  assert.equal(accepted.scene.inspect().events.release, movedRelease);
  return {
    previous,
    current: current.project,
    scenes: [compileProject(previous), compileProject(current.project), accepted.scene],
    retime: { from: release, to: movedRelease, changedField: 'events.release', acceptedRevision: accepted.revision,
      rejectedRelease: 5, rejected, acceptedStatePreserved: true },
  };
}

function trackContacts(scene, frames, handDrawings) {
  const { events, points } = scene.inspect();
  const releaseFrame = Math.round(events.release * scene.fps);
  const at = index => Object.fromEntries(frames[index].drawn);
  assert.equal(at(releaseFrame - 1).character.drawings.hand, handDrawings[0]);
  assert.equal(at(releaseFrame).character.drawings.hand, handDrawings[1]);
  let maxBoot = 0;
  let maxGrasp = 0;
  for (let frame = events.shelter * scene.fps; frame < frames.length; frame++) {
    const { character, ember } = at(frame);
    if (frame >= events.brace * scene.fps) maxBoot = Math.max(maxBoot, distance(character.anchors.boot, points.footing));
    if (frame < releaseFrame) maxGrasp = Math.max(maxGrasp, distance(character.anchors.grasp, ember.anchors.point));
  }
  const landed = at(releaseFrame + 12);
  const landing = distance(landed.ember.anchors.point, landed.lantern.anchors.seat);
  const midDrop = at(releaseFrame + 6);
  const separation = distance(midDrop.ember.anchors.point, midDrop.character.anchors.grasp);
  assert.ok(Math.max(maxBoot, maxGrasp, landing) < 0.25);
  assert.ok(separation > 20);
  return { releaseFrame, landingFrame: releaseFrame + 12, maxBootError: maxBoot, maxGraspError: maxGrasp,
    landingError: landing, midDropHandSeparation: rounded(separation), handDrawings };
}

function artwork(previous, current, frames) {
  const sampleLayers = ['head', ...faceLayers, ...armLayers];
  const authored = Object.fromEntries(sampleLayers.map(id => {
    const old = previous.assets.moth.layers.find(layer => layer.id === id);
    const layer = current.assets.moth.layers.find(layer => layer.id === id);
    assert.ok(layer, `Missing ${id} artwork layer`);
    const selections = new Set(frames.flatMap(frame => {
      const { drawings } = frame.drawn.find(([actor]) => actor === 'character')[1];
      const selection = drawings[id];
      return typeof selection === 'object' ? [selection.from, selection.to] : [selection];
    }));
    const selected = Object.entries(layer.drawings ?? {}).filter(([name]) =>
      selections.has(name) && !Object.hasOwn(old?.drawings ?? {}, name));
    const geometry = new Set(selected.map(([, drawing]) =>
      JSON.stringify(drawing.shapes.map(({ fill, stroke, opacity, ...shape }) => shape))));
    const drawings = selected.map(([name, drawing]) => {
      const brushes = drawing.shapes.filter(shape =>
        shape.type === 'brush' && new Set(shape.points.map(point => point[2])).size > 1);
      for (const { points, closed } of brushes) {
        const constant = points.map(([x, y]) => [x, y, points[0][2]]);
        assert.notEqual(compileBrushPath(points, closed), compileBrushPath(constant, closed),
          `${id}.${name} variable widths must change the compiled outline`);
      }
      return { name, varyingWidthBrushes: brushes.length };
    });
    return [id, { distinctOutlines: geometry.size, selectedDrawings: drawings }];
  }));
  for (const id of ['hand', 'forearm', 'head', 'eyes']) {
    assert.ok(authored[id].distinctOutlines >= 2, `${id} must use at least two fresh outlines in the comparison window`);
  }
  assert.ok(Object.values(authored).flatMap(layer => layer.selectedDrawings)
    .filter(drawing => drawing.varyingWidthBrushes > 0).length >= 3);
  return authored;
}

function render(svg, fitWidth) {
  return new Resvg(svg, { font: { loadSystemFonts: false },
    ...(fitWidth ? { fitTo: { mode: 'width', value: fitWidth } } : {}) }).render();
}

function visibleSubjects(scene, frames, releaseFrame) {
  return [releaseFrame - 1, releaseFrame, releaseFrame + 6, releaseFrame + 12, releaseFrame + 18].map(index => {
    const frame = frames[index];
    const { viewport, drawn, lighting } = frame;
    const actorIndex = drawn.findIndex(([id]) => id === 'character');
    const pose = drawn[actorIndex][1];
    const box = { ...viewport, height: viewport.width * scene.height / scene.width };
    const prefix = `frame-actor${actorIndex}`;
    const effects = lighting.get('character');
    const paint = drawDrawnAsset(pose, prefix, box, effects);
    const svg = scene.svg(index / scene.fps);
    assert.ok(svg.includes(paint));
    const { pixels: original } = render(svg, 640);
    const subjects = Object.fromEntries([['arm', armLayers], ['face', faceLayers]].map(([name, layers]) => {
      const select = keep => ({ ...pose, compiled: { ...pose.compiled,
        layers: pose.compiled.layers.filter(layer => layers.includes(layer.id) === keep) } });
      const expanded = { x: box.x - 80, y: box.y - 80, width: box.width + 160, height: box.height + 160 };
      const aperture = `${expanded.x} ${expanded.y} ${expanded.width} ${expanded.height}`;
      const silhouette = drawDrawnAsset(select(true), 'aperture', expanded);
      const mask = render(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(expanded.width)}" ` +
        `height="${Math.ceil(expanded.height)}" viewBox="${aperture}">${silhouette}</svg>`);
      const { pixels: alpha } = mask;
      let margin = Infinity;
      for (let row = 0; row < mask.height; row++) {
        for (let col = 0; col < mask.width; col++) {
          if (alpha[(row * mask.width + col) * 4 + 3] < 16) continue;
          const x = expanded.x + col;
          const y = expanded.y + row;
          margin = Math.min(margin, x - box.x, y - box.y, box.x + box.width - x, box.y + box.height - y);
        }
      }
      assert.ok(Number.isFinite(margin) && margin > 0, `${name} clipped at frame ${index}, margin ${margin}`);
      const rest = drawDrawnAsset(select(false), prefix, box, effects);
      const { pixels: absent } = render(svg.replace(paint, () => rest), 640);
      let changed = 0;
      for (let offset = 0; offset < original.length; offset += 4) {
        if (Math.abs(original[offset] - absent[offset]) >= 8 ||
          Math.abs(original[offset + 1] - absent[offset + 1]) >= 8 ||
          Math.abs(original[offset + 2] - absent[offset + 2]) >= 8) changed++;
      }
      assert.ok(changed >= 15, `${name} contributes too few visible pixels at frame ${index}: ${changed}`);
      return [name, { marginAtFullResolutionPx: rounded(margin * scene.width / viewport.width),
        visiblyChangedPixelsAtHalfResolution: changed }];
    }));
    return { frame: index, time: index / scene.fps, ...subjects };
  });
}

export function verifyDrawnRelease({ previous, current, scenes, retime }) {
  assert.equal(previous.events.release, release);
  assert.deepEqual(current.events, previous.events);
  assert.deepEqual(current.shots, previous.shots);
  assert.deepEqual(current.lighting, previous.lighting);
  // Only the moth drawings and character performance may differ between the two project sources.
  const character = current.actors.find(actor => actor.id === 'character');
  const oldCharacter = previous.actors.find(actor => actor.id === 'character');
  assert.deepEqual({ ...character, performance: oldCharacter.performance }, oldCharacter);
  assert.deepEqual(current, {
    ...previous, assets: { ...previous.assets, moth: current.assets.moth },
    actors: previous.actors.map(actor => actor.id === 'character' ? character : actor),
  });
  const frames = scenes.map(scene => {
    assert.deepEqual([scene.width, scene.height, scene.fps, scene.duration], [1280, 720, 24, 6]);
    return Array.from({ length: 145 }, (_, index) => scene.frame(index / scene.fps));
  });
  let maxDropDelta = 0;
  for (const [index, frame] of frames[0].entries()) {
    const fresh = frames[1][index];
    assert.deepEqual(fresh.viewport, frame.viewport);
    assert.deepEqual(frames[2][index].viewport, frame.viewport);
    if (index >= 78 && index <= 90) {
      const emberPoint = frame => frame.drawn.find(([id]) => id === 'ember')[1].anchors.point;
      maxDropDelta = Math.max(maxDropDelta, distance(emberPoint(fresh), emberPoint(frame)));
    }
  }
  assert.ok(maxDropDelta < 0.25, `Drop trajectory differs by ${maxDropDelta} world units`);
  const contactDrawings = [['closed', 'open'], ['emberCradle', 'releaseSpread'], ['emberCradle', 'releaseSpread']];
  const ignition = frames.map(sequence => sequence.findIndex(frame => frame.lighting.get('roof')?.get('surface')
    ?.some(light => light.id === 'roofBounce' && light.shadows.length === 1)));
  assert.ok(ignition[0] >= 0);
  assert.equal(ignition[1], ignition[0]);
  assert.equal(ignition[2] - ignition[1], 15);
  const poses = artwork(previous, current, frames[1].slice(60, 126));
  return {
    scope: { events: current.events, sceneDuration: current.duration, cameraDefinitionsIdentical: true,
      lightingDefinitionsIdentical: true, matchingCameraSamples: frames[0].length, maxReleaseTrajectoryDelta: maxDropDelta },
    retime,
    roofBounceFirstFrames: { previous: ignition[0], new: ignition[1], retimed: ignition[2] },
    contacts: Object.fromEntries(['previous', 'new', 'retimed'].map((name, index) =>
      [name, trackContacts(scenes[index], frames[index], contactDrawings[index])])),
    artwork: poses,
    visibility: { new: visibleSubjects(scenes[1], frames[1], 78), retimed: visibleSubjects(scenes[2], frames[2], 93) },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(verifyDrawnRelease(buildComparison()), null, 2));
}
