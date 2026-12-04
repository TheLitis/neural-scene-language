import { after, wait } from '../nsl/drawing.mjs';
import { makeStaging } from '../staging/film.mjs';
import { arms, hands } from './arm.mjs';
import { faces } from './face.mjs';

const faceLayers = ['head', 'faceDust', 'brow', 'eyes', 'mouth'];
const armLayers = ['nearArm', 'forearm'];

function faceDrawing(name, layer) {
  const face = faces[name];
  return layer === 'faceDust'
    ? { shapes: [], clip: { type: 'path', d: face.head[0].d } }
    : { shapes: face[layer] };
}

function installDrawings(layer, names, drawing) {
  const [first] = names;
  const { shapes, clip } = drawing(first);
  layer.shapes = shapes;
  if (clip) layer.clip = clip;
  layer.drawingInterpolation = 'hold';
  layer.drawings = Object.fromEntries(names.map(name => [name, drawing(name)]));
}

function installMothDrawings(asset) {
  const layers = Object.fromEntries(asset.layers.map(layer => [layer.id, layer]));
  for (const layer of faceLayers) {
    installDrawings(layers[layer], Object.keys(faces), name => faceDrawing(name, layer));
  }
  for (const layer of armLayers) {
    installDrawings(layers[layer], Object.keys(arms), name => ({ shapes: arms[name][layer] }));
  }
  installDrawings(layers.hand, Object.keys(hands), name => ({ shapes: hands[name] }));
}

function drawPose(pose, face, arm, hand = 'emberCradle') {
  return {
    ...pose,
    'parts.eyes.scaleY': 1,
    ...Object.fromEntries(faceLayers.map(layer => [`parts.${layer}.drawing`, face])),
    ...Object.fromEntries(armLayers.map(layer => [`parts.${layer}.drawing`, arm])),
    'parts.hand.drawing': hand,
  };
}

function armPose(pose, shoulder, elbow, wrist) {
  return {
    ...pose,
    'parts.nearArm.rotation': shoulder,
    'parts.forearm.rotation': elbow,
    'parts.hand.rotation': wrist,
  };
}

export function makeDrawnRelease() {
  const project = makeStaging({ camera: true, lighting: true });
  const actor = project.actors.find(candidate => candidate.id === 'character');
  const { poses, beats, secondary } = actor.performance;
  installMothDrawings(project.assets.moth);

  // The eased reach arrives before the release cue. Only the drawings change
  // on that frame, so the drop starts at the same point as the staged version.
  const anticipation = {
    ...poses.sight, y: 505,
    'parts.head.x': -13, 'parts.head.y': -116, 'parts.head.rotation': -2,
    'parts.nearArm.x': 25, 'parts.nearArm.y': -88,
  };
  const extension = {
    ...poses.lean, x: 546, y: 498,
    'parts.body.rotation': 8,
    'parts.head.x': 1, 'parts.head.y': -133, 'parts.head.rotation': -9,
    'parts.nearArm.x': 35, 'parts.nearArm.y': -93,
    'parts.otherArm.x': -31, 'parts.otherArm.y': -79,
    'parts.otherArm.rotation': -25,
    'parts.scarf.drawing': 'huddle', 'parts.body.drawing': 'huddle', 'parts.ruff.drawing': 'huddle',
    'parts.wing.drawing': 'huddle', 'parts.farWing.drawing': 'huddle',
    'parts.wingDust.drawing': 'huddle', 'parts.coatDust.drawing': 'huddle',
    'parts.feelers.drawing': 'huddle',
  };
  const wristFlick = {
    ...armPose(poses.follow, 0, -66, -6), x: 560, y: 492,
    'parts.body.rotation': 13,
    'parts.head.y': -137, 'parts.head.rotation': 9,
    'parts.nearArm.y': -90,
  };
  const trackDrop = {
    ...armPose(poses.follow, 6, -78, 4), x: 553, y: 492,
    'parts.head.x': 14, 'parts.head.y': -131, 'parts.head.rotation': 14,
    'parts.nearArm.x': 42, 'parts.nearArm.y': -83,
    'parts.otherArm.rotation': 13,
  };
  const awaitLanding = {
    ...armPose(poses.recoil, 15, -72, -4), x: 549, y: 495,
    'parts.body.rotation': 8,
    'parts.head.x': 9, 'parts.head.y': -126, 'parts.head.rotation': 16,
    'parts.nearArm.x': 41, 'parts.nearArm.y': -81,
    'parts.otherArm.rotation': 10,
  };
  const lightHit = {
    ...armPose(poses.recoil, 34, -56, -19), x: 539, y: 502,
    'parts.head.x': -13, 'parts.head.y': -122, 'parts.head.rotation': -1,
    'parts.nearArm.x': 23, 'parts.nearArm.y': -81,
  };
  const exhale = {
    ...armPose(poses.relief, 42, -32, -31), x: 542, y: 489,
    'parts.head.x': -9, 'parts.head.rotation': -11,
    'parts.nearArm.y': -83,
  };

  actor.performance = {
    poses: {
      watch: drawPose(poses.watch, 'guard', 'guard'),
      shelter: drawPose(poses.shelter, 'guard', 'gather'),
      hit: drawPose(poses.hit, 'recoil', 'guard'),
      load: drawPose(poses.load, 'guard', 'gather'),
      sight: drawPose(poses.sight, 'glance', 'gather'),
      anticipate: drawPose(anticipation, 'reach', 'gather'),
      extend: drawPose(armPose(extension, 20, -94, 44), 'reach', 'reach'),
      lean: drawPose(poses.lean, 'reach', 'reach'),
      release: drawPose(poses.release, 'letGo', 'release', 'releaseSpread'),
      flick: drawPose(wristFlick, 'track', 'follow', 'fingerTrail'),
      track: drawPose(trackDrop, 'track', 'follow', 'hoverEmpty'),
      awaitLanding: drawPose(awaitLanding, 'track', 'gather', 'restEmpty'),
      lightHit: drawPose(lightHit, 'recoil', 'guard', 'restEmpty'),
      exhale: drawPose(exhale, 'soften', 'follow', 'restEmpty'),
      settle: drawPose({ ...poses.settle, 'parts.nearArm.y': -85 }, 'soften', 'guard', 'restEmpty'),
    },
    beats: [
      ...beats.slice(0, 5),
      { at: wait(0.73), pose: 'anticipate', ease: 'out' },
      { at: wait(0.81), pose: 'extend', ease: 'in' },
      { at: after(-1 / 12), pose: 'lean', ease: 'out' },
      { at: 'release', pose: 'release' },
      { at: after(3 / 24), pose: 'flick', ease: 'out' },
      { at: after(7 / 24), pose: 'track', ease: 'out' },
      { at: after(0.54), pose: 'awaitLanding' },
      { at: after(0.68), pose: 'lightHit', ease: 'out' },
      { at: after(0.88), pose: 'exhale', ease: 'out' },
      { at: after(1.22), pose: 'settle' },
    ],
    secondary,
  };
  return project;
}
