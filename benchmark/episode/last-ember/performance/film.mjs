import { makeProject } from '../nsl/film.mjs';
import { after, key, wait } from '../nsl/drawing.mjs';
import { redrawLayers, redrawMoth } from './drawings.mjs';

function stance(drawing, {
  hips, torso, neck, face, arm, elbow, wrist, shield, stride, ankle, wing = 0, scarf = 0, eyes = 1,
}) {
  return {
    x: hips[0], y: hips[1],
    'parts.body.rotation': torso,
    'parts.head.x': neck[0], 'parts.head.y': neck[1], 'parts.head.rotation': face,
    'parts.nearArm.x': 33 + neck[0] * 0.8, 'parts.nearArm.y': -94 + (neck[1] + 132) * 0.65,
    'parts.otherArm.x': -32 + neck[0] * 0.64, 'parts.otherArm.y': -79 + (neck[1] + 132) * 0.65,
    'parts.nearArm.rotation': arm, 'parts.forearm.rotation': elbow, 'parts.hand.rotation': wrist,
    'parts.otherArm.rotation': shield, 'parts.stride.rotation': stride, 'parts.gaiter.rotation': ankle,
    'parts.wing.rotation': wing, 'parts.farWing.rotation': wing * 0.8,
    'parts.scarf.rotation': scarf, 'parts.eyes.scaleY': eyes,
    ...Object.fromEntries(redrawLayers.map(layer => [`parts.${layer}.drawing`, drawing])),
  };
}

export function makePerformance({ morph = true } = {}) {
  const project = makeProject();
  redrawMoth(project.assets.moth, morph);
  const lean = stance('lean', {
    hips: [558, 491], torso: 13, neck: [16, -142], face: -6, arm: 7, elbow: -57, wrist: 10,
    shield: 7, stride: -6, ankle: 8, wing: -3, scarf: 2, eyes: 0.98,
  });
  const character = project.actors.find(actor => actor.id === 'character');
  character.tracks = {
    'parts.cheekLight.opacity': [key(0, 0), key(after(0.5), 0), key(after(0.68), 0.84), key(after(1.02), 0.54)],
  };
  character.performance = {
    poses: {
      watch: {
        ...stance('default', {
          hips: [534, 480], torso: -5, neck: [0, -132], face: 4, arm: 28, elbow: -112, wrist: 77,
          shield: -19, stride: 6, ankle: -5,
        }),
        'parts.hand.drawing': 'closed',
      },
      shelter: stance('huddle', {
        hips: [535, 490], torso: 2, neck: [-11, -120], face: 19, arm: 32, elbow: -121, wrist: 72,
        shield: -43, stride: -3, ankle: 7, wing: 4, scarf: 2, eyes: 0.56,
      }),
      hit: stance('gust', {
        hips: [523, 506], torso: -11, neck: [17, -122], face: 26, arm: 25, elbow: -116, wrist: 81,
        shield: -48, stride: -27, ankle: 15, wing: 8, eyes: 0.15,
      }),
      load: stance('gather', {
        hips: [530, 503], torso: 4, neck: [-13, -117], face: 18, arm: 40, elbow: -131, wrist: 66,
        shield: -52, stride: -32, ankle: 22, wing: -4, scarf: -7, eyes: 0.49,
      }),
      sight: stance('huddle', {
        hips: [536, 501], torso: 5, neck: [-11, -120], face: 3, arm: 30, elbow: -127, wrist: 62,
        shield: -40, stride: -23, ankle: 16, wing: -1, scarf: -9, eyes: 0.89,
      }),
      lean,
      release: { ...lean, 'parts.hand.drawing': 'open' },
      follow: stance('spill', {
        hips: [564, 494], torso: 15, neck: [16, -134], face: 8, arm: 23, elbow: -67, wrist: 23,
        shield: 16, stride: -3, ankle: 5, wing: -5, scarf: 5, eyes: 0.86,
      }),
      recoil: {
        ...stance('gather', {
          hips: [543, 503], torso: -2, neck: [-10, -118], face: 5, arm: 21, elbow: -39, wrist: -5,
          shield: 2, stride: -10, ankle: 5, wing: 1, scarf: 5, eyes: 0.27,
        }),
        'parts.hand.drawing': 'empty',
      },
      relief: {
        ...stance('ease', {
          hips: [544, 483], torso: 0, neck: [-5, -131], face: -10, arm: 45, elbow: -29, wrist: -26,
          shield: 8, stride: 1, ankle: 0, wing: 2, scarf: -6, eyes: 0.81,
        }),
        'parts.mouth.drawing': 'smile',
      },
      settle: stance('default', {
        hips: [544, 487], torso: 2, neck: [0, -132], face: 3, arm: 42, elbow: -42, wrist: -20,
        shield: 4, stride: -1, ankle: 2, wing: 0, eyes: 0.86,
      }),
    },
    beats: [
      { at: 0, pose: 'watch' },
      { at: 'shelter', pose: 'shelter' },
      { at: 'brace', pose: 'hit', ease: 'in' },
      { at: wait(0.22), pose: 'load', ease: 'out' },
      { at: wait(0.61), pose: 'sight' },
      { at: after(-1 / 12), pose: 'lean', ease: 'in' },
      { at: 'release', pose: 'release' },
      { at: after(0.18), pose: 'follow', ease: 'out' },
      { at: after(0.52), pose: 'recoil' },
      { at: after(0.96), pose: 'relief', ease: 'out' },
      { at: after(1.22), pose: 'settle' },
    ],
    secondary: [
      { channel: 'parts.scarf.rotation', amplitude: 3.8, period: 0.62, phase: 0.1 },
      { channel: 'parts.feelers.rotation', amplitude: 4, period: 0.63, phase: 0.3 },
      { channel: 'parts.farWing.rotation', amplitude: 2.2, period: 0.87, phase: 0.31 },
    ],
  };
  return project;
}
