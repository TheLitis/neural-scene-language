import { path, ellipse, circle, layer, linear, radial, random } from './draw.mjs';
import { house, workstation, flower, mechanism, ceiling, borders } from './house.mjs';
import { keeperArt, shoulder, upperLength, lowerLength } from './keeper.mjs';

const defaults = { touch:1.65, open:3.05, release:3.45, lightDelay:0.14, handleDx:0, handleDy:0 };
const smooth = t => t*t*(3-2*t);
const clamp = t => Math.max(0,Math.min(1,t));
const mix = (a,b,t) => a+(b-a)*t;
const distinctTimes = rows => rows.filter(([at],i) => at !== rows[i+1]?.[0]);
const keys = (rows, index = 1) => distinctTimes(rows).map(row => ({at:row[0],value:row[index],ease:'smooth'}));

function sample(rows, t, index) {
  const next = rows.findIndex(row => row[0] > t);
  if (next === 0) return rows[0][index];
  if (next < 0) return rows.at(-1)[index];
  const a = rows[next-1], b = rows[next];
  return mix(a[index],b[index],smooth((t-a[0])/(b[0]-a[0])));
}

function armAngles(x, y, shoulderX, shoulderY) {
  const dx = x - shoulderX, dy = y - shoulderY;
  const d = Math.hypot(dx,dy);
  const a = Math.atan2(dy,dx) + Math.acos((upperLength**2 + d**2 - lowerLength**2)/(2*upperLength*d));
  const b = -Math.acos((d**2-upperLength**2-lowerLength**2)/(2*upperLength*lowerLength));
  return { upper:a*180/Math.PI, lower:b*180/Math.PI };
}

// Compare the authored decimal boundaries without binary subtraction changing an inclusive edge.
function decimal(value) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  return [BigInt(whole + fraction), Number(exponent)-fraction.length];
}
function remainingTime(start, end, gap) {
  const numbers = [start,end,gap].map(decimal);
  const scale = Math.min(...numbers.map(([,p])=>p));
  const [a,b,g] = numbers.map(([n,p])=>n*10n**BigInt(p-scale));
  return b-a-g;
}

function firstTimeAfterRelease(release) {
  // The exact release sample still shows the clasp. Open on the next representable time.
  const time = new Float64Array([release]);
  new BigUint64Array(time.buffer)[0] += 1n;
  return time[0];
}

function atmosphere() {
  const rng=random(992);
  const dust=Array.from({length:36},()=>{
    const y=22+rng()*304;
    return circle(3+(rng()-0.5)*(38+y*0.095),y,0.28+rng()*0.76,'#ffe9c3',0.17+rng()*0.41);
  });
  return {
    paints: {
      shaft:linear(0,0,0,344,[[0,'#ffe9b8',0.48],[0.16,'#ffe0ac',0.30],[0.71,'#ffd29a',0.24],[0.90,'#ffd3a0',0.17],[1,'#ffb883',0]]),
      core:linear(0,0,0,344,[[0,'#fff3cf',0.6],[0.22,'#fff2c9',0.22],[0.82,'#fbd0ad',0.05],[1,'#fbd0ad',0]]),
      edge:linear(0,0,0,344,[[0,'#fff6d5',0.52],[0.16,'#fff2d6',0.25],[0.76,'#ffe0b9',0.12],[1,'#ffd7af',0]]),
      haze:radial(504,271,102,[[0,'#ffd2a3',0.23],[0.43,'#ffd2a3',0.085],[1,'#ffd2a3',0]]),
    },
    layers:[
      layer('haze',[ellipse(504,271,96,105,'@haze')],{edgeSoftness:6}),
      layer('rays',[
        path('M -31 0 L 24 1 L 48 344 L -50 344 Z','@shaft'),
        path('M -17 0 L 0 0 L 2 344 L -31 344 Z','@core'),
        path('M -31 0 L -28 0 L -45 344 L -50 344 Z','@edge'),
      ],{transform:{x:573,y:55,rotation:12.4}}),
      layer('dust',dust,{parent:'rays'}),
    ],
  };
}

function breath() {
  return {
    paints:{
      cold:radial(11,2,23,[[0,'#d7e3ed',0.42],[0.52,'#d5e0ec',0.16],[1,'#c7deea',0]]),
    },
    layers:[
      layer('vapor',[
        path('M -13 2 C -3 -1 4 -8 12 -5 Q 24 -7 33 0 Q 35 6 24 8 Q 13 13 4 7 Q -3 4 -13 2 Z','@cold'),
        ellipse(20,1,16,6,'@cold',0.66),
      ],{edgeSoftness:2.4}),
    ],
  };
}

function benchLight() {
  return {
    paints:{
      pool:radial(513,380,67,[[0,'#ffdc9b',0.60],[0.41,'#ffc397',0.45],[1,'#ffc193',0.08]]),
      wall:linear(489,371,560,397,[[0,'#ffdfb1',0.41],[1,'#ffbb8d',0]]),
    },
    layers:[layer('patch',[
      path('M 468 371 L 549 366 L 561 394 L 456 395 Z','@pool'),
      path('M 468 371 L 498 370 L 480 395 L 456 395 Z','@wall'),
      path('M 523 370 Q 534 368 556 371 L 584 383 Q 587 388 560 390 L 530 381 Z','#2a293d',{opacity:0.54}),
      ellipse(536,382,32,3.8,'#231d30',0.34),
    ])],
  };
}

function characterMotion(touch,open,release,reveal,hx,hy,leverRows) {
  const approach = touch*0.52;
  const look = touch*0.48;
  const feel = touch+0.16*(open-touch);
  const effort = touch+0.32*(open-touch);
  const heavy = touch+0.71*(open-touch);
  const off = release+Math.min(0.13,(6-release)*0.13);
  const down = release+Math.min(0.59,(6-release)*0.59);
  const settle = Math.min(5.83,down+0.32);
  const bodies = [
    [0,263,247],[touch*0.24,264,248],[approach,270,249],[touch,284,241],
    [feel,282,243],[effort,275,250],[heavy,259,262],[open,253,265],
    [release,254,265],[off,259,261],[down,264,248],[settle,266,247],[6,266,248],
  ];
  const reach = [
    [0,333,356],[approach,335,355],
    [mix(approach,touch,0.46),362+hx*0.20,294+hy*0.28],
    [mix(approach,touch,0.78),394+hx*0.64,220+hy*0.75],
    [mix(approach,touch,0.93),414+hx,176+hy],[touch,421+hx,160+hy],
  ];
  const retreat = [
    [release,421+hx,220+hy],[release+0.034,414+hx,227+hy],
    [off,402+hx*0.91,247+hy*0.93],
    [mix(off,down,0.47),378+hx*0.46,319+hy*0.27],[down,350,355],
    [settle,340,355],[6,341,357],
  ];
  const angles = {upper:[],lower:[],hand:[]};
  const angleTimes = [...new Set([
    ...Array.from({length:241},(_,i)=>i/40),...bodies.map(row=>row[0]),...reach.map(row=>row[0]),
    ...retreat.map(row=>row[0]),...leverRows.map(row=>row[0]),
  ])].sort((a,b)=>a-b);
  for (const t of angleTimes) {
    const free = t<touch ? reach : retreat;
    const held = t>=touch && t<=release;
    const x = held ? 421+hx : sample(free,t,1);
    const y = held ? sample(leverRows,t,1) : sample(free,t,2);
    const {upper,lower} = armAngles(x,y,sample(bodies,t,1)+shoulder.x,sample(bodies,t,2)+shoulder.y);
    angles.upper.push({at:t,value:upper});
    angles.lower.push({at:t,value:lower});
    const angle = upper+lower;
    const wrist = t<touch ? mix(12, -3, smooth(clamp((t-approach)/(touch-approach))))
      : t<=release ? -5 : mix(-5,17,smooth(clamp((t-release)/(down-release))));
    angles.hand.push({at:t,value:wrist-angle*0.13});
  }
  const headTurns = [
    [0,-5],[touch*0.14,-4],[touch*0.35,12],[look,9],[touch*0.67,-12],[touch,-13],
    [feel,-11],[effort,-10],[open,-5],
    [reveal+0.045,-5],[reveal+0.28,12],[reveal+0.65,9],[5.82,7],[6,8],
  ];
  const cues = (rows) => distinctTimes(rows).map(([at,drawing])=>({at,drawing}));
  return {
    id:'keeper',asset:'keeper',
    tracks:{
      x:keys(bodies,1),y:keys(bodies,2),
      'parts.upper.rotation':angles.upper,
      'parts.lower.rotation':angles.lower,
      'parts.hand.rotation':angles.hand,
      'parts.head.rotation':keys(headTurns),
      'parts.backArm.rotation':keys([[0,1],[touch,-6],[effort,-9],[open,11],[release,11],[down,0],[6,2]]),
      'parts.scarf.rotation':keys([[0,0],[touch,5],[effort,-3],[heavy,-8],[open,-6],[release,-4],[down,2],[settle,0]]),
    },
    exposures:{
      gaze:cues([[0,'default'],[touch*0.29,'flower'],[touch*0.58,'lever'],[effort,'strain'],
        [reveal+0.08,'flower'],[reveal+0.43,'soft'],[reveal+0.82,'blink'],[reveal+0.94,'soft']]),
      mouth:cues([[0,'default'],[touch*0.31,'concern'],[effort,'effort'],[reveal+0.37,'ease'],[reveal+0.65,'smile']]),
      hand:cues([[0,'default'],[mix(approach,touch,0.33),'spread'],[touch,'fist'],
        [firstTimeAfterRelease(release),'spread'],[mix(off,down,0.55),'default']]),
    },
  };
}

export function makeProject(settings) {
  const { touch,open,release,lightDelay,handleDx,handleDy } = {...defaults,...settings};
  const reveal = open + lightDelay;
  if (![touch,open,release].every(Number.isFinite) || touch <= 0 ||
      remainingTime(touch,open,0.6) < 0n || remainingTime(open,release,0.23) < 0n || release > 4.9) {
    throw new RangeError('TIMING: invalid grip, pull, or release intervals');
  }
  if (![handleDx,handleDy].every(Number.isFinite) || Math.hypot(handleDx,handleDy) > 32) {
    throw new RangeError('REACH: handle offset exceeds 32 units');
  }
  if (!Number.isFinite(lightDelay) || lightDelay < 0 ||
      remainingTime(open,release,lightDelay) <= 0n || reveal >= release) {
    throw new RangeError('REVEAL: daylight must arrive before release');
  }

  const pull = fraction => mix(touch,open,fraction);
  const leverRows = [[0,160+handleDy],[pull(0.16),160+handleDy],[pull(0.32),168+handleDy],
    [pull(0.72),204+handleDy],[open,220+handleDy],[6,220+handleDy]];
  const station = workstation();
  const [worktop, pot] = station.layers;
  const exhale = Math.min(1.02,touch*0.51);
  const vaporRows = [[0,325,216,0.32,0],[exhale*0.35,330,215,0.59,0.49],
    [exhale*0.68,342,216,0.87,0.48],[exhale,353,211,1.12,0]];

  return {
    width:768,height:432,fps:24,duration:6,background:'#25354d',
    events:{touch,open,release,reveal},
    assets:{
      house:house(),bench:{...station,layers:[worktop]},pot:{...station,layers:[pot]},flower:flower(),
      lever:mechanism(),ceiling:ceiling(handleDx,handleDy),keeper:keeperArt(),air:atmosphere(),patch:benchLight(),
      borders:borders(),breath:breath(),
    },
    actors:[
      {id:'house',asset:'house'},
      {id:'air',asset:'air',tracks:{
        opacity:keys([[0,0],[pull(0.46),0],[open,0.81],[reveal+0.24,1]]),
        'parts.haze.opacity':keys([[0,0],[reveal,0],[reveal+0.36,1]]),
        'parts.rays.scaleY':keys([[0,0.14],[pull(0.48),0.14],[pull(0.95),0.49],
          [reveal,0.69],[reveal+0.32,1]]),
        'parts.dust.y':keys([[0,11],[6,-13]]),
        'parts.dust.opacity':keys([[0,0],[reveal,0],[reveal+0.39,0.82]]),
      }},
      {id:'lever',asset:'lever',transform:{x:421+handleDx},tracks:{y:keys(leverRows)}},
      {id:'ceiling',asset:'ceiling',parts:{guide:{x:handleDx,y:handleDy*0.22}},tracks:{
        'parts.aperture.opacity':keys([[0,0],[pull(0.33),0],[pull(0.66),1]]),
      },exposures:{lid:[
        {at:pull(0.19),drawing:'default'},
        {at:'open',drawing:'raised',interpolation:'morph',ease:'smooth'},
      ]}},
      {id:'bench',asset:'bench'},
      {id:'patch',asset:'patch',tracks:{opacity:keys([[0,0],[reveal+0.13,0],[reveal+0.34,1]])}},
      {id:'pot',asset:'pot'},
      {id:'flower',asset:'flower',tracks:{
        'parts.corolla.rotation':keys([[0,13],[touch,17],[reveal,15],[reveal+0.38,6],[reveal+0.65,1],[reveal+0.95,6],[6,5]]),
        'parts.corolla.y':keys([[0,272],[reveal,272],[reveal+0.65,269],[reveal+0.90,270]]),
        'parts.petalRim.opacity':keys([[0,0],[reveal,0],[reveal+0.24,0.87]]),
      }},
      characterMotion(touch,open,release,reveal,handleDx,handleDy,leverRows),
      {id:'breath',asset:'breath',tracks:{
        x:keys(vaporRows,1),y:keys(vaporRows,2),scaleX:keys(vaporRows,3),scaleY:keys(vaporRows,3),opacity:keys(vaporRows,4),
      }},
      {id:'borders',asset:'borders'},
    ],
    contacts:[{id:'clasp',actor:'keeper',anchor:'grip',chain:['upper','lower'],to:'lever.handle',start:'touch',end:'release',bend:1}],
    points:{sunlitFlower:{x:502,y:265},sunlitPot:{x:515,y:350},reflectedLight:{x:374,y:204}},
    lighting:{
      sources:[
        {id:'petalLight',position:'sunlitFlower',color:'#ffddae',radius:53,keys:keys([[0,0],[reveal,0],[reveal+0.27,0.63]])},
        {id:'potLight',position:'sunlitPot',color:'#ffc88f',radius:62,keys:keys([[0,0],[reveal+0.12,0],[reveal+0.4,0.54]])},
        {id:'bounce',position:'reflectedLight',color:'#ffbb8b',radius:98,keys:keys([[0,0],[reveal+0.12,0],[reveal+0.62,0.36]])},
      ],
      receivers:[
        {actor:'flower',layer:'corolla',strength:0.54,lights:['petalLight']},
        {actor:'flower',layer:'stalk',strength:0.68,lights:['petalLight','potLight']},
        {actor:'pot',layer:'pot',strength:0.73,lights:['potLight']},
        {actor:'keeper',layer:'head',strength:0.42,lights:['bounce']},
        {actor:'keeper',layer:'upper',strength:0.55,lights:['bounce']},
        {actor:'keeper',layer:'lower',strength:0.62,lights:['bounce']},
        {actor:'keeper',layer:'hand',strength:0.40,lights:['bounce']},
      ],
    },
    shots:[{id:'glasshouse',start:0,camera:{x:0,y:0,width:768}}],
  };
}
