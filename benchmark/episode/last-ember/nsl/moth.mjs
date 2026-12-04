import { path, ink, shape, ellipse, dot, layer, linear, grain, key, after, wait } from './drawing.mjs';

const outline = '#262535';
const stitch = '#bfd0cc';
const wingEdge = 'M 23 -6 C -12 -48 -91 -52 -161 -16 C -144 -1 -131 5 -118 16 C -145 30 -135 68 -169 89 C -97 123 -22 88 16 24 Z';
const faceEdge = 'M -63 -13 Q -74 -31 -58 -48 L -65 -56 L -43 -55 Q -24 -79 1 -68 Q 36 -74 59 -43 L 66 -32 L 62 -24 Q 80 -12 84 1 Q 85 23 62 35 Q 48 53 24 48 L 10 57 L 4 49 Q -31 55 -55 35 L -70 36 L -61 24 Q -77 13 -63 -13 Z';
const coatEdge = 'M -46 -100 Q -28 -120 9 -114 Q 37 -112 51 -91 Q 48 -67 34 -43 Q 28 -16 46 10 Q 21 24 -13 21 Q -48 36 -68 17 Q -49 -10 -54 -40 Q -54 -75 -46 -100 Z';

const glove = '#b28b73';
const cuff = '#74878a';
const closed = [
  shape('M -8 -9 Q 1 -14 10 -11 L 19 -15 Q 26 -18 31 -14 Q 35 -11 31 -7 L 21 -4 Q 34 -6 33 2 Q 32 11 22 12 Q 11 13 3 6 L -8 6 Z', glove),
  ink('M 13 -6 Q 17 -2 23 -3 M 17 4 Q 24 7 28 3', '#745361', 2),
  ink('M 19 -14 Q 28 -18 30 -12 M 22 10 Q 29 10 31 5', '#f4b77a', 2.4),
];
const open = [
  shape('M -8 -8 Q 3 -9 12 -13 L 26 -25 Q 34 -30 36 -25 Q 36 -22 31 -18 L 24 -10 L 37 -17 Q 45 -21 47 -16 Q 47 -13 42 -10 L 32 -3 L 45 -7 Q 51 -8 51 -4 Q 49 1 43 2 L 29 6 Q 23 11 14 10 L -7 6 Z', glove),
  ink('M 6 1 Q 16 5 22 -2 M 22 -9 L 27 -12 M 28 -2 L 33 -4', '#745361', 2),
  ink('M 18 -17 L 29 -26 M 35 -14 L 43 -17 M 39 -5 L 47 -6', '#ffd199', 2),
];

export function moth() {
  const layers = [
    layer('scarf', [
      shape('M 7 -6 C -38 -24 -54 -6 -85 -14 Q -137 -37 -178 -18 L -162 -11 L -185 -3 C -142 -16 -123 16 -91 16 Q -52 28 5 14 Z', '#a05058'),
      path('M -4 1 C -41 -7 -61 17 -96 3 Q -139 -17 -171 -9 Q -134 -5 -119 8 Q -92 29 -54 17 Q -22 10 0 12 Z', '#693c52'),
      ink('M -12 -3 Q -53 -13 -77 -4 M -112 -10 Q -139 -21 -160 -16', '#ed9377', 2),
    ], { parent: 'body', transform: { x: -40, y: -101 } }),
    layer('farWing', [
      shape('M 13 -7 C -17 -30 -96 -39 -140 -80 C -146 -38 -122 28 -154 46 C -91 84 -33 28 14 20 Z', '#50657c', outline, 4),
      ink('M -130 -66 Q -98 -5 -2 12 M -135 42 Q -72 48 -4 14', '#839898', 2),
    ], { parent: 'body', transform: { x: -25, y: -82 } }),
    layer('wing', [
      shape(wingEdge, '@wing', outline, 4),
      path('M 18 2 C -29 -32 -93 -41 -147 -15 Q -124 -7 -114 12 Q -105 20 -113 36 Q -123 73 -153 87 Q -71 96 -11 50 Z', '#809692'),
      path('M -123 2 C -96 -18 -54 -21 -24 -7 C -59 -8 -55 18 -78 32 Q -109 36 -123 2 Z', '#b8bc96'),
      path('M -133 66 Q -100 74 -81 51 Q -66 66 -37 63 Q -92 94 -153 87 Z', '#95a08c'),
      shape('M -110 5 Q -101 -11 -78 -10 Q -50 -11 -54 6 Q -57 22 -77 29 Q -101 31 -110 5 Z', '#575b72', '#575b72', 1),
      path('M -103 5 Q -89 -9 -73 -3 Q -55 0 -66 13 Q -74 24 -88 20 Q -98 17 -103 5 Z', '#bd8d7e'),
      path('M -96 6 Q -85 -4 -75 3 Q -69 12 -82 16 Q -92 16 -96 6 Z', '#3b465c'),
      ellipse(-85, 7, 4, 3, '#e0cab2'),
      ink('M 16 10 Q -16 10 -49 -5 Q -79 -20 -121 -15 M 8 15 Q -41 21 -76 38 Q -111 50 -148 85 M -6 24 Q -40 63 -115 86 M -80 40 L -113 29 M -53 29 L -62 49', '#4b6570', 2),
      ink('M -149 -16 Q -114 -31 -76 -31 M -145 89 Q -118 93 -84 82', '#c4c6a2', 2.1, 0.75),
    ], { parent: 'body', transform: { x: -25, y: -82 } }),
    layer('wingDust', [], { parent: 'wing', clip: { type: 'path', d: wingEdge },
      details: [grain('wing scales', 410, -167, -44, 188, 143, ['#ebdac0', '#262d44'], [0.8, 4.1], [0.09, 0.33])] }),
    layer('thigh', [
      shape('M -15 -10 Q 13 -17 22 4 Q 15 39 12 60 Q 2 72 -13 61 Q -17 30 -15 -10 Z', '#435464', outline, 3.8),
    ], { transform: { x: -20, y: 1, rotation: 13 } }),
    layer('shin', [
      shape('M -11 -6 Q 4 -14 13 -2 Q 12 25 10 64 L -9 65 Q -8 45 -14 28 Q -13 9 -11 -6 Z', '#425062', outline, 3.4),
      ink('M -9 7 Q -3 13 7 10 M -8 43 Q -1 46 8 44', '#7c9094', 2),
    ], { parent: 'thigh', transform: { y: 59, rotation: 14 } }),
    layer('stride', [
      shape('M -17 -7 Q 0 -18 21 -6 Q 33 7 47 28 Q 47 39 32 43 Q 10 35 -7 24 Q -19 13 -17 -7 Z', '#687784', outline, 3.6),
      ink('M -6 0 Q 13 1 31 22 M 14 24 L 30 30', '#9caaab', 2),
    ], { transform: { x: 15, y: 2 } }),
    layer('gaiter', [
      shape('M -13 -8 Q 1 -13 11 -4 Q 14 17 5 48 L -13 49 Q -10 29 -14 12 Z', '#525f70', outline, 3.5),
      ink('M -10 19 Q -2 24 9 21 M -11 27 Q -4 32 8 28 M -11 35 Q -4 40 7 36', '#8e9b9f', 1.8),
      shape('M -12 42 Q -1 47 7 41 L 10 48 Q 28 49 29 56 Q 28 62 14 62 L -16 62 Q -20 56 -12 42 Z', '#362f40', outline),
      ink('M -14 57 Q 4 59 23 56', '#a28078', 2),
    ], { parent: 'stride', transform: { x: 35, y: 33 } }),
    layer('body', [
      shape(coatEdge, '@coat', outline, 4),
      path('M -41 -88 Q -31 -49 -42 -6 Q -31 4 7 5 Q 31 4 40 -2 L 46 10 Q 18 22 -13 20 Q -49 34 -67 17 Q -49 -23 -54 -54 Z', '#414d63'),
      ink('M -60 13 Q -48 22 -34 17 M -11 15 Q 10 11 31 11 M 11 -57 Q 4 -24 10 9', '#b5c3ba', 1.8, 0.74),
      ink('M -38 -15 L -18 -20 L -14 -5 L -37 0 Z', '#a4b7b2', 1.8),
      dot(17, -39, 3.2, '#c8976d'), dot(16, -24, 3, '#c8976d'),
    ]),
    layer('coatDust', [], { parent: 'body', clip: { type: 'path', d: coatEdge },
      details: [grain('linen twill', 260, -68, -114, 115, 145, ['#c5ceaf', '#27354f'], [1.3, 5], [0.08, 0.31], 'dash', 62)] }),
    layer('otherArm', [
      shape('M -21 -7 Q -9 -19 7 -7 Q 20 3 32 18 Q 44 14 57 5 L 65 21 Q 42 46 25 41 Q 5 31 -21 5 Z', '#758387', outline, 3.6),
      shape('M 55 6 Q 59 -1 66 -1 L 75 -5 Q 81 -5 81 0 L 75 4 Q 85 1 86 8 Q 81 19 64 21 Z', '#c39c7c', outline, 3),
      ink('M 30 30 Q 42 31 56 19 M 62 8 L 69 14', '#a7b3a5', 2),
    ], { parent: 'body', transform: { x: -32, y: -79 } }),
    layer('ruff', [
      shape('M -54 -105 Q -63 -127 -38 -138 Q 2 -146 38 -124 L 51 -133 L 49 -118 L 62 -115 L 55 -104 L 64 -103 L 48 -87 L 50 -81 L 31 -77 L 27 -66 L 10 -72 L 2 -64 L -2 -73 L -24 -75 L -32 -70 L -36 -83 L -55 -78 L -50 -89 L -66 -92 L -56 -99 Z', '@fur', outline, 3.6),
      path('M -54 -105 Q -14 -90 23 -104 L 52 -117 Q 47 -94 22 -86 L 19 -79 L 4 -85 L -10 -78 L -19 -90 L -35 -84 L -42 -94 L -56 -91 Z', '#a47e76'),
      ink('M -51 -103 L -43 -99 M -39 -93 L -33 -91 M 26 -85 L 33 -88 M 44 -92 L 53 -101', '#ebceaa', 2.4),
    ], { parent: 'body' }),
    layer('head', [
      shape(faceEdge, '@face', outline, 4),
      path('M -61 -20 Q -53 -46 -30 -48 Q -39 -17 -35 3 Q -31 23 -13 30 Q 7 49 36 42 Q 21 51 9 48 L 3 51 L 0 46 Q -37 49 -54 32 L -63 33 L -58 23 Q -68 7 -61 -20 Z', '#957775'),
      path('M 23 -21 Q 31 -47 51 -35 Q 69 -22 64 -5 Q 86 2 72 22 Q 56 36 32 28 Q 18 10 23 -21 Z', '#eed0a6'),
      ink('M -59 -37 Q -47 -54 -26 -54 M -35 -58 Q -21 -66 -8 -64 M 23 -59 Q 44 -53 56 -36', '#e7d2ab', 2.4),
      ink('M -55 14 L -45 15 M -49 22 L -40 25 M -34 33 L -27 36 M 55 24 L 64 22', '#f6d2a7', 2),
      ellipse(79, 3, 5, 3.6, '#51414a'),
    ], { parent: 'body', transform: { x: 0, y: -132 } }),
    layer('faceDust', [], { parent: 'head', clip: { type: 'path', d: faceEdge },
      details: [grain('face down', 280, -73, -71, 158, 125, ['#f8e4ba', '#543b50'], [0.8, 3.3], [0.11, 0.31])] }),
    layer('feelers', [
      ink('M -33 -59 Q -41 -101 -85 -115 Q -112 -125 -132 -107 M 13 -62 Q 18 -108 -12 -131 Q -36 -152 -54 -141', '#323147', 5),
      ink('M -35 -64 Q -48 -105 -87 -113 M 13 -67 Q 16 -105 -14 -130', '#c9aa96', 2.2),
      shape('M -83 -114 Q -97 -129 -119 -120 L -117 -117 L -136 -110 L -126 -108 L -139 -98 Q -117 -99 -107 -109 L -102 -108 Z', '#9d8d8a', outline, 2.3),
      shape('M -14 -133 Q -22 -150 -41 -151 L -40 -147 L -57 -149 L -52 -144 L -65 -140 Q -54 -133 -41 -137 L -35 -133 Z', '#c3a68e', outline, 2.3),
      ink('M -130 -108 Q -106 -122 -91 -116 M -57 -142 Q -35 -145 -22 -135', '#edc2a0', 1.8),
    ], { parent: 'head', transform: { pivotX: -10, pivotY: -62 } }),
    layer('brow', [
      ink('M -26 -28 Q -6 -44 12 -31 M 43 -32 Q 53 -39 61 -28', '#624951', 4.7),
      ink('M -23 -34 Q -9 -44 4 -37', '#e9c2a2', 2),
    ], { parent: 'head' }),
    layer('eyes', [
      shape('M -28 -10 Q -16 -31 4 -24 Q 23 -18 23 -4 Q 16 15 -2 15 Q -21 13 -28 -10 Z', '#332c40', '#664c57', 2.7),
      shape('M 44 -13 Q 55 -26 64 -16 Q 74 -8 67 5 Q 53 14 44 0 Z', '#3a3042', '#785561', 2.3),
      ellipse(11, -9, 8, 10.5, '#855b56'), ellipse(61, -9, 5.2, 7, '#906658'),
      ellipse(13, -10, 4, 7, '#302737'), ellipse(62, -10, 3.2, 5.5, '#302737'),
      dot(15, -13, 3.4, '#ffd9a1'), dot(63, -13, 2.2, '#ffd9a1'),
      dot(4, 3, 1.5, '#c6a3a4'),
    ], { parent: 'head', transform: { pivotY: -7 } }),
    layer('mouth', [
      ink('M 37 25 Q 45 21 52 24', '#654750', 2.9),
    ], { parent: 'head', drawings: { smile: { shapes: [
      ink('M 34 22 Q 45 31 57 19', '#6d484d', 3.1),
      ink('M 41 30 Q 48 32 53 28', '#ffdbac', 1.8),
    ] } } }),
    layer('cheekLight', [
      ink('M 64 -23 Q 72 -12 76 -7 M 81 10 Q 78 21 67 26 M 67 30 L 57 36 M 46 42 L 35 46', '#ffe1a0', 3.2),
      ink('M 54 -106 L 50 -98 M 44 -91 L 38 -86', '#ffe1a0', 2.7),
    ], { parent: 'head', transform: { opacity: 0 } }),
    layer('nearArm', [
      shape('M -18 -12 Q 3 -23 21 -11 Q 53 -4 81 -1 L 82 26 Q 53 29 30 24 Q 1 28 -14 13 Q -19 3 -18 -12 Z', '@sleeve', outline, 4),
      ink('M 4 -12 Q 25 -8 45 0 M 13 16 Q 31 20 54 18 M 66 8 L 74 9', stitch, 2.1, 0.85),
    ], { parent: 'body', transform: { x: 33, y: -94, rotation: 32 } }),
    layer('forearm', [
      shape('M -14 -12 Q -2 -17 10 -13 Q 41 -10 73 -10 L 82 6 Q 56 13 33 14 L 2 16 Q -12 10 -14 -12 Z', '@sleeve', outline, 3.7),
      shape('M 60 -11 L 77 -12 L 82 9 Q 73 14 62 12 Z', cuff, outline, 2.6),
      ink('M 65 -7 Q 68 2 67 8 M 72 -8 Q 75 1 75 6 M 14 -6 L 41 -4', stitch, 2),
    ], { parent: 'nearArm', transform: { x: 79, y: 13, rotation: -112 } }),
    layer('hand', closed, {
      parent: 'forearm', transform: { x: 80, rotation: 76 },
      drawings: { closed: { shapes: closed }, open: { shapes: open } },
    }),
  ];
  return {
    moth: {
      layers,
      paints: {
        wing: linear([[0, '#9caa9c'], [0.62, '#5e777d'], [1, '#4e556d']]),
        coat: linear([[0, '#a1aaa2'], [0.44, '#728582'], [1, '#586578']]),
        sleeve: linear([[0, '#aab4a1'], [0.42, '#7b9090'], [1, '#586479']]),
        fur: linear([[0, '#f2d5ad'], [0.55, '#cab49d'], [1, '#ad8c83']]),
        face: linear([[0, '#dec7a6'], [0.42, '#c9ab92'], [1, '#ba9180']]),
      },
      anchors: { grasp: { layer: 'hand', x: 28, y: 0 }, boot: { layer: 'shin', x: 0, y: 66 } },
    },
    boot: { anchors: { sole: { layer: 'leather', x: 0, y: 0 } }, layers: [layer('leather', [
      shape('M -12 -24 Q -2 -18 11 -23 L 11 -13 Q 28 -12 30 -7 Q 31 -1 22 0 L -13 0 Q -19 -2 -15 -9 Z', '#3d3346', outline, 3.4),
      ink('M -13 -4 Q 10 -3 25 -6 M 0 -14 L 9 -14 M 2 -10 L 11 -10', '#ae8e83', 1.9),
    ])] },
  };
}

function pose(x, y, body, head, upper, lower, wrist, shield, stride, gaiter) {
  return {
    x, y, 'parts.body.rotation': body, 'parts.head.rotation': head,
    'parts.nearArm.rotation': upper, 'parts.forearm.rotation': lower, 'parts.hand.rotation': wrist,
    'parts.otherArm.rotation': shield, 'parts.stride.rotation': stride, 'parts.gaiter.rotation': gaiter,
  };
}

export function acting(extraHold = 0) {
  const opening = pose(536, 483, -5, 3, 32, -112, 76, -24, 3, -6);
  const wrapped = pose(540, 487, 1, 12, 31, -112, 72, -43, 2, -3);
  const braced = pose(550, 493, 10, 7, 27, -116, 67, -32, -8, 7);
  const hesitation = pose(546, 494, 4, 13, 37, -125, 71, -40, -8, 7);
  const reach = pose(563, 490, 12, 5, -12, -20, 20, -8, -8, 7);
  const retake = extraHold > 0;
  const buildup = 2 + extraHold;
  const hesitationBeats = [{ at: wait(0.88 / buildup), pose: 'hesitation' }];
  if (retake) {
    // Spend the added hold checking the lantern before committing to the reach.
    hesitationBeats.push(
      { at: wait((0.88 + 0.54 * extraHold) / buildup), pose: 'check' },
      { at: wait((0.88 + extraHold) / buildup), pose: 'hesitation' },
    );
  }
  return [{
    id: 'character', asset: 'moth',
    tracks: {
      'parts.eyes.scaleY': [
        key(0, 1), key(0.38, 1), key(0.46, 0.07), key(0.54, 1),
        key(wait(0.55), 1), key(wait(0.62), 0.12), key(wait(0.70), 1),
        key(after(0.58), 1), key(after(0.72), 0.08), key(after(0.96), 0.75), key(6, 0.9),
      ],
      'parts.cheekLight.opacity': [key(0, 0), key(after(0.5), 0), key(after(0.68), 0.84), key(after(1.02), 0.54)],
    },
    performance: {
      poses: {
        opening: { ...opening, 'parts.hand.drawing': 'closed' },
        wrapped, braced, hesitation,
        check: pose(545, 497, 2, 22, 38, -127, 72, -49, -8, 7),
        letGo: { ...reach, 'parts.hand.drawing': 'open' },
        follow: pose(567, 489, 13, 9, -19, -10, retake ? -18 : 10, -5, -8, 7),
        recoil: pose(563, 489, 12, 16, -19, -24, 16, -7, -8, 7),
        relief: { ...pose(548, 486, 1, -6, 28, -44, -15, 3, -1, 0), 'parts.mouth.drawing': 'smile' },
        settle: retake
          ? pose(549, 488, 2, -2, 46, -40, -20, 5, -3, 2)
          : pose(549, 488, 2, -2, 35, -48, -12, 5, -3, 2),
      },
      beats: [
        { at: 0, pose: 'opening' }, { at: 'shelter', pose: 'wrapped' },
        { at: 'brace', pose: 'braced' }, ...hesitationBeats,
        { at: 'release', pose: 'letGo' },
        { at: after(retake ? 2 / 24 : 0.16), pose: 'follow' },
        { at: after(0.50), pose: 'recoil' }, { at: after(0.93), pose: 'relief' },
        { at: after(1.22), pose: 'settle' },
      ],
      secondary: [
        { channel: 'parts.scarf.rotation', amplitude: 14, period: 0.53, phase: 0.12 },
        { channel: 'parts.scarf.scaleX', amplitude: 0.11, period: 0.77 },
        { channel: 'parts.feelers.rotation', amplitude: 5, period: 0.57, phase: 0.2 },
        { channel: 'parts.farWing.rotation', amplitude: 5, period: 0.83, phase: 0.34 },
        { channel: 'parts.wing.rotation', amplitude: 3.5, period: 0.72, phase: 0.12 },
      ],
    },
  }, {
    id: 'heel', asset: 'boot',
    path: [0, 6].map(at => ({ at, to: 'character.boot', anchor: 'sole' })),
    tracks: { rotation: [key(0, -13), key(0.86, -15), key(1.25, 0)] },
  }];
}



