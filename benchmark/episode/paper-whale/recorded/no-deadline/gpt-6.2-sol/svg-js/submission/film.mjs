const ink = '#292b35';
const skin = '#cf865e';
const blue = '#408bc1';

const path = (d, fill = 'none', stroke = 'none', width = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const line = (d, color, width = 1, extra = '') => path(d, 'none', color, width, extra);
const ellipse = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const group = (content, attributes = '') => `<g ${attributes}>${content}</g>`;
const pose = (x, y, angle, content) => group(content, `transform="translate(${x} ${y}) rotate(${angle})"`);
const mix = (a, b, u) => a + (b - a) * u;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};

// Interpolate pose rows with slope-limited cubic curves. Held values stay still.
function track(rows, t) {
  const i = rows.findIndex(row => row[0] > t) - 1;
  if (t <= rows[0][0]) return rows[0].slice(1);
  if (i < 0) return rows.at(-1).slice(1);
  const a = rows[i], b = rows[i + 1], span = b[0] - a[0];
  const before = rows[i - 1], after = rows[i + 2];
  const u = (t - a[0]) / span;
  const tangent = (left, right) => left * right > 0 ? 2 * left * right / (left + right) : 0;
  return a.slice(1).map((value, k) => {
    const j = k + 1, next = b[j];
    const slope = (next - value) / span;
    const start = before ? tangent((value - before[j]) / (a[0] - before[0]), slope) * span : 0;
    const end = after ? tangent(slope, (after[j] - next) / (after[0] - b[0])) * span : 0;
    return mix(value, next, u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * start - u * end);
  });
}

const catchTime = 3.125;
// Head position and tilt, pelvis, and shoulder follow separate arcs during the lunge.
const bodyKeys = [
  [0, 342, 267, 13, 253, 463, 318, 337],
  [.43, 347, 273, 15, 253, 463, 322, 342],
  [.96, 352, 274, 11, 254, 463, 326, 341],
  [1.37, 344, 266, 8, 252, 463, 321, 337],
  [1.58, 337, 259, 1, 251, 463, 313, 331],
  [1.82, 357, 264, 6, 258, 462, 334, 339],
  [2.12, 405, 282, 13, 290, 463, 377, 356],
  [2.48, 427, 283, 11, 312, 464, 396, 350],
  [2.70, 447, 275, 5, 328, 464, 416, 344],
  [catchTime, 488, 267, -4, 346, 464, 459, 331],
  [3.39, 501, 263, -9, 352, 464, 477, 327],
  [3.70, 492, 266, -8, 351, 464, 467, 329],
  [4.08, 477, 271, -9, 345, 464, 447, 337],
  [4.44, 475, 262, -15, 344, 464, 446, 330],
  [4.83, 480, 261, -18, 344, 464, 449, 333],
  [5.45, 479, 265, -15, 344, 464, 450, 335],
  [6, 480, 264, -16, 344, 464, 450, 334],
];

// Whale position, pitch, and the loose end of the ribbon before the catch.
const flightKeys = [
  [0, 477, 356, -3, 503, 393],
  [.42, 479, 355, -6, 506, 392],
  [.96, 481, 358, 0, 505, 395],
  [1.38, 482, 356, -3, 505, 394],
  [1.53, 485, 354, -9, 492, 393],
  [1.69, 503, 344, -21, 435, 379],
  [1.93, 548, 302, -26, 462, 348],
  [2.18, 599, 277, 10, 505, 322],
  [2.43, 634, 280, 20, 539, 310],
  [2.68, 653, 252, -16, 564, 303],
  [2.91, 685, 230, -20, 612, 282],
  [catchTime, 731, 211, -14, 657, 269],
  [3.37, 766, 198, 1, 684, 272],
  [3.57, 744, 191, -13, 671, 274],
  [3.86, 731, 205, -8, 658, 279],
  [4.23, 734, 192, -13, 651, 283],
  [4.83, 748, 184, -6, 655, 279],
  [5.42, 730, 192, -11, 651, 281],
  [6, 739, 186, -8, 653, 280],
];

const handKeys = [
  [0, 478, 326, 36, 383, 358],
  [.34, 482, 323, 29, 386, 355],
  [.63, 486, 339, 34, 386, 362],
  [.95, 501, 367, 24, 389, 369],
  [1.15, 515, 358, 17, 404, 363],
  [1.38, 509, 330, -3, 414, 346],
  [1.55, 500, 306, -11, 415, 327],
  [1.8, 490, 319, -25, 412, 356],
  [2.16, 517, 345, -24, 439, 389],
  [2.41, 552, 337, -29, 464, 379],
  [2.63, 559, 337, -32, 481, 372],
  [2.87, 596, 323, -24, 506, 370],
  [3.04, 624, 304, -26, 537, 345],
  [74 / 24, 641, 289, -24, 547, 332],
  [catchTime, 657, 269, -19, 558, 320],
];

const defs = `<defs>
  <linearGradient id="wall" x2=".95" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#343644"/><stop offset=".54" stop-color="#57505a"/><stop offset="1" stop-color="#776461"/>
  </linearGradient>
  <linearGradient id="sky" x2=".25" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#719ea7"/><stop offset=".56" stop-color="#adc4b7"/><stop offset="1" stop-color="#f6ddb1"/>
  </linearGradient>
  <linearGradient id="bench" x2=".32" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#a66b55"/><stop offset=".47" stop-color="#bd8665"/><stop offset="1" stop-color="#80564d"/>
  </linearGradient>
  <linearGradient id="coat" x2=".7" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#ffbc78"/><stop offset=".45" stop-color="#e79155"/><stop offset="1" stop-color="#a95542"/>
  </linearGradient>
  <linearGradient id="face" x2=".65" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#ffd095"/><stop offset=".58" stop-color="#eca571"/><stop offset="1" stop-color="#c57857"/>
  </linearGradient>
  <linearGradient id="paper" x2=".8" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#92e1ee"/><stop offset=".48" stop-color="#51b8d7"/><stop offset="1" stop-color="#397caf"/>
  </linearGradient>
  <linearGradient id="sun" x2="0.05" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#ffecb3" stop-opacity=".19"/><stop offset="1" stop-color="#ffc282" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="ray" x2="0" y2="1">
    <stop stop-color="#ffeac1" stop-opacity=".29"/><stop offset="1" stop-color="#ffc488" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="vignette" cx=".62" cy=".47" r=".75">
    <stop offset=".47" stop-color="#291d31" stop-opacity="0"/><stop offset="1" stop-color="#211829" stop-opacity=".58"/>
  </radialGradient>
  <clipPath id="window"><path d="M578 105L873 81L880 326L578 339Z"/></clipPath>
  <clipPath id="wallCut"><path d="M0 79L490 0H960V422H0Z"/></clipPath>
  <pattern id="grid" width="17" height="13" patternUnits="userSpaceOnUse">
    <path d="M17 0H0V13" fill="none" stroke="#f7dbab" stroke-opacity=".33" stroke-width=".7"/>
  </pattern>
</defs>`;

const attic = group(
  path('M0 0H960V540H0Z', 'url(#wall)') +
  path('M0 404L960 382V540H0Z', '#453846') +
  path('M0 0H487L0 132Z', '#2d303d') +
  path('M0 103L422 0H519L0 144Z', '#745453', '#382e3b', 3) +
  line('M0 112L450 0M0 134L499 0', '#ae7964', 1.5, 'opacity=".46"') +
  path('M505 0H542L548 387L519 400Z', '#493a45') +
  path('M509 0H522L533 392L519 397Z', '#74544f') +
  path('M896 0H926L940 405L910 398Z', '#543f46') +
  line('M90 119L92 416M191 93L189 417M297 66L290 410M403 39L397 402M552 51L901 32M551 68L901 48', '#332e3b', 2, 'opacity=".5"') +
  path('M18 367L489 364L490 393L10 418Z', '#493743') +
  path('M0 370L488 359V368L0 391Z', '#99705f') +
  path('M0 400L518 378L956 364V540H0Z', 'url(#vignette)', 'none', 0, 'opacity=".5"')
);

const windowScene = group(
  path('M548 82L886 58L914 346L552 380Z', '#382c35') +
  path('M554 87L895 61L903 343L554 365Z', '#79594b', '#a97d61', 2) +
  path('M565 97L883 71L892 335L565 351Z', '#e3b180', '#45363b', 3) +
  path('M578 105L873 81L880 326L578 339Z', 'url(#sky)') +
  group(
    ellipse(791, 146, 70, 69, '#ffe2a3', 'opacity=".34"') +
    ellipse(791, 146, 49, 48, '#ffe9b2') +
    path('M557 217Q611 201 635 213T718 202Q766 210 816 194L931 177L925 224Q849 235 776 225T681 235Q611 245 555 252Z', '#f7e4ba', 'none', 0, 'opacity=".54"') +
    path('M542 282L599 250L651 265L696 234L736 253L764 248L804 265L853 230L903 243V360H539Z', '#91a5a2') +
    path('M540 297Q625 251 671 276T782 273Q848 243 917 260V360H540Z', '#7b9991') +
    path('M540 328Q595 278 670 302Q712 316 735 306Q822 267 917 294V361H540Z', '#63857f') +
    path('M532 345Q640 321 714 331Q772 321 815 320L859 307L934 311V376H529Z', '#526e6b') +
    line('M573 290Q621 273 655 280M615 312Q639 302 675 309M785 284Q835 266 864 271M777 319Q811 301 840 302', '#c4c6a5', 1.2, 'opacity=".51"'),
    'clip-path="url(#window)"'
  ) +
  path('M868 83L873 81L881 327L874 327Z', '#edc394') +
  path('M568 341L879 325L922 342L568 367L536 355Z', '#efbe8c', '#513d3c', 2) +
  path('M536 355L568 367L922 342L919 356L569 379L536 368Z', '#a36c51', '#49323a', 2) +
  line('M576 359L892 339M550 355L568 362', '#ffe1a3', 1.4) +
  // The left casement is swung inward. Its oblique edge leaves the right bay open.
  path('M569 98L519 118L525 341L572 348Z', '#744f48', '#4b383d', 2) +
  path('M559 112L530 125L535 330L560 335Z', '#abb4a0', '#dca578', 2) +
  path('M536 148L556 135L558 203L537 223Z', '#d2caa9', 'none', 0, 'opacity=".53"') +
  line('M532 219L560 208M546 119L550 333', '#956a55', 4) +
  line('M520 119L569 99L571 345L526 339', '#f2be86', 2) +
  path('M560 225Q551 223 553 237L557 239L557 229L562 230Z', '#403039') +
  path('M582 340L328 504L926 454L882 325Z', 'url(#sun)')
);

function hand(x, y, angle, grip, rear = false) {
  const curl = grip;
  return pose(x, y, angle,
    path(`M-28 1Q-22 -8 -12 -9L-4 ${mix(-16, -9, curl)}Q4 ${mix(-22, -11, curl)} 9 ${mix(-19, -6, curl)}
      Q13 ${mix(-16, -2, curl)} 8 ${mix(-12, 0, curl)}L2 ${mix(-10, -1, curl)}
      Q9 ${mix(-14, -2, curl)} 14 ${mix(-10, 2, curl)}Q16 ${mix(-6, 6, curl)} 10 ${mix(-4, 8, curl)}
      Q14 ${mix(-4, 7, curl)} 13 ${mix(1, 11, curl)}Q13 ${mix(4, 14, curl)} 5 14
      Q-6 17 -16 13L-29 12Z`, rear ? skin : 'url(#face)', ink, 2.05) +
    line(`M2 ${mix(-10, -1, curl)}Q-2 ${mix(-8, 4, curl)} -3 8M10 ${mix(-4, 8, curl)}Q6 ${mix(-3, 8, curl)} 4 11`, '#9b5650', 1.15) +
    (!rear ? line(`M-18 -5Q-11 -7 -8 -9M2 ${mix(-16, -7, curl)}L6 ${mix(-17, -6, curl)}`, '#ffd29e', 1.45) : '')
  );
}

function sleeve(x, y, ex, ey, hx, hy, angle, rear = false) {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  const wx = hx - 24 * cos - 4 * sin, wy = hy - 24 * sin + 4 * cos;
  const upper = Math.hypot(ex - x, ey - y) || 1;
  const lower = Math.hypot(wx - ex, wy - ey) || 1;
  const ux = (ex - x) / upper, uy = (ey - y) / upper;
  const lx = (wx - ex) / lower, ly = (wy - ey) / lower;
  const bend = Math.hypot(ux + lx, uy + ly) || 1;
  const nx = -(uy + ly) / bend, ny = (ux + lx) / bend;
  const side = (sign, seam) => [
    wx - sin * sign * 11 - seam * cos,
    wy + cos * sign * 11 - seam * sin,
  ];
  const edge = (sign, inset = 0) => [
    [x - uy * sign * (17 - inset), y + ux * sign * (17 - inset)],
    [ex - ux * 19 + nx * sign * (14 - inset), ey - uy * 19 + ny * sign * (14 - inset)],
    [ex + nx * sign * (15 - inset), ey + ny * sign * (15 - inset)],
    [ex + lx * 22 + nx * sign * (15 - inset), ey + ly * 22 + ny * sign * (15 - inset)],
  ];
  const [a, b, c, d] = edge(-1);
  const [e, f, g, h] = edge(1);
  const [rimA, rimB] = [side(-1, 0), side(1, 0)];
  const [cuffA, cuffB] = [side(-1, 8), side(1, 8)];
  const [j, k, l, m] = edge(-1, 4);
  return path(`M${a}Q${b} ${c}Q${d} ${rimA}L${rimB}Q${h} ${g}Q${f} ${e}
    Q${x - ux * 20} ${y - uy * 20} ${a}Z`, rear ? '#a95948' : 'url(#coat)', ink, 2.65) +
    path(`M${cuffA}L${rimA}L${rimB}L${cuffB}Z`, rear ? '#713d44' : '#954c45', ink, 1.25) +
    line(`M${j}Q${k} ${l}Q${m} ${side(-1, 13)}`, rear ? '#cb7852' : '#ffd28c', 1.35, 'opacity=".7"') +
    line(`M${ex - ux * 10 + nx * 7} ${ey - uy * 10 + ny * 7}q8 1 14 -2`, '#874945', 1.35);
}

function torso(hx, hy, px, py, sx, sy) {
  return path(`M${hx - 31} ${hy + 27}L${hx + 10} ${hy + 34}L${sx + 13} ${sy + 1}
      L${sx - 34} ${sy + 23}L${sx - 49} ${sy - 7}Z`, skin, ink, 2.7) +
    path(`M${sx - 24} ${sy - 15}Q${sx + 8} ${sy - 4} ${sx + 23} ${sy - 17}
    Q${sx + 43} ${sy - 11} ${sx + 40} ${sy + 12}Q${sx + 17} ${sy + 47} ${px + 59} ${py - 10}
    L${px - 54} ${py + 14}Q${px - 53} ${py - 26} ${sx - 59} ${sy + 7}Q${sx - 44} ${sy - 12} ${sx - 24} ${sy - 15}Z`, 'url(#coat)', ink, 3) +
    path(`M${sx - 44} ${sy - 9}l12 -7Q${sx - 6} ${sy + 18} ${px + 34} ${py - 54}
    Q${px + 51} ${py - 43} ${px + 68} ${py - 36}L${px + 57} ${py + 4}
    L${px - 57} ${py + 18}Q${px - 49} ${py - 33} ${sx - 44} ${sy - 9}Z`, '#52645f', ink, 2.3) +
    line(`M${sx - 37} ${sy - 6}Q${sx - 19} ${sy + 22} ${px + 32} ${py - 47}
    Q${px + 48} ${py - 37} ${px + 63} ${py - 32}`, '#b7ab7e', 1.2, 'stroke-dasharray="2 4"') +
    path(`M${sx - 29} ${sy - 17}Q${sx - 16} ${sy - 2} ${sx + 3} ${sy - 6}
    L${sx - 9} ${sy + 6}Q${sx - 25} ${sy + 1} ${sx - 36} ${sy - 11}Z`, '#f4ab69', ink, 1.65) +
    ellipse(sx - 34, sy + 4, 4.3, 4.3, '#e1ac6d', `stroke="${ink}" stroke-width="1.5"`) +
    line(`M${sx - 34} ${sy + 3}h1m-13 12q-10 14 -14 30`, '#ddae7a', 1.15, 'opacity=".68"');
}

function face(t, x, y, angle) {
  const alarm = smooth(1.48, 1.74, t) * (1 - smooth(3.55, 4.08, t));
  const happy = smooth(3.93, 4.52, t);
  const lookingUp = smooth(1.48, 2.1, t);
  const gaze = mix(1.4, 5.2, lookingUp);
  const gazeY = mix(1.25, -1.65, lookingUp);
  const blink = Math.max(...[.84, 1.37, 3.98, 5.19].map(at => Math.max(0, 1 - Math.abs(t - at) / .085)));
  const eyeHeight = (4.15 + 5 * alarm - .65 * happy) * (1 - .94 * blink);
  const fly = smooth(1.5, 1.79, t) * (1 - smooth(3.35, 4, t)) * (3 + 2 * Math.sin(t * 19));
  const leftX = 29 + 3 * alarm - 6 * happy, rightX = 43 + 4 * happy;
  const leftY = 30 - 2 * alarm - 2 * happy, rightY = 29 - 2 * alarm - 8 * happy;
  const mouth = path(`M${leftX} ${leftY}Q37 ${33 - 13 * alarm + 4 * happy} ${rightX} ${rightY}
    Q${rightX + 2} ${32 + 11 * alarm + 14 * happy} 37 ${32 + 10 * alarm + 10 * happy}
    Q${leftX + 3} ${33 + 5 * alarm + 6 * happy} ${leftX} ${leftY}Z`, '#713a42', '#8d4b48', 1.25) +
    path('M26 29Q37 35 46 23Q44 31 39 33Q31 36 26 29Z', '#ffe4b2', 'none', 0,
      `opacity="${smooth(.73, 1, happy)}"`) +
    line('M9 29q4 4 9 2', '#f7be87', 1.35, `opacity="${happy * .69}"`);
  const eye = (cx, cy, width, height, pupilX) => {
    const pupilY = cy + gazeY * Math.min(height / 3.8, 1);
    return path(`M${cx - width} ${cy}Q${cx} ${cy - height * 2} ${cx + width} ${cy}
      Q${cx} ${cy + height * (1.65 - happy * .75)} ${cx - width} ${cy}Z`,
      '#fff0cd', '#624448', 1.14) +
      ellipse(pupilX, pupilY, width * .345, height * .58, '#2b2c37') +
      ellipse(pupilX + .65, pupilY - height * .36, width * .105, Math.min(1.05, height * .25), '#fff5d5');
  };
  return pose(x, y, angle,
    path(`M-52 -4Q-64 -26 -54 -43Q-64 -52 -57 ${-67 - fly}Q-48 -57 -41 -64
      Q-31 -91 -1 -84Q25 -83 33 -72Q56 -69 60 -49Q71 -41 57 -24L44 9L-34 34L-53 20Z`, '#242736', ink, 3) +
    path('M-42 -19Q-45 -53 -13 -64Q23 -78 44 -54Q53 -43 50 -24Q55 -13 56 -6Q57 1 66 8Q69 13 61 16L55 17Q55 40 36 49Q19 58 -3 50Q-28 42 -35 19Z', 'url(#face)', ink, 2.7) +
    path('M-42 -3Q-46 -44 -29 -55Q-8 -73 30 -64Q48 -61 51 -43Q42 -47 31 -51Q21 -37 1 -31Q7 -39 7 -45Q-7 -26 -26 -24L-27 4L-38 15Z', '#292938', ink, 2.4) +
    path(`M-59 -48Q-37 -56 -28 ${-69 - fly}Q-13 -84 4 -78Q15 -76 24 -71Q-7 -73 -19 -55Q-36 -40 -57 -42Z`, '#45404b') +
    line(`M-51 -53Q-39 -59 -30 ${-70 - fly}Q-15 -84 6 -78M-22 -48Q-1 -56 10 -67M15 -53Q25 -55 32 -63
      M36 -69Q52 -62 55 -51`, '#c4a084', 1.35, 'opacity=".75"') +
    path('M-27 0Q-42 -14 -45 2Q-47 15 -35 21Q-27 23 -24 16', 'url(#face)', ink, 2.2) +
    line('M-39 3q8 -5 10 5q-7 -5 -8 3M52 11q4 3 9 1', '#9d5650', 1.35) +
    ellipse(-31, 18, 3.3, 3.5, '#f3bd72', 'stroke="#784d49" stroke-width="1.2"') +
    ellipse(12, 21, 14, 7.3, '#df785f', `opacity="${.47 + happy * .18}"`) +
    line(`M7 ${-18 - 8 * alarm}Q17 ${-24 - 9 * alarm} 29 ${-18 - 8 * alarm}
      M39 ${-20 - 7 * alarm}Q45 ${-24 - 8 * alarm} 51 ${-19 - 8 * alarm}`, '#51373b', 2.6) +
    eye(19, -7 - happy, 10, eyeHeight, 17.5 + gaze) +
    eye(45, -8 - happy, 6.7, eyeHeight * .88, 44 + gaze * .54) +
    line('M55 -3Q58 4 63 8', '#ffe0a2', 1.3, 'opacity=".79"') +
    ellipse(7, 16, 1.25, 1, '#a46051') + ellipse(13, 14, 1.25, .95, '#a46051') + ellipse(18, 17, 1.15, .95, '#a46051') +
    mouth
  );
}

function whale(fold, pitch) {
  return path('M-34 -2L-64 -17L-76 -34L-46 -29L-48 -50L-35 -45L-20 -22L-18 -9Z', '#3978a8', '#224c6c', 2.1) +
    path('M-73 -32L-46 -27L-34 -11L-56 -19Z', '#6cc9df') +
    path('M-46 -47L-34 -42L-23 -22L-35 -15L-41 -27Z', '#80d8e7') +
    path('M-44 -9L-29 -17L-13 -27L24 -34L52 -25L64 -12L65 -3L55 11L31 23L-1 19L-29 8Z', 'url(#paper)', '#234f71', 2.45) +
    path('M-39 -8L-11 -26L24 -33L48 -26L20 -17L-12 -13Z', '#89d8e7') +
    path('M-39 -7L-12 -13L20 -17L31 21L-1 18L-29 7Z', '#3e95c2') +
    path('M20 -17L51 -25L63 -12L64 -3L54 10L32 21Z', '#57b7d5') +
    path('M-30 6L5 8L31 11L64 -3L55 11L31 22L-1 18Z', '#a6d9db') +
    line('M3 12L27 17L50 9M24 13L45 7', '#427b99', 1.1, 'opacity=".77"') +
    line('M-37 -9L-12 -14L19 -18L50 -25M-12 -25L-12 -15', '#cff5ef', 1.35) +
    line('M45 3Q53 5 61 0', '#245674', 1.45) +
    ellipse(44, -8, 3.55, 3.45, '#203e58') + ellipse(45, -9.1, 1.15, 1.1, '#e7f8e6') +
    path(`M-10 -1L8 4L${mix(13, 24, fold)} ${mix(-33, 26, fold)}L${mix(-4, -5, fold)} ${mix(-21, 20, fold)}Z`, blue, '#285a80', 1.85) +
    path(`M-8 0L8 5L${mix(12, 21, fold)} ${mix(-30, 23, fold)}Z`, '#9bdeea') +
    line('M-8 0L8 5', '#c7eff0', 1.4) +
    line('M-4 -21L13 -24M18 -27L23 -28M-25 -5L-28 -4M31 -12L48 -16M38 -10L48 -13', '#ebf9e9', .72, 'opacity=".42"') +
    line('M-68 -31L-47 -27M-39 -6L-27 3', '#a7e4eb', 1.3, `opacity="${.72 - Math.abs(pitch) * .007}"`);
}

function ribbon(start, end, t) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const speed = smooth(1.50, 1.78, t);
  const settle = smooth(catchTime, 4.05, t);
  const bow = speed * ((1 - settle) * (12 + 9 * Math.sin(17 * t)) + settle * (5 + 2 * Math.sin(8 * t)));
  const center = u => {
    const swing = Math.sin(Math.PI * u) * (mix(9, -4, speed) + bow * Math.sin(u * 5 + t * 9));
    return [start[0] + dx * u + Math.sin(Math.PI * u) * speed * 7, start[1] + dy * u + swing];
  };
  const top = [], bottom = [], glint = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const c = center(u), near = center(u + .002);
    const ax = near[0] - c[0], ay = near[1] - c[1];
    const size = Math.hypot(ax, ay) || 1;
    const width = mix(2.3, 5.6, u) * (1 - .29 * settle)
      * (1 - .24 * speed * Math.sin(t * 11 + u * 5));
    const offset = (v, p = c) => [p[0] - ay / size * width * v, p[1] + ax / size * width * v];
    top.push(offset(1));
    bottom.unshift(offset(-1));
    if (i < 20) glint.push(offset(.47));
  }
  return path(`M${top.join('L')}L${center(.92)}L${bottom.join('L')}Z`, '#e45159', '#8e384b', 1.25) +
    line(`M${glint.join('L')}`, '#ffaca0', 1.2);
}

const benchTop = path('M88 368L513 362L661 415L62 435L36 419Z', 'url(#bench)', '#513740', 3) +
  path('M36 419L62 435L661 415L660 441L64 470L37 450Z', '#754b46', '#46323c', 3) +
  line('M47 425L65 440L655 421M68 462L654 433', '#d0956c', 1.4) +
  path('M82 466L127 465L116 540H75ZM584 444L620 441L637 540H604Z', '#644249', '#382e3b', 3) +
  path('M129 465L583 445L589 462L127 499Z', '#4d3641') +
  path('M340 374L508 368L588 399L379 409Z', '#898d76', '#514e4c', 1.8) +
  path('M340 374L508 368L588 399L379 409Z', 'url(#grid)') +
  line('M349 376L506 371L575 397L381 406Z', '#d0bf94', 1, 'opacity=".85"');

function grain(count, seed, mark) {
  let state = seed;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => mark(random)).join('');
}

const wallTexture = group(grain(440, 41, random => {
  const x = Math.round(random() * 960), y = Math.round(random() * 421);
  const size = 1 + random() * 15;
  return line(`M${x} ${y}q1 ${size * .3} 0 ${size}`,
    random() > .47 ? '#c29c84' : '#221e2d', .56, `opacity="${.1 + random() * .22}"`);
}), 'clip-path="url(#wallCut)"');

const floor = path('M0 429L960 407V540H0Z', '#594448') +
  path('M0 429L960 407V418L0 446Z', '#70514e') +
  line('M0 477L961 453M0 513L960 486M46 473L9 511M218 509L189 540M430 465L428 500M597 496L607 540M795 455L814 489M893 487L932 540',
    '#42323f', 2, 'opacity=".75"') +
  path('M526 420L744 413L960 488V530L700 497Z', '#cc9569', 'none', 0, 'opacity=".12"') +
  ellipse(358, 519, 309, 25, '#2e2937', 'opacity=".39"') +
  ellipse(809, 509, 120, 17, '#2e2937', 'opacity=".36"');

const timberMarks = grain(72, 131, random => {
  const u = random(), v = random(), size = 2 + random() * 21;
  const x = 462 * u, y = 124 - x * .267 + v * 20;
  return line(`M${x} ${y}q${size * .4} ${-size * .07} ${size} ${-size * .267}`,
    random() > .54 ? '#321e2d' : '#dbad85', .72, 'opacity=".28"');
}) +
  line('M39 121q26 -13 53 -15q17 -2 23 -6M215 79q15 -11 43 -15M355 36l27 -8M535 70q-7 11 -4 39l3 22M523 271q6 17 4 41l2 36',
    '#af7d66', 1.65, 'opacity=".44"') +
  path('M191 72q17 -6 15 -2q-4 4 -14 5t-1 -3ZM527 143q3 -7 5 1q2 7 -1 10t-4 -11Z', '#41343e', 'none', 0, 'opacity=".6"');

const backCabinet = path('M714 415L916 399L946 423L741 445Z', '#9d735c', '#513d42', 2.3) +
  path('M741 444L946 423V507L742 524Z', '#765452', '#463640', 2.4) +
  path('M714 417L741 445L742 524L713 489Z', '#54404a', '#463640', 2) +
  path('M751 453L935 435V462L751 480ZM751 488L935 472V498L751 514Z', '#845f55', '#5a4246', 1.8) +
  line('M756 454L930 438M756 490L930 476', '#b08769', 1.25) +
  path('M820 459l26 -3q-2 12 -13 13q-9 0 -13 -10ZM820 493l26 -3q-2 12 -13 13q-9 0 -13 -10Z', '#c59162', '#4b3940', 1.3);

function jar(x, y, scale, glass, cap, contents = '') {
  return group(
    ellipse(2, 1, 21, 5, '#3a303c', 'opacity=".54"') +
    path('M-12 -50H12V-42Q19 -38 19 -29V-6Q19 2 0 2T-19 -6V-29Q-19 -38 -12 -42Z', glass, '#463844', 1.85) +
    contents +
    path('M-16 -54Q0 -58 16 -54V-46Q15 -42 0 -42T-16 -46Z', cap, '#463844', 1.55) +
    ellipse(0, -54, 15, 3.5, cap, 'stroke="#94736a" stroke-width="1"') +
    line('M-13 -34V-11M-10 -38V-28M14 -35V-22', '#eee2ba', 1.6, 'opacity=".5"'),
    `transform="translate(${x} ${y}) scale(${scale})"`
  );
}

const earthenCup = path('M0 0L42 -2L38 44Q21 52 5 46Z', '#576c6a', '#353843', 2) +
  ellipse(21, -1, 21, 6, '#819284', 'stroke="#353843" stroke-width="1.7"') +
  ellipse(21, 0, 17, 3.5, '#353e47') +
  line('M7 10L11 37M13 44Q24 47 35 42', '#99a58d', 1.35, 'opacity=".55"');

const shelves = group(
  path('M23 219L40 224L40 242L23 234ZM199 216L215 217L215 239L199 233Z', '#3b3440') +
  path('M8 209L238 199L259 209L20 226Z', '#a17a65', '#3a303c', 2.3) +
  path('M20 226L259 209V219L20 237L8 221V209Z', '#694f53', '#3a303c', 2.1) +
  line('M26 228L249 213', '#c69170', 1.2) +
  pose(60, 154, -4, path('M-4 -1H45L45 51L1 54Z', '#704f51', '#3a303d', 1.8) +
    path('M2 -1Q8 -13 20 -13L53 -9L45 0Z', '#9e715b', '#483941', 1.3) +
    path('M44 0L53 -9L53 42L45 51Z', '#4c3b48', '#3a303d', 1.4) +
    line('M5 8L39 6M6 39L39 37M10 45L33 43', '#c29a73', 1.1) +
    ellipse(23, 23, 9, 6, '#c6a479', 'stroke="#4c3a45" stroke-width="1.1"') +
    line('M19 24q3 -5 7 -2', '#705652', 1.2)) +
  jar(132, 204, .84, '#829183', '#957958',
    path('M-15 -20Q0 -17 15 -23V-6Q0 0 -15 -6Z', '#a1a681', 'none', 0, 'opacity=".78"') +
    line('M-9 -18L-5 -3M-1 -17L4 -2M7 -19L11 -5', '#78624d', 1.9)) +
  pose(189, 154, -3,
    line('M7 -32L12 5M24 -40L24 4M39 -36L30 5', '#562f38', 4.8) +
    line('M7 -32L12 5M24 -40L24 4M39 -36L30 5', '#cc9c70', 2.6) +
    path('M4 -31Q-3 -38 3 -47Q4 -42 9 -40L9 -32ZM20 -40L22 -51L26 -47L27 -40ZM36 -37L38 -50L43 -47L42 -36Z', '#9ba29a', '#433941', 1.2) +
    earthenCup) +
  path('M37 261L205 249L224 338L47 355Z', '#443946', 'none', 0, 'opacity=".63"') +
  path('M34 254L208 247L216 336L42 345Z', '#8d685d', '#453942', 2) +
  path('M39 260L202 254L209 330L47 339Z', '#6e5d58', '#ac846c', 1.25) +
  pose(76, 295, -11, path('M-23 -21H28L30 30L-25 34Z', '#bdaa85', '#897464', 1.15) +
    line('M-16 -10H20M-16 -3H12M-16 5H18M-16 13H3', '#826a61', 1, 'opacity=".66"') +
    path('M10 19l11 8l-18 1Z', '#8c8170') +
    ellipse(3, -18, 3.2, 2.7, '#c68f5e', 'stroke="#5c4b50" stroke-width="1.1"')) +
  pose(147, 292, 5, path('M-38 -28L50 -29L47 34L-35 33Z', '#688587', '#4a5058', 1.3) +
    line('M-30 -20H41V25H-30ZM-24 13L4 -17L33 11L4 22Z M4 -17V22M-24 13L33 11M-18 16L4 1L28 14M-23 -10h11m-14 3h7M29 19h8', '#c8c0a3', .95, 'opacity=".82"') +
    ellipse(5, -25, 3.2, 2.7, '#ce9664', 'stroke="#514750" stroke-width="1.1"'))
);

const glider = group(
  line('M313 49L327 105L282 127M327 105L392 121M327 105L328 138', '#ccb08d', 1, 'opacity=".58"') +
  path('M269 125L312 120L336 128L373 115L409 117L376 138L338 144L311 142Z', '#ad7b66', '#3c333f', 1.6) +
  path('M270 125L326 132L356 141L331 144L308 139Z', '#d0a079') +
  path('M313 149L326 135L339 138L360 157L340 153L327 155Z', '#765858', '#423742', 1.3) +
  line('M277 126L325 133L340 138L395 118M329 141L342 144', '#efbe8c', 1.05, 'opacity=".74"') +
  ellipse(345, 137, 2.2, 1.9, '#4b3b40'),
  'opacity=".82"'
);

const underside = path('M164 497L206 475L298 473L326 486L297 511L183 523Z', '#806058', '#443541', 2.3) +
  path('M164 497L183 523L186 540H168Z', '#654950', '#443541', 2.2) +
  path('M183 523L327 487L328 531L302 540H186Z', '#785653', '#443541', 2.2) +
  path('M195 526L325 494M198 537L324 505', 'none', '#ae8163', 1.1) +
  path('M197 498L213 486L273 477L299 485L255 503Z', '#b19578', '#61504f', 1.15) +
  path('M205 499L224 486L276 485L303 492L247 509Z', '#7b8880', '#5b5855', 1.15) +
  path('M357 533L393 518L435 525L418 540H366Z', '#806b64', '#483e48', 1.5);

const rightStillLife = group(
  pose(840, 381, 7,
    line('M-8 -7Q-23 -56 -57 -67M2 -6Q9 -69 51 -97M11 -14Q8 -44 30 -62M-1 -14Q-9 -77 -29 -92M-2 -8Q35 -45 60 -49', '#474c4e', 2.25) +
    path('M-44 -61Q-67 -59 -75 -75Q-54 -76 -44 -61ZM-25 -78Q-44 -82 -41 -98Q-25 -95 -25 -78ZM30 -77Q28 -96 54 -101Q51 -86 30 -77ZM29 -58Q34 -72 48 -68Q43 -58 29 -58ZM40 -42Q48 -54 65 -52Q59 -39 40 -42ZM-12 -51Q-29 -59 -39 -57Q-36 -45 -12 -51Z', '#737665', '#474850', 1.35) +
    line('M-71 -73L-47 -62M-39 -96L-27 -80M51 -97L32 -78M61 -49L42 -43', '#a29977', 1.1) +
    path('M-13 -12L17 -12L14 0Q31 14 27 33Q24 42 3 42Q-19 41 -21 33Q-28 15 -10 0Z', '#6d8181', '#413c48', 2.3) +
    ellipse(2, -12, 15, 4, '#a8a899', 'stroke="#473e48" stroke-width="1.3"') +
    ellipse(3, -12, 11, 2, '#4e5157') +
    line('M-12 11Q-19 25 -15 31M16 12Q20 21 17 35M-20 27Q0 35 27 26', '#b7b19a', 1.4, 'opacity=".62"')),
  'opacity=".96"'
);

const workbenchDetails = group(
  grain(83, 11, random => {
    const u = random(), v = random();
    const x = Math.round(mix(mix(92, 54, v), mix(511, 630, v), u));
    const y = Math.round(mix(mix(371, 367, u), mix(424, 410, u), v));
    const size = Math.round(2 + random() * 20);
    if (x > 337 && y > 369 && y < 409) return '';
    return line(`M${x} ${y}q${size * .58} -1 ${size} -1`, random() < .5 ? '#684d4b' : '#e3b080', .7, 'opacity=".42"');
  }) +
  line('M66 449L161 445M146 450L245 444M223 451L329 446M349 436L505 430M528 437L633 430M86 454L131 451', '#b17d63', 1.3, 'opacity=".56"') +
  ellipse(82, 448, 3.6, 3.3, '#4f3d42') +
  ellipse(634, 428, 3.1, 3.1, '#4f3d42') +
  path('M75 411L135 382L217 393L177 422Z', '#654e50', 'none', 0, 'opacity=".57"') +
  path('M80 408L143 379L216 389L174 419Z', '#909882', '#594d50', 1.4) +
  path('M111 413L155 385L230 396L184 422Z', '#d1ae80', '#816a5a', 1.25) +
  path('M108 404L159 378L226 392L176 417Z', '#e1c399', '#9b7c63', 1.25) +
  line('M128 404L163 385L205 394L169 412ZM164 385L169 412M128 404L205 394', '#a48870', .9, 'opacity=".66"') +
  path('M78 398L84 395L155 407L165 411L153 412Z', '#a34d4c', '#543b45', 1.1) +
  path('M154 407L165 411L154 412Z', '#ead0a1', '#604852', .8) +
  jar(122, 378, .72, '#7b8b83', '#aa8364',
    path('M-13 -11l7 -13L1 -9l5 -12l7 12l1 7l-27 -2Z', '#bea373', 'none', 0, 'opacity=".76"')) +
  pose(243, 398, -10,
    ellipse(0, 5, 23, 8, '#67464a', 'opacity=".48"') +
    path('M-18 -9H18V3Q0 11 -18 3Z', '#aa564f', '#614149', 1.35) +
    line('M-16 -5Q0 1 16 -5M-16 -2Q0 4 16 -2M-16 1Q0 7 16 1', '#d47e69', .95) +
    ellipse(0, -9, 19, 5.2, '#cb9d72', 'stroke="#654851" stroke-width="1.25"') +
    ellipse(0, -9, 4, 2.25, '#66484e') +
    line('M14 4q12 11 28 5t19 3', '#a2494c', 1.35)) +
  path('M277 412l37 -25l20 7l-30 20Z', '#ad8d72', '#775b56', 1.1) +
  path('M301 410L327 386L342 399Z', '#92a49b', '#637875', 1.1) +
  line('M293 408L314 392M309 407L327 390', '#dbc098', 1) +
  path('M563 404L601 404L612 412L586 417Z', '#814d51', '#5f444b', 1.2) +
  path('M583 407L604 402L627 410L600 415Z', '#c69b6b', '#8b6555', 1)
);

const windowFixtures = group(
  line('M562 107L879 80', '#57474a', 3.3) +
  line('M564 105L877 79', '#d2ab81', 1.15) +
  ellipse(562, 107, 5, 5, '#8a6c58', 'stroke="#58464a" stroke-width="1.2"') +
  ellipse(880, 80, 5, 5, '#8a6c58', 'stroke="#58464a" stroke-width="1.2"') +
  line('M577 367L577 381L589 378L599 365M879 353L880 365L892 362L900 351', '#503a42', 2) +
  line('M931 74L935 233M925 259L929 334', '#b58c70', 1.25, 'opacity=".55"') +
  line('M576 96L612 92M661 88L725 83M784 79L856 73M892 147L895 235M895 240L898 312M585 367L653 361M668 360L705 357M732 354L815 348',
    '#f0c194', 1.15, 'opacity=".38"') +
  line('M594 351q17 -2 39 -2M678 344l51 -4M796 339l45 -4M854 346l29 -2M863 351l16 -1',
    '#8f6958', .78, 'opacity=".42"')
);

const lightSpill =
  path('M577 285L660 325L360 434L202 438Z', 'url(#ray)', 'none', 0, 'opacity=".33"') +
  path('M580 313L596 329L383 410L346 414Z', 'url(#ray)', 'none', 0, 'opacity=".51"');

function curtain(t) {
  const gust = smooth(1.48, 1.78, t);
  const recoil = smooth(3.12, 4.12, t);
  const lift = gust * (1 - .5 * recoil);
  const sway = lift * (13 * Math.sin(14 * t) * (1 - .7 * recoil));
  const x = mix(587, 743, lift), y = mix(229, 135, lift) + sway;
  const hem = `Q${x - 8} ${y + 6} ${x - 20} ${y - 1}Q${x - 29} ${y - 5} ${x - 41} ${y + 1}`;
  return group(
    line('M579 108q-3 -8 2 -9q5 -1 7 8M592 106q-4 -8 1 -9q5 -1 7 8M605 105q-3 -8 2 -9q5 -1 7 8', '#b09a80', 1.6) +
    path(`M574 109Q592 108 616 104Q${mix(596, 658, lift)} ${mix(161, 98, lift)} ${x} ${y}${hem}
      Q${mix(563, 610, lift)} ${mix(178, 153, lift)} 574 109Z`, '#f6d5aa', '#b49981', 1.25, 'fill-opacity=".79"') +
    line(`M584 111Q${mix(574, 623, lift)} ${mix(163, 128, lift)} ${x - 33} ${y - 1}
      M597 108Q${mix(584, 643, lift)} ${mix(175, 121, lift)} ${x - 21} ${y}
      M610 107Q${mix(592, 654, lift)} ${mix(159, 107, lift)} ${x - 8} ${y + 1}`, '#fff3ce', 1.25, 'opacity=".72"') +
    line(`M${x} ${y}${hem}`, '#dbad85', 2.4, 'opacity=".8"')
  );
}

function wind(t) {
  const air = smooth(1.47, 1.68, t) * (1 - .85 * smooth(3.20, 4.23, t));
  const drift = clamp(t - 1.42, 0, 1.85) + .24 * Math.max(0, t - 3.27);
  return grain(25, 82, random => {
    const phase = random(), y = 110 + 350 * random(), lane = 280 + 140 * random();
    const speed = 3.8 + random() * 2, length = 22 + 60 * random();
    const travel = (phase + speed * .10 * drift + t * .09) % 1;
    const x = lane + 670 * travel;
    const bend = 5 + random() * 14;
    const fade = Math.sin(Math.PI * travel) * air;
    const now = y - 104 * travel + Math.sin(travel * 6 + phase * 7) * 11;
    return line(`M${x} ${now}q${length * .5} ${-bend * .6} ${length} ${-bend}`,
      '#fbedc6', .85 + random() * .85, `opacity="${fade * (.25 + random() * .42)}"`);
  });
}

const scraps = [
  { start: 1.46, duration: .99, x: 544, y: 391, rise: 124, color: '#eed2a0' },
  { start: 1.56, duration: 1.23, x: 509, y: 399, rise: 67, color: '#d5a375' },
  { start: 1.74, duration: 1.36, x: 575, y: 388, rise: 59, color: '#b5c3a9' },
];

function loosePaper(t) {
  return scraps.map(({ start, duration, x, y, rise, color }, i) => {
    const u = clamp((t - start) / duration);
    if (u >= 1) return '';
    const flutter = Math.sin(u * Math.PI * 6 + i);
    const fly = u * u * (1.7 - .7 * u);
    const height = mix(2, 7 + 4 * flutter, smooth(0, .25, u));
    return pose(x + (981 - x) * fly, y - rise * fly + Math.sin(u * 7) * 16 * u,
      mix(-7, -53 + 64 * flutter, smooth(0, .2, u)),
      path(`M-12 0L10 ${-height}L13 2L-5 ${height}Z`, color, '#766259', .95) +
      line(`M-11 0L10 ${-height}`, '#f4ddb1', .85));
  }).join('');
}

const motes = t => grain(33, 54, random => {
  const phase = random(), y = 80 + random() * 315, size = .32 + random() * 1.35;
  const drift = smooth(1.48, 3.14, t);
  const u = (phase + t * .02 + drift * .2) % 1;
  const x = 482 + u * 463;
  return ellipse(x, y - drift * 35 + Math.sin(t * 3 + u * 12) * 5, size, size * .82, '#ffeac2',
    `opacity="${Math.sin(Math.PI * u) * (.2 + random() * .38)}"`);
});

function pinchedTip(x, y, angle, t) {
  const flex = 2 * Math.sin(t * 12);
  return pose(x, y, angle,
    path(`M3 8L9 8L${6 + flex} 20L3 17L-1 19Z`, '#e45159', '#8e384b', 1.1) +
    line('M3 10L2 15', '#ffa297', 1.05) +
    line('M1 7q4 2 9 0', '#92544b', 1.1));
}

export function renderFrame(t) {
  t = clamp(t, 0, 6);
  const [hx, hy, tilt, px, py, sx, sy] = track(bodyKeys, t);
  const [wx, wy, pitch, rx, ry] = track(flightKeys, t);
  const [reachX, reachY, reachAngle, ex, ey] = track(handKeys, t);
  const [handX, handY] = t < catchTime ? [reachX, reachY] : [rx, ry];
  const angle = t < catchTime ? reachAngle : mix(-19, -34, smooth(catchTime, 4.25, t));
  const fold = .12 + .88 * smooth(.40, 1.02, t);
  const grip = mix(.68 * (1 - smooth(1.29, 1.6, t)), 1, smooth(3.085, 3.2, t));
  const radians = pitch * Math.PI / 180;
  const anchor = [wx - 29 * Math.cos(radians) - 7 * Math.sin(radians), wy - 29 * Math.sin(radians) + 7 * Math.cos(radians)];
  const brace = smooth(1.51, 2.84, t);
  const otherX = mix(447 + 5 * Math.sin(t * 4), 389, brace);
  const otherY = mix(367, 399, brace);
  const otherAngle = mix(-9, 47, brace);
  const otherElbowX = mix(sx + 32, sx - 80, brace);
  const otherElbowY = mix(sy + 21, 359, brace);
  const lift = smooth(1.49, 1.86, t);
  const pull = smooth(1.55, 1.99, t) * (1 - smooth(2.78, 4.25, t));
  const modelSwing = pull * 3.5 * Math.sin((t - 1.56) * 11);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" stroke-linecap="round" stroke-linejoin="round">
    ${defs}${attic}${wallTexture}${timberMarks}${floor}${underside}
    ${shelves}${group(glider, `transform="rotate(${modelSwing} 313 49)"`)}
    ${windowScene}${windowFixtures}${curtain(t)}${lightSpill}
    ${backCabinet}${rightStillLife}
    ${wind(t)}${motes(t)}
    ${torso(hx, hy, px, py, sx, sy)}
    ${face(t, hx, hy, tilt)}
    ${benchTop}${workbenchDetails}
    ${ellipse(481, 376, 63 + 24 * lift, 10, '#4e3e42', `opacity="${.28 * (1 - lift)}"`)}
    ${sleeve(sx - 24, sy + 8, otherElbowX, otherElbowY, otherX, otherY, otherAngle, true)}
    ${hand(otherX, otherY, otherAngle, .74, true)}
    ${loosePaper(t)}
    ${ribbon(anchor, [rx, ry], t)}
    ${pose(wx, wy, pitch, whale(fold, pitch))}
    ${sleeve(sx, sy, mix(ex, handX - 100, smooth(catchTime, 4.23, t)), mix(ey, handY + 36, smooth(catchTime, 4.23, t)), handX, handY, angle)}
    ${hand(handX, handY, angle, grip)}
    ${t >= catchTime ? pinchedTip(handX, handY, angle, t) : ''}
    ${path('M0 0H960V540H0Z', 'url(#vignette)', 'none', 0, 'opacity=".67"')}
  </svg>`;
}
