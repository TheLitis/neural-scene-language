import { ink, layer, path } from '../../production/art.mjs';

const upperLength = 62.32;
const forearmLength = 66.42;
const chest = (x, y) => ['spine', x, y];
const upper = (x, y) => ['farUpper', x, y];
const lower = (x, y) => ['farLower', x, y];
const hand = (x, y) => ['farHand', x, y];
const elbow = (x, y, mix) => ({ a: upper(upperLength + x, y), b: lower(x, y), mix });
const wrist = (x, y, mix) => ({ a: lower(forearmLength + x, y), b: hand(x, y), mix });
const cloth = (commands, fill, opacity) => ({ type: 'rigPath', commands, fill, opacity });
const seam = (commands, stroke, strokeWidth, opacity) => ({
  ...cloth(commands, 'none', opacity), stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
});
const shoulderEdge = { a: chest(-34, -107), b: upper(6, 12.5), mix: .54 };

const sleeveOutline = [
  ['M', chest(-23, -113)],
  ['C', chest(-20, -110), upper(5, -12), upper(16, -14)],
  ['C', upper(33, -10), upper(44, -10), elbow(-12, -10, .22)],
  ['C', elbow(-5, -11, .38), elbow(5, -11, .65), lower(15, -9.5)],
  ['C', lower(30, -8), lower(42, -7.5), wrist(-12, -7, .3)],
  ['Q', wrist(-7, -7.5, .61), hand(-2, -6.5)],
  ['Q', hand(0, -.5), hand(-1.5, 6.4)],
  ['C', wrist(-11, 8, .57), lower(38, 8), lower(21, 10.1)],
  ['C', lower(10, 11), elbow(3, 10, .65), elbow(-4, 10, .43)],
  ['C', elbow(-11, 10, .24), upper(38, 12), upper(24, 13)],
  ['C', upper(13, 14), shoulderEdge, chest(-31, -109)],
  ['Q', chest(-27.5, -111.6), chest(-23, -113)], ['Z'],
];

const relaxedHand = `
  M -6.5 -4.5 C -1.5 -4.9 .7 -5.3 2.8 -7.1
  Q 5 -10.6 7.4 -11.2 Q 9.7 -11.5 9.5 -9.6
  Q 8.7 -7 7.1 -5.8 Q 7 -4.6 8.8 -4.4
  Q 13.9 -5.6 16.8 -4.7 Q 20.7 -4.3 20.3 -2.6
  Q 20 -1.5 18.8 -1.3 Q 22 -.3 21.3 1.6 Q 20.8 2.7 18.3 2.8
  Q 20 4 18.5 5.3 Q 17.4 6.2 14.7 6.1
  Q 15.9 7.2 14.3 8.3 Q 12.3 9.5 8.4 8.5
  C 2.9 8.1 -.7 5.1 -6.5 4.4 Z`;

function sleeve() {
  return [
    cloth(sleeveOutline, '@farArmWool'),
    cloth(sleeveOutline, '@farArmShade', .62),
    cloth([
      ['M', chest(-27, -105)],
      ['Q', upper(3, -11), upper(16, -12.5)],
      ['C', upper(33, -8), upper(42, -9), elbow(-13, -8.7, .18)],
      ['Q', elbow(-4, -10.3, .42), elbow(7, -8.9, .7)],
      ['C', lower(21, -8), lower(40, -7), wrist(-12, -5.3, .3)],
      ['Q', lower(42, -4.7), lower(28, -3.1)],
      ['C', lower(13, -2.5), elbow(8, -3.4, .71), elbow(1, -5, .55)],
      ['Q', elbow(-8, -5, .4), elbow(-15, -3.2, .19)],
      ['C', upper(37, -2.2), upper(20, -8), upper(4, -7.8)],
      ['Q', upper(-1, -5), chest(-27, -105)], ['Z'],
    ], '#647e7e', .54),
    cloth([
      ['M', chest(-30, -104)],
      ['C', upper(11, 8), upper(28, 8), elbow(-13, 6.1, .2)],
      ['Q', elbow(-2, 4.6, .48), elbow(8, 6.4, .72)],
      ['C', lower(23, 8), lower(40, 4.8), wrist(-11, 4.7, .38)],
      ['L', wrist(-11, 7.3, .57)],
      ['C', lower(37, 7.5), lower(23, 9.5), lower(16, 9.7)],
      ['C', elbow(6, 9.9, .7), elbow(-1, 9.2, .48), elbow(-10, 9.9, .24)],
      ['C', upper(39, 12), upper(28, 12), upper(22, 12.5)],
      ['Q', upper(12, 12), upper(7, 9.7)],
      ['Q', upper(2, 8.8), chest(-30, -104)], ['Z'],
    ], '#2c454b', .57),
    seam([
      ['M', upper(12, -9.5)], ['Q', upper(18, -9.4), upper(25, -7.3)],
      ['M', elbow(-13, -5.1, .23)], ['Q', elbow(-5, -4.2, .38), elbow(4, -6.3, .64)],
      ['M', lower(21, -5.6)], ['Q', lower(31, -5.3), lower(38, -5)],
    ], '#8b9b8e', .84, .54),
    seam([
      ['M', upper(26, 10.2)], ['Q', upper(35, 10), upper(42, 8.2)],
      ['M', elbow(-10, 4.7, .27)], ['Q', elbow(-2, 1.4, .51), elbow(7, 3.8, .72)],
      ['M', elbow(1, 7.9, .55)], ['Q', lower(13, 8.8), lower(22, 6.7)],
      ['M', lower(31, 5.9)], ['Q', lower(40, 5.6), lower(47, 3.9)],
    ], '#243942', 1.1, .83),
    cloth([
      ['M', wrist(-11, -7, .5)],
      ['Q', wrist(-6, -7.7, .69), hand(-2, -6.5)],
      ['Q', hand(0, -.5), hand(-1.5, 6.4)],
      ['Q', hand(-5, 7.7), wrist(-11, 7.1, .53)],
      ['Q', wrist(-9.5, .3, .48), wrist(-11, -7, .5)], ['Z'],
    ], '#354347'),
    seam([
      ['M', wrist(-7.3, -5.8, .65)], ['Q', wrist(-5.3, -2.2, .7), wrist(-5.7, 1.1, .73)],
      ['M', wrist(-5.8, 3.6, .73)], ['L', wrist(-6.3, 5.4, .7)],
    ], '#a18c72', .83, .78),
  ];
}

export function createFarArm({ pigment = true } = {}) {
  const wool = ['#2b424b', '#365059', '#436068', '#5b7778'];
  return {
    paints: {
      farArmWool: pigment
        ? {
          type: 'pigment', colors: wool, bounds: { x: -174, y: -127, width: 185, height: 173 },
          seed: 493, angle: 97, scale: .54, grain: .24, streak: .34, variation: 1.06,
        }
        : {
          type: 'linear', x1: 0, y1: .14, x2: 1, y2: .86,
          stops: [{ offset: 0, color: wool[3] }, { offset: .37, color: wool[2] },
            { offset: .7, color: wool[1] }, { offset: 1, color: wool[0] }],
        },
      farArmShade: {
        type: 'linear', x1: 0, y1: .24, x2: 1, y2: .68,
        stops: [{ offset: 0, color: '#94a692', opacity: .15 },
          { offset: .56, color: '#354d56', opacity: .09 }, { offset: 1, color: '#1c303c', opacity: .65 }],
      },
      farHandSkin: {
        type: 'linear', x1: .22, y1: 0, x2: .61, y2: 1,
        stops: [{ offset: 0, color: '#d8a587' }, { offset: .48, color: '#c38c76' },
          { offset: 1, color: '#975f60' }],
      },
    },
    anchors: {
      farShoulder: { layer: 'farUpper', x: 0, y: 0 },
      farElbow: { layer: 'farLower', x: 0, y: 0 },
      farWrist: { layer: 'farHand', x: 0, y: 0 },
      farPalm: { layer: 'farHand', x: 10, y: 0 },
      farFingertip: { layer: 'farHand', x: 21, y: 1.3 },
    },
    layers: [
      layer('farUpper', 'rig', [], { parent: 'spine', transform: { x: -29, y: -104 } }),
      layer('farLower', 'rig', [], { parent: 'farUpper', transform: { x: upperLength } }),
      layer('farHand', 'skin', [
        path(relaxedHand, '@farHandSkin'),
        path('M-7 1 C-2 1 1 4 5 5 Q10 7 15 5 L20 5 L19 10 L-8 9Z', '#8f6062', .43),
        path('M-1.6-3.5 Q2.1-5.8 3.8-8.3 Q5.4-10.3 7.3-10.3 Q8.7-10.6 8.4-9.2 Q7.4-7 6.1-6 Q4.5-2.8 1.3-1.4Z',
          '#d9a286', .87),
        ink('M4.6-7.5 Q5.7-9.3 7.2-9.9 M9.9-3.7 Q13.7-4.3 16.9-3.5 M15 .3 Q17.9.4 19.2 1',
          '#edb899', .93, .76),
        ink('M4.9-3.7 Q5.8-5.3 7.6-5.3 M10-1.9 Q14.6-2 18.8-1.3 M10.3 1.5 Q13.7 2.6 18.3 2.8 M8.7 4.4 Q11.3 5.6 14.7 6.1',
          '#845652', .83, .87),
      ], {
        parent: 'farLower', transform: { x: forearmLength },
        clip: { type: 'path', d: relaxedHand },
      }),
      layer('farSleeve', 'cloth', sleeve(), { parent: 'spine' }),
    ],
  };
}
