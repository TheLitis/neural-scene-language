const WIDTH = 960;
const HEIGHT = 540;
const DURATION = 24;
const FPS = 24;

export const DEFAULT_EVENTS = Object.freeze({ gullAlert: 9, keeperAlert: 11, catch: 15, release: 19 });

const SHOTS = {
  canal: 'Canal and spillway',
  quay: 'Courier at the quay',
  race: 'Boat on the current',
  gull: 'Gull on the pier',
  keeper: 'Keeper at the gate',
  catch: 'Catch at the spillway',
  carry: 'Across the footbridge',
  release: 'Release in the basin',
  still: 'Boat in the basin',
};

const reactionShot = (id, event, events) => ({
  id, event, start: events[event] - 0.58, end: events[event] + 0.74,
});

/** Fit the four cues to their shot slots. Reject changes that eliminate a beat. */
export function retime(patch, base = DEFAULT_EVENTS) {
  const events = { ...DEFAULT_EVENTS, ...base, ...patch };
  for (const [name, value] of Object.entries(events)) {
    if (!Object.hasOwn(DEFAULT_EVENTS, name) || !Number.isFinite(value)) {
      throw new RangeError(`Invalid event ${name}`);
    }
  }
  const catchStart = events.catch - 1.57;
  const reactions = [reactionShot('gull', 'gullAlert', events), reactionShot('keeper', 'keeperAlert', events)]
    .sort((a, b) => a.start - b.start);
  if (events.catch < 12.6 || events.release > 21.8 || events.release - events.catch < 2.85) {
    throw new RangeError('The catch, carry and release need a continuous passage between the two basins');
  }
  if (reactions[0].start < 7.12 || reactions[1].end > catchStart - 0.16 || reactions[0].end > reactions[1].start) {
    throw new RangeError('The distinct reaction shots must fit between the approach and the catch');
  }
  return Object.freeze(events);
}

function timeline(events) {
  const reactions = [reactionShot('gull', 'gullAlert', events), reactionShot('keeper', 'keeperAlert', events)]
    .sort((a, b) => a.start - b.start);
  return [
    { id: 'canal', start: 0, end: 4.12 },
    { id: 'quay', start: 4.12, end: 7.12 },
    { id: 'race', start: 7.12, end: reactions[0].start },
    reactions[0],
    { id: 'race', start: reactions[0].end, end: reactions[1].start },
    reactions[1],
    { id: 'race', start: reactions[1].end, end: events.catch - 1.57 },
    { id: 'catch', start: events.catch - 1.57, end: events.catch + 0.92, event: 'catch' },
    { id: 'carry', start: events.catch + 0.92, end: events.release - 1.18 },
    { id: 'release', start: events.release - 1.18, end: events.release + 1.3, event: 'release' },
    { id: 'still', start: events.release + 1.3, end: DURATION },
  ].filter((shot) => shot.end > shot.start);
}

export function metadata(events = DEFAULT_EVENTS) {
  const validated = retime(events);
  return {
    width: WIDTH, height: HEIGHT, duration: DURATION, fps: FPS, events: validated,
    cuts: timeline(validated).map((shot) => ({ ...shot, name: SHOTS[shot.id] })),
  };
}

const ink = '#142d33';
const seam = '#395453';
const light = '#f1d9a7';
const skin = '#cf9366';
const coat = '#be6836';
const coatLight = '#daa058';
const trousers = '#2c5553';
const white = '#d7dfcd';
const red = '#dc422e';
const tau = Math.PI * 2;
const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
const fraction = (n) => n - Math.floor(n);
const noise = (n) => fraction(Math.sin(n * 137.531 + 9.172) * 15731.74);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (n) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const timeBetween = (t, a, b) => clamp((t - a) / (b - a));
const n = (value) => Number(value.toFixed(2));
const path = (d, fill = 'none', stroke = 'none', width = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const group = (children, transform = '', extra = '') => `<g transform="${transform}" ${extra}>${children}</g>`;
const at = (children, x, y, s = 1, a = 0) => group(children, `translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(s)})`);

const fold = { x: -22, y: -7 };
const point = (x, y) => ({ x: n(x), y: n(y) });
const worldPoint = (pose, relative) => point(
  n(pose.x) + relative.x * n(pose.scale), n(pose.y) + relative.y * n(pose.scale),
);

function foldOffset(size, angle) {
  const a = n(angle) * Math.PI / 180;
  return {
    x: n(size) * (fold.x * Math.cos(a) - fold.y * Math.sin(a)),
    y: n(size) * (fold.x * Math.sin(a) + fold.y * Math.cos(a)),
  };
}

function hold(hx, hy, size, angle, handScale = 1) {
  const hand = point(n(hx) + 8 * n(handScale), n(hy) + 3 * n(handScale));
  const offset = foldOffset(size, angle);
  return { hand, x: n(hand.x - offset.x), y: n(hand.y - offset.y), size, angle };
}

function boatGrip(boat) {
  const offset = foldOffset(boat.size, boat.angle);
  return point(n(boat.x) + offset.x, n(boat.y) + offset.y);
}

const boatDrawing = ({ x, y, size, angle }) => paperBoat(x, y, size, angle);

const DEFS = `<defs>
  <linearGradient id="sky" x2="0.16" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#334c59"/><stop offset=".72" stop-color="#968e79"/><stop offset="1" stop-color="#d9aa77"/>
  </linearGradient>
  <linearGradient id="rough" x2=".18" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#274e52"/><stop offset=".52" stop-color="#457375"/><stop offset="1" stop-color="#142d38"/>
  </linearGradient>
  <linearGradient id="still" x2=".28" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#274849"/><stop offset=".36" stop-color="#59837a"/><stop offset=".74" stop-color="#385c59"/><stop offset="1" stop-color="#173842"/>
  </linearGradient>
  <linearGradient id="stone" x2=".1" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#7c8476"/><stop offset=".26" stop-color="#555f53"/><stop offset="1" stop-color="#273c3b"/>
  </linearGradient>
  <linearGradient id="glow" x2=".2" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#ffcd7d" stop-opacity=".39"/><stop offset=".74" stop-color="#ebc082" stop-opacity=".17"/><stop offset="1" stop-color="#d4b481" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="vignette" cx=".49" cy=".44" r=".69">
    <stop offset=".55" stop-color="#0c202a" stop-opacity="0"/><stop offset="1" stop-color="#0c202a" stop-opacity=".53"/>
  </radialGradient>
  <pattern id="paper" x="0" y="0" width="31" height="29" patternUnits="userSpaceOnUse">
    <path d="M4 3l2 1m10 5 1 1m-4 9 2-1m11 1 2-1m-8 9 2-1m-16-2 1-1m20-20 1 1" stroke="#e9d8a4" opacity=".15" stroke-width=".65"/>
    <path d="M7 10l2 1m11-7 1-1m-2 15 2 1m-4 6 1 1m-16-9 2 1m20 6 1 1" stroke="#071b26" opacity=".24" stroke-width=".6"/>
  </pattern>
</defs>`;

function paperBoat(x, y, scale, angle) {
  return at([
    path('M-34 -11 -15 -10 1 -31 17 -8 34 -12 23 10 -24 9Z', red, '#812b2b', 1.1),
    path('M-34 -11 -8 -5 1 -31 17 -8 3 2Z', '#ef7353'),
    path('M1 -31 17 -8 3 2Z', '#ae302b'),
    path('M-34 -11 3 2 34 -12 23 10 -24 9Z', '#d54830'),
    path('M-24 9 3 2 23 10 5 12Z', '#a42e2c'),
    path('M-34 -11 -7 -3 2 1 33 -11 M-15 -10 1 -30', 'none', '#ffc089', 1.25, 'opacity=".94"'),
    path('M8 3 25 -4 M11 5l7-1', 'none', '#f48765', .65),
  ].join(''), x, y, scale, angle);
}

function currents(time, amount = 100, floor = 68, speed = 180, scale = 1, seed = 0) {
  let marks = '';
  for (let i = 0; i < amount; i++) {
    const r = i * 6 + seed;
    const depth = noise(r + 2);
    const y = floor + depth * (555 - floor);
    const x = fraction(noise(r) + time * (speed / 1200) * (.49 + depth * .7 + noise(r + 3) * .22)) * 1290 - 165;
    const length = (12 + noise(r + 4) ** 2 * (112 + depth * 92)) * scale;
    const lift = scale * lerp(1, 15, depth) * (noise(r + 5) * 1.2 - .38);
    const tone = ['#9abbad', '#c2d0b2', '#75aaa6', '#1d3e48', '#274b55', '#95beb9'][i % 6];
    marks += path(`M${n(x)} ${n(y)}q${n(length * .39)} ${n(-lift)} ${n(length)} ${n(lift * .65)}q${n(-length * .32)} ${n(lift * .36 + .9)} ${n(-length)} ${n(-lift * .65)}z`,
      tone, 'none', 0, `opacity="${n(.13 + noise(r + 1) * .31)}"`);
  }
  return marks;
}

function wake(x, y, time, size, stationary = false) {
  let marks = '';
  for (let i = 0; i < 10; i++) {
    const phase = fraction(time * (stationary ? .47 : 1.34) + i * .121);
    const dx = (stationary ? -1 : -2.4) * size * phase;
    const dy = (noise(i * 83) - .5) * size * phase;
    marks += path(`M${n(x + dx - size * .2 * phase)} ${n(y + dy)}q${n(size * .20)} ${n(-phase * 9)} ${n(size * .53)} ${n(-phase * 3)}`,
      'none', white, .7 + phase * .9, `opacity="${n((1 - phase) * .64)}"`);
  }
  return marks;
}

function ripple(x, y, age, size) {
  const p = clamp(age / 1.8);
  if (age < 0 || p >= 1) return '';
  return ellipse(x, y, 5 + p * size, 1 + p * size * .27, 'none',
    `stroke="#e5c989" stroke-width="1.3" opacity="${n((1 - p) * .84)}"`);
}

function spray(t, x, y, width, height, count, seed, drift = 1) {
  let particles = '';
  for (let i = 0; i < count; i++) {
    const r = i * 6 + seed;
    const p = fraction(noise(r) + t * (.45 + noise(r + 1) * .81));
    const rx = x + noise(r + 2) * width + drift * p * 37;
    const ry = y + noise(r + 3) * height - Math.sin(Math.PI * p) * (6 + noise(r + 4) ** 2 * height);
    particles += ellipse(rx, ry, (.4 + noise(r + 5) ** 2 * 4.8) * (1.1 + p), .56 + noise(r + 6),
      i % 4 ? '#b5caba' : '#f1dab0', `opacity="${n(Math.sin(Math.PI * p) * (.2 + noise(r + 5) * .59))}"`);
  }
  return particles;
}

function reflectedLight(t, x, y, width, height) {
  let shards = '';
  for (let i = 0; i < 76; i++) {
    const r = i * 9 + 119;
    const depth = noise(r);
    const sway = Math.sin(t * (1 + noise(r + 2)) + r);
    const px = x + (noise(r + 1) - .5) * width * (.55 + depth * .75) - depth * 92 + sway * 5;
    const py = y + depth * height;
    const w = 3 + noise(r + 3) ** 2 * (19 + depth * 24);
    shards += path(`M${n(px)} ${n(py)}q${n(w * .47)} ${n(sway * .76)} ${n(w)} ${n(sway)}q${n(-w * .57)} 2 ${n(-w)} ${n(-sway)}Z`,
      i % 3 ? '#e5c986' : '#f3e0ab', 'none', 0, `opacity="${n((1 - depth * .52) * (.19 + sway * .11 + noise(r + 4) * .27))}"`);
  }
  return shards;
}

function stonework(seed, x, y, w, h, courses = 5, opacity = .68) {
  const rise = h / courses;
  let marks = '';
  for (let row = 0; row < courses; row++) {
    const top = y + row * rise;
    const z = row * 17 + seed;
    marks += path(`M${x} ${n(top)}q${n(w * .47)} ${n((noise(z) - .5) * 10)} ${w} ${n(noise(z + 1) * 5 - 2)}`,
      'none', '#223b37', 1.45);
    const pace = rise * (2.12 - noise(z + 2) * .57);
    for (let column = 0; column * pace < w; column++) {
      const start = x + column * pace + noise(z + column * 2) * pace * .62;
      const run = Math.min(pace * (.52 + noise(z + column * 3) * .28), x + w - start);
      if (run <= 0) continue;
      marks += path(`M${n(start)} ${n(top + 1)}l${n(-3 + noise(z + column) * 6)} ${n(rise - 3)}m3 ${n(5 - rise)}l${n(run)} 1`,
        'none', column % 2 ? '#899281' : '#2c413b', .85);
      marks += path(`M${n(start + 3)} ${n(top + rise * .49)}h${n(run * .66)}m${n(-run * .27)} 4h${n(run * .32)}`,
        'none', (column + row) % 3 ? '#667b6a' : '#ad9c78', 1.15, 'opacity=".51"');
    }
  }
  return group(marks, '', `opacity="${opacity}"`);
}

function reeds(seed, x, y, width, height, count, time, color = '#263d39') {
  let marks = '';
  for (let i = 0; i < count; i++) {
    const r = i * 3 + seed;
    const px = x + noise(r) * width;
    const py = y + (noise(r + 1) - .5) * height * .38;
    const tall = height * (.21 + noise(r + 2) * .79);
    const lean = (noise(r + 3) - .32) * tall + Math.sin(time * 2.7 + i) * 6;
    marks += path(`M${n(px - 1)} ${n(py)}q${n(lean * .2)} ${n(-tall * .76)} ${n(lean)} ${n(-tall)}q${n(-lean * .66)} ${n(tall * .44)} ${n(3 - lean)} ${n(tall)}Z`, color);
  }
  return marks;
}

function floodgate(x, y, scale, time) {
  let falling = '';
  for (let i = 0; i < 31; i++) {
    const px = i * 7.1 + noise(i * 7) * 3;
    const py = fraction(noise(i * 11) + time * (.75 + noise(i * 13))) * 138;
    falling += path(`M${n(px)} ${n(py)}q${n(i * .15)} 19 ${n(i * .15 + 5)} ${n(33 + noise(i * 3) * 28)}`,
      'none', i % 2 ? '#b5c8b7' : '#5c9b9b', .55 + noise(i * 5) * 1.9, 'opacity=".45"');
  }
  let foam = '';
  for (let i = 0; i < 25; i++) {
    const phase = fraction(time * .82 + i * .19);
    foam += ellipse(10 + noise(i * 11) * 226 + phase * 25, 129 + noise(i * 5) * 30 + phase * 12,
      1 + phase * 15, .55 + noise(i * 13) * 2.1, white, `opacity="${n(.53 * (1 - phase))}"`);
  }
  return at([
    path('M-17 2 206 -10 229 140 10 151Z', '#3f797c'),
    path('M-8 0 202 -7 232 130Q180 152 6 146Z', '#568e88'),
    path('M-10 3 205 -8 211 9 -5 20Z', '#c4d2b4'),
    path('M16 20 40 14 64 147 32 148Z M130 5 146 5 175 143 154 144Z', '#a7bba6', 'none', 0, 'opacity=".58"'),
    falling, foam, spray(time, -4, 117, 244, 36, 38, 51),
    path('M-22 -15 -3 -20 11 151 -13 159 -25 127Z M194 -20 217 -27 243 135 225 145 214 126Z', '#45534b', ink, 2),
    path('M-22 -15 -3 -20 8 -3 -18 4Z M194 -20 217 -27 229 -9 206 -2Z', '#a9a58b'),
  ].join(''), x, y, scale, 0);
}

function quayRail(x, y, s, count, span, slope = 0) {
  let fence = path(`M0 -63 ${span} ${-63 + span * slope} M0 -34 ${span} ${-34 + span * slope}`,
    'none', '#293f3c', 5);
  fence += path(`M0 -65 ${span} ${-65 + span * slope}`, 'none', '#8e8d71', 1.3);
  for (let i = 0; i < count; i++) {
    const dx = i * span / (count - 1);
    const dy = dx * slope;
    fence += path(`M${n(dx - 3)} ${n(dy)}v-71h6v71Z`, '#38514c');
    fence += ellipse(dx, dy - 72, 4.2, 3.8, '#b49161');
  }
  return at(fence, x, y, s);
}

function skyline() {
  return [
    rect(0, 0, 960, 540, 'url(#sky)'),
    path('M0 32Q93 41 152 33T325 32q67 0 124-17t174 4q76 1 98-8t239-8v39q-91-5-134 9t-139 1-239 9Q316 77 218 75T0 95Z', '#62777b', 'none', 0, 'opacity=".38"'),
    path('M-16 97q118 19 186 7t140-4q52 0 130-19 35-6 79 1t110 1q83-11 149 3 58 16 195-6v15q-110 39-190 24-89-17-174 0t-160-2q-44-13-123-1T-16 122Z', '#d2b292', 'none', 0, 'opacity=".37"'),
    path('M0 104Q126 119 207 111l61-6m183-17q51 3 102-1m83 38q87-14 145-2t174-9', 'none', '#dfc6a2', 2, 'opacity=".38"'),
    path('M0 158 109 137 158 141 182 124 225 140 304 137 358 154 454 132 481 145 530 136 605 158 663 137 701 150 756 141 805 147 848 132 960 143V221H0Z', '#61716c'),
    path('M0 181 85 176 98 151 126 152 135 165 190 164 203 174 297 166 321 149 348 151 356 169 453 164 508 173 604 172 630 153 676 156 685 170 759 172 794 154 825 156 833 177 892 166 960 170V227H0Z', '#4b615c'),
    path('M29 180v-22l26-17 33 12v30Zm19-36v-14h7v13m76 30v-25l21-10 18 12v25m246-1v-26l22-12 26 10v27m-21-35v-12h6v15m233 26V144l29-21 25 17v21m-15-30v-13h6v16m13 14 17-11 22 11v17', '#58685f'),
    path('M50 158h3m12-2h3m83-3h3m285-1h4m271-4h3m11 1h3', 'none', '#c2a678', 3, 'opacity=".57"'),
  ].join('');
}

function canalOpening(t) {
  const p = timeBetween(t, 0, 4.12);
  const x = lerp(165, 531, p);
  const y = 379 + 38 * p + Math.sin(t * 5) * 3;
  return [
    skyline(),
    path('M0 214 960 174V540H0Z', 'url(#rough)'),
    currents(t, 145, 216, 152, 1.09, 108),
    path('M0 182 960 156V203L0 272Z', 'url(#stone)'),
    group(stonework(12, 0, 0, 960, 95, 4), 'translate(0 185) skewY(-4)'),
    path('M-7 168 961 144 961 160 0 191Z', '#a49f80'),
    path('M0 187 960 157 M0 258 960 198', 'none', '#b6a985', 1.45, 'opacity=".64"'),
    quayRail(0, 167, .73, 17, 1320, -.024),
    path('M735 195 960 184V452L874 404 798 362Z', '#51615a'),
    path('M739 204 960 197V408L867 362Z', '#343f3b'),
    floodgate(745, 220, 1.14, t),
    path('M729 182 960 165V202L736 231Z', '#9d977d', ink, 2),
    path('M745 180 784 119 936 106 960 131V168Z', '#455955'),
    path('M746 182 787 122 941 108 960 130 960 137 789 131Z', '#65766a'),
    path('M841 121v54l54-4v-54z', '#253d3b'),
    path('M850 125v45m25-47v45', 'none', '#b09868', 2, 'opacity=".75"'),
    path('M691 212 738 195 748 240 720 313 698 293Z', 'url(#stone)', ink, 2),
    path('M691 212 738 195 751 207 705 226Z', '#b5a485'),
    path('M724 316 753 325 808 419 798 464 741 393Z', '#193740', 'none', 0, 'opacity=".72"'),
    spray(t, 702, 372, 252, 37, 31, 612, .65),
    wake(x, y + 7, t, 68), paperBoat(x, y, 0.68 + p * .15, -3 + Math.sin(t * 7) * 8),
    path('M0 425 126 478 191 540H0Z', '#283a36'),
    path('M0 425 126 478 130 488 0 444Z', '#7b856d'),
    reeds(61, -22, 511, 156, 142, 31, t), reeds(347, 919, 569, 77, 118, 18, t),
  ].join('');
}

function courierHead(x, y, scale, angle) {
  return at([
    path('M-18 17 -21 38 6 45 14 22Z', '#a86d55', ink, 2.5),
    path('M-28 -15Q-27 -43 1 -42 30 -39 31 -15L27 -7 38 3 28 9 27 23 18 31 -8 25 -18 18 -24 4Z', skin, ink, 2.8),
    path('M17 -26Q31 -18 29 -6l9 9-10 6-1 13-9 7-5-3 6-16 3-8-4-10Z', '#efb77d'),
    path('M-26 8Q-37 -2 -32 -23q7-24 25-26l17 4q20 3 23 23l-15-5-5 5-7 1-2 12-10 4-5 17-11 0Z', '#222e32', ink, 2),
    path('M-29 -22q9-22 29-20m-16 24q3-15 17-23m4 14 16-1M-22 -3l5-12', 'none', '#4c4a43', 1.65),
    path('M-11 2q-9-8-12-1-2 9 7 11 5 0 5-4Z', '#ca8a66', '#8c594c', 1.1),
    path('M17 -8q6-4 12 0m-9 6 4 1m-3 18 6-2m-42-9q-4-5-4 0', 'none', '#694839', 1.5),
    ellipse(24, -2, 1.68, 2, ink),
  ].join(''), x, y, scale, angle);
}

function leg(hip, knee, foot, color, boots = true, width = 1) {
  const [hx, hy] = hip;
  const [kx, ky] = knee;
  const [fx, fy] = foot;
  const d = `M${n(hx)} ${n(hy)}Q${n(kx - 6)} ${n(ky - 18)} ${n(kx)} ${n(ky)}L${n(fx)} ${n(fy - 10)}`;
  return path(d, 'none', ink, 32 * width) + path(d, 'none', color, 26 * width) +
    path(`M${n(hx + 5)} ${n(hy - 7)}Q${n(kx + 10)} ${n(ky - 18)} ${n(kx + 5)} ${n(ky + 1)}L${n(fx + 6)} ${n(fy - 16)}`,
      'none', '#71907a', 1.2) + (boots ? at([
      path('M-15 -26 11 -24 13 -9 32 -6 33 3 -14 5 -20 0Z', '#273c3b', ink, 2),
      path('M-17 0Q2 2 31 -2 M14 -9l11 1', 'none', '#78806b', 1.45),
    ].join(''), fx, fy, width) : '');
}

function sleeve(sx, sy, ex, ey, hx, hy, width = 1) {
  const d = `M${n(sx)} ${n(sy)}Q${n(ex)} ${n(ey)} ${n(hx)} ${n(hy)}`;
  return path(d, 'none', ink, width * 29) + path(d, 'none', coat, width * 24) +
    path(`M${n(sx + 2)} ${n(sy - 8 * width)}Q${n(ex + 8)} ${n(ey - 7 * width)} ${n(hx + 1)} ${n(hy - 6 * width)}`,
      'none', coatLight, 1.8 * width);
}

function gripBack(hx, hy, s, opening) {
  return at(path(`M-11 -7q13-5 24 1l${n(9 + opening * 8)} ${n(3 - opening * 7)}-2 4-12 ${n(1 + opening * 6)} 1 5 -15 4 -8 -6Z`,
    skin, '#663d32', 1.6), hx, hy, s);
}

function gripFront(hx, hy, s, opening) {
  return at(path(`M4 1q8 ${n(-6 - opening * 4)} 17 ${n(-1 - opening * 6)}l-3 4-7 ${n(4 + opening * 3)}q-2 3-7 1`,
    skin, '#85503a', 1.25), hx, hy, s);
}

function jacket() {
  return [
    path('M-45 89Q-44 66-40 50L-42 5Q-39 -22-12 -26 14-29 31-6L35 25 21 59 29 88 16 103 -22 102Z', coat, ink, 3),
    path('M-33 91-25 50-30 6-21-19-3-21 7 3-4 37 2 73-3 101-26 100Z', '#ac613c'),
    path('M8-21q17 4 24 20l2 27-9 20-7-11 5-27z', coatLight),
    path('M-18 -26-4-29 16-25 26-18 18-12 9-19-9-17-23-18Z', '#e6ae6c', ink, 1.6),
    path('M15-13q5 31-1 46L7 55l5 37m-54-4q35 16 66 2m-49-33 24 3-3 14-19 0m-10-88-4 13', 'none', '#7e4c35', 1.8),
    path('M-32 -19Q-20 30 18 70', 'none', '#423d35', 6.2),
    path('M-33 -19Q-21 30 17 70', 'none', '#827053', 1.4),
    path('M-47 60q5-7 16-3l11 18-2 22-24 1-9-10z', '#565045', ink, 2),
    path('M-49 61l18-3 6 8-7 10-19 0m7 4 15-2', 'none', '#9b7a56', 1.5),
  ].join('');
}

function standingMotion(phase, boat, step) {
  const swing = Math.sin(phase);
  const bob = Math.cos(phase * 2) * 3 * step;
  const hx = boat ? 53 + Math.sin(phase) * 4 : 39 - swing * 27 * step;
  const hy = boat ? 63 + bob * .45 : 91 + swing * 4 * step;
  return {
    bob, hx, hy,
    footA: [swing * 35 * step - 12, 191 - Math.max(0, Math.cos(phase)) * 11 * step],
    footB: [-swing * 35 * step + 6, 193 - Math.max(0, -Math.cos(phase)) * 13 * step],
    heldBoat: boat ? hold(hx, hy, .68, 3 + swing * 3, .96) : null,
  };
}

function standingCourier(x, y, scale, phase, facingDown, boat, step = 1) {
  const { bob, hx, hy, footA, footB, heldBoat } = standingMotion(phase, boat, step);
  return at([
    ellipse(1, 196, 60, 9.4, '#243738', 'opacity=".43"'),
    leg([-14, 81 + bob], [footB[0] * .64 - 17, 134 + bob], footB, '#354b43', true, .86),
    leg([0, 83 + bob], [footA[0] * .51 + 14, 136 + bob], footA, trousers, true, .94),
    at(jacket(), 0, bob, 1, 5 * step),
    courierHead(2, bob - 44, .9, facingDown),
    sleeve(15, 5 + bob, 28 + (boat ? 5 : 0), 72, hx, hy, .91),
    gripBack(hx, hy, .96, boat ? 0 : .65),
    heldBoat ? boatDrawing(heldBoat) : '',
    gripFront(hx, hy, .96, boat ? 0 : .65),
  ].join(''), x, y, scale);
}

function crouchedCourier(x, y, scale, crouch, reach, boatState) {
  const z = ease(crouch);
  const r = ease(reach);
  const jx = 35 * z;
  const jy = 67 * z;
  const sx = jx + 14;
  const sy = jy + 5;
  const hx = boatState?.handX ?? (sx + 22 + r * 55);
  const hy = boatState?.handY ?? (sy + 79 + r * 21);
  const opening = boatState?.opening ?? .92;
  return at([
    ellipse(8, 201, 88, 12, '#203635', 'opacity=".46"'),
    leg([-11 + jx, 84 + jy * .79], [-30 - z * 35, 136 + z * 49], [-47 - z * 25, 194], '#334b44', true, .9),
    leg([5 + jx, 87 + jy * .75], [26 + z * 44, 131 + z * 4], [34 + z * 12, 195], trousers, true, 1.02),
    sleeve(jx - 7, jy + 17, jx - 31, jy + 51, jx + 41, jy + 62, .83),
    at(jacket(), jx, jy, 1, -3 - 25 * z),
    courierHead(jx + 23 * z, jy - 43 + 10 * z, .92, 12 + 19 * z),
    sleeve(sx, sy, sx + 20, sy + 58, hx, hy, 1.07),
    gripBack(hx, hy, 1, opening),
    boatState?.held ? boatDrawing(boatState.held) : '',
    gripFront(hx, hy, 1, opening),
  ].join(''), x, y, scale);
}

function quayShot(t) {
  const p = timeBetween(t, 4.12, 7.12);
  const walk = timeBetween(p, 0, .63);
  const bend = timeBetween(p, .63, 1);
  const x = lerp(220, 466, ease(walk));
  return [
    skyline(),
    path('M0 209 960 184 960 540H0Z', 'url(#rough)'),
    currents(t, 122, 200, 154, 1.2, 79),
    path('M0 182 960 157 960 210 0 265Z', '#526658'),
    group(stonework(19, 0, 0, 960, 64, 3), 'translate(0 185) skewY(-2.2)'),
    quayRail(0, 179, .48, 16, 2000, -.029),
    floodgate(856, 310, .73, t),
    path('M-49 390Q238 382 414 313L889 360 920 420 41 608Z', 'url(#stone)', ink, 2),
    path('M-32 376 196 362 418 301 903 346 917 369 723 377 314 452-22 483Z', '#8d8a6e', ink, 2),
    path('M-2 384 195 370 415 311 896 356 M-10 464q158-2 315-28l424-64', 'none', '#c1ad81', 2),
    path('M-12 451 235 405 409 328 486 304 M132 457 316 404 529 323 M424 424 582 364 653 324 M732 376 807 342 M12 415 496 395 716 361', 'none', '#555e4d', 1.75, 'opacity=".86"'),
    path('M-20 396 170 394 190 427 0 457Z M251 388 339 349 402 350 330 388Z M599 337 627 328 729 341 683 352Z', '#b4a07a', 'none', 0, 'opacity=".59"'),
    wake(443 + 305 * p, 292 + 41 * p, t, 58), paperBoat(443 + 305 * p, 285 + 41 * p, .57, 8 + Math.sin(t * 6) * 6),
    bend ? crouchedCourier(x, 208, .79, bend * .76, .2) : standingCourier(x, 208, .79, (t - 4.12) * 12, 5 + 13 * walk, false, 1 - ease(timeBetween(walk, .81, 1))),
    path('M0 456 50 444 59 540H0Z', '#35453b'),
    reeds(14, -25, 540, 97, 171, 33, t, '#1e3534'),
    reeds(111, 834, 562, 155, 110, 30, t, '#223c39'),
  ].join('');
}

function racingBoat(t, catchTime) {
  const p = timeBetween(t, 7.12, catchTime - 1.57);
  const x = lerp(204, 599, p);
  const y = 342 - p * 33 + Math.sin(t * 10) * 5;
  const lead = Math.sin(t * 4) * 7;
  return [
    rect(0, 0, 960, 540, 'url(#rough)'),
    currents(t, 161, 52, 261, 1.32, 219),
    path('M0 9 960 -22v91L783 84 684 75 331 157 0 159Z', 'url(#stone)', ink, 2),
    group(stonework(62, 0, 0, 960, 103, 4), 'translate(0 9) skewY(-4.2)'),
    path('M0 142 336 145 672 65 781 75 960 55v15L783 86 679 79 340 162 0 158Z', '#83978a'),
    path('M742 -12 824 -17 868 62 960 95V139L866 111 802 67Z', '#374c45', ink, 3),
    path('M738 -12 824 -17 873 64 960 89 960 109 860 81 817 73Z', '#9e9b7c'),
    floodgate(908, 139, .83, t),
    path(`M-30 ${n(317 + lead)}Q137 ${n(263 + lead)} 401 ${n(308 + lead)}T889 291L974 268 M-18 ${n(484 - lead)}Q196 441 425 459T974 423`, 'none', '#b2c7af', 6, 'opacity=".35"'),
    path(`M-35 ${n(326 + lead)}Q127 ${n(283 + lead)} 393 ${n(322 + lead)}T943 281 M-24 ${n(490 - lead)}Q220 446 437 472T978 431`, 'none', '#a1af9a', 1.25, 'opacity=".72"'),
    ellipse(x + 13, y + 11, 48, 7, '#2b5056', 'opacity=".7"'),
    wake(x - 5, y + 11, t, 81), paperBoat(x, y, 1.2 + p * .18, Math.sin(t * 7.1) * 12 - 2),
    path('M0 510 80 466 154 490 245 540H0Z M860 540 915 489 960 475V540Z', '#17353a'),
    path('M0 510 81 469 150 492', 'none', '#5a7770', 2, 'opacity=".56"'),
  ].join('');
}

function gullWing(lift, far = false) {
  const y = n(-6 - lift * 93);
  const x = n(-108 + lift * 35);
  const featherY = n(20 - lift * 72);
  const tip = far ? '#788879' : '#b4baac';
  return [
    path(`M-9-13Q-40-35 ${x} ${y}Q${n(x - 10)} ${n(y - 2)} ${n(x - 24)} ${n(y + 1)}Q${n(x - 19)} ${n(y + 15)} ${n(x - 8)} ${n(y + 21)}Q-54 ${featherY} -23 21L3 11Z`, far ? '#909e93' : '#dfe1c7', ink, 2.3),
    path(`M${n(x - 24)} ${n(y + 1)}q0 17 16 20l15 3-11-8 18 3-14-10 16 4-8-9z`, tip, ink, 1),
    path(`M-18-8Q-41-22 ${n(x + 23)} ${n(y + 14)} M-21 9Q-45 ${n(featherY - 5)} ${n(x + 15)} ${n(y + 23)}`, 'none', far ? '#526c63' : '#8a9b91', 1.35),
    path(`M-24 13Q-52 ${n(featherY + 1)} ${n(x + 20)} ${n(y + 25)} M-33 10l-12-5m-5-3-13-5`, 'none', far ? '#596e66' : '#f1ead0', 1.45),
  ].join('');
}

function gullShot(t, alert) {
  const beat = t - alert;
  const lift = ease(beat / .21) * (1 - .28 * ease((beat - .29) / .37));
  const head = ease((beat + .02) / .19);
  const x = 484;
  const y = 255 - 13 * lift;
  return [
    rect(0, 0, 960, 540, 'url(#rough)'),
    currents(t, 119, -15, 184, 1.65, 99),
    path('M-42 16 510-29 527 39 163 156-37 153Z', 'url(#stone)'),
    path('M-12 131 166 144 518 35 524 45 162 163-10 152Z', '#8b9b83'),
    floodgate(835, 31, 1.58, t),
    path('M265 344 599 304 689 351 657 540 243 540Z', 'url(#stone)', ink, 3),
    path('M265 344 601 302 690 349 594 392 247 395Z', '#a5a18a', ink, 2.2),
    path('M249 395 590 391 657 358 651 396 593 432 248 439Z', '#576e5c'),
    path('M249 403 592 400 654 368 M247 447l340-5 69-42 M244 486l343-7 71-43 M353 445v35m132-78v39m86 40v56', 'none', '#293f3d', 2),
    path('M299 352l62-1 39-12m112-17 62-4 33 15M274 385l52-9 52-1m155 9 41-6 28-12', 'none', '#dad0aa', 1.6, 'opacity=".7"'),
    path('M652 397 690 350 691 501 662 540 594 540 591 432Z', '#2a4b46', 'none', 0, 'opacity=".69"'),
    ellipse(x + 18, 351, 118 - lift * 15, 10, '#33493c', 'opacity=".39"'),
    at([
      group(gullWing(lift * .91, true), `translate(5 -4) rotate(${n(4 + lift * 19)}) scale(${n(1 - 1.82 * lift)} ${n(1 + .26 * lift)})`),
      path(`M-19 38-21 ${n(61 + lift * 9)}l-11 6 18-1m30-30-1 ${n(24 + lift * 9)} 17 2-19 4`, 'none', '#d2935e', 2.5),
      path('M-65 4-96 14-107 23-76 25-57 18Z', '#c4ceba', ink, 2),
      path('M-71 7q28-37 70-32 31 5 37 26-6 35-48 41-39 5-64-18Z', '#d5dac3', ink, 2.6),
      path('M-68 20q31 30 72 12 13-3 22-16-12 28-51 26-35-1-52-19Z', '#a9b9a7'),
      at(gullWing(lift), -2, -1, 1, -5 + lift * 19),
      at([
        path('M-16 5q-5-18 3-31 13-18 31-8 9 4 10 17l-2 25-9 10-21 1Z', '#e6e5cb', ink, 2.3),
        path('M-15 3q13 5 30 3L6 17-9 16Z', '#b3c2b0'),
        path('M25-17 52-11 60-7 32-2 23-5Z', '#d4a857', '#443d31', 1.5),
        path('M47-9 54-7l-6 2', 'none', '#b35d46', 1.6),
        ellipse(16, -18, 4.8, 5, '#a2794c'), ellipse(17.2, -18, 2.9, 3.25, '#243435'), ellipse(18, -19.2, .8, .85, white),
      ].join(''), 17 + 8 * head, -7 - 14 * head, 1, 8 - 19 * head),
    ].join(''), x, y, 1.46),
    reeds(109, 43, 560, 129, 128, 27, t),
  ].join('');
}

function keeperHead(turn) {
  const direction = 1 - 2 * turn;
  const rotation = Math.abs(direction);
  const ex = 21 * direction;
  const fx = 31 * direction;
  const billAngle = 13 * direction;
  const nose = (side) => Math.max(0, direction * side) ** 2 * 17;
  return [
    path(`M-48-66Q-52-88-29-102t57 1q26 12 23 38L48-51 ${n(46 + nose(1))} -37 ${n(44 + nose(1) * .28)} -30 44-17 31 1Q${n(fx)} 20 ${n(fx - 17)} 9L-32 1-44-11-48-22 ${n(-46 - nose(-1) * .3)} -28 ${n(-46 - nose(-1))} -36 -48-51Z`,
      '#bd8966', ink, 2.8),
    path(`M${n(fx - 11)}-59Q${n(fx + 4)}-57 ${n(fx + 9)}-45l${n(2 * direction)} 14-7 11 8 5-7 16Q${n(fx - 14)} 7 ${n(fx - 21)} -14l11-15Z`, '#d8a57a'),
    path('M-45-41q-9-5-11 4t10 14m94-18q8-5 10 5t-10 14', 'none', '#8d624d', 2.1, 'opacity=".62"'),
    path(`M${n(ex - 21 + rotation * 7)} -47q7-4 14-.2 M${n(ex + 6)} -47q7-3 13 0 M${n(fx - 14)}-16q9 3 19-1m${n(-9 - rotation * 3)}-10 3 2 6-2`, 'none', '#634d40', 1.65),
    ellipse(ex + 11, -41, 2.1, 2.15, ink),
    ellipse(ex - 13 + rotation * 6, -41, 2.1, 2.15, ink, `opacity="${n(1 - rotation * .71)}"`),
    path(`M-54-54q-7-8-4-25 4-26 35-33 39-10 63 17 15 16 12 35l-25-3-19-9-25 4-20 8Z`, '#40564e', ink, 2.5),
    path('M-51-80q42-19 100 8m-86-27 21-9 24 0 26 15m-38-11-10 31', 'none', '#7b8b72', 1.58),
    at(path(`M${n(-28 + fx * .4)}-71Q${n(fx)}-88 ${n(29 + fx * .5)}-70L${n(36 + fx + Math.max(direction, 0) * 9)} -58Q${n(fx + 14)}-48 ${n(fx - 20)}-53L${n(-35 + fx * .8)}-60Z`, '#354c48', ink, 2.4),
      0, 0, 1, billAngle * .18),
    path(`M${n(fx - 22)}-64q15-7 37-3`, 'none', '#9c9b79', 1.55),
  ].join('');
}

function keeperShot(t, alert) {
  const turn = ease((t - alert) / .34);
  const x = 591;
  const y = 257;
  return [
    rect(0, 0, 960, 540, '#555f51'),
    stonework(215, 0, -20, 960, 580, 9, .88),
    path('M-39 524V240Q-33 58 154 58q181 0 184 167v298Z', '#1e3738', '#788370', 11),
    path('M-25 520V234Q-12 77 156 77q155 0 161 164v282Z', 'url(#sky)'),
    path('M-27 259 314 172v350H-26Z', 'url(#rough)'),
    `<clipPath id="arch"><path d="M-25 520V234Q-12 77 156 77q155 0 161 164v282Z"/></clipPath>`,
    group(currents(t, 113, 231, 141, 1.25, 8), '', 'clip-path="url(#arch)"'),
    path('M-30 300 311 220v20L-28 321Z', '#a09b7e'),
    path('M-23 317 312 237v27l-339 85z', '#687568'),
    path('M378 0h44v540h-44Z M838 0h122v540H838Z', '#334941'),
    path('M377 0h7v540h-7Z M837 0h8v540h-8Z', '#aaa183'),
    path('M868 148V433h38V139Z', '#253c3b', '#a99666', 2),
    path('M875 157v270l24-4V151Z', '#5d6a53'),
    path('M887 120v154l48 16-1 9-53-5-3-176z', '#b26b4d', ink, 2.7),
    ellipse(868, 447, 49, 13, '#243e3c', 'opacity=".48"'),
    path('M888 391v37m-13-21h27', 'none', '#af9568', 2),
    at([
      path(`M-167 150Q-122 17 ${n(-62 - turn * 6)} 8L10 3Q66 27 84 77l42 90 8 61-287 36Z`, '#374840', ink, 3.8),
      path('M-161 172Q-103 40-67 29l33 12q-23 33-16 68l-29 88Z', '#5f6650'),
      path('M-94 32Q-55 13-41 22l13 27 30 2 14-35-36-16-43 9Z', '#78816a', ink, 2.8),
      path('M-29 49q3 48 36 118l-6 59 M-97 67q-20 24-37 61 m162-55 32 16 14 42-31 4z', 'none', '#829078', 2),
      path('M-80 22 -61 37 -47 23 -39 -21 4 -25 8 14 -14 47Z', '#a47359', ink, 2.7),
      at(keeperHead(turn), -28 - turn * 9, -9 - turn * 4, 1.1, -3 - turn * 7),
    ].join(''), x, y, 1.42),
    path('M-15 499 311 464 767 444 961 434V540H-15Z', '#293b35', ink, 3),
    path('M-15 497 319 462 767 442 960 433V448L764 458 319 478-15 513Z', '#8d896b'),
    path('M0 515 402 499 749 468 960 464', 'none', '#677760', 1.8),
  ].join('');
}

function catchMotion(t, time) {
  const before = timeBetween(t, time - 1.57, time);
  const after = ease((t - time) / .92);
  const hx = lerp(86, 113, ease(before)) - 51 * after;
  const hy = lerp(132, 198, ease(before)) - 107 * after;
  const pose = { x: 350 - 16 * after, y: 95 - 22 * after, scale: 1.48 };
  const held = hold(hx, hy, .736, 4 - 9 * after);
  const contactCenter = worldPoint({ x: 350, y: 95, scale: 1.48 }, hold(113, 198, .736, 4));
  const free = {
    x: lerp(253, contactCenter.x, before ** 1.52),
    y: lerp(434, contactCenter.y, before) + Math.sin(before * tau * 3) * 4,
    size: .736 * 1.48,
    angle: Math.sin(before * tau * 5) * 11 + 4,
  };
  return { ...pose, hx, hy, before, after, held, free };
}

function catchShot(t, time) {
  const motion = catchMotion(t, time);
  const { x, y, scale, hx, hy, before, after, held, free } = motion;
  const bx = worldPoint(motion, held).x;
  return [
    rect(0, 0, 960, 540, 'url(#rough)'),
    currents(t, 150, 70, 234, 1.59, 49),
    path('M0 78 960 10V103L0 181Z', 'url(#stone)'),
    path('M0 81 960 12 M0 148 960 89 M0 169 960 102', 'none', '#8c9481', 1.8),
    quayRail(0, 83, .91, 13, 1050, -.069),
    floodgate(805, 159, 1.31, t),
    spray(t, 778, 342, 177, 42, 33, 241, .79),
    path('M725 70 805 128 824 267 786 301 753 243Z', 'url(#stone)', ink, 3),
    path('M724 70 793 65 847 125 805 147 758 134Z', '#978f72', ink, 2),
    path('M0 223 160 227 493 294 594 342 554 377 422 389 374 421 0 447Z', 'url(#stone)', ink, 3),
    path('M0 218 162 218 493 286 594 335 548 353 420 363 363 394 0 419Z', '#8d886b', ink, 2),
    path('M0 231 164 226 489 293 582 337 549 347 419 357 358 385-10 413', 'none', '#c5b084', 1.8),
    path('M24 226 102 251 318 278 500 295 M332 280 269 329 282 361 358 385 M419 357 352 319 409 284 M0 394 195 352 211 330 390 315 532 321 M0 271l108 34 162 25m-104 54-22-20 27-61 8-71', 'none', '#566457', 2),
    path('M0 374l100-29 45 11-68 21z M425 313l60-8 32 17-68 10z m-210-16-30-22 23-14 65 17z', '#a79b77', 'none', 0, 'opacity=".66"'),
    t < time ? wake(free.x, free.y + 9, t, 86) + boatDrawing(free) :
      wake(bx, y + 206 * scale, t, 68 * (1 - after)) + ripple(bx, y + 209 * scale, t - time, 84),
    crouchedCourier(x, y, scale, .93 - .68 * after, .78, { handX: hx, handY: hy,
      opening: t < time ? 1 - before * .21 : 0, held: t >= time ? held : null }),
    reeds(41, -52, 551, 198, 180, 39, t, '#233733'),
    reeds(81, 848, 564, 158, 95, 23, t, '#17323a'),
  ].join('');
}

function carryMotion(t, start, end) {
  const p = timeBetween(t, start, end);
  const phase = (t - start) * 12.4;
  const step = .96;
  const facing = 11 - 7 * Math.sin(p * Math.PI);
  return { x: lerp(306, 702, p), y: lerp(145, 94, p), scale: 1.03, phase, facing, step };
}

function carryShot(t, start, end) {
  const courier = carryMotion(t, start, end);
  return [
    skyline(),
    path('M0 244 960 184V540H0Z', 'url(#rough)'),
    currents(t, 98, 225, 160, 1.44, 87),
    path('M0 183 960 164 960 239 0 283Z', 'url(#stone)'),
    group(stonework(38, 0, 0, 960, 100, 4), 'translate(0 181) skewY(-1.6)'),
    quayRail(0, 181, .66, 14, 1460, -.017),
    floodgate(192, 336, 1.04, t),
    path('M615 206 960 185V540H564L572 321Z', 'url(#still)'),
    group(currents(t, 78, 201, 5.2, .81, 73), '', 'clip-path="url(#basin-right)"'),
    `<clipPath id="basin-right"><path d="M615 206 960 185V540H564L572 321Z"/></clipPath>`,
    path('M631 224 937 191 883 316 634 356Z', 'url(#glow)'),
    path('M0 340 960 265V331L600 371 566 540H466L485 385 0 429Z', '#394f47', ink, 3),
    path('M0 334 960 253V279L577 324 542 350 0 399Z', '#a4a082', ink, 2),
    path('M0 343 960 261 M0 390 543 344 578 320 960 273', 'none', '#d1b785', 1.5),
    path('M13 336 48 386 M132 327 178 376 M271 309 291 365 M401 301 438 353 M562 287 591 319 M699 275 722 306 M824 264 854 288', 'none', '#686f59', 2.1),
    path('M485 357 549 349 570 337 551 475 579 540 497 540 479 476Z', '#465f53', ink, 2.5),
    path('M492 371 541 362 M486 405 538 393 M489 446 536 433 M494 480 546 462 M514 524 568 512', 'none', '#788a71', 1.45),
    standingCourier(courier.x, courier.y, courier.scale, courier.phase, courier.facing, true, courier.step),
    quayRail(0, 400, 1, 7, 552, -.087), quayRail(577, 321, .68, 5, 563, -.119),
    path('M0 495 141 456 299 540H0Z', '#243c37'),
    reeds(644, -29, 552, 179, 159, 47, t), reeds(744, 758, 557, 237, 110, 51, t),
  ].join('');
}

function basin(time, close = false) {
  const stoneHeight = close ? 182 : 224;
  return [
    rect(0, 0, 960, 540, 'url(#still)'),
    path(`M0 ${stoneHeight - 10} 960 ${stoneHeight - 76}V${stoneHeight - 37}L0 ${stoneHeight + 58}Z`, '#2e5251', 'none', 0, 'opacity=".57"'),
    path('M439 149 779 87 907 174 747 540 438 540 517 355Z', 'url(#glow)'),
    path('M529 108 738 78 795 145 643 480 542 525 575 365Z', 'url(#glow)', 'none', 0, 'opacity=".48"'),
    currents(time, 113, stoneHeight - 33, 5.1, 1.14, 380),
    reflectedLight(time, close ? 682 : 649, stoneHeight - 88, close ? 213 : 267, 300),
    path(`M0 0H960V${stoneHeight - 62}L0 ${stoneHeight}Z`, 'url(#stone)'),
    group(stonework(85, 0, 0, 960, stoneHeight + 14, 6), 'translate(0 8) skewY(-3.65)'),
    path(`M0 ${stoneHeight - 2} 960 ${stoneHeight - 64}v8L0 ${stoneHeight + 12}Z`, '#859682'),
    path('M0 0 960 0 960 28 0 73Z', '#313f3d'),
    path('M0 69 960 22v8L0 79Z', '#89896c'),
    path('M630 -16 794 -16 700 136 588 144 642 56Z', 'url(#glow)', 'none', 0, 'opacity=".83"'),
    reeds(319, -21, stoneHeight + 25, 239, 91, 41, time),
    reeds(337, 791, stoneHeight - 25, 201, 82, 43, time),
  ].join('');
}

function releaseMotion(t, time) {
  const approach = ease(timeBetween(t, time - 1.18, time));
  const retreat = ease((t - time) / 1.13);
  const hx = lerp(49, 129, approach) - retreat * 55;
  const hy = lerp(61, 190, approach) - retreat * 55;
  const pose = { x: 297 + 39 * approach - 20 * retreat, y: 113 + 15 * approach - 9 * retreat, scale: 1.47 };
  const held = hold(hx, hy, .742, 3);
  const contactCenter = worldPoint({ x: 336, y: 128, scale: 1.47 }, hold(129, 190, .742, 3));
  const free = {
    x: contactCenter.x + (t - time) * 37,
    y: contactCenter.y + (t - time) * 8,
    size: .742 * 1.47,
    angle: 3 + retreat * 4,
  };
  return { ...pose, hx, hy, approach, retreat, held, free, contactCenter };
}

function releaseShot(t, time) {
  const motion = releaseMotion(t, time);
  const { x, y, scale, hx, hy, approach, retreat, held, free, contactCenter } = motion;
  const shadow = worldPoint(motion, held);
  return [
    basin(t, true),
    path('M0 277 275 281 466 326 508 373 476 395 407 408 350 452 0 499Z', 'url(#stone)', ink, 2.6),
    path('M0 264 290 273 469 319 507 366 474 379 393 395 343 434 0 474Z', '#9c9775', ink, 2.2),
    path('M0 271 289 281 464 325 500 363 469 375 388 388 339 428 0 465', 'none', '#d0b988', 1.8),
    path('M-14 447 258 398 418 349 482 347 M0 388 127 359 154 300 162 274 M58 421 123 403 173 386 396 360 M144 416 222 424 260 400 280 340 273 274 M388 388l-39-55-5-42', 'none', '#666f58', 1.85),
    path('M68 328l79-23-14 52-66 16z M293 366l41-31 24 29-47 15z', '#c1a982', 'none', 0, 'opacity=".7"'),
    t >= time ? [
      wake(free.x, free.y + 9, t, 72, true),
      ripple(contactCenter.x, contactCenter.y + 7, t - time, 87),
      ripple(contactCenter.x, contactCenter.y + 7, t - time - .28, 54),
      boatDrawing(free),
    ].join('') : ellipse(shadow.x, shadow.y + 12, 41, 5, '#193f43', `opacity="${n(approach * .37)}"`),
    crouchedCourier(x, y, scale, approach * .96 - retreat * .17, approach,
      { handX: hx, handY: hy, opening: t < time ? .04 : .56 + retreat * .42, held: t < time ? held : null }),
    reeds(62, -17, 547, 169, 183, 41, t, '#203935'),
    reeds(319, 784, 567, 218, 112, 33, t, '#233c38'),
  ].join('');
}

function stillShot(t, releaseTime) {
  const p = timeBetween(t, releaseTime + 1.3, DURATION);
  const bx = lerp(522, 674, p);
  const by = lerp(399, 381, p) + Math.sin(t * 1.9) * 1.2;
  return [
    basin(t),
    path('M9 101 106 40 334 27 391 41 318 66 155 100Z', '#929477', 'none', 0, 'opacity=".48"'),
    path('M0 256 169 239 196 275 156 308 92 315 0 360Z', 'url(#stone)', ink, 2.2),
    path('M0 243 165 225 192 245 186 269 145 285 73 294 0 324Z', '#a9a07c', ink, 2.2),
    path('M0 256 161 233 181 245 M2 309l69-28 72-15 34-13', 'none', '#caaf81', 1.65),
    standingCourier(105 - 22 * p, 150 - 4 * p, .54, (t - releaseTime) * 5, 17, false, .17),
    wake(bx, by + 8, t, 78, true),
    ellipse(bx + 4, by + 13, 31, 4.4, '#173a40', 'opacity=".48"'),
    paperBoat(bx, by, .87 - p * .17, 2 + Math.sin(t * 2.4) * 1.75),
    reeds(429, -46, 578, 269, 158, 47, t, '#223a36'),
    reeds(831, 800, 562, 187, 143, 49, t, '#1d3636'),
  ].join('');
}

function visualTime(time, events) {
  if (!Number.isFinite(time)) throw new RangeError('Frame time must be finite');
  const t = clamp(time, 0, DURATION);
  const sceneEvents = retime(events);
  const shots = timeline(sceneEvents);
  const cut = shots.find((shot) => t >= shot.start && t < shot.end) ?? shots.at(-1);
  return { t, sceneEvents, cut };
}

/** Palm-contact point and the corresponding paper fold, as rendered in screen space. */
export function anchors(time, events = DEFAULT_EVENTS) {
  const { t, sceneEvents, cut } = visualTime(time, events);
  if (cut.id === 'catch') {
    const pose = catchMotion(t, sceneEvents.catch);
    return {
      hand: worldPoint(pose, pose.held.hand),
      grip: t < sceneEvents.catch ? boatGrip(pose.free) : worldPoint(pose, boatGrip(pose.held)),
    };
  }
  if (cut.id === 'carry') {
    const pose = carryMotion(t, cut.start, cut.end);
    const { heldBoat } = standingMotion(pose.phase, true, pose.step);
    return { hand: worldPoint(pose, heldBoat.hand), grip: worldPoint(pose, boatGrip(heldBoat)) };
  }
  if (cut.id === 'release') {
    const pose = releaseMotion(t, sceneEvents.release);
    return {
      hand: worldPoint(pose, pose.held.hand),
      grip: t < sceneEvents.release ? worldPoint(pose, boatGrip(pose.held)) : boatGrip(pose.free),
    };
  }
  return { hand: null, grip: null };
}

export function frame(time, events = DEFAULT_EVENTS) {
  const { t, sceneEvents, cut } = visualTime(time, events);
  const artists = {
    canal: () => canalOpening(t),
    quay: () => quayShot(t),
    race: () => racingBoat(t, sceneEvents.catch),
    gull: () => gullShot(t, sceneEvents.gullAlert),
    keeper: () => keeperShot(t, sceneEvents.keeperAlert),
    catch: () => catchShot(t, sceneEvents.catch),
    carry: () => carryShot(t, cut.start, cut.end),
    release: () => releaseShot(t, sceneEvents.release),
    still: () => stillShot(t, sceneEvents.release),
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${DEFS}${artists[cut.id]()}${rect(0, 0, WIDTH, HEIGHT, 'url(#paper)')}${rect(0, 0, WIDTH, HEIGHT, 'url(#vignette)')}</svg>`;
}
