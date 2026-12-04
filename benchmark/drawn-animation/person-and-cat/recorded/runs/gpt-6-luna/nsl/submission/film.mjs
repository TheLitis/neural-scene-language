const path = (d, fill, stroke = '#302e32', sw = 2) => ({ type: 'path', d, fill, stroke, strokeWidth: sw, strokeLinejoin: 'round', strokeLinecap: 'round' });
const line = (x1,y1,x2,y2,stroke='#74685e',strokeWidth=1,opacity=1) => ({type:'line',x1,y1,x2,y2,stroke,strokeWidth,opacity,strokeLinecap:'round'});
const rect = (x,y,width,height,fill,rx=0,stroke='none',strokeWidth=0) => ({type:'rect',x,y,width,height,rx,fill,stroke,strokeWidth});
const ell = (cx,cy,rx,ry,fill,stroke='none',strokeWidth=0) => ({type:'ellipse',cx,cy,rx,ry,fill,stroke,strokeWidth});

const shop = { layers: [
  {id:'facade',role:'paint',shapes:[rect(0,0,960,470,'#343c47'),rect(26,35,908,386,'#49505a'),path('M 0 58 L 960 35 L 960 70 L 0 91 Z','#28313b'),
    rect(38,92,245,324,'#2e343e',4,'#1c2730',4),path('M 48 110 L 272 103 L 272 309 L 48 316 Z','#344550','#1f2c34',3),
    rect(76,128,169,154,'#f6c889',2,'#d49c63',2),rect(84,137,153,137,'#f8d7a2'),
    path('M 84 273 Q 155 246 237 274 L 237 288 Q 157 265 84 290 Z','#f2bf80','none'),
    rect(303,102,246,315,'#26323c',2,'#202a33',4),rect(317,115,218,292,'#293b47'),rect(329,128,193,272,'#344a55'),
    path('M 329 128 L 522 128 L 522 400 L 329 400 Z','#394f59','none'),
    line(425,130,425,399,'#202f39',6),line(331,270,520,270,'#202f39',5),
    // a closed shop: a quiet hanging sign, latch and warm reflected glass
    path('M 591 121 Q 645 111 699 124 L 691 169 Q 645 181 598 166 Z','#b87754','#302d32',2),
    // a tiny painted flower mark on the hanging sign
    path('M 645 141 Q 638 136 642 132 Q 647 131 648 138 Q 650 130 655 133 Q 658 137 651 141 Q 659 141 657 146 Q 653 150 649 144 Q 647 152 642 148 Q 640 144 645 141 Z','#f0d7b4','none'),
    ell(649,141,2.2,2.2,'#bd765c'),path('M 649 145 Q 647 151 644 154 M 646 149 Q 640 146 639 150','#d7bd93','none',1.4),
    rect(540,249,8,7,'#c29a6d',2),ell(545,269,2,2,'#d6b68a'),
    // flower buckets visible through the window
    path('M 103 244 Q 149 250 206 244 L 198 277 L 113 277 Z','#7a7c74','#46565a',1.4),
    path('M 120 244 Q 113 210 133 187 M 140 245 Q 146 205 151 184 M 162 246 Q 172 208 186 194 M 183 246 Q 198 218 210 209','#557b6a','none',1),
    ell(132,187,8,7,'#d88978'),ell(151,183,8,8,'#e7bd77'),ell(186,193,9,7,'#d58488'),ell(210,209,8,7,'#e9c07d'),
    path('M 125 205 Q 111 194 108 202 Q 113 211 125 211 M 174 217 Q 190 204 194 212 Q 191 221 175 225','#6f9176','none',1),
    // striped canvas awning, scalloped edge
    path('M 14 67 L 565 45 L 600 111 Q 554 122 510 114 Q 468 129 423 116 Q 377 132 333 119 Q 288 135 242 123 Q 198 138 153 126 Q 104 140 64 128 Z','#d8c2a0','#302e32',3),
    ...Array.from({length:8},(_,i)=>path(`M ${20+i*69} 66 L ${58+i*69} 64 L ${103+i*63} 130 Q ${82+i*61} 137 ${63+i*56} 129 Z`,i%2?'#a95f53':'#e4d1ad','none')),
    line(13,66,566,44,'#302e32',4),line(19,72,562,50,'#f0dfc0',1.5,0.65),
    // lamp and hanging flowers under the awning
    path('M 713 89 Q 724 68 742 89 L 738 109 L 717 109 Z','#e0b76e','#463b35',2),ell(727,107,13,4,'#f2c676'),
    path('M 772 74 Q 786 90 778 112 M 789 73 Q 801 92 794 116 M 809 72 Q 821 90 816 109','#607a63','none',2),
    ell(779,111,7,5,'#c67479'),ell(794,116,7,5,'#e0b16b'),ell(816,109,7,5,'#c67479'),
  ]},
  {id:'lightpool',role:'effects',shapes:[{type:'path',d:'M 65 294 Q 157 260 252 293 L 270 431 L 25 438 Z',fill:'#ffcf8d',opacity:.12},
    {type:'path',d:'M 79 284 Q 155 261 238 286 L 248 436 L 55 436 Z',fill:'#ffd59a',opacity:.1}]},
  {id:'street',role:'paint',shapes:[rect(0,418,960,122,'#252f3a'),path('M 0 426 Q 170 411 332 430 Q 507 448 676 425 Q 814 409 960 429 L 960 540 L 0 540 Z','#303a45','none'),
    // paving seams
    path('M 0 477 Q 201 464 378 480 M 608 472 Q 798 452 960 468 M 206 540 Q 270 501 309 449 M 725 540 Q 699 500 670 443','#59616a','none',1.2),
    // broken reflections and puddle ribbons
    ell(149,476,91,13,'#52616a'),ell(149,474,67,5,'#bf986b'),ell(771,482,120,14,'#465661'),ell(772,479,82,5,'#b27d5c'),
    path('M 58 492 Q 126 486 191 493 M 679 493 Q 755 486 839 492 M 449 520 Q 493 514 536 521 M 871 452 Q 909 448 940 452','#a4a8a5','none',2),
    path('M 291 454 Q 332 450 370 455 M 552 464 Q 588 461 624 465 M 55 451 Q 74 447 95 450','#e2c29a','none',1.4),
    // rain beads on shop edge and a few fine residual drops
    ...Array.from({length:20},(_,i)=>ell(34+(i*83)%900,34+(i*47)%390,1.3,2.4,'#9fb5bd')),
  ]}
]};

const adult = {anchors:{wrist:{layer:'hand',x:13,y:2},palm:{layer:'hand',x:14,y:1},sole:{layer:'frontFoot',x:10,y:2}},layers:[
 {id:'farLeg',transform:{x:-7,y:0},shapes:[path('M -17 0 Q 3 -5 16 2 L 13 83 Q 7 96 -13 90 L -21 19 Z','#394751','#292c32',2)]},
 {id:'farShoe',parent:'farLeg',transform:{x:-12,y:83},shapes:[path('M -3 0 Q 9 5 20 1 L 25 15 Q 16 21 -10 17 L -15 12 Z','#76564b','#332e30',2)]},
 {id:'nearLeg',transform:{x:12,y:0},shapes:[path('M -16 0 Q 4 -5 16 3 L 19 81 Q 12 95 -12 90 L -20 17 Z','#52606a','#292c32',2)]},
 {id:'frontFoot',parent:'nearLeg',transform:{x:12,y:82},shapes:[path('M -6 0 Q 8 4 22 0 L 29 13 Q 22 20 -12 17 L -18 12 Z','#98715b','#302d30',2)]},
 {id:'body',transform:{x:0,y:0},shapes:[path('M -31 2 Q -39 -37 -26 -92 Q -18 -116 20 -113 Q 45 -101 41 -59 L 36 2 Q 8 17 -31 2 Z','#647987','#30333a',2.4),
   path('M -29 -92 Q 1 -104 37 -90 L 35 -77 Q 4 -88 -29 -77 Z','#8ea0a0','none'),
   path('M -20 -10 Q 3 -1 32 -9 L 31 1 Q 2 11 -22 1 Z','#435762','none'),
   // coat seam and pocket
   line(20,-99,12,-14,'#34454e',1.3,.8),path('M -24 -54 L -5 -52 L -7 -35 L -24 -37 Z','none','#34454e',1.3),
   line(-12,-92,-10,-79,'#d0b188',2)]},
 {id:'neck',parent:'body',transform:{x:3,y:-111},shapes:[path('M -10 -4 L 11 -3 L 13 11 Q 3 19 -12 10 Z','#b87959','#473a37',1.6)]},
 {id:'head',parent:'neck',transform:{x:0,y:-4},shapes:[path('M -23 -29 Q -26 -52 -7 -62 Q 14 -69 27 -51 Q 35 -36 24 -17 Q 15 -4 -4 -6 Q -21 -10 -23 -29 Z','#d4a47b','#453b38',2),
   path('M -22 -39 Q -22 -62 -5 -66 Q 16 -70 27 -52 Q 13 -59 5 -51 Q -4 -43 -22 -39 Z','#4b4545','none'),
   ell(-11,-31,2,2.6,'#332e31'),ell(13,-32,2,2.6,'#332e31'),path('M -1 -26 Q 2 -23 5 -26','#64413c','none',1.3),
   path('M 1 -23 Q 5 -18 10 -21','#7c4c43','none',1),
   path('M -19 -44 Q -10 -48 -4 -44 M 8 -45 Q 16 -48 21 -43','#423a3a','none',1.5),
   // rain-dark hair curl
   path('M -18 -53 Q -9 -68 4 -62 Q 10 -60 8 -54 Q 2 -60 -3 -54 Q -9 -48 -18 -53 Z','#37383c','none') ]},
 {id:'upperArm',parent:'body',transform:{x:28,y:-91},shapes:[path('M -4 -5 Q 11 -12 20 -4 L 32 40 Q 29 53 16 53 L 2 17 Z','#647987','#30333a',2),path('M 3 6 Q 11 3 18 2','#90a2a3','none',2)]},
 {id:'forearm',parent:'upperArm',transform:{x:22,y:45},shapes:[path('M -4 -2 Q 10 -8 19 -2 L 28 40 Q 25 52 13 51 L 1 36 Z','#647987','#30333a',2),path('M 2 4 Q 10 2 17 1','#90a2a3','none',1.6)]},
 {id:'hand',parent:'forearm',transform:{x:24,y:43},shapes:[path('M 0 3 Q 5 -2 9 1 L 17 -1 Q 21 0 19 4 Q 23 3 24 6 Q 24 9 19 10 Q 23 11 21 14 Q 18 17 12 14 L 5 13 Q 0 11 -2 8 Z','#d4a47b','#453b38',1.7),
   line(7,6,16,5,'#9c6d54',.9),line(8,10,16,10,'#9c6d54',.8)]},
 {id:'armLines',shapes:[line(303,65,317,77,'#30333a',1.4,.7)]}
]};

const cat={anchors:{cheek:{layer:'head',x:21,y:-13},nose:{layer:'head',x:36,y:-12},paw:{layer:'frontPaw',x:7,y:1}},layers:[
 {id:'tail',shapes:[path('M -38 -24 Q -68 -50 -83 -34 Q -91 -23 -77 -14 Q -68 -10 -62 -18 Q -70 -15 -73 -22 Q -77 -28 -71 -31 Q -58 -37 -42 -14 Z','#b4784f','#342e2d',2)]},
 {id:'body',shapes:[path('M -50 -36 Q -41 -54 -14 -48 Q 9 -49 27 -38 Q 40 -27 35 -12 Q 31 0 10 1 L -38 0 Q -54 -10 -50 -36 Z','#b4784f','#342e2d',2),
   path('M -27 -42 Q -8 -49 13 -40 Q 27 -32 25 -20 Q 5 -26 -14 -21 Q -30 -17 -45 -23 Z','#cc9567','none'),
   path('M -32 -8 Q -4 -15 24 -8 L 15 -1 L -28 0 Z','#e0c3a0','none'),
   // tabby sweeps
   path('M -34 -40 Q -26 -37 -25 -28 Q -31 -30 -37 -30 Z M -14 -43 Q -6 -37 -8 -30 Q -15 -33 -20 -33 Z M 8 -40 Q 16 -35 15 -29 Q 8 -32 3 -33 Z','#674c3d','none',1)]},
 {id:'neck',transform:{x:23,y:-10},shapes:[path('M -9 -8 Q 7 -20 18 -10 L 15 8 Q 4 14 -9 5 Z','#c18b5f','#342e2d',1.5)]},
 {id:'head',parent:'neck',transform:{x:14,y:-14},shapes:[path('M -17 -23 L -20 -39 Q -20 -43 -15 -39 L -8 -33 Q 4 -39 14 -32 L 25 -39 Q 28 -41 27 -35 L 24 -22 Q 35 -13 30 -1 Q 23 10 6 8 Q -9 9 -19 -1 Q -27 -13 -17 -23 Z','#d3a06f','#342e2d',1.8),
   path('M -19 -4 Q -8 -16 4 -8 Q 14 -1 28 -7 Q 24 6 7 8 Q -10 8 -19 -4 Z','#eee0c7','none'),
   path('M -14 -25 Q -7 -31 0 -25 Q -7 -21 -14 -25 M 10 -25 Q 17 -31 23 -24 Q 17 -21 10 -25','#6b4c3b','none'),
   ell(-6,-19,1.8,2.1,'#282a2b'),ell(16,-19,1.8,2.1,'#282a2b'),path('M 5 -13 Q 7 -16 10 -13 L 8 -10 Z','#754744','none'),
   path('M 8 -10 Q 7 -5 3 -5 M 8 -10 Q 11 -5 15 -6','#5b4540','none',1.2),
   line(-12,-7,-24,-10,'#6b5448',.8),line(-11,-4,-25,-3,'#6b5448',.8),line(20,-8,31,-12,'#6b5448',.8),line(20,-5,32,-5,'#6b5448',.8)]},
 {id:'hindLeg',transform:{x:-30,y:-12},shapes:[path('M -9 -3 Q 0 -9 9 -2 L 8 16 Q 9 22 18 23 Q 21 27 16 29 L -4 28 Q -9 24 -8 18 Z','#b4784f','#342e2d',1.6)]},
 {id:'rearPaw',transform:{x:-36,y:13},shapes:[path('M -3 0 Q 7 -3 13 1 L 16 6 Q 11 10 -5 8 L -8 4 Z','#d8ad83','#342e2d',1.2)]},
 {id:'frontLeg',transform:{x:20,y:-14},shapes:[path('M -7 -5 Q 3 -10 9 -3 L 8 18 Q 8 24 18 25 Q 21 29 14 30 L -4 28 Q -9 24 -8 16 Z','#b4784f','#342e2d',1.6)]},
 {id:'frontPaw',transform:{x:16,y:15},shapes:[path('M -4 0 Q 5 -3 13 1 L 17 6 Q 12 10 -7 8 L -9 4 Z','#d8ad83','#342e2d',1.2)]},
 {id:'farLeg',transform:{x:-9,y:-14},shapes:[path('M -5 -4 Q 4 -8 9 -2 L 8 18 L -5 22 L -8 16 Z','#a96d46','#342e2d',1.3)]},
 {id:'farPaw',transform:{x:-8,y:15},shapes:[path('M -5 0 Q 3 -2 10 2 L 13 7 L -7 8 L -9 4 Z','#c79a70','#342e2d',1.1)]},
 {id:'otherLeg',transform:{x:39,y:-13},shapes:[path('M -5 -4 Q 4 -8 9 -2 L 8 17 L -5 20 L -7 15 Z','#a96d46','#342e2d',1.3)]},
 {id:'otherPaw',transform:{x:39,y:15},shapes:[path('M -5 0 Q 3 -2 10 2 L 13 7 L -7 8 L -9 4 Z','#c79a70','#342e2d',1.1)]}
]};

export function makeProject(){return {
 width:960,height:540,fps:24,duration:6,background:'#252f3a',
 palette:{warm:'#f4c783',wet:'#66818a',ink:'#302e32',coat:'#647987'},
 assets:{shop,adult,cat},
 actors:[
  {id:'shop',asset:'shop'},
  {id:'cat',asset:'cat',transform:{x:602,y:421},tracks:{
    x:[{at:0,value:602},{at:1.45,value:602,ease:'hold'},{at:1.75,value:602,ease:'hold'},{at:2.1,value:565,ease:'out'},{at:2.4,value:561,ease:'hold'},{at:2.65,value:561,ease:'hold'},{at:3.0,value:458,ease:'out'},{at:3.3,value:458,ease:'hold'},{at:3.45,value:458,ease:'hold'},{at:3.8,value:445,ease:'out'},{at:4.15,value:427,ease:'smooth'},{at:4.8,value:427,ease:'hold'},{at:6,value:427}],
    y:[{at:0,value:421},{at:1.5,value:421,ease:'hold'},{at:2.5,value:421},{at:3.1,value:421},{at:4.1,value:420},{at:6,value:420}],
    'parts.head.rotation':[{at:0,value:-6},{at:1.0,value:-13,ease:'smooth'},{at:1.5,value:-13},{at:2.2,value:-4,ease:'out'},{at:2.7,value:0},{at:3.3,value:-1},{at:4.1,value:-14,ease:'smooth'},{at:4.3,value:-5,ease:'out'},{at:4.55,value:5,ease:'smooth'},{at:4.8,value:0,ease:'out'},{at:5.35,value:0},{at:5.5,value:-2},{at:6,value:0}],
    'parts.tail.rotation':[{at:0,value:5},{at:1.2,value:18},{at:1.7,value:7},{at:2.4,value:-6},{at:3.1,value:-3},{at:4.2,value:8},{at:5.25,value:13},{at:5.8,value:28,ease:'smooth'},{at:6,value:25}],
    'parts.frontLeg.rotation':[{at:0,value:0},{at:1.7,value:0},{at:1.9,value:-10},{at:2.1,value:5},{at:2.4,value:0},{at:2.65,value:0},{at:2.8,value:-10},{at:3.0,value:5},{at:3.3,value:0},{at:3.65,value:-8},{at:3.9,value:3},{at:4.2,value:0},{at:6,value:0}],
    'parts.hindLeg.rotation':[{at:0,value:0},{at:1.7,value:0},{at:1.9,value:8},{at:2.1,value:-3},{at:2.4,value:0},{at:2.65,value:0},{at:2.8,value:7},{at:3.0,value:-3},{at:3.3,value:0},{at:3.65,value:6},{at:3.9,value:-3},{at:4.2,value:0},{at:6,value:0}]
  }},
  {id:'person',asset:'adult',transform:{x:380,y:355},tracks:{
    'parts.body.y':[{at:0,value:0},{at:1.55,value:0,ease:'hold'},{at:2.35,value:45,ease:'smooth'},{at:3.1,value:70,ease:'out'},{at:4.8,value:70,ease:'hold'},{at:5.25,value:66,ease:'smooth'},{at:6,value:66}],
    'parts.body.rotation':[{at:0,value:0},{at:1.6,value:0},{at:2.7,value:3,ease:'out'},{at:3.2,value:6},{at:4.8,value:6},{at:5.3,value:4},{at:6,value:4}],
    'parts.head.rotation':[{at:0,value:0},{at:.9,value:9,ease:'out'},{at:1.4,value:12,ease:'smooth'},{at:2.4,value:14},{at:3.4,value:9},{at:5,value:5},{at:6,value:4}],
    'parts.nearLeg.rotation':[{at:0,value:0},{at:1.8,value:0},{at:2.8,value:20,ease:'smooth'},{at:3.4,value:29},{at:4.8,value:29},{at:5.2,value:25},{at:6,value:25}],
    'parts.farLeg.rotation':[{at:0,value:0},{at:2,value:0},{at:3.2,value:-22},{at:4.8,value:-22},{at:5.2,value:-18},{at:6,value:-18}],
    'parts.upperArm.rotation':[{at:0,value:0},{at:1.55,value:0},{at:2.35,value:29,ease:'smooth'},{at:3.15,value:41,ease:'out'},{at:4.8,value:41},{at:5.2,value:38},{at:6,value:38}],
    'parts.forearm.rotation':[{at:0,value:0},{at:1.5,value:0},{at:2.3,value:-48,ease:'smooth'},{at:3.1,value:-61,ease:'out'},{at:4.8,value:-61},{at:5.2,value:-57},{at:6,value:-57}]
  },performance:{poses:{neutral:{'parts.head.rotation':0},notice:{'parts.head.rotation':12},soft:{'parts.head.rotation':5}},beats:[{at:0,pose:'neutral'},{at:1.35,pose:'notice',ease:'out'},{at:4.8,pose:'soft',ease:'smooth'}]}},
 ],
 events:{notices:1.2,offer:2.25,hesitate:3.0,rub:4.1,settle:5.15},
 shots:[{id:'oneTake',start:0,camera:{x:0,y:0,width:960}}],
 points:{windowGlowPoint:{x:164,y:205}},
 contacts:[{id:'offeredPalm',actor:'person',anchor:'wrist',chain:['upperArm','forearm'],to:'cat.cheek',start:4.0,end:5.15,approach:.1,release:.3,bend:1}],
 visibility:[
  {id:'offeredHand',target:'person.wrist',start:2.9,end:4.8,margin:20,radius:5,minOpacity:.8},
  {id:'catCheek',target:'cat.cheek',start:4.0,end:4.8,margin:20,radius:5,minOpacity:.8}
 ],
 lighting:{sources:[{id:'windowGlow',position:'windowGlowPoint',color:'#ffc879',radius:300,intensity:.7}],receivers:[
  {actor:'person',layer:'head',strength:.52},{actor:'person',layer:'body',strength:.23},
  {actor:'cat',layer:'body',strength:.28},{actor:'cat',layer:'head',strength:.4}
 ]}
};}
