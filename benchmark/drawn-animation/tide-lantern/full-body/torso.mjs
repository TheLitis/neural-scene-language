import { ink, layer, path } from '../../production/art.mjs';
import { portrait } from '../portrait.mjs';

const spine = (x, y) => ['spine', x, y];
const pelvis = (x, y) => ['pelvis', x, y];
const head = (x, y) => ['head', x, y];
const mask = d => ({ type: 'path', d });
const contour = (fill, commands) => ({ type: 'rigPath', commands, fill });
const outlined = (fill, stroke, strokeWidth, commands) => ({
  ...contour(fill, commands), stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
});

function farPanel(wool) {
  return [
    contour('#273940', [
      ['M', spine(-27, -42)],
      ['C', spine(-29, -23), pelvis(-36, 3), pelvis(-37, 17)],
      ['C', pelvis(-38, 24), pelvis(-39, 29), pelvis(-41, 34)],
      ['Q', pelvis(-29, 41), pelvis(-16, 38)],
      ['Q', pelvis(-6, 36), pelvis(1, 33)],
      ['C', pelvis(-2, 20), pelvis(6, 11), spine(10, -14)],
      ['L', spine(1, -35)], ['Z'],
    ]),
    contour(wool, [
      ['M', spine(-28, -35)],
      ['C', spine(-28, -14), pelvis(-32, 4), pelvis(-34, 16)],
      ['C', pelvis(-35, 22), pelvis(-38, 29), pelvis(-38, 33)],
      ['Q', pelvis(-28, 35), pelvis(-19, 34)],
      ['C', pelvis(-23, 27), pelvis(-21, 22), pelvis(-20, 16)],
      ['C', pelvis(-21, 10), spine(-12, -9), spine(-12, -23)], ['Z'],
    ]),
    path('M -38 33 Q -29 36 -17 34 L -16 37 Q -30 40 -40 34 Z', '#263a42'),
    ink('M -36 32 Q -30 34 -25 33.5 M -22 33.5 L -19 33', '#76908a', .75, .59),
  ];
}

function coatBody(wool) {
  return [
    contour(wool, [
      ['M', spine(-7, -119)],
      ['C', spine(-15, -114), spine(-29, -115), spine(-35, -107)],
      ['C', spine(-39, -101), spine(-38, -88), spine(-35, -76)],
      ['C', spine(-33, -61), spine(-28, -47), spine(-27, -30)],
      ['C', spine(-26, -18), pelvis(-31, -8), pelvis(-35, 7)],
      ['C', pelvis(-36, 13), pelvis(-34, 20), pelvis(-28, 26)],
      ['Q', pelvis(-10, 33), pelvis(13, 31)],
      ['C', pelvis(24, 27), pelvis(33, 13), pelvis(29, 1)],
      ['C', pelvis(28, -9), spine(27, -24), spine(32, -40)],
      ['C', spine(36, -52), spine(40, -59), spine(39, -73)],
      ['C', spine(38, -86), spine(43, -100), spine(34, -109)],
      ['C', spine(28, -115), spine(22, -111), spine(18, -118)],
      ['Q', spine(6, -127), spine(-7, -119)], ['Z'],
    ]),
    contour('#2b434b', [
      ['M', spine(-31, -103)],
      ['C', spine(-29, -85), spine(-29, -63), spine(-21, -47)],
      ['C', spine(-9, -35), spine(-17, -14), pelvis(-16, 1)],
      ['C', pelvis(-16, 11), pelvis(-22, 16), pelvis(-25, 22)],
      ['Q', pelvis(-33, 18), pelvis(-33, 7)],
      ['C', pelvis(-32, -7), spine(-24, -23), spine(-28, -37)],
      ['C', spine(-34, -58), spine(-43, -87), spine(-31, -103)], ['Z'],
    ]),
    contour('#283d44', [
      ['M', spine(14, -92)],
      ['C', spine(20, -75), spine(20, -63), spine(20, -47)],
      ['C', spine(19, -31), pelvis(20, -9), pelvis(18, 3)],
      ['C', pelvis(16, 15), pelvis(11, 25), pelvis(7, 31)],
      ['Q', pelvis(-2, 31), pelvis(-10, 29)],
      ['C', pelvis(0, 21), pelvis(4, 8), spine(8, -16)],
      ['C', spine(11, -34), spine(5, -63), spine(10, -79)], ['Z'],
    ]),
    contour('#496469', [
      ['M', spine(26, -86)],
      ['C', spine(24, -65), spine(28, -59), spine(25, -39)],
      ['C', spine(24, -27), pelvis(25, -7), pelvis(23, 3)],
      ['L', pelvis(10, 12)],
      ['C', pelvis(9, -8), spine(17, -21), spine(17, -38)],
      ['C', spine(16, -55), spine(15, -64), spine(26, -86)], ['Z'],
    ]),
    contour('#647976', [
      ['M', spine(25, -39)],
      ['Q', spine(25, -31), spine(24, -29)],
      ['C', spine(22, -25), pelvis(20, -18), pelvis(12, -14)],
      ['Q', pelvis(6, -10), pelvis(0, -10)],
      ['C', pelvis(10, -16), spine(14, -19), spine(25, -39)], ['Z'],
    ]),
    path(`M -32 -108 C -24 -114 -16 -112 -10 -115 Q -5 -116 1 -114
      C -6 -104 -16 -103 -22 -97 Q -28 -91 -30 -80 Q -36 -94 -32 -108 Z`, '#567478'),
    path(`M -30 -106 Q -23 -111 -15 -111 L -19 -106 Q -27 -104 -31 -98
      L -34 -94 Q -33 -103 -30 -106 Z`, '#81928b', .72),
    path(`M 18 -114 C 25 -112 33 -113 38 -105 Q 41 -98 39 -91
      C 34 -98 31 -98 28 -96 Q 23 -91 16 -89 L 14 -100 Z`, '#607b7b'),
    path(`M 29 -108 Q 36 -108 39 -101 L 40 -96 L 35 -100 Q 31 -102 24 -100
      L 23 -103 Q 25 -106 29 -108 Z`, '#7b9088', .78),
    ink('M 23 -108 Q 34 -111 38 -103 M 39 -100 L 40 -97', '#9caa98', .84, .63),
    ink('M -17 -108 Q -28 -102 -31 -94', '#9aaca1', .78, .57),
  ];
}

function nearPanel(wool) {
  return [
    contour(wool, [
      ['M', spine(15, -37)],
      ['C', spine(24, -39), spine(28, -44), spine(30, -42)],
      ['C', spine(25, -25), pelvis(32, -4), pelvis(33, 10)],
      ['C', pelvis(34, 20), pelvis(36, 28), pelvis(41, 35)],
      ['C', pelvis(35, 40), pelvis(25, 45), pelvis(13, 47)],
      ['Q', pelvis(5, 47), pelvis(0, 43)],
      ['C', pelvis(4, 33), pelvis(6, 24), pelvis(7, 16)],
      ['C', pelvis(9, -2), spine(14, -15), spine(15, -37)], ['Z'],
    ]),
    contour('#2b4146', [
      ['M', spine(21, -31)],
      ['C', spine(20, -20), pelvis(14, 4), pelvis(13, 17)],
      ['C', pelvis(11, 28), pelvis(10, 38), pelvis(9, 46)],
      ['Q', pelvis(5, 47), pelvis(0, 43)],
      ['C', pelvis(5, 32), pelvis(7, 25), pelvis(7, 16)],
      ['C', pelvis(9, -3), spine(14, -15), spine(15, -34)],
      ['Z'],
    ]),
    contour('#4c6667', [
      ['M', spine(28, -25)],
      ['C', spine(24, -14), pelvis(31, 0), pelvis(28, 14)],
      ['C', pelvis(29, 22), pelvis(33, 29), pelvis(35, 34)],
      ['Q', pelvis(30, 39), pelvis(21, 42)],
      ['C', pelvis(20, 36), pelvis(19, 29), pelvis(21, 23)],
      ['C', pelvis(23, 15), pelvis(21, 5), spine(24, -10)],
      ['Q', spine(25, -18), spine(28, -25)], ['Z'],
    ]),
    path(`M 38 31 Q 39 33 41 35 C 35 40 25 45 13 47 Q 5 47 0 43
      L 2 39 Q 10 45 21 42 Q 34 38 38 31 Z`, '#263a42'),
    path(`M 25 23 Q 28 28 32 32 Q 33 36 28 38 L 24 40 Q 27 37 26 32
      Q 24 28 25 23 Z`, '#68817c', .78),
    path('M 17 13 Q 25 11 31 6 L 32 13 Q 28 20 19 22 Q 16 19 17 13 Z', '#283d43'),
    path('M 16 11 Q 26 10 31 6 L 32 10 Q 26 15 17 16 Z', '#5a7774'),
    ink('M 18 15 Q 27 15 30 12 M 16 17 L 16 20', '#a8a18a', .68, .68),
    ink('M 4 41 Q 10 45 17 43.5 M 21 43 Q 29 41.5 34 38', '#a0a58e', .78, .63),
  ];
}

function coatFittings() {
  return [
    outlined('none', '#192f38', 1.24, [
      ['M', spine(12, -83)],
      ['C', spine(18, -64), spine(15, -41), spine(15, -29)],
      ['C', spine(14, -16), pelvis(8, 8), pelvis(7, 24)],
      ['C', pelvis(6, 32), pelvis(3, 38), pelvis(2, 40)],
    ]),
    outlined('none', '#9a9c83', .58, [
      ['M', spine(16.5, -43)],
      ['C', spine(17, -31), spine(16, -16), pelvis(12, -4)],
      ['M', pelvis(11, 0)],
      ['C', pelvis(9, 8), pelvis(9, 11), pelvis(8.5, 16)],
    ]),
    path('M 9 -34 Q 7 -39 11 -41 Q 15 -41 16 -37 Q 16 -34 12 -33 Z', '#24353b'),
    path('M 10 -36 Q 8 -39 11 -40 Q 14 -40 14 -38 Q 15 -36 12 -35 Z', '#a4805b'),
    ink('M 10.4 -38.5 L 12 -39', '#d2ae78', .67, .92),
  ];
}

function neck() {
  return [
    contour('#ad7768', [
      ['M', head(348, 233)],
      ['C', head(357, 239), head(384, 245), head(398, 248)],
      ['C', head(395, 262), spine(15, -120), spine(21, -116)],
      ['Q', spine(10, -106), spine(-7, -118)],
      ['C', spine(-2, -123), head(352, 255), head(348, 233)], ['Z'],
    ]),
    contour('#815659', [
      ['M', head(349, 234)],
      ['C', head(361, 246), head(383, 251), head(397, 253)],
      ['L', head(394, 266)],
      ['C', head(386, 262), head(370, 259), head(363, 259)],
      ['Q', spine(0, -121), spine(-3, -120)],
      ['C', spine(-4, -125), head(354, 251), head(349, 234)], ['Z'],
    ]),
    contour('#d2a081', [
      ['M', head(390, 266)],
      ['Q', head(396, 265), head(396, 269)],
      ['Q', spine(16, -119), spine(19, -116)],
      ['L', spine(12, -115)],
      ['Q', spine(11, -119), head(390, 266)], ['Z'],
    ]),
  ];
}

function scarf(wool) {
  return [
    path(`M -4 -120 Q 0 -115 12 -116 Q 19 -117 23 -122
      C 27 -121 31 -116 31 -112 Q 30 -104 26 -100
      C 30 -91 30 -81 33 -74 Q 37 -66 34 -59
      Q 23 -51 14 -52 Q 12 -62 14 -72 C 14 -82 7 -91 4 -98
      Q -5 -100 -10 -107 Q -9 -115 -4 -120 Z`, wool),
    path(`M -7 -113 Q 1 -110 9 -107 Q 18 -104 29 -113
      L 30 -108 Q 26 -102 20 -99 C 15 -96 15 -91 17 -84
      Q 20 -74 17 -66 Q 16 -61 19 -53 L 15 -52
      C 11 -61 15 -69 12 -76 Q 8 -89 4 -98 Q -5 -102 -9 -107 Z`, '#713f3d'),
    path(`M -5 -118 Q 3 -113 11 -114 Q 21 -116 24 -121 L 27 -118
      Q 23 -113 15 -110 Q 4 -109 -7 -115 Z`, '#d79272'),
    path(`M -6 -109 Q 6 -105 12 -104 Q 22 -104 30 -111 Q 30 -105 26 -102
      Q 17 -98 12 -99 Q 5 -100 -5 -106 Z`, '#c57e62'),
    path(`M 18 -97 Q 21 -96 26 -100 C 25 -87 28 -82 30 -75
      Q 33 -68 31 -63 Q 27 -59 22 -58 Q 23 -69 20 -78 Q 16 -89 18 -97 Z`, '#ba7257'),
    path(`M 25 -97 Q 24 -88 28 -79 Q 31 -70 30 -67 L 27 -71
      Q 25 -82 22 -87 Q 22 -94 25 -97 Z`, '#dc9a71', .83),
    ink('M -1 -111 Q 8 -107 14 -108 M 18 -109 Q 22 -110 24 -112 M 8 -103 L 12 -102',
      '#f2b296', .79, .69),
    ink('M 15.5 -54 L 14.8 -50 M 18 -54 L 17.6 -50 M 21 -55 L 20.8 -50.5 M 24 -56 L 24 -52 M 27 -57 L 28 -53',
      '#713f3d', .88, .85),
  ];
}

function pigmentPaint(colors, [x, y, width, height], seed, angle) {
  return { type: 'pigment', colors, bounds: { x, y, width, height },
    seed, angle, scale: .74, grain: .1, streak: .6, variation: .72 };
}

const clothPaints = {
  bodyCoatWool: pigmentPaint(['#354f56', '#3e5a60', '#577175'], [-48, -128, 99, 210], 346, 74),
  bodyCoatLining: pigmentPaint(['#263d44', '#30494e', '#496166'], [-52, -46, 102, 122], 358, 81),
  bodyScarfWool: pigmentPaint(['#8b4b42', '#ad614d', '#c17d61'], [-13, -124, 54, 74], 113, 24),
};

function fullBodyHead(pigment, edges) {
  const { layers, paints, anchors } = portrait({ pigment });
  const scale = .275;
  const pivot = anchors.neckPivot;
  return {
    paints: pigment ? { saltHair: paints.saltHair, skinWash: paints.skinWash } : {},
    anchors: {
      crown: { layer: 'head', x: 362, y: 95 },
      chin: { layer: 'head', x: 416, y: 268 },
      eye: anchors.eye,
      mouth: anchors.mouth,
      neckPivot: pivot,
    },
    layers: layers.slice(layers.findIndex(({ id }) => id === 'head')).map(original => {
      const { edgeZones, edgeSoftness, ...layer } = original;
      if (layer.id === 'head') {
        return { ...layer, parent: 'spine', transform: {
          ...layer.transform, scaleX: scale, scaleY: scale, x: 8 - pivot.x, y: -139 - pivot.y,
        } };
      }
      return edges ? original : layer;
    }),
  };
}

export function createTorso({ pigment = true, edges = true } = {}) {
  const material = (id, flat) => pigment ? `@${id}` : flat;
  const face = fullBodyHead(pigment, edges);
  return {
    paints: { ...(pigment ? clothPaints : {}), ...face.paints },
    layers: [
      layer('pelvis', 'rig', []),
      layer('spine', 'rig', [], { parent: 'pelvis' }),
      layer('farCoat', 'paint', farPanel(material('bodyCoatLining', '#30494e')), { parent: 'pelvis' }),
      layer('coatBody', 'paint', coatBody(material('bodyCoatWool', '#385257')), { parent: 'spine' }),
      layer('nearCoat', 'paint', nearPanel(material('bodyCoatWool', '#385257')), { parent: 'pelvis' }),
      layer('coatFittings', 'ink', coatFittings(), { parent: 'spine' }),
      layer('neck', 'paint', neck(), { parent: 'spine' }),
      layer('scarf', 'paint', scarf(material('bodyScarfWool', '#ad614d')), {
        parent: 'spine',
        ...(edges ? { edgeZones: [{
          id: 'scarfHalfTone',
          mask: mask('M -8 -113 Q 3 -104 13 -105 Q 23 -105 30 -113 L 32 -107 Q 25 -99 14 -98 Q 1 -99 -8 -106 Z'),
          radius: .72, feather: 1.8,
        }] } : {}),
      }),
      ...face.layers,
    ],
    anchors: {
      chest: { layer: 'spine', x: 5, y: -76 },
      shoulder: { layer: 'spine', x: 22, y: -105 },
      ...face.anchors,
    },
  };
}
