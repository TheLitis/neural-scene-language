import { dot, drawings, edged, grain, layer, line, linear, path } from './drawing.mjs';

// Each row locates the folded body and the two control points of its paper tether.
// The red contour and its scored highlight use the same end points at every beat.
export const flight = [
  [0, 49, -34, -2, 20, -8, 41, 12],
  [1.49, 49, -34, -2, 20, -8, 41, 12],
  [1.68, 66, -25, -9, 22, -35, 44, 13],
  [1.8, 63, -19, -11, 14, 14, 45, -31],
  ['lift', 54, -26, -15, 20, -23, 44, -7],
  [2.12, 55, -43, -23, 25, -5, 37, -23],
  [2.28, 60, -53, -20, 32, -31, 46, -13],
  [2.57, 70, -58, -11, 30, -4, 37, -48],
  [2.89, 80, -57, -22, 38, -40, 63, -25],
  [3.125, 88, -55, -13, 30, -13, 61, -42],
  ['catch', 96, -53, -10, 28, -10, 68, -38],
  [3.43, 110, -50, 5, 34, -17, 74, -32],
  [3.68, 104, -67, -11, 27, -10, 83, -39],
  [4.27, 102, -100, -18, 30, -22, 68, -65],
  [4.74, 98, -103, -12, 28, -32, 63, -68],
  [5.36, 105, -91, -19, 36, -22, 68, -63],
  [6, 100, -104, -13, 31, -30, 65, -69],
];

const silhouette = 'M -68 -5 L -84 -21 L -65 -21 L -49 -13 L -45 -34 L -27 -45 L 13 -46 L 44 -39 L 62 -25 L 65 -9 L 57 4 L 32 14 L 0 15 L -28 5 L -48 -5 L -63 5 L -78 3 Z';

function ribbonDrawing([, x, y, , u, v, s, t]) {
  const d = `M -3 2 L 0 -3 C ${u} ${v - 5} ${s} ${t - 5} ${x} ${y - 4} L ${x + 1} ${y + 3} C ${s} ${t + 3} ${u} ${v + 3} 2 4 Z`;
  return [
    edged(d, '@redPaper', '#803740', 1.1),
    line(`M 1 -0.5 C ${u} ${v - 3} ${s} ${t - 3} ${x} ${y - 2}`, '#ffae83', 1.1, 0.9),
  ];
}

const flipper = (a, b, c, d, e, f) => [
  edged(`M -16 -22 L ${a} ${b} L ${c} ${d} L ${e} ${f} Z`, '@flipper', '#24486c', 1.55),
  line(`M -14 -20 L ${c} ${d}`, '#b4e1dc', 1.3, 0.72),
  line(`M -16 -22 L ${e} ${f}`, '#24486c', 1.2, 0.8),
];

export function whale() {
  const ribbon = drawings(Object.fromEntries(flight.slice(1).map((row, i) => [`ribbon${i + 1}`, ribbonDrawing(row)])));
  return {
    paints: {
      bluePaper: linear([[0, '#9de0df'], [0.24, '#66bfd4'], [0.62, '#3c85b4'], [1, '#285580']]),
      redPaper: linear([[0, '#fa765e'], [0.49, '#e95c51'], [0.52, '#ce4652'], [1, '#ae414f']]),
      flipper: linear([[0, '#6cc1cf'], [0.48, '#4d9bbc'], [1, '#2e608d']], { x1: '0%', y1: '0%', x2: '90%', y2: '80%' }),
    },
    anchors: { tip: { layer: 'ribbon', x: 0, y: 0 }, eye: { layer: 'body', x: 39, y: -25 } },
    layers: [
      layer('ribbon', ribbonDrawing(flight[0]), { drawingInterpolation: 'morph', drawings: ribbon }),
      layer('body', [
        edged(silhouette, '@bluePaper', '#233d5b', 2.4),
        path('M -83 -21 L -63 -16 L -48 -6 L -65 -21 Z', '#a8dadd'),
        path('M -79 3 L -61 -4 L -49 -11 L -48 -5 L -63 5 Z', '#5a95b3'),
        path('M -49 -13 L -27 -45 L 13 -46 L 44 -39 L 23 -30 L -14 -28 Z', '#8bd0d7'),
        path('M -49 -13 L -14 -28 L 23 -30 L 5 -11 L -28 5 L -48 -5 Z', '#468ab0'),
        path('M 23 -30 L 44 -39 L 62 -25 L 65 -9 L 41 -5 L 5 -11 Z', '#5baec9'),
        path('M -28 5 L 5 -11 L 41 -5 L 65 -9 L 57 4 L 32 14 L 0 15 Z', '#afd9d7'),
        path('M -28 5 L 5 -11 L -3 5 L 31 11 L 56 4 L 32 14 L 0 15 Z', '#73afc3'),
        path('M 53 -29 L 61 -24 L 64 -11 L 59 -14 Z', '#a6d9d7'),
        line('M -44 -15 L -26 -43 L 12 -44 L 38 -39 M -13 -28 L 22 -30 L 42 -37', '#d2ede6', 1.45, 0.85),
        line('M -47 -8 L -17 -26 M -26 4 L 5 -11 L 40 -5 L 63 -9', '#275775', 1.12, 0.87),
        line('M 27 3 L 45 4 L 59 0 M 22 7 L 36 8 L 49 6', '#467a96', 0.85, 0.8),
        line('M 49 -11 Q 56 -11 60 -15', '#234c66', 1.25, 0.92),
        dot(39, -25, 3.8, '#203954'), dot(40, -26, 1.15, '#f7ebd8'),
      ], { transform: { x: flight[0][1], y: flight[0][2], rotation: flight[0][3] } }),
      layer('fiber', [], {
        parent: 'body', clip: { type: 'path', d: silhouette },
        details: [grain('blue-pulp', 170, -84, -46, 151, 62, ['#ebf2da', '#2c5182'], [0.7, 2.3], [0.09, 0.23])],
      }),
      layer('flipper', flipper(-5, -45, 13, -60, 10, -38), {
        parent: 'body', drawingInterpolation: 'morph',
        drawings: drawings({
          pressed: flipper(-3, -37, 18, -38, 9, -23),
          creased: flipper(-1, -22, 18, -9, 1, -4),
          finished: flipper(1, -16, 11, 5, -2, 8),
        }),
      }),
    ],
  };
}
