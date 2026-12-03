const ink = '#131e24';
const seam = '#28333a';
const brass = '#deb173';
const round = { strokeLinecap: 'round', strokeLinejoin: 'round' };

const shape = (d, fill, style = {}) => ({ type: 'path', d, fill, ...style });
const contour = (d, fill, strokeWidth = 2.1, stroke = ink) => shape(d, fill, { stroke, strokeWidth, ...round });
const line = (d, stroke, strokeWidth = 1.15, strokeOpacity = 1) =>
  shape(d, 'none', { stroke, strokeWidth, strokeOpacity, ...round });
const dot = (cx, cy, r, fill, fillOpacity = 1) => ({ type: 'circle', cx, cy, r, fill, fillOpacity });
const oval = (cx, cy, rx, ry, fill, fillOpacity = 1) => ({ type: 'ellipse', cx, cy, rx, ry, fill, fillOpacity });
const layer = (id, x, y, shapes, parent) => ({
  id, transform: { x, y }, shapes, ...(parent === undefined ? {} : { parent }),
});

function cloth(a, b, c) {
  return {
    type: 'linear', x1: '0%', y1: '15%', x2: '100%', y2: '85%',
    stops: [{ offset: 0, color: a }, { offset: 0.52, color: b }, { offset: 1, color: c }],
  };
}

const looks = {
  runner: {
    coat: ['#9b4c39', '#c6794f', '#693d39'],
    sleeve: ['#a3563f', '#d09059', '#754239'],
    shadow: '#623b3b', light: '#e8a66a', piping: '#f0ce99', thread: '#522e37',
    trousers: ['#4b5960', '#33414b', '#24333b'],
    pocket: '#a35f48', glove: '#5d4c42', gloveLight: '#b98660',
    boots: '#252d30', wet: '#788078', face: '#ba7d5f', faceLight: '#e1a77c',
  },
  keeper: {
    coat: ['#305553', '#4b7870', '#273d46'],
    sleeve: ['#3b6764', '#608e80', '#284751'],
    shadow: '#2b4649', light: '#94afa0', piping: '#dfd1a2', thread: '#203d43',
    trousers: ['#596462', '#424e51', '#2c3c42'],
    pocket: '#3e6965', glove: '#374948', gloveLight: '#899688',
    boots: '#293534', wet: '#788a7d', face: '#926652', faceLight: '#cc9770',
  },
};

function topSleeve(look, back) {
  return [
    contour('M-12 2Q-8-7 3-7Q13-6 15 3L12 25 10 51Q8 58 1 59L-9 53-10 34-15 17Z',
      back ? look.shadow : '@sleeve'),
    shape('M6-4Q14 2 12 13L7 35 6 54-3 56 1 43 2 25Z', look.light, { fillOpacity: 0.25 }),
    line('M-7 6Q-10 11-7 21L-4 32M-7 41L-4 52Q1 56 8 53', look.thread, 1.1, 0.9),
    line('M-10 12Q-8 9-5 8M4 3Q9 5 10 9M-6 25L0 29', look.light, 0.9, 0.65),
    line('M-7 49Q0 53 8 50', look.piping, 1.3, back ? 0.26 : 0.7),
  ];
}

function foreSleeve(look, back) {
  return [
    contour('M-11 0Q-8-5 2-5L10 0 11 11 9 25 7 43Q1 47-8 43L-11 28-14 11Z',
      back ? look.shadow : '@sleeve'),
    shape('M3-2L10 2 10 15 6 31 6 42 1 42 3 21 1 11Z', look.light, { fillOpacity: 0.32 }),
    line('M-10 6Q-5 9-3 19L-5 30M-9 27L-7 37M5 10L7 7', look.thread, 1.2, 0.82),
    line('M-9 33Q-1 35 8 32M-8 37Q-1 39 7 36', look.piping, 1.1, back ? 0.36 : 0.9),
    contour('M-8 41Q-2 43 7 41L8 47 11 51Q11 55 8 57L3 55 1 60Q-4 62-7 56L-10 49Z',
      look.glove, 1.65),
    shape('M-7 45L5 46 8 51 3 51 1 55-4 54Z', look.gloveLight),
    line('M2 50L4 53M-4 47L-5 51', look.thread, 0.85, 0.9),
  ];
}

function trouser(look, back) {
  return [
    contour('M-15-6Q-8-12 9-9L14 0 9 19 10 44Q4 51-9 48L-13 31-15 15Z',
      back ? look.shadow : '@trousers'),
    shape('M7-5L12 2 5 20 7 39 2 45-2 41 1 26-1 10Z', look.wet, { fillOpacity: 0.29 }),
    line('M-12 1L-7 10-10 23-5 41M9 29L4 36M-7 43L4 46', seam, 1.2, 0.75),
  ];
}

function boot(look, back) {
  return [
    contour('M-11-3Q-4-7 7-5L11 6 9 24 10 30 18 34 21 39 17 42H-9L-12 40-12 27-9 20Z',
      back ? look.shadow : look.boots),
    shape('M-9 28Q-4 31 9 28L12 34 18 36 18 38 1 37-8 37Z', look.wet, { fillOpacity: 0.62 }),
    shape('M-11 38L-5 39 14 39 21 38 22 41 17 43H-11Z', ink),
    line('M-8 5L-6 22M4 7L4 19M-8 25Q0 28 8 25M9 31L12 32M12 34L14 35', look.wet, 1.05, 0.8),
    line('M-7 40H-3M1 40H5M10 40H14', look.gloveLight, 0.7, 0.42),
  ];
}

function coatBody(look, keeper) {
  return [
    contour('M-12-66Q2-69 14-63L22-54 21-33 17-11 23 7 13 14-16 13-27 4-24-12-24-35-20-54Z',
      '@coat', 2.5),
    shape('M-21-46Q-18-36-14-29L-16-5-23 4-26-1-24-33Z', look.shadow, { fillOpacity: 0.79 }),
    shape('M12-59L17-52 17-28 11-12 15 6 12 11 7 7 10-4 4-21 7-40Z',
      look.light, { fillOpacity: 0.25 }),
    contour('M-16-62Q-2-58 13-66L17-59 13-49Q1-45-14-52Z', look.shadow, 1.55),
    line('M-15-56Q-4-49 14-57M-21-5Q-11 0 2-2L15-1', look.light, 1.35, 0.7),
    line('M4-49L3-33 1-19 2 7M-19-19Q-12-18-9-13M-16 10L5 12 13 10', look.thread, 1.4, 0.96),
    contour('M-16-26L-4-27-3-15-7-10-17-12Z', look.pocket, 1.28),
    line('M-16-23L-6-24M-15-14L-9-13M8-41L12-39', look.piping, 1.27, 0.72),
    contour('M-16-28L-4-29-3-24-16-22Z', look.shadow, 1),
    dot(-10, -26, 1.3, brass, 0.92),
    dot(3, -34, 1.2, brass, 0.92),
    dot(2, -21, 1.1, brass, 0.74),
    dot(3, -8, 1.2, brass, 0.8),
    ...(keeper ? [
      line('M-19-55Q-11-47-10-36L-16-19-18-4', '#61594a', 5.2),
      line('M-19-55Q-11-47-10-36L-16-19-18-4', '#c6a575', 2.35),
      contour('M-15-38L-8-37-8-32-14-31Z', brass, 1.3),
      contour('M-20 1L-13-1-11 5-12 11-19 12-22 8Z', '#65594a', 1.25),
    ] : [
      contour('M-24-47L-29-43-30-13-25-3-17-7-15-12-15-36-17-44Z', '#6a4540', 1.6),
      line('M-26-40L-25-24-21-13M-24-19L-21-16M-24-30L-21-28', '#cb8f62', 1.1, 0.72),
      shape('M-29-31L-15-33-15-27-29-26Z', '#414342'),
      contour('M-23-32L-18-32-18-27-23-27Z', brass, 0.9),
    ]),
  ];
}

function head(look, keeper) {
  const face = [
    contour('M-12 11L-12-2-6-13 7-15 16-9 17-1 21 3 19 6 16 6 17 11 14 16 8 19-1 17-4 22-10 20Z',
      look.face, 1.85),
    shape('M9-12L15-9 15-1 20 3 15 5 14 12 9 16 6 10 9 4 6 1Z', look.faceLight),
    shape('M-11 7Q-8 2-5 7L-3 14 7 18 2 19-5 17-9 20Z', '#543b3d', { fillOpacity: 0.6 }),
    oval(-7, 7, 3.3, 5, look.faceLight, 0.82),
    line('M-8 6Q-3 3-6 9M11-2Q13-4 16-2M12 10L16 10M16 5L18 5', '#4c3434', 1.12, 0.9),
    dot(14, 0, 1.3, ink),
    line('M6 4L9 5M3 16L7 17', '#f3bd82', 0.8, 0.62),
  ];
  return keeper ? [
    ...face,
    contour('M-13 19L-22 12-23 1-21-14-13-23-3-27 10-23 16-17 17-10 10-7 4-8-4-3-7 5-4 15 7 20 3 24Z',
      '@coat'),
    shape('M-20 0L-18-14-9-22 2-24 10-21 12-17-1-17-9-12-12-1-11 12-5 17-11 20-18 15Z',
      look.light, { fillOpacity: 0.47 }),
    contour('M-7-13Q-4-21 5-21Q14-20 18-13L23-10 20-8Q8-11-5-7Z', '#d7c6a2', 1.35),
    shape('M-3-13Q6-15 16-13L19-10Q5-11-5-9Z', '#f6dfac', { fillOpacity: 0.7 }),
    line('M-17 10Q-17 2-15-5M-15-9L-13-13M-4 20L2 22', '#9eb6a9', 1.2, 0.8),
    contour('M-17 20Q-5 19 3 23L14 18 15 25 6 30-7 27Z', '#425b55', 1.65),
    line('M-12 22L2 26 10 23', look.piping, 0.9, 0.8),
  ] : [
    ...face,
    contour('M-12 10Q-19 4-17-5L-13-15-1-19 10-16 13-11 5-12 3-7-5-7-8-2-8 7Z',
      '#4b3837', 1.65),
    contour('M-19-6Q-20-17-13-23Q-6-29 3-26L10-24 16-18 16-13 24-10 25-7 17-7-2-8-18-2Z',
      '#a95740'),
    shape('M-17-11Q-14-23-4-25L3-25 11-20 14-16Q4-19-5-14L-13-10Z', '#ce875b'),
    line('M-18-6Q4-16 16-12L23-8M-10-19Q-4-22 2-22M10-18L13-16', '#f0b978', 1.25, 0.88),
    contour('M-13 20Q-7 23-1 22L11 17 15 21 10 28-3 30-14 26Z', '#80473b', 1.75),
    line('M-10 24L-1 25 10 21', look.piping, 1.05, 0.8),
  ];
}

function worker(look, keeper = false) {
  return {
    paints: {
      coat: cloth(...look.coat), sleeve: cloth(...look.sleeve), trousers: cloth(...look.trousers),
    },
    anchors: {
      hand: { layer: 'forearm', x: 0, y: 52 },
      cuff: { layer: 'forearm', x: 0, y: 39 },
      sole: { layer: 'shin', x: 0, y: 41 },
      backSole: { layer: 'backShin', x: 0, y: 41 },
    },
    layers: [
      layer('backThigh', -10, 0, trouser(look, true)),
      layer('backShin', 0, 43, boot(look, true), 'backThigh'),
      layer('backArm', -11, -56, topSleeve(look, true)),
      layer('backForearm', 0, 53, foreSleeve(look, true), 'backArm'),
      layer('thigh', 6, 0, trouser(look, false)),
      layer('shin', 0, 43, boot(look, false), 'thigh'),
      layer('torso', 0, 0, coatBody(look, keeper)),
      layer('head', 0, -83, head(look, keeper)),
      layer('upperArm', 12, -57, topSleeve(look, false)),
      layer('forearm', 0, 55, foreSleeve(look, false), 'upperArm'),
    ],
  };
}

export const runner = worker(looks.runner);
export const keeper = worker(looks.keeper, true);

export const lantern = {
  anchors: {
    leftGrip: { layer: 'cage', x: -17, y: -22 },
    rightGrip: { layer: 'cage', x: 17, y: -22 },
    glass: { layer: 'cage', x: 0, y: 0 },
  },
  paints: {
    halo: {
      type: 'radial', cx: '50%', cy: '51%', r: '49%',
      stops: [
        { offset: 0, color: '#ffe0a2', opacity: 0.32 },
        { offset: 0.26, color: '#ffd68d', opacity: 0.24 },
        { offset: 0.57, color: '#e8924d', opacity: 0.1 },
        { offset: 1, color: '#df7048', opacity: 0 },
      ],
    },
    glass: cloth('#ffcf7e', '#f7a94c', '#9f5838'),
    metal: cloth('#dcad61', '#af7f4e', '#674f3e'),
  },
  layers: [
    layer('glow', 0, 0, [oval(0, 1, 71, 74, '@halo')]),
    layer('cage', 0, 0, [
      line('M-17-22Q-24-30-18-37Q-12-44 0-44Q13-44 19-37Q24-30 17-22', '#25272a', 6.1),
      line('M-17-23Q-21-31-16-36Q-12-41 0-41Q11-41 16-36Q21-31 17-23', brass, 2.6),
      line('M-19-31Q-16-41-7-41M7-41Q15-41 17-35', '#f9d693', 0.92, 0.83),
      contour('M-10-29H10L21-21 19-16 14-14H-14L-20-17-21-21Z', '@metal', 2.25),
      contour('M-14-16L14-16Q19-5 18 10L15 21H-15L-18 10Q-19-5-14-16Z', '@glass', 2.05),
      shape('M-10-13L9-13Q13-5 12 8L10 17H-10L-12 8Q-12-3-10-13Z', '#ffcf7a', { fillOpacity: 0.77 }),
      shape('M-7 14Q-11 5-4-1Q1-5 0-11Q9-6 7 2Q11 8 5 14Z', '#ffec9f'),
      shape('M-2 13Q-6 10-1 5Q2 3 2-1Q6 4 4 8Q4 12 1 14Z', '#fff4c9'),
      line('M-13-14L-14-6-14 8-11 19M13-14L14-6 14 8 11 19', '#493931', 1.75),
      line('M-16 9Q-14 14-11 20M16 9Q14 14 11 20M-9-12L-7-9M9-1L9 3', '#fff0b1', 0.77, 0.8),
      contour('M-22-21H22V-17H-22ZM-18 20H18L22 24V28H-22V24Z', '@metal', 2.15),
      line('M-19-19H16M-19 24H16M-10 27H9', '#ffdd91', 1.1),
      dot(-17, -22, 2.1, '#f2c583'),
      dot(17, -22, 2.1, '#f2c583'),
      dot(-16, 25, 1.15, '#604734'),
      dot(16, 25, 1.15, '#604734'),
    ]),
  ],
};
