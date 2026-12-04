const ink = '#342128';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const phase = (t, a, b) => smooth((t - a) / (b - a));
const f = x => +x.toFixed(2);

// Monotone cubic tracks carry momentum through successive poses and ease into reversals.
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    const [end, ...to] = keys[i];
    if (t <= end) {
      const [start, ...from] = keys[i - 1];
      const span = end - start, u = (t - start) / span;
      const previous = keys[i - 2], next = keys[i + 1];
      const tangent = (a, b) => a * b > 0 ? 2 * a * b / (a + b) : 0;
      return to.map((v, j) => {
        const velocity = (v - from[j]) / span;
        const before = previous ? (from[j] - previous[j + 1]) / (start - previous[0]) : 0;
        const after = next ? (next[j + 1] - v) / (next[0] - end) : 0;
        return mix(from[j], v, smooth(u))
          + span * u * (1 - u) * ((1 - u) * tangent(before, velocity) - u * tangent(velocity, after));
      });
    }
  }
  return keys.at(-1).slice(1);
}

const path = (d, fill, stroke = 'none', sw = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const group = (content, extra = '') => `<g ${extra}>${content}</g>`;
const line = (d, stroke, sw = 1, extra = '') => path(d, 'none', stroke, sw, extra);
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
const transform = (x, y, r = 0, s = 1) => `transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s)})"`;

const defs = `<defs>
  <linearGradient id="wall" x2="1" y2=".43"><stop stop-color="#29232d"/><stop offset=".54" stop-color="#654439"/><stop offset="1" stop-color="#9b6949"/></linearGradient>
  <linearGradient id="sky" x2=".14" y2="1"><stop stop-color="#254958"/><stop offset=".62" stop-color="#4f8286"/><stop offset="1" stop-color="#c1b895"/></linearGradient>
  <linearGradient id="desk" x2=".18" y2="1"><stop stop-color="#a66749"/><stop offset=".47" stop-color="#d4925b"/><stop offset="1" stop-color="#985a42"/></linearGradient>
  <linearGradient id="sleeve" x2=".3" y2="1"><stop stop-color="#ffc16b"/><stop offset=".57" stop-color="#df8b42"/><stop offset="1" stop-color="#a65434"/></linearGradient>
  <linearGradient id="face" x2=".52" y2="1"><stop stop-color="#f8be86"/><stop offset=".63" stop-color="#ed986c"/><stop offset="1" stop-color="#c36d56"/></linearGradient>
  <linearGradient id="hair" x2=".7" y2="1"><stop stop-color="#76504a"/><stop offset=".32" stop-color="#4b3137"/><stop offset="1" stop-color="#2a242e"/></linearGradient>
  <linearGradient id="apron" x2=".25" y2="1"><stop stop-color="#5a7575"/><stop offset="1" stop-color="#30434e"/></linearGradient>
  <linearGradient id="blue" x2=".1" y2="1"><stop stop-color="#8de5fa"/><stop offset=".5" stop-color="#43b2e4"/><stop offset="1" stop-color="#3079af"/></linearGradient>
  <radialGradient id="vignette" cx=".59" cy=".43" r=".7"><stop offset=".48" stop-color="#211b29" stop-opacity="0"/><stop offset="1" stop-color="#211924" stop-opacity=".63"/></radialGradient>
  <linearGradient id="sunbeam" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#ffd898" stop-opacity=".21"/><stop offset="1" stop-color="#ffcf82" stop-opacity="0"/></linearGradient>
  <clipPath id="outside"><path d="M629 78 889 64 889 333 629 331Z"/></clipPath>
  <clipPath id="tabletop"><path d="M175 366 837 352 961 452 66 475Z"/></clipPath>
</defs>`;

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function grain() {
  const rand = seeded(63);
  const mark = [[], [], []];
  for (let i = 0; i < 2500; i++) {
    const x = f(rand() * 960), y = f(rand() * 540), w = f(.18 + rand() * 1.35);
    mark[i % 3].push(`M${x} ${y}h${w}`);
  }
  return mark.map((d, i) => line(d.join(''), ['#fff0cc', '#271827', '#f7d8a6'][i], [.63,.67,.4][i],
    `opacity="${[.13,.14,.12][i]}"`)).join('');
}

function makeAttic() {
  const pieces = [
    path('M0 0H960V540H0Z','url(#wall)'),
    path('M0 0H960V33L768 25 484 46 236 104 0 217Z','#32252d'),
    path('M0 161 279 55 485 18 687 0H842L560 46 294 89 0 226Z','#513539'),
    path('M0 197 289 73 497 36 746 0H810L522 45 298 89 0 220Z','#785044'),
    line('M0 213 300 88 521 44 805 2','#b27853',1.8,'opacity=".51"'),
    path('M54 199 79 186 78 404 48 432Z','#392933'),
    path('M64 202 76 196 72 385 65 389Z','#8c5745'),
    path('M567 36 588 32 588 375 566 381Z','#593c39'),
    line('M581 40 581 357','#ad7650',2,'opacity=".53"'),
  ];
  for (const [y, a] of [[121,.18],[165,.31],[213,.25],[267,.32],[322,.37],[372,.43]]) {
    pieces.push(line(`M77 ${y+12} 570 ${y}M591 ${y} 960 ${y-9}`,'#2b242d',2.2,`opacity="${a}"`));
    pieces.push(line(`M82 ${y+14} 564 ${y+2}M597 ${y+2} 959 ${y-7}`,'#bd8660',1,`opacity="${a}`+'"'));
  }
  const r = seeded(322);
  for (let i = 0; i < 116; i++) {
    const x = f(r()*955), y = f(r()*385), l = f(3+r()*38);
    pieces.push(line(`M${x} ${y}q${l*.65} -2 ${l} -1`, i%3 ? '#c08a63' : '#2c2329', .7,`opacity="${i%3 ? .15 : .32}"`));
  }
  pieces.push(
    path('M166 244 177 169 292 160 296 236Z','#382a30'),
    path('M173 238 182 175 287 168 290 232Z','#8c604b'),
    path('M183 229 187 179 281 173 284 222Z','#6e5147'),
    line('M195 212 214 185 226 212 241 182 271 189M203 218 272 213','#be9066',1.2,'opacity=".56"'),
    ellipse(231,168,2.1,2.1,'#c29b6f'),
    path('M90 280 245 269 269 278 101 293Z','#a26a4b',ink,2),
    path('M101 293 269 278 265 289 101 305Z','#58363a',ink,2),
    path('M126 299 140 298 127 324 121 324Z','#4a3339'),
    path('M115 278 109 251 125 243 142 246 141 276Z','#526563',ink,2),
    path('M112 251 127 253 142 246M128 253 130 275','none','#779089',1.5),
    path('M153 274 154 245 162 242 173 244 178 273Z','#9a7360',ink,2),
    path('M155 249 172 248 175 262 155 263Z','#c6a27a'),
    path('M187 272 182 248 211 247 224 252 226 269Z','#79505a',ink,2),
    path('M185 249 213 246 224 252 195 257Z','#c19569',ink,1.4),
    line('M190 261 219 257M191 266 218 263','#c19569',1),
    path('M366 106 538 93 542 99 365 115Z','#9c6a50',ink,2),
    path('M376 115 533 101 532 109 378 125Z','#50343a'),
    line('M403 119q2 25 5 44m-4-38 10-1m27-10 4 22m43-26-1 16','#453038',2.5),
    path('M404 155 412 154 417 178 407 181Z','#a66c49',ink,1.5),
    path('M442 133q-13 6-9 13t17-2q3-9-8-11m2 0q1 23 14 29m-15-23q-4 17-15 26','none','#ad865c',2.3),
    path('M482 123 492 122 496 151 488 154Z','#ad845c',ink,1.5),
    line('M490 151 494 169','#cfad7d',2.1),
  );
  return pieces.join('');
}

const attic = makeAttic();
const texture = grain();

function windowView(t) {
  const panes = [
    path('M611 69 909 48 919 348 611 349Z','#38292d',ink,4),
    path('M625 76 894 62 896 338 623 338Z','#e7a96e',ink,3),
    group([
      path('M621 58H903V341H621Z','url(#sky)'),
      ellipse(695,113,30,30,'#f5d9a1','opacity=".085"'),
      ellipse(695,113,20,20,'#f5d9a1'),
      ellipse(766,99,1.3,1.25,'#d7dbc0','opacity=".7"'),
      ellipse(794,124,1.05,1,'#d7dbc0','opacity=".5"'),
      ellipse(853,97,1.65,1.4,'#e1ddc2','opacity=".68"'),
      ellipse(861,137,1,1,'#d7dbc0','opacity=".57"'),
      path('M629 218Q677 190 724 216T815 216 909 199V348H623Z','#658b85'),
      path('M620 255Q677 225 725 237 757 239 802 262 841 223 899 233V347H620Z','#4e7777'),
      path('M617 279Q676 262 711 271T792 280 910 257V346H617Z','#355c64'),
      path('M618 303Q657 286 703 291T784 303 910 282V348H618Z','#274c54'),
      path('M623 317Q668 315 706 323T804 327 910 310V344H623Z','#27434a'),
      line('M637 194q26-7 54-3m-17 9 53-4m105-46 46-3M780 257l21-1 39-12m-167 48 49 1','#e2c7a2',1.35,'opacity=".37"'),
      line('M657 327q3-33-10-49m12 46q7-29 18-34m182 39q6-41 22-53m-15 51q1-29-5-39','#162f3a',2,'opacity=".7"'),
      group(path('M646 163q30-8 66-4l-20 4Zm177 12q27-8 66-4l-15 4Z','#d4c8a9'),`transform="translate(${f(t*2.6)} 0)" opacity=".37"`),
    ].join(''), 'clip-path="url(#outside)"'),
    path('M610 69 894 55 906 67 628 82 628 335 613 346Z','#be845c',ink,2.4),
    path('M611 69 628 82 628 332 613 345Z','#8b5a48',ink,1.5),
    line('M633 79 888 65M630 85V327','#efbf83',2,'opacity=".73"'),
    path('M894 58 937 91 938 313 895 336Z','#714d45',ink,3),
    path('M902 75 930 98 931 180 903 174ZM903 188 931 193 932 308 903 323Z','#455e62','#cd9769',2),
    path('M905 85 926 102V119L904 102ZM905 204 928 220V230L905 213Z','#b3b397','none',1,'opacity=".24"'),
    line('M936 94V306M900 177l31 8','#efb87e',2.3),
    path('M605 334 887 331 909 316 946 319 922 352 608 357Z','#e1a571',ink,2.5),
    path('M608 357 922 352 918 362 610 369Z','#7b4b42',ink,2),
    line('M616 353 915 347 930 330','#ffd39a',1.5),
    path('M632 83 884 85 866 334 245 421 382 363Z','url(#sunbeam)'),
  ];
  return panes.join('');
}

function makeTable() {
  const r = seeded(554);
  const marks = [];
  for (let i = 0; i < 96; i++) {
    const x = f(75+r()*860), y = f(351+r()*128), w = f(5+r()*83);
    marks.push(line(`M${x} ${y}q${f(w*.44)} ${f(-2+r()*3)} ${w} -2`,
      i%3 ? '#623d3b' : '#ffd19a', .8, `opacity="${i%3 ? .26 : .4}"`));
  }
  return [
    path('M175 366 837 352 961 452 66 475Z','url(#desk)',ink,3),
    group([
      path('M633 350 831 351 955 431 319 446Z','#f3bc75','none',1,'opacity=".34"'),
      path('M742 354 792 353 912 449 860 449Z','#f5c381','none',1,'opacity=".30"'),
      line('M154 387 870 376M127 413 901 397M99 442 932 423','#7d493f',1.4,'opacity=".55"'),
      line('M148 391 873 379M123 417 906 400M95 445 935 426','#f6bc7e',1.5,'opacity=".45"'),
      marks.join(''),
    ].join(''), 'clip-path="url(#tabletop)"'),
    path('M65 475 961 452 961 478 66 506Z','#794a41',ink,3),
    path('M76 479 959 456 960 465 72 494Z','#b47652'),
    line('M76 493 951 469M82 498 938 477','#d69262',1.4,'opacity=".7"'),
    path('M114 505 151 503 144 540H110ZM834 481 869 480 883 540H846Z','#513338',ink,3),
    path('M119 506 130 506 124 540H117ZM847 487 858 487 865 540H856Z','#9a5c46'),
    ellipse(186,485,3,2,'#533439'),ellipse(806,469,3,2,'#533439'),
  ].join('');
}
const table = makeTable();

const torsoTrack = [
  [0,341,302,-6], [1.32,346,301,-3], [1.55,346,302,-5],
  [1.90,350,291,-11], [2.26,365,293,-3], [2.69,407,300,21],
  [3.23,452,310,31], [3.54,446,315,26], [4.08,438,310,19],
  [4.65,431,305,15], [6,432,305,16],
];
const headTrack = [
  [0,373,227,12], [.47,378,232,16], [1.05,379,225,10], [1.45,382,224,6],
  [1.67,380,216,-2], [1.96,389,200,-10], [2.23,395,205,-4],
  [2.71,449,214,11], [3.23,513,224,14], [3.51,507,234,10],
  [4.05,498,224,-6], [4.66,493,216,-9], [6,494,216,-10],
];
const whaleTrack = [
  [0,511,349,-8,.85], [.45,514,349,-9,.86], [.86,520,348,-3,.88],
  [1.2,522,346,-7,.89], [1.52,522,346,-7,.89], [1.75,541,332,-16,.9],
  [2.04,591,294,-18,.92], [2.31,647,257,-12,.94], [2.61,716,236,4,.93],
  [2.9,769,216,-14,.92], [3.23,813,199,-11,.92], [3.47,827,182,-25,.92],
  [3.83,799,161,-26,.92], [4.24,778,159,-8,.94], [4.75,790,150,1,.95],
  [5.3,804,146,-9,.95], [6,803,152,-12,.95],
];

function whale(x,y,angle,size,t) {
  const fold = 1 - phase(t,.22,.93);
  const turned = Math.sin(Math.PI * phase(t,.12,.87));
  return group([
    path(`M-38 2-61 ${-12-fold*9}-75 ${-32-fold*6}-49 ${-21-fold*9}-41 ${-33-fold*3}-35 -12Z`,'#54bce4','#17435f',2),
    path(`M-70 ${-29-fold*6}-48 ${-19-fold*9}-37 -9-53 -13Z`,'#a5e5f1'),
    path(`M-23 -10 ${-33+9*turned} ${-36-17*turned} 9 ${-45-14*turned} 29 -21 5 -10Z`,
      '#5594bb','#274f72',1.8,`opacity="${f(fold)}"`),
    path(`M-23 -10 ${-33+9*turned} ${-36-17*turned} 9 ${-45-14*turned} 5 -10Z`,
      '#a5dcdf','none',1,`opacity="${f(fold)}"`),
    path('M-51 -7-19 -15 12 -32 51 -27 65 -9 60 8 22 22-14 17Z','url(#blue)','#153c5c',2.5),
    path('M-50 -7-18 -14 12 -32 51 -27 31 -15-13 -2Z','#93deef'),
    path('M-49 -7-14 16 22 22 60 8 41 8 9 15Z','#a7dce6'),
    path('M-48 -7-11 -3 13 0 56 -4 59 7 22 20-12 15Z','#4a9cc6','none',1,'opacity=".48"'),
    path(`M-10 2 17 4 ${8-fold*9} ${30-fold*36}-1 ${24-fold*34}Z`,'#317aaa','#195176',1.6),
    line(`M-8 4 6 ${26-fold*35}`,'#8bd2ea',1.5),
    line('M-42-7-17-12 12-29 43-26M24 18 56 7','#d6f1f3',1.2),
    ellipse(44,-13,3.8,4.0,'#1d3c59'),
    ellipse(45,-14,1.25,1.2,'#edfbf5'),
    line('M52 0q4 2 8-2','#214966',1.65),
  ].join(''), transform(x,y,angle,size));
}

function rotatePoint(x,y,a,s,dx,dy) {
  const rad = a*Math.PI/180;
  return [x+s*(dx*Math.cos(rad)-dy*Math.sin(rad)),y+s*(dx*Math.sin(rad)+dy*Math.cos(rad))];
}

function ribbonCurve(points, t, tension) {
  const [a,b,c,d] = points;
  const left = [], right = [];
  for(let i=0;i<=24;i++) {
    const u=i/24, v=1-u;
    const px=v**3*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u**3*d[0];
    const py=v**3*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u**3*d[1];
    const dx=3*v*v*(b[0]-a[0])+6*v*u*(c[0]-b[0])+3*u*u*(d[0]-c[0]);
    const dy=3*v*v*(b[1]-a[1])+6*v*u*(c[1]-b[1])+3*u*u*(d[1]-c[1]);
    const len=Math.hypot(dx,dy)||1;
    const w=(3.8-.9*u)*(1-.65*tension)+1.2*Math.sin(Math.PI*u);
    const twist=(.73+.27*Math.cos(8*u-6*t));
    left.push([f(px-dy/len*w*twist),f(py+dx/len*w*twist)]);
    right.push([f(px+dy/len*w*twist),f(py-dx/len*w*twist)]);
  }
  const dpath = p => p.map(xy => xy.join(' ')).join('L');
  return path('M'+dpath(left)+'L'+dpath(right.reverse())+'Z','#ea4845','#832d37',1.4)
    +line('M'+dpath(left.slice(1,-1)),'#ff9870',1.25);
}


const nearHand = [
  [0,487,339,13], [.24,498,314,-25], [.46,504,320,7], [.68,504,342,17],
  [.91,507,340,-4], [1.18,520,337,12], [1.42,511,340,19],
  [1.64,516,332,-12], [1.91,496,293,-38], [2.16,516,275,-17],
  [2.48,594,254,-12], [2.73,646,250,-14], [2.98,681,244,-12], [3.13,699,246,-18],
  [3.25,717,258,-19], [3.50,727,258,-23], [3.82,716,265,-26],
  [4.23,704,266,-28], [4.71,708,269,-23], [5.4,713,267,-25], [6,711,268,-22],
];
const farHand = [
  [0,543,345,8], [.44,546,347,12], [.81,542,345,-1], [1.22,548,341,1],
  [1.5,551,345,-15], [1.83,560,322,-19], [2.1,536,315,3],
  [2.43,488,351,26], [2.77,476,371,22], [3.2,504,379,11],
  [3.66,499,381,9], [4.32,488,380,14], [6,490,381,13],
];
const freeRibbon = [
  [0,425,365], [.42,440,369], [.82,451,371], [1.27,454,364], [1.52,455,367],
  [1.76,460,363], [2.05,482,333], [2.3,537,320], [2.61,601,285],
  [2.87,661,298], [3.06,693,287], [3.17,709,278], [3.25,717,258],
];

function sleeves(shoulder, elbow, wrist, far) {
  const [sx,sy]=shoulder, [ex,ey]=elbow, [wx,wy]=wrist;
  const ax=ex-sx, ay=ey-sy, bx=wx-ex, by=wy-ey;
  const la=Math.hypot(ax,ay)||1, lb=Math.hypot(bx,by)||1;
  const na=[-ay/la,ax/la], nb=[-by/lb,bx/lb];
  const normal=[(na[0]+nb[0])/2,(na[1]+nb[1])/2];
  const at=(x,y,n,w)=>`${f(x+n[0]*w)} ${f(y+n[1]*w)}`;
  const start = far ? 17 : 23, mid = far ? 13 : 17, tip = far ? 9 : 11;
  const front=at(wx,wy,nb,-tip), back=at(wx,wy,nb,tip);
  const a=at(sx,sy,na,-start), b=at(ex,ey,normal,-mid);
  const c=at(ex,ey,normal,mid), d=at(sx,sy,na,start);
  return [
    path(`M${a} Q${at(mix(sx,ex,.57),mix(sy,ey,.57),na,-start)} ${b}
      Q${at(mix(ex,wx,.64),mix(ey,wy,.64),nb,-tip-3)} ${front}
      L${back} Q${at(mix(ex,wx,.53),mix(ey,wy,.53),nb,tip+3)} ${c}
      Q${at(mix(sx,ex,.43),mix(sy,ey,.43),na,start+6)} ${d} Q${f(sx-20)} ${f(sy+3)} ${a}Z`,
      far ? '#b07146' : 'url(#sleeve)', ink, 2.7),
    line(`M${at(mix(sx,ex,.26),mix(sy,ey,.26),na,-start+5)}
      Q${at(mix(sx,ex,.71),mix(sy,ey,.71),na,-start+6)} ${at(ex,ey,normal,-mid+5)}
      Q${at(mix(ex,wx,.69),mix(ey,wy,.69),nb,-tip+3)} ${at(mix(ex,wx,.92),mix(ey,wy,.92),nb,-tip+4)}`,
      far?'#e4a46b':'#ffce87',far?1.25:2.1,'opacity=".8"'),
    line(`M${at(ex,ey,normal,mid-3)}q-11 -7 -12 -13m20 11q-7 -4 -8 -9`,'#8b4a39',1.45,'opacity=".73"'),
    path(`M${at(mix(ex,wx,.88),mix(ey,wy,.88),nb,-tip-1)}L${front} ${back}
      ${at(mix(ex,wx,.88),mix(ey,wy,.88),nb,tip+2)}Z`,far?'#815446':'#ac5d43',ink,1.3),
  ].join('');
}

function hand(x,y,angle,closing,far=false) {
  const open=1-closing;
  const skin=far?'#d48860':'url(#face)';
  // The coordinate origin lies between the thumb and index finger at full closure.
  return group([
    path(`M-26 -6 Q-21 -10 -15 -10 L-9 ${-14-2*open}
      Q-4 ${-19-3*open} 2 ${-19-6*open} L${10+8*open} ${-14-10*open}
      Q${15+9*open} ${-9-11*open} ${9+9*open} ${-7-10*open}
      L${2+5*open} ${-11-8*open} -3 ${-7-2*open}
      Q2 -7 ${5+10*open} ${-5-2*open}
      Q${11+9*open} ${-3-3*open} ${9+8*open} ${1-3*open}
      Q${7+9*open} ${4-2*open} ${3+7*open} 2
      Q${9+6*open} 7 ${4+5*open} 10 Q0 13 -5 11 Q-6 15 -13 14 L-25 7 Z`,
      skin,ink,2.1),
    line(`M-20 1Q-11 0-5 ${-5-4*open}Q-1 ${-6-4*open} ${2+4*open} ${-2-2*open}Q5 1-1 4L-6 6`,
      '#984f47',1.4),
    line(`M2 3 ${-1+4*open} 7M-2 9l-3 2M-11-9l7-6`,'#a85d4d',1.1),
  ].join(''),transform(x,y,angle,far?.89:1));
}

function body(x,y,a) {
  return group([
    path('M-29 -23Q-18 -35 7 -33 37 -31 49 -6L58 42 39 105-71 111Q-74 66-59 32L-46 -7Z','url(#sleeve)',ink,3.8),
    path('M-16 -29Q-3 -23 11 -28L22 -18Q13 -6-2 -10L-24 -20Z','#fac481',ink,1.6),
    path('M-21 -13Q-12 0-8 23L24 15 31 -22 43 -14 38 22 49 103-71 110Q-70 66-55 43L-38 33Q-29 12-36 -17Z','url(#apron)',ink,2.7),
    path('M-62 55Q-29 46-13 48L-23 80Q-40 90-59 84Z','#789388',ink,2),
    line('M-58 58Q-33 53-18 52M-67 95 41 83M-29-10Q-25 5-18 24M35-18 29 15','#b8bd91',1.25,'stroke-dasharray="2.1 3.1" opacity=".8"'),
    path('M-67 97 49 84 50 103-71 111Z','#303b45','none',1,'opacity=".51"'),
    ellipse(-17,28,4,4,'#e5af6d',`stroke="${ink}" stroke-width="1.5"`),
    ellipse(30,23,4,4,'#e5af6d',`stroke="${ink}" stroke-width="1.5"`),
    line('M-50 13q-4 9-4 20m-8 22-4 16M-8 34l26-5M-43 92l28-4','#263945',1.4,'opacity=".57"'),
  ].join(''), transform(x,y,a));
}

function neck(head,torso) {
  const [x,y,a]=head, [sx,sy,r]=torso;
  const left=rotatePoint(x,y,a,1,-29,36), right=rotatePoint(x,y,a,1,1,40);
  const bottomLeft=rotatePoint(sx,sy,r,1,-20,-24), bottomRight=rotatePoint(sx,sy,r,1,21,-24);
  return path(`M${left.join(' ')}L${right.join(' ')}Q${f(mix(x,sx,.3))} ${f(sy-31)} ${bottomRight.join(' ')}
    Q${f(sx-1)} ${f(sy-10)} ${bottomLeft.join(' ')}Q${f(sx-13)} ${f(sy-33)} ${left.join(' ')}Z`,
    'url(#face)',ink,2.5);
}

function face(x,y,angle,t) {
  const alarm=phase(t,1.54,1.93)*(1-phase(t,3.47,4.24));
  const joy=phase(t,3.60,4.38);
  const focus=1-phase(t,1.47,1.91);
  const squeeze=.87*Math.sin(Math.PI*phase(t,3.16,3.42)) + .96*Math.sin(Math.PI*phase(t,4.01,4.29)) + .8*Math.sin(Math.PI*phase(t,.58,.76)) + .87*Math.sin(Math.PI*phase(t,5.25,5.46));
  const openness=(1-squeeze)*(1+alarm*.3-joy*.18);
  const brow=-10*alarm+3*joy;
  const lookX=4.8+3*alarm-joy;
  const lookY=3*focus-4.9*joy-2.8*alarm;
  const hairToss=8*Math.sin((t-1.6)*11)*phase(t,1.54,1.8)*(1-phase(t,2.66,3.6))
    + 3*Math.sin(t*5)*phase(t,1.54,2.1);
  const eye=(ex,ey,s)=>{
    const top=9*openness, bottom=7*openness;
    return group(openness < .27
      ? line('M-13 0Q-2 5 15-3',ink,2.5)
      : [
        path(`M-15 0Q-6 ${-top-3} 5 ${-top}Q12 ${-top+1} 16 -1Q10 ${bottom+2} 0 ${bottom}Q-7 ${bottom} -15 0Z`,'#fff0cf',ink,1.9),
        ellipse(lookX,lookY,5.5,Math.min(7,7*openness),'#654945'),
        ellipse(lookX+1,lookY,3.5,Math.min(5.5,5.8*openness),'#2d2530'),
        ellipse(lookX+2,lookY-2.1,1.5,1.35,'#fff5de'),
        line(`M-15 0Q-6 ${-top-3} 5 ${-top}Q12 ${-top+1} 16 -1`,ink,2.1),
      ].join(''),transform(ex,ey,0,s));
  };
  const mouth = joy > .16
    ? [
      path(`M20 30Q35 ${34-joy*2} 51 ${26-joy*4}Q47 ${39+joy*6} 35 ${39+joy*6}Q26 42 20 30Z`,'#703440',ink,1.65),
      path(`M23 31Q35 33 49 ${27-joy*3}L45 ${29+joy*5}Q35 38 26 35Z`,'#ffe8c7'),
      path('M32 41Q40 37 44 39 40 44 35 44Z','#ed8b78'),
      line('M16 33q1-5 5-6','#ae5b4b',1.4),
    ].join('')
    : alarm>.15
      ? path(`M${38-alarm*8} 30Q42 ${22-alarm*4} 48 28Q50 ${37+alarm*7} 40 ${39+alarm*3}Q${32-alarm*4} 38 ${38-alarm*8} 30Z`,'#873f48',ink,1.5)
      : line('M32 31Q42 35 49 30',ink,2.25);
  return group([
    group(path('M-56 -38Q-75 -49-83 -29-97 -24-87 -10-96 6-84 16-77 9-66 16L-44 -9Z','url(#hair)',ink,3)
      +line('M-84-22q16-10 27-1m-28 19q9-8 22-9','#a36b54',1.4,'opacity=".66"'),transform(0,0,hairToss*.7)),
    path('M-58 -50Q-46 -76-15 -75 15 -80 35 -66L50 -43 49 -29 53 -13Q54 -5 66 0 70 4 65 10L55 13 54 28Q53 41 39 50 22 62-2 56L-27 47-46 26-61 -3Z','url(#face)',ink,3.5),
    path('M-37 18Q-40 39-17 53 5 65 30 55 42 50 48 43 34 50 18 46-8 42-16 23Z','#b96958','none',1,'opacity=".38"'),
    path('M35 -52Q48 -43 47 -28L51 -13Q52 -4 63 1','none','#ffcb92',2.2),
    ellipse(15,18,14.4,8.2,'#df7b67','opacity=".46" transform="rotate(-8 15 18)"'),
    eye(45,-18,.47),eye(20,-12,1),
    line(`M3 ${-28+brow}Q16 ${-37+brow-joy*2} 32 ${-29+brow+alarm*3}
       M40 ${-30+brow}Q45 ${-35+brow} 49 ${-32+brow}`,'#57343a',3),
    line('M48 -3q-2 5 0 8m5 7q4 1 7-1','#aa5e53',1.3),
    ellipse(18,12,1.2,1.1,'#ac6152'),ellipse(24,13.8,1.2,1,'#ac6152'),
    ellipse(30,11.5,1.05,1,'#ac6152'),ellipse(14,15.5,1,1,'#ac6152'),
    mouth,
    path('M-56 31Q-80 17-72-9-79-29-64-47-57-67-36-72-26-91-8-84 10-91 28-80 52-74 54-58 62-54 57-43 57-33 48-31 45-46 35-49 27-44 17-44 24-54 19-53 4-36-17-35L-11-44Q-23-35-32-14L-43 10Z','url(#hair)',ink,3.2),
    path('M-64-26Q-59-52-30-62-14-79 9-77 29-78 46-65 28-73 11-68-8-62-18-58-34-50-47-33Z','#a26a53','none',1,'opacity=".58"'),
    line('M-63-26Q-57-46-40-53M-52-33q11-20 29-25m1 9q20-18 41-18m9 4q16 4 23 14M-65 0q1 14 9 20','#d68c61',1.35,'opacity=".58"'),
    group(line('M-54-56q4-18 25-27m-13 6q14-17 30-16M3-82q19-7 36 5','#704c44',2.1),transform(0,-12,hairToss*.46)),
    path('M-30 -3Q-46 -15-48 1-50 14-38 22-32 25-26 17','url(#face)',ink,2.4),
    line('M-42 2Q-34-5-33 7L-38 10q5 0 5 5','#97554d',1.6),
    ellipse(-35,20,3.4,3.5,'#e2af6e',`stroke="${ink}" stroke-width="1.15"`),
    line('M-2 52q7 2 14 1','#f5b784',1.5,'opacity=".64"'),
  ].join(''),transform(x,y,angle));
}
function sheet(x,y,r,s,color) {
  return group([
    path('M-34-11 21-16 36 10-19 18Z',color,ink,1.3),
    path('M-34-11 4-5 21-16 36 10 5 5-19 18Z','#e7c491','none',1,'opacity=".48"'),
    line('M-27-9 4-5 30 8M4-5 5 5-19 16','#856851',.8,'opacity=".65"'),
  ].join(''),transform(x,y,r,s));
}

function paperStack() {
  const sheets=[[285,391,-9,.96,'#ba745a'],[281,388,-5,1.08,'#eed0a0'],
    [274,385,-11,1.06,'#7c9a9d'],[274,382,-1,1,'#e1bd8e'],[282,379,2,.97,'#edd5a5']];
  return ellipse(274,399,48,8,'#492d34','opacity=".32"')+sheets.map(a=>sheet(...a)).join('');
}

function makeProps() {
  return [
    ellipse(163,416,46,9,'#432c34','opacity=".42"'),
    path('M136 378Q151 366 191 375L185 406Q178 421 148 414Z','#425960',ink,2.1),
    path('M140 380Q149 387 185 380L181 406Q168 415 153 410Z','#66817d'),
    ellipse(164,376,27,7,'#2c3038',`stroke="${ink}" stroke-width="2"`),
    path('M151 376 130 330 136 329 157 376Z','#bb7950',ink,1.6),
    path('M132 334 126 329 124 317 129 309 136 321 137 332Z','#514048',ink,1.5),
    path('M164 378 168 313 171 305 174 313 170 378Z','#d4a967',ink,1.5),
    path('M167 316 171 305 174 314Z','#3e383d'),
    path('M176 378 192 329 197 330 180 378Z','#b17b56',ink,1.5),
    path('M191 333 193 323 201 313 202 328 197 334Z','#56505a',ink,1.3),
    line('M145 389q13 5 36 0m-33 5q12 4 25 0m-23 13q10 3 21 1','#a5aa8b',1.2,'opacity=".65"'),
    paperStack(),
    ellipse(258,431,51,5,'#5e3a37','opacity=".32"'),
    path('M210 425 295 421 309 425 296 428 210 430Z','#88614e',ink,1.4),
    path('M295 421 309 425 296 428Z','#e1b284',ink,1.15),
    line('M216 426 291 424','#d5aa73',1.2),
    ellipse(537,429,35,5,'#50363a','opacity=".29"'),
    group([
      path('M-1 0 49-9 45-4 9 3 49 7 47 12-5 6Z','#d3c4a4',ink,1.6),
      path('M4 3C-9-5-26-10-29-2S-13 9 0 4M3 4C-8 7-25 7-24 15S-5 19 3 5','none','#473c46',4.6),
      ellipse(5,3,2.5,2.05,'#725645'),
    ].join(''), transform(549,416,-13,.86)),
    ellipse(845,427,51,10,'#4d3637','opacity=".36"'),
    path('M799 420 809 405 863 399 884 411 870 429 824 433Z','#8d624d',ink,1.8),
    path('M799 420 809 405 862 402 884 411 871 417 825 422Z','#e6b781',ink,1.4),
    line('M811 423 826 428 874 422M826 423v7M838 421l-1 7','#d59d70',1.2),
    ellipse(853,410,21,6,'#80564b','opacity=".46"'),
    ellipse(851,407,20,7,'#d7b384',`stroke="${ink}" stroke-width="1.7"`),
    path('M836 379 837 406Q851 414 866 405L867 379Z','#526d70',ink,1.9),
    line('M839 386q11 6 25 0m-25 4q10 6 24 0m-25 5q12 5 25 0m-25 4q11 5 24 0m-23 4q11 5 24 0','#9baf97',1.15),
    ellipse(851,378,20,7,'#d7b384',`stroke="${ink}" stroke-width="1.7"`),
    ellipse(851,378,6,2.8,'#614a49'),
    line('M865 395q20 3 24 18t24 5q10-6 14 0','#48666c',1.6),
    path('M724 425 738 413 758 420 759 429 744 434Z','#ccaa80',ink,1.4),
    line('M727 426 740 423 738 414m2 9 4 9 7-7 6-4','#93705b',1),
  ].join('');
}
const props = makeProps();

const looseSheet = [[0,591,378,-4,.79],[1.53,591,378,-4,.79],[1.78,610,356,16,.79],
  [2.03,649,340,-26,.72],[2.43,734,330,21,.66],[2.83,844,310,-22,.61],[3.32,979,279,13,.54]];

function movingAir(t) {
  const marks = [];
  const rand = seeded(124);
  for(let i=0;i<34;i++) {
    const x=370+rand()*543, y=105+rand()*266, radius=.6+rand()*1.45, speed=4+rand()*9;
    const gain=phase(t,1.53,2.04)*(1-phase(t,3.42,4));
    let px=x+t*speed+250*phase(t,1.56,3.36)*(.45+rand()*.65);
    if(px>957) px-=515;
    const py=y-17*gain+4*Math.sin(i+t*(.7+radius));
    marks.push(ellipse(px,py,radius*(1+gain*2.7),radius*(1-gain*.36),i%4?'#ffe0a2':'#dfedce',
      `opacity="${f(.11+rand()*.28)}"`));
  }
  for(const [start,x,y,length,duration] of [[1.50,436,355,94,.66],[1.61,523,315,114,.73],
    [1.73,562,348,164,.75],[1.89,601,263,112,.84],[2.10,659,320,99,.82],
    [2.24,707,205,98,.71],[2.43,770,295,91,.76],[2.61,757,239,139,.81]]) {
    const u=(t-start)/duration;
    if(u<0 || u>1) continue;
    const a=f(x+u*157), b=f(y-u*27), l=f(length*(.4+.6*Math.sin(Math.PI*u)));
    marks.push(line(`M${a} ${b}q${f(l*.48)} 5 ${l} -12`,'#ffecb8',1.65,
      `opacity="${f(.69*Math.sin(Math.PI*u))}"`));
  }
  return marks.join('');
}

export function renderFrame(t) {
  t=clamp(Number(t)||0,0,6);
  const [x,y,a,s]=track(t,whaleTrack);
  const anchor=rotatePoint(x,y,a,s,-32,2);
  const torso=track(t,torsoTrack);
  const head=track(t,headTrack);
  const reaching=track(t,nearHand);
  const support=track(t,farHand);
  const nearShoulder=rotatePoint(...torso,1,-29,1);
  const farShoulder=rotatePoint(...torso,1,29,-5);
  const wrist=rotatePoint(...reaching,1,-21,1);
  const supportWrist=rotatePoint(...support,.89,-21,1);
  const nearElbow=track(t,[[0,398,366],[1.43,411,370],[1.94,419,337],[2.18,429,335],
    [2.63,518,306],[3.25,574,289],[3.55,578,282],[4.28,569,299],[6,578,296]]);
  const farElbow=track(t,[[0,451,323],[1.53,464,331],[1.84,463,312],
    [2.28,448,335],[2.72,441,349],[3.25,465,355],[4.27,454,353],[6,453,353]]);
  const caught=t>=3.25;
  const ribbonEnd=caught?reaching.slice(0,2):track(t,freeRibbon);
  const tension=phase(t,2.96,3.50);
  const drift=Math.sin(t*13)*(1-tension)*phase(t,1.55,1.94);
  const c1=[mix(anchor[0],ribbonEnd[0],.28)+9*tension,mix(anchor[1],ribbonEnd[1],.21)+24*(1-tension)+5*drift];
  const c2=[mix(anchor[0],ribbonEnd[0],.75)-12*tension,mix(anchor[1],ribbonEnd[1],.78)-9*(1-tension)-8*drift];
  const closed=1-phase(t,1.51,1.86)+phase(t,3.14,3.25);
  const shadow=1-phase(t,1.67,2.39);
  const [px,py,pr,ps]=track(t,looseSheet);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">${[
    defs, attic, windowView(t),
    body(...torso), neck(head,torso), face(...head,t),
    table, props,
    movingAir(t), sheet(px,py,pr,ps,'#ddc69b'),
    ellipse(522,366,45,5,'#68433f',`opacity="${f(.32*shadow)}"`),
    sleeves(farShoulder,farElbow,supportWrist,true), hand(...support,.85,true),
    ribbonCurve([anchor,c1,c2,ribbonEnd],t,tension),
    whale(x,y,a,s,t),
    sleeves(nearShoulder,nearElbow,wrist,false), hand(...reaching,closed),
    caught ? group(
      path('M-6 1Q-2-2 2-1L6 0 4 2 0 3-4 4Z','#f75b4b','#8b363a',.9)
      +line('M-6 3Q-3 5 0 4','#f3ac79',1.2),transform(...reaching)) : '',
    path('M0 0H960V540H0Z','url(#vignette)'), texture,
  ].join('')}</svg>`;
}
