import { path, ink, brush, circle, ellipse, layer, linear, radial, grain } from './draw.mjs';

export const upperLength = 93;
export const lowerLength = 96;
export const shoulder = { x: 31, y: 17 };
export const torsoPivot = { x: -33, y: 105 };
export const keeperScale = 0.90;

const coatOutline = 'M -38 -17 C -63 -13 -88 0 -99 26 Q -112 64 -114 101 Q -114 129 -124 143 Q -94 157 -51 157 Q -23 156 -5 150 L 2 157 Q 40 168 76 145 Q 64 108 61 48 C 58 22 42 5 17 2 Z';
const hairOutline = 'M -43 -31 C -60 -49 -61 -79 -45 -99 Q -35 -115 -17 -119 Q -21 -126 -10 -126 Q -2 -123 4 -121 Q 29 -136 56 -112 L 50 -108 Q 64 -103 69 -91 L 57 -93 Q 66 -83 60 -73 Q 54 -88 45 -92 Q 42 -76 24 -70 L 27 -83 Q 14 -75 5 -61 L 2 -68 Q -7 -59 -10 -45 L -15 -52 Q -20 -37 -14 -21 Q -25 -19 -33 -28 L -37 -21 Z';
const upperOutline = 'M -13 -23 C 3 -32 23 -26 38 -21 Q 67 -15 94 -16 Q 106 -10 107 0 Q 106 18 92 22 C 70 27 50 21 24 24 Q 1 32 -14 22 Q -26 14 -26 0 Q -25 -15 -13 -23 Z';
const lowerOutline = 'M -12 -16 Q 3 -25 22 -21 L 70 -14 Q 79 -15 83 -12 L 83 11 Q 78 15 71 15 L 21 20 Q 0 23 -13 14 Q -24 6 -19 -5 Z';

function openHand(wide) {
  const tips = wide ? 'L 9 -15 Q 13 -16 14 -13 L 13 -9 L 21 -10 Q 25 -10 25 -7 Q 25 -5 22 -4 L 16 -2 L 23 -2 Q 27 -2 27 1 Q 27 4 22 5 L 14 6 L 19 7 Q 23 8 21 11 Q 13 14 7 11'
    : 'Q 12 -14 14 -10 L 15 -7 L 21 -8 Q 25 -8 25 -5 L 22 -1 L 24 0 Q 26 3 21 6 L 17 7 Q 18 10 14 12 Q 10 14 4 12';
  return [
    path('M -16 -9 Q -9 -12 -3 -12 Q 2 -14 4 -18 Q 6 -21 9 -20 Q 12 -18 9 -15 ' + tips +
      ' Q 0 11 -7 8 L -16 7 Z','@fingers',{stroke:'#492f37',strokeWidth:1.75,strokeLinejoin:'round'}),
    ink('M -8 -7 Q 1 -11 6 -15 M 8 -4 Q 13 -7 18 -6 M 9 2 L 19 1','#f5bd97',1.25,0.87),
    ink('M 2 7 Q 6 6 8 3','#93535a',1.0,0.91),
  ];
}

const fist = [
  path('M -16 -8 Q -10 -12 -6 -11 Q -3 -17 3 -16 Q 9 -17 12 -12 Q 17 -12 16 -6 Q 19 -3 15 1 Q 16 5 12 8 Q 11 12 6 13 Q -4 13 -16 7 Z','@fingers',{stroke:'#472d37',strokeWidth:2,strokeLinejoin:'round'}),
  path('M -14 3 Q -4 4 3 8 Q 9 9 14 3 Q 13 9 7 12 Q -2 14 -14 7 Z','#94505a',{opacity:0.72}),
  ink('M 6 -12 Q 10 -14 13 -11 M 8 -7 Q 14 -10 16 -6 M 9 -2 Q 14 -5 16 -2 M 8 3 Q 12 1 14 1','#77404a',1.24),
  path('M -13 -9 Q -9 -14 -5 -15 Q -1 -16 3 -12 L 7 -8 Q 8 -5 5 -4 Q 2 -3 -2 -7 L -7 -3 Q -12 -3 -13 -9 Z','#e2a17e',{stroke:'#713f46',strokeWidth:1.15}),
  ink('M -9 -10 Q -5 -15 -2 -13 L 3 -9 M 6 -14 L 9 -13','#ffce9d',1.24,0.9),
];

const releaseHand = [
  path('M -16 -8 Q -7 -12 0 -11 L 5 -19 Q 8 -22 11 -18 Q 11 -15 7 -9 L 15 -13 Q 19 -15 20 -11 Q 20 -8 16 -6 L 11 -3 L 20 -5 Q 24 -5 23 -1 Q 22 2 17 4 L 10 5 L 16 6 Q 19 8 16 11 Q 9 14 2 11 L -16 7 Z',
    '@fingers',{stroke:'#492f37',strokeWidth:1.75,strokeLinejoin:'round'}),
  ink('M -6 -7 Q 2 -10 6 -16 M 8 -5 Q 13 -7 17 -10 M 10 0 L 18 -2','#f4be99',1.22,0.87),
  ink('M 2 7 Q 6 6 8 3','#93535a',1.05,0.89),
];

const eyes = {
  default: ['M 19 -59 Q 29 -70 42 -63','Q 38 -56 28 -55 Q 22 -55 19 -59 Z',31,-61,
    [[18,-70,0],[24,-74,2.4],[34,-75,3.7],[43,-72,0.5]]],
  flower: ['M 19 -60 Q 29 -71 43 -61','Q 38 -53 27 -54 Q 22 -54 19 -60 Z',35,-57,
    [[18,-71,0],[25,-74,2.8],[34,-76,3.9],[44,-78,0.7]]],
  lever: ['M 20 -59 Q 28 -73 43 -66','Q 40 -56 28 -55 Q 22 -55 20 -59 Z',36,-67,
    [[18,-73,0],[25,-79,2.9],[34,-82,3.4],[43,-79,0.5]]],
  strain: ['M 20 -59 Q 29 -66 43 -63','Q 38 -57 29 -57 Q 24 -57 20 -59 Z',38,-63,
    [[18,-72,0],[25,-72,2.6],[34,-71,4.4],[44,-68,0.8]]],
  soft: ['M 20 -60 Q 31 -69 43 -62','Q 37 -57 28 -57 Q 23 -57 20 -60 Z',35,-59,
    [[18,-71,0],[25,-75,2.8],[35,-76,3.2],[44,-74,0.4]]],
  blink: ['M 20 -60 Q 31 -63 43 -62','',0,0,
    [[18,-71,0],[25,-75,2.8],[35,-76,3.2],[44,-74,0.4]]],
  smile: ['M 20 -60 Q 31 -68 43 -62','Q 37 -59 28 -58 Q 23 -58 20 -60 Z',36,-60,
    [[18,-71,0],[25,-76,2.5],[35,-77,3.3],[44,-74,0.3]]],
};

function eyePaint([top,bottom,x,y]) {
  return bottom ? {
    clip:{type:'path',d:`${top} ${bottom}`},
    shapes:[
      path(`${top} ${bottom}`,'#f0d7bb'),
      ellipse(x,y,5.7,6.9,'#83604f'),
      ellipse(x+1.3,y-0.8,3.8,5.5,'#302631'),
      circle(x+1.7,y-1.6,1.35,'#fff0cb'),
    ],
  } : {clip:null,shapes:[]};
}

function expression(kind, [top,bottom,,,brow]) {
  return [
    brush('#46303a',brow),
    ink(top,'#472e39',kind==='strain'?2.15:1.85),
    ...(bottom ? [ink(`M ${top.split(' ').slice(-2).join(' ')} ${bottom.slice(0,-2)}`,'#924f58',0.85,0.75)] : []),
    ...(kind==='strain' ? [ink('M 44 -70 L 45 -68 M 19 -57 L 16 -55','#95555b',1.25,0.82)] : []),
    ...(kind==='smile' ? [ink('M 23 -54 Q 29 -56 34 -55','#ac625f',1.05,0.82)] : []),
  ];
}

const mouth = {
  default: [
    ink('M 41 -31 Q 47 -32 54 -31','#793d47',1.62),
    ink('M 45 -27 Q 48 -26 51 -27','#fac09a',1.13,0.87),
  ],
  concern: [
    path('M 37 -30 Q 46 -35 54 -31 Q 49 -29 44 -28 Q 40 -28 37 -30 Z','#783b49'),
    ink('M 42 -25 Q 47 -24 51 -26','#f5b792',1.15,0.83),
  ],
  effort: [
    path('M 34 -30 Q 40 -34 47 -33 L 54 -31 Q 53 -28 48 -28 Q 41 -30 34 -30 Z','#663445'),
    ink('M 36 -29 Q 33 -31 36 -33 M 45 -25 Q 50 -24 53 -26','#99535a',1.3,0.9),
  ],
  ease: [
    ink('M 40 -32 Q 47 -29 54 -31','#773c46',1.54),
    ink('M 45 -26 Q 48 -25 52 -27','#fbbe98',1.14,0.79),
  ],
  smile: [
    path('M 35 -37 Q 38 -34 44 -32 Q 50 -30 54 -31 Q 50 -28 44 -29 Q 38 -30 35 -37 Z','#753746'),
    ink('M 34 -35 Q 33 -38 37 -39 M 37 -33 Q 39 -30 42 -29','#a25757',1.2,0.78),
    ink('M 43 -27 Q 48 -25 52 -27','#ffd0a1',1.21,0.9),
  ],
};

function leg(side) {
  const front = side === 'front';
  return [
    layer(side+'Thigh',[
      path('M -23 -9 Q -9 -19 20 -8 Q 20 12 13 40 Q 4 47 -14 42 Q -22 31 -23 -9 Z',
        front?'@trouser':'#414554',{stroke:'#292b3d',strokeWidth:2.4}),
      ink('M -15 5 Q -15 20 -10 33 M -1 28 Q 4 34 12 35','#8793a1',1.45,0.44),
    ]),
    layer(side+'Shin',[
      path('M -14 -5 Q 0 -12 14 -5 Q 15 13 9 36 Q 0 42 -13 38 L -15 14 Z',
        front?'@trouser':'#414554',{stroke:'#292b3d',strokeWidth:2.1}),
      ink('M -11 8 Q -1 13 7 11 M -7 33 L 8 34','#a7a5a9',1.4,0.46),
    ]),
    layer(side+'Boot',[
      path('M -15 -16 Q -6 -20 11 -17 L 11 -7 Q 14 -5 22 -5 Q 31 -4 33 4 L 31 9 Q 10 12 -18 9 L -19 3 Z',
        front?'@leather':'#5a434a',{stroke:'#282534',strokeWidth:2.25}),
      path('M -18 3 Q -5 5 7 4 Q 19 2 32 4 L 31 9 Q 7 13 -18 9 Z','#252233'),
      ink('M -9 -15 L 7 -14 M 2 -11 L 10 -12 M 4 -8 L 11 -9 M 14 -4 Q 24 -5 28 0',
        front?'#bd8b79':'#81636a',1.4,0.81),
    ]),
  ];
}

export function keeperArt() {
  const wool = ['#e7ab81','#532c3b','#f4bd8c'];
  const head = { x: -1, y: 1, pivotX: -4, pivotY: -10 };
  const gazeDrawings = Object.entries(eyes);
  return {
    paints: {
      coat: linear(-88,7,48,150,[[0,'#845256'],[0.26,'#af6251'],[0.51,'#b26950'],[0.74,'#985047'],[1,'#573442']]),
      arm: linear(15,-28,25,24,[[0,'#db9470'],[0.29,'#c47b5c'],[0.66,'#aa5544'],[1,'#753c43']]),
      skin: linear(-31,-85,63,-29,[[0,'#985768'],[0.40,'#bf7b6f'],[0.77,'#edac84'],[1,'#f2b58b']]),
      fingers:linear(-14,7,12,-15,[[0,'#ad6361'],[0.54,'#e1a27f'],[1,'#f2bb93']]),
      ear: radial(-14,-43,18,[[0,'#9c5360'],[0.76,'#bf776b'],[1,'#df9f80']]),
      hair: linear(-44,-113,36,-44,[[0,'#493747'],[0.44,'#392c3b'],[1,'#262539']]),
      scarf: linear(-34,-8,36,23,[[0,'#523c57'],[0.39,'#80536b'],[0.75,'#603e56'],[1,'#432f4a']]),
      glove: linear(-21,0,10,9,[[0,'#a86559'],[0.51,'#df9b7c'],[1,'#ba7568']]),
      trouser:linear(-18,10,16,19,[[0,'#45495c'],[0.38,'#656274'],[1,'#384156']]),
      leather:linear(-12,-19,20,10,[[0,'#8e605a'],[0.42,'#664850'],[1,'#403344']]),
      warmCheek:radial(49,-45,36,[[0,'#ffd092',0.66],[0.61,'#f9b484',0.37],[1,'#f9b484',0]]),
    },
    anchors: { grip: { layer: 'hand', x: 0, y: 0 } },
    layers: [
      ...['back','front'].map(side=>layer(side+'Shadow',[
        ellipse(5,0,31,5.5,'#111a2b',0.66),ellipse(8,-1,22,3.8,'#1b1b2b',0.72),
      ],{edgeSoftness:1.75})),
      ...leg('back'),
      ...leg('front'),
      layer('torso',[],{transform:{pivotX:torsoPivot.x,pivotY:torsoPivot.y}}),
      layer('coat',[
        path(coatOutline,'@coat',{stroke:'#2d293b',strokeWidth:3.1,strokeLinejoin:'round'}),
        path('M -98 27 Q -109 65 -112 101 Q -108 117 -94 128 Q -86 142 -90 161 L -124 151 Q -112 105 -111 73 Z','#573546',{opacity:0.68}),
        path('M -66 2 Q -39 -16 -18 -3 L 25 25 Q 6 21 -16 29 Q -49 22 -63 44 Q -76 51 -86 69 Q -81 26 -66 2 Z','#d08969',{opacity:0.62}),
        path('M 38 32 Q 46 66 44 112 Q 44 148 52 159 L 77 147 Q 65 112 61 47 Z','#573443',{opacity:0.66}),
        brush('#744046',[[-83,107,0],[-78,126,3.8],[-59,142,4.2],[-53,153,0]],0.73),
        brush('#cb8060',[[-70,123,0],[-57,132,3.6],[-46,148,3],[-37,154,0]],0.69),
        ink('M -92 35 Q -79 20 -70 20 M -77 76 Q -88 101 -88 115 M 30 63 Q 38 91 35 107 M 48 122 Q 48 136 55 146','#603744',2.2,0.72),
        ink('M -99 46 Q -105 71 -109 93 M -118 143 Q -91 154 -52 153 M 11 154 Q 39 156 71 143','#d58d70',1.65,0.69),
        path('M -1 16 L 23 24 Q 26 64 16 101 Q 14 129 20 162 L 3 163 L -4 154 Q -10 128 -4 105 Q 4 58 -1 16 Z','#744141',{opacity:0.9}),
        ink('M 16 57 Q 11 93 9 118 Q 7 145 12 154','#d49374',1.22,0.65),
        path('M -62 93 Q -49 97 -34 96 L -29 104 L -64 106 Z','#6c4047',{stroke:'#623a45',strokeWidth:1}),
        ink('M -60 95 L -34 99','#d79573',1.5,0.64),
        ink('M -63 97 L -62 103 M -57 98 L -56 103 M -51 99 L -50 103 M -44 99 L -43 103 M -37 100 L -36 103','#d4957b',0.85,0.8),
        circle(11,83,4.7,'#51313d'),circle(10,82,3.1,'#c38b65'),circle(10,82,0.95,'#52333d'),
        circle(8,124,4.7,'#51313d'),circle(7,123,3.1,'#bc835f'),circle(7,123,0.95,'#52333d'),
      ], { parent:'torso',clip:{type:"path",d:coatOutline},
        details:[grain('brushed-coat',-126,-13,204,182,wool,970,[0.42,1.61],[0.12,0.37])] }),
      layer('backArm',[
        path('M -97 36 Q -114 73 -124 108 Q -127 124 -109 133 L -78 148 L -70 126 L -91 111 Q -80 85 -69 73 Z','#82464a',{stroke:'#4e303f',strokeWidth:2}),
        path('M -108 92 Q -116 114 -113 119 Q -104 126 -92 128 L -82 131 L -76 126 L -91 112 Q -85 100 -85 92 Z','#a15a50',{opacity:0.92}),
        ink('M -114 120 Q -106 126 -100 127 M -82 127 L -90 139','#d28a71',1.6,0.84),
        path('M -75 127 Q -66 128 -60 133 L -54 142 Q -54 145 -58 145 L -66 141 L -60 148 Q -59 151 -64 151 L -73 145 Q -80 143 -83 137 Z','@glove',{stroke:'#553643',strokeWidth:1.5}),
        ink('M -73 132 Q -67 133 -64 136 M -70 139 L -63 144','#f3ac8b',1.1,0.77),
      ],{ parent:'torso',transform:{pivotX:-84,pivotY:34} }),
      layer('neck',[
        path('M -37 -47 Q -28 -32 -8 -32 L 26 -27 Q 22 -12 31 8 L 16 30 L -41 5 Q -29 -14 -37 -47 Z','@skin',{stroke:'#673c4b',strokeWidth:1.8}),
        path('M -31 -43 Q -14 -24 24 -24 L 27 -3 Q 9 1 -6 -7 Q -15 -10 -30 -18 Z','#96545e',{opacity:0.78}),
      ],{parent:'torso'}),
      layer('head',[
        path('M -38 -36 C -53 -52 -55 -78 -41 -97 Q -21 -119 11 -115 C 35 -113 47 -97 48 -82 Q 47 -72 48 -65 Q 50 -57 59 -52 Q 66 -48 60 -44 L 53 -41 Q 53 -36 55 -32 Q 57 -27 53 -23 Q 52 -14 40 -12 Q 10 -7 -6 -19 Q -26 -24 -38 -36 Z','@skin',{stroke:'#493142',strokeWidth:2.6,strokeLinejoin:'round'}),
        path('M -38 -48 Q -25 -60 -10 -53 Q -3 -46 1 -37 Q 12 -24 36 -20 L 49 -22 Q 50 -13 32 -11 Q 9 -9 -7 -19 Q -27 -24 -38 -48 Z','#9c5765',{opacity:0.60}),
        path('M 2 -51 Q 14 -57 25 -55 Q 37 -54 43 -48 Q 37 -44 25 -43 Q 13 -39 7 -41 Z','#f6a982',{opacity:0.5}),
        path('M 40 -92 Q 45 -85 44 -75 Q 45 -62 48 -57 Q 54 -50 60 -48 L 60 -46 L 54 -44 Q 52 -48 44 -52 Q 40 -60 39 -67 Z','#f5bb91',{opacity:0.62}),
        ellipse(27,-45,15.4,8.35,'#d97976',0.35),
        ink('M 50 -43 Q 52 -45 55 -43','#8a4552',1.45),
        circle(34,-47,0.95,'#8e5556',0.70),circle(38,-46,0.85,'#8e5556',0.7),
        circle(31,-44,0.73,'#895355',0.59),circle(43,-48,0.83,'#8e5556',0.7),
        path(hairOutline,'@hair',{stroke:'#212337',strokeWidth:2.25,strokeLinejoin:'round'}),
        path('M -53 -77 Q -46 -108 -12 -117 Q 6 -122 21 -118 Q -2 -114 -16 -102 Q -25 -93 -45 -90 Z','#755263',{opacity:0.77}),
        path('M -35 -82 Q -9 -106 30 -110 Q 48 -111 57 -101 Q 37 -108 20 -97 Q 6 -85 -6 -84 Q -19 -84 -32 -73 Z','#694758',{opacity:0.74}),
        path('M -46 -73 Q -34 -80 -22 -84 Q -39 -68 -31 -41 Q -45 -40 -48 -55 Z','#593e51',{opacity:0.75}),
        brush('#a17276',[[-46,-87,0],[-36,-100,1.8],[-18,-110,1.7],[0,-115,0.35]],0.73),
        brush('#a47172',[[-17,-89,0],[0,-101,1.6],[23,-109,2.1],[44,-107,0.2]],0.68),
        brush('#af7980',[[21,-117,0],[30,-118,1.33],[46,-113,1.18],[53,-109,0.2]],0.65),
        ink('M -38 -68 Q -42 -55 -37 -46 M -6 -90 Q -17 -81 -21 -74','#ae787a',1,0.4),
        path('M -12 -45 C -18 -55 -30 -55 -31 -45 Q -30 -32 -19 -29 Q -11 -28 -9 -35 Z','@ear',{stroke:'#704151',strokeWidth:1.65}),
        ink('M -26 -45 Q -24 -51 -18 -45 Q -15 -42 -18 -37','#804654',1.6),
        ink('M -27 -47 Q -28 -50 -25 -51','#f0af90',1.22,0.86),
        circle(-19,-32,1.85,'#e1b380'),
      ],{parent:'torso',transform:head, role:'face'}),
      layer('cheekLight',[
        path('M 33 -72 Q 43 -74 46 -64 Q 51 -55 61 -49 Q 62 -46 53 -42 Q 53 -36 54 -30 Q 55 -20 45 -17 Q 37 -14 25 -16 Q 12 -21 8 -34 Q 3 -46 13 -55 Z','@warmCheek'),
        ink('M 45 -68 Q 46 -58 53 -52 L 59 -49','#ffd1a0',1.2,0.74),
      ],{parent:'head',transform:{opacity:0}}),
      layer('pupil',eyePaint(eyes.default).shapes,{
        parent:'head',clip:eyePaint(eyes.default).clip,
        drawings:Object.fromEntries(gazeDrawings.slice(1).map(([id,eye])=>[id,eyePaint(eye)])),
      }),
      layer('gaze',expression('default',eyes.default), {
        parent:'head',drawings:Object.fromEntries(gazeDrawings.slice(1).map(([id,eye])=>[id,{shapes:expression(id,eye)}])),
      }),
      layer('mouth',mouth.default,{
        parent:'head',drawings:Object.fromEntries(Object.entries(mouth).filter(([id])=>id!=='default').map(([id,shapes])=>[id,{shapes}])),
      }),
      layer('scarf',[
        path('M -42 -19 Q -31 -13 -18 -9 Q 8 1 31 -5 Q 46 2 44 16 Q 37 29 21 28 L 8 30 Q -21 29 -42 12 Q -53 3 -47 -10 Z','@scarf',{stroke:'#39293e',strokeWidth:2.2}),
        path('M -43 -13 Q -20 -1 1 3 Q 22 6 40 2 L 42 7 Q 4 16 -23 6 Z','#a26a7e',{opacity:0.67}),
        ink('M -45 -6 Q -10 17 26 14 Q 37 13 42 10 M -37 11 Q -11 24 10 24','#ad7787',1.7,0.59),
        ink('M -45 -2 Q -23 12 0 16 M -16 19 Q -2 23 13 23','#b88591',0.85,0.67),
      ],{parent:'torso',transform:{pivotX:-6,pivotY:2}}),
      layer('scarfTail',[
        path('M -16 20 Q -43 34 -44 71 Q -35 78 -21 76 Q -10 45 3 29 Z','@scarf',{stroke:'#48314a',strokeWidth:1.8}),
        ink('M -17 25 Q -34 47 -36 69 M -27 36 Q -36 54 -39 66 M -29 76 L -33 82 M -35 75 L -39 80 M -23 76 L -26 82','#ac7b8b',1.35,0.8),
      ],{parent:'scarf',transform:{pivotX:-14,pivotY:27}}),
      layer('upper',[
        path(upperOutline,'@arm',{stroke:'#563343',strokeWidth:2.75}),
        path('M -12 -21 Q 3 -29 24 -24 L 45 -19 Q 14 -20 -5 -11 Q -14 -6 -19 6 Q -24 -6 -12 -21 Z','#dfa17b',{opacity:0.55}),
        ink('M -8 -20 Q -16 -13 -16 -1 Q -17 8 -7 14 M 17 15 Q 37 12 56 15 M 65 -9 Q 75 -10 89 -4','#703d43',1.6,0.74),
        ink('M -7 -17 Q 4 -22 18 -21 M 29 18 Q 43 14 57 17 M -16 -7 L -17 -4 M -17 -1 L -16 3 M -15 6 L -13 9','#e9a47e',1.17,0.84),
      ],{parent:'torso',transform:shoulder,role:'sleeve',clip:{type:"path",d:upperOutline},
        details:[grain('brushed-upper',-25,-28,133,57,wool,450,[0.39,1.36],[0.12,0.32])]}),
      layer('lower',[
        path(lowerOutline,'@arm',{stroke:'#643844',strokeWidth:2.2}),
        path('M -10 -14 Q 1 -22 20 -17 Q 47 -16 70 -10 L 72 -5 Q 37 -10 22 -10 Q 4 -14 -10 -8 Z','#e29a72',{opacity:0.49}),
        ink('M -15 -8 Q -6 -5 -1 0 M -11 11 Q 0 5 7 7 M 24 12 Q 42 11 56 8 M 52 -11 Q 62 -8 71 -8','#743e47',1.55,0.75),
        ink('M 11 -16 Q 28 -19 49 -12','#e4a181',1.2,0.67),
      ],{ parent:'upper',transform:{x:upperLength,y:0},clip:{type:"path",d:lowerOutline},role:'sleeve',
        details:[grain('brushed-lower',-20,-23,106,48,wool,230,[0.3,1.16],[0.12,0.28])]}),
      layer('cuff',[
        path('M 70 -14 Q 78 -16 84 -12 L 85 11 Q 79 15 71 15 Z','#79414a',{stroke:'#573342',strokeWidth:1.45}),
        ink('M 73 -11 Q 75 -3 74 11 M 77 -11 Q 79 0 78 11','#d08a70',1.05,0.75),
        circle(78,6,1.75,'#b78a70'),
      ],{parent:'lower'}),
      layer('hand',openHand(false),{
        parent:'lower',transform:{x:lowerLength,y:0},role:'grip',
        drawings:{ spread:{shapes:openHand(true)},fist:{shapes:fist},release:{shapes:releaseHand} },
      }),
    ],
  };
}
