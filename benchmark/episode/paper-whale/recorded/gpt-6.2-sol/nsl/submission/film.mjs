import { path, line, dot, ellipse, layer, gradient, grain } from './draw.mjs';
import { room, desk } from './set.mjs';
import { supportArm, breeze, scraps, paperShadow, motes } from './motion-art.mjs';

const ink = '#242333';
const skin = '#e8a47f';
const edge = '#ffc299';
const keys = values => values.map(([at, value, ease = 'smooth']) => ({ at, value, ease }));
const at = (at, x, y, ease = 'smooth') => ({ at, x, y, ease });
const drawing = shapes => ({ shapes });

const face = [
  path('M -31 -71 Q -18 -95 9 -87 Q 30 -83 33 -62 L 34 -50 Q 39 -44 43 -40 Q 44 -34 35 -32 Q 37 -17 22 -12 Q 15 -8 3 -12 L 0 7 Q -15 12 -23 2 L -20 -27 Q -40 -37 -31 -71 Z', '@skin'),
  path('M -22 -23 Q -8 -9 3 -12 L 0 1 Q -13 4 -22 -1 Z', '#a85e57'),
  ellipse(21,-31,10,5,'#e58576',{opacity:.7}),
  path('M -28 -52 Q -38 -57 -36 -45 Q -34 -35 -25 -34 L -20 -41 Z',skin),
  line('M -32 -47 Q -28 -50 -25 -42', '#a35b59', 1.8),
  line('M 33 -56 Q 32 -47 41 -40',edge,1.8,.85),
  dot(-29,-35,2.4,'#f9c77e'),
  ...[[18,-33],[22,-31],[25,-32]].map(([x,y])=>dot(x,y,.95,'#a85e57',{opacity:.68})),
];
const hair = [
  path('M -33 -30 Q -49 -38 -47 -52 Q -56 -64 -44 -75 Q -48 -87 -35 -92 Q -32 -104 -16 -101 Q -8 -112 7 -105 Q 23 -111 32 -99 Q 52 -98 50 -84 Q 58 -72 41 -66 Q 36 -52 28 -55 Q 27 -66 15 -71 Q 12 -60 3 -62 Q 1 -52 -11 -55 Q -13 -41 -23 -40 Q -22 -56 -31 -52 Q -40 -50 -33 -30 Z','@hair'),
  path('M -46 -63 Q -46 -78 -34 -79 Q -43 -93 -23 -94 Q -13 -106 3 -97 Q 11 -105 24 -96 Q 34 -97 42 -87 Q 28 -93 20 -86 Q 6 -89 -2 -82 Q -22 -85 -27 -70 Q -39 -72 -46 -63 Z','#674651'),
  line('M -39 -72 Q -31 -76 -26 -70 M -21 -86 Q -14 -96 0 -91 M 7 -96 Q 15 -100 23 -93 M 27 -83 Q 41 -88 46 -80 M 3 -69 Q 10 -71 11 -80', '#b07169', 1.7,.72),
  line('M -43 -52 Q -42 -39 -34 -36 M -32 -91 Q -31 -104 -19 -105 M 22 -103 Q 33 -108 39 -99', '#2b2535',2.4),
];
const intent = [
  line('M 17 -54 Q 24 -56 30 -50',ink,2.9),
  path('M 17 -44 Q 24 -48 31 -42 Q 25 -37 18 -41 Z','#fff0d6'),
  ellipse(27,-42,2.8,3.8,ink),
  line('M 24 -24 Q 29 -23 32 -24', '#853e48',2.1),
];
const alarm = [
  line('M 16 -62 Q 24 -69 32 -61',ink,3.1),
  path('M 15 -47 Q 16 -56 25 -55 Q 34 -54 34 -45 Q 31 -38 22 -40 Q 17 -41 15 -47 Z','#fff0d6'),
  ellipse(29,-47,3.3,4.8,ink),
  ellipse(28,-23,6,8,'#74394a'),
  path('M 24 -19 Q 28 -24 32 -19 Q 29 -13 24 -19 Z','#dc7a71'),
];
const smile = [
  line('M 17 -55 Q 23 -60 31 -55',ink,2.7),
  line('M 17 -43 Q 25 -50 32 -44',ink,2.6),
  path('M 13 -29 Q 22 -24 35 -30 Q 31 -15 21 -17 Q 15 -18 13 -29 Z','#783b46'),
  path('M 14 -28 Q 23 -25 34 -29 L 32 -25 Q 22 -21 16 -24 Z','#fff0d3'),
  line('M 11 -30 Q 11 -34 15 -35', '#b96863',1.5),
];

const lookingUp = [
  smile[0],
  path('M 16 -45 Q 22 -52 27 -51 Q 31 -51 34 -46 Q 24 -41 17 -43 Z','#fff0d6'),
  ellipse(29,-47.7,3,3.8,ink),
  dot(30,-49,1,'#fff0d6'),
  ...smile.slice(2),
];

const apprentice = {
  paints: { skin: gradient('#f6bd90','#d78570',true), hair: gradient('#45313f','#252535'),
    jacket: gradient('#d89360','#935343',true), apron: gradient('#58666b','#313944') },
  layers: [
    layer('trousers',[
      path('M -100 127 L 2 123 L -6 218 L -26 254 L -48 239 L -46 188 L -55 165 L -65 230 L -98 242 L -107 224 Z','#302e3a'),
      line('M -74 155 Q -74 195 -90 235 M -23 154 L -21 201','#52434c',2.4,.74),
    ]),
    layer('body', [
      path('M -103 155 Q -95 81 -91 44 Q -89 2 -61 -20 Q -44 -29 -22 -27 Q -3 -28 13 -13 Q 28 3 12 38 L 1 77 L 13 158 Z','@jacket'),
      path('M -58 -16 Q -43 -7 -28 -11 L -19 -20 L -10 -21 L -14 15 L -28 52 L -19 161 L -99 159 Q -95 106 -84 69 Q -61 37 -58 -16 Z','@apron'),
      path('M -92 99 Q -55 108 -26 94 L -23 148 Q -55 161 -95 145 Z','#45545d'),
      line('M -88 109 Q -51 117 -29 105 M -86 69 Q -68 50 -63 30 M -55 -13 Q -49 8 -33 17', '#cbad8b',1.5,.7),
      path('M -87 15 L -73 2 Q -82 27 -80 45 L -88 52 Z','#f2ac72'),
      path('M -48 -22 L -35 -29 L -16 -13 L -20 -4 L -34 -4 Z','#efb681'),
      dot(-25,13,3.4,'#dbad73'),
    ]),
    layer('head',face,{ transform: { x:-25, y:-27 } }),
    layer('hair',hair,{parent:'head'}),
    layer('expression',intent,{parent:'head',drawings:{alarm:drawing(alarm),smile:drawing(smile), bright:drawing(lookingUp), blink:drawing([
      line('M 17 -43 Q 24 -39 31 -43 M 17 -54 Q 24 -56 30 -50',ink,2.7),
      line('M 24 -24 Q 29 -23 32 -24','#853e48',2.1),
    ]), soft:drawing([
      line('M 17 -53 Q 24 -57 31 -53',ink,2.6),
      path('M 17 -44 Q 25 -50 32 -45 Q 26 -39 18 -42 Z','#fff0d6'),
      ellipse(28,-45,2.9,3.6,ink),
      line('M 18 -26 Q 28 -20 34 -27','#853e48',2.3),
    ])}}),
  ],
};

const openHand = [
  path('M -5 -8 Q 1 -11 8 -9 L 21 -15 Q 26 -15 24 -11 L 15 -5 L 32 -8 Q 38 -7 33 -3 L 20 1 L 31 1 Q 35 4 30 6 L 18 7 L 25 10 Q 27 14 22 14 L 9 11 Q 3 13 -5 7 Z',skin),
  line('M 3 -8 L 10 -9 L 21 -14 M 19 -4 L 31 -7',edge,1.4),
];
const pinched = [
  path('M -5 -7 Q 2 -13 10 -11 L 18 -14 Q 23 -15 26 -10 Q 28 -6 22 -5 L 16 -7 L 13 -4 Q 18 0 23 -3 Q 27 -4 28 0 Q 28 4 23 6 Q 25 8 21 11 Q 13 16 6 11 L -5 7 Z',skin),
  line('M 8 7 Q 15 11 22 6 M 14 -8 Q 18 -12 23 -10', '#a65556',1.55),
  line('M 2 -8 Q 7 -12 12 -10 L 18 -13 Q 23 -13 25 -9',edge,1.7),
];
const arm = {
  paints: { sleeve: gradient('#ecaa72','#a55945') },
  layers: [
    layer('upper',[
      path('M -12 12 Q -22 3 -14 -12 Q -1 -26 20 -19 L 85 -12 Q 98 -7 94 8 Q 88 17 74 17 L 11 21 Q -3 22 -12 12 Z','@sleeve'),
      line('M 4 -16 Q 23 -19 58 -14 L 83 -12','#fac38a',2.6,.8),
      line('M 10 16 Q 21 13 31 14 M 63 14 L 78 11','#8a514b',1.9,.8),
      path('M 58 -12 Q 66 -12 72 -10 L 73 -4 L 60 -3 Z','#a97265',{opacity:.73}),
      line('M 60 -10 L 62 -8 M 64 -10 L 66 -8 M 69 -9 L 71 -7','#f7b487',1.05,.77),
    ]),
    layer('lower',[
      path('M -10 -12 Q 12 -16 30 -11 L 67 -8 L 70 9 Q 46 15 5 15 Q -10 14 -13 3 Z','@sleeve'),
      path('M 63 -10 L 74 -9 L 75 9 L 63 12 Z','#e0a172'),
      line('M 9 -10 Q 24 -12 52 -8 M 64 -8 L 64 9','#ffc68d',1.8,.85),
    ],{parent:'upper',transform:{x:86}}),
    layer('hand',openHand,{parent:'lower',transform:{x:72},drawings:{pinch:drawing(pinched)}}),
  ],
  anchors: { grip:{layer:'hand',x:19,y:-3} },
};

const whaleOutline = 'M -63 1 Q -59 -22 -32 -30 L 5 -33 L 45 -14 L 61 -12 L 70 -30 L 94 -40 L 88 -18 L 103 -11 L 86 0 L 67 0 L 50 9 L 9 26 L -33 25 L -58 17 Z';
function ribbon(bend) {
  const [a,b,c,d,e,f,g,h] = bend;
  const contour = 'M -45 15 C ' + a + ' ' + b + ' ' + c + ' ' + d + ' ' + e + ' ' + f +
    ' Q ' + g + ' ' + h + ' ' + (e-5) + ' ' + (f+5) +
    ' C ' + (c+3) + ' ' + (d+9) + ' ' + (a+2) + ' ' + (b+9) + ' -46 21 Z';
  return [
    path(contour,'@ribbon',{stroke:'#6f3449',strokeWidth:1.3,strokeLinejoin:'round'}),
    line('M -45 17 C '+a+' '+(b+2)+' '+c+' '+(d+2)+' '+e+' '+(f+1),'#ffab86',1.4,.85),
  ];
}
const ribbonDown = [-47,29,-24,38,-62,43,-66,46];
const ribbonAir = [-61,35,-86,14,-105,45,-109,46];
const ribbonTaut = [-65,13,-83,37,-105,45,-110,45];
const ribbonBow = [-69,31,-87,27,-105,45,-110,45];
const foldedFin = d => [path(d,'@fin',{stroke:'#27528b',strokeWidth:1.35,strokeLinejoin:'round'})];
const whale = {
  paints: { paper:gradient('#79dbec','#3c75bc',true),
    underside:gradient('#c1f0eb','#659ecb',true), fin:gradient('#54c4dd','#3264ab',true),
    ribbon:gradient('#ff8269','#c74153',true) },
  layers:[
    layer('ribbon',ribbon(ribbonDown),{ drawingInterpolation:'morph',drawings:{
      air:drawing(ribbon(ribbonAir)), taut:drawing(ribbon(ribbonTaut)), bow:drawing(ribbon(ribbonBow)),
    }}),
    layer('paper',[
      path(whaleOutline,'@paper',{stroke:'#243957',strokeWidth:2.4,strokeLinejoin:'round'}),
      path('M -63 1 L -34 7 L 4 6 L 50 9 L 9 26 L -33 25 L -58 17 Z','@underside'),
      path('M -32 -30 L 5 -33 L 45 -14 L 4 6 Z','#69b6dc'),
      path('M 4 6 L 45 -14 L 61 -12 L 67 0 L 50 9 Z','#3479bb'),
      path('M 61 -12 L 70 -30 L 94 -40 L 76 -19 L 67 0 Z','#9de4e9'),
      path('M 67 0 L 76 -19 L 88 -18 L 103 -11 L 86 0 Z','#5599d0'),
      path('M -60 -1 Q -57 -20 -32 -30 L 4 6 L -34 7 Z','#6bcce6'),
      line('M -60 -2 Q -51 -22 -32 -28 L 4 6 L 45 -14 M 70 -28 L 91 -38', '#cbf6ee',1.7,.88),
      line('M -59 5 Q -45 14 -27 13 M -47 18 L -29 21 M -25 21 L -11 22', '#477b9e',1.15,.88),
      ellipse(-41,-7,4.5,5,'#223b62'),
      dot(-42.1,-8.6,1.3,'#e8ffff'),
    ],{clip:{type:'path',d:whaleOutline},details:[grain('paper fibres',125,-64,-39,168,67,['#dbffff','#284476'],[.11,.26],[.55,2.7])]}),
    layer('fin',foldedFin('M -13 3 Q -1 4 12 4 L 30 15 L 11 18 Q -7 13 -13 3 Z'),{
      drawingInterpolation:'morph',drawings:{ down:drawing(foldedFin('M -13 3 Q 1 1 16 8 L 29 31 L 8 26 Q -6 17 -13 3 Z')),
        raised:drawing(foldedFin('M -13 3 Q -13 -14 3 -23 L 19 -38 L 20 -10 Q 9 2 -13 3 Z')) },
    }),
  ],
  anchors:{ tip:{layer:'ribbon',x:-105,y:45}, center:{layer:'paper',x:0,y:0} },
};

const shoulderX = keys([[0,393],[1.35,396],[1.72,387],[2.12,406],[2.48,454],[2.78,484],[2.99,479],[3.3,469],[3.76,472],[4.3,480],[5.3,478],[6,480]]);
const shoulderY = keys([[0,302],[1.28,305],[1.72,291],[2.12,310],[2.48,294],[2.78,280],[2.99,274],[3.3,286],[3.76,290],[4.4,288],[5.3,291],[6,289]]);
const drawings = (part, beats) => ({
  poses: Object.fromEntries([...new Set(beats.map(([,pose]) => pose))].map(pose => [pose,{['parts.'+part+'.drawing']:pose}])),
  beats: beats.map(([at,pose,ease='smooth']) => ({at,pose,ease})),
});

export function makeProject() {
  const events = { finished:1.42, gust:1.5, catch:2.875, relief:3.85, end:6 };
  const reached = at => ({at, to:'reaching.grip', anchor:'tip'});
  const ribbonBeats = [[0,'default'],[1.52,'default'],[2.15,'air'],[2.56,'bow'],['catch','taut'],
    [3.23,'taut'],[3.57,'bow'],[4.18,'taut'],[4.75,'bow'],[5.43,'taut'],[6,'bow']];
  const finBeats = [[0,'raised'],[.22,'raised'],[.67,'default'],[1.04,'default'],['finished','down'],[1.68,'down'],
    [2.05,'default'],[2.44,'raised'],[2.74,'down'],[3.2,'default'],[3.78,'down'],[4.38,'default'],[5.05,'down'],[5.8,'default']];
  const poses = {};
  const beats = [];
  for (const [part, timeline] of [['ribbon', ribbonBeats], ['fin', finBeats]]) {
    for (const [at, drawing] of timeline) {
      const pose = part + '_' + drawing;
      poses[pose] = {['parts.' + part + '.drawing']: drawing};
      beats.push({at, pose});
    }
  }
  poses.opening = { ...poses.ribbon_default, ...poses.fin_raised };
  beats.splice(beats.findIndex(beat => beat.at === 0), 1);
  beats.find(beat => beat.at === 0).pose = 'opening';
  beats.sort((a,b)=>(events[a.at] ?? a.at) - (events[b.at] ?? b.at));

  return {
    width:960,height:540,fps:24,duration:6,background:'#323744',
    assets:{room,desk,apprentice,arm,whale,supportArm,breeze,paperShadow,motes,
      creamScrap:scraps[0],roseScrap:scraps[1],greenScrap:scraps[2],
      guide:{layers:[layer('point',[])],anchors:{target:{layer:'point',x:0,y:0}}}},
    events,
    points:{workLamp:{x:246,y:278}, evening:{x:757,y:153}},
    lighting:{
      sources:[
        {id:'workLamp',position:'workLamp',color:'#f9ba85',radius:342,intensity:.54},
        {id:'evening',position:'evening',color:'#a9e3ed',radius:278,intensity:.43},
      ],
      receivers:[
        {actor:'apprentice',layer:'head',strength:.33},
        {actor:'apprentice',layer:'hair',strength:.16},
        {actor:'reaching',layer:'upper',strength:.23},
        {actor:'reaching',layer:'hand',strength:.28},
        {actor:'paperWhale',layer:'paper',strength:.34},
      ],
    },    actors:[
      {id:'attic',asset:'room'},
      {id:'apprentice',asset:'apprentice',tracks:{
        x:shoulderX,y:shoulderY,
        rotation:keys([[0,-5],[1.35,-8],[1.72,2],[2.12,-6],[2.48,-18],[2.78,-27],[3.05,-26],[3.46,-18],[4.3,-13],[6,-12]]),
        'parts.head.rotation':keys([[0,20],[.65,26],[1.35,18],[1.72,-2],[2.12,4],[2.48,2],[2.81,10],[3.21,6],[3.77,-1],[4.4,-5],[6,-4]]),
      },performance:drawings('expression',[[0,'default'],[.83,'blink'],[.93,'default'],[1.67,'alarm'],[3.52,'soft'],['relief','smile'],[4.47,'bright'],[5.18,'smile'],[5.31,'bright']])},
      {id:'table',asset:'desk'},
      {id:'paperShadow',asset:'paperShadow',tracks:{
        x:keys([[0,541],[1.49,541],[1.9,583],[2.5,691]]),
        y:keys([[0,367],[1.49,367],[2.12,393]]),
        scaleX:keys([[0,.86],[1.48,.86],[2.3,.54]]),
        opacity:keys([[0,.91],[1.49,.91],[2.3,0]]),
      }},
      {id:'supporting',asset:'supportArm',performance:drawings('sleeve',[
        [0,'default'],[.47,'press'],[.75,'default'],[1.36,'press'],[1.52,'press'],
        [1.85,'flinch'],[2.12,'flinch'],[2.54,'brace'],[3.35,'brace'],[4.28,'settle'],
      ])},
      {id:'catchGuide',asset:'guide',path:[
        at(0,647,261),at('catch',647,261),at(3.12,641,267),
        at(3.58,632,266),at(4.22,632,252),at(5.1,634,255),at(6,634,252),
      ]},
      ...windActors(),
      {id:'paperWhale',asset:'whale',path:[
        at(0,532,342),at(1.48,532,342,'in'),at(1.75,553,324,'linear'),at(2.13,612,299,'linear'),
        at(2.48,671,247,'linear'),at(2.69,710,231,'out'),reached('catch'),reached('end'),
      ],tracks:{
        rotation:keys([[0,-4],[1.48,-4],[1.82,-15],[2.11,4],[2.46,-14],[2.71,-4],['catch',6],[3.06,17],[3.35,10],
          [3.67,-4],[4.13,-13],[4.63,-12],[5.15,-7],[5.6,-12],[6,-9]]),
        scaleX:keys([[0,.89],[1.48,.89],[1.94,.97],[6,.97]]),
        scaleY:keys([[0,.77],[.95,.77],[1.47,.84],[1.9,1],[6,1]]),
      },performance:{poses,beats}},
      {id:'reaching',asset:'arm',tracks:{
        x:shoulderX,y:shoulderY,
        'parts.upper.rotation':keys([[0,47],[.24,46],[.67,54],[.97,49],[1.24,54],[1.45,54],[1.55,50],[1.81,70],[2.08,60],[2.35,25],[2.56,-8],[2.77,-29],['catch',-23],[6,-25]]),
        'parts.lower.rotation':keys([[0,-81],[.24,-80],[.67,-81],[.97,-74],[1.23,-79],[1.45,-77],[1.57,-76],[1.87,-112],[2.11,-110],[2.34,-41],[2.56,13],[2.77,51],['catch',25],[6,28]]),
      },performance:drawings('hand',[[0,'pinch'],[1.59,'default'],['catch','pinch']])},
    ],
    contacts:[{id:'catchRibbon',actor:'reaching',anchor:'grip',chain:['upper','lower'],to:'catchGuide.target',start:'catch',end:'end',approach:.14,bend:1}],
    attachments:[{actor:'paperWhale',anchor:'tip',to:'reaching.grip',start:'catch',end:'end'}],
    visibility:[{id:'gripInFrame',target:'reaching.grip',start:'catch',end:4.08,margin:20}],
    shots:[{id:'atticShot',start:0,camera:{x:19,y:22,width:925},cameraKeys:[
      {at:0,ease:'smooth'},{at:'end',x:41,y:38,width:890},
    ]}],
  };
}


function windActors() {
  const pulse = (id, begin, end, x, y, scale) => ({
    id,asset:'breeze',transform:{scaleX:scale,scaleY:scale,rotation:-9},
    path:[at(begin,x,y,'out'),at(end,x+285*scale,y-37*scale)],
    tracks:{opacity:keys([[0,0],[begin,0],[begin+.11,.72],[end-.17,.42],[end,0]])},
  });
  const scrap = (id,asset,start,end,flight,rotation) => ({
    id,asset,path:flight.map(([t,x,y,ease])=>at(t,x,y,ease)),
    tracks:{
      opacity:keys([[0,0],[start,0],[start+.075,1],[end-.17,1],[end,0]]),
      rotation:keys(rotation),
      scaleY:keys([[start,.68],[start+.23,1],[start+.57,.35],[start+.87,.88],[end,.62]]),
    },
  });
  return [
    pulse('lowWind',1.49,2.14,297,355,.83),
    pulse('midWind',1.70,2.44,441,271,.86),
    pulse('lastWind',2.08,2.78,594,317,1),
    scrap('creamInWind','creamScrap',1.55,3.55,[
      [1.55,365,393,'in'],[1.91,463,371,'linear'],[2.39,575,302,'linear'],
      [2.83,710,309,'linear'],[3.55,941,282],
    ],[[1.55,-17],[1.94,28],[2.24,83],[2.79,190],[3.55,332]]),
    scrap('roseInWind','roseScrap',1.8,3.19,[
      [1.8,244,399,'in'],[2.13,343,374,'linear'],[2.49,462,330,'linear'],
      [2.88,583,311,'linear'],[3.19,681,325],
    ],[[1.8,15],[2.07,-48],[2.52,110],[3.19,262]]),
    scrap('greenInWind','greenScrap',1.57,2.87,[
      [1.57,696,396,'in'],[1.97,738,374,'linear'],[2.37,851,336,'linear'],[2.87,967,306],
    ],[[1.57,17],[2.1,111],[2.48,208],[2.87,252]]),
    {id:'warmDust',asset:'motes',path:[at(0,222,295),at(1.5,224,288,'in'),at(2.49,529,251,'out'),at(3.42,718,224)],
      tracks:{opacity:keys([[0,.27],[1.5,.4],[1.79,.75],[2.38,.71],[3.42,0]])}},
  ];
}

