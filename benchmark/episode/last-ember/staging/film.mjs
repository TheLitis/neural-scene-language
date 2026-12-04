import { after, key } from '../nsl/drawing.mjs';
import { makePerformance } from '../performance/film.mjs';

function stageCamera(shot) {
  shot.cameraKeys = [
    { at: shot.start, ...shot.camera },
    { at: 'brace', ...shot.camera, ease: 'smooth' },
    { at: 2.85, x: 254, y: 164, width: 820 },
  ];
}

function stageLighting(project) {
  const { actors, assets } = project;
  const actor = id => actors.find(candidate => candidate.id === id);

  // Keep the flame, glass and ember as emissive drawings. The new lights
  // replace the painted spill, reflections and rim highlights around them.
  actor('bloom').tracks.opacity = [key(0, 0)];
  actor('roofLight').tracks.opacity = [key(0, 0)];
  delete actor('character').tracks['parts.cheekLight.opacity'];
  delete actor('lantern').tracks['parts.brassLight.opacity'];

  assets.lantern.anchors.flameCenter = { layer: 'shell', x: 0, y: -17 };
  const ignition = [
    key(0, 0), key(after(0.5), 0), key(after(0.63), 1),
    key(after(0.76), 0.74), key(after(0.88), 0.91),
    key(after(1.18), 0.78),
  ];
  const lamp = { position: 'lantern.flameCenter', color: '#ffd197', keys: ignition };
  const reflectors = [
    { actor: 'lantern', layer: 'lid', strength: 0.28 },
    { actor: 'lantern', layer: 'shell', strength: 0.35 },
    { actor: 'lantern', layer: 'ribbing', strength: 0.44 },
    { actor: 'character', layer: 'nearArm', strength: 0.57 },
    { actor: 'character', layer: 'forearm', strength: 0.68 },
    { actor: 'character', layer: 'hand', strength: 0.86 },
    { actor: 'character', layer: 'otherArm', strength: 0.5 },
    { actor: 'character', layer: 'head', strength: 0.82, normal: [1, 0] },
    { actor: 'character', layer: 'ruff', strength: 0.49, normal: [1, 0] },
    { actor: 'character', layer: 'body', strength: 0.36, normal: [1, 0] },
    { actor: 'character', layer: 'stride', strength: 0.25 },
    { actor: 'character', layer: 'gaiter', strength: 0.22 },
  ];
  project.lighting = {
    sources: [
      {
        id: 'carriedEmber', position: 'ember.point', color: '#ffac72', radius: 155,
        keys: [
          key(0, 0.79), key('shelter', 0.56), key('brace', 0.4),
          key(after(-0.2), 0.62), key('release', 0.89),
          key(after(0.42), 0.85), key(after(0.57), 0),
        ],
      },
      { ...lamp, id: 'ignitedLamp', radius: 425 },
      // The angled roof plane reads as a tighter pool than the upper surfaces.
      { ...lamp, id: 'roofBounce', radius: 122 },
    ],
    receivers: [
      { actor: 'roof', layer: 'surface', strength: 0.9, lights: ['roofBounce'], blockers: ['lanternRim'] },
      ...reflectors.map(receiver => ({ ...receiver, lights: ['carriedEmber', 'ignitedLamp'], blockers: [] })),
    ],
    blockers: [
      {
        id: 'lanternRim', actor: 'lantern', layer: 'shell',
        outline: [[30, 37], [43, 33], [61, 48], [61, 55], [47, 60], [34, 57]],
      },
    ],
  };
}

export function makeStaging({ camera = false, lighting = false } = {}) {
  const project = makePerformance();
  if (camera) stageCamera(project.shots[0]);
  if (lighting) stageLighting(project);
  return project;
}
