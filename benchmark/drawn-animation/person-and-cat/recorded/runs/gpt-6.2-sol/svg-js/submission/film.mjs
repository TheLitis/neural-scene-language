const WIDTH = 960;
const HEIGHT = 540;
const INK = '#2c292b';

const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => u * u * (3 - 2 * u);
const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const wave = (t, a, b) => Math.sin(Math.PI * ease(t, a, b));
const xy = (x, y) => [x, y];
const fmt = n => Number(n.toFixed(2));
const pt = p => p.map(fmt).join(' ');
const add = (a, b, scale = 1) => a.map((v, i) => v + b[i] * scale);
const sub = (a, b) => add(a, b, -1);
const blend = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const unit = v => {
  const length = Math.hypot(...v) || 1;
  return v.map(n => n / length);
};
const normal = v => [-v[1], v[0]];

function path(d, fill, stroke = 'none', width = 1, extra = '') {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}
const line = (d, stroke, width = 1, extra = '') => path(d, 'none', stroke, width, extra);
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${fmt(x)}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const group = (content, extra = '') => `<g ${extra}>${content}</g>`;
const at = (p, angle = 0) => `transform="translate(${pt(p)}) rotate(${fmt(angle)})"`;

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Slope-limited interpolation keeps holds still and lets successive motion keys flow.
function poseAt(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  const end = keys.length - 1;
  if (t >= keys[end][0]) return keys[end].slice(1);
  const i = keys.findIndex(key => key[0] > t) - 1;
  const a = keys[i], b = keys[i + 1];
  const dt = b[0] - a[0], u = (t - a[0]) / dt;
  const u2 = u * u, u3 = u2 * u;
  const slope = (m, n) => m * n > 0 ? 2 * m * n / (m + n) : 0;
  return a.slice(1).map((v, k) => {
    const j = k + 1, next = b[j];
    const current = (next - v) / dt;
    const prev = i > 0 ? (v - keys[i - 1][j]) / (a[0] - keys[i - 1][0]) : 0;
    const after = i + 1 < end ? (keys[i + 2][j] - next) / (keys[i + 2][0] - b[0]) : 0;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * dt * slope(prev, current) +
      (-2 * u3 + 3 * u2) * next + (u3 - u2) * dt * slope(current, after);
  });
}

// Offsets at the joints give each sleeve and trouser leg a continuous contour.
function limb(a, b, c, widths, fill, edge = INK, weight = 1.6) {
  const upper = normal(unit(sub(b, a)));
  const lower = normal(unit(sub(c, b)));
  const joint = unit(add(upper, lower));
  const [start, bend, end] = widths;
  const contour = side => [
    add(a, upper, side * start),
    add(b, upper, side * bend), add(b, joint, side * bend),
    add(b, lower, side * bend), add(c, lower, side * end)
  ];
  const [a1, b1, b2, b3, c1] = contour(1);
  const [a2, d1, d2, d3, c2] = contour(-1);
  return path(`M${pt(a1)} Q${pt(blend(a1, b1, .6))} ${pt(blend(b1, b2, .67))}
    Q${pt(b3)} ${pt(blend(b3, c1, .38))} L${pt(c1)} Q${pt(c)} ${pt(c2)}
    L${pt(blend(d3, c2, .38))} Q${pt(d3)} ${pt(blend(d1, d2, .67))}
    Q${pt(blend(a2, d1, .6))} ${pt(a2)} Q${pt(add(a, unit(sub(a, b)), start * .65))} ${pt(a1)}Z`, fill, edge, weight);
}

const adultKeys = [
  // time, pelvis, shoulder, head and head angle, near knee, far knee
  [0,    378,319, 381,248, 389,205,-5, 396,372, 362,373],
  [.58,  378,319, 381,248, 389,205,-5, 396,372, 362,373],
  [.92,  378,320, 383,249, 392,207,14, 397,372, 362,374],
  [1.32, 377,322, 386,251, 395,211,18, 397,373, 361,374],
  [1.55, 374,327, 385,257, 398,219,19, 399,374, 361,377],
  [1.84, 383,345, 394,274, 407,237,19, 422,378, 373,390],
  [2.12, 380,370, 402,299, 416,266,21, 437,379, 391,404],
  [2.42, 371,390, 406,327, 422,296,22, 437,381, 404,409],
  [2.68, 370,391, 408,334, 424,304,23, 438,382, 406,407],
  [3.10, 371,391, 410,334, 426,304,21, 438,382, 406,407],
  [3.45, 371,391, 410,335, 427,304,18, 438,382, 406,407],
  [3.87, 370,391, 409,334, 426,304,16, 437,382, 406,407],
  [4.23, 370,390, 410,332, 427,302,17, 437,381, 406,407],
  [4.69, 371,391, 410,334, 426,305,19, 438,382, 406,407],
  [5.26, 370,392, 409,336, 425,307,18, 437,383, 406,408],
  [6,    370,392, 409,336, 425,307,18, 437,383, 406,408]
];
const offeringKeys = [
  // time, elbow, wrist, palm pitch, opening of fingers
  [0,    397,281, 391,320, 74,0],
  [.97,  398,282, 392,319, 70,0],
  [1.5,  400,285, 394,325, 68,0],
  [1.87, 414,306, 424,342, 39,.12],
  [2.17, 424,331, 449,363, 25,.33],
  [2.49, 433,356, 471,379,  9,.75],
  [2.84, 434,367, 482,384, -3,1],
  [3.38, 434,368, 482,384, -4,1],
  [3.62, 434,368, 482,385, -3,1],
  [3.82, 434,369, 482,389, -3,.95],
  [4.02, 436,367, 487,392, -9,.90],
  [4.22, 440,363, 496,388,-15,.77],
  [4.42, 442,367, 501,387, -9,.65],
  [4.72, 437,372, 493,391,  3,.80],
  [5.15, 435,372, 485,393,  5,.88],
  [6,    435,373, 484,393,  4,.88]
];
const braceKeys = [
  [0,360,281, 363,321], [1.45,361,285, 364,324],
  [1.83,365,301, 385,327], [2.18,371,329, 401,350],
  [2.43,382,352, 411,370], [2.68,387,361, 416,376],
  [3.2,389,362, 416,375], [4.35,388,361, 415,374],
  [5.4,388,363, 415,376], [6,388,363, 415,376]
];

function boot(ankle, pitch, near) {
  return group(
    path('M-10 -18 Q-3 -21 8 -17 L9 -5 Q14 -2 23 -1 Q32 0 34 6 L33 10 Q12 14 -11 10 L-13 6Z',
      near ? '#463c39' : '#36353a', INK, 1.7) +
    path('M-12 5 Q3 9 14 7 Q26 8 34 5 L34 10 Q18 14 -12 11Z', '#25272d', INK, 1) +
    line('M-9 -14 Q-3 -11 6 -13 M-8 -10 L-7 4 M8 -6 Q13 -6 15 -3 M11 -3 L18 0 M15 0 L21 2',
      near ? '#b89673' : '#7b6f66', 1.05) +
    line('M23 2 Q28 2 31 5 M-8 9 L5 10 M11 10 L23 9', '#c18762', .85, 'opacity=".67"'),
    at(ankle, pitch)
  );
}

function trousers(hip, knee, ankle, near) {
  const color = near ? 'url(#pants)' : '#51444a';
  const thighNormal = normal(unit(sub(knee, hip)));
  const shinNormal = normal(unit(sub(ankle, knee)));
  const seamStart = add(blend(hip, knee, .22), thighNormal, -11);
  const seamKnee = add(knee, unit(add(thighNormal, shinNormal)), -7);
  const seamEnd = add(ankle, shinNormal, -6);
  const fold = add(knee, normal(unit(sub(hip, ankle))), 5);
  return limb(hip, knee, add(ankle, [0,-9]), [near ? 18 : 15, near ? 14 : 11, 9], color) +
    line(`M${pt(seamStart)} Q${pt(add(seamKnee,[3,-6]))} ${pt(blend(seamKnee,seamEnd,.43))} L${pt(add(seamEnd,[0,-11]))}`,
      near ? '#bc8e70' : '#827078', 1.13, 'opacity=".72"') +
    line(`M${pt(fold)} q6 -3 9 -2 M${pt(add(fold,[-2,5]))} q5 -2 8 -1`, '#3d373c', 1.05, 'opacity=".77"') +
    line(`M${pt(add(ankle,[-7,-13]))} q8 3 16 0`, '#332d33', 1.3);
}

function jacket(shoulder, hip) {
  const down = sub(hip, shoulder);
  const angle = -Math.atan2(down[0], down[1]) * 180 / Math.PI;
  const scale = Math.hypot(...down) / 74;
  return group(
    path('M-13 -13 Q-28 -9 -28 6 Q-25 19 -23 33 L-27 68 Q-15 80 7 78 L25 72 Q24 49 24 31 L29 6 Q22 -8 13 -11 L6 -15Z',
      'url(#coat)', INK, 1.9) +
    path('M-26 6 Q-24 34 -19 48 L-23 68 Q-8 75 5 74 L4 77 Q-15 79 -27 68 L-24 36Z', '#254249') +
    path('M-14 -14 Q-10 -22 -4 -21 L13 -14 L19 -7 L12 1 Q2 -7 -12 -3 L-20 1Z', '#9c5945', INK, 1.4) +
    path('M-7 -16 L9 -11 L14 -3 L8 -4 L1 -7 L-10 -5Z', '#d19a68') +
    line('M-18 1 Q-23 10 -19 23 M16 1 Q24 8 23 19 M16 25 Q11 43 15 69 M-23 65 Q-1 75 21 68',
      '#9f9e77', 1.15, 'opacity=".69"') +
    path('M-17 42 Q-9 41 -1 47 L-3 62 Q-13 63 -19 58Z', '#395d5d', '#2c4546', 1.25) +
    line('M-17 45 Q-10 45 -4 49 M-15 49 L-16 56 M-1 68 L5 70 M18 36 L20 33', '#929778', 1, 'opacity=".7"') +
    ellipse(17, 47, 1.5, 1.5, '#d6a06a') + ellipse(19, 62, 1.5, 1.5, '#d6a06a'),
    `${at(shoulder, angle).slice(0, -1)} scale(1 ${fmt(scale)})"`
  );
}

function sleeve(shoulder, elbow, wrist, near) {
  const cuff = add(wrist, unit(sub(elbow, wrist)), 6);
  const n = normal(unit(sub(cuff, elbow)));
  const a = add(blend(shoulder, elbow, .15), normal(unit(sub(elbow, shoulder))), near ? -8 : 7);
  const b = add(blend(elbow, cuff, .23), n, near ? -8 : 6);
  const c = add(cuff, n, near ? -6 : 5);
  return limb(shoulder, elbow, cuff, near ? [14, 11, 8] : [12, 9, 7],
    near ? 'url(#sleeve)' : '#2c4b50') +
    line(`M${pt(a)} Q${pt(add(b,[-4,-3]))} ${pt(b)} T${pt(c)}`, near ? '#909975' : '#6a7770', 1.15, 'opacity=".82"') +
    line(`M${pt(add(cuff,n,-7))} Q${pt(add(cuff,unit(sub(cuff,elbow)),-2))} ${pt(add(cuff,n,7))}`, '#b29368', 1.1) +
    line(`M${pt(add(elbow,n,5))} l6 2 m-7 2 l4 1`, '#315053', 1.05);
}

function openHand(wrist, angle, open) {
  const palm = lerp(14, 20, open);
  const tip = lerp(20, 32, open);
  const curl = lerp(5, -4, open);
  const thumb = lerp(-2, -7, open);
  return group(
    path(`M-8 -5 Q1 -5 5 -4 Q9 ${thumb} 14 ${thumb - 1} Q18 ${thumb} 16 ${thumb + 2} L12 -1
      Q${palm} 1 ${tip - 4} ${curl} Q${tip + 2} ${curl - 1} ${tip} ${curl + 3}
      Q${tip - 1} ${curl + 6} ${tip - 7} 5 Q${palm} 8 10 8 L-8 4Z`, 'url(#skin)', '#5a3b36', 1.32) +
    line(`M9 1 Q16 4 ${palm + 2} 2 M${tip - 10} 5 Q${tip - 5} ${curl + 5} ${tip - 2} ${curl + 3}`, '#9b5b4b', .83) +
    line(`M13 0 Q${palm} 2 ${tip - 2} ${curl + 1}`, '#f6c092', .9, 'opacity=".87"'),
    at(wrist, angle)
  );
}

function adultHead(head, angle, t) {
  const smile = ease(t, 3.7, 4.65);
  const blink = Math.max(wave(t,.30,.49), wave(t,1.18,1.37), wave(t,5.08,5.34));
  const glance = ease(t, .59, 1.13);
  return group(
    path('M-15 12 Q-12 23 -17 34 Q-4 40 9 30 L9 16Z', '#aa6958', INK, 1.5) +
    path('M-21 -23 Q-5 -39 13 -27 Q20 -23 22 -13 L23 -7 Q28 -2 31 1 Q31 4 25 6 L24 9 L25 12 L23 13 Q24 21 17 24 Q10 26 0 21 L-11 20 Q-25 11 -27 -3Z',
      'url(#skin)', INK, 1.63) +
    path('M-27 2 Q-32 -4 -29 -12 Q-34 -21 -25 -29 Q-17 -38 -3 -35 Q5 -40 17 -31 Q23 -27 22 -21 Q20 -15 12 -16 Q5 -17 1 -11 Q-3 -2 -8 6 Q-7 15 -15 20 L-25 17 Q-31 13 -27 2Z',
      'url(#hair)', INK, 1.65) +
    path('M-26 9 Q-39 8 -39 17 Q-41 24 -34 26 Q-23 27 -20 17Z', '#363035', INK, 1.55) +
    path('M-25 7 Q-22 8 -20 13 L-24 18 L-28 15Z', '#aa5c49', '#683f3d', 1.05) +
    line('M-28 -19 Q-23 -29 -7 -32 M-26 -13 Q-14 -30 3 -31 M-28 -1 Q-17 -5 -11 -15 Q-4 -25 7 -26 M-25 8 Q-17 3 -13 -3 M-35 22 Q-28 22 -26 18 M8 -32 Q17 -30 19 -25',
      '#8a6558', 1.15, 'opacity=".8"') +
    path('M-7 3 Q-13 -3 -16 3 Q-17 11 -10 14 Q-5 12 -5 8', '#c38468', '#845348', 1.1) +
    line('M-13 5 Q-11 3 -8 6 L-11 9', '#9a5c50', 1) +
    ellipse(-10, 12.5, 2.45, 2.8, '#d7a260', 'stroke="#6e5346" stroke-width=".75"') +
    ellipse(11, 9, 7.6, 4.7, '#c67b69', 'opacity=".42"') +
    line(`M11 -9 Q16 ${-12 + glance * 2} 21 -9`, '#5b3a36', 1.52) +
    (blink > .69
      ? line('M13 -3 Q17 1 21 -3', '#51342f', 1.22)
      : path(`M12 -3 Q17 ${-6 + blink * 4} 21 -3 Q19 .7 15 -.1Z`, '#eac293', '#634238', .91) +
        ellipse(17.6 + glance * 1.9,-2 + glance * .7,1.45,1.72,'#382b2c')) +
    line(`M${21 - smile * 3} ${12 - smile} Q23 ${14 + smile} 25 12 M23 5 q2 -1 4 0`, '#86493f', 1.08) +
    line('M21 -18 Q23 -11 23 -7 L29 1 M11 22 Q17 24 20 21', '#f3bd8b', 1.02, 'opacity=".81"'),
    at(head, angle)
  );
}

function adult(t) {
  const [hx,hy,sx,sy,ex,ey,angle,kx,ky,fx,fy] = poseAt(t, adultKeys);
  const [elx,ely,wx,wy,pitch,unfurl] = poseAt(t, offeringKeys);
  const [bx,by,bwx,bwy] = poseAt(t, braceKeys);
  const hip = xy(hx,hy), shoulder = xy(sx,sy);
  const step = ease(t, 1.53, 1.86);
  const heel = ease(t, 1.85, 2.48);
  const nearAnkle = xy(lerp(400,418,step), 438 - 11 * Math.sin(Math.PI * step));
  const farAnkle = xy(349 + heel * 3, 431 - heel * 6);
  const brace = xy(bwx,bwy);
  const palm = xy(wx,wy);
  const head = xy(ex,ey + Math.sin(t * 3) * .32);
  const body = boot(farAnkle, 11 * heel, false) +
    trousers(add(hip,[-11,-2]), xy(fx,fy), farAnkle, false) +
    boot(nearAnkle, -9 * Math.sin(Math.PI * step), true) +
    trousers(add(hip,[6,2]), xy(kx,ky), nearAnkle, true) +
    jacket(shoulder, hip) +
    adultHead(head, angle, t) +
    group(path('M-8 -5 Q-2 -6 4 -5 Q10 -4 17 1 Q21 6 18 7 L14 5 Q15 9 12 9 L7 6 Q5 8 2 6 L-8 3Z',
      'url(#skin)', '#5a3b36', 1.24) + line('M8 3 l6 2 M12 2 l5 3', '#995f51', .92),
      at(brace, lerp(76,29,ease(t,1.66,2.48)))) +
    sleeve(add(shoulder,[-13,3]),xy(bx,by),brace,false);
  const reachingArm = openHand(palm,pitch,unfurl) +
    sleeve(add(shoulder,[11,3]),xy(elx,ely),palm,true);
  return { body, reachingArm };
}

const catKeys = [
  // time, shoulder x and y, hip y, head offset x, head y and pitch, tail lift
  [0,    662,404, 400, -17,384, 10,.12],
  [.29,  662,404, 400, -17,384, 10,.13],
  [.59,  662,404, 400, -23,378, -3,.10],
  [.88,  662,405, 401, -28,378, -1,.10],
  [1.2,  662,405, 402, -28,380,  3,.11],
  [1.54, 661,405, 402, -30,381,  1,.15],
  [1.88, 645,403, 400, -27,380, -3,.22],
  [2.23, 624,404, 401, -27,381,  0,.26],
  [2.53, 602,402, 399, -25,379, -1,.31],
  [2.79, 586,403, 401, -26,379,  1,.34],
  [3.08, 573,403, 401, -28,379,  2,.36],
  [3.29, 573,403, 401, -29,380,  2,.39],
  [3.56, 563,401, 400, -28,381,  4,.50],
  [3.77, 551,399, 398, -26,381,  6,.67],
  [4.00, 544,394, 394, -32,379,  1,.85],
  [4.22, 543,390, 392, -27,373,-11,.96],
  [4.44, 545,392, 393, -22,370,-18,1],
  [4.76, 549,396, 395, -23,371,-17,.97],
  [5.18, 550,398, 396, -24,373,-11,.96],
  [5.57, 550,398, 396, -24,372,-12,.93],
  [6,    550,398, 396, -24,372,-12,.93]
];

const paws = {
  frontNear: [650,447, [[1.63,1.93,615,11],[2.22,2.52,575,12],[2.76,3.01,550,9],[3.38,3.68,531,10]]],
  frontFar:  [665,441, [[1.86,2.14,630,9],[2.46,2.73,590,10],[2.91,3.12,572,7],[3.62,3.9,550,8]]],
  hindNear:  [715,447, [[1.92,2.19,680,10],[2.49,2.77,641,11],[2.95,3.16,614,7],[3.74,4.02,597,7]]],
  hindFar:   [726,441, [[1.56,1.82,692,8],[2.16,2.44,650,9],[2.71,2.97,625,8],[3.46,3.70,608,7]]]
};

// Each foot stays in world space between lift and landing.
function pawAt(t, [x, y, steps]) {
  for (const [lift, land, target, height] of steps) {
    if (t < lift) break;
    if (t < land) {
      const phase = (t - lift) / (land - lift);
      return [lerp(x, target, smooth(phase)), y - height * Math.sin(Math.PI * phase) ** 1.27];
    }
    x = target;
  }
  return [x,y];
}

function catLeg(top, ground, hind, near) {
  const [tx,ty] = top, [px,py] = ground;
  const lx = px - tx;
  const crouch = clamp((py - ty - 29) / 20);
  const knee = hind ? xy(tx - 10 + lx * .30, ty + 14) : xy(tx + 5 + lx * .42, ty + (py-ty) * .50);
  const hock = hind ? xy(px + lerp(10,6,crouch),py - 13) : xy(px + 4,py - 9);
  const edge = near ? '#694536' : '#59413a';
  const upper = `M${tx-8} ${ty-5} Q${tx+5} ${ty-12} ${tx+10} ${ty-2}`;
  const lower = `Q${pt(add(knee,[10,1]))} ${pt(add(hock,[3,0]))} L${px+6} ${py-6}
    Q${px+10} ${py-1} ${px+3} ${py} Q${px-10} ${py+1} ${px-10} ${py-3}
    Q${px-9} ${py-7} ${px-3} ${py-8} L${pt(add(hock,[-4,-1]))}
    Q${pt(add(knee,[-5,4]))} ${pt(add(knee,[-6,0]))} Q${tx-11} ${ty+5} ${tx-8} ${ty-5}`;
  const shape = near
    ? path(upper + lower + 'Z', 'url(#legFur)') +
      line(`M${tx+10} ${ty-2}${lower}`,edge,1.35) +
      line(`M${tx+10} ${ty-2} Q${tx+4} ${ty-9} ${tx-4} ${ty-6}`,'#9b6148',.96,'opacity=".65"')
    : path(upper + lower + 'Z','#95624a',edge,1.18);
  return shape +
    line(`M${pt(add(knee,[-3,-1]))} q3 2 7 1 M${px-6} ${py-3} l-1 2 m4 -2 l-1 2`,
      near ? '#86543e' : '#6d4c40', .89) +
    (near ? line(`M${px-7} ${py-4} q3 -2 6 -2`, '#ebc18e', .92) : '');
}

function catBody(x, y, hipY) {
  return group(
    path(`M-15 ${y-9} Q-8 ${y-20} 6 ${y-18} C22 ${y-17} 31 ${hipY-14} 43 ${hipY-17}
      Q63 ${hipY-21} 70 ${hipY-8} Q75 ${hipY+4} 63 ${hipY+13}
      Q54 ${hipY+19} 43 ${hipY+12} Q33 ${y+13} 22 ${y+17} Q5 ${y+21} -8 ${y+12} Q-20 ${y+8} -15 ${y-9}Z`,
      'url(#catFur)', '#5e3b35', 1.8) +
    path(`M-14 ${y-3} Q-7 ${y+7} 8 ${y+9} Q17 ${y+16} 29 ${y+14} Q12 ${y+23} -6 ${y+13} Q-16 ${y+11} -14 ${y-3}Z`, '#deb17b') +
    path(`M8 ${y-17} q9 10 3 21 q2 -10 -9 -21Z M24 ${y-15} q10 8 7 18 q-1 -8 -12 -18Z
      M44 ${hipY-16} q12 6 13 14 q-6 -7 -19 -12Z M59 ${hipY-16} q9 4 10 11 q-7 -6 -15 -10Z`, '#955b43') +
    line(`M-8 ${y-13} Q0 ${y-19} 13 ${y-15} M24 ${y-14} Q38 ${hipY-13} 46 ${hipY-15} T63 ${hipY-13}`,
      '#f2c99a', 1.55, 'opacity=".9"') +
    line(`M3 ${y+8} l6 3 m12 -4 l6 -2 M44 ${hipY+8} q7 -3 11 1`, '#ad6c4a', 1.17),
    `transform="translate(${fmt(x)} 0)"`
  );
}

function catTail(x, y, lift, t) {
  const swing = Math.sin(t * 5.2) * lerp(4,1.7,lift);
  const curl = ease(t,4.68,5.53);
  const tipX = x + lerp(118,102,lift) - curl * 13 + swing;
  const tipY = y + lerp(8,-67,lift) + curl * 9;
  const end = `M${x+62} ${y-6} C${x+88} ${y+4-lift*19} ${x+91+lift*17} ${y+25-lift*48} ${x+104+lift*6} ${y+22-lift*62}
    S${tipX+22} ${tipY-9-lift*14} ${tipX} ${tipY}`;
  return line(end, '#603e37', 12) + line(end, '#b67952', 8.6) +
    line(`M${tipX+12} ${tipY+2-lift*13} Q${tipX+5} ${tipY-lift*10} ${tipX} ${tipY}`, '#875140', 6.7) +
    line(`M${x+72} ${y-5} q12 ${2-lift*14} 19 ${10-lift*24}`, '#e9b77f', 1.15);
}

function ear(p, angle, near) {
  return group(
    path(near ? 'M-8 6 Q-10 -7 -6 -20 Q-5 -23 -2 -21 Q6 -17 12 -6 L15 4Z'
              : 'M-8 6 Q-10 -6 -7 -16 Q-6 -19 -3 -17 Q5 -14 10 -5 L12 4Z',
      near ? '#c8895d' : '#a66d53', '#604137', 1.55) +
    path(near ? 'M-5 1 Q-6 -9 -4 -18 Q3 -16 8 -4 L6 1Z'
              : 'M-5 1 Q-6 -6 -5 -13 Q0 -11 6 -3Z', near ? '#ce8d81' : '#b47b71') +
    line('M-5 -15 Q0 -11 4 -6', '#e7aa8e', .94),
    at(p,angle)
  );
}

function catHead(p, pitch, t) {
  const attention = ease(t,.32,.69);
  const soften = ease(t,3.65,3.94) - ease(t,4.63,5.13) * .68;
  const blink = Math.max(.39*(1-attention),soften,wave(t,5.19,5.61),wave(t,.99,1.19));
  const flick = wave(t,5.05,5.36) * 21;
  const cheek = ease(t,3.69,4.0) - ease(t,4.37,4.69);
  return group(
    ear(xy(-9,-12), lerp(-39,-11,attention) + flick * .52, false) +
    path(`M-18 -9 Q-14 -19 0 -19 Q13 -19 19 -8 Q23 0 19 9 L16 14 L12 14 L11 17 Q2 19 -4 16
      Q-14 ${16-2*cheek} ${-18+2*cheek} 10 L${-24+3*cheek} 7 Q${-28+4*cheek} 4 -23 0 L-20 -2Z`,
      'url(#catFur)', '#604137', 1.65) +
    ear(xy(8,-13), lerp(38,3,attention) + 10 * soften - flick, true) +
    path(`M${-24+3*cheek} 3 Q-19 0 -16 2 Q-11 1 -7 4 Q3 3 9 8 Q9 14 -3 16 Q-12 17 -18 12 L${-24+3*cheek} 8Z`,
      '#eac698') +
    path('M-12 -16 Q-13 -11 -11 -8 Q-17 -10 -16 -13Z M-5 -18 Q-3 -12 -7 -9 Q-7 -15 -10 -16Z M1 -18 Q5 -15 2 -10 Q2 -13 -2 -17Z M16 -8 Q12 -6 10 -4 Q17 -3 19 -5Z M20 -1 Q15 1 11 4 Q16 4 21 2Z',
      '#915743') +
    line('M-15 -13 Q-9 -18 -3 -17 M-17 11 Q-12 15 -7 15', '#f4cba0', 1.16) +
    (blink > .68
      ? line('M-17 -3 Q-12 1 -7 -4 M-16 -.9l-1 1', '#583c32', 1.32)
      : path(`M-17 -3 Q-13 ${-8 + blink*5} -7 -4 Q-10 ${1 - blink*3} -15 -.9Z`, '#c7bf79', '#5a4135', 1.1) +
        ellipse(-13.4,-3.3,1.4,2.2 * (1-blink*.6),'#3d352c') +
        ellipse(-13.7,-4.12,.61,.52,'#f6dfaa')) +
    path(`M${-25+2*cheek} 2 Q-23 .5 -20 3 L-22 6 Q-24 5 ${-25+2*cheek} 2Z`, '#754c49', '#5c3a36', .8) +
    line('M-22 5 Q-22 8 -18 8 Q-16 9 -14 7 M-18 9 Q-16 11 -12 10', '#91634d', .88) +
    ellipse(-15,5.5,.75,.66,'#aa785d') + ellipse(-12.2,5,.65,.56,'#aa785d') +
    line(`M-16 6 Q-23 5 -31 ${5+5*cheek} M-15 8 Q-24 9 -30 ${12+4*cheek} M-12 10 Q-20 13 -24 16`,
      '#edd3ad', .85, 'opacity=".94"'),
    at(p,pitch)
  );
}

function cat(t) {
  const [x,y,hipY,headX,headY,angle,lift] = poseAt(t, catKeys);
  const travel = ease(t,1.53,1.79) - ease(t,2.95,3.17) + ease(t,3.34,3.56) - ease(t,3.91,4.11);
  const bob = Math.sin((t - 1.53) * 22) * travel * 1.2;
  const frontNear = pawAt(t,paws.frontNear), frontFar = pawAt(t,paws.frontFar);
  const hindNear = pawAt(t,paws.hindNear), hindFar = pawAt(t,paws.hindFar);
  return catTail(x,hipY,lift,t) +
    catLeg(xy(x+52,hipY+4),hindFar,true,false) +
    catLeg(xy(x+9,y+3),frontFar,false,false) +
    catBody(x,y+bob,hipY-bob*.7) +
    catLeg(xy(x+53,hipY+3-bob*.7),hindNear,true,true) +
    catLeg(xy(x-1,y+6+bob),frontNear,false,true) +
    catHead(xy(x+headX,headY+bob*.6),angle,t);
}

const artDefs = `
  <linearGradient id="coat" x2="1" y2=".6"><stop stop-color="#33565c"/><stop offset=".58" stop-color="#49726e"/><stop offset="1" stop-color="#7c8f73"/></linearGradient>
  <linearGradient id="sleeve" x2=".89" y2=".62"><stop stop-color="#385d62"/><stop offset=".59" stop-color="#5a7c74"/><stop offset="1" stop-color="#7e8f74"/></linearGradient>
  <linearGradient id="pants" x2=".69" y2="1"><stop stop-color="#a58271"/><stop offset=".54" stop-color="#80635c"/><stop offset="1" stop-color="#625055"/></linearGradient>
  <linearGradient id="skin" x1=".8" x2=".23" y2=".9"><stop stop-color="#ebad82"/><stop offset=".52" stop-color="#cf8a6c"/><stop offset="1" stop-color="#aa6659"/></linearGradient>
  <linearGradient id="hair" x1=".88" x2=".16" y2=".96"><stop stop-color="#67504a"/><stop offset=".53" stop-color="#443639"/><stop offset="1" stop-color="#2e2c34"/></linearGradient>
  <linearGradient id="catFur" x1=".25" x2=".68" y2="1"><stop stop-color="#e4b080"/><stop offset=".55" stop-color="#c88a5c"/><stop offset="1" stop-color="#ad6e4e"/></linearGradient>
  <linearGradient id="legFur" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="386" y2="449"><stop stop-color="#d19a6c"/><stop offset=".38" stop-color="#c88c61"/><stop offset=".71" stop-color="#be865d"/><stop offset="1" stop-color="#d7a874"/></linearGradient>
`;

const sceneDefs = `
  <linearGradient id="facade" x2=".92" y2=".84"><stop stop-color="#33434f"/><stop offset=".44" stop-color="#586369"/><stop offset=".77" stop-color="#52585d"/><stop offset="1" stop-color="#383e4b"/></linearGradient>
  <linearGradient id="door" x1=".8" x2=".15" y2="1"><stop stop-color="#464b47"/><stop offset=".6" stop-color="#35464a"/><stop offset="1" stop-color="#293b45"/></linearGradient>
  <linearGradient id="doorGlass" x1=".8" x2=".1" y2=".9"><stop stop-color="#695f54"/><stop offset=".49" stop-color="#4c5754"/><stop offset="1" stop-color="#35454a"/></linearGradient>
  <linearGradient id="plinth" x1=".1" x2=".8" y2="1"><stop stop-color="#4a5559"/><stop offset=".50" stop-color="#625953"/><stop offset="1" stop-color="#4b4d50"/></linearGradient>
  <linearGradient id="cloth" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#724f56"/><stop offset=".56" stop-color="#92625d"/><stop offset="1" stop-color="#704b52"/></linearGradient>
  <linearGradient id="stripe" x2=".2" y2="1"><stop stop-color="#b0776c"/><stop offset=".55" stop-color="#ac6c60"/><stop offset="1" stop-color="#844f53"/></linearGradient>
  <linearGradient id="shop" x1=".07" y1=".07" x2=".74" y2="1"><stop stop-color="#9f775e"/><stop offset=".51" stop-color="#c89360"/><stop offset="1" stop-color="#8f6653"/></linearGradient>
  <radialGradient id="interior"><stop stop-color="#f6d79a"/><stop offset=".48" stop-color="#e4b678"/><stop offset=".83" stop-color="#d39a67" stop-opacity=".38"/><stop offset="1" stop-color="#c48b63" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp"><stop stop-color="#f6d7a1" stop-opacity=".52"/><stop offset=".35" stop-color="#ffd59b" stop-opacity=".24"/><stop offset="1" stop-color="#f3b77b" stop-opacity="0"/></radialGradient>
  <linearGradient id="eavesShade" x2="0" y2="1"><stop stop-color="#60464a" stop-opacity=".45"/><stop offset=".53" stop-color="#785446" stop-opacity=".17"/><stop offset="1" stop-color="#896349" stop-opacity="0"/></linearGradient>
  <linearGradient id="stone" x2=".15" y2="1"><stop stop-color="#596266"/><stop offset=".59" stop-color="#4b585f"/><stop offset="1" stop-color="#35444f"/></linearGradient>
  <linearGradient id="road" x2=".18" y2="1"><stop stop-color="#364550"/><stop offset="1" stop-color="#2a3a47"/></linearGradient>
  <radialGradient id="pool" gradientTransform="translate(0 -.04)"><stop stop-color="#db9f6b" stop-opacity=".61"/><stop offset=".49" stop-color="#c58d66" stop-opacity=".47"/><stop offset=".8" stop-color="#bc8767" stop-opacity=".21"/><stop offset="1" stop-color="#c98d67" stop-opacity="0"/></radialGradient>
  <radialGradient id="cast"><stop stop-color="#2e2832" stop-opacity=".52"/><stop offset=".62" stop-color="#34303a" stop-opacity=".31"/><stop offset="1" stop-color="#272632" stop-opacity="0"/></radialGradient>
  <linearGradient id="reflected" x2=".18" y2="1"><stop stop-color="#d79f72" stop-opacity=".18"/><stop offset=".49" stop-color="#c4a18f" stop-opacity=".33"/><stop offset="1" stop-color="#665c6c" stop-opacity=".21"/></linearGradient>
  <linearGradient id="wet" x2=".2" y2="1"><stop stop-color="#8d9b9e" stop-opacity=".35"/><stop offset="1" stop-color="#607685" stop-opacity=".2"/></linearGradient>
  <radialGradient id="vignette" gradientTransform="translate(0 -.09) scale(1 1.18)"><stop offset=".53" stop-color="#202e3f" stop-opacity="0"/><stop offset="1" stop-color="#1b2639" stop-opacity=".47"/></radialGradient>
  <clipPath id="window"><path d="M288 145H748V351H288Z"/></clipPath>
  <clipPath id="roof"><path d="M168 54 Q438 49 748 54 L803 114 Q471 119 133 114Z"/></clipPath>
  <clipPath id="pavers"><path d="M0 400L799 399L960 410V540H0Z"/></clipPath>
`;

function streetEdges() {
  return rect(0,0,960,407,'url(#facade)') +
    path('M0 0H107V397L0 413Z', '#3d4c58') +
    path('M0 34L111 40V64L0 67Z', '#36434f') +
    path('M0 74L81 69L78 383L0 393Z', '#46555e', '#394952', 2) +
    path('M0 135L58 132L55 320L0 326Z', '#30434e', '#637079', 2) +
    path('M0 150L45 146L43 303L0 310Z', '#3a515d', '#2d3d4a', 2) +
    line('M3 178L44 175 M1 204L44 199 M1 228L43 225 M19 148L17 307', '#637780', 1.4, 'opacity=".66"') +
    path('M0 319L65 310L67 318L0 339Z', '#536570', '#344451', 1.5) +
    path('M0 383 Q38 377 103 376 L109 399L0 422Z', '#3c4d57', '#33414b', 1.2) +
    path('M96 0H114L114 362Q113 375 124 375L122 390Q97 391 96 367Z', '#303c46', '#293743', 1.5) +
    line('M101 3L101 356 Q99 377 111 381 M103 85h10 M102 312h10', '#657078', 1.4) +
    path('M807 0H960V409L807 393Z', '#435361') +
    path('M818 40L960 57V76L818 58Z', '#526370', '#384652', 1.2) +
    path('M821 119Q888 129 960 149V156L820 136Z', '#65747b', '#374753', 1.25) +
    path('M836 153L953 177L954 347L836 340Z', '#384c59', '#64717b', 2.7) +
    path('M849 165L942 184L944 337L850 330Z', '#32424f', '#293b48', 2) +
    path('M856 174L933 190L934 325L858 319Z', '#415967') +
    path('M857 174L883 179L933 259V278L857 200Z', '#6a8189', 'none', 0, 'opacity=".19"') +
    line('M891 181L892 324 M855 227L934 237 M854 274L935 283', '#647682', 2.75) +
    line('M893 181L894 322 M857 231L935 241', '#2b414e', 1.3) +
    path('M829 337L958 347L959 354L829 349Z', '#596871', '#374956', 1.5) +
    path('M817 367L960 381V412L817 397Z', '#4b5c67', '#364753', 1.25) +
    path('M784 0L818 4L816 391L803 402L784 392Z', '#515e63', '#394951', 1.5) +
    line('M809 10L805 391 M799 132L798 371 M818 361L960 375', '#82908d', 1.15, 'opacity=".48"') +
    path('M118 24Q449 16 779 24L792 42Q453 34 117 44Z', '#505961', '#394a50', 1.4) +
    line('M126 27Q408 20 777 28 M182 46Q500 42 752 45', '#939083', 1.05, 'opacity=".49"');
}

function plasterMarks() {
  const rand = random(4307);
  let marks = '';
  for (const [left, right, top, bottom, amount] of [
    [0,96,12,395,61], [120,778,0,57,84], [772,803,123,391,65],
    [822,956,72,151,45], [820,956,355,399,39]
  ]) {
    for (let i=0; i<amount; i++) {
      const x = fmt(lerp(left,right,rand())), y = fmt(lerp(top,bottom,rand()));
      const w = fmt(lerp(2,15,rand()));
      const shade = i % 3 ? '#9a9690' : '#2a3943';
      marks += line(`M${x} ${y}q${fmt(w*.51)} ${fmt(lerp(-1.9,1.9,rand()))} ${w} ${fmt(lerp(-1.5,1.5,rand()))}`,
        shade, i % 4 ? .71 : 1.45, `opacity="${fmt(lerp(.10,.31,rand()))}"`);
    }
  }
  return marks + path('M7 79L61 73L76 74L49 81L16 83Z M828 105L854 107L878 115L851 111Z M914 112L956 121L952 126L915 118Z M126 31L167 29L154 33Z',
    '#80857e','none',0,'opacity=".19"') +
    line('M8 106h37l7 -2h29 M6 366l33 -5 14 2 29 -4 M829 93l53 7m22 3l44 6 M831 376l43 5m26 3l43 5',
    '#74817f', 1.1, 'opacity=".52"');
}

function door() {
  return path('M121 126H273V397L117 398Z','#303b40','#292f35',2) +
    path('M128 138L260 137V393L127 396Z','url(#door)','#69726c',2.1) +
    path('M140 151H249V189H140Z','#5a625b','#252f36',2) +
    path('M146 155H243V184H146Z','url(#doorGlass)','#888475',1.25) +
    line('M148 167L241 165 M149 178L241 176 M177 156V183 M211 156V183','#918a75',.86,'opacity=".51"') +
    path('M140 199L247 197L246 322L140 325Z','#303b40','#7d8170',1.4) +
    path('M146 204L240 203L239 316L146 319Z','url(#doorGlass)','#282f36',1.3) +
    path('M148 206H158L239 274V289L148 219Z','#a7aa94','none',0,'opacity=".13"') +
    path('M181 205H184L239 251V257Z','#a7aa94','none',0,'opacity=".12"') +
    line('M152 210L235 209V310L152 313Z','#b0a58b',.85,'opacity=".47"') +
    line('M152 227q10 0 15 -17 M219 210q1 14 16 15 M153 297q13 -1 16 15 M218 311q4 -13 17 -16',
      '#c1ab89',1,'opacity=".58"') +
    line('M192 290 Q176 279 176 264 Q176 248 191 243 Q210 245 212 261 Q214 278 194 289 M193 292Q206 274 198 255 M192 283Q179 277 183 263 M197 275Q203 266 208 267',
      '#d1bc97',1.02,'opacity=".65"') +
    path('M196 272q-11 -7 -8 -12q8 1 8 12Z M199 266q-2 -10 3 -12q4 5 -3 12Z M190 280q-9 -4 -9 -8q6 0 9 8Z M197 281q6 -10 13 -9q-3 7 -13 9Z M193 260q-7 -7 -3 -12q6 2 3 12Z',
      '#bcaa88','none',0,'opacity=".59"') +
    path('M139 336L248 334V381L137 384Z','#2e4149','#6e7770',1.4) +
    path('M147 343L240 341V375L145 377Z','#3c5056','#253641',1.3) +
    line('M150 345L237 343 M150 374L237 372 M136 389L250 387','#829083',1,'opacity=".66"') +
    path('M248 277q8 -3 10 1v25q-5 3 -10 0Z','#7e7159','#363834',1.15) +
    path('M252 280q7 2 5 10q-1 7 -6 8','#403b35','#b99265',1.1) +
    path('M258 283q9 3 13 0v9q-9 4 -14 -1Z','#8a7359','#413930',1) +
    path('M264 286q5 -4 9 1v6h-9Z','#bc9164','#483c34',1.1) +
    ellipse(268,291,1.1,1.2,'#443933') +
    path('M118 392L269 390L281 399L107 402Z','#666966','#3b474b',1.5) +
    line('M115 398L274 395 M129 128L129 385 M265 147L265 272','#a7a48a',1.05,'opacity=".51"');
}

function leaf(stem, tip, width, color, vein) {
  const dir = sub(tip,stem), n = normal(unit(dir));
  const b = add(blend(stem,tip,.43),n,width);
  const c = add(blend(stem,tip,.61),n,-width*.88);
  return path(`M${pt(stem)} Q${pt(b)} ${pt(tip)} Q${pt(c)} ${pt(stem)}Z`,color) +
    (vein ? line(`M${pt(stem)} Q${pt(add(blend(stem,tip,.53),n,width*.22))} ${pt(blend(stem,tip,.85))}`,vein,.67) : '');
}

function pottery(x,y,w,h,body,light) {
  return group(
    ellipse(1,1,w*.73,2,'#57453d','opacity=".34"') +
    path(`M${-w/2} ${-h+2} Q0 ${-h-1} ${w/2} ${-h+2} L${w*.39} -3 Q0 3 ${-w*.39} -3Z`,
      body,'#6d5749',1.08) +
    ellipse(0,-h+1,w*.51,2.4,'#695545') +
    line(`M${-w*.44} ${-h+4} Q0 ${-h+7} ${w*.42} ${-h+3} M${-w*.28} ${-h+8} L${-w*.24} -6`,light,1.02,'opacity=".7"') +
    line(`M${w*.18} ${-h+8} L${w*.14} -6 M${w*.27} ${-h+7} L${w*.22} -7`,'#79604c',.67,'opacity=".58"'),
    at(xy(x,y))
  );
}

function posy(x,y,spread,height,seed,kind) {
  const rand = random(seed);
  const petals = {
    hydrangea: ['#9e7774','#b78d83','#cc9f91','#d8b0a0'],
    daisy: ['#b77856','#da9a62','#e6b075','#eec68d'],
    berries: ['#986760','#ae776a','#c58a72','#d2a07f']
  }[kind];
  const greens = ['#697561','#777f64','#899071','#a0a17a','#596352'];
  let stems = '', flowers = '';
  for (let i=0; i<8; i++) {
    const off = (i-3.5)/3.5;
    const px = x + off * spread + lerp(-5,5,rand());
    const py = y - height * (lerp(.58,.91,rand()) - Math.abs(off)*.20);
    const bend = xy(lerp(x,px,.28),lerp(y,py,.46));
    const stemX = x + lerp(-6,6,rand());
    stems += line(`M${fmt(stemX)} ${y} Q${pt(bend)} ${fmt(px)} ${fmt(py)}`,greens[i%5],i%3 ? 1.29 : 1.8);
    for (let j=0; j<3; j++) {
      const u = (.24 + j*.2) + rand()*.12;
      const a = blend(blend(xy(stemX,y),bend,u),blend(bend,xy(px,py),u),u);
      const side = (i+j)%2 ? 1 : -1;
      const b = add(a,xy(side*lerp(8,19,rand()),-lerp(5,16,rand())));
      stems += leaf(a,b,lerp(5,10,rand()),greens[(i+j)%5],'#a9a27b');
    }
    const center = xy(px,py);
    if (kind === 'daisy') {
      const radius = lerp(6,11,rand());
      for (let j=0; j<9; j++) {
        const angle = j * Math.PI*2/9 + .09*i;
        const tip = [px + Math.sin(angle)*radius, py + Math.cos(angle)*radius*.76];
        flowers += leaf(center,tip,lerp(3,5,rand()),petals[(i+j)%4]);
      }
      flowers += ellipse(px,py,2.45,1.9,'#876045') + ellipse(px-1,py-.8,.92,.72,'#e7bd77');
    } else {
      const radius = kind === 'hydrangea' ? lerp(5,12,rand()) : lerp(4,8,rand());
      for (let j=0; j<10; j++) {
        const a = j * 2.4, l = Math.sqrt(j/10)*radius;
        const fx=px+Math.cos(a)*l, fy=py+Math.sin(a)*l*.82;
        const r = lerp(1.7,3.8,rand());
        flowers += ellipse(fx,fy,r,r*.79,petals[(i+j)%4]) +
          ellipse(fx-.9,fy-.8,r*.36,r*.24,petals[3], 'opacity=".62"');
      }
    }
  }
  return stems + flowers;
}

function fern(x,y,scale,seed) {
  const rand = random(seed);
  let fronds = '';
  for (let i=0; i<7; i++) {
    const s = i - 3;
    const end = xy(s*lerp(8,13,rand()),-lerp(35,58,rand())+Math.abs(s)*5);
    const ctrl = xy(end[0]*.37,end[1]*.77);
    fronds += line(`M0 0Q${pt(ctrl)} ${pt(end)}`,'#7d8467',1.25);
    for (let j=0; j<8; j++) {
      const u = .23 + j*.095;
      const v = blend(blend(xy(0,0),ctrl,u),blend(ctrl,end,u),u);
      const l = Math.sin(Math.PI * u)*lerp(7,14,rand());
      fronds += leaf(v,add(v,xy(-l,-l*.78)),l*.33,j%2?'#8f9370':'#777f62') +
        leaf(v,add(v,xy(l,-l*.87)),l*.33,j%3?'#7b8364':'#a3a27a');
    }
  }
  return group(fronds,`transform="translate(${x} ${y}) scale(${scale})"`);
}

function windowArt() {
  const interior = rect(283,139,470,220,'url(#shop)') +
    ellipse(554,274,260,132,'url(#interior)') +
    line('M294 322V165Q468 134 637 156 M705 155V314 M304 283L718 285 M302 288L720 289',
      '#87604f',2.2,'opacity=".29"') +
    path('M304 292L719 294V300L304 297Z','#a67b60','none',0,'opacity=".25"') +
    path('M468 146H748V163Q652 166 562 162Q513 166 468 163Z','#755449','none',0,'opacity=".39"') +
    line('M473 155Q600 158 747 155 M476 160Q595 162 744 160','#e2ae7b',.9,'opacity=".56"') +
    ellipse(568,212,143,108,'url(#lamp)') +
    path('M286 146H749V190Q711 198 677 190Q594 202 515 193Q405 201 286 193Z','url(#eavesShade)') +
    line('M567 147v22','#785747',1.5) +
    path('M560 171Q568 166 575 172Q578 179 586 184Q567 192 549 184Q557 180 560 171Z',
      '#9b6b50','#795644',1.1) +
    path('M550 184Q567 187 585 184Q578 193 567 192Q556 191 550 184Z','#f1cb91') +
    line('M553 183Q565 186 582 183','#e0a775',1.05) +
    path('M288 331Q429 326 576 326L751 325V355H284Z','#b0825e','none',0,'opacity=".65"') +
    path('M292 345L744 341V351H289Z','#8e6650','none',0,'opacity=".57"') +
    posy(324,319,41,95,11,'hydrangea') + pottery(324,342,36,30,'#ab8068','#dbad84') +
    fern(367,329,.82,13) + pottery(367,347,22,22,'#977357','#d0a47b') +
    posy(503,323,25,66,79,'berries') + pottery(503,348,27,29,'#ae8667','#e2b38a') +
    path('M533 347L522 309L534 303L551 312L560 348Z','#d4a57b','#aa795a',1) +
    path('M542 347L551 312L561 318L567 347Z','#ba8f6c') +
    line('M528 311L541 345 M538 307L551 312 M541 330q13 4 22 -2','#e1b688',1.15) +
    fern(593,331,.86,84) + pottery(594,348,25,22,'#9b795a','#d2a979') +
    posy(649,315,38,100,21,'daisy') + pottery(649,343,39,34,'#a5775b','#e2ae83') +
    posy(712,328,30,78,42,'hydrangea') + pottery(712,345,35,23,'#936d57','#cfa57e') +
    path('M309 149H319L452 318L431 283Z M602 145H621L748 278V300Z','#e7c499','none',0,'opacity=".13"') +
    path('M429 149L447 149L475 180V202Z M722 160L748 184V192Z','#f1d1a2','none',0,'opacity=".19"') +
    line('M292 175L292 302 M296 176L296 267 M744 196L744 317 M620 162l29 31 M632 164l14 15',
      '#f3d09f',.94,'opacity=".47"') +
    line('M317 246l16 21 m4 5l27 34 M591 189l33 43 m73 -14l11 12',
      '#edd3ad',.82,'opacity=".23"');
  return path('M272 131L762 132L765 367L273 370Z','#5a4c46','#344047',2.25) +
    path('M279 138L754 137L756 354L280 360Z','#a08266','#343e41',1.5) +
    group(interior,'clip-path="url(#window)"') +
    line('M287 145L748 145V350L287 353Z','#725744',1.8) +
    path('M474 143H483L482 351H473Z M683 143H691L692 352H683Z',
      '#8e6e55','#664e43',1.24) +
    line('M480 148L479 348 M688 147L689 349','#e0ac7b',1.16,'opacity=".85"') +
    path('M273 351Q487 350 749 349L767 355L765 364Q490 369 268 368L267 360Z','#997d65','#494a47',1.6) +
    line('M273 359Q494 359 759 355 M281 363L397 362 M560 361L747 359','#deb28a',1.14,'opacity=".72"') +
    path('M274 369L765 365L769 394L273 396Z','url(#plinth)','#484c4b',1.35) +
    line('M276 373Q578 371 758 369 M276 389L757 387 M324 375l-1 15 M469 373v16 M610 372v17 M720 370l1 18',
      '#998371',.9,'opacity=".48"') +
    path('M765 136L782 133L781 388L770 394L766 360Z','#505957','#3b474a',1.5) +
    line('M774 144L773 357 M778 155L778 380','#9c9682',1.0,'opacity=".53"');
}

function awning() {
  let roof = path('M168 54 Q438 49 748 54 L803 114 Q471 119 133 114Z','url(#cloth)');
  let valance = '';
  for (let i=0; i<10; i++) {
    const a=168+i*58, b=133+i*67;
    const top = 54 - Math.sin(i*Math.PI/10)*3.1;
    const bottom = 114 + Math.sin(i*Math.PI/10)*2.5;
    const alt = i % 2 === 0;
    roof += path(`M${a} ${top} Q${a-4} 77 ${b} ${bottom} L${b+67} ${bottom+.25}
      Q${a+55} 79 ${a+58} ${top}Z`,alt?'url(#stripe)':'url(#cloth)') +
      line(`M${a+2} ${top+1} Q${a-3} 75 ${b+2} ${bottom-1} M${a+6} ${top+1} Q${a+1} 78 ${b+6} ${bottom-1}`,
        alt?'#e1a58a':'#c8908a',.91,'opacity=".57"') +
      line(`M${a+49} ${top+7} Q${a+51} 83 ${b+58} ${bottom-12}`,
        '#664951',1.3,'opacity=".28"');
    valance += path(`M${b-.2} ${bottom-1} Q${b+31} ${bottom+1.4} ${b+67.4} ${bottom-.8}
      L${b+66} ${bottom+12} Q${b+52} ${bottom+25.7} ${b+34} ${bottom+21.4}
      Q${b+15} ${bottom+22.9} ${b+1} ${bottom+14}Z`,alt?'#965e58':'#6d4d55','#563f49',1.18) +
      line(`M${b+2} ${bottom+10} Q${b+15} ${bottom+19} ${b+34} ${bottom+18}
        Q${b+53} ${bottom+21} ${b+64} ${bottom+9}`,alt?'#d69877':'#a97879',1.12,'opacity=".79"');
  }
  const rand = random(537);
  for (let i=0; i<175; i++) {
    const x = fmt(lerp(140,805,rand())), y = fmt(lerp(53,116,rand()));
    roof += line(`M${x} ${y}q3 -.5 ${fmt(lerp(4,10,rand()))} -.8`,i%3?'#e3ac91':'#633f4c',.64,
      `opacity="${fmt(lerp(.08,.26,rand()))}"`);
  }
  return path('M124 118Q458 118 807 117L792 145Q633 154 475 144Q280 155 122 142Z','#39363c','none',0,'opacity=".69"') +
    path('M124 142L143 115L149 116L131 144Z M777 119L790 120L794 148L786 146Z','#47434a','#383640',1.2) +
    group(roof,'clip-path="url(#roof)"') +
    line('M136 112Q436 116 802 111 M168 54Q433 48 748 54L803 114',
      '#5a424c',1.9) +
    line('M171 56Q434 52 745 56 M137 110Q437 114 799 109','#dfa98c',1.1,'opacity=".69"') + valance +
    line('M134 116Q462 121 801 116','#c98975',1.2,'opacity=".71"');
}

function wetStreet() {
  const rng = random(8352);
  let paving = '';
  for (const [y, alpha] of [[406,.8],[415,.45],[429,.43],[446,.44],[468,.55],[493,.83],[506,.8],[522,.56],[539,.46]]) {
    paving += line(`M-8 ${y+8} Q158 ${y-3} 282 ${y-4} T584 ${y-4} Q782 ${y-4} 968 ${y+7}`,
      '#35434e',y>475?1.8:1.04,`opacity="${alpha}"`);
    paving += line(`M-8 ${y+9} Q158 ${y-2} 282 ${y-3} T584 ${y-3} Q782 ${y-3} 968 ${y+8}`,
      '#85928f',.72,`opacity="${alpha*.51}"`);
    if (y > 405) {
      for (let x=15+(y%3)*15; x<960; x+=Math.round(lerp(34,75,rng()))) {
        const slant = (x - 480) * .023;
        paving += line(`M${x} ${y+fmt(Math.abs(x-480)*.017-5)} l${fmt(slant+lerp(-5,5,rng()))} ${y>445?15:9}`,
          '#3c4b53',.88,'opacity=".51"');
      }
    }
  }
  for (let i=0; i<395; i++) {
    const x = lerp(0,960,rng()), y = lerp(401,542,rng());
    const l = lerp(2,14,rng()) * lerp(.55,1.42,(y-400)/142);
    paving += line(`M${fmt(x)} ${fmt(y)} q${fmt(l*.52)} ${fmt(lerp(-1,1,rng()))} ${fmt(l)} ${fmt(lerp(-1.2,1.2,rng()))}`,
      i%3?'#a1a39a':'#263a49',.69,`opacity="${fmt(lerp(.09,.34,rng()))}"`);
  }
  const puddles = path('M10 479Q59 473 101 475L139 469Q182 466 212 472L288 474Q325 480 285 485Q258 489 196 487L164 493L67 496Q19 495 10 479Z','url(#wet)') +
    path('M710 469Q768 464 827 472L887 475L950 481L959 493Q921 495 903 488L851 490L788 482Q731 482 710 469Z','url(#wet)') +
    path('M254 451L295 446L286 444Q352 437 405 442L443 439L495 442L539 439Q587 439 619 446L694 445L740 454Q719 460 661 458L610 467L567 466L534 472L449 471Q415 479 360 472L327 464L266 459L286 456L253 455L238 454Z','url(#reflected)') +
    path('M412 483Q446 478 486 482L554 480Q598 480 640 485L688 485L708 491L625 495L563 492L493 499L441 496L404 491Z','url(#reflected)') +
    path('M321 517Q370 508 451 517L528 515L553 521L493 527L441 525L381 532L316 527Z','url(#wet)') +
    line('M25 479Q70 476 113 477 M164 477h56 m17 1h34 M60 491l66 -3 M738 472q37 -2 65 3 m14 1l63 4 M890 485l25 1 m9 0l17 3',
      '#b1b8ae',1.08,'opacity=".5"') +
    line('M267 449l108 -5 m22 0l21 -1 m115 1l37 -2 m16 1l24 2 m33 4l47 -1 M325 461q31 3 72 3 m87 2l26 -3 m59 -1l30 1 M427 489l49 -4 m43 -1l34 -1 m23 2l34 2 m14 -1l26 1',
      '#e4b28b',1.15,'opacity=".55"');
  let reflection = '';
  // The reflections break into horizontal fragments along the edges of the wet stones.
  for (let i=0; i<64; i++) {
    const y = lerp(402,503,rng());
    const x = lerp(282,756,rng());
    const glow = Math.max(0,1-Math.abs(x-526)/255) * (1-(y-402)/142);
    const length = lerp(4,32,rng());
    if (glow > .09) reflection += line(`M${fmt(x)} ${fmt(y)}q${fmt(length*.58)} -.8 ${fmt(length)} -.2`,
      ['#f5cc94','#ac846f','#dab08a','#704f4f'][i%4],i%5===0?2.45:1.02,
      `opacity="${fmt(.57*glow)}"`);
  }
  const wetGleams = line('M286 457l13 -1m18 2l9 -1 M446 466l20 -.6m12 -.5l7 -.3 M502 450l18 -.4m5 0l6 -.2 M556 461l17 -1m8 0l27 -.9 M478 484l34 -2m27 0h8 M624 487l20 1m13 -1l9 1',
    '#f0be91',1.06,'opacity=".38"') +
    line('M119 477l14 -1 m5 -1h19 M190 483l29 -.8 m24 1l14 -.3 M760 477l21 1 m5 0l7 .5 M858 483l13 .2',
      '#adbbb8',1.12,'opacity=".29"');
  return path('M0 406Q209 389 391 396Q633 397 799 395L960 410V540H0Z','url(#stone)') +
    path('M0 508Q196 479 365 480Q642 473 807 487L960 514V540H0Z','url(#road)') +
    path('M0 507Q196 478 365 479Q646 473 807 487L960 513L960 521L803 495Q619 481 367 487Q191 485 0 516Z',
      '#5d6668','#384954',1.35) +
    line('M0 506Q204 478 365 480 M643 479Q802 483 960 513','#9e9a8b',1.22,'opacity=".6"') +
    ellipse(523,407,309,83,'url(#pool)') +
    ellipse(530,452,258,64,'url(#pool)','opacity=".58"') +
    puddles + group(paving,'clip-path="url(#pavers)"') + reflection + wetGleams +
    path('M199 505q8 -8 19 -3q-2 4 -10 5Z M856 500q3 -4 13 -2l-3 4Z M97 446q5 -3 10 0l-4 3Z',
      '#786c61','#4a494a',.8) +
    line('M202 505l17 -3 M856 500l12 -1','#a28973',.74);
}

function setting() {
  const floor = wetStreet();
  return streetEdges() + plasterMarks() + door() + windowArt() + awning() + floor +
    line('M8 402Q55 396 95 397 M121 402l155 -5 M283 396Q579 393 771 395 M825 399l126 11',
      '#a79078',1.18,'opacity=".37"') +
    rect(0,0,WIDTH,HEIGHT,'url(#vignette)');
}

function water(t) {
  let drops = '';
  for (const [x, base, start, delay] of [[794,463,.15,2.17],[138,459,.57,2.92],[771,431,1.04,3.25]]) {
    const age = (t + delay - start) % delay;
    const dropStart = 139;
    const fall = .47;
    if (age < fall) {
      const y = lerp(dropStart,base,age/fall);
      drops += line(`M${x} ${fmt(y)} l-.8 ${fmt(lerp(2.5,7,age/fall))}`, '#b8c5bd',1.05,'opacity=".53"');
    }
    const ripple = (age - fall) / .76;
    if (ripple >= 0 && ripple < 1) {
      const r = 2+ripple*18;
      drops += ellipse(x,base,r,1+ripple*3,'none',
        `stroke="#b7c1af" stroke-width=".92" opacity="${fmt((1-ripple)*.51)}"`) +
        ellipse(x,base,r*.64,.6+ripple*2,'none',
          `stroke="#dbb993" stroke-width=".63" opacity="${fmt((1-ripple)*.32)}"`);
    }
  }
  return drops;
}

function groundShadows(t) {
  const [catX] = poseAt(t,catKeys);
  const step = ease(t,1.53,1.86);
  const rightX = lerp(412,430,step), rightY = 449 - 10 * Math.sin(Math.PI*step);
  let shadows = ellipse(388,450,78,11,'url(#cast)') +
    ellipse(365,443,25,5.9,'url(#cast)') +
    ellipse(rightX,450,27,6.6,'url(#cast)',`opacity="${fmt(.48 + .52 * (1-Math.sin(Math.PI*step)))}"`) +
    ellipse(catX+20,448,65,8,'url(#cast)');
  for (const track of Object.values(paws)) {
    const [x,y] = pawAt(t,track);
    const opacity = 1 - clamp((track[1]-y)/13)*.75;
    shadows += ellipse(x-1,track[1],11,3.55,'url(#cast)',`opacity="${fmt(opacity)}"`);
  }
  if (rightY > 447) shadows += ellipse(rightX+3,449,15,2.2,'#382f33','opacity=".30"');
  return shadows;
}

const scenery = setting();

export function renderFrame(t) {
  const time = clamp(t,0,6);
  const person = adult(time);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <defs>${artDefs}${sceneDefs}</defs>
    ${scenery}${water(time)}${groundShadows(time)}${person.body}${cat(time)}${person.reachingArm}
  </svg>`;
}

