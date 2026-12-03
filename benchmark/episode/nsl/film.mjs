import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  landscape, courier, boat, gull, keeper, wake, splash, rings, bubbles, wind, haze,
  coveReeds, layer, line, oval,
} from './art.mjs';

const event = (event,offset) => ({event,offset});
const catchAt = offset => event('catch',offset);
const releaseAt = offset => event('release',offset);
const gullAt = offset => event('gullAlert',offset);
const keeperAt = offset => event('keeperAlert',offset);
// Carry blocking was posed on the four-second guide and follows either beat when retimed.
const duringCarry = seconds => ({between:['catch','release'],fraction:seconds/4});
const key = (at,value,ease='smooth') => ({at,value,ease});
const keys = (...frames) => frames.map(frame=>key(...frame));
const point = (at,x,y,ease='smooth') => ({at,x,y,ease});
const camera = (x,y,width) => ({x,y,width});

const pathToGrip = at => ({at,to:'courier.hand',anchor:'grip',ease:'linear'});
const boatPath = [
  point(0,432,513,'in'),point(1.7,516,499,'linear'),point(3.9,665,509,'linear'),
  point(6.3,895,489,'linear'),point(8.7,1033,503,'linear'),point(11.9,1194,474,'linear'),
  point(catchAt(-1.35),1297,475,'out'),point(catchAt(-.55),1374,471,'linear'),
  pathToGrip('catch'),pathToGrip('release'),point(releaseAt(.35),743,478,'out'),
  point(releaseAt(1.15),718,484,'linear'),point(24,667,495,'out'),
];

const courierContinuity = [
  {at:0, x:1445,y:302,direction:-1,torso:-4,head:3,bag:0,upper:3,elbow:-7,back:-10,backElbow:-10,near:-5,nearKnee:9,far:2,farKnee:-4},
  {at:8.6, x:1445,y:302,direction:-1,torso:-3,head:1,bag:0,upper:2,elbow:-9,back:-8,backElbow:-13,near:-5,nearKnee:9,far:2,farKnee:-4},
  {at:catchAt(-3), x:1442,y:302,direction:-1,torso:6,head:-8,bag:0,upper:20,elbow:-38,back:-20,backElbow:-29,near:-13,nearKnee:20,far:14,farKnee:-9},
  {at:catchAt(-2.54), x:1430,y:306,direction:-1,torso:12,head:1,bag:-6,upper:-41,elbow:-42,back:13,backElbow:-47,near:-32,nearKnee:67,far:40,farKnee:-22},
  {at:catchAt(-2.16), x:1392,y:309,direction:-1,torso:7,head:9,bag:7,upper:30,elbow:-39,back:-36,backElbow:-39,near:37,nearKnee:-17,far:-40,farKnee:65},
  {at:catchAt(-1.8), x:1356,y:326,direction:-1,torso:-1,head:12,bag:0,upper:-37,elbow:-39,back:22,backElbow:-21,near:-46,nearKnee:71,far:21,farKnee:29},
  {at:catchAt(-1.53), x:1328,y:333,direction:-.85,torso:-7,head:-7,bag:4,upper:-48,elbow:-55,back:30,backElbow:-31,near:-23,nearKnee:58,far:38,farKnee:7},
  {at:catchAt(-1.37), x:1315,y:341,direction:.82,torso:9,head:14,bag:-5,upper:-52,elbow:-46,back:20,backElbow:-33,near:-32,nearKnee:59,far:42,farKnee:-45},
  {at:catchAt(-.91), x:1303,y:363,direction:1,torso:25,head:20,bag:-9,upper:-71,elbow:-18,back:28,backElbow:-16,near:-49,nearKnee:106,far:51,farKnee:-94},
  {at:catchAt(-.34), x:1304,y:390,direction:1,torso:40,head:14,bag:-14,upper:-86,elbow:8,back:38,backElbow:-28,near:-78,nearKnee:156,far:75,farKnee:-137},
  {at:'catch', x:1314,y:398,direction:1,torso:47,head:18,bag:-18,upper:-86,elbow:13,back:44,backElbow:-34,near:-91,nearKnee:174,far:80,farKnee:-149},
  {at:duringCarry(.14), x:1311,y:398,direction:1,torso:45,head:15,bag:-16,upper:-88,elbow:10,back:44,backElbow:-33,near:-89,nearKnee:170,far:80,farKnee:-143},
  {at:duringCarry(.6), x:1304,y:380,direction:1,torso:29,head:22,bag:-8,upper:-58,elbow:-45,back:21,backElbow:-56,near:-66,nearKnee:125,far:61,farKnee:-102},
  {at:duringCarry(.92), x:1291,y:331,direction:.9,torso:15,head:19,bag:0,upper:-52,elbow:-70,back:8,backElbow:-34,near:-29,nearKnee:63,far:40,farKnee:-53},
  {at:duringCarry(1.08), x:1275,y:312,direction:-.92,torso:11,head:0,bag:2,upper:-32,elbow:-93,back:-15,backElbow:-43,near:-21,nearKnee:48,far:19,farKnee:-41},
  {at:duringCarry(1.37), x:1239,y:299,direction:-1,torso:8,head:10,bag:-5,upper:-25,elbow:-93,back:-16,backElbow:-51,near:-40,nearKnee:63,far:36,farKnee:-24},
  {at:duringCarry(1.64), x:1206,y:310,direction:-1,torso:10,head:11,bag:5,upper:-26,elbow:-90,back:-26,backElbow:-38,near:8,nearKnee:25,far:-9,farKnee:18},
  {at:duringCarry(1.9), x:1156,y:301,direction:-1,torso:8,head:7,bag:-5,upper:-27,elbow:-92,back:-12,backElbow:-62,near:36,nearKnee:-20,far:-41,farKnee:67},
  {at:duringCarry(2.16), x:1114,y:315,direction:-1,torso:12,head:11,bag:4,upper:-28,elbow:-91,back:-32,backElbow:-40,near:-5,nearKnee:19,far:5,farKnee:24},
  {at:duringCarry(2.42), x:1068,y:302,direction:-1,torso:7,head:6,bag:-5,upper:-27,elbow:-94,back:-10,backElbow:-62,near:-44,nearKnee:67,far:37,farKnee:-23},
  {at:duringCarry(2.67), x:1024,y:310,direction:-1,torso:10,head:11,bag:5,upper:-27,elbow:-91,back:-31,backElbow:-42,near:4,nearKnee:18,far:-5,farKnee:25},
  {at:duringCarry(2.92), x:976,y:302,direction:-1,torso:7,head:7,bag:-5,upper:-24,elbow:-96,back:-11,backElbow:-58,near:37,nearKnee:-22,far:-43,farKnee:63},
  {at:duringCarry(3.16), x:926,y:322,direction:-1,torso:16,head:11,bag:2,upper:-29,elbow:-79,back:-31,backElbow:-32,near:17,nearKnee:23,far:-10,farKnee:35},
  {at:duringCarry(3.4), x:890,y:352,direction:-1,torso:24,head:18,bag:-11,upper:-42,elbow:-52,back:-38,backElbow:-29,near:-28,nearKnee:92,far:47,farKnee:-93},
  {at:duringCarry(3.75), x:871,y:389,direction:-1,torso:40,head:15,bag:-18,upper:-78,elbow:-9,back:34,backElbow:-29,near:-74,nearKnee:156,far:76,farKnee:-142},
  {at:'release', x:860,y:408,direction:-1,torso:44,head:16,bag:-19,upper:-73,elbow:11,back:35,backElbow:-26,near:-90,nearKnee:174,far:85,farKnee:-157},
  {at:releaseAt(.2), x:861,y:409,direction:-1,torso:40,head:18,bag:-17,upper:-75,elbow:7,back:32,backElbow:-22,near:-87,nearKnee:170,far:84,farKnee:-149},
  {at:releaseAt(.69), x:867,y:396,direction:-1,torso:29,head:16,bag:-11,upper:-30,elbow:-54,back:19,backElbow:-45,near:-79,nearKnee:146,far:78,farKnee:-145},
  {at:releaseAt(1.5), x:868,y:391,direction:-1,torso:22,head:20,bag:-8,upper:-26,elbow:-49,back:18,backElbow:-42,near:-72,nearKnee:131,far:74,farKnee:-131},
  {at:24, x:868,y:391,direction:-1,torso:20,head:17,bag:-8,upper:-28,elbow:-48,back:18,backElbow:-43,near:-72,nearKnee:131,far:74,farKnee:-131},
];
const poses = {
  x:'x', y:'y', scaleX:'direction',
  'parts.torso.rotation':'torso','parts.head.rotation':'head','parts.bag.rotation':'bag',
  'parts.upperArm.rotation':'upper','parts.forearm.rotation':'elbow',
  'parts.backArm.rotation':'back','parts.backForearm.rotation':'backElbow',
  'parts.nearThigh.rotation':'near','parts.nearShin.rotation':'nearKnee',
  'parts.farThigh.rotation':'far','parts.farShin.rotation':'farKnee',
};
const courierTracks = Object.fromEntries(Object.entries(poses).map(([field,channel]) => [
  field,courierContinuity.map(pose=>key(pose.at,pose[channel],
    channel==='x'&&pose.at.fraction>=.27&&pose.at.fraction<=.79?'linear':'smooth'))
]));

const keeperTracks = {
  'parts.keeperHead.scaleX':keys([0,1,'hold'],[keeperAt(.03),1],[keeperAt(.15),.19],[keeperAt(.27),-1.03],[keeperAt(.42),-1]),
  'parts.keeperHead.rotation':keys([0,-3,'hold'],[keeperAt(-.12),-3],[keeperAt(.01),6],[keeperAt(.24),-14],[keeperAt(.6),-4],[keeperAt(1.1),-10],[14,-9]),
  'parts.keeperHead.x':keys([0,3,'hold'],[keeperAt(.04),3],[keeperAt(.28),-7],[keeperAt(.58),-2]),
  'parts.keeperArm.rotation':keys([0,-24,'hold'],[keeperAt(-.03),-24],[keeperAt(.26),2],[keeperAt(.62),-4],[keeperAt(1.35),-17]),
  'parts.coat.rotation':keys([0,0,'hold'],[keeperAt(.06),0],[keeperAt(.33),-5],[keeperAt(.66),-2],[keeperAt(1.4),-3]),
  'parts.coat.scaleX':keys([0,1,'hold'],[keeperAt(.07),1],[keeperAt(.21),.82],[keeperAt(.48),.98]),
};

const gullTracks = {
  'parts.wing.rotation':keys([0,-92,'hold'],[gullAt(-.12),-92],[gullAt(.07),-71],[gullAt(.31),-35],[gullAt(.46),-40],[gullAt(.66),-28],[gullAt(1.12),-82],[gullAt(1.5),-92]),
  'parts.wing.scaleY':keys([0,.44,'hold'],[gullAt(-.15),.44],[gullAt(.29),1.01],[gullAt(.54),.94],[gullAt(.73),1.02],[gullAt(1.19),.54],[gullAt(1.5),.44]),
  'parts.wing.scaleX':keys([0,.62,'hold'],[gullAt(-.15),.62],[gullAt(.34),1],[gullAt(.78),.94],[gullAt(1.35),.62]),
  'parts.farWing.rotation':keys([0,116,'hold'],[gullAt(-.08),116],[gullAt(.25),49],[gullAt(.73),44],[gullAt(1.3),116]),
  'parts.farWing.scaleY':keys([0,.34,'hold'],[gullAt(-.1),.34],[gullAt(.33),.92],[gullAt(.78),.85],[gullAt(1.3),.34]),
  'parts.gullHead.rotation':keys([0,0,'hold'],[gullAt(-.22),-2],[gullAt(.02),19],[gullAt(.37),-16],[gullAt(.8),-5],[gullAt(1.3),13],[gullAt(1.7),1]),
  'parts.body.y':keys([0,0,'hold'],[gullAt(-.16),0],[gullAt(.04),5],[gullAt(.34),-6],[gullAt(.73),-3],[gullAt(1.32),1],[gullAt(1.7),0]),
};
const effect = (id,asset,transform,tracks) => ({id,asset,transform,tracks});
const runWind = (i,x,y,speed) => effect('streaks'+i,'wind',{x,y,scaleX:1+(i%3)*.35,scaleY:1+i*.42},{
  x:keys([0,x,'linear'],[24,x+speed*24,'linear']),
});
const spillFoam = Array.from({length:5},(_,i) => {
  const start = 1.03*i;
  const tracks = {x:[],y:[],scaleX:[],scaleY:[]};
  for(let n=0;n<6;n++){
    const t=start+4.12*n;
    if(t+3.35>24) break;
    for(const [name,from,mid,to] of [
      ['x',1518+i*12,1547+i*14,1645+i*19],['y',413+(i%2)*8,501+(i%2)*17,666+(i%2)*27],
      ['scaleX',.01,.71,.01],['scaleY',.01,1.05,.01],
    ]){
      tracks[name].push(key(t,from,'linear'),key(t+.62,mid,'in'),key(t+3.35,to));
    }
  }
  return effect('spillFoam'+i,'bubbles',{rotation:58-i*7},tracks);
});
const currentWake = {
  id:'boatWake',asset:'wake',
  path:boatPath.filter(frame=>frame.x!==undefined&&frame.at!==24&&
    (typeof frame.at!=='object'||frame.at.event!=='release')),
  tracks:{
    rotation:keys([0,-8],[4,2],[8,-4],[12,-9],[catchAt(-.35),-5]),
    opacity:keys([0,1,'hold'],['catch',0]),
    scaleX:keys([0,.88],[8,1.32],[catchAt(-.35),.75],['catch',.11]),
  },
};
const waterReflection={
  layers:[layer('reflectedPaper',[
    oval(0,3,34,4,'#a94b4a',{opacity:.23}),
    line('M-28 1h14m-12 4h27m-22 4h8m19-8h14m-17 4h9m8 3h7','#ef9274',1,.34),
  ])],
};
const releaseWakes = [
  effect('ripples','rings',{x:752,y:472}, {
    opacity:keys([0,0,'hold'],['release',1,'hold'],[releaseAt(2.05),0]),
    scaleX:keys(['release',.19],[releaseAt(.44),.77],[releaseAt(1.2),1.3],[releaseAt(2.05),2.18]),
    scaleY:keys(['release',.14],[releaseAt(.4),.66],[releaseAt(1.2),1],[releaseAt(2.05),1.63]),
  }),
  {id:'calmWake',asset:'wake',transform:{scaleX:-.68,scaleY:.76},
    path:[point('release',752,476),point(releaseAt(1.15),718,484,'linear'),point(24,667,495)],
    tracks:{
      opacity:keys([0,0,'hold'],['release',1]),
      scaleX:keys(['release',-.04],[releaseAt(.6),-.61],[releaseAt(2),-.68],[24,-.43]),
    }},
];
const courierShadow={
  layers:[layer('shadow',[
    oval(0,0,50,8,'#513c42',{opacity:.36}),
    oval(-7,1,33,5,'#4e4143',{opacity:.28}),
  ])],
};

const film = {
  width:960,height:540,fps:24,duration:24,background:'#544d61',minShotDuration:.35,
  events:{gullAlert:9,keeperAlert:11,catch:15,release:19},
  assets:{landscape,courier,boat,gull,keeper,wake,splash,rings,bubbles,wind,haze,coveReeds,waterReflection,courierShadow},
  actors:[
    {id:'canal',asset:'landscape'},
    runWind(0,-95,480,8.2),runWind(1,360,516,6.1),runWind(2,809,494,8.5),
    runWind(3,-46,606,12.3),runWind(4,606,637,10.4),runWind(5,999,598,9),
    ...spillFoam,
    effect('spillMist','haze',{x:1592,y:603,rotation:38,scaleX:.61,scaleY:.83},{
      x:keys([0,1576],[8,1599],[14,1587],[24,1607]),
    }),
    effect('lightInlet','haze',{x:704,y:504,scaleX:.75,scaleY:.34},{
      x:keys([0,700],[24,718]),
    }),
    effect('sweep','splash',{x:1418,y:462,rotation:7},{
      opacity:keys([0,0,'hold'],[catchAt(-.06),1,'hold'],[duringCarry(.51),0]),
      x:keys([catchAt(-.06),1418],[duringCarry(.51),1464]),
      scaleX:keys([catchAt(-.06),.16],[duringCarry(.18),.96],[duringCarry(.51),1.3]),
      scaleY:keys([catchAt(-.06),.12],[duringCarry(.21),.89],[duringCarry(.51),.045]),
    }),
    {id:'gull',asset:'gull',transform:{x:1131,y:248,scaleX:.91,scaleY:.91},tracks:gullTracks},
    {id:'keeper',asset:'keeper',transform:{x:1588,y:382,scaleX:1.04,scaleY:1.04},tracks:keeperTracks},
    {id:'courierShadow',asset:'courierShadow',transform:{y:410},tracks:{
      x:courierTracks.x, y:keys([0,411],[catchAt(-1.8),414],[catchAt(-.8),420],[duringCarry(.85),419],
        [duringCarry(1.37),409],[duringCarry(3.4),423],['release',433],[24,428]),
    }},
    currentWake,
    ...releaseWakes,
    {id:'paperReflection',asset:'waterReflection',
      path:boatPath.filter(p=>p.x!==undefined).map(p=>({...p,y:p.y+9})),
      tracks:{opacity:keys([0,1,'hold'],['catch',0,'hold'],[releaseAt(.3),1])}},
    {id:'courier',asset:'courier',tracks:courierTracks},
    {id:'boat',asset:'boat',path:boatPath,tracks:{
      rotation:keys([0,-8],[1.2,1],[2.25,-8],[3.3,3],[4.5,-4],[5.3,10],[6.05,-11],[7.2,9],[8.65,-9],
        [9.6,1],[11.3,-4],[12.15,10],[catchAt(-1.69),-12],[catchAt(-.97),12],[catchAt(-.48),-4],['catch',3],
        [duringCarry(.13),-8],[duringCarry(.64),-17],[duringCarry(1.09),11],[duringCarry(1.45),-5],[duringCarry(2.15),7],
        [duringCarry(2.75),-6],[duringCarry(3.36),12],['release',-2],[releaseAt(.35),3],[releaseAt(.82),-7],
        [releaseAt(1.76),1],[22.4,-3],[24,2]),
    }},
    effect('coveReedLeft','coveReeds',{x:642,y:454,scaleX:.88,scaleY:.74},{
      rotation:keys([0,-3],[6,2],[9,-4],[14,1],[17,-3],[20,5],[21,1],[24,-3]),
    }),
    effect('coveReedRight','coveReeds',{x:895,y:446,scaleX:.67,scaleY:.63},{
      rotation:keys([0,0],[4,-3],[9,1],[13,4],[17,-3],[20,2],[21.5,0],[24,-4]),
    }),
  ],
  shots:[
    {id:'arrival',start:0,camera:camera(322,44,1385),moveTo:camera(397,86,1250)},
    {id:'current',start:4.08,camera:camera(493,207,732),moveTo:camera(751,219,677)},
    {id:'gullReaction',start:gullAt(-.46),group:'reactions',camera:camera(920,116,424),moveTo:camera(945,125,373)},
    {id:'keeperReaction',start:keeperAt(-.46),group:'reactions',camera:camera(1468,151,344),moveTo:camera(1478,151,320)},
    {id:'intercept',start:12.42,camera:camera(1080,137,721),moveTo:camera(1150,201,535)},
    {id:'carry',start:duringCarry(1.27),camera:camera(957,132,588),moveTo:camera(664,167,546)},
    {id:'release',start:duringCarry(3.48),camera:camera(619,208,495),moveTo:camera(593,254,459)},
    {id:'stillWater',start:releaseAt(1.17),camera:camera(565,364,376),moveTo:camera(526,366,347)},
  ],
  attachments:[{actor:'boat',anchor:'grip',to:'courier.hand',start:'catch',end:'release'}],
  conditions:[{before:'catch',after:'release',minGap:.6}],
};

export default film;
if(process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if(!process.argv[2]) throw new Error('Provide the output path for the NSL project JSON.');
  writeFileSync(process.argv[2], JSON.stringify(film,null,2)+'\n');
}
