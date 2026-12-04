import { path, ink, brush, circle, ellipse, layer, linear, radial, grain } from './draw.mjs';

export const upperLength = 93;
export const lowerLength = 96;
export const shoulder = { x: 31, y: 17 };

const coatOutline = 'M -38 -17 C -63 -13 -88 0 -99 26 Q -117 71 -128 127 L -142 201 Q -82 225 55 209 Q 86 205 92 191 L 75 131 Q 67 95 61 48 C 58 22 42 5 17 2 Z';
const hairOutline = 'M -43 -31 C -60 -49 -61 -79 -45 -99 Q -35 -115 -17 -119 Q -21 -126 -10 -126 Q -2 -123 4 -121 Q 29 -136 56 -112 L 50 -108 Q 64 -103 69 -91 L 57 -93 Q 66 -83 60 -73 Q 54 -88 45 -92 Q 42 -76 24 -70 L 27 -83 Q 14 -75 5 -61 L 2 -68 Q -7 -59 -10 -45 L -15 -52 Q -20 -37 -14 -21 Q -25 -19 -33 -28 L -37 -21 Z';
const upperOutline = 'M -13 -23 C 3 -32 23 -26 38 -21 Q 67 -15 94 -16 Q 106 -10 107 0 Q 106 18 92 22 C 70 27 50 21 24 24 Q 1 32 -14 22 Q -26 14 -26 0 Q -25 -15 -13 -23 Z';
const lowerOutline = 'M -12 -16 Q 3 -25 22 -21 L 70 -14 Q 79 -15 83 -12 L 83 11 Q 78 15 71 15 L 21 20 Q 0 23 -13 14 Q -24 6 -19 -5 Z';

function openHand(wide) {
  const tips = wide ? 'L 9 -15 Q 13 -16 14 -13 L 13 -9 L 21 -10 Q 25 -10 25 -7 Q 25 -5 22 -4 L 16 -2 L 23 -2 Q 27 -2 27 1 Q 27 4 22 5 L 14 6 L 19 7 Q 23 8 21 11 Q 13 14 7 11'
    : 'Q 12 -14 14 -10 L 15 -7 L 21 -8 Q 25 -8 25 -5 L 22 -1 L 24 0 Q 26 3 21 6 L 17 7 Q 18 10 14 12 Q 10 14 4 12';
  return [
    path('M -16 -9 Q -9 -12 -3 -12 Q 2 -14 4 -18 Q 6 -21 9 -20 Q 12 -18 9 -15 ' + tips +
      ' Q 0 11 -7 8 L -16 7 Z','@skin',{stroke:'#492f37',strokeWidth:1.75,strokeLinejoin:'round'}),
    ink('M -8 -7 Q 1 -11 6 -15 M 8 -4 Q 13 -7 18 -6 M 9 2 L 19 1','#f5bd97',1.25,0.87),
    ink('M 2 7 Q 6 6 8 3','#93535a',1.0,0.91),
  ];
}

const fist = [
  path('M -16 -8 Q -10 -12 -5 -11 Q -2 -16 4 -16 Q 12 -15 12 -10 Q 17 -8 15 -3 Q 17 0 14 4 Q 15 8 11 10 Q 8 14 1 12 Q -8 11 -16 7 Z','@skin',{stroke:'#472d37',strokeWidth:2,strokeLinejoin:'round'}),
  path('M -12 4 Q 2 9 14 3 Q 16 6 12 10 Q 8 14 0 11 L -14 8 Z','#925356',{opacity:0.65}),
  ink('M 6 -11 Q 12 -11 13 -8 M 7 -6 Q 12 -6 15 -4 M 8 -1 Q 13 0 14 1 M 7 5 Q 11 6 12 5','#713e49',1.03,0.9),
  path('M -10 -11 Q -5 -17 1 -16 L 6 -11 Q 8 -9 5 -7 Q 2 -6 -2 -10 L -6 -5 Q -10 -4 -13 -7 Z','#e0a07e',{stroke:'#713f46',strokeWidth:1.15}),
  ink('M -7 -12 Q -2 -15 1 -14 L 5 -11','#ffd1a6',1.05,0.97),
];

function expression(kind) {
  const eye = {
    neutral: ['M 23 -61 Q 34 -70 43 -61 Q 39 -56 32 -56 Q 26 -56 23 -61 Z',36,-61],
    flower: ['M 23 -60 Q 34 -67 43 -59 Q 39 -55 32 -55 Q 27 -55 23 -60 Z',37,-59],
    lever: ['M 22 -61 Q 34 -71 43 -64 Q 40 -56 32 -56 Q 26 -56 22 -61 Z',37,-64],
    strain: ['M 23 -60 Q 34 -67 43 -62 Q 38 -57 31 -57 Q 26 -57 23 -60 Z',37,-61],
    soft: ['M 23 -60 Q 34 -66 43 -60 Q 39 -56 32 -56 Q 27 -56 23 -60 Z',37,-59],
  };
  const blank = kind === 'blink';
  const [eyePath, px, py] = eye[kind] ?? eye.soft;
  const brow = {
    neutral: [[21,-72,0],[27,-75,2.7],[36,-75,3.8],[43,-72,0.5]],
    flower: [[20,-69,0],[26,-75,3],[34,-75,3.6],[42,-72,0.6]],
    lever: [[20,-75,0],[28,-79,3.6],[36,-79,3.5],[43,-76,0.6]],
    strain: [[21,-70,0],[26,-72,3.5],[35,-73,4],[43,-72,1]],
    soft: [[21,-71,0],[27,-75,3.1],[36,-76,3.2],[43,-73,0.5]],
  };
  return [
    brush('#412f3a',brow[kind] ?? brow.soft),
    ...(blank ? [ink('M 23 -60 Q 33 -55 43 -60','#472b36',1.8)] : [
      path(eyePath,'#f1d8bd'),
      ellipse(px,py,4.35,4.8,'#68504d'),
      ellipse(px+0.9,py,2.6,3.8,'#292632'),
      circle(px+1.6,py-2.1,1.15,'#feebce'),
      ink(eyePath.split(' Q ').slice(0,2).join(' Q '),'#482f39',1.65),
    ]),
  ];
}

const mouth = {
  default: [
    ink('M 41 -31 Q 47 -32 54 -31','#793d47',1.62),
    ink('M 45 -27 Q 48 -26 51 -27','#fac09a',1.13,0.87),
  ],
  concern: [
    ink('M 40 -30 Q 47 -34 54 -31','#773b48',1.74),
    ink('M 44 -26 Q 48 -27 52 -27','#ffc5a0',1.15,0.79),
  ],
  effort: [
    ink('M 41 -30 Q 48 -32 54 -30','#6a3545',2.24),
    ink('M 46 -26 Q 49 -26 51 -27','#eeb48d',1.15,0.75),
  ],
  ease: [
    ink('M 40 -32 Q 47 -29 54 -31','#773c46',1.54),
    ink('M 45 -26 Q 48 -25 52 -27','#fbbe98',1.14,0.79),
  ],
  smile: [
    ink('M 36 -35 Q 38 -33 42 -31 Q 50 -27 54 -31','#733748',1.9),
    ink('M 42 -27 Q 48 -24 52 -27','#ffc39c',1.15,0.84),
    ink('M 35 -34 Q 34 -36 38 -38','#9b5459',1.05,0.74),
  ],
};

export function keeperArt() {
  const wool = ['#e7ab81','#532c3b','#f4bd8c'];
  const head = { x: -1, y: 1, pivotX: -4, pivotY: -10 };
  return {
    paints: {
      coat: linear(-81,18,62,149,[[0,'#78454c'],[0.2,'#9b554f'],[0.52,'#b26652'],[0.76,'#965043'],[1,'#573341']]),
      arm: linear(15,-27,25,26,[[0,'#d58a68'],[0.22,'#ba6e57'],[0.7,'#a55649'],[1,'#713c45']]),
      skin: linear(-24,-90,57,-17,[[0,'#a15a63'],[0.52,'#d28e76'],[0.78,'#edac86'],[1,'#bd776b']]),
      ear: radial(-14,-43,18,[[0,'#9c5360'],[0.76,'#bf776b'],[1,'#df9f80']]),
      hair: linear(-44,-113,36,-44,[[0,'#493747'],[0.44,'#392c3b'],[1,'#262539']]),
      scarf: linear(-34,-8,36,23,[[0,'#523c57'],[0.39,'#80536b'],[0.75,'#603e56'],[1,'#432f4a']]),
      glove: linear(-21,0,10,9,[[0,'#a86559'],[0.51,'#df9b7c'],[1,'#ba7568']]),
    },
    anchors: { grip: { layer: 'hand', x: 0, y: 0 } },
    layers: [
      layer('coat',[
        path(coatOutline,'@coat',{stroke:'#2d293b',strokeWidth:3.1,strokeLinejoin:'round'}),
        path('M -98 27 Q -109 65 -114 101 Q -108 117 -94 128 Q -83 145 -96 186 L -126 204 L -141 202 Q -123 106 -98 27 Z','#513346',{opacity:0.63}),
        path('M -66 2 Q -39 -16 -18 -3 L 25 25 Q 6 21 -16 29 Q -49 22 -63 44 Q -76 51 -86 69 Q -81 26 -66 2 Z','#d08969',{opacity:0.62}),
        path('M 38 32 Q 46 66 44 112 Q 44 148 66 199 L 92 195 Q 65 112 61 47 Z','#573443',{opacity:0.6}),
        ink('M -92 37 Q -79 21 -71 21 M -77 76 Q -88 101 -88 115 M -77 125 Q -58 138 -50 156 M -54 161 Q -64 169 -71 183 M 30 63 Q 38 91 35 107 M 48 164 Q 54 178 59 191','#603744',2.2,0.72),
        ink('M -99 49 Q -107 71 -112 101 M -71 126 Q -60 133 -56 139 M -37 179 Q -30 183 -25 191','#d58d70',1.7,0.64),
        path('M -1 16 L 23 24 Q 26 64 16 101 Q 15 148 32 196 L 16 214 L 4 212 Q -10 153 -4 105 Q 4 58 -1 16 Z','#744141',{opacity:0.86}),
        ink('M 16 57 Q 11 93 9 118 Q 7 160 24 200','#d49374',1.2,0.58),
        path('M -62 93 Q -49 97 -34 96 L -29 104 L -64 106 Z','#6c4047',{stroke:'#623a45',strokeWidth:1}),
        ink('M -60 95 L -34 99','#d79573',1.5,0.64),
        circle(11,83,4.7,'#51313d'),circle(10,82,3.1,'#c38b65'),circle(10,82,0.95,'#52333d'),
        circle(8,124,4.7,'#51313d'),circle(7,123,3.1,'#bc835f'),circle(7,123,0.95,'#52333d'),
        circle(14,167,4.7,'#51313d'),circle(13,166,3.1,'#bd835f'),
      ], { clip:{type:"path",d:coatOutline}, details:[grain('brushed-coat',-140,-13,233,218,wool,790,[0.36,1.4],[0.12,0.33])] }),
      layer('backArm',[
        path('M -97 36 Q -114 73 -124 108 Q -127 124 -109 133 L -78 148 L -70 126 L -91 111 Q -80 85 -69 73 Z','#82464a',{stroke:'#4e303f',strokeWidth:2}),
        path('M -108 92 Q -116 114 -113 119 Q -104 126 -92 128 L -82 131 L -76 126 L -91 112 Q -85 100 -85 92 Z','#a15a50',{opacity:0.92}),
        ink('M -114 120 Q -106 126 -100 127 M -82 127 L -90 139','#d28a71',1.6,0.84),
        path('M -75 127 Q -66 128 -60 133 L -54 142 Q -54 145 -58 145 L -66 141 L -60 148 Q -59 151 -64 151 L -73 145 Q -80 143 -83 137 Z','@glove',{stroke:'#553643',strokeWidth:1.5}),
        ink('M -73 132 Q -67 133 -64 136 M -70 139 L -63 144','#f3ac8b',1.1,0.77),
      ],{ transform:{pivotX:-84,pivotY:34} }),
      layer('neck',[
        path('M -37 -47 Q -28 -32 -8 -32 L 26 -27 Q 22 -12 31 8 L 16 30 L -41 5 Q -29 -14 -37 -47 Z','@skin',{stroke:'#673c4b',strokeWidth:1.8}),
        path('M -31 -43 Q -14 -24 24 -24 L 27 -3 Q 9 1 -6 -7 Q -15 -10 -30 -18 Z','#96545e',{opacity:0.78}),
      ]),
      layer('head',[
        path('M -38 -36 C -53 -52 -55 -78 -41 -97 Q -21 -119 11 -115 C 35 -113 47 -97 48 -82 Q 47 -72 48 -65 Q 50 -57 59 -52 Q 66 -48 60 -44 L 53 -41 Q 53 -36 55 -32 Q 57 -27 53 -23 Q 52 -14 40 -12 Q 10 -7 -6 -19 Q -26 -24 -38 -36 Z','@skin',{stroke:'#493142',strokeWidth:2.6,strokeLinejoin:'round'}),
        path('M -27 -32 Q -12 -23 2 -24 Q 14 -16 37 -17 L 49 -19 Q 46 -12 32 -11 Q 9 -9 -7 -19 Q -21 -22 -27 -32 Z','#9c5860',{opacity:0.65}),
        path('M 40 -92 Q 45 -85 44 -75 Q 45 -62 48 -57 Q 54 -50 60 -48 L 60 -46 L 54 -44 Q 52 -48 44 -52 Q 40 -60 39 -67 Z','#f5bb91',{opacity:0.62}),
        ellipse(31,-46,16.7,10.2,'#d77976',0.42),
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
      ],{transform:head, role:'face'}),
      layer('gaze',expression('neutral'), {
        parent:'head',
        drawings:Object.fromEntries(['flower','lever','strain','soft','blink'].map(kind => [kind,{ shapes:expression(kind) }])),
      }),
      layer('mouth',mouth.default,{
        parent:'head',drawings:Object.fromEntries(Object.entries(mouth).filter(([id])=>id!=='default').map(([id,shapes])=>[id,{shapes}])),
      }),
      layer('scarf',[
        path('M -42 -19 Q -31 -13 -18 -9 Q 8 1 31 -5 Q 46 2 44 16 Q 37 29 21 28 L 8 30 Q -21 29 -42 12 Q -53 3 -47 -10 Z','@scarf',{stroke:'#39293e',strokeWidth:2.2}),
        path('M -43 -13 Q -20 -1 1 3 Q 22 6 40 2 L 42 7 Q 4 16 -23 6 Z','#a26a7e',{opacity:0.67}),
        ink('M -45 -6 Q -10 17 26 14 Q 37 13 42 10 M -37 11 Q -11 24 10 24','#ad7787',1.7,0.59),
        path('M -16 20 Q -43 34 -44 71 Q -35 78 -21 76 Q -10 45 3 29 Z','@scarf',{stroke:'#48314a',strokeWidth:1.8}),
        ink('M -17 25 Q -34 47 -36 69 M -29 76 L -33 82 M -35 75 L -39 80 M -23 76 L -26 82','#a97687',1.35,0.8),
      ],{transform:{pivotX:-6,pivotY:2}}),
      layer('upper',[
        path(upperOutline,'@arm',{stroke:'#563343',strokeWidth:2.75}),
        path('M -12 -21 Q 3 -29 24 -24 L 45 -19 Q 14 -20 -5 -11 Q -14 -6 -19 6 Q -24 -6 -12 -21 Z','#dfa17b',{opacity:0.55}),
        ink('M -8 -20 Q -16 -13 -16 -1 Q -17 8 -7 14 M 17 15 Q 37 12 56 15 M 65 -9 Q 75 -10 89 -4','#703d43',1.6,0.74),
        ink('M -6 -17 Q 4 -22 18 -21 M 30 18 Q 43 14 57 17','#e29a76',1.1,0.75),
      ],{transform:shoulder,role:'sleeve',clip:{type:"path",d:upperOutline},
        details:[grain('brushed-upper',-25,-28,133,57,wool,330,[0.32,1.15],[0.12,0.27])]}),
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
        drawings:{ spread:{shapes:openHand(true)},fist:{shapes:fist} },
      }),
    ],
  };
}
