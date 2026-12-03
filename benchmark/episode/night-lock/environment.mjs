const rect = (x, y, width, height, fill, style = {}) =>
  ({ type: 'rect', x, y, width, height, fill, ...style });
const oval = (cx, cy, rx, ry, fill, style = {}) => ({ type: 'ellipse', cx, cy, rx, ry, fill, ...style });
const dot = (cx, cy, r, fill, style = {}) => ({ type: 'circle', cx, cy, r, fill, ...style });
const path = (d, fill, style = {}) => ({ type: 'path', d, fill, ...style });
const line = (d, stroke, strokeWidth = 1, strokeOpacity = 1) =>
  path(d, 'none', { stroke, strokeWidth, strokeOpacity, strokeLinecap: 'round', strokeLinejoin: 'round' });
const layer = (id, shapes) => ({ id, shapes });
const sequence = (count, draw) => Array.from({ length: count }, (_, index) => draw(index));
const linear = (stops, x2 = '0%', y2 = '100%') => ({
  type: 'linear', x1: '0%', y1: '0%', x2, y2,
  stops: stops.map(([offset, color, opacity = 1]) => ({ offset, color, opacity })),
});
const radial = stops => ({
  type: 'radial', stops: stops.map(([offset, color, opacity = 1]) => ({ offset, color, opacity })),
});

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

const n = number => Math.round(number * 10) / 10;
const draw = (...tokens) => tokens.map(token => typeof token === 'number' ? n(token) : token).join(' ');

const sky = [
  rect(-240, -210, 1890, 1000, '@sky'),
  oval(320, 157, 238, 197, '@moonHalo'),
  dot(309, 138, 64, '#b3c5bf', { fillOpacity: 0.9 }),
  path('M264 103q33-27 79-19l22 21q-32-14-50-1t-51-1zM251 147q36-16 66-8t50-5l-1 14q-28 15-65 5t-48 6z',
    '#729eac', { fillOpacity: 0.42 }),
  path('M-100 156Q107 149 219 166T423 156Q550 143 668 151Q811 167 920 130Q810 190 673 183Q558 170 436 184T172 181Q35 169-100 184Z',
    '#475f79', { fillOpacity: 0.58 }),
  path('M-80 169Q87 162 231 173Q349 186 525 165L490 181Q358 201 219 185Q66 174-80 197Z',
    '#677e91', { fillOpacity: 0.31 }),
  path('M371 80Q480 89 611 78Q793 58 1003 89Q1183 105 1450 58Q1247 123 1036 117Q786 88 630 105Q491 111 371 80Z',
    '#617b92', { fillOpacity: 0.23 }),
  path('M-50 248Q93 203 227 228T387 216Q529 193 618 235Q797 169 941 209Q1077 157 1370 213V373H-50Z',
    '#24394e', { fillOpacity: 0.75 }),
  path('M-50 280Q122 237 242 267Q331 220 489 265Q623 234 735 252Q903 239 1002 256Q1187 209 1360 244V379H-50Z',
    '#2d4b5c', { fillOpacity: 0.67 }),
  oval(557, 327, 770, 83, '@mist'),
];

const skylineRng = random(29474);
const skyline = sequence(64, i => {
  const x = i * 22 - 80 + skylineRng() * 18;
  const base = 340 + skylineRng() * 15;
  const width = 13 + skylineRng() * 37;
  const height = 8 + skylineRng() ** 2 * 57;
  const y = base - height;
  const color = ['#253d4b', '#294756', '#2c4958', '#385566', '#2f4d5b'][i % 5];
  return [
    path(draw('M', x - 2, y + 5, 'l', width * 0.42, -5 - skylineRng() * 11,
      width * 0.58 + 3, 5 + skylineRng() * 6, 'V', base, 'H', x, 'V', y + 5, 'Z'), color),
    ...(i % 3 === 0 ? [rect(n(x + width * 0.63), n(y + height * 0.66), 2.6, 1.8, '#d6ac79',
      { fillOpacity: 0.22 + skylineRng() * 0.45 })] : []),
  ];
}).flat();

const harbor = [
  ...skyline,
  path('M133 343V288h10v-35h4v35h9v55Zm56 0v-29h9v-42h4v42h9v29Zm765 2v-53h9v-43h3v43h9v53Z',
    '#213744'),
  line('M93 308v-43l92-37m-92 37 15 29m24-47 10 69m42-87 5 41m455 60 17-64 61-28m-61 28 17 26m44-51 8 68',
    '#2c4a59', 3),
  path('M-50 343Q171 349 318 338Q490 328 650 345Q881 349 1025 335T1378 347V381H-50Z', '#2b4a57'),
  line('M-20 354q199 2 325-7t311 2q210 1 314-6t360 1', '#8ca5a3', 1.4, 0.45),
  line('M-40 362q193-6 362-4t366 5q234-4 381-10t232 1', '#93b2ac', 1, 0.28),
];

const waterRng = random(18410);
const waterMarks = sequence(230, i => {
  const x = -100 + waterRng() * 1510;
  const y = 371 + waterRng() ** 1.5 * 310;
  const length = 2 + waterRng() ** 1.6 * (12 + (y - 370) * 0.38);
  const wiggle = (waterRng() - 0.5) * 4;
  const color = ['#7da5a5', '#4b7783', '#5a8791', '#8baeaa', '#193744'][i % 5];
  return line(draw('M', x, y, 'q', length * 0.4, wiggle, length, wiggle * 0.3),
    color, 0.5 + (y - 370) * 0.003, 0.16 + waterRng() * 0.35);
});
const water = [
  rect(-210, 355, 1790, 520, '@water'),
  path('M-50 415Q111 396 258 414T460 405Q552 404 600 421Q517 443 432 429Q324 450 203 434T-50 450Z',
    '#608a94', { fillOpacity: 0.28 }),
  path('M-90 492q235-47 394-2t304-12q161-32 303 6t456-20v40q-186 62-466 18t-284 16q-154 25-327-14t-380 4z',
    '#34596a', { fillOpacity: 0.57 }),
  path('M-60 581q185-35 365-13t351-9q172-10 257 20t447-22v121H-60Z', '#112938', { fillOpacity: 0.62 }),
  path('M222 368q81 5 157-1l-14 3-126 4zm-19 30q82-10 186-6l-24 6-115 8zm-35 35q92-8 255-5l-20 6-190 12zm20 26q99-9 225-3l-43 8-149 2zm-49 61q154-18 290-13l-44 9-196 25z',
    '@moonWater', { fillOpacity: 0.67 }),
  ...waterMarks,
  line('M117 394q124-3 282-11m-167 52q102 3 197-9m-155 63q77-6 161-7m-252 65q116-14 196-12',
    '#9db7ab', 1.8, 0.47),
];

const truss = [
  path('M-43 72 364 103 401 130 359 149-39 121zM-22 161l141 7-13 349-92 81zM1042 136l108-24 35 358-119 9z',
    '@steel'),
  path('M-40 80 372 112 391 126 361 129-40 98zM6 180l87 4-6 312-52 35zM1061 158l67-26 21 314-60 11z',
    '#355261'),
  line('M-40 102 391 129M-20 116 358 143M30 189l15 302 40-30 5-269m-52 63 48 36-45 58 42 39-39 53m1026-262 60-28 17 260m-63-155 52 38-42 76',
    '#6a8187', 1.8, 0.8),
  path('M-50 146H113V171H-50zM1030 125l130-40 12 23-132 46z', '#111d2a'),
  line('M175 114q78 83 180 104l615 63m-595-139q65 161 398 165l276-2m-442-125q98 67 420 55',
    '#0f2531', 4, 0.9),
  line('M175 112q79 83 180 104l615 63m-595-141q65 161 398 165l276-2', '#4f7480', 0.9, 0.68),
  path('M875 144q14-39 51-45l105-19 11 22-111 18q-38 9-39 46l-4 116-21 1z', '#16323f'),
  line('M885 153q12-43 61-48l95-17m-153 66-2 129', '#547781', 2, 0.57),
  path('M813 307h117v48H813zm147-44h83v94h-83zM925 286l36-20v89h-36z', '#1d3745'),
  line('M826 319h87m-86 8h73m75-51h56m-56 7h56m-56 7h45', '#527480', 1.5, 0.74),
  ...sequence(12, i => dot(20 + i * 27, 105 + i * 2.1, 3.2, i % 3 === 0 ? '#758880' : '#1a303d')),
  ...sequence(10, i => dot(56 + i * 1.2, 208 + i * 23, 3.2, '#769591', { fillOpacity: 0.58 })),
];

const pierRng = random(7263);
const pierScoring = sequence(80, i => {
  const x = 672 + pierRng() * 646;
  const y = 418 + pierRng() * 38;
  return line(draw('M', x, y, 'l', 2 + pierRng() * 24, (pierRng() - 0.5) * 2.8),
    ['#93a29a', '#182f37', '#9d8b6a'][i % 3], 0.9, 0.18 + pierRng() * 0.33);
});
const pier = [
  path('M654 458l66-86 624-17 68 103H654Z', '@upperPier'),
  path('M688 413l41-37 591-14 35 15-35 31z', '#283c40'),
  path('M654 458H1412V545l-9 83-131 25-183-35-74-53-98-17-156 30-64-23-43-42Z', '@pierFace'),
  path('M654 458h758v15H654z', '#a09878'),
  path('M654 473h758v12H654z', '#283c3e'),
  path('M654 488h758v37l-37 23-122-5-127 19-130-20-161 10-110-12-71-21z', '#172b35'),
  line('M721 377l-54 76m147-83-33 86m122-92-15 93m128-95 5 94m103-98 31 98m80-99 52 97',
    '#172f39', 3.4, 0.68),
  line('M702 411q229-15 606-14m-623 31q213-13 671-12m-687 27q268-7 705-7', '#90a091', 1.3, 0.51),
  line('M656 459h752m-747 16h742', '#ded3a0', 1.55, 0.79),
  ...pierScoring,
  ...sequence(9, i => {
    const x = 667 + i * 79;
    return [rect(x, 466, 8, 60, i % 2 ? '#202e34' : '#142630', { rx: 2 }),
      rect(x + 2, 470, 2.5, 49, '#506a6b', { rx: 1.25 }), dot(x + 4, 470, 2.5, '#a69d76')];
  }).flat(),
  path('M1013 349h90v63h-90zM1006 344l36-17 69 14v13h-105z', '#223a41'),
  rect(1031, 362, 55, 26, '#192f35', { rx: 3 }),
  rect(1037, 367, 40, 4, '#a28f68', { fillOpacity: 0.68 }),
  line('M1043 376l1 7m9-7v7m9-7-1 7m8-7v7', '#5e887b', 1.5, 0.85),
  path('M912 382V298H909V284l20-4 21 8v14h-9v78h-8v-80l-11-3v85z', '#163640'),
  path('M912 288l17-4 17 7v7l-34-1z', '#a9996b'),
  oval(930, 306, 73, 71, '@lamp'),
  line('M914 297h29m-837 175q60 3 112 13', '#e7cc88', 2.4, 0.82),
  path('M759 397v-43h5v44zm54-4v-44h5v44zm57-3v-53h5v53zm-109-29v-7l113-12v7z',
    '#243e44'),
  line('M762 355l109-12m-109 30 109-7', '#7a8a82', 1.7, 0.62),
  path('M658 491l19-4v31l-7 8-12-2zM714 541l29 11 48-5 36 4-82 12z', '#203842'),
  line('M661 509l7-1 2 9m15 26q37 1 68 12t85 3', '#647f76', 1.25, 0.61),
];

export const environment = {
  paints: {
    sky: linear([[0, '#11192c'], [0.27, '#192a44'], [0.65, '#496477'], [1, '#719295']]),
    moonHalo: radial([[0, '#adbeae', 0.73], [0.46, '#809c9e', 0.3], [1, '#7899ac', 0]]),
    mist: radial([[0, '#9bb7ad', 0.45], [0.59, '#8baea6', 0.14], [1, '#95b3ac', 0]]),
    water: linear([[0, '#365d69'], [0.2, '#294d5c'], [0.58, '#244254'], [1, '#111f2e']]),
    moonWater: linear([[0, '#75979e', 0], [0.5, '#c2c8a9', 0.76], [1, '#668f9a', 0]], '100%', '0%'),
    steel: linear([[0, '#182633'], [0.47, '#325462'], [0.64, '#243d49'], [1, '#101f2d']], '65%', '45%'),
    upperPier: linear([[0, '#344c4e'], [0.53, '#536562'], [1, '#748075']]),
    pierFace: linear([[0, '#334b50'], [0.3, '#222f36'], [0.65, '#1b303a'], [1, '#0f202c']]),
    lamp: radial([[0, '#dbc58d', 0.29], [0.4, '#af986d', 0.13], [1, '#ccba8a', 0]]),
  },
  layers: [layer('sky', sky), layer('harbor', harbor), layer('water', water), layer('truss', truss), layer('pier', pier)],
};

const platformStripes = sequence(16, i =>
  path(draw('M', -100 + i * 13, 3, 'h7l-6 9h-7z'), i % 2 ? '#a48658' : '#d0aa67', { fillOpacity: 0.78 }));

export const platform = {
  paints: {
    deck: linear([[0, '#506d70'], [0.51, '#839082'], [1, '#4d5c58']]),
    lip: linear([[0, '#4d6668'], [0.45, '#2f4b51'], [1, '#162c36']]),
    rubber: linear([[0, '#4e6160'], [0.4, '#162736'], [1, '#0b2130']]),
  },
  layers: [
    layer('frame', [
      path('M-106 10h211l-10 26-28 14h-151l-14-15z', '@lip'),
      path('M-89 33l49 13 56-3 34-10 37-1-8 11-27 10H-66z', '#193040'),
      path('M-71 49l27 2v17l-26 2-5-13zm105 2 30-4-1 17-24 6-9-6z', '#1a313b'),
      line('M-85 29h168m-154 8 28 7h98l22-8', '#64817a', 1.2, 0.74),
      ...sequence(8, i => dot(-87 + i * 24.7, 24, 2.8, '#95a08a', { fillOpacity: 0.66 })),
    ]),
    layer('deck', [
      path('M-115 0l17-23 199-1L112 0z', '@deck'),
      rect(-115, 0, 227, 11, '#283d43'),
      rect(-107, 2, 211, 2, '#a99776', { fillOpacity: 0.7 }),
      ...platformStripes,
      line('M-111 0h220m-205-21h194M-89-17l-8 14m36-15-6 15m30-13-4 13m26-15-2 15m31-17 2 17m27-17 4 17m29-18 6 18',
        '#a9b29b', 1.2, 0.74),
      line('M-100-12h186m-190 7h201', '#2a424a', 1.2, 0.64),
      path('M-112-22v-45h6v45zm36-1v-45h5v45zm-36-44h41v5h-41zm20 100a15 15 0 1 0-30 0a15 15 0 1 0 30 0z',
        '#254551'),
      oval(-107, 32, 13, 19, '@rubber'),
      oval(100, 30, 12, 16, '@rubber'),
      oval(-107, 32, 6, 9, '#587170', { fillOpacity: 0.63 }),
      oval(100, 30, 5, 8, '#587170', { fillOpacity: 0.63 }),
      line('M-109-64h34m-29 12h26M-112 18q11 6 12 16m194-11 10 6', '#819b92', 1.25, 0.78),
    ]),
  ],
  anchors: { footing: { layer: 'deck', x: 0, y: 0 } },
};

export const occluder = {
  paints: { beam: linear([[0, '#395360'], [0.39, '#1d303d'], [1, '#101e2a']]) },
  layers: [layer('beam', [
    path('M-48-76h9v66h-9zm86 0h8v74h-8zM-50-15h100v29H-50zM-56-20h7v38h-7zm105 0h7v38h-7z', '@beam'),
    path('M-50-8h100v5H-50z', '#48636b'),
    line('M-45-13h90m-91 22h91m-90-81v56m86-57v52', '#7f8e83', 1.25, 0.7),
    ...sequence(6, i => dot(-41 + i * 16, 5, 2.8, i % 3 ? '#57716e' : '#c7aa72')),
  ])],
};

const rippleRng = random(9145);
const rippleMarks = sequence(68, () => {
  const x = rippleRng() * 595 - 20;
  const y = 379 + rippleRng() * 260;
  const length = 6 + rippleRng() ** 2 * 43;
  return draw('M', x, y, 'q', length * 0.42, (rippleRng() - 0.55) * 4, length, 0);
});
export const ripples = { layers: [layer('glints', [
  line(rippleMarks.slice(0, 30).join(' '), '#bdd5c4', 1.15, 0.3),
  line(rippleMarks.slice(30).join(' '), '#639ea4', 0.85, 0.34),
])] };

const rainRng = random(3845);
const streaks = sequence(133, () => {
  const x = rainRng() * 1540 - 95;
  const y = rainRng() * 790 - 110;
  const length = 6 + rainRng() ** 1.5 * 24;
  return draw('M', x, y, 'l', length * -0.22, length);
});
export const rain = { layers: [layer('streaks', [
  line(streaks.slice(0, 101).join(' '), '#a2bab9', 0.85, 0.19),
  line(streaks.slice(101).join(' '), '#c3cabc', 1.1, 0.16),
])] };

export const dockEye = { layers: [layer('cradle', [
  path('M-10-15h20l-3 16H-8zM-14-18h28v5h-28z', '#293f45'),
  path('M-8-15q9 2 17 0l-2 10H-7z', '#8b744f'),
  line('M-13-18h26M-6-4h13', '#dbb878', 1.55, 0.91),
])] };
