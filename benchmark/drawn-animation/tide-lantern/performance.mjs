import { arm } from './props.mjs';
import { makeProject } from './scene.mjs';

const at = (event, offset) => ({ event, offset });
const across = (first, last, fraction) => ({ between: [first, last], fraction });
const key = (at, value, ease) => ({ at, value, ease });
const gripKey = (at, to, ease) => ({ at, to, ease, anchor: 'grip' });

const load = at('lift', -.6);
const push = at('lift', -.30);
const liftProgress = [[0, 0], [.12, .028], [.28, .22], [.48, .64], [.65, .89], [.82, .985], [1, 1]];
const loadProgress = [[0, 0], [.2, .06], [.52, .47], [.78, .89], [1, 1]];
const reachProgress = [[0, 0], [.16, .08], [.39, .36], [.68, .84], [.87, .97], [1, 1]];

function motionTracks(prefix, beats) {
  return Object.fromEntries(['x', 'y', 'rotation'].map((channel, index) => [
    prefix + channel,
    beats.map(([time, ease, ...values]) => key(time, values[index], ease)),
  ]));
}

const armPose = (upper, lower, hand) => ({
  'parts.upper.rotation': upper,
  'parts.lower.rotation': lower,
  'parts.hand.rotation': hand,
});

export function makePerformanceProject({ pigment = true, edges = true } = {}) {
  const project = makeProject({ pigment, edges });
  const { duration } = project;
  const actors = Object.fromEntries(project.actors.map(actor => [actor.id, actor]));
  const { sailor, lamp } = actors;
  const nearArm = arm({ pigment, edges, variant: 'performance' });
  nearArm.layers.unshift({ id: 'mount', role: 'rig', shapes: [] });
  nearArm.anchors.shoulder = { layer: 'mount', x: 0, y: 0 };
  project.assets.arm = nearArm;

  // The planted lower body is the pivot. The arm is mounted to the moving coat
  // shoulder, so the load shortens the reach before the body straightens.
  const { shoulder } = project.assets.sailor.anchors;
  for (const layer of project.assets.sailor.layers.filter(({ id }) => id === 'coat' || id === 'coatLostEdges')) {
    // Keep the existing paint below the viewport when the sailor straightens.
    layer.transform = { scaleY: 1.14, pivotY: shoulder.y };
  }
  sailor.transform = { pivotX: 298, pivotY: 536 };
  sailor.parts = { scarf: { pivotX: 371, pivotY: 300 } };
  sailor.tracks = {
    ...motionTracks('', [
      [0, 'hold', 0, 1, -1.1],
      [at('ready', -.29), 'smooth', 0, 1, -1.1],
      [at('ready', -.07), reachProgress, -3, 0, -2.05],
      [at('grip', -.14), 'out', 5, 6, 3.1],
      [at('grip', .11), 'smooth', 5, 6, 3.1],
      [across('grip', 'lift', .26), 'hold', 4, 5, 2.7],
      [load, loadProgress, 4, 5, 2.7],
      [push, liftProgress, 8, 14, 5.2],
      ['lift', 'out', 10, -13, -1.7],
      [at('lift', .095), 'smooth', 8, -15.5, -2.1],
      [at('lift', .29), 'hold', 11, -9, -.9],
      [at('ignite', .13), 'smooth', 11, -9, -.9],
      [at('ignite', .53), 'smooth', 9, -6.5, 0],
      [duration, 'hold', 9, -6, .25],
    ]),
    ...motionTracks('parts.head.', [
      [0, 'hold', 0, 0, 3],
      [at('ready', -.09), 'out', 0, 0, 3],
      [at('ready', .16), 'smooth', 5, 3, 9.5],
      [at('grip', .05), 'out', 5, 3, 10.7],
      [at('grip', .2), 'hold', 4, 2, 8.6],
      [load, loadProgress, 4, 2, 8.6],
      [push, 'hold', 5, 4, 13],
      [at('lift', -.20), reachProgress, 5, 4, 13],
      [at('lift', .04), 'out', -2, -3, -5],
      [at('lift', .14), 'smooth', -2.5, -3, -6],
      [at('lift', .29), 'hold', 0, 0, -1.1],
      [at('ignite', .10), 'out', 0, 0, -1.1],
      [at('ignite', .29), 'smooth', 2, 0, 4.2],
      [at('ignite', .58), 'smooth', 1, 0, 3],
      [duration, 'hold', 1, 0, 3.4],
    ]),
    'parts.scarf.rotation': [
      key(0, 0, 'hold'),
      key(push, 0, 'in'),
      key(at('lift', .035), -3.2, 'out'),
      key(at('lift', .20), 1.55, 'smooth'),
      key(at('lift', .48), -.3, 'smooth'),
      key(at('ignite', .63), 0, 'hold'),
    ],
  };
  sailor.exposures = {
    expression: [
      { at: at('ready', -.19), drawing: 'default' },
      { at: at('ready', -.095), drawing: 'notice', interpolation: 'morph', ease: 'out' },
      { at: at('ignite', .035), drawing: 'notice' },
      { at: at('ignite', .29), drawing: 'relief', interpolation: 'morph', ease: 'smooth' },
    ],
    windHair: [
      { at: 0, drawing: 'default' },
      { at: 'ready', drawing: 'gust', interpolation: 'morph', ease: 'smooth' },
      { at: at('grip', .14), drawing: 'default', interpolation: 'morph', ease: 'smooth' },
      { at: at('lift', -.08), drawing: 'default' },
      { at: at('lift', .16), drawing: 'gust', interpolation: 'morph', ease: 'out' },
      { at: at('ignite', .18), drawing: 'default', interpolation: 'morph', ease: 'smooth' },
    ],
  };

  // The lantern is stationary on the ledge throughout the grasp and load.
  // Its last bit of swing continues after the hand's upward travel stops.
  lamp.path = [
    gripKey(0, 'ledgeGrip', 'hold'),
    gripKey(push, 'ledgeGrip', liftProgress),
    gripKey('lift', 'liftedGrip', 'hold'),
  ];
  lamp.tracks.rotation = [
    key(0, 0, 'hold'),
    key(push, 0, 'in'),
    key(at('lift', -.08), -7.3, 'smooth'),
    key('lift', -4.9, 'out'),
    key(at('lift', .135), 3.55, 'smooth'),
    key(at('lift', .31), -1.45, 'smooth'),
    key(at('lift', .53), .57, 'smooth'),
    key(at('ignite', .51), 0, 'hold'),
  ];

  const limb = actors.arm;
  delete limb.transform;
  limb.path = [
    { at: 0, to: 'sailor.shoulder', anchor: 'shoulder' },
    { at: duration, to: 'sailor.shoulder', anchor: 'shoulder' },
  ];
  project.attachments = [
    { actor: 'arm', anchor: 'shoulder', to: 'sailor.shoulder', start: 0, end: duration },
  ];
  project.contacts[0].approach = .18;
  limb.exposures = {
    hand: [
      { at: at('grip', -.095), drawing: 'hook' },
      { at: 'grip', drawing: 'clasp' },
    ],
  };
  limb.performance = {
    poses: {
      resting: armPose(78, -31, -23),
      prepare: armPose(84, -45, -25),
      gather: armPose(78, -112, 23),
      clearHood: armPose(51, -115, 38),
      reach: armPose(18, -66, 29),
      clasp: armPose(25, -53, 27),
      load: armPose(34, -60, 27),
      raised: armPose(12, -56, 38),
      recoil: armPose(8, -50, 39),
      settle: armPose(12, -52, 38),
    },
    beats: [
      { at: 0, pose: 'resting' },
      { at: at('ready', -.17), pose: 'resting', ease: 'hold' },
      { at: 'ready', pose: 'prepare', ease: 'anticipate' },
      { at: at('ready', .17), pose: 'gather', ease: 'in' },
      { at: at('grip', -.23), pose: 'clearHood', ease: 'out' },
      { at: at('grip', -.10), pose: 'reach', ease: reachProgress },
      { at: 'grip', pose: 'clasp', ease: 'out' },
      { at: load, pose: 'clasp', ease: 'hold' },
      { at: push, pose: 'load', ease: loadProgress },
      { at: 'lift', pose: 'raised', ease: liftProgress },
      { at: at('lift', .14), pose: 'recoil', ease: 'out' },
      { at: at('ignite', .25), pose: 'settle', ease: 'smooth' },
    ],
  };
  return project;
}
