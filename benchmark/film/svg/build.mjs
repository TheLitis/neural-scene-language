import { writeFileSync } from 'node:fs';

const rect = (x,y,w,h,fill='#101b23',extra='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const p = (d,fill,extra='') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const c = (x,y,r,fill,extra='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const e = (x,y,rx,ry,fill,extra='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const g = (body, extra='') => `<g ${extra}>${body}</g>`;
const range = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');

const defs = `
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0b1824"/><stop offset=".58" stop-color="#374553"/><stop offset="1" stop-color="#b58a78"/></linearGradient>
<linearGradient id="ground" x2="0" y2="1"><stop stop-color="#495159"/><stop offset=".47" stop-color="#202d38"/><stop offset="1" stop-color="#111820"/></linearGradient>
<linearGradient id="stone" x2="1" y2="0"><stop stop-color="#26343c"/><stop offset=".8" stop-color="#18242c"/><stop offset="1" stop-color="#101923"/></linearGradient>
<linearGradient id="roof" x2="0" y2="1"><stop stop-color="#11151d"/><stop offset="1" stop-color="#24363d"/></linearGradient>
<linearGradient id="coat" x2="1" y2=".8"><stop stop-color="#293b45"/><stop offset=".47" stop-color="#22313a"/><stop offset="1" stop-color="#101b25"/></linearGradient>
<linearGradient id="door" x2="1" y2=".5"><stop stop-color="#152a32"/><stop offset=".6" stop-color="#35464a"/><stop offset="1" stop-color="#162730"/></linearGradient>
<linearGradient id="beam" x2="1" y2="0"><stop stop-color="#ffd18a" stop-opacity=".29"/><stop offset="1" stop-color="#fbbf71" stop-opacity="0"/></linearGradient>
<linearGradient id="beamBack" x2="0" y2="0" x1="1"><stop stop-color="#ffd18a" stop-opacity=".36"/><stop offset="1" stop-color="#fbbf71" stop-opacity="0"/></linearGradient>
<linearGradient id="spill" x2="0" y2="1"><stop stop-color="#91f3e4" stop-opacity=".38"/><stop offset="1" stop-color="#4cd4c9" stop-opacity="0"/></linearGradient>
<radialGradient id="cyan"><stop stop-color="#a1fff1" stop-opacity=".75"/><stop offset=".24" stop-color="#61efd7" stop-opacity=".43"/><stop offset="1" stop-color="#3fcbb7" stop-opacity="0"/></radialGradient>
<radialGradient id="amber"><stop stop-color="#ffdea0" stop-opacity=".92"/><stop offset=".24" stop-color="#ffc372" stop-opacity=".52"/><stop offset="1" stop-color="#d89c51" stop-opacity="0"/></radialGradient>
<radialGradient id="vignette"><stop offset=".28" stop-color="#08111a" stop-opacity="0"/><stop offset=".76" stop-color="#05101b" stop-opacity=".05"/><stop offset="1" stop-color="#02070c" stop-opacity=".56"/></radialGradient>
<pattern id="brick" width="72" height="32" patternUnits="userSpaceOnUse"><path d="M0 0H72 M0 16H72 M0 32H72 M0 0V16 M36 16V32 M72 0V16" fill="none" stroke="#90a5a4" stroke-opacity=".16"/><path d="M2 3H67 M39 20H66" stroke="#081017" stroke-opacity=".19"/></pattern>
<pattern id="grit" width="41" height="31" patternUnits="userSpaceOnUse"><path d="M1 4h3m8 17h1m17-16h4m-9 8h1m14 14h1m-20 1h2m-13-15h2m24 3h2" stroke="#b3bfbb" stroke-opacity=".16" stroke-width=".6"/><path d="M4 20h4m15-16h2m10 22h3m-14-6h2" stroke="#06141d" stroke-opacity=".24" stroke-width="1"/></pattern>
`;

const baseScript = `
const by=id=>document.getElementById(id);
const set=(id,name,value)=>by(id).setAttribute(name,String(value));
const tr=(id,value)=>set(id,'transform',value);
const o=(id,value)=>set(id,'opacity',value);
const clamp=(v)=>Math.max(0,Math.min(1,v));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const pulse=(t,at)=>Math.max(0,1-Math.abs(t-at)/.19);
const walk=(id,t,amount)=>{const w=Math.sin(t*9)*amount;tr(id+'legA','rotate('+w+' -5 -37)');tr(id+'legB','rotate('+(-w)+' 6 -37)');};
const tail=(id,t,amount)=>set(id+'tail','d','M -13,-75 Q -34,'+(-72+amount*Math.sin(t*4))+' -49,'+(-62+amount*Math.sin(t*4+1))+' L -48,'+(-54+amount*Math.sin(t*4+1))+' Q -31,'+(-62+amount*Math.sin(t*4))+' -10,-68 Z');
const stagger=(id,t,amount)=>{const w=Math.sin(t*7)*amount;tr(id+'legA','rotate('+w+' -8 -41)');tr(id+'legB','rotate('+(-w*.8)+' 5 -40)');};
`;

function film(body, code, number) {
  const overlay = rect(0,0,960,540,'url(#grit)','opacity=".22"') + rect(0,0,960,540,'url(#vignette)','pointer-events="none"')
    + p('M0 4H960M0 536H960','none','stroke="#02070c" stroke-width="8"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><title>Under the Third Streetlight — Shot ${number}</title><defs>${defs}</defs>${body}${overlay}<script><![CDATA[
${baseScript}
function paint(t){${code}}
let controlled=false;
window.renderFrame=t=>{controlled=true;paint(Math.max(0,Math.min(6,t)))};
paint(0);
const start=performance.now();
function play(now){if(controlled)return;paint(((now-start)/1000)%6);requestAnimationFrame(play);}
requestAnimationFrame(play);
]]></script></svg>`;
}

function hero(id='hero', canCoverLantern=false) {
  const beams=p('M25 -50 213 -83 206 -4Z','url(#beam)');
  return g(
    g(beams + e(26,-49,48,38,'url(#amber)'),`id="${id}light"`)
    + e(-3,0,26,4,'#0c1820','opacity=".6"')
    + g(p('M-16 -46 -4 -43 1 -21 -7 -3 -20 -1 -26 -4 -18 -8 -13 -24Z','#182831')
        + p('M-18 -9 -6 -11 -3 0 -19 0 -26 -4Z','#0a151d'),`id="${id}legB"`)
    + g(p('M0 -46 15 -47 17 -24 13 -7 25 -2 23 1 4 0 2 -6 6 -21 -1 -31Z','#273a43')
        + p('M5 -12 15 -11 15 -6 25 -2 23 1 4 0 2 -6Z','#0c1822')
        + p('M6 -30 11 -23 10 -16','none','stroke="#627778" opacity=".42"'),`id="${id}legA"`)
    + p('M-18 -77 Q-34 -73 -34 -62 L-30 -42 -17 -43 -12 -61Z','#0e2029')
    + p('M-31 -66 -24 -67 -22 -54 -29 -51Z','#4a5550')
    + p('M-14 -76 Q-5 -81 8 -76 L19 -65 15 -49 22 -39 7 -39 2 -42 -5 -37 -20 -39 -16 -51 -22 -67Z','url(#coat)','stroke="#61716f" stroke-opacity=".46" stroke-linejoin="round"')
    + p('M-17 -69 -10 -54 -10 -40 M7 -68 9 -49 16 -45','none','stroke="#729090" stroke-opacity=".4" stroke-width="1"')
    + p('M-19 -53 -10 -55 -8 -49 -18 -47Z','#141e27')
    + p('M-20 -71 -14 -73 4 -52 0 -49Z','#5d6250')
    + p('M5 -68 Q8 -70 13 -66 L21 -54 31 -55 33 -50 22 -48 17 -50 9 -58Z','#374851')
    + p('M28 -55 34 -55 37 -52 34 -49 28 -50Z','#bd9471')
    + g(p('M32 -50 32 -54 36 -54 36 -50','none','stroke="#8d886e" stroke-width="1"')
        + rect(31,-50,8,9,'#231e1f','rx="1"') + rect(33,-48,4,5,'#ffda88','rx="1"') + p('M32 -41H39','none','stroke="#e1ae6b"'),
        `id="${id}lantern"`)
    + (canCoverLantern ? g(p('M-10 -66 -4 -68 7 -52 28 -48 32 -51 39 -51 41 -45 39 -42 32 -43 23 -43 3 -46 -3 -48Z','#253641','stroke="#4a666a" stroke-width=".7"')
      + p('M31 -49 36 -52 42 -50 42 -47 40 -44 34 -43 30 -45Z','#9a7f68'),`id="${id}cover" opacity="0"`) : '')
    + g(p('M-16 -78 -20 -84 -20 -93 Q-17 -103 -7 -104 L4 -103 12 -99 15 -93 20 -90 15 -88 14 -81 7 -78 6 -74 -7 -76Z','#1b2b35')
        + p('M-9 -101 4 -101 11 -97 14 -92 18 -90 13 -87 12 -82 7 -80 1 -83 -4 -93Z','#b38b72')
        + p('M-18 -89 Q-22 -100 -10 -105 Q3 -108 12 -99 L11 -95 3 -97 -3 -96 -8 -87 -11 -80 -15 -81Z','#15232e')
        + p('M-18 -92Q-19 -101 -10 -103L2 -103','none','stroke="#718684" stroke-opacity=".46"')
        + p('M7 -92 11 -92 M8 -85 13 -85','none','stroke="#40352f" stroke-width="1"'),
        `id="${id}head"`)
    + p('M-14 -78 Q0 -74 11 -78 L12 -70 5 -67 -11 -68 -16 -72Z','#eb6c37')
    + p('M-13 -75 Q-34 -72 -49 -62 L-48 -54 Q-31 -62 -10 -68Z','#e37140',`id="${id}tail"`)
    + p('M-13 -75 1 -72 10 -75','none','stroke="#ffc482" stroke-opacity=".8" stroke-width="1.2"'),
    `id="${id}"`);
}

function infected(id, tone='#18272b') {
  return g(
      g(p('M-19 -43 -5 -44 -7 -26 -13 -12 -20 -4 -28 -3 -27 -7 -19 -12 -16 -27Z',tone)
      + p('M-24 -6 -16 -8 -14 -3 -17 0 -32 0 -33 -3Z','#09131b'),`id="${id}legB"`)
      + g(p('M-5 -43 11 -43 5 -28 10 -11 20 -4 18 0 4 -1 -2 -5 -4 -17 -9 -28Z',tone)
      + p('M0 -10 8 -11 20 -4 18 0 3 0Z','#0b151c'),`id="${id}legA"`)
      + p('M-24 -76 -11 -86 2 -86 11 -80 20 -61 14 -51 17 -43 8 -39 3 -43 -6 -40 -18 -45 -23 -44 -25 -60Z',tone,'stroke="#607775" stroke-opacity=".35" stroke-width="1.3"')
      + p('M-23 -72 -28 -62 -30 -45 -25 -38 -22 -40 -24 -47 -20 -57 -15 -67Z','#16252c')
      + p('M9 -80 19 -74 26 -57 30 -47 26 -39 21 -40 24 -46 20 -52 13 -59 5 -67Z','#23343a')
      + p('M-16 -70 -9 -66 -11 -56 -19 -52 M-4 -80 3 -64 0 -51 M10 -62 12 -52','none','stroke="#718278" stroke-opacity=".45" stroke-width="1.15"')
      + g(p('M-11 -83 -7 -89 -6 -96 Q-8 -104 0 -108 8 -112 16 -106 L21 -101 20 -96 23 -92 18 -90 17 -85 11 -84 8 -78Z','#3a494c')
        + p('M-5 -98 -7 -104 0 -110 9 -110 17 -105 20 -101 13 -102 7 -100 5 -95 1 -94 -1 -89Z','#142026')
        + p('M12 -98 17 -97 M11 -87 17 -88','none','stroke="#96a296" stroke-opacity=".42" stroke-width="1"'),
      `id="${id}head"`),`id="${id}"`);
}

function facade(x,y,w,h,shade) {
  return rect(x,y,w,h,shade) + rect(x,y,w,h,'url(#brick)','opacity=".64"')
    + range(4,i=>range(3,j=> {
      const xx=x+w*(.09+.24*i), yy=y+19+j*47;
      return rect(xx,yy,w*.13,24,'#0c1a21') + rect(xx+2,yy+2,w*.13-4,9,'#425559','opacity=".38"')
       + p(`M${xx+w*.065} ${yy}v24M${xx} ${yy+12}h${w*.13}`,'none','stroke="#0e1e27" stroke-width="1"');
    }));
}

const street = rect(0,0,960,540,'url(#sky)')
 + p('M0 206 217 169 360 172 402 168 421 133 432 132 432 171 493 170 493 143 539 143 541 165 604 177 690 165 960 171V320H0Z','#394854')
 + p('M0 245 149 190 262 192 306 160 340 164V194L361 188V150L386 142 395 192 456 189 470 183 496 191 562 180 570 134 581 133 584 185 625 191 806 176 960 191V308H0Z','#273843')
 + p('M0 379 419 221 612 222 960 343V540H0Z','url(#ground)')
 + p('M0 403 420 224 448 225 214 540H0Z','#35434a')
 + p('M960 382 595 224 570 225 706 540H960Z','#36434b')
 + p('M0 435 441 223M116 540 448 224M960 414 580 224M835 540 566 225','none','stroke="#728383" stroke-opacity=".42" stroke-width="2"')
 + p('M274 540Q370 371 493 226M372 540Q437 354 506 226M666 540Q653 366 550 226M725 540Q680 374 558 226','none','stroke="#0e1b21" stroke-width="9" stroke-opacity=".83"')
 + p('M280 540Q370 365 494 226M377 540Q436 353 506 226M663 540Q651 367 550 226M721 540Q682 372 558 226','none','stroke="#788b8d" stroke-width="2" stroke-opacity=".52"')
 + range(14,i=>{const t=(i+1)/15;const y=231+288*t*t;return p(`M${491-184*t*t} ${y}l${7+84*t*t} 1 M${552+113*t*t} ${y}l${9+55*t*t} 1`,'none','stroke="#899598" stroke-opacity=".17" stroke-width="2"');})
 + facade(0,30,187,276,'#18262f') + p('M187 30 329 126V251L187 306Z','#26363f')
 + range(4,i=>p(`M${195+i*25} ${62+i*17}l15 9v35l-15 -6Z`,'#0f1f28'))
 + p('M0 28H186L317 117 318 127 182 47H0Z','#101a25')
 + p('M0 174H188L313 214 314 221 183 190H0Z','#152530')
 + p('M0 278 192 273 311 240V256L182 299H0Z','#19232b')
 + facade(782,47,194,249,'#1b2b33') + p('M777 50 687 115V253l90 41Z','#2d4148')
 + p('M579 176 649 140H814L835 180 834 294 597 260 580 264Z','#1b2a34')
 + p('M598 180 647 153H805L813 165 807 253 598 260Z','#33444b')
 + p('M590 176 644 141H812L827 173 812 170 799 155 646 155 593 187Z','#182933')
 + rect(677,177,71,55,'#111f25','stroke="#6d7773" stroke-width="3"')
 + rect(681,181,63,46,'#263b42')
 + g(e(714,204,107,79,'url(#cyan)') + rect(681,181,63,46,'#84ffe0','opacity=".68"'), 'id="distress"')
 + p('M704 181v46m18-46v46m-41-22h63','none','stroke="#253a40" stroke-width="2"')
 + p('M756 236 756 200 793 201 793 252','none','stroke="#0f2028" stroke-width="8"')
 + p('M629 252 822 256 836 270 630 266Z','#64716b','opacity=".55"')
 + p('M247 108Q501 161 801 86 M175 132Q480 195 803 118 M399 200Q481 219 574 199','none','stroke="#0b1922" stroke-width="2" opacity=".83"')
 + p('M392 224V90l6-14h26m31 148V135l4-16h15m138 106V103l-4-10h-23','none','stroke="#172530" stroke-width="3"')
 + c(424,76,2,'#ac9882') + c(474,119,1.4,'#a69583') + c(585,93,1.5,'#a3988a')
 + p('M0 363 61 339 116 345 148 360 146 394 0 436Z','#14232e')
 + p('M0 373 64 348 116 352 139 365 134 380 0 410Z','#293c44')
 + p('M9 379 68 354 91 356 88 372 12 397Z M96 357 123 362 133 369 96 374Z','#52636a')
 + p('M0 412 144 378 146 390 0 434Z','#0d1720')
 + p('M0 424 5 436 48 421 52 411Z M100 393 106 402 125 394 131 385Z','#768484','opacity=".43"')
 + g(e(584,268,283,76,'#99b6bb','opacity=".08"')+e(330,318,320,49,'#b7c0bf','opacity=".055"'),'id="mist"')
 + g(rect(557,219,64,3,'#9cc8be'), 'id="cyanRoad" opacity=".16"')
 + infected('streetZ1','#27383e') + infected('streetZ2','#39484a') + infected('streetZ3','#273a3d')
 + hero()
 + p('M0 0H36L28 133 34 266 21 348 0 353Z M955 0H960V540H948Z','#090f19','opacity=".88"');

const shot1 = film(street,`
const green=Math.max(pulse(t,1.46),pulse(t,2.24),pulse(t,3.04));
o('distress',.03+green*.96);o('cyanRoad',green*.23);
tr('mist','translate('+(t*11)+' 0)');
[['streetZ1',491,261,.39,10],['streetZ2',575,255,.43,-10],['streetZ3',530,242,.28,5]].forEach(([id,x,y,s,dx],i)=>{
tr(id,'translate('+(x+dx*t)+' '+(y+Math.sin(t*6+i)*1.5)+') scale('+s+') rotate('+(Math.sin(t*4+i)*7)+')');
stagger(id,t+i*.4,15);tr(id+'head','rotate('+(Math.sin(t*4+i)*11)+' 3 -86)');
});
const first=smooth(0,2.15,t),deeper=smooth(3.12,6,t),settle=smooth(1.33,2.35,t);
const hx=306+123*first+146*deeper, hy=468-11*first-122*deeper, scale=.91-.24*deeper;
tr('hero','translate('+hx+' '+(hy-Math.abs(Math.sin(t*9))*1.6*(1-settle+deeper))+') scale('+scale+')');
walk('hero',t,22*(1-settle+deeper));tail('hero',t,4+4*deeper);
tr('herohead','rotate('+(-10*Math.max(0,settle-deeper))+' 0 -77)');
o('herolight',.44+.10*Math.sin(t*3));
`,1);

function vents(x,y,w,n) {
  return rect(x,y,w,42,'#0c1b22','stroke="#526462" stroke-width="2"')+
    range(n,i=>p(`M${x+4} ${y+6+6*i}h${w-8}`,'none','stroke="#708780" stroke-opacity=".46" stroke-width="2"'));
}

const entry = rect(0,0,960,540,'#111e29')
 + p('M0 44 390 93 578 35 960 0V540H0Z','url(#stone)')
 + rect(0,0,960,540,'url(#brick)','opacity=".65"')
 + p('M0 420 960 397V540H0Z','url(#ground)')
 + p('M0 455 960 427 M0 489 960 452 M0 528 960 483','none','stroke="#5f7478" stroke-opacity=".32" stroke-width="2"')
 + p('M0 414 960 392v10L0 428Z','#10202b')
 + p('M125 0 173 5 190 426 145 432Z','#101f28')
 + p('M168 0 188 3 208 424 189 426Z','#526461','opacity=".35"')
 + p('M185 0H206L220 427H206Z','#0d1921')
 + vents(259,124,153,6) + p('M342 172v145h117v63','none','stroke="#0b171f" stroke-width="8"')
 + p('M343 172v144h117v63','none','stroke="#65736d" stroke-opacity=".32" stroke-width="2"')
 + p('M515 112 826 78 867 407 530 424Z','#3a4b4d')
 + p('M537 126 816 98 842 399 554 407Z','#0a151c')
 + p('M529 123 818 88 822 102 537 134Z','#60706a')
 + g(p('M809 112 818 114 843 397 826 400Z','#a0ffeb')
    + p('M825 397 841 397 932 523 736 500Z','url(#spill)')
    + e(828,309,151,108,'url(#cyan)'), 'id="crack" opacity="0"')
 + g(p('M545 134 821 110 833 391 562 406Z','url(#door)','stroke="#50645d" stroke-width="2"')
    + p('M559 147 810 123 820 381 576 395Z','none','stroke="#68817e" stroke-opacity=".55" stroke-width="2"')
    + p('M570 165 797 146 803 235 575 251Z','#172832','stroke="#71817b" stroke-opacity=".4"')
    + p('M581 172 790 155 796 222 585 237Z','#1c323b')
    + p('M591 180 698 177 785 162','none','stroke="#8ba69e" stroke-opacity=".18"')
    + p('M589 260 795 247 802 362 591 371Z','none','stroke="#98a19a" stroke-opacity=".19"')
    + p('M573 272 813 256M577 357 816 346','none','stroke="#152730" stroke-width="3"')
    + p('M590 311h37l6 9-9 7h-35Z','#0e1c24')+p('M600 315h25v6h-25Z','#85968a')+p('M603 316h18','none','stroke="#c2c4ac"'),
    'id="doorleaf"')
 + p('M822 85 850 83 875 409 845 417Z','#1c3038')+p('M823 87 832 86 858 410 845 416Z','#62746c','opacity=".48"')
 + p('M524 413 870 402 887 410 523 429Z','#66706b','opacity=".7"')
 + p('M499 0 538 0 541 415 516 427Z','#1a2b35') + p('M529 0h8l6 416-9 4Z','#576460','opacity=".45"')
 + rect(467,139,23,66,'#1e2d31','stroke="#566560"')+p('M473 147h8v8h-8Z M473 159h8v8h-8Z','#586c66')
 + g(e(390,382,121,125,'url(#amber)'), 'id="wallGlow" opacity=".30"')
 + hero('hero',true)
 + g(p('M-66 16 -54 6 -29 17Q-13 6 0 0Q18 -8 34 0L45 13 40 20 24 24 16 15 0 16Q-15 24-31 31L-59 32Z','#263845','stroke="#62716e" stroke-width="1"')
    + p('M-57 13 -30 24 -4 13 14 8','none','stroke="#547171" stroke-opacity=".6"')
    + p('M38 10h10l4 4-4 9-8-4Z','#be9c7d'),'id="hand" opacity="0"')
 + infected('passing','#142028')
 + p('M0 2 80 0 87 128 65 302 74 424 38 540H0Z','#0b141e')
 + p('M903 0H960V540H889L899 431 913 404 914 271Z','#09141d');

const shot2 = film(entry,`
const hide=smooth(.68,1.3,t),recover=smooth(3.40,4.0,t),reach=smooth(4.17,4.88,t),open=smooth(4.94,5.84,t);
const hx=405+23*hide+58*reach,hy=439+7*hide-10*reach;
tr('hero','translate('+hx+' '+hy+') scale(1.62)');
tr('herohead','rotate('+(-5+10*hide-16*reach)+' 0 -75)');tail('hero',t,3);
o('herolight',.68*(1-.98*hide+.73*recover)*(1-.9*reach));o('herolantern',1-.65*hide+.59*recover);
o('herocover',hide*(1-recover));
o('wallGlow',.4*(1-.94*hide+.6*recover)*(1-.85*reach));
tr('doorleaf','translate('+(-18*open)+' '+(2*open)+') skewY('+(-1.6*open)+')');
o('crack',open*.92);o('hand',reach);
tr('hand','translate('+(485+64*reach)+' '+(340-34*reach)+') rotate('+(-12+8*reach)+')');
const z=smooth(.98,3.68,t);
tr('passing','translate(' + (-159+1215*z) + ' 557) scale(2.40) rotate('+(Math.sin(t*5)*3)+')');
stagger('passing',t,17);tr('passinghead','rotate('+(9+Math.sin(t*4)*6)+' 3 -86)');
`,2);

const interior = rect(0,0,960,540,'#101d27')
 + p('M0 0H960V305L603 359 226 341 0 286Z','url(#stone)')
 + p('M0 0H960V142L705 160 281 146 0 171Z','url(#roof)')
 + p('M0 449 315 324 668 313 960 434V540H0Z','url(#ground)')
 + range(9,i=>{const xx=105+i*88;return p(`M${xx} 0l${(5-i)*14} 136 -13 3 -73 -139Z`,'#0a161e');})
 + p('M0 113H960v15H0Z M173 313 811 301 861 319 150 329Z','#0e1d26')
 + p('M0 126H960 M152 323 840 309','none','stroke="#68817b" opacity=".36" stroke-width="3"')
 + range(8,i=>p(`M${116+i*102} 180h82v100h-82Z`,'#182f39','stroke="#54716f" stroke-opacity=".4" stroke-width="3"'))
 + range(8,i=>{const x=120+i*102;return p(`M${x} 187H${x+74}v21h-74Z M${x} 236H${x+74}v35h-74Z`,'#0b202b')+p(`M${x+36} 184v88`,'none','stroke="#41616a"');})
 + p('M0 495 407 320M230 540 485 316M910 540 655 312','none','stroke="#0a1823" stroke-width="12"')
 + p('M0 489 406 318M240 540 487 316M901 540 652 313','none','stroke="#5b7680" stroke-opacity=".55" stroke-width="2.5"')
 + range(10,i=>{const t=i/10,y=333+205*t*t;return p(`M${377-356*t*t} ${y}h${81+173*t*t}`,'none','stroke="#6f8384" stroke-opacity=".28" stroke-width="2"');})
 + p('M95 147 193 141 236 348 115 412Z','#0e1d27')
 + p('M114 154 173 149 216 339 128 379Z','#657272')
 + p('M122 162 169 155 203 329 132 360Z','#3a5a61')
 + p('M145 345 192 330 387 517 248 501Z','url(#spill)','opacity=".48"')
 + g(e(0,8,210,153,'url(#cyan)','opacity=".36"')+p('M-16 -4H16L11 7h-22Z','#a1fff0')
    + p('M-21 -10H21L15 -4H-15Z','#23383e')+e(0,0,75,47,'url(#cyan)'),'id="movLamp"')
 + p('M503 35 503 154','none','stroke="#bacdc3" stroke-opacity=".74" stroke-width="2.15" id="wire"')
 + c(502,37,5,'#3b4e54')
 + infected('innerOne','#304745') + infected('innerTwo','#25393b') + infected('innerThree','#223039')
 + p('M475 0 510 0 519 449 465 458 476 265Z','#0c202a')
 + p('M507 0 512 0 520 447 506 451Z','#506e6c','opacity=".72"')
 + p('M468 353 520 349v14l-52 4Z','#304a4c')
 + p('M460 456 519 449 542 464 455 473Z','#11232c')
 + hero()
 + p('M0 0H57l-6 347 36 42-9 151H0Z M904 0H960V540H880l18-158 16-142Z','#091722')
 + p('M49 218h12l-10 128 30 41','none','stroke="#71857d" stroke-opacity=".33" stroke-width="3"');

const shot3 = film(interior,`
const wave=Math.sin((t+.15)*2.46), x=498+wave*86, y=168-15*wave*wave;
set('wire','d','M502 37 Q'+(503+wave*31)+' 80 '+x+' '+(y-10));
tr('movLamp','translate('+x+' '+y+') rotate('+(wave*-11)+')');
const turn=smooth(3.18,4.13,t);
[['innerOne',638,369,1.07],['innerTwo',710,359,.92],['innerThree',805,386,1.17]].forEach(([id,x,y,s],i)=>{
const move=smooth(4.17+i*.12,5.83,t);
tr(id,'translate('+(x-move*(18+i*5))+' '+(y+move*4)+') scale('+s+') rotate('+(-2+turn*(i-1)*3)+')');
tr(id+'head','translate('+(-14*turn)+' '+(-6*turn)+') scale('+(1-1.6*turn)+' 1) rotate('+(5+turn*11)+' 3 -86)');
stagger(id,t+i*.2,move*6);
});
const enter=smooth(.36,2.7,t),pay=smooth(2.5,3.25,t);
tr('hero','translate('+(149+158*enter)+' '+(386+60*enter)+') scale('+(0.78+.29*enter)+')');
tr('herohead','rotate('+(-16*pay)+' 0 -76)');walk('hero',t,16*enter*(1-enter)*4);tail('hero',t,3);
o('herolight',.52-.26*pay);
`,3);

const trap = rect(0,0,960,540,'#0d1a26')
 + p('M0 0 960 0 960 463 0 508Z','url(#stone)')
 + p('M0 0H960V111L539 140 0 176Z','#13252e')
 + p('M0 385 654 320 960 377V540H0Z','url(#ground)')
 + p('M0 490 660 381 766 380 361 540Z','#172731')
 + p('M0 489 654 378 M238 540 745 385 M0 456 651 375','none','stroke="#64807f" stroke-opacity=".37" stroke-width="2"')
 + rect(0,114,570,253,'url(#brick)','opacity=".65"')
 + p('M0 184 347 149 548 162 555 193 0 217Z','#0d1d27')
 + p('M0 212 555 190','none','stroke="#71837b" stroke-opacity=".36" stroke-width="3"')
 + p('M135 243 314 225 319 331 127 355Z','#0a1823')
 + p('M146 254 299 239v19l-154 17Z M142 283 304 265v8l-162 18Z M142 303 305 284l-1 7-163 20Z','#2b4952')
 + p('M0 367 546 305 544 324 0 397Z','#0d1d26')
 + p('M580 109 926 81 930 418 622 421Z','#44575a')
 + p('M606 126 902 105 908 398 640 405Z','#0c2129')
 + g(p('M609 128 896 108 905 398 640 404Z','#8cb7ad')
     + p('M611 138 893 118 905 397 641 404Z','url(#spill)')
     + p('M695 399 905 393 960 485 385 523Z','url(#spill)')
     + p('M619 195 895 149 903 201 631 216Z','#d4e5cf','opacity=".29"'),'id="outsideLight"')
 + g(p('M649 121 928 94 936 416 672 423Z','url(#door)','stroke="#65756f" stroke-width="3"')
     + p('M661 136 918 109 924 394 684 408Z','none','stroke="#5b7472" stroke-opacity=".57" stroke-width="2"')
     + p('M678 169 904 149 906 238 687 256Z','#132831')
     + p('M698 172 898 158 898 224 704 244Z','#274049')
     + p('M685 268 907 250 910 263 686 281Z','#10242b')
     + p('M687 347 918 330 920 339 688 360Z','#142831')
     + p('M697 269 906 255 M694 361 911 347','none','stroke="#7a888b" stroke-opacity=".49" stroke-width="2"')
     + p('M680 292h27l4 6-7 5h-23Z','#647971'), 'id="closing"')
 + p('M912 90 948 77 958 427 924 431Z','#152730')
 + p('M917 88 927 85 937 425 928 428Z','#587170','opacity=".52"')
 + p('M576 96 615 91 652 418 625 431Z','#172c34')
 + p('M589 95 600 92 643 419 632 423Z','#4b6664')
 + p('M615 421 933 416 948 426 598 438Z','#567474','opacity=".58"')
 + g(e(142,328,270,169,'url(#amber)'), 'id="darkWarm" opacity=".2"')
 + hero()
 + infected('lurker','#26383c')
 + p('M0 0H46l13 235-17 153 38 152H0Z M946 0h14v540h-34l8-94Z','#091821')
 + p('M0 511 193 472 223 502 200 540H0Z','#07121c','opacity=".78"');

const shot4 = film(trap,`
const retreat=smooth(.25,5.8,t), shutting=smooth(.48,5.9,t), step=smooth(1.54,5.8,t),look=smooth(2.12,3.7,t);
const scale=1.49-.18*retreat;
tr('hero','translate('+(548+164*retreat)+' '+(471-35*retreat+2.4*Math.abs(Math.sin(t*9)))+') scale('+(-scale)+' '+scale+')');
walk('hero',t,13*(1-.82*retreat));tail('hero',t,5);tr('herohead','rotate('+(7-20*look)+' 0 -76)');
o('herolight',.7+.12*Math.sin(t*4)-.21*shutting);o('darkWarm',.24+.14*Math.sin(t*3));
tr('closing','translate('+(231-231*shutting)+' 0)');
o('outsideLight',.81-.57*shutting);
tr('lurker','translate('+(-66+373*step)+' '+(540-9*step)+') scale('+(1.52+.58*step)+') rotate('+(-4+4*Math.sin(t*4))+')');
stagger('lurker',t,18);tr('lurkerhead','rotate('+(15+5*Math.sin(t*4))+' 3 -86)');
o('lurker',.04+.95*smooth(1.46,3.73,t));
`,4);

for (const [i, shot] of [shot1, shot2, shot3, shot4].entries()) {
  writeFileSync(new URL(`./shot-${i+1}.svg`, import.meta.url), shot + '\n');
}
