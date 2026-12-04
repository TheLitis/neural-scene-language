// The Paper Whale — all artwork is original vector drawing in the NSL project.
const path = (d, fill, extra = {}) => ({ type: 'path', d, fill, ...extra });
const ellipse = (cx, cy, rx, ry, fill, extra = {}) => ({ type: 'ellipse', cx, cy, rx, ry, fill, ...extra });
const rect = (x, y, width, height, fill, extra = {}) => ({ type: 'rect', x, y, width, height, fill, ...extra });
const asset = layers => ({ layers });

const assets = {
  room: asset([{ id: 'room', shapes: [
    rect(0,0,960,540,'#d7ad79'), rect(0,0,960,68,'#584b48'),
    path('M0 68 H960 V105 Q740 90 520 106 T0 104 Z','#96735e'),
    // sloped attic rafters
    path('M0 0 H42 L355 272 H314 Z','#70554c'), path('M960 0 H924 L752 235 H796 Z','#70554c'),
    path('M0 25 L265 250 L252 263 L0 60 Z','#c39366'), path('M960 28 L824 187 L810 176 L933 20 Z','#c39366'),
    // open casement, cool morning sky
    rect(67,82,290,235,'#413e46'), rect(78,93,270,218,'#b4d2cc'),
    path('M78 93 H348 V171 Q280 155 226 179 T78 166 Z','#91b8bd'),
    path('M78 311 L78 262 Q130 219 187 237 Q250 208 348 254 V311 Z','#668b88'),
    path('M211 93 H220 V311 H211 Z','#e0c596'), path('M78 198 H348 V207 H78 Z','#e0c596'),
    path('M348 93 L403 111 V313 L348 311 Z','#8c6957'), path('M356 102 L396 116 V299 L356 300 Z','#b3c9bc'),
    // shelves, jars, folded clutter
    rect(590,112,290,12,'#765344'), rect(602,124,10,57,'#765344'),
    path('M626 112 V75 Q626 67 635 67 H657 Q666 67 666 75 V112 Z','#66817b'),
    path('M672 112 V85 Q672 79 679 79 H699 Q706 79 706 85 V112 Z','#c77c55'),
    ellipse(746,92,17,20,'#cfb37e'), rect(728,91,36,21,'#cfb37e'),
    path('M793 111 L815 74 L839 111 Z','#9c6d57'), path('M824 111 L846 84 L870 111 Z','#d1b582'),
    rect(46,351,168,13,'#936947'), rect(61,365,14,92,'#765344'), rect(190,365,14,92,'#765344'),
    path('M85 351 L104 321 H152 L169 351 Z','#bd8860'), path('M105 321 Q128 296 151 321 L147 328 H109 Z','#e2c99a'),
    // table and drawers
    path('M116 374 Q355 362 718 376 L737 402 H102 Z','#9d6847'),
    path('M112 395 H730 L696 540 H150 Z','#80543f'),
    rect(211,415,178,69,'#a87450'), rect(223,426,154,47,'#bd8b5e'), ellipse(300,451,4,4,'#60483e'),
    // warm pool of window light
    path('M104 311 L351 311 L589 379 L170 384 Z','#f5d69c',{opacity:.24}),
    // scattered tools and paper
    path('M174 359 L236 353 L249 364 L185 369 Z','#eadbbd'),
    path('M549 360 L576 347 L581 351 L557 366 Z','#527076'), ellipse(579,349,4,4,'#d4b578'),
    path('M474 354 L510 343 L517 346 L481 359 Z','#bf6d52'),
  ] }]),
  whale: asset([{ id:'body', shapes:[
    // sculpted folded whale, nose left, tail flukes right
    path('M-54 1 Q-42 -24 -8 -28 Q25 -31 46 -11 Q58 -1 61 10 Q44 8 35 18 Q26 28 15 23 L4 14 Q-20 27 -42 15 Q-53 10 -54 1 Z','#43889a'),
    path('M42 -13 Q57 -29 69 -31 Q65 -17 61 -6 Q72 -3 79 6 Q63 5 54 14 Z','#2f687c'),
    path('M-27 13 Q-12 21 3 12 L13 22 Q-2 31 -21 24 Z','#d5ba8e'),
    path('M-13 -23 Q2 -32 23 -24 L11 -17 Q-4 -14 -18 -17 Z','#78b2b5'),
    path('M-46 -1 Q-27 -12 -6 -11 Q17 -13 38 -3','#77b6b9',{fill:'none',stroke:'#b4d5c6',strokeWidth:1.6}),
    ellipse(-36,-4,2.1,2.1,'#243b4c'),
    // paper crease marks
    path('M-8 -22 L1 -7 L12 -19 M-20 18 L-11 5 L-1 18 M24 -17 L20 -5','#d0d5b9',{fill:'none',stroke:'#d0d5b9',strokeWidth:1.2,opacity:.8}),
    // unmistakable vermilion ribbon tied at tail
    path('M57 9 Q69 15 75 28 Q78 33 73 36 Q66 27 61 25 Q55 22 51 18 Z','#cf5148'),
    path('M60 17 Q78 14 84 19 Q76 21 69 26 Z','#e16b58'),
    path('M59 19 Q43 32 48 45 Q50 48 55 44 Q52 34 66 25 Z','#cf5148'),
    path('M60 19 Q69 19 75 21','#f2ad83',{fill:'none',stroke:'#f2ad83',strokeWidth:1.4}),
  ] }]),
  apprentice: asset([
    {id:'body',shapes:[path('M0 0 Q-38 15 -49 64 L-34 132 Q2 149 53 130 L47 61 Q31 15 0 0 Z','#3d5d60'),path('M-30 52 Q0 69 31 51 L26 84 Q0 99 -25 83 Z','#d29a68'),path('M-38 127 Q0 139 50 125 L64 188 H-57 Z','#334b51'),path('M-43 184 H-14 L-18 205 H-60 Z','#684a42'),path('M17 184 H50 L67 203 H13 Z','#684a42')]},
    {id:'head',shapes:[ellipse(0,0,48,54,'#d9a06e'),path('M-47 -12 Q-56 -56 -15 -63 Q26 -74 46 -40 L38 -25 Q13 -39 -9 -27 Q-26 -17 -47 -12 Z','#493d3a'),path('M-38 -28 Q-22 -63 15 -56 Q36 -52 43 -37 Q21 -43 -2 -32 Q-22 -20 -38 -28 Z','#665044'),ellipse(-17,5,3.8,5.3,'#283d42'),ellipse(17,5,3.8,5.3,'#283d42'),path('M-7 25 Q3 31 13 24','#844f48',{fill:'none',stroke:'#844f48',strokeWidth:2}),path('M-9 13 Q2 17 10 13','#b87b55',{fill:'none',stroke:'#b87b55',strokeWidth:1.5}),path('M-42 -11 Q-31 -25 -21 -28','#3a3434',{fill:'none',stroke:'#3a3434',strokeWidth:4})],transform:{x:0,y:-35}},
    {id:'arm',shapes:[path('M0 0 Q-25 5 -51 20 L-138 1 Q-149 -2 -157 8 L-162 17 Q-155 27 -143 25 L-48 53 Q-26 48 -4 33 Z','#d9a06e'),path('M-137 4 L-155 0 M-140 24 L-157 30','#bd8058',{fill:'none',stroke:'#bd8058',strokeWidth:2})],transform:{x:-22,y:50}},
    {id:'hand',shapes:[path('M0 0 Q-12 -7 -19 -15 Q-24 -20 -21 -23 Q-18 -26 -13 -21 L-4 -14 Q-12 -25 -8 -28 Q-4 -31 0 -25 L7 -16 Q2 -29 7 -30 Q12 -31 14 -23 L17 -13 Q18 -23 23 -21 Q27 -19 24 -10 L20 2 Q14 12 4 9 Z','#e1aa78'),path('M-13 -17 Q-7 -14 -2 -8 M0 -22 L7 -10 M13 -19 L15 -8','#bd8058',{fill:'none',stroke:'#bd8058',strokeWidth:1.5})],transform:{x:-88,y:18}},
    {id:'expression',parent:'head',shapes:[path('M-10 25 Q0 26 10 24','#844f48',{fill:'none',stroke:'#844f48',strokeWidth:2}),path('M-25 -5 Q-17 -9 -9 -6 M10 -6 Q18 -9 26 -5','#513c37',{fill:'none',stroke:'#513c37',strokeWidth:2.5})],drawings:{
      alarm:{shapes:[path('M-10 22 Q0 16 11 22','#844f48',{fill:'none',stroke:'#844f48',strokeWidth:2}),path('M-26 -12 Q-17 -17 -8 -13 M9 -13 Q18 -17 27 -12','#513c37',{fill:'none',stroke:'#513c37',strokeWidth:2.5})]},
      delight:{shapes:[path('M-13 22 Q0 36 14 21','#844f48',{fill:'none',stroke:'#844f48',strokeWidth:3}),path('M-25 0 Q-17 -5 -9 0 M10 0 Q18 -5 26 0','#513c37',{fill:'none',stroke:'#513c37',strokeWidth:2.5})]},
    }},
  ]),
  gust: asset([{id:'air',shapes:[
    path('M0 0 Q36 -7 82 -2 Q118 2 153 -11','#dce9d5',{fill:'none',stroke:'#edf0d6',strokeWidth:3,opacity:.9}),
    path('M22 18 Q70 9 111 18 Q137 23 170 8','#dce9d5',{fill:'none',stroke:'#dce9d5',strokeWidth:2,opacity:.72}),
    path('M55 -20 Q94 -25 126 -21','#dce9d5',{fill:'none',stroke:'#dce9d5',strokeWidth:1.5,opacity:.65}),
    path('M0 0 L-12 -7 L-10 4 Z','#edf0d6'), path('M22 18 L9 12 L11 24 Z','#dce9d5'),
  ]}]),
};

export function makeProject() {
  return {
    width:960,height:540,fps:24,duration:6,background:'#d7ad79',assets,
    events:{breeze:1.55, lift:1.8, snatch:3.34, settle:4.08, smile:4.45},
    actors:[
      {id:'room',asset:'room'},
      {id:'apprentice',asset:'apprentice',transform:{x:718,y:271},parts:{head:{x:0,y:-35}},tracks:{
        'parts.head.rotation':[{at:0,value:0},{at:'lift',value:-12,ease:'out'},{at:'snatch',value:8,ease:'out'},{at:'settle',value:0,ease:'smooth'},{at:'smile',value:-4,ease:'smooth'}],
        'parts.arm.rotation':[{at:0,value:0},{at:'breeze',value:0},{at:2.55,value:-9,ease:'in'},{at:'snatch',value:-2,ease:'out'},{at:'settle',value:1,ease:'smooth'},{at:5.1,value:0,ease:'smooth'}],
        'parts.arm.scaleX':[{at:0,value:.48},{at:'breeze',value:.48},{at:2.6,value:.92,ease:'in'},{at:'snatch',value:1,ease:'out'},{at:'settle',value:1},{at:5.3,value:.96,ease:'smooth'}],
        'parts.hand.x':[{at:0,value:-88},{at:'breeze',value:-88},{at:2.65,value:-168,ease:'in'},{at:'snatch',value:-184,ease:'out'},{at:'settle',value:-184},{at:5.3,value:-181,ease:'smooth'}],
        'parts.hand.y':[{at:0,value:18},{at:'breeze',value:18},{at:'snatch',value:68,ease:'out'},{at:'settle',value:68},{at:5.3,value:66,ease:'smooth'}],
        'parts.hand.rotation':[{at:0,value:0},{at:'snatch',value:-10,ease:'out'},{at:'settle',value:8,ease:'smooth'},{at:5.3,value:0,ease:'smooth'}],
      },performance:{poses:{calm:{'parts.expression.drawing':'default'},alarm:{'parts.expression.drawing':'alarm'},delight:{'parts.expression.drawing':'delight'}},beats:[{at:0,pose:'calm'},{at:'breeze',pose:'alarm'},{at:'settle',pose:'delight',ease:'out'}]}},
      {id:'whale',asset:'whale',path:[{at:0,x:424,y:350},{at:1.45,x:424,y:350},{at:2.32,x:292,y:233,ease:'in'},{at:'snatch',x:427,y:286,ease:'out'},{at:'settle',x:427,y:277,ease:'smooth'},{at:5.15,x:427,y:277,ease:'smooth'},{at:6,x:438,y:272}] ,tracks:{
        rotation:[{at:0,value:-2},{at:'breeze',value:-2},{at:2.32,value:-18,ease:'in'},{at:'snatch',value:9,ease:'out'},{at:'settle',value:3,ease:'smooth'},{at:5.15,value:3},{at:6,value:-1}]
      }},
      {id:'gust',asset:'gust',transform:{x:520,y:266},tracks:{opacity:[{at:0,value:0},{at:'breeze',value:0},{at:1.9,value:1},{at:2.75,value:.62},{at:3.4,value:0}] ,'x':[{at:0,value:600},{at:'breeze',value:600},{at:2.7,value:360},{at:3.5,value:230}] }},
    ],
    shots:[{id:'one',start:0,camera:{x:0,y:0,width:960}}],
  };
}
