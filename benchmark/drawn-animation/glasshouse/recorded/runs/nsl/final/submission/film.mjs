import { path, ellipse, circle, layer, linear, radial, random } from './draw.mjs';
import { house, workstation, flower, mechanism, ceiling, borders } from './house.mjs';
import { keeperArt, keeperScale, torsoPivot, shoulder, upperLength, lowerLength } from './keeper.mjs';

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
  const cosine = value => Math.max(-1,Math.min(1,value));
  const a = Math.atan2(dy,dx) + Math.acos(cosine((upperLength**2 + d**2 - lowerLength**2)/(2*upperLength*d)));
  const b = -Math.acos(cosine((d**2-upperLength**2-lowerLength**2)/(2*upperLength*lowerLength)));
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
      shaft:linear(0,0,0,344,[[0,'#ffde9f',0.45],[0.19,'#ffdeac',0.29],[0.68,'#ffcf96',0.24],[0.90,'#ffc68b',0.12],[1,'#ffb883',0]]),
      core:linear(0,0,0,344,[[0,'#fff0bf',0.58],[0.21,'#ffe9bb',0.25],[0.68,'#ffe0a6',0.13],[1,'#fbd0ad',0]]),
      edge:linear(0,0,0,344,[[0,'#fff6d5',0.56],[0.18,'#fff2d6',0.24],[0.65,'#ffe0b9',0.095],[1,'#ffd7af',0]]),
      haze:radial(512,282,99,[[0,'#ffd2a3',0.20],[0.43,'#ffd2a3',0.085],[1,'#ffd2a3',0]]),
    },
    layers:[
      layer('haze',[ellipse(512,282,95,101,'@haze')],{edgeSoftness:6}),
      layer('rays',[
        path('M -31 0 L 26 1 L 44 344 L -48 344 Z','@shaft'),
        path('M -25 0 L 5 0 L 2 344 L -43 344 Z','@core'),
      ],{transform:{x:573,y:55,rotation:12.1},edgeSoftness:1.55}),
      layer('rayEdge',[path('M -28 0 L -23 0 L -44 344 L -48 344 Z','@edge')],{parent:'rays'}),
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
      pool:linear(472,383,571,369,[[0,'#ffc587',0.63],[0.18,'#ffe4ae',0.78],[0.65,'#ffd492',0.47],[1,'#ffc193',0.09]]),
      wall:linear(469,373,508,397,[[0,'#ffdfad',0.45],[1,'#ffbb8d',0]]),
    },
    layers:[layer('patch',[
      path('M 489 366 L 552 366 L 554 394 L 456 396 Z','@pool'),
      path('M 489 366 L 511 366 L 477 395 L 456 396 Z','@wall'),
      path('M 524 372 Q 534 368 556 372 L 581 382 Q 589 387 563 390 L 532 382 Z','#292d40',{opacity:0.54}),
      ellipse(536,382,32,3.8,'#231d30',0.37),
      path('M 474 382 L 506 380 M 469 387 L 488 387 M 484 390 L 514 389','none',
        {stroke:'#ffe1ad',strokeWidth:1,strokeLinecap:'round',opacity:0.38}),
    ])],
  };
}

function legMotion(tracks, times, bodies, poses, side) {
  const local = (position, root) => (position-root)/keeperScale;
  for (const [part, channels] of [['Thigh',['x','y','rotation','scaleY']],
    ['Shin',['x','y','rotation','scaleY']],['Boot',['x','y','rotation']],['Shadow',['x','y','opacity']]]) {
    for (const channel of channels) tracks[`parts.${side}${part}.${channel}`] = [];
  }
  const put = (t, part, values) => {
    for (const [channel,value] of Object.entries(values)) {
      tracks[`parts.${side}${part}.${channel}`].push({at:t,value});
    }
  };
  const link = (x,y,toX,toY,length) => ({
    x,y,rotation:Math.atan2(toY-y,toX-x)*180/Math.PI-90,scaleY:Math.hypot(toX-x,toY-y)/length,
  });
  for (const t of times) {
    const rootX = sample(bodies,t,1), rootY = sample(bodies,t,2);
    const x = side === 'front' ? -9 : -62;
    const y = 116;
    const kneeX = local(sample(poses,t,1),rootX), kneeY = local(sample(poses,t,2),rootY);
    const ankleX = local(sample(poses,t,3),rootX), ankleY = local(sample(poses,t,4),rootY);
    put(t,'Thigh',link(x,y,kneeX,kneeY,40));
    put(t,'Shin',link(kneeX,kneeY,ankleX,ankleY,38));
    put(t,'Boot',{x:ankleX,y:ankleY,rotation:sample(poses,t,5)});
    put(t,'Shadow',{x:ankleX,y:local(418,rootY),opacity:0.92-(408-sample(poses,t,4))*0.048});
  }
}

function characterMotion(touch,open,release,reveal,hx,hy,leverRows) {
  const approach = touch*0.51;
  const feel = touch+0.16*(open-touch);
  const effort = touch+0.32*(open-touch);
  const heavy = touch+0.69*(open-touch);
  const off = release+0.13;
  const down = release+0.53;
  const settle = down+0.32;
  const smile = Math.max(reveal+0.55,release+0.27);
  const plant = touch*0.87;
  const bodies = [
    [0,261,223,2],[touch*0.31,258,229,4],[approach,266+hx*0.1,224,6],
    [plant,279+hx*0.36,220+hy*0.28,11],[touch,284+hx*0.42,217+hy*0.36,13],
    [feel,284+hx*0.42,219+hy*0.36,10],[effort,281+hx*0.42,223+hy*0.36,7],
    [heavy,270+hx*0.42,237+hy*0.36,-6],[open,267+hx*0.42,242+hy*0.36,-9],
    [release,268+hx*0.42,241+hy*0.36,-8],[off,264+hx*0.23,235+hy*0.21,-4],
    [down,265,226,6],[settle,268,220,4],[Math.min(5.93,settle+0.39),269,222,4],[6,269,223,4],
  ];
  const reach = [
    [0,327,326],[approach,333,328],
    [mix(approach,touch,0.46),359+hx*0.28,274+hy*0.29],
    [mix(approach,touch,0.78),390+hx*0.78,220+hy*0.79],
    [mix(approach,touch,0.93),407+hx,186+hy],[touch,421+hx,160+hy],
  ];
  const retreat = [
    [release,421+hx,220+hy],[release+0.044,410+hx,233+hy],
    [off,387+hx*0.81,256+hy*0.78],
    [mix(off,down,0.47),355+hx*0.40,310+hy*0.29],[down,334,330],
    [settle,329,334],[6,330,335],
  ];
  const backLeg = [
    [0,197,368,166,408,0],[plant,205+hx*0.09,367,166,408,0],
    [feel,206+hx*0.13,368,166,408,0],[open,190+hx*0.12,382,166,408,0],
    [release,191+hx*0.12,382,166,408,0],[off,197,372,166,408,0],
    [off+0.12,204,367,170,403,13],[down,221,362,193,393,-9],
    [down+0.14,218,373,209,408,0],[6,219,371,209,408,0],
  ];
  const frontLeg = [
    [0,265,371,248,408,0],[approach,266,371,248,408,0],
    [mix(approach,plant,0.57),284+hx*0.14,358,274+hx*0.17,394,-12],
    [plant,295+hx*0.18,367,293+hx*0.18,408,0],
    [feel,299+hx*0.18,368,293+hx*0.18,408,0],
    [open,300+hx*0.18,383,293+hx*0.18,408,0],
    [release,300+hx*0.18,383,293+hx*0.18,408,0],
    [down,296+hx*0.18,375,293+hx*0.18,408,0],[6,293+hx*0.18,371,293+hx*0.18,408,0],
  ];
  const angles = {upper:[],lower:[],hand:[]};
  const angleTimes = [...new Set([
    ...Array.from({length:241},(_,i)=>i/40),...bodies.map(row=>row[0]),...reach.map(row=>row[0]),
    ...retreat.map(row=>row[0]),...leverRows.map(row=>row[0]),...frontLeg.map(row=>row[0]),...backLeg.map(row=>row[0]),
  ])].sort((a,b)=>a-b);
  for (const t of angleTimes) {
    const free = t<touch ? reach : retreat;
    const held = t>=touch && t<=release;
    const x = held ? 421+hx : sample(free,t,1);
    const y = held ? sample(leverRows,t,1) : sample(free,t,2);
    const tilt = sample(bodies,t,3);
    const radians = tilt*Math.PI/180;
    const localX = (x-sample(bodies,t,1))/keeperScale-torsoPivot.x;
    const localY = (y-sample(bodies,t,2))/keeperScale-torsoPivot.y;
    const targetX = localX*Math.cos(radians)+localY*Math.sin(radians)+torsoPivot.x;
    const targetY = -localX*Math.sin(radians)+localY*Math.cos(radians)+torsoPivot.y;
    const {upper,lower} = armAngles(targetX,targetY,shoulder.x,shoulder.y);
    angles.upper.push({at:t,value:upper});
    angles.lower.push({at:t,value:lower});
    const angle = upper+lower+tilt;
    const wrist = t<touch ? mix(7, -9, smooth(clamp((t-approach)/(touch-approach))))
      : t<=release ? 3 : mix(-22,5,smooth(clamp((t-off)/(down-off))));
    angles.hand.push({at:t,value:wrist-angle*0.09});
  }
  const headTurns = [
    [0,-2],[touch*0.15,-3],[touch*0.37,16],[approach,11],[touch*0.72,-22],[touch,-24],
    [feel,-18],[effort,-12],[open,-2],
    [reveal+0.035,-2],[reveal+0.27,15],[reveal+0.53,10],[5.83,8],[6,9],
  ];
  const cues = (rows) => distinctTimes(rows).map(([at,drawing])=>({at,drawing}));
  const gaze = cues([[0,'default'],[touch*0.25,'flower'],[touch*0.57,'lever'],[effort,'strain'],
    [reveal+0.075,'flower'],[reveal+0.34,'soft'],[smile+0.10,'blink'],[smile+0.19,'smile']]);
  const tracks = {
    x:keys(bodies,1),y:keys(bodies,2),
    'parts.torso.rotation':keys(bodies,3),
    'parts.upper.rotation':angles.upper,
    'parts.lower.rotation':angles.lower,
    'parts.hand.rotation':angles.hand,
    'parts.head.rotation':keys(headTurns),
    'parts.head.y':keys([[0,1],[touch*0.34,6],[touch,-3],[effort,-1],[open,1],
      [reveal+0.28,5],[reveal+0.53,0],[6,1]]),
    'parts.backArm.rotation':keys([[0,5],[approach,8],[touch,-8],[feel,-8],[heavy,14],
      [release,14],[off,15],[down,-2],[settle,7],[6,6]]),
    'parts.scarf.rotation':keys([[0,0],[touch,3],[effort,-2],[heavy,-7],[open,-6],[release,-4],[down,2],[settle,0]]),
    'parts.scarfTail.rotation':keys([[0,1],[approach,0],[touch,17],[feel,12],[heavy,-15],[open,-13],
      [release,-8],[off,-5],[down,9],[settle,-2],[6,0]]),
    'parts.cheekLight.opacity':keys([[0,0],[reveal+0.10,0],[reveal+0.41,0.68],[6,0.63]]),
  };
  legMotion(tracks,angleTimes,bodies,backLeg,'back');
  legMotion(tracks,angleTimes,bodies,frontLeg,'front');
  return {
    id:'keeper',asset:'keeper',transform:{scaleX:keeperScale,scaleY:keeperScale},tracks,
    exposures:{
      gaze,pupil:gaze,
      mouth:cues([[0,'default'],[touch*0.25,'concern'],[effort,'effort'],[reveal+0.31,'ease'],[smile,'smile']]),
      hand:cues([[0,'default'],[mix(approach,touch,0.28),'spread'],[touch,'fist'],
        [firstTimeAfterRelease(release),'release'],[mix(off,down,0.58),'default']]),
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
  const vaporRows = [[0,318,194,0.32,0],[exhale*0.35,324,195,0.59,0.49],
    [exhale*0.68,338,194,0.87,0.48],[exhale,352,188,1.12,0]];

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
        'parts.rays.scaleY':keys([[0,0.14],[pull(0.48),0.14],[pull(0.95),0.46],
          [reveal,0.56],[reveal+0.26,0.94],[reveal+0.40,1]]),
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
        'parts.corolla.rotation':keys([[0,18],[touch,22],[reveal,20],[reveal+0.35,4],[reveal+0.64,-3],[reveal+0.94,2],[6,1]]),
        'parts.corolla.y':keys([[0,274],[reveal,274],[reveal+0.64,268],[reveal+0.94,270]]),
        'parts.petalRim.opacity':keys([[0,0],[reveal,0],[reveal+0.24,0.93]]),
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
        {id:'petalLight',position:'sunlitFlower',color:'#ffddae',radius:53,keys:keys([[0,0],[reveal,0],[reveal+0.27,0.51]])},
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
