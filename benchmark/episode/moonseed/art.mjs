const P = (d,fill,more={}) => ({type:'path',d,fill,...more});
const E = (cx,cy,rx,ry,fill,more={}) => ({type:'ellipse',cx,cy,rx,ry,fill,...more});
const C = (cx,cy,r,fill,more={}) => ({type:'circle',cx,cy,r,fill,...more});
const R = (x,y,width,height,fill,more={}) => ({type:'rect',x,y,width,height,fill,...more});
const S = (d,stroke,strokeWidth=1,opacity=1) => P(d,'none',{stroke,strokeWidth,strokeOpacity:opacity,strokeLinecap:'round',strokeLinejoin:'round'});
const L = (id,shapes,more={}) => ({id,shapes,...more});
const stops = colors => colors.map(([offset,color,opacity])=>({offset,color,...(opacity===undefined?{}:{opacity})}));
const gradient = (colors,x2='0%',y2='100%') => ({type:'linear',x1:'0%',y1:'0%',x2,y2,stops:stops(colors)});
const radial = colors => ({type:'radial',cx:'50%',cy:'50%',r:'50%',stops:stops(colors)});
const set = (kind,seed,count,x,y,width,height,colors,size,opacity,angle) => ({
  kind,seed,count,bounds:{x,y,width,height},colors,size,opacity,...(angle===undefined?{}:{angle})
});
const clip = d => ({type:'path',d});
function scatter(seed,count,make){
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return Array.from({length:count},(_,i)=>make(next,i));
}

const arch='M-95 600Q-82 186 40 95Q252 -61 679 2Q1124 58 1382 323L1440 600Z';
const floor='M-180 578L58 572 202 585 310 579 447 583 548 574 646 586 726 579 814 585 1011 575 1236 585 1440 566V870H-180Z';
const wallPalette=['#bfc9bf','#4b8c81','#142c44','#879a9d'];
const tree = (x,y,s,color) => {
  const d=(a,b)=>[x+a*s,y+b*s].join(' ');
  return [
    P('M'+d(-17,199)+'Q'+d(-3,98)+' '+d(-33,-9)+'Q'+d(-1,34)+' '+d(7,70)+'Q'+d(40,18)+' '+d(90,11)+'Q'+d(53,38)+' '+d(22,87)+'Q'+d(11,134)+' '+d(14,202)+'Z',color),
    ...scatter(x+500,14,(r,i)=>{
      const left=i%2===0, shift=left?-1:1, ex=shift*(35+r()*96),ey=-30+r()*134;
      return S('M'+d(0,65+i*4)+'Q'+d(ex*.44,ey+45)+' '+d(ex,ey),color,1.4+r()*2.9,.65);
    })
  ];
};
const windowBraces = [
  'M43 587Q35 240 147 47','M275 580Q275 238 349 3','M500 580Q506 181 548 0',
  'M723 583Q721 193 737 14','M953 580Q955 216 919 61','M1183 581Q1176 302 1092 134',
  'M-42 321Q305 252 671 285Q1093 310 1354 410','M-33 481Q367 410 765 442T1393 529',
];
const floorSlabs = [
  'M65 589L184 606 252 597 423 602 359 637 230 653 28 633Z',
  'M434 603L599 590 685 600 769 599 671 645 515 653 381 636Z',
  'M787 598L1002 589 1116 595 1170 610 1088 656 904 652 690 645Z',
  'M-94 653L28 640 230 660 170 727 -21 743 -115 705Z',
  'M242 660L371 644 508 660 669 655 581 723 430 753 185 726Z',
  'M688 654L904 662 1074 666 1033 728 784 761 602 726Z',
  'M1093 667L1184 620 1361 629 1470 685 1327 744 1058 727Z',
];
const vines = (d,seed,origin,side) => [
  S(d,'#101e2d',10,.9),S(d,'#4e8780',2,.52),
  ...scatter(seed,26,(r,i)=>{
    const y=origin+i*15+r()*19,x=side===1?10+y*.24+r()*10:1228-y*.16+r()*35;
    const dx=(i%2===0?1:-1)*(12+r()*37),dy=-19-r()*14;
    return P('M'+x+' '+y+'q'+(dx*.45)+' '+(dy*.94)+' '+dx+' '+dy+'q'+(-dx*.12)+' '+(-dy*.64)+' '+(-dx)+' '+(-dy)+'Z',
      ['#182c39','#233f47','#31555a','#466b64'][i%4]);
  })
];
export const greenhouse = {
  paints:{
    sky:gradient([[0,'#1b2440'],[.47,'#355c6c'],[1,'#629088']]),
    glass:gradient([[0,'#749e98',.23],[.5,'#132f44',.07],[1,'#0e2939',.61]],'64%','100%'),
    floor:gradient([[0,'#40535c'],[.25,'#253b49'],[1,'#101929']]),
    sill:gradient([[0,'#76948e'],[.19,'#4c6d6c'],[1,'#263947']]),
    mist:radial([[0,'#94b2a1',.47],[1,'#608c86',0]]),
  },
  layers:[
    L('night',[R(-180,-200,1740,1080,'#131d32'),P(arch,'@sky'),E(737,282,680,345,'@mist')]),
    L('outside',[
      P('M-100 320Q50 241 194 316Q281 210 414 290Q517 245 654 326Q826 210 965 312Q1104 278 1380 337V598H-100Z','#2e4f60',{fillOpacity:.49}),
      ...tree(131,315,1.36,'#233c52'),...tree(370,291,.84,'#335465'),
      ...tree(65,332,1.33,'#223b50'),...tree(1055,268,1.45,'#294a59'),...tree(1263,327,1.09,'#274958'),
      ...scatter(414,53,(r)=>{const x=-20+r()*1360,y=245+r()*280,w=35+r()*210;
        return S('M'+x+' '+y+'q'+w*.53+' -24 '+w+' -11','#aac0b2',.4+r()*1.8,.06+r()*.13);
      }),
    ],{clip:clip(arch),details:[set('grain',984,2100,-30,-15,1375,620,wallPalette,[.4,2.1],[.08,.29])]}),
    L('glazing',[
      P(arch,'@glass'),P('M146 56Q169 187 101 331L168 322Q205 145 197 38Z','#9bb9ae',{fillOpacity:.14}),
      P('M513 4Q534 157 504 280L528 282Q565 117 554 4Z','#87adab',{fillOpacity:.23}),
      P('M776 20L844 36 947 308 929 305Z','#b2cbc0',{fillOpacity:.11}),
      P('M961 320L1020 328 1158 499 1134 495Z','#adc2ac',{fillOpacity:.07}),
      ...scatter(91,70,(r)=>{
        const x=25+r()*1270,y=10+r()*560,length=12+r()*69;
        return S('M'+x+' '+y+'q-2 '+length*.48+' -8 '+length,'#bad0c5',.5+r()*1.75,.11+r()*.2);
      }),
    ],{clip:clip(arch)}),
    L('framework',[
      S(arch,'#101d2e',31),S(arch,'#55746f',5,.82),
      ...windowBraces.flatMap(d=>[S(d,'#14283b',16),S(d,'#253f4d',10),S(d,'#85a19a',2.4,.63)]),
      P('M263 321l19-15 17 2 15 18-21-5-8 9-9-10-10 12Z','#596e71'),
      P('M956 302l-37-58 78-14 40 71-45-24-11 20-12-9Z','#293e53'),
      S('M922 247l30 19-16 21 41-15 15 6 24 36M950 258l5-25 16-8m3 55 18 42 17 8m-1-40 23-8','#8caea8',1.65,.78),
      ...[43,275,500,723,953,1183].flatMap((x,i)=>[C(x+2,468+i*2,5,'#182937'),C(x+1,466+i*2,2.5,'#78948e')]),
      S('M894 43Q904 83 884 178m89-73-9 68','#253d4d',3,.85),
    ]),
    L('bench',[
      P('M-170 530Q186 502 444 518Q708 536 1013 509Q1280 513 1440 533V588H-170Z','#1b2e3e'),
      P('M-170 532Q218 515 458 528T1020 519Q1330 517 1460 541L1447 551Q1321 535 1028 536Q759 556 471 545T-170 550Z','@sill'),
      S('M-170 548Q215 528 472 545T1028 536Q1321 535 1447 551','#648885',2,.6),
      P('M874 534h9v50h-14zm-466 11h10l10 53h-11zm-245 3h10v45h-10z','#142737'),
      ...scatter(97,38,(r)=>{const x=r()*1350,y=530+r()*28;return S('M'+x+' '+y+'l'+(5+r()*26)+' 0','#759594',1+r(),.17+r()*.25);}),
    ]),
    L('stone',[
      P(floor,'@floor'),
      ...floorSlabs.flatMap((d,i)=>[P(d,['#415a60','#536970','#40585e','#334b55','#3a505b','#384f59','#2d4352'][i],{fillOpacity:.75}),S(d,'#97a49c',1.1,.42)]),
      P('M278 620Q451 593 599 617Q727 609 815 630Q689 655 562 645Q448 657 330 646Z','#92aca5',{fillOpacity:.15}),
      P('M597 631Q726 611 855 622L979 618 1027 626Q942 647 804 641Q688 646 597 641Z','#90b7af',{fillOpacity:.15}),
      ...scatter(303,148,(r,i)=>{
        const x=-40+r()*1380,y=586+r()**1.5*156,w=2+r()**2*99;
        return S('M'+x+' '+y+'q'+w*.48+' '+(r()*3-1.6)+' '+w+' .3',['#99bab1','#8ca6a3','#182735','#5e7882'][i%4],.4+r()*1.15,.09+r()*.38);
      }),
      S('M588 594l21 6 17 0 11 8 20-2m128-7-28 4-6 7-22 8-29-2m403 43-59 13-27-8-28 11','#172934',2.0,.76),
    ],{clip:clip(floor),details:[set('stipple',985,2100,-35,575,1370,190,['#b1b8a5','#182c37','#678786'],[.47,1.9],[.08,.33])]}),
    L('edges',[
      ...vines('M-44 25Q141 201 97 279Q54 377 111 458',11,45,1),
      ...vines('M1321 18Q1184 192 1190 268Q1243 390 1129 485',95,134,-1),
      P('M-84 687Q28 659 127 738L154 774H-100ZM1468 643Q1261 641 1143 764H1468Z','#111c2c'),
    ]),
  ],
};

export const stormLight = {
  paints:{light:radial([[0,'#c7e4dc',.83],[1,'#a8c7c9',0]])},
  layers:[L('flash',[E(823,220,675,385,'@light')])],
};
export const rain = (seed,count,shade,opacity,span,thickness,fall) => ({
  layers:[L('streaks',scatter(seed,count,(r)=>{
    const x=-370+r()*2140,y=r()*fall,length=12+r()*span;
    const weight=thickness*(.4+r()),alpha=opacity*(.48+r()*.52);
    return Array.from({length:13},(_,i)=>{
      const shift=(i-2)*fall;
      return S('M'+(x-shift*.38)+' '+(y+shift)+'l'+(-length*.38)+' '+length,shade,weight,alpha);
    });
  }).flat())],
});
export const squall = {
  layers:[L('ribbons',scatter(143,27,(r,i)=>{
    const x=250+r()*690,y=354+r()*316,w=40+r()*230;
    return S('M'+x+' '+y+'q'+(w*.46)+' '+(-27+r()*15)+' '+w+' '+(-22+r()*26),
      ['#b2d1c6','#76b1b1','#c4d2bf'][i%3],.65+r()*3,.23+r()*.26);
  }))],
};

const shell='M-98-55Q-113-99-79-133Q-39-161 15-137Q39-120 39-84L17-47Q-25-25-68-38Z';
const ink='#152936',dark='#203844',mid='#4b7773',rim='#a0b0a1',copper='#bb8054';
const leg = (id,x,y,more={}) => L(id,[
  S('M0 0L-10 21 12 39 2 62 20 64',ink,12),
  S('M0 0L-10 21 12 39 2 62 20 64',mid,6),
  S('M-8 23l17 14M3 61l16 1',rim,1.7,.74),
  C(-9,21,5,ink),C(-9,20,2.3,copper),C(12,39,4,ink),C(12,38,1.9,rim),
],{transform:{x,y},...more});
const pincers = (warm) => {
  const metal=warm?'#7a907d':'#3e5b61';
  return [
    S('M0 0Q15-9 22-24L51-15 68 1',ink,13),
    S('M0 0Q15-9 22-24L51-15 68 1',metal,7),
    S('M23-26l27 9',rim,1.5,.7),C(22,-24,8,ink),C(22,-24,4,warm?copper:metal),
    P('M63-3Q79-8 87-2L92 7 87 12 80 6 69 8 72 14 82 15 84 19Q71 24 64 16Q57 10 63-3Z',ink),
    P('M65-1Q80-6 86 0L89 6 86 7 81 2 67 5 66 11 75 17 81 17Q76 21 67 15Z',metal),
    S('M71 0q8-2 14 1',rim,1.5,.84),
  ];
};
export const gardener = {
  paints:{
    shell:gradient([[0,'#9fb692'],[.19,'#698e79'],[.54,'#436f68'],[1,'#273949']],'42%','100%'),
    visor:gradient([[0,'#94b6a4'],[.36,'#5e8a7f'],[1,'#2b4d57']],'58%','100%'),
    lens:radial([[0,'#a9d2be'],[.49,'#7bb4a8'],[.83,'#417586'],[1,'#223c50']]),
    bright:radial([[0,'#fff4ba'],[.48,'#ffd476'],[1,'#bd794f']]),
  },
  anchors:{toe:{layer:'footF',x:13,y:65},grasp:{layer:'arm',x:80,y:8},eye:{layer:'head',x:37,y:-10}},
  layers:[
    L('shadow',[E(-13,-1,103,10,'#15202c',{fillOpacity:.53}),E(-19,0,66,4,'#0c1827',{fillOpacity:.69})]),
    leg('footB',-64,-64),
    leg('footM',-27,-64),
    leg('footF',9,-65),
    L('farArm',pincers(false),{transform:{x:12,y:-64,rotation:35},parent:'body'}),
    L('body',[
      E(-26,-73,68,35,ink),E(-27,-72,62,29,'#3b5f62'),
      S('M-60-61q35 13 61 2m-65-12q29 8 61-1',rim,2,.56),
    ]),
    L('shell',[
      P(shell,ink,{stroke:ink,strokeWidth:6}),P(shell,'@shell'),
      P('M-93-92Q-79-138-13-140Q-11-129-25-127Q-63-129-88-85Z','#dae2b2',{fillOpacity:.42}),
      P('M-79-59Q-56-70-33-97Q-12-122 5-138Q6-114-16-85Q-34-60-67-49Z','#bfd0a1',{fillOpacity:.22}),
      S('M-77-47Q-34-62-17-97Q-7-117 12-135','#1e3943',4),
      S('M-73-46Q-31-60-15-94Q-2-117 14-132','#b8c7a6',1.5,.72),
      S('M-97-89Q-98-118-74-131M-62-135q28-12 52-6',rim,2.2,.84),
      S('M-64-109l14-10m-9 17 17-11m-2 18 12-10',ink,2.5,.71),
      ...[-80,-55,-33].map((x,i)=>C(x,-64+i*6,2.8,'#bdbda2')),
    ],{parent:'body',clip:clip(shell),details:[set('grain',240,800,-105,-145,147,114,['#b9d1ad','#283e48','#daceab','#975e47'],[.35,1.55],[.13,.53])]}),
    L('head',[
      P('M-19-2Q-22-29 6-37Q34-45 54-22Q62-11 60 8Q57 28 37 31L8 27Q-13 22-19-2Z',ink,{stroke:ink,strokeWidth:4}),
      P('M-17-3Q-17-29 8-34Q35-40 53-20Q65-3 54 18Q40 30 14 26Q-11 20-17-3Z','@visor'),
      S('M-14-17Q-1-33 15-32m38 12 5 9',rim,2,.87),
      C(-10,6,9,ink),C(-10,6,5,copper),C(-10,6,2,ink),
      E(35,-7,22,22,ink),E(35,-7,17,17,'@lens'),S('M20-12q3-10 14-12',rim,2,.78),
      S('M31 19q8 4 16-3',ink,2.1,.8),S('M30 21q8 3 16-3','#a7b3a0',1,.67),
    ],{parent:'body',transform:{x:17,y:-91}}),
    L('iris',[C(1,-1,9,'#173341'),C(3,-3,4,'#98cbbb'),C(5,-6,2.2,'#d7e3cb')],{parent:'head',transform:{x:37,y:-6}}),
    L('eyeLight',[E(36,-8,12,11,'@bright',{fillOpacity:.68})],{parent:'head',transform:{opacity:0}}),
    L('lids',[P('M16-8Q18-31 35-30Q54-30 55-8Q36-1 16-8Z','@visor'),S('M17-8Q36-2 54-8',ink,1.5)],{parent:'head',transform:{opacity:0}}),
    L('tallAntenna',[
      S('M0 0Q-16-19-3-45Q3-53 11-56',ink,7),S('M0-2Q-13-22-3-43Q3-53 11-56','#779a8d',2.6),
      C(12,-56,6,ink),C(12,-57,3,copper),
    ],{parent:'head',transform:{x:4,y:-32}}),
    L('shortAntenna',[
      S('M0 0Q4-20 23-28',ink,6),S('M1-2Q7-20 23-28','#779a8d',2.3),
      C(24,-28,5,ink),C(25,-29,2.4,rim),
    ],{parent:'head',transform:{x:29,y:-31}}),
    L('arm',pincers(true),{parent:'body',transform:{x:4,y:-63,rotation:36}}),
  ],
};

const terracotta='M-79-114L-62-17Q-55-1 0 0Q55-1 62-17L79-114Q68-132 0-132Q-68-132-79-114Z';
export const planter = {
  paints:{
    clay:gradient([[0,'#a4866c'],[.3,'#856754'],[.58,'#614c49'],[1,'#372f40']],'64%','100%'),
    lip:gradient([[0,'#a69579'],[.43,'#99836c'],[1,'#5a4949']],'80%','100%'),
    soil:gradient([[0,'#362f38'],[.75,'#252531'],[1,'#554e48']]),
  },
  layers:[
    L('shadow',[E(0,-2,110,15,'#15212d',{fillOpacity:.65})]),
    L('clay',[
      P(terracotta,'@clay',{stroke:'#292a39',strokeWidth:5}),
      S('M-61-102l13 73q4 13 24 16M-44-101l9 54M53-103l-12 72M61-97l-8 58','#c7a282',3,.34),
      S('M-68-85Q-38-64 4-70T71-86M-61-54Q3-28 65-58M-55-26Q-13-10 48-27','#d6ae88',1.8,.44),
      S('M37-116l-12 27 9 10-16 19 6 14-18 25 7 20m11-45 21 7 9-4m-21-36 19-8 18 4','#262634',4.4,.94),
      S('M38-113l-10 24 9 11-15 18 5 14-17 26 6 19m12-42 17 7 9-3','#ddad81',1.35,.8),
    ],{clip:clip(terracotta),details:[set('grain',990,1100,-80,-132,160,133,['#edbd8b','#422f3c','#c09675','#352a37'],[.42,1.95],[.10,.5])]}),
    L('lip',[
      P('M-86-115Q-85-137 0-139Q83-138 87-116L82-103Q6-80-82-103Z','@lip',{stroke:'#292936',strokeWidth:3.5}),
      E(0,-117,80,17,'#b8a288'),E(0,-115,73,13,'@soil'),
      S('M-80-113Q-7-85 76-110','#ddbd94',2.1,.61),
      ...scatter(12,33,r=>{const x=r()*124-62,y=-120+(r()-.5)*12;
        return E(x,y,.5+r()*2.4,.35+r()*1.2,['#7d6a57','#514343','#bd9b70'][Math.floor(r()*3)],{fillOpacity:.49});
      }),
    ]),
  ],
};

export const seed = {
  paints:{aura:radial([[0,'#ffe8a3',.49],[.43,'#ffc554',.27],[1,'#ffc35a',0]]),skin:gradient([[0,'#fff5b8'],[.38,'#ffd778'],[1,'#ce7c40']],'88%','100%')},
  anchors:{point:{layer:'kernel',x:0,y:0}},
  layers:[
    L('aura',[E(0,0,36,32,'@aura')]),
    L('kernel',[
      P('M-9 4Q-9-4 5-11Q13-13 10-3Q7 7-3 8Q-8 8-9 4Z','@skin',{stroke:'#f9ba63',strokeWidth:.9}),
      S('M-5 5Q-2-1 8-8','#fff3b7',1.2,.94),C(-2,-3,1.25,'#ffffe4'),
    ]),
  ],
};

const petal='M0 6C-13-1-25-18-28-39C-31-67-13-91 0-103C15-91 32-68 29-40C27-17 13 1 0 6Z';
const petalShapes = hue => [
  P(petal,hue,{stroke:'#fff0af',strokeWidth:1.55,strokeOpacity:.85}),
  P('M0 0C-17-19-26-52-12-74Q-5-85 0-98C-7-60-3-24 0 0Z','#fff2ab',{fillOpacity:.37}),
  S('M0-2Q-8-37 0-98M-3-8Q-14-31-17-53M4-10Q17-33 16-53','#fff1ad',1.1,.62),
  ...scatter(87,23,(r)=>E((r()-.5)*33,-21-r()*47,.5+r()*.85,.6+r()*1.8,'#fff5bf',{fillOpacity:.21+r()*.42})),
];
export const sunflower = {
  paints:{
    halo:radial([[0,'#ffe5a0',.83],[.3,'#ffd477',.43],[.67,'#efac51',.18],[1,'#e1a054',0]]),
    sun:radial([[0,'#fffce7'],[.24,'#fff5b6'],[.67,'#ffd378'],[1,'#e69b4a']]),
    petal:gradient([[0,'#fff8bc'],[.31,'#ffde84'],[.7,'#fdb855'],[1,'#ce7941']],'31%','100%'),
    backPetal:gradient([[0,'#ffe4a0'],[.55,'#eeb363'],[1,'#a85e3f']],'78%','100%'),
  },
  layers:[
    L('stem',[
      S('M-2 1Q-19-57 0-101Q13-138 0-188','#8c693f',12),
      S('M-2 1Q-19-57 0-101Q13-138 0-188','#ecd18a',5.7),
      S('M-4-2Q-18-51-1-90Q10-127 0-184','#fff0ad',1.55,.9),
    ]),
    L('leafLeft',[
      P('M0 0Q-49 10-78-47Q-21-52 0 0Z','#aeaa64',{stroke:'#e8d388',strokeWidth:2}),
      P('M0 0Q-39-18-76-46Q-61-16 0 0Z','#e7c977',{fillOpacity:.75}),
      S('M-2-1Q-47-21-70-43m42 26-9-19m-4 13-17-3','#f7e096',1.3,.81),
    ],{parent:'stem',transform:{x:-7,y:-52}}),
    L('leafRight',[
      P('M0 0Q37-4 64-56Q7-52 0 0Z','#c6b36a',{stroke:'#efe092',strokeWidth:2}),
      P('M0 0Q28-28 63-55Q43-17 0 0Z','#f0ce79',{fillOpacity:.77}),
      S('M2-2Q25-30 60-53m-24 20-1-17m-11 28 22-5','#fff1ab',1.3,.78),
    ],{parent:'stem',transform:{x:1,y:-100}}),
    L('crown',[E(0,0,184,167,'@halo')],{parent:'stem',transform:{x:0,y:-187}}),
    ...[30,91,151,211,271,331].map((rotation,i)=>L('sepals'+i,petalShapes('@backPetal'),{
      parent:'crown',transform:{rotation,scaleX:.62,scaleY:.8}
    })),
    ...[0,60,120,180,240,300].map((rotation,i)=>L('petals'+i,petalShapes('@petal'),{
      parent:'crown',transform:{rotation}
    })),
    L('heart',[
      C(0,0,37,'#f4af53'),C(0,0,33,'@sun'),C(0,0,25,'none',{stroke:'#fff6bd',strokeWidth:1.4}),
      ...scatter(642,103,(r,i)=>{
        const angle=i*2.39996,radius=2+Math.sqrt(i)*2.65;
        return C(Math.cos(angle)*radius,Math.sin(angle)*radius,.55+r()*1.24,['#cf823c','#fff9c9','#f4ac52'][i%3],{fillOpacity:.82});
      }),
      E(-8,-11,11,7,'#fffde5',{fillOpacity:.47}),
    ],{parent:'crown'}),
  ],
};

export const warmth = {
  paints:{
    light:radial([[0,'#ffdb8d',.54],[.31,'#ffc674',.32],[.68,'#ed9f50',.15],[1,'#eea659',0]]),
    floorLight:radial([[0,'#ffd98c',.66],[.27,'#f6b967',.32],[.76,'#e88d45',.13],[1,'#eea659',0]]),
  },
  layers:[
    L('air',[E(862,410,431,354,'@light'),E(909,462,259,213,'@light')]),
    L('reflection',[E(866,611,315,71,'@floorLight'),...scatter(61,62,(r)=>{
      const x=550+r()*612,y=582+r()**1.8*69,w=4+r()*49;
      return S('M'+x+' '+y+'q'+(w*.48)+' -1 '+w+' 0','#efbd77',.6+r()*1.45,.12+r()*.19);
    })]),
  ],
};

export const motes = {
  layers:[L('specks',scatter(72,52,(r,i)=>{
    const a=r()*Math.PI*2,n=18+r()*187,x=Math.cos(a)*n+10,y=Math.sin(a)*n*.75-8;
    const radius=.45+r()*2.25;
    return i%7===0?S('M'+(x-radius*2)+' '+y+'h'+radius*4+'m'+(-radius*2)+' '+(-radius*2)+'v'+radius*4,'#fff2b3',1.1,.8):
      C(x,y,radius,['#fff3b2','#e8a451','#fff8d3','#ffbd5b'][i%4],{fillOpacity:.26+r()*.64});
  }))],
};

export const splashRing = {
  layers:[L('surface',[
    E(0,0,23,4,'none',{stroke:'#aac9b5',strokeWidth:1.55,strokeOpacity:.64}),
    S('M-16 2q10 3 21 1m5-.5q5-1 8-2','#cae1c4',1.25,.78),
    E(-1,.35,8.5,1.3,'#acc4b8',{fillOpacity:.27}),
  ])],
};
