import { at, between, brush, ink, layer, lin, path, slot as c, texture } from './art.mjs';

const root = { x: -38, y: 105 };
const upperLength = 302;
const foreLength = 159;
export const grip = { x: 91, y: 5 };
export const placement = { x: 472, y: 189 };
const upperCut = `M -57 -86 C 78 -100 142 -75 208 -58 C 248 -48 269 -48 304 -38 C 322 -29 322 27 307 44
  C 266 50 225 42 194 51 C 111 74 68 117 -57 121 Z`;

// Each line follows the same landmarks through the deformation. The wrist edge
// sits under the cuff. Index tip, web, thumb pad and heel have separate curves.
const drawings = {
  default: {
    back: 'C 6 -18 13 -25 28 -28 C 42 -35 53 -31 65 -24',
    index: 'C 78 -22 88 -20 95 -12 C 99 -7 97 -4 92 -3 C 87 -3 84 -7 81 -9 C 75 -12 70 -10 64 -6',
    thumb: 'C 62 1 69 5 78 7 C 85 6 94 7 97 12 C 100 19 96 24 88 25 C 78 26 72 24 63 25',
    heel: 'C 45 34 31 34 18 27 C 4 22 -2 23 -16 25',
    fold: 'M 29 -4 C 43 -13 56 -12 67 -8 C 75 -5 76 1 75 7 C 81 13 83 21 79 27 C 76 31 72 30 68 29 C 67 34 61 34 56 32 C 50 38 41 35 34 30 Q 24 22 17 20 Z',
    nail: [89, -12], pad: [91, 14], cuff: -1,
  },
  squeeze: {
    back: 'C 4 -19 12 -23 28 -26 C 43 -32 51 -28 65 -21',
    index: 'C 78 -20 87 -18 94 -11 C 98 -7 97 -4 92 -3 C 86 -3 84 -6 81 -8 C 75 -10 69 -8 63 -5',
    thumb: 'C 59 2 65 6 75 9 C 82 7 92 6 96 12 C 100 19 95 25 86 26 C 77 28 70 26 62 27',
    heel: 'C 45 35 28 32 17 26 C 5 21 -3 22 -16 25',
    fold: 'M 29 -4 C 43 -13 55 -12 65 -8 C 75 -4 75 2 74 8 C 81 14 82 22 78 28 C 76 32 71 30 67 30 C 66 35 60 35 55 33 C 49 37 40 36 32 29 Q 27 24 16 21 Z',
    nail: [89, -11], pad: [90, 14], cuff: -5,
  },
  lower: {
    back: 'C 5 -19 14 -21 29 -23 C 42 -28 53 -24 67 -21',
    index: 'C 80 -21 91 -20 98 -13 C 102 -8 99 -5 94 -4 C 88 -3 85 -7 82 -8 C 75 -10 70 -10 63 -5',
    thumb: 'C 60 1 63 5 74 9 C 83 8 94 6 98 11 C 101 17 97 22 88 25 C 78 28 70 25 62 28',
    heel: 'C 47 35 31 35 17 29 C 5 24 -5 22 -16 25',
    fold: 'M 30 -3 C 46 -11 56 -11 67 -6 C 75 -1 76 1 76 8 C 84 15 83 22 80 28 C 77 32 73 32 68 30 C 67 34 62 35 57 33 C 51 39 40 36 32 30 Q 25 24 16 23 Z',
    nail: [92, -12], pad: [93, 14], cuff: 2,
  },
  lineUp: {
    back: 'C 5 -20 11 -23 27 -26 C 43 -31 55 -28 67 -22',
    index: 'C 80 -22 91 -20 98 -13 C 102 -9 98 -6 93 -4 C 87 -3 84 -7 81 -8 C 73 -11 69 -9 62 -5',
    thumb: 'C 59 2 62 6 74 10 C 84 8 96 6 99 11 C 102 17 97 23 89 26 C 79 28 71 27 61 27',
    heel: 'C 43 33 32 36 16 29 C 3 22 -5 22 -16 25',
    fold: 'M 29 -4 C 43 -13 56 -11 67 -7 C 76 -3 76 1 75 8 C 83 16 83 23 78 29 C 75 33 70 30 67 31 C 65 36 60 35 54 34 C 49 39 39 35 33 31 Q 24 24 16 22 Z',
    nail: [92, -12], pad: [94, 14], cuff: 3,
  },
  brace: {
    back: 'C 4 -18 11 -22 28 -24 C 42 -30 53 -28 65 -23',
    index: 'C 78 -24 93 -20 98 -12 C 101 -7 97 -4 92 -2 C 86 -1 84 -5 80 -7 C 73 -10 69 -9 62 -5',
    thumb: 'C 59 1 61 6 74 10 C 82 10 92 7 97 10 C 102 15 99 22 91 25 C 80 29 70 28 62 27',
    heel: 'C 45 35 31 35 18 28 C 7 23 -3 23 -16 25',
    fold: 'M 29 -4 C 43 -13 57 -11 67 -7 C 76 -4 77 2 76 9 C 84 17 85 24 79 29 C 76 33 71 32 67 31 C 66 36 60 36 54 34 C 51 39 40 36 32 30 Q 25 23 17 21 Z',
    nail: [92, -10], pad: [94, 14], cuff: 1,
  },
  part: {
    back: 'C 4 -20 11 -23 28 -25 C 43 -32 55 -29 66 -25',
    index: 'C 79 -28 92 -25 99 -20 C 104 -16 101 -11 96 -9 C 89 -7 87 -11 82 -12 C 73 -13 69 -10 62 -6',
    thumb: 'C 59 0 64 6 75 10 C 85 12 96 15 99 21 C 102 27 96 32 89 31 C 80 31 71 30 60 28',
    heel: 'C 43 35 31 35 16 27 C 5 22 -2 22 -16 25',
    fold: 'M 28 -4 C 41 -12 55 -10 67 -8 C 74 -7 79 -1 78 7 C 85 11 89 21 85 28 C 82 33 77 33 72 31 C 68 36 64 36 57 35 C 50 39 40 37 31 29 Q 21 23 16 21 Z',
    nail: [95, -17], pad: [96, 24], cuff: -1,
  },
  open: {
    back: 'C 4 -21 11 -25 27 -26 C 41 -34 55 -33 68 -28',
    index: 'C 79 -32 94 -37 102 -35 C 108 -33 109 -26 103 -23 C 95 -19 90 -21 85 -20 C 76 -16 70 -12 63 -8',
    thumb: 'C 59 -1 64 7 76 12 C 87 17 96 25 97 31 C 98 37 93 41 86 38 C 78 34 68 31 57 29',
    heel: 'C 41 35 28 34 16 26 C 5 19 -3 21 -16 25',
    fold: 'M 29 -4 C 44 -15 59 -14 70 -13 C 78 -14 85 -10 86 -5 C 95 -8 100 1 95 6 C 92 12 87 13 80 13 C 82 19 76 23 67 22 C 68 28 53 34 37 27 Q 26 23 17 19 Z',
    nail: [101, -30], pad: [92, 33], cuff: -4,
  },
  recoil: {
    back: 'C 5 -22 14 -24 27 -29 C 42 -36 57 -34 68 -29',
    index: 'C 79 -34 94 -41 103 -40 C 109 -38 110 -32 105 -29 C 97 -23 90 -24 85 -22 C 75 -17 69 -12 63 -8',
    thumb: 'C 57 -1 63 7 72 13 C 82 19 91 28 92 34 C 94 41 88 44 82 41 C 75 38 68 33 56 28',
    heel: 'C 38 34 27 32 16 26 C 4 19 -2 21 -16 25',
    fold: 'M 29 -4 C 45 -16 59 -16 71 -16 C 82 -17 86 -12 88 -7 C 97 -8 101 -1 97 5 C 94 11 86 13 79 14 C 79 20 75 23 67 22 C 63 29 49 33 36 27 Q 24 22 17 20 Z',
    nail: [102, -35], pad: [87, 36], cuff: -7,
  },
  withdraw: {
    back: 'C 4 -19 12 -26 29 -31 C 43 -39 54 -38 68 -31',
    index: 'C 79 -38 91 -37 98 -33 C 103 -29 101 -23 95 -21 C 88 -18 84 -21 80 -20 C 72 -18 68 -14 62 -9',
    thumb: 'C 56 -2 57 4 65 10 C 74 15 83 20 87 25 C 92 31 88 36 80 35 C 71 33 62 30 53 27',
    heel: 'C 39 35 28 34 16 26 C 5 19 -3 21 -16 25',
    fold: 'M 29 -4 C 43 -14 57 -15 70 -15 C 79 -15 83 -10 84 -4 C 91 -3 96 7 92 13 C 88 20 82 20 76 20 C 76 24 71 27 64 26 C 60 32 48 34 35 29 Q 25 24 17 20 Z',
    nail: [94, -29], pad: [82, 28], cuff: -3,
  },
};

const silhouette = p => `M -16 -18 ${p.back} ${p.index} ${p.thumb} ${p.heel} Z`;
const offsetCurve = ([[x, y], ...tail]) => `M ${x} ${y} C ${tail.flat().join(' ')}`;

function handPaint(style, p) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  const [nx, ny] = p.nail;
  const [tx, ty] = p.pad;
  return [
    path(p.fold, painted ? '@folded' : c('skinShade')),
    path(silhouette(p), painted || wash ? '@skin' : c('skin')),
    path(`M -15 -19 ${p.back} ${p.index} Q 60 -11 55 -11 Q 44 -19 26 -18 Q 6 -15 -15 -9 Z`,
      c(painted ? 'skinCool' : 'skinLit'), painted ? .5 : .53),
    path(`M 15 2 C 29 -4 42 -4 50 3 C 61 0 58 -12 67 -16 C 70 -19 83 -18 ${nx} ${ny - 2} C 73 -12 77 -5 62 -3 C 51 2 51 13 44 18 C 27 21 14 10 15 2 Z`,
      painted ? '@planes' : c('skinLit'), painted ? .77 : .59),
    path(offsetCurve([[tx - 5, ty - 2], [tx - 2, ty - 5], [tx + 2, ty - 4], [tx + 3, ty - 1]]) +
      ` C ${tx + 3} ${ty + 3} ${tx - 3} ${ty + 4} ${tx - 7} ${ty + 2} Z`,
      c('skinLit'), painted ? .78 : .58),
    path(`M ${nx - 6} ${ny - 2} Q ${nx - 1} ${ny - 6} ${nx + 4} ${ny - 2} Q ${nx + 8} ${ny + 1} ${nx + 1} ${ny + 4} Q ${nx - 4} ${ny + 3} ${nx - 6} ${ny - 2} Z`,
      c('nail'), painted ? .9 : .71),
  ];
}

function handShadows(style, p) {
  const painted = style === 'painted';
  const [tx, ty] = p.pad;
  return [
    path(`M -17 11 Q 2 8 15 14 C 25 22 39 23 51 19 C 65 14 67 18 ${tx - 8} ${ty + 1} Q ${tx + 7} ${ty + 2} ${tx + 9} ${ty - 2} Q ${tx + 14} ${ty + 12} 62 27 ${p.heel} L -17 11 Z`,
      painted ? '@core' : c('skinShade'), painted ? .86 : .74),
    path(`M 45 10 Q 52 3 62 -5 C 59 1 63 6 73 10 Q 65 15 51 16 Q 46 16 45 10 Z`,
      c('skinShade'), painted ? .53 : .42),
    path('M -16 -17 C -7 -12 3 -8 11 -2 C 15 6 1 12 -11 16 L -16 17 Z',
      c('skinCore'), painted ? .39 : .28),
  ];
}

function handInk(style, p) {
  const wash = style === 'wash';
  const painted = style === 'painted';
  const [nx, ny] = p.nail;
  const [tx, ty] = p.pad;
  return [
    ink(silhouette(p), c('skinInk'), wash ? 1.36 : painted ? .97 : 1.54, painted ? .53 : .89),
    ink(p.fold, c('skinInk'), wash ? 1.1 : .86, painted ? .55 : .8),
    brush([[13, -7, 0], [25, -10, .95], [37, -8, 1.56], [43, -4, .94], [48, 1, 0]], c('skinInk'), painted ? .52 : .75),
    brush([[44, 21, 0], [51, 17, 1.4], [58, 15, 1.35], [65, 16, .6], [70, 18, 0]], c('skinInk'), painted ? .64 : .83),
    brush([[53, -14, 0], [57, -13, .86], [60, -11, 1], [61, -9, 0]], c('skinInk'), .58),
    brush([[nx - 7, ny - 1, 0], [nx - 5, ny + 1, .94], [nx - 2, ny + 3, .71], [nx + 1, ny + 2, 0]], c('skinInk'), .63),
    brush([[tx - 9, ty + 2, 0], [tx - 5, ty + 2, .92], [tx - 1, ty + 1, .91], [tx + 1, ty, 0]], c('brassLit'), .7),
    brush([[56, 27, 0], [59, 29, .95], [62, 29, .85], [66, 27, 0]], c('skinInk'), .67),
    ...(style === 'graphic' ? [] : [
      ink('M 23 -16 Q 31 -21 39 -19 M 29 -14 Q 34 -17 41 -17', c('skinLit'), painted ? .95 : 1.04, .74),
      ink('M 11 13 L 16 16 M 13 16 L 18 19 M 16 18 L 22 22 M 20 21 L 27 24 M 23 23 L 29 25', c('skinInk'), wash ? .95 : .49, wash ? .55 : .35),
      ink(`M ${tx - 15} ${ty + 5} L ${tx - 10} ${ty + 7} M ${tx - 12} ${ty + 4} L ${tx - 7} ${ty + 6}`, c('skinInk'), wash ? .93 : .57, .41),
    ]),
  ];
}

function sleeveShape(p) {
  const shift = p.cuff;
  return `M -43 -21 C -34 -35 -20 -42 -4 -39 C 23 -43 54 ${-41 + shift} 72 ${-30 + shift} C 95 ${-23 + shift} 120 -20 146 -22
    C 156 -18 157 -7 156 8 C 157 19 154 30 144 32
    C 112 31 99 ${38 + shift} 65 ${40 + shift} C 23 45 4 38 -21 36
    C -42 32 -51 13 -46 -4 Q -46 -15 -43 -21 Z`;
}

function sleevePaint(style, p) {
  const shift = p.cuff;
  const painted = style === 'painted';
  const wash = style === 'wash';
  return [
    path(sleeveShape(p), painted || wash ? '@sleeve' : c('wool')),
    path(`M -42 -20 C -27 -36 -1 -43 26 ${-33 + shift} Q 60 ${-40 + shift} 84 ${-27 + shift} Q 101 -17 133 -22 L 143 -16
      C 115 -7 89 ${-12 + shift} 63 ${-21 + shift} C 35 -29 -14 -31 -42 -20 Z`,
      painted ? '@sleeveCool' : c('woolLit'), painted ? .74 : .77),
    path(`M -40 15 Q 1 37 58 ${28 + shift} C 88 ${25 + shift} 110 18 145 20 L 147 35
      C 105 36 82 ${42 + shift} 49 44 Q 5 44 -40 43 Z`, c('woolShade'), .86),
    path(`M -20 28 Q 23 35 54 ${31 + shift} Q 96 ${29 + shift} 121 18 L 140 18 Q 116 38 78 37 Q 27 45 -20 31 Z`,
      painted ? '@sleeveBounce' : c('woolBounce'), painted ? .57 : .47),
    path(`M 15 -13 C 44 -20 61 ${-11 + shift} 92 -10 Q 62 -7 31 -8 L 15 -6 Z`, c('woolLit'), .42),
    path(`M 2 11 C 29 13 47 ${4 + shift} 79 1 Q 56 9 23 17 Z`, c('woolShade'), .49),
    brush([[14, -30, 0], [39, -28 + shift, 1.12], [72, -21 + shift, 1.52], [106, -17, .68], [130, -16, 0]], c('woolLit'), .75),
    ...(wash ? [
      ink(`M 18 21 L 29 32 M 28 19 L 40 34 M 39 18 L 50 ${32 + shift} M 51 15 L 60 ${32 + shift} M 62 13 L 71 ${28 + shift}`,
        c('woolShade'), 1.3, .57),
      ink('M 67 -14 Q 92 -5 131 -10 M 65 -11 Q 95 -4 120 -6', c('woolShade'), .8, .48),
      ink('M -31 -24 Q -26 -12 -30 16 M -25 -27 Q -21 -16 -24 22 M -18 -29 Q -15 -11 -17 25 M -10 -32 L -6 22',
        c('woolShade'), .88, .61),
    ] : []),
  ];
}

function cuffPaint(style, p) {
  const delta = p.cuff * .3;
  const painted = style === 'painted';
  return [
    path(`M 127 ${-25 + delta} Q 143 ${-26 + delta} 155 -21 C 164 -12 166 4 162 25
      Q 161 31 153 33 L 128 ${33 + delta} Q 137 15 134 0 Q 133 -12 127 ${-25 + delta} Z`,
      painted ? '@cuff' : c('woolShade')),
    path(`M 131 ${-21 + delta} Q 143 -24 155 -18 Q 159 -15 160 -10 Q 147 -20 134 -16 Z`, c('woolLit'), .84),
    path('M 157 -19 Q 170 -7 162 26 Q 160 31 154 32 Q 160 22 160 12 Q 162 -6 157 -19 Z',
      c('woolBounce'), .88),
    brush([[139, -13 + delta, 0], [143, -4, 1.1], [145, 8, 1.5], [145, 20, .92], [142, 27, 0]], c('stitch'), .68),
    ...[[139, -12], [141.4, -7.5], [142.5, -2.25], [143, 3], [144, 9.5], [143.5, 15.5], [143, 21.5]]
      .map(([x, y]) => ink(`M ${x} ${y + delta * .3} l 1.8 1.2`, c('stitch'), .95, .75)),
  ];
}

function redrawLayer(id, role, render, controls = {}, variantControls = () => ({})) {
  const [base, ...alternate] = Object.entries(drawings);
  const variants = Object.fromEntries(alternate.map(([name, p]) => [name, {
    shapes: render(p), ...variantControls(p),
  }]));
  return layer(id, role, render(base[1]), { ...controls, ...variantControls(base[1]), drawings: variants });
}

export function keeperFor(style) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  const sleeveClip = p => ({ clip: { type: 'path', d: sleeveShape(p) } });
  const handClip = p => ({ clip: { type: 'path', d: silhouette(p) } });
  return {
    paints: {
      upper: lin(-19, -35, 177, 69, [0, 'woolShade'], [.48, 'wool'], [.7, 'woolLit'], [1, 'woolShade']),
      sleeve: lin(32, -40, 75, 43, [0, 'wool'], [.38, 'wool'], [.76, 'woolShade'], [1, 'woolBounce']),
      sleeveCool: lin(0, -6, 131, -23, [0, 'wool', .08], [.56, 'woolLit', .73], [1, 'paneLight', .58]),
      sleeveBounce: lin(-15, 28, 148, 29, [0, 'woolShade', 0], [.65, 'woolBounce', .49], [1, 'brass', .84]),
      cuff: lin(141, -25, 143, 35, [0, 'woolLit'], [.35, 'woolShade'], [.7, 'woolShade'], [1, 'woolBounce']),
      skin: lin(18, -28, 62, 35, [0, 'skinCool'], [.32, 'skin'], [.73, 'skinLit'], [1, 'skinShade']),
      folded: lin(46, 1, 67, 40, [0, 'skinCore'], [.53, 'skinShade'], [.76, 'skin'], [1, 'skinCore']),
      planes: lin(24, -23, 70, 24, [0, 'skinLit', .06], [.65, 'skinLit', .64], [1, 'skinLit']),
      core: lin(14, 12, 73, 35, [0, 'skinCore'], [.39, 'skinShade'], [.65, 'skinCool'], [1, 'skinShade']),
    },
    anchors: {
      grip: { layer: 'handPaint', ...grip },
      palm: { layer: 'handPaint', x: 34, y: 3 },
    },
    layers: [
      layer('upperArm', 'paint', [
        path(upperCut, painted || wash ? '@upper' : c('woolShade')),
        path('M -18 -76 C 88 -79 117 -63 196 -49 L 270 -39 L 277 -29 C 203 -36 171 -37 127 -44 Q 62 -60 -13 -50 Z', c('woolLit'), .45),
        path('M -29 100 C 88 78 103 43 182 42 Q 238 44 287 35 Q 237 51 190 58 C 119 74 75 109 -29 122 Z', c('woolShade'), .71),
        brush([[13, 49, 0], [71, 34, 3.2], [115, 21, 4], [155, 15, 1.9], [190, 12, 0]], c('woolShade'), .65),
        ...(wash ? [
          ink('M 30 -28 L 72 22 M 45 -33 L 88 19 M 61 -34 L 103 15 M 76 -34 L 119 9 M 96 -29 L 134 8', c('woolShade'), 1.1, .53),
          ink('M 81 20 Q 122 22 161 10 M 61 24 Q 106 26 146 16 M 35 33 Q 94 31 121 23', c('woolShade'), .81, .53),
        ] : []),
      ], style === 'graphic' ? {} : {
        clip: { type: 'path', d: upperCut },
        details: [texture('dash', 'coat twill', 620, [-55, -78, 365, 193], ['woolLit', 'woolShade'], [1.25, 6], [.075, .24], [42, 63])],
      }),
      layer('forearm', 'rig', [], { parent: 'upperArm', transform: { x: upperLength } }),
      redrawLayer('sleevePaint', 'paint', p => sleevePaint(style, p), {
        parent: 'forearm',
        ...(style === 'graphic' ? {} : { details: [
          texture('dash', 'knapped sleeve', 510, [-41, -48, 203, 96], ['woolLit', 'woolShade', 'stitch'], [.7, 5], [.1, .33], [41, 58]),
          texture('grain', 'indigo wool', 195, [-37, -49, 193, 91], ['woolShade', 'woolLit'], [.65, 2.6], [.09, .26]),
        ] }),
      }, sleeveClip),
      layer('wrist', 'rig', [], { parent: 'forearm', transform: { x: foreLength } }),
      redrawLayer('handPaint', 'paint', p => handPaint(style, p), { parent: 'wrist' }),
      redrawLayer('handShadow', 'shadow', p => handShadows(style, p), { parent: 'wrist', edgeSoftness: painted ? 1.3 : wash ? .55 : 0 }, handClip),
      redrawLayer('handInk', 'ink', p => handInk(style, p), { parent: 'wrist' }),
      ...(style === 'graphic' ? [] : [redrawLayer('handGrain', 'material', () => [], {
        parent: 'wrist',
        details: [texture('grain', 'scumbled skin', wash ? 300 : 180, [-14, -41, 124, 84], ['skinCool', 'skinCore', 'skinLit'],
          [.55, 2.7], wash ? [.07, .27] : [.065, .17])],
      }, p => ({ ...handClip(p), detailTransform: { x: (p.nail[0] - 89) * .23, y: (p.nail[1] + 12) * .27 } }))]),
      redrawLayer('cuff', 'ink', p => cuffPaint(style, p), { parent: 'forearm' }),
    ],
  };
}

// Fit two cuff joints to the desired wrist on the raised-elbow branch. Runtime
// contact then takes over between arrive and drop and can resolve a new point.
function fit({ x, y }, handAngle) {
  const rad = handAngle * Math.PI / 180;
  const wx = x - root.x - grip.x * Math.cos(rad) + grip.y * Math.sin(rad);
  const wy = y - root.y - grip.x * Math.sin(rad) - grip.y * Math.cos(rad);
  const d = Math.hypot(wx, wy);
  const upper = Math.atan2(wy, wx) - Math.acos((upperLength ** 2 + d ** 2 - foreLength ** 2) / (2 * upperLength * d));
  const fore = Math.atan2(wy - upperLength * Math.sin(upper), wx - upperLength * Math.cos(upper));
  return [upper * 180 / Math.PI, (fore - upper) * 180 / Math.PI, handAngle - fore * 180 / Math.PI];
}

export function keeperActor(style) {
  const arm = [
    [0, { x: 360, y: 120 }, 13, 'smooth'],
    ['anticipate', { x: 349, y: 109 }, 4, 'in'],
    [between('anticipate', 'arrive', .44), { x: 401, y: 135 }, 8, 'smooth'],
    [between('anticipate', 'arrive', .74), { x: 448, y: 163 }, 16, 'out'],
    ['arrive', placement, 18, 'hold'],
    ['drop', placement, 18, 'in'],
    [at('drop', .14), { x: 466, y: 163 }, 10, 'out'],
    [at('drop', .32), { x: 431, y: 125 }, -5, 'smooth'],
    [at('drop', .66), { x: 393, y: 113 }, 2, 'smooth'],
    [at('drop', 1.08), { x: 327, y: 91 }, 7, 'smooth'],
    [at('drop', 1.65), { x: 257, y: -59 }, 20, 'linear'],
  ].map(([at, position, angle, ease]) => ({ at, angles: fit(position, angle), ease }));
  const poseSequence = [
    [0, 'default', 'hold'],
    [at('anticipate', -.21), 'default', 'morph'],
    ['anticipate', 'squeeze', 'morph'],
    [between('anticipate', 'arrive', .44), 'lower', 'morph'],
    [between('anticipate', 'arrive', .74), 'lineUp', 'morph'],
    ['arrive', 'brace', 'morph'],
    [at('drop', -.075), 'brace', 'hold'],
    [at('drop', .065), 'part', 'morph'],
    [at('drop', .195), 'open', 'morph'],
    [at('drop', .36), 'recoil', 'morph'],
    [at('drop', .65), 'open', 'morph'],
    [at('drop', 1.09), 'withdraw', 'morph'],
  ].map(([at, drawing, interpolation]) => ({ at, drawing, interpolation }));
  const layers = ['sleevePaint', 'handPaint', 'handShadow', 'handInk', 'cuff'];
  if (style !== 'graphic') layers.push('handGrain');
  const tracks = Object.fromEntries(['upperArm', 'forearm', 'wrist'].map((joint, index) => [
    `parts.${joint}.rotation`,
    arm.map(({ at, angles, ease }) => ({ at, value: angles[index], ease })),
  ]));
  tracks.x = [{ at: 0, value: root.x, ease: 'hold' }, { at: at('drop', 1.15), value: root.x, ease: 'in' },
    { at: at('drop', 1.8), value: root.x - 206 }];
  tracks.opacity = [{ at: 0, value: 1, ease: 'hold' }, { at: at('drop', 1.16), value: 1, ease: 'smooth' },
    { at: at('drop', 1.61), value: 0 }];
  return {
    id: 'keeper', asset: 'keeper', transform: root,
    tracks,
    exposures: Object.fromEntries(layers.map(id => [id, poseSequence])),
  };
}
