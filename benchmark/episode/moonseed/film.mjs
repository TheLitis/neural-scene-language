import { greenhouse, stormLight, rain, squall, gardener, planter, seed, sunflower, warmth, motes, splashRing } from './art.mjs';

const at = (event,offset) => ({event,offset});
const key = (at,value,ease='smooth') => ({at,value,ease});
const keys = (...frames) => frames.map(frame=>key(...frame));
const point = (at,x,y,ease='smooth') => ({at,x,y,ease});
const transform = (id,asset,x,y,extra={}) => ({id,asset,transform:{x,y},...extra});
const camera = (x,y,width) => ({x,y,width});
const pose = (body,head,eyeX,eyeY,arm,farArm,antenna,fly=0) => ({
  'parts.body.rotation':body,'parts.head.rotation':head,
  'parts.iris.x':eyeX,'parts.iris.y':eyeY,'parts.arm.rotation':arm,
  'parts.farArm.rotation':farArm,'parts.tallAntenna.rotation':antenna,
  'parts.shortAntenna.rotation':antenna*.73,'parts.shell.rotation':fly,
});
const frame = (at,pose,ease='smooth')=>({at,pose,ease});

const events={
  leanIn:2.55,recognize:3.34,windCut:5.16,gust:5.62,shelter:6.62,
  intent:8.03,plantCut:9.58,plant:10.91,wideCut:11.81,bloom:12.95,
};

const gardenerPerformance={
  poses:{
    inspect:pose(-7,1,35,-10,59,68,-7),
    glance:pose(-4,15,43,0,57,65,13),
    curious:pose(9,8,42,1,53,71,17),
    hesitate:pose(4,4,43,-1,42,50,5),
    startled:pose(-10,-19,42,1,12,-10,-34,8),
    jump:pose(15,9,44,0,39,7,-24,14),
    shutter:pose(1,21,39,2,39,52,-38,-2),
    huddle:pose(3,14,39,3,37,47,-24,-4),
    check:pose(-3,-8,44,-12,33,50,9),
    protect:pose(3,4,41,4,-42,49,6),
    offer:pose(-5,12,43,0,-44,53,12),
    plant:pose(0,20,41,3,-43,41,17),
    wait:pose(-3,17,42,4,53,42,10),
    wonder:pose(-8,-27,44,-11,48,53,23),
    soften:pose(-3,-20,42,-10,56,51,13),
  },
  beats:[
    frame(0,'inspect'),frame(1.37,'inspect'),frame(1.82,'glance'),frame(at('recognize',-.37),'glance'),
    frame('recognize','curious'),frame(4.44,'hesitate'),frame(at('gust',-.15),'hesitate'),
    frame(at('gust',.14),'startled','out'),frame(at('shelter',-.28),'jump','in'),
    frame('shelter','shutter','out'),frame(at('shelter',.52),'huddle'),
    frame(at('intent',-.41),'huddle'),frame(at('intent',-.12),'check'),
    frame(at('intent',.31),'protect'),frame(9.12,'protect'),frame(at('plant',-.56),'offer'),
    frame('plant','plant'),frame(at('plant',.23),'plant'),frame(at('plant',.73),'wait'),
    frame(at('bloom',.1),'wait'),frame(at('bloom',.64),'wonder','out'),
    frame(at('bloom',1.33),'wonder'),frame(at('bloom',2.2),'soften'),
  ],
  delays:{'parts.tallAntenna.rotation':.07,'parts.shortAntenna.rotation':.105,'parts.shell.rotation':.075},
  secondary:[
    {channel:'parts.tallAntenna.rotation',amplitude:2.3,period:1.55,phase:.7},
    {channel:'parts.shortAntenna.rotation',amplitude:1.5,period:1.58,phase:1.8},
    {channel:'parts.body.scaleY',amplitude:.014,period:2.36,phase:.4},
    {channel:'parts.tallAntenna.rotation',amplitude:11,period:.33,start:'gust',end:at('shelter',.45),fadeIn:.1,fadeOut:.55},
    {channel:'parts.shell.rotation',amplitude:7,period:.32,start:at('shelter',-.28),end:at('shelter',.44),fadeIn:.16,fadeOut:.44},
  ],
};

const steps=[
  [0,486,619],[.28,497,612],[.58,515,617],[.85,533,612],[1.14,551,619],
  [1.46,566,614],[1.73,576,616],[2,579,618],
  [3.8,588,620],[4.32,602,620],
  [at('gust',-.12),602,620],[at('gust',.15),595,623],[at('gust',.36),628,612],
  [at('shelter',-.29),695,597],['shelter',748,620],[at('shelter',.22),756,625],
  [at('shelter',.59),750,620],[at('intent',-.31),750,620],[at('intent',.27),755,616],
  [8.52,770,613],[8.81,791,617],[9.11,817,612],[9.45,835,619],
  [9.78,850,615],[10.13,859,618],['plant',862,618],
  [at('plant',.8),855,619],[at('bloom',.12),855,619],[at('bloom',.34),844,622],
  [at('bloom',.64),849,618],[at('bloom',1.24),847,619],[16,847,619],
];
const legTracks=(offset,factor) => [
  ...[[0,-12],[.18,20],[.34,2],[.52,-14],[.68,19],[.85,3],[1.03,-15],[1.18,17],[1.34,2],[1.53,-14],[1.72,10],[1.96,0]].map(([t,v])=>[t===0?0:t+offset,v*factor]),
  [at('gust',.1),-13*factor],[at('gust',.39),20*factor],[at('shelter',-.22),-27*factor],
  ['shelter',17*factor],[at('shelter',.29),-6*factor],[at('shelter',.54),0],
  ...[[8.22,-12],[8.47,20],[8.68,0],[8.86,-14],[9.11,20],[9.33,1],[9.51,-12],[9.71,18],[9.91,2],[10.12,0]].map(([t,v])=>[t+offset,v*factor]),
].map(args=>key(...args));
const rainTracks = (period,speed) => {
  const fall=Array.from({length:Math.floor(16/period)},(_,i)=>{
    const start=i*period;
    return [point(start,40,-180,'linear'),point(start+period-.004,40-speed*.38,-180+speed,'hold')];
  }).flat();
  return [...fall,point(fall.at(-1).at+.004,40,-180,'linear'),point(16,6,-85,'linear')].filter(k=>k.at<=16)
    .filter((k,i,list)=>i===0||k.at>list[i-1].at+.00001);
};
const blink=keys([0,0],[1.19,0],[1.25,1],[1.32,0],[at('gust',-.01),0],
  [at('gust',.11),1],[at('gust',.26),0],[at('shelter',-.1),0],['shelter',1],
  [at('shelter',.25),.88],[at('shelter',.54),0],[at('intent',.17),0],[at('intent',.25),1],
  [at('intent',.38),0],[11.52,0],[11.57,1],[11.67,0],[at('bloom',1.22),0],
  [at('bloom',1.3),1],[at('bloom',1.39),0]);

const bloomTracks = {
  'parts.stem.scaleX':keys([0,.14],[at('bloom',-.54),.14],['bloom',.36],[at('bloom',.57),1.08],[at('bloom',.94),1]),
  'parts.stem.scaleY':keys([0,.005],[at('bloom',-.54),.005],['bloom',.38,'in'],[at('bloom',.61),1.07],[at('bloom',.91),.98],[at('bloom',1.29),1]),
  'parts.stem.rotation':keys([0,-6],['bloom',-6],[at('bloom',.39),11],[at('bloom',.83),-4],[at('bloom',1.28),2],[at('bloom',2.08),-1]),
  'parts.crown.scaleX':keys([0,.03],['bloom',.05],[at('bloom',.26),.26],[at('bloom',.78),1.08],[at('bloom',1.17),1]),
  'parts.crown.scaleY':keys([0,.03],['bloom',.05],[at('bloom',.26),.32],[at('bloom',.8),1.04],[at('bloom',1.17),1]),
  'parts.crown.rotation':keys([0,-27],['bloom',-27],[at('bloom',.83),8],[at('bloom',1.49),0]),
  'parts.leafLeft.scaleX':keys([0,.015],['bloom',.015],[at('bloom',.64),1.09],[at('bloom',.95),1]),
  'parts.leafRight.scaleX':keys([0,.015],[at('bloom',.12),.015],[at('bloom',.8),1.07],[at('bloom',1.08),1]),
  ...Object.fromEntries(Array.from({length:6},(_,i)=>[
    'parts.petals'+i+'.scaleY',keys([0,.18],[at('bloom',.19+i*.045),.18],[at('bloom',.68+i*.034),1.06],[at('bloom',1.12+i*.034),1]),
  ])),
};

export const moonseed={
  width:1280,height:720,fps:24,duration:16,background:'#131d32',events,
  assets:{
    greenhouse,stormLight,nearRain:rain(105,17,'#9cc9c1',.27,49,2.1,112),
    distantRain:rain(14,23,'#b3c9c4',.29,31,1.05,93),squall,gardener,planter,seed,sunflower,warmth,motes,splashRing,
  },
  actors:[
    transform('greenhouse','greenhouse',0,0),
    transform('stormLight','stormLight',0,0,{tracks:{opacity:keys([0,.04],[.52,.04],[.62,.35],[.74,0],
      [at('gust',-.19),0],[at('gust',-.05),.54],[at('gust',.06),.07],[at('gust',.24),.32],[at('gust',.5),0])}}),
    transform('distantRain','distantRain',0,0,{path:rainTracks(1.61,93),tracks:{opacity:keys([0,.9],['gust',1],['bloom',.49],[at('bloom',1),.18])}}),
    transform('warmth','warmth',0,0,{tracks:{opacity:keys([0,0],[at('bloom',-.31),0],['bloom',.18],[at('bloom',.42),.63],[at('bloom',1.36),.95],[16,.86])}}),
    ...[
      [0.62, 383, 631, .8],[1.84, 640, 626, .65],[2.99, 745, 634, .78],[4.36, 669, 625, .44],
      [5.06, 796, 643, .8],[at('gust',.38), 753, 613, .79],[at('shelter',-.22), 790, 611, .59],
      [7.28, 896, 634, .6],[8.46, 676, 619, .73],[9.36, 1026, 636, .7],[11.52, 866, 624, .55],
    ].map(([time,x,y,strength],i)=>{
      const shifted = seconds => typeof time==='number'?time+seconds:at(time.event,time.offset+seconds);
      return transform('impact'+i,'splashRing',x,y,{tracks:{
        opacity:keys([0,0],[shifted(-.04),0],[time,strength],[shifted(.13),strength*.64],[shifted(.49),0]),
        scaleX:keys([0,.12],[time,.12,'out'],[shifted(.5),1.38]),
        scaleY:keys([0,.2],[time,.2,'out'],[shifted(.5),1.02]),
      }});
    }),
    transform('planter','planter',952,619),
    transform('sunflower','sunflower',952,503,{tracks:{...bloomTracks,opacity:keys([0,0],[at('bloom',-.56),0],[at('bloom',-.38),1])}}),
    transform('gardener','gardener',486,619,{
      path:steps.map(args=>point(...args)),
      performance:gardenerPerformance,
      tracks:{
        'parts.footB.rotation':legTracks(.02,-.66),'parts.footM.rotation':legTracks(.14,.66),'parts.footF.rotation':legTracks(0,1),
        'parts.arm.x':keys([0,4],['intent',4],[at('plant',-.34),28],['plant',30],[at('plant',.62),4]),
        'parts.lids.opacity':blink,
        'parts.eyeLight.opacity':keys([0,0],['bloom',0],[at('bloom',.87),.8],[16,.59]),
      },
    }),
    transform('seed','seed',705,610,{
      path:[
        point(0,705,610),point(at('gust',-.08),705,610,'in'),point(at('gust',.21),733,603,'out'),
        point(at('gust',.37),753,610,'in'),point(at('gust',.57),779,598,'out'),
        point(at('shelter',-.17),793,610),
        {at:'shelter',to:'gardener.grasp',anchor:'point'},
        {at:'plant',to:'gardener.grasp',anchor:'point'},
        point(at('plant',.15),952,505,'in'),point(at('plant',.32),952,511),
      ],
      tracks:{
        rotation:keys([0,-23],[at('gust',-.03),-23],[at('gust',.25),102],[at('gust',.41),173],
          [at('gust',.64),244],['shelter',344],['plant',349]),
        opacity:keys([0,0],[2.12,0],[2.38,1],[at('plant',.04),1],[at('plant',.32),0]),
        'parts.aura.opacity':keys([0,.4],[3.32,1],[4.08,.61],[5.16,.85],['gust',.54],['shelter',.25],
          [at('intent',.28),.57],[at('plant',.04),.77]),
      },
    }),
    transform('squall','squall',-280,0,{
      path:[point(0,-280,0),point(at('gust',-.22),-280,0,'in'),point(at('gust',.27),-90,0,'linear'),
        point(at('shelter',-.1),230,-20,'out'),point(at('shelter',.74),420,-38)],
      tracks:{opacity:keys([0,0],[at('gust',-.2),0],[at('gust',.3),.82],[at('shelter',-.18),.62],[at('shelter',.58),0])},
    }),
    transform('nearRain','nearRain',0,0,{path:rainTracks(.89,112),tracks:{opacity:keys([0,.77],['gust',.93],['shelter',.62],['bloom',.44],[at('bloom',1.2),.28])}}),
    transform('motes','motes',951,341,{
      path:[point(0,953,374),point('bloom',953,374,'out'),point(at('bloom',.9),951,324),point(16,942,285)],
      tracks:{opacity:keys([0,0],['bloom',0],[at('bloom',.67),.77],[at('bloom',1.48),.43],[16,.73]),
        scaleX:keys([0,.03],['bloom',.03],[at('bloom',.81),.69],[at('bloom',1.8),1.22],[16,1.46]),
        scaleY:keys([0,.03],['bloom',.03],[at('bloom',.81),.64],[at('bloom',1.8),1.13],[16,1.38])},
    }),
  ],
  attachments:[{actor:'seed',anchor:'point',to:'gardener.grasp',start:'shelter',end:'plant'}],
  shots:[
    {id:'stormhouse',start:0,camera:camera(3,-10,1255),moveTo:camera(73,24,1125)},
    {id:'glint',start:'leanIn',camera:camera(440,409,418),moveTo:camera(460,427,386),cues:[{event:'recognize',before:.32,after:.55}]},
    {id:'squall',start:'windCut',camera:camera(464,315,654),moveTo:camera(568,329,616),
      cues:[{event:'gust',before:.3,after:.4},{event:'shelter',before:.44,after:.55},{event:'intent',before:.4,after:.6}]},
    {id:'soil',start:'plantCut',camera:camera(730,349,486),moveTo:camera(763,388,403),cues:[{event:'plant',before:.49,after:.45}]},
    {id:'sunroom',start:'wideCut',camera:camera(413,191,818),moveTo:camera(284,137,987),cues:[{event:'bloom',before:.56,after:1.65}]},
  ],
};

export default moonseed;
