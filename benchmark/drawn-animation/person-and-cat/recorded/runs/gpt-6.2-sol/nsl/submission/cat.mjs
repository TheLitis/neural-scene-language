import {
  at, between, brush, contour, exposure, joint, layer, line, linear, mark, motionTracks,
  oval, path, poses, radial, turn, xy,
} from './drawing.mjs';

const ink = '#3d333a';
const furInk = '#805f52';
const dark = '#63555c';
const charcoal = '#554a57';
const fur = '#edcca1';
const cream = '#f6dfb4';

const paints = {
  fur: linear(0, -31, 0, 25, [[0, '#f4d8ac'], [.48, '#e8c599'], [.77, '#d6a982'], [1, '#c09476']]),
  mask: linear(-17, -25, 16, 20, [[0, '#b78c70'], [.50, '#a97d68'], [1, '#8e6760']]),
  ginger: linear(67, -31, 71, 22, [[0, '#d2a06f'], [.47, '#c28a61'], [1, '#b67c5c']]),
  shadow: radial([[0, '#202a30', .78], [.55, '#26303a', .46], [1, '#252f39', 0]]),
};

function felineBody() {
  const s = at('scapula');
  const h = at('rump');
  const b = at('mass');
  const n = at('head');
  return [
    contour([
      ['M', n(13, -7)],
      ['C', n(25, -13), s(4, -15), s(14, -17)],
      ['C', b(50, -19), h(-8, -24), h(6, -19)],
      ['C', h(21, -17), h(25, -5), h(21, 6)],
      ['C', h(19, 16), h(6, 22), h(-5, 17)],
      ['C', b(54, 18), s(25, 11), s(11, 16)],
      ['C', s(-2, 20), n(20, 23), n(11, 15)], ['Z'],
    ], '@fur', ink, 1.7),
    contour([
      ['M', s(10, -15)], ['C', b(46, -18), h(-12, -22), h(1, -19)],
      ['C', h(-2, -15), h(8, -11), h(-4, -6)],
      ['C', b(54, -3), b(46, -4), b(43, 4)],
      ['C', b(39, 8), s(17, 7), s(16, 0)],
      ['C', s(17, -7), s(9, -8), s(10, -15)], ['Z'],
    ], dark),
    contour([
      ['M', h(3, -19)], ['C', h(18, -19), h(23, -10), h(21, 1)],
      ['Q', h(20, 10), h(12, 14)],
      ['C', h(6, 12), h(14, 6), h(10, 4)],
      ['C', h(7, 0), h(-2, 5), h(-3, 0)],
      ['C', h(-5, -4), h(3, -6), h(4, -10)], ['Q', h(8, -12), h(3, -19)], ['Z'],
    ], '@ginger'),
    contour([
      ['M', n(20, 8)], ['C', s(-1, 8), s(9, 20), s(17, 14)],
      ['C', s(22, 10), s(19, 5), s(14, 3)],
      ['C', s(8, -2), s(1, -6), n(20, -1)], ['Z'],
    ], '#f2d5a7', null, 1, .77),
    contour([
      ['M', s(10, -15)], ['C', b(46, -15), h(-8, -20), h(5, -17)],
      ['Q', h(13, -16), h(18, -11)],
    ], 'none', '#efc391', 1.2, .82),
    contour([
      ['M', h(6, -12)], ['Q', h(13, -13), h(17, -8)],
      ['M', h(7, -7)], ['Q', h(13, -8), h(17, -4)],
      ['M', h(12, -1)], ['Q', h(15, -1), h(18, 2)],
    ], 'none', '#926354', 1.1, .68),
    contour([
      ['M', s(-3, 12)], ['Q', s(2, 17), s(6, 14)],
      ['M', h(-8, 14)], ['Q', h(-1, 17), h(3, 15)],
    ], 'none', furInk, 1.1, .68),
    contour([
      ['M', s(12, -9)], ['Q', s(15, -12), s(18, -12)],
      ['M', s(26, -11)], ['Q', s(29, -13), s(33, -13)],
      ['M', h(-11, -9)], ['Q', h(-8, -11), h(-5, -11)],
      ['M', h(8, 10)], ['Q', h(10, 9), h(11, 6)],
    ], 'none', '#efc39e', .77, .70),
  ];
}

function tail() {
  const root = at('tailRoot');
  const hinge = at('tailHinge');
  const curl = at('tailCurl');
  return [
    contour([
      ['M', root(-4, -5)],
      ['C', root(10, -7), root(20, -6), between(root(32, -5), hinge(1, -5))],
      ['C', hinge(11, -5), between(hinge(26, -5), curl(-7, -4), .58), between(hinge(30, -5), curl(1, -4))],
      ['C', between(hinge(36, -5), curl(7, -4), .65), curl(19, -4), curl(23, -2)],
      ['Q', curl(28, 1), curl(25, 4)],
      ['C', curl(21, 7), between(hinge(39, 5), curl(8, 4), .73), between(hinge(30, 5), curl(0, 4))],
      ['C', between(hinge(24, 6), curl(-7, 4), .55), hinge(9, 6), between(root(31, 6), hinge(0, 6))],
      ['C', root(19, 8), root(8, 8), root(-4, 5)], ['Z'],
    ], '#846660', ink, 1.6),
    contour([
      ['M', curl(7, -4.1)], ['C', curl(15, -4.7), curl(21, -4.1), curl(25, -.9)],
      ['Q', curl(28, 2.2), curl(24.4, 4.6)],
      ['Q', curl(18, 5.3), curl(8, 4.3)], ['Q', curl(12, 0), curl(7, -4.1)], ['Z'],
    ], charcoal),
    contour([
      ['M', root(3, -4)], ['Q', root(21, -3), between(root(31, -3), hinge(2, -3.2))],
      ['Q', hinge(23, -4), curl(6, -3.5)],
    ], 'none', '#c69a7f', 1.2, .82),
    contour([
      ['M', hinge(10, -4)], ['Q', hinge(13, 1), hinge(12, 4.6)],
      ['M', hinge(20, -5.2)], ['Q', hinge(24, .3), hinge(23, 3.8)],
    ], 'none', '#5e4d59', 1.4, .75),
  ];
}

function ear(distant) {
  return distant ? [
    path('M-7 6 Q-9 -6 -7 -22 Q-7 -26 -4 -24 Q3 -20 11 -7 L12 3 Z', '#a97d6a', ink, 1.5),
    path('M-4 -20 Q2 -17 7 -7 L-4 -2 Q-6 -9 -4 -20 Z', '#826063'),
    line('M-4 -19 Q1 -15 5 -9', '#ecb595', .9, .69),
  ] : [
    path('M-11 5 Q-11 -7 -7 -24 Q-6 -29 -3 -25 Q7 -19 13 -10 Q15 -4 13 3 L7 7 Z',
      charcoal, ink, 1.6),
    path('M-7 -2 Q-8 -10 -4 -22 Q5 -17 10 -9 L8 0 Q1 -3 -7 -2 Z', '#ac7f76'),
    brush('#dfaa8b', [[-5, -20, 0], [-4.3, -15, 1.15], [-5, -9, 1.35], [-7, -5, 0]], .91),
    line('M8 -8 Q4 -8 2 -5 M6 -9 Q3 -11 1 -11', '#6f595b', .85, .8),
  ];
}

function face(pressed = false) {
  return [
    path(pressed
      ? 'M-23 -10 Q-20 -17 -11 -21 Q-4 -23 2 -21 Q12 -23 20 -16 Q25 -11 24 -4 Q27 4 23 10 L25 13 L20 13 L20 17 L15 17 Q10 24 4 24 Q-6 24 -12 21 Q-19 18 -22 13 Q-28 11 -28 7 Q-31 6 -29 1 Q-26 -4 -23 -10 Z'
      : 'M-23 -10 Q-20 -17 -11 -21 Q-4 -23 2 -21 Q12 -23 20 -16 Q25 -11 24 -4 Q27 4 23 10 L25 13 L20 13 L20 17 L15 17 Q10 23 4 23 Q-5 23 -11 20 Q-18 17 -21 14 Q-27 12 -28 7 Q-31 6 -29 1 Q-26 -4 -23 -10 Z',
      '@fur', ink, 1.7),
    path('M-21 -10 Q-17 -18 -9 -21 Q-6 -22 -1 -21 Q-4 -16 -2 -12 Q-3 -8 -9 -5 Q-10 -2 -10 3 Q-12 9 -20 9 Q-25 7 -26 2 Q-25 -4 -21 -10 Z',
      '@mask'),
    path('M3 -21 Q12 -22 20 -16 Q23 -12 23 -7 Q21 -4 17 -3 Q9 -4 6 -9 Q3 -13 3 -21 Z', charcoal),
    path(pressed
      ? 'M-29 2 Q-24 -1 -20 4 Q-16 8 -11 6 Q-5 4 -2 9 Q1 14 -6 18 Q-15 21 -22 13 Q-28 11 -28 7 Z'
      : 'M-29 2 Q-24 -1 -20 4 Q-16 9 -11 7 Q-5 6 -4 11 Q-2 16 -9 18 Q-16 20 -22 15 Q-28 12 -28 7 Z',
      cream),
    path('M-2 18 Q6 21 12 16 Q18 18 20 13 Q17 22 6 22 Q-2 23 -9 19 Z', '#c49376', null, 1, .65),
    brush('#ffe5bd', [[-21, -12, 0], [-16, -16, 1.55], [-8, -19, 1.6], [-3, -18.5, 0]], .81),
    line('M23 -5 Q22 2 24 6 M20 9 Q18 12 15 13 M12 16 L9 18', '#f9d3a6', .95, .63),
    path('M-29 2 Q-26 .5 -22 3 Q-22 6 -25.1 7.3 Q-28.3 7 -29 5 Z', '#724d53', '#493843', .9),
    line('M-27.9 2.9 Q-25.5 2.0 -23.8 3.1', '#e69c8c', .83),
    line('M-25.3 7 Q-25 10 -23 11.1 Q-21.4 12 -19.2 11', '#72525a', .91),
    oval(-18.5, 7.1, .77, .70, '#9d6d66'),
    oval(-14.9, 7.8, .70, .62, '#a47466'),
    oval(-17, 10.1, .65, .61, '#a47466'),
    line('M-7 12 L-5 11 M-5 14 L-2 12 M-3 15 L0 14 M10 -14 Q14 -13 16 -11 M11 -17 L15 -15',
      '#f2d5a9', .82, .71),
  ];
}

const eye = [
  line('M-19 -5.2 Q-12.8 -10.7 -5.5 -6', '#493b42', 1.3),
  path('M-19 -4.9 Q-14 -7.5 -7 -4.7 Q-10.2 .7 -15.6 -.4 Q-18.2 -.8 -19 -4.9 Z',
    '#afbb88', '#55454a', .95),
  path('M-15.6 -6.1 Q-13.1 -6 -13.3 -3.6 Q-13.5 -1.3 -15.3 -.5 Q-16.7 -3.1 -15.6 -6.1 Z', '#303c3e'),
  oval(-15.4, -4.85, .82, .64, '#f9e3b6'),
];
const watchingEye = [
  line('M-19.5 -5.2 Q-13.4 -11 -5.4 -6.7', '#493b42', 1.3),
  path('M-19.8 -4.7 Q-15.4 -9.1 -7 -5.2 Q-10.2 .9 -15.6 -.4 Q-19 0 -19.8 -4.7 Z',
    '#afbb88', '#55454a', .95),
  path('M-18.2 -6 Q-15.1 -6.9 -15.3 -3.8 Q-15.5 -1.7 -17.3 -.7 Q-19.1 -2.7 -18.2 -6 Z', '#303c3e'),
  oval(-17.7, -5.1, .77, .63, '#f9e3b6'),
];
const halfEye = [
  path('M-19 -4.2 Q-13.2 -4.6 -7 -3.8 Q-10.2 -.7 -14.6 -.9 Q-17.8 -1.1 -19 -4.2 Z',
    '#a5aa7c', '#57474a', .92),
  line('M-14.9 -4.1 Q-15.3 -2.7 -14.8 -1.6', '#3c3b42', 1.15),
];
const shutEye = [
  brush('#503f45', [[-20, -3.7, 0], [-16.5, -2.1, 1.45], [-12.5, -1.8, 1.55],
    [-8, -3.2, 1.1], [-6.6, -4.2, 0]]),
  line('M-17.2 -1.8 L-18.5 -.2', '#705155', .68, .84),
];

function whiskers(spread) {
  return [
    brush('#fae3c2', [[-17, 7, .35], [-23, 5 + spread, .94], [-36, 3 + spread, .68], [-42, 4 + spread, 0]], .94),
    brush('#f6dfb8', [[-18, 9.5, .45], [-28, 9.1 + spread, .88], [-38, 12 + spread, .66], [-42, 14 + spread, 0]], .97),
    brush('#b78e79', [[-15, 11, .38], [-24, 14, .87], [-29, 17 + spread, .62], [-33, 22 + spread, 0]], .91),
  ];
}

function paw(pigment, distant) {
  return [
    path('M-5 -7 Q-2 -8 3.8 -7 L5 -3 Q5.5 .4 1.1 .7 L-7.9 .6 Q-11 .2 -10.2 -2.6 Q-9.4 -5.7 -5 -7 Z',
      pigment, ink, distant ? 1.1 : 1.25),
    line('M-7.4 -3.25 Q-8.8 -2 -8.6 -.4 M-4.4 -3.5 Q-5.3 -2.3 -5 -.2', furInk, .82, .88),
    line('M-8.8 -.1 Q-4.3 .4 2.8 -.1', distant ? '#bea08a' : '#f7dabb', .7, .67),
  ];
}

function leg(upper, lower, foot, hind, distant) {
  const u = at(upper);
  const l = at(lower);
  const f = at(foot);
  const broad = hind ? 12 : 8.5;
  const link = hind ? 26 : 25;
  const color = distant ? '#a48677' : hind ? '#c69670' : '#ebcba0';
  return [
    contour([
      ['M', u(-8, -broad + 1)],
      ['C', u(4, -broad - 2), u(17, -broad + 1), between(u(link, -6.2), l(1, -5.5))],
      ['Q', l(12, -4.9), f(4, -4)],
      ['L', f(-5, -5.1)],
      ['C', l(20, 5), l(12, 5.4), between(u(link, 6.4), l(1, 5.9))],
      ['Q', u(17, broad - 4), u(5, broad)],
      ['Q', u(-9, broad), u(-8, -broad + 1)], ['Z'],
    ], color, ink, 1.35),
    contour([
      ['M', u(5, -broad + 2)], ['Q', u(18, -broad + 2), between(u(link, -3.8), l(4, -3.6))],
      ['Q', l(16, -2.7), f(2.4, -5.5)],
    ], 'none', distant ? '#c7a48a' : '#f7d6a6', 1.1, .88),
    contour([
      ['M', u(17, broad - 6)], ['Q', between(u(link - 2, 4.5), l(0, 4.3)), l(10, 4.2)],
    ], 'none', furInk, 1, .76),
  ];
}

// Each lift has its own recovery arc. Between these arcs each paw target remains fixed in scene space.
function footfalls(initialX, ground, steps) {
  const rows = [[0, initialX, ground]];
  let previous = initialX;
  for (const [lift, plant, x, height] of steps) {
    const span = plant - lift;
    const change = x - previous;
    rows.push(
      [lift, previous, ground, 'in'],
      [lift + span * .29, previous + change * .20, ground - height * .83, 'linear'],
      [lift + span * .59, previous + change * .66, ground - height, 'out'],
      [lift + span * .83, previous + change * .94, ground - height * .46, 'linear'],
      [plant, x, ground],
    );
    previous = x;
  }
  return rows;
}

const feet = [
  { id: 'farFore', parent: 'scapula', origin: [6, 0], dark: true,
    rows: footfalls(707, 439, [[1.87, 2.12, 663, 9], [2.26, 2.52, 626, 9], [2.69, 2.94, 601, 7]]) },
  { id: 'farHind', parent: 'rump', origin: [8, 1], hind: true, dark: true,
    rows: footfalls(771, 440, [[2.00, 2.25, 722, 10], [2.41, 2.69, 684, 9], [2.86, 3.08, 666, 5],
      [3.51, 3.75, 655, 5]]) },
  { id: 'nearFore', parent: 'scapula', origin: [0, 3],
    rows: footfalls(691, 446, [[1.68, 1.96, 664, 12], [2.09, 2.37, 630, 11], [2.50, 2.78, 599, 9],
      [2.87, 3.10, 589, 5], [3.31, 3.66, 576, 7]]) },
  { id: 'nearHind', parent: 'rump', origin: [0, 4], hind: true,
    rows: footfalls(751, 447, [[1.88, 2.13, 730, 13], [2.29, 2.57, 693, 11], [2.70, 2.99, 660, 9],
      [3.75, 4.05, 647, 6]]) },
];

export function makeCat() {
  const massRows = [
    [0, 680, 398, 'smooth'], [1.50, 680, 398, 'smooth'],
    [1.72, 677, 398, 'linear'], [1.95, 663, 398.2, 'linear'],
    [2.14, 650, 396.8, 'linear'], [2.35, 632, 398, 'linear'],
    [2.53, 620, 396.8, 'linear'], [2.70, 607, 397.8, 'linear'],
    [2.86, 594, 398, 'out'], [3.10, 585, 399, 'smooth'], [3.30, 585, 399, 'smooth'],
    [3.63, 576, 397, 'out'], [3.86, 574, 396, 'smooth'], [4.23, 571, 396.3, 'smooth'],
    [4.55, 574, 399.5, 'smooth'], [4.80, 575, 401, 'smooth'],
    [5.26, 575, 402, 'smooth'], [6, 575, 401.4],
  ];

  const postureRows = [
    // Head position and tilt, stepping shoulder, hip pitch, then the three tail joints.
    [0, 'wary', [2, -15, -13], [19, -3], [72, -3, 2], [-18, -18, -19]],
    [.22, 'hear', [2, -15, -13], [19, -3], [72, -3, 2], [-18, -18, -19]],
    ['swivel', 'look', [-5, -21, 5], [19, -3], [72, -3, 2], [-20, -20, -25]],
    [.86, 'study', [-5, -19, 0], [19, -3], [72, -3, 2], [-23, -18, -27]],
    [1.46, 'decide', [-3, -18, -5], [19, -3], [72, -3, 1], [-33, -10, -27]],
    [1.72, 'lead', [-7, -19, -3], [17, -3], [72, -2, 4], [-48, -9, -26]],
    [1.96, 'firstLanding', [-3, -17, -7], [19, -5], [72, -3, -3], [-48, -11, -21]],
    [2.14, 'firstPassing', [-2, -18.5, -4], [22, -2], [73, -6, 2], [-46, -17, -22]],
    [2.36, 'secondLanding', [-6, -19, -2], [17, -5], [72, -3, 5], [-44, -18, -23]],
    [2.50, 'secondPassing', [-4, -19.5, -2], [22, -2], [74, -5, -1], [-43, -15, -15]],
    [2.72, 'thirdLanding', [-5, -19, -3], [17, -4], [71, -3, 4], [-44, -13, -16]],
    [2.88, 'shorten', [-5, -19.5, -1], [20, -2], [73, -3.5, 2], [-47, -11, -20]],
    ['sniff', 'stop', [-7, -19, -2], [18, -3], [73, -3, 1], [-49, -10, -25]],
    [3.26, 'test', [-7, -19.5, 0], [18, -3], [73, -3, 1], [-49, -10, -25]],
    [3.48, 'stepIn', [-9, -21.2, 5], [16, -4], [73, -3, 1], [-49, -12, -24]],
    ['cheek', 'makeContact', [-14, -23.5, 11], [16, -4], [72, -2, 4], [-48, -13, -23]],
    [3.89, 'push', [-15, -26, 20], [15, -6], [73, -2, 7], [-46, -17, -33]],
    ['stroke', 'lean', [-14, -26.5, 24], [16, -6], [73, -2, 4], [-46, -17, -34]],
    [4.35, 'followStroke', [-10, -25.5, 28], [16, -5], [73, -3, 1], [-43, -18, -34]],
    [4.57, 'comeOff', [-4, -22.5, 21], [17, -5], [72, -4, 1], [-41, -19, -40]],
    ['settle', 'stay', [-5, -21, 9], [18, -4], [72, -5, 2], [-42, -24, -45]],
    [5.27, 'relax', [-6, -21, 7], [18, -3], [72, -6, 3], [-42, -30, -57]],
    [5.60, 'curl', [-6, -21.4, 8], [18, -3], [72, -6, 3], [-42, -34, -60]],
    [6, 'content', [-5.8, -21.3, 8], [18, -3], [72, -6, 3], [-42, -32, -60]],
  ];

  const performance = poses(postureRows.map(([time, name, [hx, hy, angle], shoulder, [px, py, tilt], [a, b, c]]) =>
    [time, name, {
      ...xy('head', [hx, hy], angle), ...xy('scapula', shoulder), ...xy('rump', [px, py], tilt),
      ...turn('tailRoot', a), ...turn('tailHinge', b), ...turn('tailCurl', c),
    }]));
  performance.secondary = [
    { channel: 'parts.mass.y', amplitude: .36, period: 2.15, start: 4.78, fadeIn: .4, fadeOut: .25 },
  ];

  const guideTracks = Object.assign({}, ...feet.map(({ id, rows }) => motionTracks(id, rows)));
  const shadowTracks = Object.assign({}, ...feet.map(({ id, rows }) =>
    motionTracks(`${id}Shade`, rows.map(([time, x, y, ease]) => [
      time, x - 1, .81 - (rows[0][2] - y) * .047, ease,
    ]), ['x', 'opacity'])));
  const earTracks = {
    ...motionTracks('farEar', [[0, -20, 'smooth'], [.30, -20, 'in'], [.43, 5, 'out'], [.57, -1, 'smooth'],
      [1.56, -4, 'smooth'], [3.12, 2, 'smooth'], [3.67, -1, 'smooth'],
      [4.2, -9, 'smooth'], [4.8, -4, 'smooth'], [5.61, -4, 'in'], [5.72, 8, 'out'], [5.90, -4]], ['rotation']),
    ...motionTracks('nearEar', [[0, -6, 'smooth'], [.24, -6, 'in'], [.37, 12, 'out'], [.52, 4, 'smooth'],
      [1.62, 1, 'smooth'], [2.2, 7, 'smooth'], [3.12, 1, 'smooth'], [3.67, -6, 'smooth'],
      [4.22, -13, 'smooth'], [4.8, -4, 'smooth'], [5.60, -4, 'in'], [5.74, 3, 'out'], [5.91, -5]], ['rotation']),
  };
  const skeleton = feet.flatMap(({ id, parent, origin, hind }) => [
    joint(`${id}Upper`, ...origin, parent), joint(`${id}Lower`, hind ? 26 : 25, 0, `${id}Upper`),
  ]);
  const drawnLeg = ({ id, hind, dark: distant }) => [
    layer(`${id}Leg`, leg(`${id}Upper`, `${id}Lower`, id, hind, distant)),
    layer(id, paw(distant ? '#b39480' : hind ? '#dfb58e' : fur, distant)),
  ];
  const catLayers = [
    joint('mass', 680, 398),
    layer('groundShadow', [oval(48, 47, 76, 8.6, '@shadow'), oval(63, 47, 46, 5, '@shadow')],
      { parent: 'mass', role: 'shadow' }),
    ...feet.map(({ id, rows }) => layer(`${id}Shade`, [oval(-2, .4, 12, 2.4, '@shadow')], {
      transform: { x: rows[0][1] - 1, y: rows[0][2] + .7 }, role: 'shadow',
    })),
    joint('scapula', 19, -3, 'mass'), joint('rump', 72, -3, 'mass'),
    ...skeleton,
    joint('tailRoot', 14, -7, 'rump'), joint('tailHinge', 32, 0, 'tailRoot'),
    joint('tailCurl', 30, 0, 'tailHinge'),
    layer('tail', tail()),
    ...feet.filter(foot => foot.dark).flatMap(drawnLeg),
    ...feet.filter(foot => !foot.dark).flatMap(drawnLeg),
    layer('coat', felineBody(), { parent: 'mass' }),
    layer('farEar', ear(true), { parent: 'head', transform: { x: -13, y: -16 } }),
    layer('nearEar', ear(false), { parent: 'head', transform: { x: 8, y: -18 } }),
    layer('head', face(), {
      parent: 'mass', transform: { x: 0, y: -17 }, role: 'contact', drawings: { pressed: { shapes: face(true) } },
    }),
    layer('eyes', eye, { parent: 'head', drawings: {
      alert: { shapes: watchingEye }, small: { shapes: halfEye }, closed: { shapes: shutEye },
    } }),
    layer('whiskers', whiskers(0), { parent: 'head', drawings: {
      forward: { shapes: whiskers(-3) }, relaxed: { shapes: whiskers(1.7) },
    } }),
  ];
  const anchors = {
    cheek: mark('head', -18.2, 12.65), nose: mark('head', -26, 4),
    ...Object.fromEntries(feet.flatMap(({ id }) => [
      [`${id}End`, mark(`${id}Lower`, 32, 0)], [`${id}Pad`, mark(id, -3, -.7)],
    ])),
  };
  return {
    asset: { paints, layers: catLayers, anchors },
    actor: {
      id: 'cat', asset: 'catDrawing', performance,
      tracks: { ...motionTracks('mass', massRows), ...guideTracks, ...earTracks, ...shadowTracks },
      exposures: {
        head: exposure([[0, 'default'], [3.58, 'default'], [3.91, 'pressed', 'smooth'], [4.27, 'pressed'],
          [4.73, 'default', 'smooth']]),
        eyes: exposure([[0, 'default'], ['swivel', 'alert'], [3.03, 'small'], [3.47, 'default'], ['cheek', 'small'],
          [3.79, 'closed'], [4.65, 'small'], ['blink', 'closed'], [5.56, 'small']]),
        whiskers: exposure([[0, 'default'], [3.03, 'forward', 'smooth'], [3.84, 'default', 'smooth'],
          [4.84, 'relaxed', 'smooth']]),
      },
    },
    targets: feet.map(({ id }) => ({ id })), guideTracks,
    contacts: feet.map(({ id, hind }) => ({
      id: `${id}Contact`, actor: 'cat', anchor: `${id}End`, chain: [`${id}Upper`, `${id}Lower`],
      to: `targets.${id}`, start: 0, end: 6, bend: hind ? 1 : -1,
    })),
    visibility: [
      { id: 'catFocus', target: 'cat.nose', start: 0, end: 6, margin: 20, radius: 1.2, minInk: .9 },
      { id: 'shownCheek', target: 'cat.cheek', start: 'cheek', end: 4.6, margin: 20, radius: 1.2, minInk: .8 },
      { id: 'frontPawPlants', target: 'cat.nearForePad', start: 1.6, end: 'cheek', margin: 20, radius: 1, minInk: .9 },
      { id: 'hindPawPlants', target: 'cat.nearHindPad', start: 1.6, end: 'settle', margin: 20, radius: 1, minInk: .9 },
    ],
  };
}
