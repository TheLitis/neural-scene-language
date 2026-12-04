import { ink, layer, path } from '../../production/art.mjs';
import { rightShoulder } from './torso.mjs';

const rig = (commands, fill, opacity) => ({ type: 'rigPath', commands, fill, opacity });
const crease = (commands, stroke, strokeWidth, opacity) => ({
  ...rig(commands, 'none', opacity), stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
});

const pointOn = bone => (x, y) => [bone, x, y];
const betweenBones = (a, b, joint) => (x, y, mix = .5) => ({
  a: a(joint + x, y), b: b(x, y), mix,
});

const wash = (colors, from = [0, 0], to = [1, 1]) => ({
  type: 'linear', units: 'objectBoundingBox', x1: from[0], y1: from[1], x2: to[0], y2: to[1],
  stops: colors.map(([offset, color, opacity]) => ({ offset, color, opacity })),
});

const pigmentPaint = (seed, colors, [x, y, width, height], angle) => ({
  type: 'pigment', seed, colors, bounds: { x, y, width, height }, angle,
  scale: .54, grain: .24, streak: .34, variation: 1.06,
});

function trouser(near) {
  const thigh = near ? 'frontThigh' : 'backThigh';
  const shin = near ? 'frontShin' : 'backShin';
  const h = pointOn(thigh);
  const s = pointOn(shin);
  const k = betweenBones(h, s, 88);
  const top = near ? -21 : -17;
  const seat = near ? 23 : 19;
  const kneecap = near ? -16 : -14;
  const calf = near ? 20 : 18;
  const fold = near ? '#233039' : '#202c34';
  const face = near ? '#596261' : '#424e51';
  const reflected = near ? '#777469' : '#535957';
  const trouserFace = near ? '@nearTrouser' : '@rearTrouser';
  const silhouette = [
    ['M', h(-11, top + 5)],
    ['C', h(4, top - 3), h(25, top - 2), h(45, top + 2)],
    ['C', h(65, top + 7), k(-14, kneecap + 1, .14), k(-2, kneecap, .45)],
    ['C', k(6, kneecap, .67), s(14, -13), s(30, -12)],
    ['C', s(49, -10), s(65, -7), s(83, -8)],
    ['Q', s(88, -4), s(88, 8)],
    ['C', s(71, 11), s(54, 12), s(43, calf - 4)],
    ['C', s(33, calf), s(20, calf + 1), k(10, 15, .81)],
    ['C', k(4, 13, .68), k(-3, 13, .41), k(-13, 15, .19)],
    ['C', h(56, seat - 2), h(49, seat + 1), h(37, seat + 1)],
    ['C', h(18, seat + 2), h(4, seat + 3), h(-9, seat - 1)],
    ['Q', h(-18, 5), h(-11, top + 5)], ['Z'],
  ];
  return [
    layer(thigh, 'rig', [], { parent: 'pelvis', transform: { x: near ? 14 : -20, y: near ? 2 : 4 } }),
    layer(shin, 'rig', [], { parent: thigh, transform: { x: 88 } }),
    layer(near ? 'frontTrouser' : 'backTrouser', 'cloth', [
      rig(silhouette, trouserFace),
      rig(silhouette, '@trouserShade', near ? .65 : .46),
      rig([
        ['M', h(-8, 9)], ['C', h(17, 17), h(49, 16), k(-11, 7, .3)],
        ['C', k(-2, 5, .47), s(17, 9), s(31, 11)],
        ['C', s(50, 11), s(65, 4), s(85, 5)], ['L', s(86, 7)],
        ['C', s(65, 10), s(53, 12), s(41, calf - 5)],
        ['C', s(26, calf - 1), s(17, calf - 2), k(9, 14, .8)],
        ['C', k(1, 11, .58), k(-7, 12, .36), k(-15, 14, .18)],
        ['C', h(53, seat - 3), h(38, seat - 1), h(27, seat - 1)],
        ['Q', h(5, seat + 2), h(-9, seat - 2)], ['Z'],
      ], fold, .7),
      rig([
        ['M', h(8, top + 5)], ['C', h(28, top + 1), h(51, top + 6), k(-15, -10, .19)],
        ['Q', k(-5, -12, .4), k(2, -9, .67)],
        ['C', s(19, -8), s(39, -7), s(55, -4)],
        ['Q', s(67, -3), s(76, -4)],
        ['C', s(64, 2), s(49, 1), s(35, 3)],
        ['C', s(22, 6), s(13, 4), k(9, -2, .75)],
        ['Q', k(2, -5, .6), k(-3, -5, .45)],
        ['C', h(64, -3), h(41, top + 9), h(24, top + 11)], ['Z'],
      ], face, .62),
      rig([
        ['M', h(21, top + 5)], ['Q', h(44, top + 5), h(62, -7)],
        ['Q', h(48, -5), h(33, top + 9)], ['Z'],
        ['M', k(-14, -7, .21)], ['Q', k(-3, kneecap - 1, .37), k(5, -11, .66)],
        ['Q', s(12, -10), s(21, -7)], ['Q', k(4, -4, .61), k(-5, -8, .37)], ['Z'],
        ['M', s(18, 8)], ['Q', s(33, 6), s(52, 4)],
        ['Q', s(46, 9), s(32, 11)], ['Q', s(23, 12), s(18, 8)], ['Z'],
      ], reflected, near ? .56 : .41),
      crease([
        ['M', h(19, seat - 5)], ['C', h(37, seat - 4), h(56, 10), h(65, 7)],
        ['M', k(-11, 6, .22)], ['Q', k(-3, 5, .42), k(5, 1, .62)],
        ['M', k(-6, 9, .34)], ['Q', k(5, 9, .66), s(19, 3)],
        ['M', s(24, 13)], ['Q', s(42, 12), s(56, 8)],
        ['M', s(72, -3)], ['Q', s(79, -5), s(83, -5)],
      ], fold, near ? 1.35 : 1.1, near ? .83 : .69),
      crease([
        ['M', h(15, top + 4)], ['Q', h(27, top + 3), h(42, top + 6)],
        ['M', s(28, -6)], ['Q', s(44, -3), s(51, -4)],
        ['M', s(57, -3)], ['L', s(63, -3)],
      ], reflected, .85, near ? .61 : .37),
    ]),
  ];
}

const handSilhouettes = {
  rest: `M-23-4 C-16-3-12-5-9-8 Q-5-11-2-9 Q1-7-3-4
    L-5-1 Q0-3 5-5 Q10-7 12-4 Q14-2 10 0 Q16 0 16 3
    Q16 5 12 5 Q15 6 12 8 Q11 9 8 8 Q10 10 5 11
    Q-3 12-9 9 Q-16 7-23 6Z`,
  open: `M-23-4 C-17-4-16-5-13-7 C-9-9-7-13-4-15 Q0-17 1-14 Q1-12-2-9
    L-5-5 Q-1-5 3-9 L13-15 Q17-17 18-14 Q18-12 15-10 L9-5 L20-9 Q24-10 24-7
    Q24-5 20-3 L11 0 L21-2 Q25-2 24 1 Q23 3 19 4 L11 6 L17 6 Q21 6 20 9
    Q18 11 13 12 L7 12 Q0 16-8 12 C-14 11-16 7-23 6Z`,
  hook: `M-23-4 C-17-4-16-5-13-7 C-9-9-8-13-4-15 Q0-17 2-14 Q2-12-2-9
    L-4-5 Q0-6 4-9 Q9-13 13-12 Q17-12 17-8 Q17-5 14-4 L11-3 Q18-7 21-4
    Q24-1 20 2 L14 4 Q19 2 21 5 Q23 8 18 10 L12 11 Q15 11 15 13 Q13 16 8 15
    Q0 17-8 13 C-15 10-17 7-23 6Z`,
  clasp: `M-23-4 C-17-4-16-5-13-7 Q-9-11-4-11 Q1-14 6-12 Q11-12 13-8
    Q17-7 16-3 Q20 0 17 4 Q19 7 15 10 Q14 14 9 15 Q0 17-8 13 C-15 11-17 7-23 6Z`,
};

const fingerCreases = {
  rest: 'M3-2 Q7-1 10 0 M3 2 Q8 2 12 5 M2 6 Q5 6 8 8',
  open: 'M1-7 Q5-7 9-5 M4-3 Q8-1 11 0 M4 3 Q7 5 11 6 M2 8 Q4 10 7 12',
  hook: 'M1-7 Q9-10 13-8 M5-3 Q10-2 15-5 M5 3 Q10 5 16 2 M3 9 Q7 11 12 10',
  clasp: 'M6-9 Q10-10 13-8 M4-4 Q10-7 16-3 M3 2 Q10 0 17 4 M2 8 Q9 6 15 10',
};

const knuckleLight = {
  rest: 'M5-4 Q8-5 10-4 M9 1 Q12 1 14 2 M8 5 Q10 5 12 6',
  open: 'M8-9 L15-13 M11-3 L21-7 M12 2 L21 0 M10 8 L17 8',
  hook: 'M7-9 Q11-11 14-9 M12-3 Q17-5 19-3 M13 6 Q18 4 19 6 M8 13 L12 12',
  clasp: 'M7-11 Q10-11 12-9 M10-6 Q14-7 15-5 M10-1 Q15-1 16 1 M9 5 Q13 5 15 7',
};

function handCel(pose) {
  const silhouette = handSilhouettes[pose];
  const thumb = {
    rest: 'M-16-1 Q-11-4-9-8 Q-5-11-2-9 Q0-7-4-4 Q-7 1-11 2Z',
    clasp: 'M-17-2 Q-13-5-9-9 C-5-13 1-13 4-10 Q8-7 5-4 Q3-3-1-6 Q-5 1-11 2Z',
  }[pose] ?? 'M-15-2 Q-12-6-9-8 C-6-10-6-14-2-15 Q1-16 1-13 Q0-11-3-8 Q-4-2-9 1Z';
  const thumbLight = {
    rest: 'M-10-5 Q-7-9-4-8',
    clasp: 'M-8-9 Q-3-12 1-10 M1-7 Q4-6 5-5',
  }[pose] ?? 'M-9-8 Q-5-12-3-14';
  return {
    clip: { type: 'path', d: silhouette },
    shapes: [
      path(silhouette, '@reachingSkin'),
      path('M-25 1 Q-16 2-11 7 Q-4 12 3 9 Q10 7 19 9 L20 17 L-24 18Z', '#925f5e', .62),
      ink(knuckleLight[pose], '#edba95', 1.4, .84),
      ink(fingerCreases[pose], '#805b5c', 1.02, .89),
      path(thumb, '#d7a085'),
      ink(thumbLight, '#edba95', 1.02, .87),
      ink('M-15 4 Q-10 4-8 7 M-6 2 Q-3 3-2 6', '#805b5c', .86, .73),
    ],
  };
}

function reachingArm() {
  const chest = pointOn('spine');
  const u = pointOn('upper');
  const f = pointOn('lower');
  const h = pointOn('hand');
  const e = betweenBones(u, f, 76);
  const wrist = (x, y, mix) => ({ a: f(x + 100, y), b: h(x, y), mix });
  const shoulderSeam = chest(29, -110);
  const shoulderTop = { a: chest(40, -110), b: u(4, -16), mix: .55 };
  const armhole = chest(31, -84);
  const underarm = { a: armhole, b: u(20, 15), mix: .48 };
  const silhouette = [
    ['M', shoulderSeam],
    ['C', chest(34, -114), shoulderTop, u(18, -15)],
    ['C', u(31, -13.5), u(57, -13), e(-7, -11, .33)],
    ['C', e(2, -11, .6), f(15, -12), f(29, -11)],
    ['C', f(43, -10), wrist(-29, -9, .4), h(-18, -7)],
    ['Q', h(-15, -1), h(-18, 7)],
    ['C', wrist(-28, 8, .55), f(44, 9), f(29, 11)],
    ['C', f(14, 14), e(6, 14, .7), e(-3, 13, .48)],
    ['C', e(-15, 13, .22), u(45, 14), u(29, 15)],
    ['C', u(18, 15), underarm, armhole],
    ['C', chest(28, -91), chest(27, -104), shoulderSeam], ['Z'],
  ];
  const rest = handCel('rest');
  return [
    layer('upper', 'rig', [], { parent: 'spine', transform: { ...rightShoulder } }),
    layer('lower', 'rig', [], { parent: 'upper', transform: { x: 76 } }),
    layer('hand', 'skin', rest.shapes, {
      ...rest,
      parent: 'lower', transform: { x: 100, pivotX: -19 },
      drawings: { open: handCel('open'), hook: handCel('hook'), clasp: handCel('clasp') },
    }),
    layer('reachingSleeve', 'cloth', [
      rig(silhouette, '@reachingWool'),
      rig(silhouette, '@sleeveShade', .46),
      rig([
        ['M', chest(30, -94)],
        ['C', chest(32, -89), u(20, 10), u(28, 11)],
        ['C', u(42, 10), e(-16, 9, .18), e(-3, 9, .47)],
        ['C', e(6, 10, .67), f(22, 7), f(36, 6)],
        ['Q', wrist(-31, 5, .37), h(-20, 4)], ['L', h(-19, 7)],
        ['C', wrist(-31, 8, .43), f(39, 8), f(29, 10)],
        ['C', f(14, 13), e(6, 13, .7), e(-3, 12, .48)],
        ['C', e(-16, 12, .23), u(45, 14), u(29, 15)],
        ['C', u(18, 15), underarm, armhole],
        ['Q', chest(29, -90), chest(30, -94)], ['Z'],
      ], '#293e44', .69),
      rig([
        ['M', chest(31, -108)],
        ['C', chest(36, -111), chest(39, -106), u(14, -11.5)],
        ['C', u(26, -12), u(39, -8), u(52, -9)],
        ['C', u(40, -6), u(32, -6), u(24, -6.5)],
        ['C', u(13, -7), chest(36, -104), chest(31, -108)], ['Z'],
        ['M', e(-9, -8, .33)],
        ['C', e(-1, -8, .52), f(15, -11), f(29, -9)],
        ['C', f(40, -8), wrist(-32, -8, .46), h(-23, -5)],
        ['Q', wrist(-37, -4, .3), f(32, -5)],
        ['Q', e(4, -3, .71), e(-7, -5, .41)], ['Z'],
      ], '#66807e', .53),
      rig([
        ['M', chest(30, -106)],
        ['C', chest(29, -100), chest(31, -96), u(13, 9.5)],
        ['Q', u(17, 10.5), u(21, 10.5)],
        ['C', u(13, 13), chest(28.5, -96), chest(30, -106)], ['Z'],
      ], '#263d43', .52),
      rig([
        ['M', e(-12, -6, .26)], ['Q', e(-3, -3, .44), e(7, -6, .7)],
        ['Q', e(3, -1, .63), e(-7, 0, .35)], ['Z'],
        ['M', e(-7, 9, .37)], ['Q', e(3, 12, .6), f(21, 6)],
        ['Q', e(5, 7, .61), e(-3, 7, .43)], ['Z'],
      ], '#657d7b', .66),
      crease([
        ['M', chest(32, -89)], ['C', u(17, 12), u(23, 10), u(31, 10)],
        ['M', u(35, 10)], ['Q', u(45, 10), u(51, 8)],
        ['M', e(-17, -5, .21)], ['Q', e(-5, 1, .41), e(6, -2, .67)],
        ['M', e(-9, 4, .32)], ['Q', e(6, 7, .68), f(19, 2)],
        ['M', f(27, 8)], ['Q', f(42, 5), wrist(-29, 5, .36)],
      ], '#233943', 1.3, .83),
      crease([
        ['M', u(17, -10.5)], ['Q', u(20, -11), u(25, -10)],
        ['M', u(31, -9)], ['Q', u(35, -8), u(39, -7.5)],
        ['M', f(26, -8)], ['Q', f(42, -7), wrist(-29, -6, .42)],
      ], '#82958a', 1.02, .62),
      rig([
        ['M', wrist(-26, -8, .76)], ['Q', h(-23, -8), h(-18, -7)],
        ['Q', h(-15, -1), h(-18, 7)],
        ['Q', h(-21, 8), wrist(-27, 8, .8)], ['Q', h(-24, 0), wrist(-26, -8, .76)], ['Z'],
      ], '#514c46'),
      crease([
        ['M', h(-22, -6)], ['Q', h(-20, -2), h(-21, 1)],
        ['M', h(-19.5, 4.5)], ['L', h(-20.1, 5.3)],
      ], '#b39270', 1.04, .91),
    ], { parent: 'spine' }),
  ];
}

function workBoot(near, pigment, edges) {
  const upper = near
    ? 'M-9-12 Q0-14 9-11 C9-7 10-3 15 0 Q20 3 26 3 C31 4 35 6 35 10 Q35 14 29 14 L-10 14 Q-12 9-11 5 Q-11-2-9-12Z'
    : 'M-8-12 Q0-14 8-11 C8-7 10-4 14 0 Q20 2 25 3 C31 4 33 7 32 10 Q32 13 28 14 L-10 14 Q-11 9-10 4 Q-10-3-8-12Z';
  const sole = near
    ? 'M-11 8 Q-8 10-1 10 L13 11 Q25 12 35 9 L35 12 Q34 14 29 14 L10 14 L5 13 L2 14 L-10 14Z'
    : 'M-10 8 Q-7 10 0 10 L12 11 Q25 11 32 9 Q33 12 28 14 L10 14 L5 13 L2 14 L-10 14Z';
  const bootColors = near
    ? ['#2b363b', '#3c494d', '#505759', '#6c6d62'] : ['#28343b', '#323e44', '#41494a', '#515752'];
  return {
    paints: {
      workLeather: pigment
        ? pigmentPaint(near ? 927 : 922, bootColors, [-12, -15, 49, 31], -17)
        : wash([[0, bootColors[3]], [.4, bootColors[2]], [.68, bootColors[1]], [1, bootColors[0]]], [0, 0], [.35, 1]),
    },
    anchors: {
      ankle: { layer: 'boot', x: 0, y: 0 },
      sole: { layer: 'boot', x: 11, y: 14 },
      toe: { layer: 'boot', x: near ? 30 : 28, y: 14 },
      heel: { layer: 'boot', x: -9, y: 14 },
    },
    layers: [layer('boot', 'leather', [
      path(upper, '@workLeather'),
      path('M-9-11 Q0-14 8-11 L8-7 Q1-8-10-6Z', '#2c3a3f', .82),
      path('M-8-4 Q-7 3-3 6 Q0 9 6 10 L-9 9 Q-11 4-8-4Z', '#222e37', .76),
      path('M6-7 Q8-4 13-1 Q18 3 23 3 Q27 3 30 5 Q24 4 20 6 Q12 6 8 0Z', '#8a8070', near ? .57 : .32),
      path('M8-7 Q6-3 3 1 Q2 3 4 6 L7 8 L9 6 Q6 3 8 1 L11-3Z', '#584e47', .93),
      ink('M-3-8 Q-1-2-1 1 Q0 5 8 7 M13 1 Q14 4 13 6', '#252f36', 1.15, .81),
      ...(near ? [
        path('M8-5 L11-2 L9 1 L6-2Z', '#b3926c', .93),
        path('M8-4 L9.8-2 L8.8-.5 L7-2Z', '#454744'),
        ink('M9-4 L10.5-2.8 M18 4 Q23 3 27 4', '#d2ab82', .65, .71),
      ] : []),
      path(sole, '#222c32'),
      ink('M-8 10 L-3 11 M6 11 L9 11.6 M12 12 Q22 13 27 12.4', '#827261', .72, near ? .74 : .48),
    ], {
      clip: { type: 'path', d: upper },
      ...(edges ? {
        edgeZones: [{
          id: 'toeWear', mask: { type: 'ellipse', cx: 31, cy: 5, rx: 5, ry: 5 }, radius: .54, feather: 2,
        }],
      } : {}),
    })],
  };
}

export function createLimbs({ pigment = true, edges = true } = {}) {
  const sleeveColors = ['#2e464c', '#365058', '#456064', '#637a78'];
  const nearColors = ['#2c3841', '#39454c', '#465258', '#59615e'];
  const rearColors = ['#26343c', '#333f46', '#404d51', '#515c5b'];
  return {
    rearLayers: trouser(false),
    frontLegLayers: trouser(true),
    armLayers: reachingArm(),
    paints: {
      reachingWool: pigment
        ? pigmentPaint(898, sleeveColors, [-175, -250, 430, 340], 25)
        : wash([[0, sleeveColors[3]], [.32, sleeveColors[2]], [.68, sleeveColors[1]], [1, sleeveColors[0]]]),
      nearTrouser: pigment
        ? pigmentPaint(847, nearColors, [-210, -40, 420, 245], 76)
        : wash([[0, nearColors[3]], [.39, nearColors[2]], [.75, nearColors[1]], [1, nearColors[0]]]),
      rearTrouser: pigment
        ? pigmentPaint(861, rearColors, [-225, -38, 415, 240], 102)
        : wash([[0, rearColors[3]], [.39, rearColors[2]], [.75, rearColors[1]], [1, rearColors[0]]]),
      sleeveShade: wash([[0, '#9caf9e', .2], [.37, '#8a9b91', .11], [.65, '#344c54', .1], [1, '#20353e', .5]]),
      trouserShade: wash([[0, '#87958d', .28], [.34, '#687674', .13], [.62, '#28343c', .12], [1, '#1e2931', .58]], [0, .1], [1, .8]),
      reachingSkin: wash([[0, '#ddad8d'], [.45, '#c99279'], [.78, '#af796f'], [1, '#805b5c']], [.18, 0], [.59, 1]),
    },
    anchors: {
      grasp: { layer: 'hand', x: 0, y: 0 },
      nearWrist: { layer: 'hand', x: -19, y: 0 },
      elbow: { layer: 'lower', x: 0, y: 0 },
      frontKnee: { layer: 'frontShin', x: 0, y: 0 },
      backKnee: { layer: 'backShin', x: 0, y: 0 },
      frontAnkle: { layer: 'frontShin', x: 88, y: 0 },
      backAnkle: { layer: 'backShin', x: 88, y: 0 },
    },
    bootAsset: workBoot(true, pigment, edges),
    rearBootAsset: workBoot(false, pigment, edges),
  };
}
