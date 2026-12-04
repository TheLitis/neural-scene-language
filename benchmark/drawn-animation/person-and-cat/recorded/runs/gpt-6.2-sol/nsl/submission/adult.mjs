import {
  at, between, brush, contour, exposure, joint, layer, line, linear, mark, motionTracks,
  oval, path, poses, radial, turn, xy,
} from './drawing.mjs';

const ink = '#342d38';
const seam = '#71403d';
const skinInk = '#613d39';
const skin = '#cf8c69';
const fingerLight = '#f0b185';
const hair = '#362f3a';
const trouserInk = '#292d39';
const coatOutline =
  'M-23 -66 Q-16 -75 1 -73 Q15 -72 22 -61 C24 -51 21 -40 20 -30 Q17 -20 21 -7 L27 10 Q22 17 10 16 L-1 13 Q-15 17 -32 10 Q-34 3 -32 -8 C-30 -25 -32 -38 -28 -55 Q-28 -61 -23 -66 Z';

const paints = {
  jacket: linear(-37, -66, 30, -39, [[0, '#934d47'], [.42, '#bf6451'], [.78, '#d17b60'], [1, '#e1936b']]),
  sleeve: linear(438, 339, 523, 375, [[0, '#c46a53'], [.55, '#d28060'], [1, '#e79c72']]),
  farSleeve: linear(405, 337, 480, 388, [[0, '#8a4846'], [1, '#b96350']]),
  pants: linear(409, 346, 477, 435, [[0, '#4b4d60'], [.53, '#43475a'], [1, '#333a4b']]),
  farPants: linear(406, 354, 427, 437, [[0, '#414452'], [1, '#303745']]),
  face: linear(-15, 11, 24, 2, [[0, '#b97559'], [.67, '#db9973'], [1, '#efb185']]),
  shadow: radial([[0, '#17252f', .78], [.51, '#26303a', .51], [1, '#292f38', 0]]),
};

function sleeve(upper, lower, hand, distant = false) {
  const u = at(upper);
  const l = at(lower);
  const w = at(hand);
  const color = distant ? '@farSleeve' : '@sleeve';
  return [
    contour([
      ['M', u(-6, -8)],
      ['C', u(5, -13), u(24, -13), between(u(43, -11), l(1, -9))],
      ['C', l(16, -10), l(34, -8), w(-2, -5)],
      ['Q', w(1, -1), w(-2, 5)],
      ['C', l(32, 8), l(14, 11), between(u(43, 11), l(2, 11))],
      ['Q', u(19, 13), u(1, 12)],
      ['Q', u(-10, 10), u(-6, -8)], ['Z'],
    ], color, ink, 1.65),
    contour([
      ['M', u(12, -9)], ['Q', u(26, -10), between(u(42, -8), l(3, -7))],
      ['Q', l(21, -6.5), w(-7, -4.3)],
    ], 'none', distant ? '#cb7d65' : '#f5ae81', 1.25, .65),
    contour([
      ['M', u(12, 8)], ['Q', u(30, 9), between(u(42, 8.5), l(2, 8))],
      ['Q', l(23, 8), w(-7, 4.5)],
    ], 'none', seam, 1.1, .84),
    contour([
      ['M', between(u(39, 8), l(-4, 8))], ['Q', l(5, 5), l(12, 5)],
      ['M', l(5, 8)], ['L', l(14, 7)],
    ], 'none', seam, .95, .75),
    contour([
      ['M', w(-5.4, -5.3)], ['Q', w(-3, -.3), w(-6, 5.2)],
    ], 'none', '#864a41', 1.45),
    contour([
      ['M', u(10, -5.9)], ['Q', u(17, -8), u(23, -7.5)],
      ['M', l(16, 5.2)], ['Q', l(24, 5.9), l(27, 4.5)],
      ['M', w(-4.3, -3.4)], ['L', w(-3.4, -2.6)],
    ], 'none', '#efad82', .8, distant ? .4 : .7),
  ];
}

function trousers(thigh, calf, shoe, distant = false) {
  const t = at(thigh);
  const c = at(calf);
  const f = at(shoe);
  return [
    contour([
      ['M', t(-11, -16)],
      ['C', t(7, -17), t(38, -15), between(t(56, -12), c(3, -11))],
      ['C', c(22, -11), c(40, -8), f(6.5, -9.5)],
      ['L', f(-7, -9)],
      ['C', c(36, 8), c(19, 10), between(t(56, 12), c(1, 12))],
      ['Q', t(30, 14), t(5, 15)], ['Q', t(-7, 14), t(-11, -16)], ['Z'],
    ], distant ? '@farPants' : '@pants', trouserInk, 1.75),
    contour([
      ['M', t(9, -12)], ['Q', t(38, -11), between(t(56, -9), c(5, -8))],
      ['Q', c(28, -6), f(4, -13)],
    ], 'none', distant ? '#656573' : '#8e7c7c', 1.2, .67),
    contour([
      ['M', t(42, 8)], ['Q', between(t(52, 4), c(-5, 4)), c(12, 8)],
      ['M', c(31, 5)], ['Q', c(39, 1), f(-4.5, -13)],
    ], 'none', '#252e3d', 1.25, .73),
  ];
}

function boot(distant) {
  const upper = distant ? '#493f49' : '#65504d';
  const patch = distant ? '#66565a' : '#897061';
  return [
    path('M-8 -14 Q-2 -16 7 -14 L8 -8 Q13 -7 21 -6 Q28 -5 28 -1 L26 1.1 Q9 2.1 -10 .1 Q-12 -5 -8 -14 Z',
      upper, '#2b2c37', 1.55),
    path('M-10 -3 Q-2 -.8 10 -1 Q21 -.6 28 -2 L28 .25 Q25 2.7 13 2.5 L-9 2 Q-12 1 -10 -3 Z',
      '#2d303a', '#252b36', .85),
    path('M8 -8 Q12 -7.5 19 -6.7 Q26 -5.9 26 -3.2 Q17 -2.7 12 -3.2 Z', patch),
    brush('#d0a589', [[11, -6.8, 0], [15, -6.2, 1.2], [21, -5.6, .9], [24, -4.8, 0]], .8),
    line('M-7 -11 Q-2 -12 5 -11 M-4 -9 L4 -9 M-3 -7 L6 -7', '#b4907e', .8, .77),
    line('M-8 .4 Q-3 1 4 .8 M9 1 Q15 1.3 20 .7', '#9c8274', .75, .62),
  ];
}

function jacket() {
  return [
    path(coatOutline, '@jacket', ink, 1.85),
    path('M-23 -63 Q-27 -53 -26 -41 Q-24 -22 -28 -13 Q-32 -2 -29 8 Q-21 13 -11 11 Q-19 6 -18 -3 Q-13 -21 -16 -37 Q-18 -51 -12 -62 Z',
      '#8e4a46', null, 1, .79),
    path('M11 -57 Q21 -54 19 -37 Q18 -23 18 -13 L23 7 Q19 10 14 9 Q10 -4 10 -19 L9 -44 Z',
      '#e18a67', null, 1, .55),
    path('M-11 -71 Q0 -78 13 -70 L16 -61 Q4 -56 -10 -61 L-21 -65 Z', '#5b535c', ink, 1.25),
    path('M-18 -69 Q-11 -76 3 -75 Q10 -75 15 -71 L17 -63 Q9 -61 -2 -64 Q-10 -62 -18 -65 Z',
      '#617e79', '#3b4e56', 1.4),
    line('M-15 -68 Q-6 -71 2 -70 M-8 -65 L9 -66 M11 -71 L13 -67', '#b3ad89', 1, .72),
    path('M-13 -65 L-3 -61 L-12 -51 Q-17 -54 -19 -61 Z M7 -63 L16 -63 L16 -54 L11 -52 Z',
      '#d48461', seam, 1),
    line('M-2 -58 Q4 -40 3 -20 Q2 -1 8 11 M8 -51 Q10 -35 8 -24', seam, 1.35, .9),
    line('M-1 -54 Q5 -40 5 -28 M-27 6 Q-21 10 -10 10 M11 13 Q17 14 23 10', '#eea178', 1.05, .69),
    path('M-24 -27 Q-13 -23 -5 -28 L-6 -8 Q-15 -2 -25 -10 Z', '#a45648', seam, 1.15),
    line('M-23 -24 Q-14 -20 -6 -24 M-22 -13 L-20 -9 Q-14 -7 -8 -10', '#e49770', .9, .74),
    line('M-27 -12 Q-24 -16 -22 -16 M-24 -9 L-23 -11 M-20 -59 Q-16 -57 -15 -54 M-29 1 L-28 -2 M14 8 L17 7',
      '#754943', .85, .55),
    brush('#ecc298', [[-25, -5, 0], [-24.5, -2, .85], [-23.8, .2, .60], [-22.3, 1.5, 0]], .68),
    oval(8, -44, 1.45, 1.55, '#634344'), oval(8.6, -44.4, .55, .55, '#ecac77'),
    oval(8, -30, 1.35, 1.42, '#634344'), oval(8.5, -30.4, .52, .55, '#ecac77'),
    oval(8, -16, 1.38, 1.52, '#634344'), oval(8.4, -16.4, .53, .58, '#ecac77'),
  ];
}

function collarEnd() {
  return [
    path('M-1 -1 Q-10 3 -10 10 Q-14 17 -19 20 Q-12 22 -9 24 Q-2 17 1 9 L4 1 Z',
      '#536e6c', '#3a4c55', 1.1),
    line('M-4 4 Q-6 15 -14 20 M-8 20 L-11 23', '#a3a383', .9, .69),
  ];
}

function head() {
  return [
    path('M-11 16 Q-7 11 9 10 L14 27 Q7 35 -7 29 Q-6 22 -11 16 Z', '#ac6a59', skinInk, 1.4),
    path('M-20 1 C-27 -8 -23 -21 -16 -27 Q-11 -31 -5 -30 Q1 -36 11 -29 Q21 -30 24 -21 Q27 -19 25 -14 L15 5 L-10 23 Q-21 22 -24 13 Z',
      hair, ink, 1.75),
    path('M-14 -3 Q-12 -19 -1 -22 Q14 -25 20 -16 Q23 -11 22 -6 L28 1 Q29 4 25 5 L22 6 Q23 10 20 11 Q23 13 20 16 Q18 22 11 23 Q0 23 -6 15 Q-11 15 -14 10 Z',
      '@face', skinInk, 1.55),
    path('M-11 -3 Q-7 -8 -3 -5 Q-1 -3 -2 1 Q-6 2 -6 8 Q-7 14 -11 14 Q-17 11 -17 5 Q-17 0 -11 -3 Z',
      '#cd896a', skinInk, 1.15),
    line('M-12 3 Q-9 0 -7 3 Q-11 4 -9 7 M-12 10 Q-11 12 -8 12', '#995c55', .95),
    oval(-9.8, 12.6, 1.8, 1.9, '#e4bd7b'),
    path('M-20 -4 Q-21 -16 -13 -24 Q-6 -30 3 -27 Q11 -31 17 -24 Q24 -25 25 -17 Q22 -13 18 -12 Q19 -18 13 -19 Q8 -18 6 -13 Q3 -12 1 -14 Q-1 -9 -5 -9 Q-8 -9 -9 -3 Q-15 -8 -19 2 Z',
      hair),
    brush('#6a5153', [[-20, -10, 0], [-16, -21, 1.9], [-10, -26, 1.9], [-1, -27, 0]], .92),
    brush('#96675d', [[-11, -21, 0], [-4, -26, 1.65], [3, -27, 1.3], [9, -26, 0]], .9),
    brush('#b38269', [[5, -26, 0], [13, -27, 1.25], [19, -24, 1.45], [21, -21, 0]], .76),
    line('M-20 9 Q-21 18 -15 20 M-18 -13 Q-14 -18 -11 -18', '#796060', .95, .68),
    path('M19 -2 Q21 -3 22 -2 L26 2 Q24 3 21 3 Z', '#f3bd8f', null, 1, .51),
    path('M6 3 Q11 1 16 4 Q17 7 11 9 Q6 9 4 7 Z', '#c37463', null, 1, .48),
    line('M22 8 Q20 7 18 8', '#915a4d', .8, .81),
    line('M11 20 Q17 20 19 17', '#f2b48a', .85, .79),
  ];
}

const openEye = [
  brush('#533938', [[8, -8, 0], [11, -10.2, 1.9], [16, -9.4, 1.46], [19, -8, 0]]),
  path('M9.3 -5 Q14 -7.7 18 -4.5 Q14.4 -1 10 -3.5 Z', '#e6b29a'),
  line('M9.5 -4.5 Q14.6 -6.6 18 -4.4', '#573939', 1.1),
  oval(15.7, -4.15, 1.45, 1.7, '#463039'),
  oval(16.1, -4.7, .45, .42, '#f5d2ac'),
];
const focusedEye = [
  brush('#533938', [[8, -7.9, 0], [11.8, -8.6, 1.75], [16, -7.9, 1.35], [19, -7.2, 0]]),
  path('M9.2 -4.6 Q14.3 -5.9 18 -3.8 Q14.5 -1 10 -3.4 Z', '#dca38b'),
  line('M9.5 -4.2 Q14 -5.8 18 -3.5', '#58383b', 1.1),
  oval(15.4, -3.2, 1.52, 1.35, '#453138'),
];
const contentEye = [
  brush('#533938', [[8, -7.7, 0], [11.4, -8.4, 1.55], [15.9, -8.0, 1.12], [19, -7.3, 0]]),
  line('M9.5 -3.7 Q13.5 -1.6 17.5 -3.8', '#58383b', 1.18),
];

function palm(style) {
  if (style === 'loose') return [
    path('M-3 -4.8 L3 -5.1 Q6 -5.5 10 -4 Q15 -2 16.8 1 Q18.1 3.2 15.4 4 Q17.1 6 14.6 7.3 Q11.7 7.7 8.4 6.4 Q5 5.5 2 4.8 L-3 4.8 Z',
      skin, skinInk, 1.25),
    line('M4 -2 Q8 -2.4 10.1 1.7 M11 3 Q14 3.2 15 4.1 M9.4 5 L12.9 6.1', '#9e5d53', .85),
    line('M-1 -3.6 Q5 -4.2 9 -3.2', fingerLight, 1.05),
  ];
  const stroking = style === 'stroke';
  return [
    path(stroking
      ? 'M-3 -4.9 L3 -4.9 Q7 -3.7 11 -5.3 Q15 -8.3 20.5 -10 Q24 -11 24 -8.8 Q23.1 -7.2 19.9 -5.5 Q23.1 -6.2 25.2 -6 Q27.1 -5.5 26.4 -4 Q25.4 -2.6 22.4 -2 Q24.9 -1.8 24.7 -.4 Q24.1 1.4 20.7 1.9 Q19.4 4.1 15.7 4.6 Q9.9 7.8 3.2 5.7 L-3 4.9 Z'
      : 'M-3 -4.9 L3 -4.9 Q7 -3.8 11 -6.3 Q15 -9.7 18 -9 Q20.2 -8.1 17.3 -5.2 Q14.5 -3.2 15 -2.8 Q23 -4.8 27.1 -4.4 Q29.6 -4.1 28.7 -2.3 Q27.2 -1 24.9 -1 Q27.5 -1 27.2 .7 Q26.1 2.2 22.3 2.7 Q23.0 4.4 19.2 5 Q16.4 6.8 10.2 7.2 Q5 7 2.6 5.3 L-3 4.9 Z',
      '#dc9a73', skinInk, 1.15),
    line(stroking ? 'M3 -3.6 Q8 -1.6 14 -6.2 Q19 -8.5 22 -9.3 M17.5 -3.7 L25 -5'
      : 'M3 -3.6 Q8 -2.5 12 -6 L16 -7.6 M16 -1.8 Q24 -3.9 27.7 -3.6', '#f9c099', .95, .91),
    line(stroking ? 'M7 3.2 Q12 3 15.5 .4 M18 1.7 L21.5 1.1 M19 -.8 L23 -2'
      : 'M6 3.6 Q11 3.5 14 1.8 M18.9 4 L22.4 2.4 M20 1 L25 -.8', '#a85f51', .76, .9),
    line('M2 4.9 Q8 7 12.7 5.7', fingerLight, .82, .64),
  ];
}

const offerWrist = [
  [0, 444, 352, 83, 'smooth'], [.87, 447, 351, 84, 'smooth'], [1.32, 447, 350, 82, 'smooth'],
  [1.5, 445, 350, 87, 'in'], [1.75, 452, 349, 73, 'smooth'], [2.02, 470, 354, 47, 'smooth'],
  [2.27, 499, 376, 11, 'out'], [2.52, 516, 389, -5, 'smooth'], [2.74, 515, 389, -7, 'smooth'],
  [3.30, 515, 389, -7, 'smooth'], [3.52, 515, 389, -8, 'smooth'], [3.67, 516, 387, -9, 'smooth'],
  [3.89, 519, 384, -11, 'smooth'], [4.12, 522, 380, -13, 'smooth'], [4.43, 534, 374, -9, 'smooth'],
  [4.50, 533, 379, -2, 'smooth'], [4.64, 522, 392, 8, 'smooth'],
  [4.81, 510, 398, 11, 'smooth'], [5.21, 507, 400, 16, 'smooth'],
  [6, 508, 400, 16],
];

const braceWrist = [
  [0, 417, 345, 87, 'smooth'], [1.4, 416, 344, 87, 'smooth'], [1.65, 425, 346, 67, 'smooth'],
  [1.95, 446, 363, 31, 'smooth'], [2.2, 464, 377, 16, 'smooth'], [2.45, 465, 379, 20, 'smooth'],
  [2.7, 465, 380, 19, 'smooth'], [3.34, 466, 379, 20, 'smooth'], [4.1, 468, 380, 19, 'smooth'],
  [4.76, 466, 382, 18, 'smooth'], [6, 466, 382, 18],
];

export function makeAdult() {
  const nearBoot = [454, 443];
  const farBoot = [397, 443];
  const rearBootTransform = { x: farBoot[0], y: farBoot[1], pivotX: 24, pivotY: 1.2 };
  const rearRoll = [
    [0, 0, 'smooth'], [1.28, 0, 'smooth'], [1.52, -1.5, 'in'], [1.84, 6, 'smooth'],
    [2.22, 21, 'out'], [2.45, 24, 'smooth'], [2.70, 21, 'smooth'],
    [4.65, 21, 'smooth'], [4.95, 19, 'smooth'], [6, 19],
  ];
  const offeredHand = layer('hand', palm('loose'), {
    role: 'contact',
    drawings: { open: { shapes: palm('open') }, brushCheek: { shapes: palm('stroke') } },
  });
  const adultLayers = [
    layer('groundShadow', [
      oval(433, 447, 68, 9, '@shadow'), oval(420, 446, 29, 4.8, '@shadow'), oval(468, 446.5, 34, 5, '@shadow'),
    ], { role: 'shadow' }),
    joint('hips', 430, 333), joint('torso', 0, 0, 'hips'),
    joint('farThigh', -8, -1, 'hips'), joint('farCalf', 56, 0, 'farThigh'),
    joint('nearThigh', 5, 1, 'hips'), joint('nearCalf', 56, 0, 'nearThigh'),
    layer('farTrousers', trousers('farThigh', 'farCalf', 'farBoot', true)),
    layer('farBoot', boot(true), { transform: rearBootTransform }),
    layer('nearTrousers', trousers('nearThigh', 'nearCalf', 'nearBoot')),
    layer('nearBoot', boot(false), { transform: { x: nearBoot[0], y: nearBoot[1] } }),
    joint('farShoulder', -13, -62, 'torso'), joint('farElbow', 41, 0, 'farShoulder'),
    layer('brace', sleeve('farShoulder', 'farElbow', 'braceHand', true)),
    layer('coat', jacket(), { parent: 'torso' }),
    layer('coatWeave', [], {
      parent: 'torso', clip: { type: 'path', d: coatOutline },
      details: [{
        kind: 'dash', seed: 'twill', count: 300, bounds: { x: -33, y: -76, width: 61, height: 94 },
        colors: ['#ffcc9e', '#743b40', '#8e4a46'], size: [.45, 2.4], angle: [58, 68], opacity: [.12, .31],
      }],
    }),
    layer('scarfTip', collarEnd(), { parent: 'torso', transform: { x: -14, y: -67 } }),
    layer('head', head(), { parent: 'torso', transform: { x: 2, y: -97 } }),
    layer('eyes', openEye, {
      parent: 'head', drawings: {
        focused: { shapes: focusedEye }, soft: { shapes: contentEye },
      },
    }),
    layer('mouth', [line('M16.4 12.5 Q18 13 20.9 12.3', '#865249', 1.02)], {
      parent: 'head', drawings: {
        smile: { shapes: [line('M15.5 12 Q18.4 14.3 21 12.1', '#825047', 1.12),
          line('M17 14.4 L19.4 14.1', '#f2ae83', .7)] },
      },
    }),
    layer('braceHand', palm('loose')),
    joint('shoulder', 12, -61, 'torso'), joint('elbow', 43, 0, 'shoulder'),
    layer('mainSleeve', sleeve('shoulder', 'elbow', 'hand')),
    joint('hand', 444, 352),
  ];

  const postures = [
    [0, 'waiting', [430, 333], 0, -6, -1],
    [0.58, 'still', [430, 333], -1, -6, -1],
    ['notice', 'lookDown', [431, 333], 3, 9, 1],
    [1.25, 'watch', [432, 334], 5, 10, 3],
    ['lower', 'loadBackFoot', [428, 336], 2, 12, -4],
    [1.73, 'bend', [426, 350], 10, 14, -8],
    [2.02, 'transfer', [425, 373], 20, 10, -10],
    [2.25, 'catchWeight', [421, 389], 27, 2, -8],
    ['offer', 'lowBrace', [419, 392], 29, -1, -5],
    [2.73, 'settleWeight', [420, 391], 27, 0, -1],
    ['sniff', 'wait', [420, 391], 27, 1, -1],
    [3.55, 'follow', [421, 391], 27, 1, -1],
    [3.91, 'soften', [422, 391], 27, -1, 0],
    [4.38, 'pet', [423, 391], 28, -2, 0],
    ['settle', 'rest', [421, 393], 26, -1, -1],
    [5.27, 'exhale', [421, 393.5], 25.5, -.8, -1],
    [6, 'quiet', [421.5, 393], 26, -.8, -1],
  ];
  const performance = poses(postures.map(([time, name, hip, lean, look, scarf]) => [
    time, name, { ...xy('hips', hip), ...turn('torso', lean), ...turn('head', look), ...turn('scarfTip', scarf) },
  ]));

  const guideTracks = {
    ...motionTracks('hand', offerWrist, ['x', 'y', 'rotation']),
    ...motionTracks('braceHand', braceWrist, ['x', 'y', 'rotation']),
  };
  const leg = (id, chain, to) => ({
    id, actor: 'adult', anchor: id, chain, to, start: 0, end: 6, bend: -1,
  });
  const arm = (id, chain, to) => ({
    id, actor: 'adult', anchor: id, chain, to, start: 0, end: 6, bend: 1,
  });
  return {
    asset: {
      paints, layers: adultLayers,
      anchors: {
        leftSole: mark('farCalf', 59, 0), rightSole: mark('nearCalf', 59, 0),
        braceWrist: mark('farElbow', 40, 0), reachWrist: mark('elbow', 42, 0),
        face: mark('head', 15, 5), leftBoot: mark('farBoot', 14, -2), rightBoot: mark('nearBoot', 15, -2),
      },
    },
    actor: {
      id: 'adult', asset: 'adultDrawing',
      tracks: { ...guideTracks, ...motionTracks('farBoot', rearRoll, ['rotation']) }, performance,
      exposures: {
        eyes: exposure([[0, 'default'], [.53, 'soft'], [.65, 'default'], ['notice', 'focused'],
          [5.12, 'soft'], [5.31, 'focused']]),
        mouth: exposure([[0, 'default'], [3.92, 'smile']]),
      },
    },
    handAsset: {
      layers: [offeredHand],
      anchors: {
        wrist: mark('hand', 0, 0), palm: mark('hand', 12, 2),
        fingertips: mark('hand', 24, -2), strokePad: mark('hand', 21, -6),
      },
    },
    handActor: {
      id: 'openHand', asset: 'handDrawing',
      path: [0, 6].map(at => ({ at, anchor: 'wrist', to: 'adult.reachWrist' })),
      tracks: motionTracks('hand', offerWrist.map(([time, , , angle, ease]) => [time, angle, ease]), ['rotation']),
      exposures: { hand: exposure([[0, 'default'], [2.25, 'open'], [4.12, 'brushCheek'], [4.69, 'open']]) },
    },
    points: {
      rightFooting: { x: nearBoot[0], y: nearBoot[1] },
    },
    contacts: [
      leg('leftSole', ['farThigh', 'farCalf'], 'targets.rearBoot'),
      leg('rightSole', ['nearThigh', 'nearCalf'], 'rightFooting'),
      arm('braceWrist', ['farShoulder', 'farElbow'], 'targets.braceHand'),
      arm('reachWrist', ['shoulder', 'elbow'], 'targets.hand'),
    ],
    visibility: [
      { id: 'offeredPalm', target: 'openHand.palm', start: 'offer', end: 'approach', margin: 20, radius: 2, minInk: .9 },
      { id: 'handAtFirstTouch', target: 'openHand.fingertips', start: 'cheek', end: 4.05,
        margin: 20, radius: 1.25, minInk: .85 },
      { id: 'visibleStroke', target: 'openHand.strokePad', start: 'stroke', end: 4.63,
        margin: 20, radius: 1, minInk: .9 },
      { id: 'adultExpression', target: 'adult.face', start: 0, end: 6, margin: 20, radius: 2, minInk: .9 },
      { id: 'rearBoot', target: 'adult.leftBoot', start: 0, end: 6, margin: 24, radius: 1, minInk: .85 },
      { id: 'forwardBoot', target: 'adult.rightBoot', start: 0, end: 6, margin: 24, radius: 1, minInk: .85 },
    ],
    targets: [{ id: 'hand' }, { id: 'braceHand' }, { id: 'rearBoot', transform: rearBootTransform }],
    guideTracks: { ...guideTracks, ...motionTracks('rearBoot', rearRoll, ['rotation']) },
  };
}
