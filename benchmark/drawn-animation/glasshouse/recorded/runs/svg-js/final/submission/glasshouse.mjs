export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const defs = `
  <linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="#21374f"/><stop offset=".43" stop-color="#516a7a"/><stop offset=".74" stop-color="#a8a99d"/><stop offset="1" stop-color="#dea993"/>
  </linearGradient>
  <linearGradient id="glass" x2=".8" y2="1">
    <stop stop-color="#5a9eb0" stop-opacity=".18"/><stop offset=".53" stop-color="#8ec2be" stop-opacity=".06"/><stop offset="1" stop-color="#193b50" stop-opacity=".59"/>
  </linearGradient>
  <linearGradient id="stone" x2="0" y2="1">
    <stop stop-color="#354e57"/><stop offset="1" stop-color="#203642"/>
  </linearGradient>
  <linearGradient id="floor" x2="0" y2="1">
    <stop stop-color="#344855"/><stop offset="1" stop-color="#202e3d"/>
  </linearGradient>
  <linearGradient id="bench" x2="1" y2="1">
    <stop stop-color="#625952"/><stop offset=".55" stop-color="#4c4a48"/><stop offset="1" stop-color="#333d42"/>
  </linearGradient>
  <linearGradient id="beam" x1="488" y1="53" x2="589" y2="346" gradientUnits="userSpaceOnUse">
    <stop stop-color="#ffe7a4" stop-opacity=".49"/><stop offset=".46" stop-color="#fbd394" stop-opacity=".22"/><stop offset="1" stop-color="#ffcd84" stop-opacity=".42"/>
  </linearGradient>
  <linearGradient id="pot" x2="1" y2=".65">
    <stop stop-color="#77534e"/><stop offset=".44" stop-color="#533e42"/><stop offset="1" stop-color="#292e3a"/>
  </linearGradient>
  <linearGradient id="leaf" x2=".8" y2="1">
    <stop stop-color="#739f9a"/><stop offset="1" stop-color="#2b5b67"/>
  </linearGradient>
  <linearGradient id="petal" x2=".75" y2="1">
    <stop stop-color="#9ad7f3"/><stop offset=".32" stop-color="#629fdc"/><stop offset="1" stop-color="#3d4898"/>
  </linearGradient>
  <linearGradient id="petalLight" x2=".65" y2="1">
    <stop stop-color="#fff4c9"/><stop offset=".27" stop-color="#aee9ff"/><stop offset=".61" stop-color="#719bdf"/><stop offset="1" stop-color="#4f5caa"/>
  </linearGradient>
  <linearGradient id="gold" x2="0" y2="1">
    <stop stop-color="#f7cf81"/><stop offset=".22" stop-color="#fff1bc"/><stop offset=".36" stop-color="#d5a362"/><stop offset=".54" stop-color="#825432"/><stop offset=".72" stop-color="#cb9458"/><stop offset="1" stop-color="#74503b"/>
  </linearGradient>
  <radialGradient id="skyGlow" cx=".59" cy=".72" r=".59">
    <stop stop-color="#ffc2a3" stop-opacity=".73"/><stop offset=".54" stop-color="#eab6a3" stop-opacity=".29"/><stop offset="1" stop-color="#d5a28d" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="vignette" cx=".55" cy=".52" r=".71">
    <stop offset=".39" stop-color="#101d32" stop-opacity="0"/><stop offset="1" stop-color="#0e1e30" stop-opacity=".60"/>
  </radialGradient>
  <pattern id="metalgrain" width="13" height="13" patternUnits="userSpaceOnUse">
    <path d="M1 3h4m3 5h2m1 4h1M3 11h2" stroke="#bfd3ca" stroke-opacity=".14" stroke-width=".7"/>
  </pattern>
  <clipPath id="window"><path d="M0 78 381 46 768 90V309L381 320 0 307Z"/></clipPath>
`;

const trees = (() => {
  const next = random(580);
  return Array.from({ length: 93 }, (_, i) => {
    const x = i * 8.6 - 10;
    const distance = Math.min(1, Math.abs(x - 455) / 300);
    const base = 276 + next() * 18;
    const height = 12 + next() ** 2 * (22 + distance * 48);
    const y = base - height;
    const width = 4 + next() * 12;
    return `<path d="M${x-width} ${base}l${width*.68} ${-height*.47} -${width*.21} 1 ${width*.53} ${-height*.53} ${width*.66} ${height*.57} -${width*.3} -2 ${width*.64} ${height*.43}Z" fill="${i%3===0 ? '#3d5761' : '#526569'}" opacity="${.28+next()*.35}"/>`;
  }).join('');
})();

const frost = (() => {
  const next = random(920);
  const seams = [
    [16,100,16,311,18], [117,88,117,316,14], [246,66,231,320,18], [378,62,377,320,18],
    [518,71,515,316,10], [665,80,680,320,23], [748,89,748,319,17],
    [-7,188,246,178,11], [657,184,770,190,14], [0,305,768,306,17],
  ];
  return seams.map(([x0,y0,x1,y1,radius], index) => {
    const length = Math.hypot(x1-x0,y1-y0);
    const nx = -(y1-y0)/length, ny = (x1-x0)/length;
    return Array.from({ length: Math.round(length / 4.1) }, (_, i) => {
      const progress = next();
      const offset = (next()-.5) * radius * 2;
      const x = (x0 + (x1-x0)*progress + nx*offset).toFixed(1);
      const y = (y0 + (y1-y0)*progress + ny*offset).toFixed(1);
      const size = (.31 + next()**2*2.15).toFixed(1);
      return i % 9 === 0
        ? `<path d="M0 0v-${size*3}m0 ${size*2} ${size} -${size}m-${size} ${size*2} -${size} -${size}m0 ${size} ${size} ${size}" transform="translate(${x} ${y}) rotate(${index*38+i*17})" fill="none" stroke="#d0e7e1" stroke-width=".7" opacity=".37"/>`
        : `<circle cx="${x}" cy="${y}" r="${size}" opacity="${(.08+next()*.27).toFixed(2)}"/>`;
    }).join('');
  }).join('');
})();

const iceFerns = (() => {
  const next = random(481);
  const sprigs = [
    [35,308,-40,.95], [48,309,-8,.75], [26,294,34,1.05], [105,309,-25,.77],
    [119,186,127,.56], [108,186,-41,.65], [121,79,-155,.95], [684,307,21,.9],
    [677,297,-49,.42], [721,309,-25,1.25], [727,309,14,.8], [662,184,-150,.91],
    [24,84,144,.92], [523,306,25,.62], [731,88,176,.83], [235,306,-43,.62],
  ];
  return sprigs.map(([x,y,angle,scale]) => {
    let branches = 'M0 0Q-2-26 5-49';
    for (let i=0; i<7; i++) {
      const height = 7 + i*5.2;
      const spread = 11 - i*.8;
      const side = i%2 ? 1 : -1;
      const start = height > 31 ? 1.5 : 0;
      const end = start+side*(spread + next()*4);
      branches += `M${start} ${-height}q${side*5} -4 ${end-start} -12m${-side*3} 5l${side*2} -6m${-side*4} 9l${side*5} -1`;
    }
    return `<path d="${branches}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" opacity="${(.33+next()*.35).toFixed(2)}"/>`;
  }).join('');
})();

export const filmGrain = (() => {
  const next = random(174);
  const specks = Array.from({length: 1500}, (_, i) => {
    const x = (next()*768).toFixed(1), y = (next()*432).toFixed(1);
    const width = (.4+next()*1.7).toFixed(1);
    return `<rect x="${x}" y="${y}" width="${width}" height="${i%7===0?1.4:.65}" fill="${i%3===0?'#dce4d3':'#101827'}"/>`;
  }).join('');
  return `<g opacity=".08">${specks}</g>`;
})();

export const room = `
  <path fill="url(#sky)" d="M0 0h768v432H0z"/><path fill="url(#skyGlow)" d="M0 0h768v330H0z"/>
  <g clip-path="url(#window)">
    <path d="M0 241Q107 210 172 224T305 246Q366 248 423 257 507 242 572 243T768 218V331H0Z" fill="#6a7c80"/>
    <path d="M0 262Q74 245 163 251T310 262Q372 253 435 267 557 275 660 245L768 236V330H0Z" fill="#879597"/>
    <path d="M0 266Q92 259 166 271T314 274Q422 282 538 270T768 260" stroke="#bbbbb0" stroke-width="8" opacity=".27" fill="none"/>
    ${trees}
    <path d="M0 283Q112 277 198 294Q339 284 429 294T768 279V325H0Z" fill="#657f83"/>
    <path d="M0 0H768V338H0Z" fill="url(#glass)"/>
    <g fill="#c6d9cd" opacity=".12">
      <path d="M22 104 95 95 24 179H4ZM123 194l68-6-69 79zm116-60 61-65 59-4-95 110-31 1zm149 49 90-7-91 88zm151 2 52 4-68 80 1-52zm134 13 62 3-46 60z"/>
      <path d="M245 78 260 75 250 166 240 175ZM392 186l13-1-12 103-8 9zm158-103 17 2-36 74-8-1zM80 191l11-2-75 88v-14z" opacity=".67"/>
    </g>
    <path d="M25 168l53-64m1 6-37 45m603 93 17-22m27-17 42-49m-37 39 31-37M124 295l44-51m365-133 41-39" fill="none" stroke="#dcf3ea" stroke-opacity=".20" stroke-width="1" stroke-linecap="round"/>
    <path d="M27 303h73m25-3 72 1m188 2 38 1m245-3 66-2M28 103l-4 68m641 34 8 88m62-196 5 61" fill="none" stroke="#e0f3e7" stroke-opacity=".34" stroke-width="1.5" stroke-dasharray="14 3 3 4 25 3"/>
    <g fill="#c4e3de">${frost}</g>
    <g fill="none" stroke="#cce4dd" stroke-width="1.15" stroke-linecap="round">${iceFerns}</g>
  </g>
  <path d="M0 83 389 46 768 87M0 189 397 171 768 191M0 309 393 311 768 305M19 85 12 316M118 73 111 311M246 61 227 316M384 48 377 317M520 58 516 317M657 73 679 314M749 86 768 309" fill="none" stroke="#203946" stroke-width="7"/>
  <path d="M0 86 389 49 768 90M0 191 398 174 768 195M0 311 393 314 768 308M22 87 15 309M121 75 114 311M250 61 231 307M388 48 381 311M523 61 520 306M661 74 682 304M752 87 768 290" fill="none" stroke="#819794" stroke-width="1.25" opacity=".81"/>
  <path d="M0 0h768v21l-97 15L387 9 91 45 0 44Z" fill="#172a3a"/>
  <path d="M0 44 387 9 768 42M0 86 389 50 768 91M65 39 15 85m155-59-52 50m180-62-53 49m141-54-2 42m109-34 28 45m100-31 38 44m67-37 25 46" stroke="#223949" stroke-width="6" fill="none"/>
  <path d="M0 42 387 7 768 40M0 81 389 45 768 86M67 37 18 82m154-58-49 48m177-60-50 47m138-50-2 38m110-32 28 44m99-29 38 44m67-36 24 44" stroke="#93a398" stroke-width="1.2" fill="none" opacity=".63"/>
  <path d="M0 1 32 0 24 434H0Z M728 0h18l22 430h-24Z" fill="#162b38"/>
  <path d="M25 0 17 432M735 0l17 432" fill="none" stroke="#647c78" stroke-width="2"/>
  <path d="M0 318 767 312v120H0Z" fill="url(#stone)" stroke="#1b303a" stroke-width="5"/>
  <path d="M1 322 767 316M0 370l768-5M101 324l-2 46m42 0-3 62m373-113 1 45m63 3 2 65m89-113 5 46" stroke="#78928b" stroke-opacity=".27" fill="none" stroke-width="1.5"/>
  <path d="M0 326l127 1m-77 43h83m303-47h47m161 47 94-1m-77 20 19-1m-265 7 64-1" stroke="#203745" stroke-width="3" opacity=".7"/>
  <path d="M0 383Q398 381 768 375V432H0Z" fill="url(#floor)"/>
  <path d="M0 383Q398 381 768 375M0 415 768 403M108 432l82-50m211 50 9-52m227 50-83-52" stroke="#1b303e" stroke-width="2.1" fill="none"/>
  <path d="M0 385Q398 383 768 377M0 416 768 404M43 426l94-1m219-10 77-1m-48-25 43-1" stroke="#749096" opacity=".24" stroke-width="1" fill="none"/>
  <g fill="none">
    <path d="M0 52q37 1 84 19t122-6M657 74q-17 52 4 120" stroke="#223641" stroke-width="3"/>
    <path d="M9 49q44 3 76 17t115-6" stroke="#6b8582" stroke-width="1"/>
  </g>
  <g stroke="#263b46" stroke-width="1.25" fill="#80948b">
    <circle cx="116" cy="189" r="2"/><circle cx="237" cy="180" r="2"/><circle cx="382" cy="172" r="2"/>
    <circle cx="520" cy="179" r="2"/><circle cx="668" cy="187" r="2"/><circle cx="743" cy="191" r="2"/>
    <circle cx="12" cy="309" r="2"/><circle cx="378" cy="312" r="2"/><circle cx="519" cy="310" r="2"/>
  </g>
  <path fill="url(#vignette)" d="M0 0h768v432H0Z"/>
`;

export function shutter(amount, handle, dx) {
  const p = amount * 52;
  const cableX = 452 + dx;
  const top = 76 + (cableX - 439) * .108;
  return `
    <path d="M370 42 551 59M381 73 525 91" fill="none" stroke="#18323d" stroke-width="4"/>
    <path d="M370 40 548 57M382 73 527 92" fill="none" stroke="#79918b" stroke-width="1.15"/>
    <path d="M431 47 491 52 554 59 525 91 435 80Z" fill="#142833" stroke="#162b37" stroke-width="5"/>
    <path d="M436 50 490 54 549 61 522 87 438 77Z" fill="#fadb9b" opacity="${.18 + .82 * amount}"/>
    <path d="M485 50 554 58 525 91 461 84M431 46 438 80 526 91" fill="none" stroke="#72938f" stroke-width="2"/>
    <g transform="translate(${-p} ${-.116*p})">
      <path d="M432 48 551 60 523 88 434 78Z" fill="#27444f" stroke="#172c3a" stroke-width="3"/>
      <path d="M435 50 545 62 523 84 436 76Z" fill="url(#metalgrain)"/>
      <path d="M435 52 547 62M436 61l103 10m-103-2 95 10" fill="none" stroke="#76938d" stroke-width="1.4" opacity=".85"/>
      <path d="M441 48v31m80-23-15 30" stroke="#1c313d" stroke-width="2"/>
    </g>
    <path d="M${cableX} ${top}L${handle.x+4} ${handle.y-15}" stroke="#162934" stroke-width="3.3"/>
    <path d="M${cableX+.7} ${top}L${handle.x+4.7} ${handle.y-15}" stroke="#a49d7f" stroke-width=".9"/>
    <circle cx="${cableX}" cy="${top}" r="6" fill="#213641" stroke="#6c8b87" stroke-width="1.2"/>
    <circle cx="${cableX}" cy="${top}" r="2" fill="#a69164"/>
  `;
}

export const bench = `
  <path d="M502 355 570 334 768 341V432H512Z" fill="#1e3038" stroke="#132733" stroke-width="3"/>
  <path d="M500 350 568 334 768 339v33l-264-6Z" fill="url(#bench)" stroke="#21343d" stroke-width="3"/>
  <path d="M502 351l265 5m-235-11 236 4m-198-12 198 5" stroke="#9e8976" stroke-opacity=".43" fill="none"/>
  <path d="M504 366 768 372v12l-262-6Z" fill="#314149" stroke="#1b2c37" stroke-width="2"/>
  <path d="M515 378l16 1 4 53h-12Zm200 5h15l-1 49h-15Z" fill="#263741" stroke="#182b35" stroke-width="2"/>
  <path d="M506 368l258 6m-20 1-43-1m-140-10 35 1" stroke="#796f63" stroke-width="1.2" opacity=".7"/>
  <path d="M629 401q27-8 46 2l-5 29h-46Z" fill="#3c4445" opacity=".53"/>
  <path d="M638 404q15-9 30-2m-5-3v-14m5 17 22 17" stroke="#627168" stroke-width="3" fill="none" opacity=".48"/>
`;

export const foreground = `
  <path d="M0 355q31 1 68 35l23 42H0Z" fill="#132d38"/>
  <path d="M56 425C47 388 33 359 10 332m38 80C25 394 6 391-7 389m80 41c-4-24 0-48 18-61m-42 51C36 400 12 364-9 362" stroke="#35606a" stroke-width="2.6" fill="none"/>
  <path d="M21 351q-20-9-24-36 18 7 24 36Zm12 19q-4-27 4-34 9 20-4 34Zm9 29q-26-8-32-31 19 14 32 31Zm26 4q-3-31 18-44-1 25-18 44ZM24 405q-20 0-27-19 18 4 27 19Z" fill="#22464f"/>
  <path d="M768 264q-19 15-23 45m23-12q-19 21-23 42" stroke="#35565c" fill="none" stroke-width="2"/>
  <path d="M746 309q-17-12-11-34 12 10 11 34Zm3-8q-5-26 19-39v15q-6 15-19 24Zm-4 30q-19-9-20-24 14 2 20 24Zm2 1q8-18 21-21v12q-9 9-21 9Z" fill="#26464e"/>
`;

const motes = (() => {
  const next = random(475);
  return Array.from({length: 19}, () => [next()*39, next()*263, next(), next()]);
})();

export function sunlight(level, edge, time) {
  const dust = motes.map(([x,y,scale,phase]) => {
    const height = 71+(y+time*(2+scale*3)) % 263;
    return `<circle cx="${496+(height-71)*.252+x+2*Math.sin(time+phase*6)}" cy="${height}" r="${.35+scale*.65}" opacity="${.18+.24*Math.sin(time*1.6+phase*3)**2}"/>`;
  }).join('');
  return `
    <defs>
      <linearGradient id="rayFalloff" x1="0" x2="0" y1="${edge-40}" y2="${edge}" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fff"/><stop offset="1" stop-color="#000"/>
      </linearGradient>
      <mask id="rayEdge" maskUnits="userSpaceOnUse" x="480" y="46" width="177" height="320">
        <rect x="480" y="46" width="177" height="320" fill="url(#rayFalloff)"/>
      </mask>
    </defs>
    <g opacity="${level}" mask="url(#rayEdge)">
      <path d="M505 57 550 61 623 331 569 352 489 85Z" fill="url(#beam)"/>
      <path d="M510 58 517 59 585 343 573 350 495 83Z" fill="#ffe5ae" opacity=".10"/>
      <path d="M558 347 609 334 643 341 595 357Z" fill="#ffce88" opacity=".68"/>
      <path d="M558 347 595 357 643 341" stroke="#fff0b3" opacity=".46" stroke-width=".85" fill="none"/>
      <g fill="#fff1bc">${dust}</g>
    </g>
  `;
}

export function flower(warm, lift, sway=0) {
  const x = 561 + lift*9 + sway, y = 281 - lift*17;
  const petals = [
    { angle: -61, unfurl: -24, shape: 'M0 3C-8-1-8-14-4-21q4-6 9-2 9 10 0 25Z', rib: 'M1 1q-6-10-2-20', opacity: .70 },
    { angle: 18, unfurl: 15, shape: 'M0 3q-6-7-4-15 2-10 9-12 9 2 7 11Q10-4 3 3Z', rib: 'M2 0q1-12 5-19', opacity: .50 },
    { angle: 100, unfurl: 20, shape: 'M0 3q-8-9-6-16 4-9 10-7 12 7-1 22Z', rib: 'M1 0q-3-7-1-17', opacity: .39 },
    { angle: 159, unfurl: 37, shape: 'M0 2q-8-4-9-14-1-6 4-8 13-1 9 15L2 2Z', rib: 'M1 2q-4-5-5-16', opacity: .28 },
    { angle: -131, unfurl: 7, shape: 'M0 3q-6-3-9-13-3-8 3-12 6-1 12 9Q10-4 2 3Z', rib: 'M1 1q-5-6-7-17', opacity: .65 },
  ];
  return `
    <path d="M580 347l24-4 35 3-27 8Z" fill="#695148" opacity="${warm*.53}"/>
    <ellipse cx="588" cy="351" rx="33" ry="5" fill="#24333a" opacity=".78"/>
    <path d="M564 317l7 27q3 6 16 6t17-6l8-27Z" fill="url(#pot)" stroke="#273341" stroke-width="1.8"/>
    <path d="M570 326q6 4 35 0m-30 15q8 3 23 0m-24-11 3 7" fill="none" stroke="#bc845f" stroke-width="1.1" opacity=".51"/>
    <path d="M570 323l5 20q10 6 18 4l4-22" fill="#d68c5d" opacity="${warm*.48}"/>
    <path d="M561 315q1-6 25-7t27 6l-2 8q-19 6-48 0Z" fill="#644f50" stroke="#313742" stroke-width="1.5"/>
    <ellipse cx="587" cy="315" rx="24.6" ry="5.6" fill="#302e35" stroke="#a27e6a" stroke-width="1.35"/>
    <path d="M564 319q24 5 46-1" stroke="#fab985" fill="none" stroke-width="1.35" opacity="${.25+warm*.65}"/>
    <path d="M581 314l3-1 5 1 8-2 7 1m-34 2 3-1 3 1" fill="none" stroke="#c1b09c" opacity=".45"/>
    <path d="M586 315C590 299 590 282 ${582+lift*2} ${272-lift*10}Q${575+lift*8} ${259+lift*1} ${x} ${y}" fill="none" stroke="#244953" stroke-width="4.3"/>
    <path d="M586 315C590 299 590 282 ${582+lift*2} ${272-lift*10}Q${575+lift*8} ${259+lift*1} ${x} ${y}" fill="none" stroke="#81ac9b" stroke-width="1.7"/>
    <path d="M586 303q-15-21-35-16 7 13 24 13Z M589 296q6-19 27-23-2 16-18 21Z M588 309q12-12 22-8-6 9-17 9Z" fill="url(#leaf)" stroke="#284b54" stroke-width="1.25"/>
    <path d="M555 288q14 5 28 12m8-5 22-19m-24 32 15-5" fill="none" stroke="#b1cdc1" stroke-width=".9" opacity=".75"/>
    <path d="M555 287l7 2m4 0 5 2m27-11 6-3m3-1 5-2" stroke="#d8e8d6" stroke-width="1.3" opacity=".69"/>
    <path d="M559 289q9 0 18 7m17-10q6-8 17-11m-20 31q7-4 13-4" stroke="#d1dca5" opacity="${warm*.72}" stroke-width="1.55" stroke-linecap="round" fill="none"/>
    <g transform="translate(${x} ${y}) rotate(${-36+lift*21+sway*3}) scale(${.76+lift*.24} ${.91+lift*.09})" stroke-linejoin="round">
      ${petals.map(({angle, unfurl, shape, rib, opacity}) => `<g transform="rotate(${angle+unfurl*(1-lift)})">
        <path d="${shape}" fill="url(#petal)" stroke="#303e72" stroke-width="1.3"/>
        <path d="${shape}" fill="url(#petalLight)" opacity="${.12+warm*opacity}"/>
        <path d="${rib}" stroke="#c3ecfc" stroke-width=".92" opacity="${.37+opacity*.38}" stroke-linecap="round" fill="none"/>
      </g>`).join('')}
      <path d="M-4-1q4-4 8-2 5 3 1 7-6 4-10-1Z" fill="#414574"/>
      <path d="M-3-.4q3-3 7-2 3 2 0 5-4 2-7 0Z" fill="#e7bc74"/>
      <path d="M-2 .2l1-.9m2-.6h1.1m.8 1.8-.5 1m-2.6.1h1.1" fill="none" stroke="#fff4cc" stroke-width="1.1" stroke-linecap="round"/>
    </g>
  `;
}

export function brass(handle) {
  return `<g transform="translate(${handle.x} ${handle.y})">
    <path d="M1-17q1-3 5-2l1 13-7 3Z" fill="url(#gold)" stroke="#4b3b34" stroke-width="1.4"/>
    <path d="M-14-4q12-3 31-1l2 7q-14 5-33 2Z" fill="url(#gold)" stroke="#4b3732" stroke-width="1.45"/>
    <path d="M-13-6q4 5 1 11l-4 1q-5-3-3-8l1-4Zm31-1q6-1 6 5 0 6-5 7l-4-1q3-5-1-10Z" fill="url(#gold)" stroke="#4b3732" stroke-width="1.4"/>
    <path d="M-9-3q10-2 22-1m6-1 2 1M3-16l1 5m-21 7 2 1" stroke="#fff1b6" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M-9 2l4-1m13 0 4-1" stroke="#6d553c" stroke-width=".8" opacity=".8"/>
  </g>`;
}
