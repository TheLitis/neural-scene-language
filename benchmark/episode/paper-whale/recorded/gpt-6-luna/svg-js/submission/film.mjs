const S = (v, d=0) => Number.isFinite(v) ? v : d;
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const path=(d,fill,stroke='#493b37',w=2,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ellipse=(cx,cy,rx,ry,fill,extra='')=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line=(x1,y1,x2,y2,stroke,w=2,extra='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;

function whale(x,y,rot=0,scale=1,tail=0){
 return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
  <ellipse cx="3" cy="19" rx="54" ry="8" fill="#172f42" opacity=".13"/>
  ${path('M-51 0 Q-38 -25 -5 -25 Q25 -24 47 -7 Q55 0 47 8 Q26 25 -6 24 Q-38 23 -51 0Z','#3c92a6','#254d60',2.5)}
  ${path('M-39 -13 Q-5 -29 25 -15 Q4 -7 -23 -7Z','#8bc2c3','none',0,'opacity=".62"')}
  ${path('M-44 1 Q-53 -13 -65 -16 Q-61 -3 -65 0 Q-58 2 -65 15 Q-51 12 -44 5Z','#3c92a6','#254d60',2.3,`transform="rotate(${tail} -45 0)"`)}
  ${path('M-3 15 Q8 28 20 21 Q15 14 10 10Z','#337d91','#254d60',1.8)}
  ${path('M-8 -21 Q-1 -3 2 4 Q14 -6 28 -12 Q13 -22 -8 -21Z','#b7d8d0','#477f83',1.2)}
  ${path('M6 -3 Q18 -12 32 -14 Q25 -5 16 2Z','#80b9b9','#477f83',1.2)}
  ${ellipse(32,-3,2.4,2.7,'#192e39')}${ellipse(32,-4,0.8,0.8,'#fff')}
  ${line(36,5,43,4,'#254d60',1.2)}
  ${path('M-19 -22 Q-28 -27 -33 -23 Q-29 -17 -20 -17Z','#d4e4d7','#477f83',1)}
 </g>`;
}

export function renderFrame(t){
 t=clamp(S(t),0,6); const gust=ease(1.48,2.25,t), catchP=ease(3.12,3.8,t), delight=ease(4.05,4.85,t);
 const wx=mix(640,760,gust), wy=mix(393,205,gust), wx2=mix(wx,604,catchP), wy2=mix(wy,245,catchP);
 const finalFloat=delight;
 const whaleX=mix(wx2,574,finalFloat)+Math.sin(t*5)*2;
 const whaleY=mix(wy2,211,finalFloat)+Math.sin(t*3.4)*4;
 const rot=mix(-4,-9,gust)*(1-catchP)+mix(3,0,finalFloat);
 const lunge=ease(1.95,3.5,t)*(1-delight*.35);
 const hxGlobal=mix(427,570,lunge), hx=hxGlobal-lunge*58, hy=mix(404,348,lunge);
 const ribbonStartX=whaleX-46, ribbonStartY=whaleY+4;
 const ribbonEndX=mix(whaleX-90,hxGlobal,catchP), ribbonEndY=mix(whaleY+31,hy,catchP);
 const wind=gust*(1-catchP*.7);
 const brow=delight;
 let dust='';
 for(let i=0;i<10;i++){let x=(i*97+37)%960,y=(i*61+24)%430; dust+=`<circle cx="${x}" cy="${y}" r="${i%3===0?1.5:0.9}" fill="#eacb8b" opacity=".${i%4+2}"/>`;}
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
 <defs>
  <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#f3dfb9"/><stop offset="1" stop-color="#d6ad7d"/></linearGradient>
  <linearGradient id="window" x2="0" y2="1"><stop stop-color="#a9d8d4"/><stop offset=".55" stop-color="#d9e8cc"/><stop offset="1" stop-color="#e8cb91"/></linearGradient>
  <linearGradient id="coat" x2="0" y2="1"><stop stop-color="#557a70"/><stop offset="1" stop-color="#355950"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="#fff5cf" stop-opacity=".85"/><stop offset="1" stop-color="#f5d496" stop-opacity="0"/></radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
 </defs>
 <rect width="960" height="540" fill="url(#wall)"/><ellipse cx="764" cy="164" rx="250" ry="210" fill="url(#sun)"/>
 <!-- attic rafters, roof and plaster -->
 ${path('M0 0H960V82L730 0Z','#7e5d4b','none',0)}${path('M0 0H960L830 23H0Z','#9a7051','none',0)}
 ${path('M0 0L216 154L199 167L0 41Z','#9a7051','none',0)}${path('M960 0L730 157L714 145L913 0Z','#9a7051','none',0)}
 ${line(31,83,173,170,'#b68c63',5)}${line(929,78,785,170,'#b68c63',5)}
 <rect x="0" y="168" width="960" height="282" fill="#ecd4ad" opacity=".35"/>
 <!-- open casement, sky -->
 <rect x="604" y="87" width="276" height="260" rx="4" fill="#553f35"/>
 <rect x="615" y="98" width="253" height="238" fill="url(#window)"/>
 <path d="M615 267 Q694 231 747 260T868 243V336H615Z" fill="#c1c886" opacity=".8"/>
 <path d="M615 299 Q691 275 759 298T868 276V336H615Z" fill="#95b59a" opacity=".85"/>
 <circle cx="792" cy="146" r="24" fill="#fff0bf" opacity=".87"/>
 ${line(742,99,742,336,'#765747',8)}${line(615,219,868,219,'#765747',8)}
 ${path('M604 87L574 112V349L604 340Z','#956e52','#553f35',3)}${line(585,122,585,332,'#d3a877',2)}
 ${path('M594 350H894V363H594Z','#765342','none',0)}${path('M894 87H907V363H894Z','#765342','none',0)}
 <!-- hanging herbs, tools and workshop clutter -->
 ${line(146,82,146,153,'#6c5340',2)}${path('M146 148q-18 17-28 3q7-15 28-3q10-21 25-13q-4 18-25 13Z','#71836b','none',0)}
 ${path('M74 254Q107 239 138 254L132 283H80Z','#b46647','#6e4b3b',2)}${path('M68 251Q105 240 143 251L140 259Q103 267 72 260Z','#d79b65','#6e4b3b',2)}
 ${path('M171 202L197 191L206 210L181 221Z','#dfb970','#6e4b3b',2)}${line(180,206,198,198,'#855a41',1.5)}
 ${path('M461 102q26-16 52 0v15q-26-14-52 0Z','#8e6e52','none',0)}${line(486,102,486,75,'#765747',2)}
 <!-- distant shelves and little bottles -->
 ${path('M0 320H244V334H0Z','#986d4f','none',0)}
 ${path('M32 287h20v32H32z','#c17855','#6e4b3b',1.5)}${path('M37 278h10v10H37z','#d7ad71','#6e4b3b',1)}
 ${path('M64 297h14v22H64z','#71928b','#506253',1.5)}${path('M68 291h7v7h-7z','#71928b','#506253',1)}
 ${path('M91 283h28v36H91z','#e4c884','#755c44',1.5)}${path('M95 291h20v14H95z','#b47752','none',0)}
 <!-- tabletop -->
 ${path('M0 429Q225 411 411 430T960 421V540H0Z','#895d43','none',0)}
 ${path('M0 437Q263 420 482 441T960 432V455Q690 463 420 448T0 459Z','#b78359','none',0)}
 ${path('M22 482Q201 470 364 482M527 500Q686 479 908 493M40 523Q181 507 275 515','none','#6f4a39',2,'opacity=".42"')}
 <!-- table craft debris -->
 ${path('M83 392l23-12 30 39-9 5z','#dcbd86','#826044',1.5)}${path('M153 407l54-5 5 7-53 8z','#557a77','#46605a',1.2)}
 ${path('M234 408q15-9 28 0l-3 18h-24z','#c37c55','#744b3d',1.5)}${path('M238 405h18v5h-18z','#d8af74','#744b3d',1)}
 ${path('M314 423l30-27 4 5-28 29z','#e4d2a7','#9c805a',1)}
 <!-- apprentice body and forward lean -->
 <g transform="translate(${lunge*58} ${lunge*-7})">
  ${path('M174 539Q181 478 218 438Q255 413 301 438Q340 466 353 540Z','url(#coat)','#344940',3)}
  ${path('M216 449Q241 467 276 462L294 539H200Z','#718c73','#3e5b50',2)}
  ${path('M267 454L286 539','#d6ae77',3)}
  ${path('M193 491Q178 468 191 443L233 422Q249 422 260 439L245 482Z','url(#coat)','#344940',3)}
  <!-- neck and oversized head -->
  ${path('M230 400L225 438Q239 454 263 445L267 407Z','#d89b6e','#624a40',2)}
  ${ellipse(244,350,68,76,'#e8b17f','stroke="#654940" stroke-width="3"')}
  ${path('M181 346Q172 280 222 274Q274 259 306 303Q318 324 312 349L296 347Q287 322 267 319Q246 335 207 326L195 363Z','#58493f','#403a36',2.5)}
  ${path('M180 333Q191 306 216 300Q209 325 199 342Z','#765d4a','none',0)}
  <!-- ear -->${ellipse(301,357,12,17,'#d89b6e','stroke="#654940" stroke-width="2"')}
  <!-- eye, expression changes alarm to relieved smile -->
  ${ellipse(270,350,7,mix(10,6,brow),'#2b3437')}${ellipse(272,347,2,2,'#fff')}
  ${path(`M256 ${mix(330,338,brow)}Q268 ${mix(324,331,brow)} 280 ${mix(330,338,brow)}`,'none','#503d37',2.7)}
  ${path(`M302 367Q${mix(313,323,brow)} ${mix(371,385,brow)} ${mix(301,307,brow)} ${mix(381,388,brow)}`,'none','#8f5147',2.8)}
  ${ellipse(287,371,9,5,'#dc806b',`opacity="${mix(.2,.48,delight)}"`)}
  <!-- sleeve and extended arm, wrist approaches ribbon -->
  ${path(`M211 441Q${mix(260,356,lunge)} ${mix(420,369,lunge)} ${hx-7} ${hy+14}L${hx+8} ${hy+30}Q${mix(365,301,lunge)} ${mix(433,414,lunge)} 242 474Z`,'#719180','#405b50',3)}
  ${path(`M${hx-10} ${hy+14}Q${hx+1} ${hy+1} ${hx+13} ${hy+12}L${hx+19} ${hy+28}Q${hx+10} ${hy+38} ${hx-4} ${hy+30}Z`,'#e8b17f','#674b41',2)}
  ${path(`M${hx+4} ${hy+17}q8-11 13-6l4 4q-3 6-10 8q9 0 9 5q-5 7-15 2`,'none','#8e5e4d',1.6)}
 </g>
 <!-- gust trails: broad, directional, painterly arcs -->
 <g fill="none" stroke-linecap="round" opacity="${wind*.8}">
  <path d="M522 160C588 140 637 167 689 173" stroke="#fff8df" stroke-width="5"/><path d="M548 185C617 174 664 197 712 207" stroke="#fff8df" stroke-width="2.5"/>
  <path d="M519 242C581 231 622 248 673 256" stroke="#fff8df" stroke-width="3"/><path d="M511 126C562 115 586 126 617 137" stroke="#fff8df" stroke-width="2"/>
 </g>
 <g opacity="${wind}">${path('M536 343q18-20 41-4q-14 3-17 13q-12-8-24-9Z','#e9d8ad','none',0)}${path('M528 366q12-12 29-8q-8 7-9 15q-10-8-20-7Z','#e9d8ad','none',0)}</g>
 <!-- whale shadow and taut ribbon -->
 ${path(`M${ribbonStartX} ${ribbonStartY} Q${mix(ribbonStartX-24,ribbonEndX-36,catchP)} ${mix(ribbonStartY+44,ribbonEndY-26,catchP)} ${ribbonEndX} ${ribbonEndY}`,'none','#a94743',5)}
 ${path(`M${ribbonStartX} ${ribbonStartY} Q${mix(ribbonStartX-24,ribbonEndX-36,catchP)} ${mix(ribbonStartY+44,ribbonEndY-26,catchP)} ${ribbonEndX} ${ribbonEndY}`,'none','#e36d5f',2.3)}
 ${path(`M${ribbonStartX} ${ribbonStartY}q-11 4-13 13q11 0 16-8q3 10 12 11q-2-12-15-16Z`,'#d95851','#a94743',1.4)}
 ${whale(whaleX,whaleY,rot,1+delight*.035,Math.sin(t*9)*6*wind)}
 <!-- hand closes around ribbon on catch, clear contact spark -->
 <g opacity="${ease(3.18,3.55,t)}">
  ${ellipse(hxGlobal,hy,11,8,'#f1cb83','opacity=".65"')}
  ${path(`M${hxGlobal-6} ${hy+6}q-9-5-7-13q5-2 10 5q0-12 6-12q5 3 2 13q6-7 10-2q0 8-8 12q-5 4-13-3Z`,'#efbb87','#674b41',2)}
  ${line(hxGlobal-14,hy-13,hxGlobal-19,hy-19,'#fff0c1',2)}${line(hxGlobal+14,hy-12,hxGlobal+19,hy-18,'#fff0c1',2)}
 </g>
 <!-- fine grain flecks -->${dust}
 <rect x="9" y="9" width="942" height="522" rx="3" fill="none" stroke="#fff0d1" stroke-opacity=".37" stroke-width="2"/>
 </svg>`;
}
