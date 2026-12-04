// A limestone landing above a harbor. Keep the highest contrast at the figures.
const shape = (d, fill, opacity = 1) => ({ type: 'path', d, fill, opacity });
const line = (d, stroke, strokeWidth, opacity = 1) => ({
  type: 'path', d, fill: 'none', stroke, strokeWidth, opacity, strokeLinecap: 'round', strokeLinejoin: 'round',
});
const layer = (id, shapes) => ({ id, shapes });
function wash(y1, y2, colors) {
  return { type: 'linear', units: 'userSpaceOnUse', x1: 0, x2: 0, y1, y2,
    stops: colors.map(([offset, color]) => ({ offset, color })) };
}
function noise(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function harbor() {
  const marks = [
    shape('M0 0H960V540H0Z', '@sky'),
    shape('M168 103Q229 97 253 83Q266 74 280 78Q304 61 332 74Q347 68 362 80Q386 78 394 86Q429 78 445 88Q474 87 504 99Q367 91 318 99T168 103Z','#f1cab6',.72),
    shape('M610 69Q660 64 685 54Q707 49 719 53Q743 40 779 53Q811 52 831 62Q863 61 891 71Q739 63 675 70Z','#ffe3bd',.76),
    shape('M0 242Q102 198 139 204Q170 185 190 190Q247 147 281 152Q313 129 339 144Q378 158 400 155Q429 152 465 176Q513 206 552 213Q643 199 706 168Q736 152 771 153Q796 143 826 132Q871 111 925 118L960 98V294H0Z','#a3acbb'),
    shape('M0 242Q102 198 139 204Q170 185 190 190Q247 147 281 152Q313 129 339 144Q378 158 400 155Q429 152 465 176Q513 206 552 213Q643 199 706 168Q736 152 771 153Q796 143 826 132Q871 111 925 118L960 98V294H0Z','@haze',.69),
    shape('M70 218q42 -22 69 -14q30 -20 51 -13q36 -23 50 -30l42 -8 -34 21 -10 1 -31 17 -17 1 -29 15 -31 2Z','#d4c1bd',.72),
    shape('M295 151l26 -10 18 2 37 12 -23 -1 -13 -4 -24 9 -15 2 -24 16 -12 1Z','#d8c6c1',.58),
    shape('M573 211l97 -28 42 -18 50 -9 -27 13 -34 8 -11 8 -26 6 -19 9Z','#d7c7c0',.46),
    shape('M786 151q74 -41 137 -30l37 -21v7l-30 20 -26 -2 -39 7 -24 9 -12 -2 -21 11Z','#ddc9bf',.68),
    shape('M0 245Q99 230 172 233Q227 219 250 212L305 208Q342 192 381 198Q415 188 451 195Q519 226 595 228Q645 218 674 221Q713 215 737 222L810 207L938 196L960 198V287H0Z','@headland'),
    shape('M0 243Q315 238 571 244Q785 249 960 237V375H0Z','@water'),
  ];
  const rand = noise(8801);
  marks.push(shape('M0 243Q315 238 571 244Q785 249 960 237V375H0Z','@tidalWash',.53));
  for (let i=0; i<130; i++) {
    const x = Math.round(rand()*975), y = Math.round(251+rand()*104);
    const width = Math.round(2+rand()*rand()*59);
    marks.push(shape(`M${x} ${y}q${width*.4} -1.6 ${width} -1q-6 2 -${width} 2Z`,
      x>650 ? '#ffe4b2' : '#c7cecb', .13+rand()*.31));
  }
  // The headland carries the clustered shapes of houses and a bell tower.
  marks.push(shape('M642 246Q706 229 740 216L791 201L827 187Q875 172 895 153L960 137V242Q800 249 642 246Z','@headland'));
  for (let i=0; i<47; i++) {
    const x = 693+rand()*290, w = 5+rand()*12, h = 3+rand()*10;
    const y = 247-(x-693)*.25-rand()*12;
    marks.push(shape(`M${x} ${y}v${-h}l${w} -1v${h}Z`,['#d8bd9f','#bec2ad','#a6b0a7'][i%3]),
      shape(`M${x-1} ${y-h}l${w*.53} -3l${w*.65} 2Z`,'#9b9090'));
  }
  marks.push(shape('M651 246l56 -5 16 -5 29 -4 9 -5 49 -6 15 -8 18 -1 8 -6 47 -8 25 -14 37 -6v4l-41 9 -25 14 -48 8 -14 8 -31 3 -19 8 -30 3 -17 6 -49 5Z','#b7b6a4',.85),
    shape('M849 184l1 -33 7 -1 1 32Z','#d4c3a9'),
    shape('M848 151l3 -4 2 -9 2 9 4 4Z','#8a8a91'),
    line('M852 155v4m3 -5v4','#9d9792',1.25),
    shape('M756 272q15 3 26 -1l-5 4 -15 1Z','#79898b'),
    shape('M769 268l-9 2 10 -21Z','#f4e4c9'), line('M770 248l1 24','#95a3a0',.85),
    line('M758 278q8 -1 19 -1','#eee2cb',1.2));
  return marks;
}
function landing() {
  const rand = noise(7784);
  const stone = [
    shape('M0 324Q229 333 484 337L960 321V378Q590 386 0 372Z','@parapet'),
    shape('M0 321Q225 331 486 333L960 316V323Q704 334 486 339Q200 337 0 330Z','#dac6a8'),
    line('M94 331l-3 27m134 -23l1 24m192 -21l-1 22m155 -21l2 18m284 -27l2 20','#928f84',1.35,.61),
    shape('M0 366Q433 376 960 360V540H0Z','@floor'),
    shape('M0 366Q433 376 960 360V540H0Z','@limestone',.69),
    shape('M0 365L197 371Q231 377 252 377L230 382L194 383L211 388L163 396L177 399Q150 405 112 407L65 424L96 426L33 442L0 449Z','#858a89',.55),
    shape('M0 479L91 455L160 452L156 446L233 436L329 434L285 442L217 447L228 451L110 471L158 477L80 487L36 501L0 504Z','#79828a',.25),
    shape('M960 399l-95 5 35 4 -45 7 52 1 -76 9 23 3 106 -6Z','#eee0bd',.62),
  ];
  // Interrupted lines and chipped edges define the tile planes without a ruled grid.
  for (const [y, skew, breaks] of [[388,3,[80,270,451,671,867]],[417,6,[8,168,382,604,832]],
    [464,11,[73,262,512,771,946]],[531,20,[5,155,441,718,935]]]) {
    for (const x of breaks) {
      const length = Math.round(36+rand()*116);
      stone.push(line(`M${x} ${y-x*.018}q${length*.29} 1 ${length} ${-length*.018}`,
        '#978e88',1+rand(),.52),
        line(`M${x+5} ${y+2-x*.018}l${length*.64} ${-length*.012}`,'#ead2b1',1.7,.66),
        line(`M${x} ${y-x*.018}l${-skew} 6l${-skew*.65} ${3+rand()*8}`,'#9b9189',1.05,.55));
    }
  }
  for (let i=0; i<120; i++) {
    const x = Math.round(rand()*963), y = Math.round(375+rand()*167);
    const w = 2+Math.round(rand()*rand()*29);
    stone.push(shape(`M${x} ${y}l${w*.6} -1.5 ${w*.4} .8 -${w*.85} 2Z`, i%3?'#e4ceaf':'#898583',.28));
  }
  // The keeper's boots stay rooted while she lowers. The low sun casts left.
  stone.push(shape('M393 401q-6 4 -29 5l-41 1 -21 3 -61 2 15 -4 48 -8 19 -3 34 3Z',
    '#676b75',.32),
    shape('M307 401q9 -5 26 -2l7 3q-14 3 -34 3Zm53 -1q12 -3 30 0l6 2q-15 3 -35 2Z',
      '#595f69',.48));
  return stone;
}
function frameGarden() {
  const leaves = [
    shape('M0 0H117Q99 57 74 102Q52 147 63 186Q82 222 62 266Q59 282 68 333L85 365L54 378L0 374Z','@bark'),
    shape('M0 0h63Q83 52 52 100Q28 143 42 181Q62 222 43 262L48 353L17 370L0 360Z','#3d4c58'),
    shape('M0 35Q45 57 79 44Q155 11 233 23Q254 23 287 10Q230 34 202 30Q127 28 87 57Q41 75 0 58Z','#4f555c'),
    shape('M25 333Q45 301 41 277Q37 247 53 214Q31 192 35 159Q34 116 62 89Q41 131 48 160Q40 184 58 205Q65 226 50 259Q43 281 53 307L47 335Z','#626c6b'),
    shape('M10 230q14 -32 8 -53q-2 -21 14 -38q-12 30 -6 48q-1 27 -16 43Z','#6e7771',.75),
    line('M54 322q-3 -21 4 -39m-20 -66q12 -23 9 -34m-34 -11q0 -25 14 -49','#9b9b7f',1.25,.62),
    line('M11 68Q113 65 155 40Q197 20 261 42M56 77Q116 77 142 106',
      '#666360',4.2),
    shape('M0 352L65 344L87 351L85 356L100 360L99 371L0 383Z','#a8a598'),
  ];
  const rand = noise(447);
  const edges = ['#43585a','#516762','#63766a','#798773','#8c9277'];
  for (let i=0; i<230; i++) {
    const x = rand()*340-20;
    const canopy = 91*(1-Math.min(1,x/330)) + 11*Math.sin(x/19);
    const y = rand()*(canopy+28)-22;
    const size = 5+rand()*16, sign = rand()>.5?1:-1;
    leaves.push(shape(`M${x} ${y}q${size*.27*sign} -7 ${size*sign} -6q${-size*.23*sign} 9 ${-size*sign} 6Z`,edges[i%edges.length]));
  }
  for (const [x,y] of [[35,62],[68,76],[94,55],[114,66],[144,44],[174,49],[196,29],[213,35],[243,24],[263,17]]) {
    for (let j=0;j<9;j++) {
      const px=x+(rand()-.5)*24, py=y+(rand()-.5)*17;
      leaves.push(shape(`M${px} ${py}q-5 -3 -4 -7q3 -2 6 1q2 -5 5 -4q3 4 -1 7l-4 3Z`,
        ['#a26e77','#bd827e','#d69c8d','#916e79'][j%4]));
    }
  }
  return leaves;
}
export function terrace() {
  const pigment = (seed, colors, x, y, width, height, angle) => ({
    type:'pigment', colors, seed, bounds:{x,y,width,height}, scale:2.4, variation:1.55,
    grain:.25, streak:.88, angle,
  });
  return { paints: {
    sky: wash(0,249,[[0,'#8299b6'],[.47,'#d4bec0'],[.82,'#f3d4bc'],[1,'#f5deba']]),
    water: wash(240,370,[[0,'#b1bdbe'],[.42,'#a8bebb'],[1,'#829fa2']]),
    parapet: wash(328,378,[[0,'#a9a89a'],[1,'#b9af99']]),
    floor: wash(361,540,[[0,'#b5afa0'],[.31,'#d0bfa5'],[1,'#af9f97']]),
    limestone:pigment('limestone',['#998f97','#cebea9','#f2dcbc'],0,358,960,184,8),
    haze:pigment('hill wash',['#8e98b0','#b6b1bf','#dac3be'],0,96,960,200,-28),
    headland:pigment('islands',['#799398','#90a3a5','#c1bbb0'],0,126,960,167,-18),
    tidalWash:pigment('ripples',['#879fa8','#b1c2bd','#d9cdb6'],0,231,960,146,0),
    bark:pigment('bark',['#354954','#506166','#82867a'],0,0,120,382,82),
  }, layers:[layer('distance',harbor()),layer('stone',landing()),layer('garden',frameGarden())] };
}
