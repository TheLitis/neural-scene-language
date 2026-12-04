const esc = (x) => String(x);
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
const mix = (a,b,p)=>a+(b-a)*p;
const path = (d,fill,stroke='#493c39',sw=2,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const line = (x1,y1,x2,y2,c,w=2,extra='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const ellipse=(x,y,rx,ry,fill,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
function apprentice(t){
  const gust=smooth((t-1.48)/.75), caught=smooth((t-2.85)/.48), delight=smooth((t-4)/.55);
  const lunge=gust*(1-caught*.25);
  const reach=smooth((t-1.5)/.55);
  const headX=mix(300,365,lunge), headY=mix(266,240,lunge);
  let s='';
  // torso and apron, body leans toward the open window
  s+=path(`M${headX-28} 320 Q${headX-5} 300 ${headX+25} 314 L${headX+72} 472 L${headX-87} 472 Q${headX-67} 374 ${headX-28} 320Z`,'#bd5942','#503b38',3);
  s+=path(`M${headX-27} 335 Q${headX+5} 323 ${headX+30} 341 L${headX+53} 454 L${headX-51} 454Z`,'#e1b776','#755441',2.5);
  s+=line(headX-28,352,headX+40,432,'#fff0cf',2);
  // neck and oversized hair silhouette
  s+=path(`M${headX-23} 272 L${headX-16} 321 Q${headX+7} 335 ${headX+27} 310 L${headX+16} 269Z`,'#d88d68','#68443b',2);
  s+=ellipse(headX,headY,46,53,'#e7b08a',`stroke="#68443b" stroke-width="3"`);
  s+=path(`M${headX-44} ${headY+1} Q${headX-62} ${headY-55} ${headX-8} ${headY-65} Q${headX+39} ${headY-76} ${headX+48} ${headY-27} Q${headX+27} ${headY-45} ${headX+14} ${headY-32} Q${headX+3} ${headY-13} ${headX-23} ${headY-20} Q${headX-31} ${headY+4} ${headX-44} ${headY+1}Z`,'#493a38','#493a38',2);
  // ear, face, attentive eyes become a smile in the final hold
  s+=ellipse(headX-34,headY+5,9,13,'#dd9b77','stroke="#9b6553" stroke-width="1.5"');
  s+=ellipse(headX+17,headY-2,3.8,5.2,'#352f32'); s+=ellipse(headX+18,headY-3.5,1.3,1.5,'white');
  s+=path(`M${headX+26} ${headY+14} Q${headX+34} ${headY+mix(17,25,delight)} ${headX+42} ${headY+mix(12,13,delight)}`,'none','#794a43',1.8);
  s+=ellipse(headX+28,headY+23,6,3,'#d98272','opacity=".5"');
  // reaching shoulder and sleeve; arm endpoints animate into the caught, then relax under whale
  s+=path(`M${headX+30} 334 Q${headX+69} 326 390 346 Q${mix(mix(402,445,reach),498,caught)} ${mix(mix(435,330,reach),306,caught)} ${mix(mix(435,483,reach),531,caught)} ${mix(mix(429,290,reach),274,caught)} L${mix(mix(446,497,reach),547,caught)} ${mix(mix(439,309,reach),300,caught)} Q${mix(mix(420,464,reach),518,caught)} ${mix(mix(436,342,reach),329,caught)} 393 377Z`,'#d8a072','#654940',2.5);
  s+=path(`M${mix(mix(435,483,reach),531,caught)} ${mix(mix(429,290,reach),274,caught)} Q${mix(500,548,caught)} ${mix(280,268,caught)} ${mix(mix(446,513,reach),558,caught)} ${mix(289,276,caught)} Q${mix(mix(450,521,reach),565,caught)} ${mix(294,282,caught)} ${mix(mix(446,531,reach),573,caught)} ${mix(288,272,caught)} Q${mix(mix(439,540,reach),583,caught)} ${mix(284,267,caught)} ${mix(mix(430,547,reach),587,caught)} ${mix(278,265,caught)} Q${mix(mix(426,551,reach),585,caught)} ${mix(266,260,caught)} ${mix(mix(425,539,reach),570,caught)} ${mix(264,260,caught)} Q${mix(mix(428,512,reach),548,caught)} ${mix(261,258,caught)} ${mix(mix(435,501,reach),537,caught)} ${mix(272,264,caught)}Z`,'#e8b38f','#684941',2);
  // sleeve cuff and wrist
  s+=path(`M468 303 Q481 292 495 298 L504 317 Q489 321 478 317Z`,'#c45a46','#68443d',2);
  return s;
}
function whale(t){
  const gust=smooth((t-1.55)/.5), caught=smooth((t-2.85)/.42), float=smooth((t-3.9)/.55);
  const startX=530,startY=426, caughtX=545,caughtY=262, endX=648,endY=207;
  const x=mix(mix(startX,570,gust),mix(caughtX,endX,float),caught);
  const y=mix(mix(startY,195,gust),mix(caughtY,endY,float),caught)+Math.sin(t*5)* (gust*(1-caught)*8+float*3);
  const rot=mix(mix(-3,-16,gust),mix(-8,8,float),caught);
  const ribbonStartX=x-62, ribbonStartY=y+20;
  // Ribbon always attaches to whale tail; a long arc in caught makes the hand-to-ribbon contact obvious.
  const hx=mix(0,0,caught); // kept explicit for the hand contact geometry below
  let ribbon;
  if(t<2.78){
    ribbon=`M${ribbonStartX} ${ribbonStartY} Q${x-100} ${y+34} ${x-106} ${y+82} Q${x-109} ${y+112} ${x-86} ${y+108}`;
  } else {
    ribbon=`M${ribbonStartX} ${ribbonStartY} Q${mix(x-80,548,caught)} ${mix(y+54,290,caught)} ${mix(x-35,560,caught)} ${mix(y+86,275,caught)} Q${mix(x-2,575,caught)} ${mix(y+100,267,caught)} ${mix(x+5,585,caught)} ${mix(y+85,270,caught)}`;
  }
  let s=path(ribbon,'none','#b8453d',5,'stroke-dasharray="none"');
  s+=`<g transform="translate(${x} ${y}) rotate(${rot})">`;
  // broad folded-paper body, tail fins and underside
  s+=path('M-80 2 Q-62 -29 -16 -28 Q22 -27 50 -11 L80 -31 L72 -4 L85 17 L51 7 Q15 35 -30 26 Q-62 20 -80 2Z','#4f91ad','#294f63',3);
  s+=path('M-31 16 Q4 27 48 5 Q35 30 1 36 L-27 28Z','#d4e5db','#4d7580',2);
  s+=path('M-80 2 L-51 -6 L-53 15Z','#70aec0','#294f63',2);
  s+=path('M-23 -24 L6 -5 L-19 -1Z','#8fc6d0','#47788a',1.5);
  s+=path('M6 -24 L23 -10 L0 -5Z','#8fc6d0','#47788a',1.5);
  s+=ellipse(37,-9,3.2,3.8,'#183b4b'); s+=ellipse(38,-10,1.1,1.2,'white');
  s+=path('M-12 20 Q12 25 32 15','none','#729d9b',1.3);
  s+=line(-47,-17,-30,-12,'#c7e4dc',1.5); s+=line(-6,13,16,19,'#ecf1de',1.2);
  s+=`</g>`;
  s+=`<circle cx="${x-62}" cy="${y+20}" r="3" fill="#cf5948"/>`;
  return s;
}
export function renderFrame(t){
  t=clamp(Number(t)||0,0,6);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">`;
  s+=`<defs>
    <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#dfc49b"/><stop offset="1" stop-color="#b98967"/></linearGradient>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9bc9d0"/><stop offset="1" stop-color="#d9ded0"/></linearGradient>
    <linearGradient id="light" x2="1" y2=".5"><stop stop-color="#fff5ca" stop-opacity=".05"/><stop offset="1" stop-color="#fff1b1" stop-opacity=".33"/></linearGradient>
    <pattern id="grain" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".65" fill="#563e32" opacity=".14"/><circle cx="14" cy="12" r=".55" fill="#fff1d2" opacity=".25"/></pattern>
    <filter id="soft"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>`;
  s+=rect(0,0,960,540,'url(#wall)');
  // beams and warm dusty texture
  s+=path('M0 55 L520 0 L560 0 L65 250Z','#ecd5ad','none',0,'opacity=".27"');
  s+=rect(0,0,960,540,'url(#grain)','opacity=".7"');
  // roof boards and rafters
  s+=path('M0 83 Q250 66 492 93','none','#9e745a',9); s+=path('M0 92 Q250 75 492 102','none','#ebd2a7',3);
  s+=path('M108 0 L151 0 L99 286 L57 301Z','#91664f','#704e42',3);
  s+=line(112,26,75,275,'#c29a72',3);
  // open gable window; exterior sky, distant roofs and frame
  s+=rect(640,45,282,281,'#725140'); s+=rect(651,56,260,260,'url(#sky)');
  s+=path('M651 262 Q727 230 783 251 Q841 219 911 253 L911 316 L651 316Z','#829b8c','none',0);
  s+=path('M651 281 Q714 256 770 271 L770 316 L651 316Z','#b39b78','none',0);
  s+=rect(775,56,8,260,'#825c45'); s+=rect(651,196,260,8,'#825c45');
  // swung-open shutter caughtes a diagonal gust
  s+=path('M647 53 L596 83 L610 291 L648 314Z','#aa7654','#704d40',3);
  for(let y=81;y<286;y+=37) s+=line(610,y,645,y+2,'#d0a47b',2);
  s+=rect(637,39,291,13,'#63483c'); s+=rect(637,316,291,12,'#63483c');
  // luminous air lane crossing the workroom, moving dashes establish window-to-left draft
  s+=path('M648 104 Q531 133 430 185 Q350 226 250 227 L249 270 Q383 266 485 220 Q570 182 650 165Z','url(#light)','none',0);
  const gust=smooth((t-1.45)/.45)*(1-smooth((t-3.15)/.45));
  for(let i=0;i<5;i++){
    const phase=((t*150+i*109)%500);
    const x=650-phase, y=135+i*31+Math.sin(t*8+i)*4;
    s+=path(`M${x} ${y} q-18 -9 -43 1 t-42 2`,'none','#ebf3dc',2,'opacity=".55"');
  }
  // rafters, storage and shelves
  s+=path('M0 351 L638 351 L638 368 L0 368Z','#805a45','#65483c',2);
  s+=line(0,368,638,368,'#e1b77f',3);
  s+=rect(28,281,105,66,'#947054','stroke="#694b3e" stroke-width="3"');
  s+=path('M24 282 L71 252 L139 282Z','#b3865e','#694b3e',3);
  s+=rect(39,296,78,43,'#c5a178');
  s+=rect(74,303,22,32,'#82959a','stroke="#5f5550" stroke-width="2"');
  // suspended jars and brushes
  s+=line(511,93,511,148,'#715244',2); s+=path('M496 149 Q511 143 526 149 L523 181 Q511 188 499 181Z','#a7b3a0','#6c5a4a',2,'opacity=".78"');
  s+=line(538,88,538,141,'#715244',2); s+=path('M535 141 L543 141 L549 180 L541 181Z','#c77c52','#67443b',2);
  // tabletop foreground
  s+=path('M0 443 Q235 422 474 440 Q706 456 960 421 L960 540 L0 540Z','#765343','#563e37',3);
  s+=path('M0 451 Q251 433 477 450 Q700 466 960 432','none','#c99a6c',4);
  s+=path('M0 523 Q228 497 438 514 M657 510 Q790 521 960 490','none','#4e3b36',3,'opacity=".42"');
  // clutter: open notebook, tools, wood shavings
  s+=path('M125 430 Q177 407 222 424 L235 463 Q178 449 133 472Z','#e7d3a9','#755847',2);
  s+=path('M179 416 Q198 413 222 424 L235 463 Q207 453 190 454Z','#f1e4c4','#9d7958',1.5);
  for(let i=0;i<4;i++) s+=line(145,432+i*7,180,425+i*7,'#ad8e6e',1);
  s+=path('M76 453 Q102 416 113 437 Q120 451 91 461 Q111 431 119 452 Q117 468 88 466Z','none','#d2a86f',3);
  s+=path('M858 426 L881 384 L892 387 L877 433Z','#956a4e','#5e453b',2);
  s+=path('M878 385 L888 361 L899 365 L892 389Z','#c3a36a','#5e453b',2);
  s+=line(841,434,866,407,'#5f6361',4); s+=path('M836 438 L847 426 L852 430 L842 442Z','#c2a474','#5f4a3e',1);
  // apprentice behind the table, then whale and foreground interaction
  s+=apprentice(t);
  // table edge foreground covers lower body
  s+=path('M0 470 Q234 452 470 469 Q706 484 960 451 L960 540 L0 540Z','#694c40','none',0,'opacity=".96"');
  s+=path('M0 471 Q234 453 470 470 Q706 485 960 452','none','#d1a273',4);
  // folded paper scraps and near-side hand at table initially; caught hand sits above table at 3s
  s+=path('M250 451 L298 425 L341 447 L302 471Z','#bad0c6','#607b79',2);
  s+=line(264,451,300,432,'#f1e7ca',1.5); s+=line(300,432,325,450,'#f1e7ca',1.5);
  s+=whale(t);
  // final floating shadow and celebratory glint motes
  const hold=smooth((t-4)/.6);
  if(hold>0){
    s+=ellipse(652,306,53,7,'#617c78',`opacity="${.12*hold}" filter="url(#soft)"`);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+t*.22, cx=654+Math.cos(a)*72, cy=216+Math.sin(a)*44;
      s+=`<circle cx="${cx}" cy="${cy}" r="${1.5+hold*.8}" fill="#fff0bf" opacity="${.45*hold}"/>`;
    }
  }
  // print-like soft vignette and fine grain overlay
  s+=`<rect width="960" height="540" fill="none" stroke="#493b38" stroke-width="18" opacity=".12"/>`;
  s+='</svg>';
  return s;
}
