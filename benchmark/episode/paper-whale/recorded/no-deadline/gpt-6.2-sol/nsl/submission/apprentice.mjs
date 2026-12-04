import { dot, drawings, edged, grain, layer, line, linear, oval, path } from './drawing.mjs';

const ink = '#342a37';
const seam = '#96ae9a';
const skinInk = '#6f3a3b';
const hair = 'M -38 21 C -51 22 -61 11 -60 0 C -72 -5 -72 -20 -65 -28 C -80 -43 -70 -56 -57 -60 C -63 -76 -44 -87 -31 -84 C -20 -98 1 -98 12 -87 C 28 -92 44 -82 44 -72 C 59 -72 70 -60 65 -52 C 51 -43 34 -49 22 -56 C 25 -45 15 -38 3 -43 C 0 -29 -11 -24 -20 -27 L -27 -1 Q -24 13 -38 21 Z';
const face = 'M -35 -47 C -17 -65 14 -68 34 -58 Q 47 -53 49 -38 Q 50 -30 54 -26 L 67 -16 Q 70 -10 62 -8 L 54 -8 Q 59 -2 54 3 Q 56 10 51 18 Q 44 31 25 32 Q 9 32 -4 23 Q -20 17 -31 4 Z';
const shirt = 'M -37 -124 Q -52 -116 -58 -93 L -64 -30 L -67 10 Q -28 40 36 23 L 58 2 Q 49 -18 50 -51 L 57 -101 Q 52 -126 24 -133 L 4 -135 Z';
const apron = 'M -16 -97 L 37 -103 Q 34 -51 53 -31 L 61 14 Q 23 36 -55 20 L -49 -4 Q -26 -35 -16 -97 Z';

const handOutline = d => edged(d, '@skin', skinInk, 1.65);
const handLines = d => line(d, '#974b40', 1.05, 0.9);
const foldHand = [
  handOutline('M -4 -6 Q 1 -8 7 -6 L 15 -6 Q 20 -5 22 -1 Q 22 2 17 2 L 12 0 L 19 5 Q 22 9 17 9 L 9 6 Q 3 8 -4 4 Z'),
  handLines('M 2 0 Q 7 -1 12 0 M 9 4 L 17 7'),
];
const reachHand = [
  handOutline('M -6 -6 Q 3 -8 6 -12 L 13 -16 Q 18 -17 18 -13 L 12 -6 L 24 -8 Q 28 -8 27 -4 L 18 0 L 27 1 Q 31 4 25 6 L 16 6 L 21 9 Q 23 12 17 13 Q 5 11 -5 6 Z'),
  handLines('M 8 -7 L 11 -6 M 11 1 L 18 0 M 11 6 L 16 6'),
];
const pinchHand = [
  handOutline('M -5 -6 Q 3 -7 7 -10 L 15 -9 Q 23 -6 22 -2 Q 21 0 17 0 Q 23 -1 23 4 Q 21 8 15 9 L 9 10 Q 3 9 -5 6 Z'),
  path('M 9 -5 Q 16 -8 20 -3 L 19 -1 L 14 -2 Q 9 -1 8 2 Z', '#f7be8c'),
  handLines('M 7 3 Q 12 -2 17 0 M 12 6 Q 18 5 21 3'),
  dot(18, 1.5, 1.12, '#a63d47'),
];
const supportHand = [
  handOutline('M -5 -6 Q 1 -7 5 -10 Q 10 -12 12 -9 L 11 -5 L 20 -4 Q 25 -2 22 1 L 17 3 L 21 4 Q 24 6 20 8 L 9 8 Q 4 9 -5 6 Z'),
  handLines('M 9 0 L 17 3 M 8 4 L 17 6'),
];
const braceHand = [
  handOutline('M -5 -7 Q 5 -9 12 -7 L 20 -6 Q 25 -5 25 -2 L 22 0 L 28 1 Q 30 4 26 6 L 15 7 L 8 10 Q 0 10 -5 5 Z'),
  handLines('M 7 0 Q 14 -2 22 0 M 11 4 L 23 3'),
];

const eyelid = '#422b36';
const expression = {
  working: [
    line('M 24 -38 Q 33 -44 43 -37', eyelid, 3.2),
    path('M 25 -28 Q 34 -33 44 -28 Q 37 -19 25 -28 Z', '#f6dfbe'),
    oval(39.1, -26, 3.4, 4.1, eyelid), dot(40, -26.9, 0.95, '#fff0d6'),
    line('M 25 -28 Q 34 -33 44 -28', eyelid, 1.8),
    line('M 39 7 Q 47 10 53 5', eyelid, 1.6),
  ],
  blink: [
    line('M 24 -38 Q 33 -44 43 -37', eyelid, 3.2),
    line('M 25 -27 Q 34 -22 44 -27', eyelid, 1.85),
    line('M 39 7 Q 47 10 53 5', eyelid, 1.6),
  ],
  notice: [
    line('M 23 -39 Q 32 -48 44 -42', eyelid, 3.15),
    path('M 24 -28 Q 32 -38 44 -32 Q 45 -22 36 -22 Q 28 -22 24 -28 Z', '#fff0d6'),
    oval(39.3, -29.5, 4.05, 5, eyelid), dot(40.4, -31.4, 1.2, '#fff0d6'),
    line('M 24 -28 Q 31 -37 43 -32', eyelid, 1.85),
    edged('M 44 3 Q 48 -1 53 1 Q 56 4 52 8 Q 46 10 44 3 Z', '#753740', '#633944', 1.2),
  ],
  alarm: [
    line('M 22 -41 Q 31 -52 45 -45', eyelid, 3.4),
    path('M 22 -29 Q 27 -39 39 -38 Q 46 -37 46 -30 Q 45 -21 35 -21 Q 26 -20 22 -29 Z', '#fff1d7'),
    oval(38.1, -31.9, 4.6, 5.7, eyelid), dot(39.4, -34, 1.35, '#fff0d6'),
    line('M 22 -29 Q 28 -41 42 -37 L 46 -33', eyelid, 2),
    edged('M 38 8 Q 41 -1 50 -2 Q 57 1 54 9 Q 51 17 43 15 Q 38 14 38 8 Z', '#58303b', '#693743', 1.25),
    path('M 43 12 Q 47 8 53 9 Q 49 15 43 14 Z', '#d97565'),
  ],
  strain: [
    line('M 23 -39 Q 31 -48 44 -39', eyelid, 3.2),
    path('M 23 -27 Q 31 -36 44 -31 Q 43 -22 34 -22 Q 28 -22 23 -27 Z', '#fff0d6'),
    oval(39, -28.5, 4.45, 4.4, eyelid), dot(40, -30.2, 1.15, '#fff0d6'),
    line('M 23 -27 Q 31 -36 44 -31', eyelid, 1.8),
    edged('M 38 7 Q 48 0 54 2 Q 58 5 52 10 Q 46 13 38 7 Z', '#63323b', '#703b40', 1.2),
    path('M 42 6 Q 48 2 54 3 L 54 5 L 45 8 Z', '#ffe4bf'),
  ],
  soften: [
    line('M 23 -39 Q 32 -47 44 -42', eyelid, 3.05),
    path('M 24 -27 Q 34 -35 45 -31 Q 43 -23 35 -22 Q 28 -21 24 -27 Z', '#fff0d6'),
    oval(39.2, -29, 4.1, 4.8, eyelid), dot(40.4, -30.8, 1.15, '#fff0d6'),
    line('M 24 -27 Q 33 -36 45 -31', eyelid, 1.8),
    line('M 38 6 Q 46 9 53 4', eyelid, 1.85),
  ],
  smile: smile(false),
  happyBlink: smile(true),
};

function smile(closed) {
  return [
    line('M 23 -41 Q 33 -48 45 -42', eyelid, 2.85),
    ...(closed ? [line('M 24 -28 Q 34 -37 45 -29', eyelid, 2.5)] : [
      path('M 24 -28 Q 32 -37 45 -32 Q 45 -24 36 -22 Q 29 -21 24 -28 Z', '#fff0d8'),
      oval(39, -29.8, 4.45, 5, eyelid), dot(40.4, -32, 1.3, '#fff0d6'),
      line('M 24 -28 Q 34 -38 45 -31', eyelid, 1.9),
    ]),
    line('M 31 -1 Q 33 -5 37 -5', '#a25143', 1.35),
    edged('M 34 3 Q 45 6 54 -1 Q 53 12 45 15 Q 38 16 34 3 Z', '#602f3c', '#753c40', 1.3),
    path('M 35 3 Q 46 5 53 0 L 51 6 Q 45 10 38 7 Z', '#ffe8c8'),
    path('M 40 12 Q 45 9 49 10 Q 46 15 41 13 Z', '#cf7668'),
    line('M 24 3 Q 28 1 31 1 M 23 7 L 27 6', '#b95d4e', 1.35, 0.78),
  ];
}

const armShape = 'M -8 -19 Q 13 -26 29 -21 L 68 -17 Q 81 -15 85 -7 L 86 5 Q 81 17 70 17 L 31 22 Q 11 25 -4 17 Q -14 10 -14 -2 Q -14 -11 -8 -19 Z';
function upperArm(far) {
  return [
    edged(armShape, far ? '#405654' : '@shirt', far ? '#37353e' : '#30353f', 2.5),
    path('M -6 9 Q 24 21 62 12 L 82 8 Q 81 17 69 17 L 28 22 Q 9 23 -6 16 Z', '#283c43', { opacity: 0.57 }),
    line('M 0 -17 Q 25 -23 59 -15', '#9caa85', 1.55, far ? 0.3 : 0.68),
    ...(!far ? [
      edged('M 59 -13 Q 70 -17 80 -9 L 82 6 Q 75 13 63 12 L 58 5 Z', '#a9675b', '#503a44', 1.6),
      path('M 63 -11 Q 72 -13 77 -7 L 76 8 L 64 9 Z', '#bf7b63'),
      line('M 61 -6 L 64 -8 M 67 -10 L 70 -10 M 74 -8 L 76 -6 M 77 -2 L 78 1 M 75 6 L 72 8 M 67 8 L 64 8', '#eabc8b', 1.05),
    ] : []),
  ];
}
function forearm(far) {
  const end = far ? 66 : 72;
  return [
    edged(`M -11 -12 Q 0 -18 13 -15 Q 33 -14 ${end - 15} -9 L ${end - 3} -8 L ${end + 4} -5 L ${end + 4} 6 L ${end - 10} 9 Q 31 15 9 17 Q -6 17 -12 9 Z`, far ? '#4d6860' : '@sleeve', '#334044', 2.2),
    path(`M -5 7 Q 22 13 ${end - 9} 4 L ${end + 3} 3 L ${end + 3} 7 L ${end - 12} 12 Q 22 17 8 17 Q -1 17 -5 13 Z`, '#2e494b', { opacity: 0.67 }),
    edged(`M ${end - 11} -11 L ${end + 1} -9 L ${end + 2} 7 L ${end - 10} 12 Z`, far ? '#647969' : '#78937a', '#344942', 1.5),
    line(`M 12 -11 Q 29 -11 ${end - 14} -6 M ${end - 7} -7 L ${end - 6} 7`, seam, 1.15, 0.73),
  ];
}

export function apprentice() {
  return {
    paints: {
      skin: linear([[0, '#f2be8b'], [0.42, '#dd926e'], [1, '#bf705e']], { x1: '86%', y1: '7%', x2: '10%', y2: '100%' }),
      hair: linear([[0, '#88574e'], [0.4, '#633e40'], [1, '#362c38']], { x1: '76%', y1: '2%', x2: '24%', y2: '100%' }),
      shirt: linear([[0, '#6d8874'], [0.42, '#4b6c66'], [1, '#344d50']], { x1: '89%', y1: '10%', x2: '15%', y2: '95%' }),
      sleeve: linear([[0, '#819985'], [0.45, '#5e7d74'], [1, '#496960']]),
      canvas: linear([[0, '#865c67'], [0.51, '#704657'], [1, '#503849']], { x1: '75%', y1: '6%', x2: '20%', y2: '100%' }),
      ochre: linear([[0, '#f2c375'], [0.55, '#da8e50'], [1, '#a45542']]),
    },
    anchors: {
      grip: { layer: 'hand', x: 17, y: 0 },
      brace: { layer: 'farHand', x: 18, y: 1 },
    },
    layers: [
      layer('farUpper', upperArm(true), { transform: { x: -30, y: -102, rotation: 30 } }),
      layer('farFore', forearm(true), { parent: 'farUpper', transform: { x: 78, y: 0, rotation: -55 } }),
      layer('body', [
        edged(shirt, '@shirt', ink, 2.6),
        path('M -39 -113 Q -21 -86 -29 -57 L -51 -10 L -67 10 L -64 -31 L -58 -93 Z', '#2f474a', { opacity: 0.63 }),
        line('M -42 -114 Q -29 -115 -11 -122 M -55 -78 Q -49 -70 -47 -58', seam, 1.15, 0.66),
        edged('M -34 -124 L -31 -137 L -14 -144 L 4 -141 L 25 -132 L 38 -113 L 22 -108 L 3 -119 L -12 -109 Z', '#648774', '#354748', 1.9),
        edged('M -29 -120 L -18 -124 L -11 -92 L -24 -88 Z M 31 -128 L 41 -123 L 49 -92 L 36 -95 Z', '#986d70', '#503746', 1.75),
        edged(apron, '@canvas', '#4b3444', 2.2),
        line('M -13 -93 L 34 -98 M -20 -57 Q -30 -19 -44 4', '#d5a28e', 1.35, 0.69),
        path('M -11 -88 L 32 -92 L 33 -88 L -11 -82 Z', '#b08683', { opacity: 0.4 }),
        edged('M -11 -45 L 30 -47 L 34 -19 Q 13 -10 -10 -18 Z', '#936573', '#553b4b', 1.6),
        line('M -7 -41 L 26 -43 M -6 -37 L -5 -22 Q 12 -17 28 -23', '#d0a394', 1.1, 0.8),
        line('M 16 -50 L 22 -67', '#904f43', 5), line('M 16 -50 L 22 -67', '#dbb36d', 2.5),
        dot(-13, -91, 4.4, '#d7ae77', { stroke: '#543e48', strokeWidth: 1.3 }),
        dot(34, -95, 4.4, '#d7ae77', { stroke: '#543e48', strokeWidth: 1.3 }),
        dot(-12.4, -92, 1.15, '#f7d893'), dot(34.6, -96, 1.15, '#f7d893'),
      ]),
      layer('bodyFiber', [], { clip: { type: 'path', d: shirt },
        details: [grain('woven-linen', 200, -66, -135, 125, 172, ['#ebc4a0', '#302e42'])] }),
      layer('head', [
        edged('M -18 -2 L 23 9 Q 13 31 24 45 L 8 59 L -19 48 L -24 35 Q -10 22 -18 -2 Z', '@skin', skinInk, 2.25),
        path('M -17 9 Q 1 24 19 21 Q 15 31 22 41 Q 1 35 -15 34 Z', '#aa6058'),
        edged(hair, '@hair', ink, 2.9),
        edged(face, '@skin', skinInk, 2.15),
        path('M -34 -47 Q -3 -71 30 -58 Q 48 -55 50 -36 Q 41 -44 32 -47 Q 9 -55 -6 -40 Q -19 -26 -18 -3 L -30 6 Z', '#a45b54', { opacity: 0.7 }),
        path('M 50 -35 Q 51 -25 66 -16 Q 69 -13 65 -11 Q 58 -14 55 -18 Z', '#f9c695'),
        path('M -4 15 Q 10 23 24 25 Q 41 27 50 16 Q 47 29 28 32 Q 8 32 -4 22 Z', '#b5685a', { opacity: 0.68 }),
        oval(30, -10, 15, 9.5, '#d77767', { opacity: 0.4 }),
        ...[[20,-13],[24,-15],[29,-12],[34,-14],[40,-12],[25,-9],[32,-8],[49,-16],[54,-14]].map(([x,y], i) =>
          dot(x, y, i % 3 === 0 ? 1.12 : 0.86, '#a3544d', { opacity: 0.8 })),
        line('M 57 -12 Q 61 -13 64 -11', '#995049', 1.25),
        edged('M -41 -45 C -43 -63 -27 -78 -10 -82 C 3 -90 23 -85 32 -77 Q 51 -76 59 -64 Q 65 -55 62 -52 Q 55 -46 43 -54 Q 32 -52 21 -62 Q 24 -55 15 -49 Q 7 -44 -3 -49 Q -4 -37 -14 -32 L -20 -11 L -29 -13 L -40 -22 Z', '@hair', ink, 2.35),
        line('M -42 -72 Q -32 -83 -20 -82 M -60 -52 Q -57 -58 -49 -59 M -69 -38 Q -65 -45 -61 -46 M -61 -21 Q -56 -18 -50 -20', '#ad765e', 2, 0.65),
        line('M -39 -65 Q -26 -81 -9 -78 Q -4 -86 9 -84 M 7 -79 Q 18 -83 30 -73 Q 40 -75 49 -65 M 28 -67 Q 38 -57 49 -58', '#bb8065', 2.3, 0.82),
        line('M -38 -52 Q -25 -67 -14 -65 M -29 -46 Q -18 -57 -5 -56 M -22 -35 Q -18 -46 -10 -49', '#976253', 1.6, 0.83),
        line('M -38 -32 L -26 -44 M -38 -26 L -24 -38', '#ebbf7b', 2.4),
        edged('M -22 -18 Q -31 -29 -40 -22 Q -48 -14 -41 -2 Q -35 7 -24 3 L -18 -3', '@skin', skinInk, 1.85),
        line('M -37 -12 Q -36 -20 -29 -15 Q -25 -11 -29 -7 Q -24 -4 -22 -8', '#9d4e46', 1.6),
        dot(-32, 1, 3.05, '#e1ae6d', { stroke: '#9e6556', strokeWidth: 1 }),
        dot(-33, 0, 0.95, '#f9dc9d'),
      ], { transform: { x: 16, y: -169, rotation: 1 } }),
      layer('hairTexture', [], { parent: 'head', clip: { type: 'path', d: 'M -67 -42 Q -48 -95 -4 -92 Q 42 -98 62 -58 Q 62 -47 42 -56 Q 32 -53 21 -63 Q 21 -48 0 -49 Q -8 -26 -20 -30 Q -48 -21 -67 -42 Z' },
        details: [grain('hair-fiber', 130, -70, -95, 136, 88, ['#d89a78', '#302737'], [0.6, 2.1], [0.09, 0.27])] }),
      layer('hairLock', [
        path('M -45 -35 Q -68 -42 -69 -28 Q -70 -20 -80 -22 Q -76 -14 -66 -18 Q -59 -20 -55 -28 L -46 -26 Z', '#50343c'),
        line('M -48 -34 Q -61 -38 -66 -31 Q -72 -21 -77 -22', '#a26c5b', 1.4, 0.8),
      ], { parent: 'head', transform: { pivotX: -48, pivotY: -32 } }),
      layer('expression', expression.working, { parent: 'head',
        drawings: drawings(Object.fromEntries(Object.entries(expression).filter(([id]) => id !== 'working'))) }),
      layer('neckerchief', [
        edged('M -8 2 Q -16 7 -23 24 Q -38 34 -55 34 L -48 23 L -60 19 Q -38 16 -28 9 Q -21 0 -12 -5 Z', '@ochre', '#81483f', 1.65),
        line('M -54 19 Q -40 20 -27 13 M -50 30 Q -37 29 -26 22', '#f4c27e', 1.35, 0.76),
      ], { transform: { x: -5, y: -125 } }),
      layer('collarCloth', [
        edged('M -30 -137 Q -14 -129 1 -129 Q 16 -128 29 -137 L 31 -127 Q 14 -111 -4 -116 Q -22 -119 -31 -127 Z', '@ochre', '#8e5141', 1.65),
        line('M -25 -132 Q 3 -117 24 -132', '#f7cf86', 1.9),
        edged('M -25 -125 Q -21 -133 -11 -130 Q -4 -126 -10 -118 Q -19 -114 -25 -119 Z', '#d39353', '#895043', 1.45),
        line('M -21 -124 Q -16 -128 -12 -125', '#f3bb70', 1.3),
      ]),
      layer('farHand', supportHand, { parent: 'farFore', transform: { x: 66, y: 0 }, drawings: drawings({ brace: braceHand }) }),
      layer('upperArm', upperArm(false), { transform: { x: 25, y: -113, rotation: 43 } }),
      layer('forearm', forearm(false), { parent: 'upperArm', transform: { x: 76, y: 0, rotation: -58 } }),
      layer('hand', foldHand, { parent: 'forearm', transform: { x: 72, y: 0 }, drawings: drawings({ reach: reachHand, pinch: pinchHand }) }),
    ],
  };
}
