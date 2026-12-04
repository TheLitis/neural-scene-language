import { bodyArt, cheekAnchor, earArt, eyeArt, headArt, legArt, oval, paints, pawArt, tailArt, whiskerArt } from './cat-art.mjs';
import { at as time } from './timing.mjs';

const ground = 402;
const layer = (id, shapes = [], extra = {}) => ({ id, shapes, ...extra });
const joint = (id, x, y, parent) => layer(id, [], { transform: { x, y }, ...(parent && { parent }) });
const anchor = (layer, x = 0, y = 0) => ({ layer, x, y });

const paws = [
  { id: 'farFore', parent: 'shoulder', start: 786, x: 7, y: 1, distant: true, first: 28, second: 37,
    steps: [[.47, .69, 715, 10], [1.05, 1.27, 662, 10], [1.63, 1.85, 612, 10],
      [2.21, 2.45, 573, 9], [3.69, 3.93, 560, 5]] },
  { id: 'farHind', parent: 'hip', start: 876, x: 8, y: -2, distant: true, hind: true, first: 31, second: 35,
    steps: [[.39, .61, 810, 12], [.97, 1.19, 757, 11], [1.55, 1.77, 707, 11],
      [2.13, 2.36, 669, 10], [4.08, 4.34, 647, 6]] },
  { id: 'nearFore', parent: 'shoulder', start: 766, x: -1, y: 4, first: 30, second: 33,
    steps: [[.21, .43, 737, 12], [.79, 1.01, 685, 13], [1.37, 1.59, 633, 13],
      [1.95, 2.17, 586, 11], [2.46, 2.72, 553, 8], [3.30, 3.57, 543, 6]] },
  { id: 'nearHind', parent: 'hip', start: 859, x: -2, y: 1, hind: true, first: 31, second: 36,
    steps: [[.14, .35, 831, 12], [.71, .93, 781, 13], [1.29, 1.51, 729, 13],
      [1.87, 2.09, 681, 12], [2.44, 2.67, 646, 9], [3.80, 4.06, 629, 6]] },
];

export const catPawAnchors = Object.fromEntries(paws.map(({ id }) => [id, {
  pad: `cat.${id}Pad`, end: `cat.${id}End`, guide: `catGuide.${id}`,
}]));

function tracks(id, rows, fields, time) {
  return Object.fromEntries(fields.map((field, index) => [
    `parts.${id}.${field}`,
    rows.map(([at, ...values]) => ({ at: time(at), value: values[index], ease: values[fields.length] ?? 'smooth' })),
  ]));
}

function exposures(rows, time) {
  return rows.map(([at, drawing, morph]) => ({
    at: time(at), drawing, ...(morph && { interpolation: 'morph', ease: 'smooth' }),
  }));
}

const variants = entries => Object.fromEntries(entries.map(([name, shapes]) => [name, { shapes }]));

export function catProject({ handX = 510, handY = 309 } = {}) {
  const dx = handX - 510;
  const dy = handY - 309;
  const approachX = at => dx * Math.min(1, at / 2.4);
  const rootPoses = [
    // The change in support passes through the spine before the head seems to come to rest.
    [0, 775, 346], [.11, 775, 346.3, 'in'], [.25, 772, 345.5, 'in'],
    [.43, 759, 347.2, 'linear'], [.62, 740, 344.8, 'linear'],
    [.82, 722, 346.9, 'linear'], [1.01, 705, 344.9, 'linear'],
    [1.19, 688, 346.4, 'linear'], [1.41, 669, 344.3, 'linear'],
    [1.59, 653, 346.8, 'linear'], [1.79, 635, 344.9, 'linear'],
    [1.98, 617, 347.0, 'linear'], [2.16, 602, 344.5, 'linear'],
    [2.35, 590, 346.4, 'linear'], [2.50, 582, 346.5, 'out'],
    [2.71, 576, 345.3], [2.8, 576, 345.2], [3.18, 576, 346.5, 'in'],
    [3.38, 572, 346.2, 'out'], [3.65, 558, 345.2, 'out'],
    [3.84, 555, 344.5], [4.05, 554, 344.0], [4.26, 553, 344.5],
    [4.61, 554, 347.0], [4.89, 555, 349.2], [5.36, 555, 348.7], [6, 555, 349.3],
  ].map(([at, x, y, ease]) => [at, x + approachX(at), y, ease]);
  function cheekAt(at, rootX, rootY, x, y, rotation) {
    const theta = rotation * Math.PI / 180;
    const offsetX = cheekAnchor.x * Math.cos(theta) - cheekAnchor.y * Math.sin(theta);
    const offsetY = cheekAnchor.x * Math.sin(theta) + cheekAnchor.y * Math.cos(theta);
    return [at, x - rootX - offsetX, y - rootY - offsetY, rotation];
  }

  const headPoses = [
    [0, -6.2, -24, -12], [.12, -6.3, -23.6, -12.8], [.31, -10.2, -24.4, -7.6],
    [.57, -8.1, -24.2, -3.2], [.80, -8.9, -24.7, -4.5],
    [1.035, -7.1, -25.6, -3.4], [1.30, -10.0, -25, -5.7],
    [1.58, -8.2, -25.8, -4.7], [1.82, -10.1, -25.4, -5.4],
    [2.12, -8.8, -25.1, -3.4], [2.40, -10.8, -25.8, -4.2],
    [2.8, -13.1, -27.3 + dy * .4, 3.2],
    [2.99, -17.2, -28.4 + dy * .55, 4.2], [3.09, -18.9, -30.4 + dy * .67, 6.3],
    [3.18, -16.9, -28.5 + dy * .7, 8.1], [3.38, -18.4, -33.4 + dy * .85, 9.0],
    cheekAt(3.65, 558 + dx, 345.2, handX, handY, 11),
    cheekAt(3.84, 555 + dx, 344.5, handX - 2.7, handY - 3.6, 13),
    cheekAt(4.05, 554 + dx, 344, handX - 4.5, handY - 5, 14),
    cheekAt(4.26, 553 + dx, 344.5, handX - 1.4, handY - 3.6, 17.3),
    [4.61, -8.2, -31.2 + dy * .5, 16.9], [4.89, -8.6, -23.6 + dy * .25, 8.8],
    [5.30, -9.1, -24.3 + dy * .22, 7.1], [5.63, -8.2, -24.1 + dy * .2, 8.2],
    [6, -8.6, -24.8 + dy * .2, 7.7],
  ];

  const shoulderPoses = [
    [0, 1, 0], [.21, .4, -.4], [.43, -1.5, 1.15], [.65, 1.3, -1.2], [.82, -.55, .4],
    [1.01, -1.6, 1.1], [1.28, 2.4, -1], [1.59, -1.5, 1], [1.83, 2.2, -.8],
    [2.17, -1, 1.2], [2.4, 2.4, -.9], [2.72, -.2, .5], [2.8, .2, -.1], [3.18, 1.25, 1.5],
    [3.44, -3.3, -.9], [3.65, -2.2, -1.4], [4.05, -.2, -2.2], [4.29, .7, -.1],
    [4.64, 1.5, 1.8], [5.02, .8, 2.0], [6, .9, 1.4],
  ];
  const hipPoses = [
    [0, 88, 1, .2], [.36, 88, -1.4, -2], [.60, 89.2, 1, 2.2], [.91, 87.6, -1.5, -2],
    [1.17, 89.0, 1.0, 2.3], [1.51, 87.8, -1.1, -1.7], [1.76, 89.3, 1.1, 2.1],
    [2.08, 87.9, -1.2, -1.8], [2.35, 89, .6, 2.5], [2.69, 88.4, .9, -.6],
    [3.20, 89, 1.4, 1.4], [3.65, 88.4, -.1, 2], [4.05, 88, -1, -.6],
    [4.30, 89, .3, 1.4], [4.88, 87.3, 2.7, 2.3], [5.42, 87.2, 2.6, 2.5], [6, 87.1, 2.7, 2.0],
  ];
  const tailPoses = [
    [0, -41, -9, 29, 76], [.15, -40, -7, 30, 66], [.42, -39, 8, 29, 36],
    [.71, -40, 4, 22, 27], [1.05, -43, 10, 32, 37],
    [1.35, -44, 14, 17, 29], [1.64, -40, 9, 25, 32], [1.99, -42, 8, 27, 28],
    [2.28, -45, 4, 15, 25], [2.54, -46, -3, 20, 33], [2.8, -48, -12, 21, 47],
    [3.18, -49, -10, 16, 37], [3.38, -55, -22, 20, 40],
    [3.65, -60, -26, 19, 49], [3.92, -56, -32, 16, 69], [4.19, -53, -28, 17, 70],
    [4.40, -57, -23, 24, 71], [4.67, -54, -12, 29, 53],
    [4.95, -46, -4, 26, 38], [5.32, -40, 2, 23, 41],
    [5.64, -43, 6, 22, 34], [6, -42, 4, 24, 41],
  ];

  const catDraw = {
    paints,
    layers: [
      joint('mass', 775, 346), joint('shoulder', 1, 0, 'mass'), joint('hip', 88, 1, 'mass'),
      layer('groundShadow', [oval(43, 1, 83, 10.2, '@shadow'), oval(54, 2.5, 62, 4.7, '@shadow', .65)],
        { transform: { x: 775, y: ground }, role: 'shadow' }),
      joint('tailRoot', 15, -11, 'hip'), joint('tailBend', 25, 0, 'tailRoot'),
      joint('tailArc', 24, 0, 'tailBend'), joint('tailTip', 21, 0, 'tailArc'),
      layer('tail', tailArt(), { parent: 'mass' }),
      ...paws.flatMap(({ id, parent, x, y, first, second, hind, distant, start }) => [
        joint(`${id}Upper`, x, y, parent), joint(`${id}Lower`, first, 0, `${id}Upper`),
        layer(`${id}Leg`, legArt(id, hind, distant, first, second), { parent: 'mass' }),
        layer(id, pawArt(hind, distant), { transform: { x: start, y: ground }, role: 'contact' }),
      ]),
      layer('fur', bodyArt(), { parent: 'mass' }),
      layer('farEar', earArt(true), { parent: 'head', transform: { x: -13.2, y: -15.0 } }),
      layer('nearEar', earArt(false), { parent: 'head', transform: { x: 10.7, y: -17.1 } }),
      layer('head', headArt(), { parent: 'mass', role: 'contact', transform: { x: -6, y: -24 },
        drawings: variants([['look', headArt(.48)], ['sniff', headArt(.21)], ['pressed', headArt(.07, 1)], ['rest', headArt(.34)]]) }),
      layer('eyes', eyeArt(.52, 0, .34), { parent: 'head',
        drawings: variants([
          ['notice', eyeArt(.97, .35, -.53)], ['steady', eyeArt(.85, .4, -.68)],
          ['sniff', eyeArt(.68, .21, -.75)], ['yield', eyeArt(.32, .14, -.4)],
          ['closed', eyeArt(0, .07, 0)], ['relaxed', eyeArt(.36, .34, .03)],
          ['rest', eyeArt(.51, .34, .2)],
        ]) }),
      layer('whiskers', whiskerArt(), { parent: 'head',
        drawings: variants([['sniff', whiskerArt(-1.6)], ['touch', whiskerArt(1.7)], ['rest', whiskerArt(.8)]]) }),
    ],
    anchors: {
      cheek: anchor('head', cheekAnchor.x, cheekAnchor.y),
      cheekStroke: anchor('head', -23.22, 10.68),
      nose: anchor('head', -33.2, 4.2),
      shoulder: anchor('shoulder'), hip: anchor('hip'),
      ...Object.fromEntries(paws.flatMap(({ id, second }) => [
        [`${id}End`, anchor(`${id}Lower`, second, 0)], [`${id}Pad`, anchor(id)],
      ])),
    },
  };

  const guides = {
    layers: paws.map(({ id, start }) => joint(id, start, ground)),
    anchors: Object.fromEntries(paws.map(({ id }) => [id, anchor(id)])),
  };
  const footfalls = Object.fromEntries(paws.map(({ id, start, steps }) => [id, {
    start: { x: start, y: ground },
    steps: steps.map(([lift, land, x, height]) => ({
      lift: time(lift), land: time(land), to: { x: x + approachX(land), y: ground }, height,
    })),
  }]));
  const cat = {
    id: 'cat', asset: 'blueHourCat', footfalls,
    tracks: {
      ...tracks('mass', rootPoses, ['x', 'y'], time),
      ...tracks('groundShadow', rootPoses.map(([at, x, , ease]) => [at, x, ease]), ['x'], time),
      ...tracks('head', headPoses, ['x', 'y', 'rotation'], time),
      ...tracks('shoulder', shoulderPoses, ['x', 'y'], time),
      ...tracks('hip', hipPoses, ['x', 'y', 'rotation'], time),
      ...Object.assign({}, ...['tailRoot', 'tailBend', 'tailArc', 'tailTip'].map((id, i) =>
        tracks(id, tailPoses.map(([at, ...values]) => [at, values[i]]), ['rotation'], time))),
      ...tracks('farEar', [
        [0, -21], [.10, -21, 'out'], [.25, -3], [.41, -11], [.65, -6], [1.26, -8],
        [2.43, -6], [2.82, 4], [3.03, -3], [3.24, 3], [3.63, 0], [4.02, -7],
        [4.29, -10], [4.62, -3], [5.45, -1, 'in'], [5.56, 9, 'out'], [5.74, -3], [6, -4],
      ], ['rotation'], time),
      ...tracks('nearEar', [
        [0, -5], [.12, -5, 'out'], [.29, 12], [.47, 2], [.66, 6], [1.22, 3],
        [1.84, 5], [2.54, 2], [2.81, 5], [3.05, 10], [3.24, 5], [3.65, -8],
        [3.95, -14], [4.27, -16], [4.60, -3], [5.16, -3], [5.48, -1, 'in'],
        [5.62, 5, 'out'], [5.79, -4], [6, -3],
      ], ['rotation'], time),
    },
    exposures: {
      head: exposures([
        [0, 'default'], [.32, 'look', true], [2.50, 'look'], [2.88, 'sniff', true],
        [3.43, 'sniff'], [3.67, 'pressed', true], [4.20, 'pressed'], [4.52, 'rest', true],
      ], time),
      eyes: exposures([
        [0, 'default'], [.32, 'notice', true], [.62, 'steady', true], [1.68, 'steady'],
        [1.72, 'closed', true], [1.78, 'steady', true], [2.53, 'steady'], [2.86, 'sniff', true],
        [3.22, 'sniff'], [3.66, 'yield', true], [3.77, 'closed', true], [4.36, 'closed'],
        [4.55, 'relaxed', true], [5.17, 'rest', true], [5.31, 'rest'],
        [5.43, 'closed', true], [5.53, 'closed'], [5.81, 'relaxed', true],
      ], time),
      whiskers: exposures([
        [0, 'default'], [2.62, 'default'], [3.0, 'sniff', true], [3.29, 'sniff'],
        [3.76, 'touch', true], [4.22, 'touch'], [4.72, 'rest', true],
      ], time),
    },
  };

  return {
    assets: { blueHourCat: catDraw, blueHourCatGuide: guides },
    actors: [{ id: 'catGuide', asset: 'blueHourCatGuide', footfalls }, cat],
    contacts: paws.map(({ id, hind }) => ({
      id: `cat${id[0].toUpperCase()}${id.slice(1)}`,
      actor: 'cat', anchor: `${id}End`, to: `catGuide.${id}`, chain: [`${id}Upper`, `${id}Lower`],
      start: 0, end: 6, bend: hind ? 1 : -1,
    })),
    visibility: [],
  };
}
