import { ink, shape } from '../nsl/drawing.mjs';

// Each silhouette has its own bending line. Move the artwork's painted patches,
// wing veins, and texture boundary along the same line as the outline.
const span = (value, min, max) => Math.min(1, Math.max(0, (value - min) / (max - min)));
const bend = (curve, amount) => Math.sin(Math.PI * amount) * curve;

function wing({ fold, tip, arch, pinch }) {
  return (x, y) => {
    const distance = span(-x, -10, 168);
    const trailing = span(y, -31, 100);
    return [
      x + fold * distance ** 1.5 + pinch * trailing * distance,
      y + tip * distance ** 2 + bend(arch, distance) - pinch * trailing * distance,
    ];
  };
}

function scarf({ lift, curl, pull }) {
  return (x, y) => {
    const distance = span(-x, -5, 182);
    return [x + pull * distance ** 2, y + lift * distance ** 2 + bend(curl, distance)];
  };
}

function coat({ shoulder, hem, tuck }) {
  return (x, y) => {
    const shoulderWeight = span(-y, 3, 117);
    const hemWeight = span(y, -56, 22);
    return [
      x + shoulder * shoulderWeight + hem * hemWeight ** 2,
      y + tuck * shoulderWeight,
    ];
  };
}

function head({ squash, muzzle, crown }) {
  return (x, y) => {
    const profile = span(x, -49, 84);
    return [x + muzzle * profile ** 2, y * (1 - squash) + crown * (1 - profile)];
  };
}

const redraws = {
  huddle: {
    wing: { fold: 17, tip: 17, arch: 11, pinch: 11 },
    scarf: { lift: 54, curl: 21, pull: 44 },
    coat: { shoulder: -14, hem: -6, tuck: 14 },
    head: { squash: 0.13, muzzle: -5, crown: 5 },
  },
  gust: {
    wing: { fold: -8, tip: -47, arch: -36, pinch: 15 },
    scarf: { lift: -81, curl: 9, pull: -10 },
    coat: { shoulder: 20, hem: 19, tuck: 8 },
    head: { squash: 0.23, muzzle: -12, crown: 6 },
  },
  gather: {
    wing: { fold: 29, tip: 31, arch: 16, pinch: 19 },
    scarf: { lift: 46, curl: -27, pull: 34 },
    coat: { shoulder: -15, hem: 6, tuck: 18 },
    head: { squash: 0.17, muzzle: -3, crown: 4 },
  },
  lean: {
    wing: { fold: 7, tip: -23, arch: -20, pinch: 4 },
    scarf: { lift: -47, curl: 26, pull: 6 },
    coat: { shoulder: 18, hem: -13, tuck: -10 },
    head: { squash: -0.07, muzzle: 9, crown: -2 },
  },
  spill: {
    wing: { fold: -3, tip: 36, arch: 15, pinch: 2 },
    scarf: { lift: -24, curl: -22, pull: 13 },
    coat: { shoulder: 20, hem: -5, tuck: -3 },
    head: { squash: -0.04, muzzle: 7, crown: 0 },
  },
  ease: {
    wing: { fold: 18, tip: 23, arch: -5, pinch: 10 },
    scarf: { lift: 49, curl: 14, pull: 29 },
    coat: { shoulder: -7, hem: 4, tuck: 1 },
    head: { squash: 0.06, muzzle: 2, crown: -1 },
  },
};

const contours = {
  // The gust folds a wing scallop into a corner, then blows the lower vane flat.
  wing: {
    gust: 'M 23 -6 C -14 -55 -101 -80 -172 -60 C -164 -40 -147 -33 -126 -39 C -133 -18 -146 14 -166 47 C -97 76 -24 72 16 24 Z',
    gather: 'M 23 -6 C -7 -35 -80 -28 -135 16 C -124 27 -116 39 -102 43 C -119 51 -114 92 -121 103 C -71 132 -19 95 16 24 Z',
  },
  scarf: {
    gust: 'M 7 -6 C -43 -13 -64 -10 -94 -22 Q -143 -46 -191 -95 L -170 -80 L -195 -76 C -160 -62 -133 -18 -91 -3 Q -50 24 5 14 Z',
    lean: 'M 7 -6 C -30 -13 -67 10 -84 4 Q -130 -17 -171 -58 L -152 -44 L -177 -49 C -151 -34 -129 6 -91 32 Q -49 48 5 14 Z',
  },
};

// These inherited paths use only absolute M/L/Q/C/Z with coordinate pairs.
// The redrawn contour can be replaced without losing the interior ink or grain.
function redrawnShape(original, map, contour) {
  if (original.type === 'path') {
    const d = contour ?? original.d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) =>
      map(Number(x), Number(y)).map(coordinate => Math.round(coordinate * 100) / 100).join(' '));
    return { ...original, d };
  }
  const [cx, cy] = map(original.cx, original.cy);
  return { ...original, cx, cy };
}

const drawnLayers = {
  scarf: ['scarf', scarf],
  farWing: ['wing', wing],
  wing: ['wing', wing],
  wingDust: ['wing', wing, 'wing'],
  body: ['coat', coat],
  coatDust: ['coat', coat, 'body'],
  ruff: ['coat', coat],
  head: ['head', head],
  faceDust: ['head', head, 'head'],
  feelers: ['head', head],
  brow: ['head', head],
};
export const redrawLayers = Object.keys(drawnLayers);

// Draw a neutral, unloaded hand after the fingers finish opening.
const emptyPalm = [
  shape('M -8 -8 Q 3 -8 12 -11 L 22 -21 Q 26 -26 30 -22 Q 32 -19 27 -13 L 22 -6 L 32 -10 Q 38 -14 40 -9 Q 41 -6 36 -3 L 28 1 L 38 1 Q 44 2 43 6 Q 41 10 34 9 L 21 9 Q 15 13 9 10 L -7 6 Z', '#b28b73'),
  ink('M 5 2 Q 14 7 19 2 M 19 -8 L 24 -13 M 25 0 L 31 -2', '#745361', 2),
  ink('M 17 -13 L 24 -22 M 30 -8 L 37 -9 M 33 4 L 41 4', '#ffd199', 2),
];

export function redrawMoth(asset, morph) {
  for (const layer of asset.layers) {
    const spec = drawnLayers[layer.id];
    if (!spec) continue;
    const [region, mapFor, clippedLayer] = spec;
    layer.drawings = Object.fromEntries(Object.entries(redraws).map(([name, regions]) => {
      const map = mapFor(regions[region]);
      const edge = contours[layer.id]?.[name];
      const drawing = { shapes: layer.shapes.map((item, index) => redrawnShape(item, map, index === 0 ? edge : undefined)) };
      if (clippedLayer) {
        drawing.clip = redrawnShape(layer.clip, map, contours[clippedLayer]?.[name]);
      }
      return [name, drawing];
    }));
    if (morph) layer.drawingInterpolation = 'morph';
  }
  const hand = asset.layers.find(layer => layer.id === 'hand');
  hand.drawings.empty = { shapes: emptyPalm };
}
