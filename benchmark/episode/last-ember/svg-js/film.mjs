const WIDTH = 1280;
const HEIGHT = 720;
const DURATION = 6;
const DROP = 0.5;
const AFTERMATH = 0.75;
const BRACE = 1.25;
const EARLIEST = 1.75;

const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a, b, x) => a + (b - a) * x;
const ease = x => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
const ramp = (t, a, b) => ease((t - a) / (b - a));
const point = (x, y) => ({ x, y });
const between = (a, b, u) => point(mix(a.x, b.x, u), mix(a.y, b.y, u));
const fixedBoot = point(662, 571);
const seat = point(810, 509);

function timing(t, release) {
  if (!Number.isFinite(release) || release < EARLIEST ||
      release > DURATION - DROP - AFTERMATH) {
    throw new RangeError(
      'Invalid release cue. Use 1.75 to 4.75 seconds to allow the brace, hesitation, 0.5-second drop and 0.75-second aftermath.'
    );
  }
  if (!Number.isFinite(t)) throw new RangeError('Frame time must be finite.');
  return Math.max(0, Math.min(DURATION, t));
}

function wind(t) {
  return Math.sin(t * 9.2 + 0.3) * .55 + Math.sin(t * 18.4 + 1.8) * .26
    + Math.sin(t * 3.9 - .8) * .19;
}

function choreography(time, release) {
  const t = timing(time, release);
  const air = wind(t);
  const dt = t - release;
  const landing = release + DROP;
  const sinceLand = t - landing;
  const step = ramp(t, .66, BRACE);
  const brace = ramp(t, .75, 1.48);
  const approach = clamp((t - BRACE) / (release - BRACE));
  const reach = ease(approach / .73);
  const hesitation = ease((approach - .72) / .12) *
    (1 - ease((approach - .87) / .13));
  const flinch = ramp(dt, 0, .13);
  const withdraw = ramp(dt, .19, .73);
  const relax = ramp(sinceLand, .13, .86);
  const breath = Math.sin(t * 5.2) * (1 - .6 * reach);
  const follow = ramp(dt, .03, .37) * (1 - relax);

  const boot = point(
    mix(611, fixedBoot.x, step),
    fixedBoot.y - Math.sin(Math.PI * step) * 25
  );
  const hip = point(556 + 31 * brace + 22 * reach - 27 * relax, 500 + 5 * brace - 8 * relax);
  const shoulder = point(hip.x + 2 + 25 * brace + 17 * reach - 25 * relax,
    hip.y - 78 + 7 * reach + breath * .8);
  const head = point(shoulder.x + 8 + 5 * reach, shoulder.y - 55 + 12 * follow - 8 * relax);
  const target = point(772, 359);
  const offered = point(
    mix(shoulder.x + 58, target.x, reach) - 13 * hesitation,
    mix(shoulder.y - 23, target.y, reach) + 10 * hesitation
  );
  const grasp = point(
    offered.x - 12 * flinch - 67 * withdraw,
    offered.y - 11 * flinch + 77 * withdraw
  );
  const shelter = 1 - ease((approach - .12) / .53);
  const guard = between(point(shoulder.x + 11, shoulder.y + 62),
    point(grasp.x + 6, grasp.y - 19), shelter);
  const flight = clamp(dt / DROP);
  const x = mix(target.x, seat.x, flight * (2 - flight));
  const y = mix(target.y, seat.y, .29 * flight + .71 * flight * flight);
  const ember = dt < 0 ? grasp : dt >= DROP ? seat : point(x, y);
  const heat = sinceLand <= 0 ? 0 : ramp(sinceLand, 0, .16) *
    (.82 + .18 * Math.exp(-sinceLand * 1.8) + .035 * Math.sin(sinceLand * 22));

  return { t, air, dt, sinceLand, boot, hip, shoulder, head, grasp, guard,
    ember, seat, heat, reach, follow, relax, shelter, withdraw, brace };
}

export function sample(t, release = 3.25) {
  const pose = choreography(t, release);
  return { grasp: pose.grasp, boot: pose.boot, ember: pose.ember, seat: { ...pose.seat } };
}

const f = value => Number(value.toFixed(2));
const xy = p => `${f(p.x)} ${f(p.y)}`;
const move = (p, angle = 0) => `translate(${xy(p)}) rotate(${f(angle)})`;
const path = (d, fill, stroke = 'none', width = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const line = (d, stroke, width = 1, extra = '') => path(d, 'none', stroke, width, extra);
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
const group = (body, extra = '') => `<g ${extra}>${body}</g>`;

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function skyline(seed, base, lo, hi, color, edge, windows) {
  const rand = randomSequence(seed);
  let result = '';
  for (let x = -26; x < WIDTH; ) {
    const w = 17 + rand() * 65;
    const y = base - mix(lo, hi, rand());
    const slope = 5 + rand() * 17;
    const chimney = rand() > .47;
    const cx = x + w * .68;
    result += path(`M${f(x)} ${f(base + 22)}V${f(y + 9)}L${f(x + w * .37)} ${f(y - slope)}
      ${f(x + w)} ${f(y + 5)}V${base + 22}Z`, color, edge, .8);
    if (chimney) {
      result += path(`M${f(cx)} ${f(y)}v-15h8v17M${f(cx - 2)} ${f(y - 15)}h12v-2h-12Z`, color, edge, .8);
    }
    for (let row = y + 20; row < base - 8; row += 13) {
      for (let col = x + 7; col < x + w - 5; col += 12) {
        const chance = rand();
        if (chance > .55) {
          const lit = windows && chance > .96;
          result += `<rect x="${f(col)}" y="${f(row)}" width="${lit ? 3 : 2}" height="${lit ? 5 : 6}"
            fill="${lit ? '#e6ae86' : edge}" opacity="${lit ? .69 : .48}"/>`;
        }
      }
    }
    x += w - 1;
  }
  return result;
}

function sky() {
  const rand = randomSequence(21);
  let freckles = '';
  for (let i = 0; i < 1450; i++) {
    const x = rand() * WIDTH;
    const y = rand() * HEIGHT;
    const r = .22 + rand() * .95;
    freckles += ellipse(x, y, r, r * .65, i % 3 ? '#f0d7b4' : '#151a39',
      `opacity="${f(.032 + rand() * .12)}"`);
  }
  return `<rect width="1280" height="720" fill="url(#sky)"/>
    <rect width="1280" height="555" fill="url(#horizon)"/>
    ${path('M0 166Q142 185 220 166T447 164Q592 186 682 167Q866 126 1028 146T1280 126V202Q1138 217 1045 201T833 202Q652 229 563 214T318 218Q148 242 0 202Z', '#8794b1', 'none', 0, 'opacity=".12"')}
    ${path('M0 284Q77 266 215 279T465 269Q582 249 728 275T1039 249Q1174 221 1280 253V287Q1170 271 1081 299T796 309Q673 283 540 310T293 312Q136 293 0 326Z', '#f0ae9d', 'none', 0, 'opacity=".15"')}
    ${line('M47 302q100-25 225-3m572-20q113 12 205-21m-939-91q84 11 151-7m763 2q136 17 201-5', '#dabbad', 1.1, 'opacity=".31"')}
    ${ellipse(1018, 118, 62, 62, 'url(#moonAura)')}
    ${path('M1025 95c-15 18-11 38 8 49-20 1-32-14-29-28 2-10 9-17 21-21Z', '#f4dfbb')}
    ${ellipse(946, 89, 1.4, 1.2, '#ddd8cb')}
    ${ellipse(1116, 116, 1.5, 1.15, '#e1cfc3')}
    ${ellipse(125, 98, 1.2, .95, '#d4cfc5')}
    ${ellipse(356, 122, 1, 1, '#e9cfc5')}
    ${skyline(1802, 492, 35, 136, '#656883', '#75758d', false)}
    ${path('M0 404Q170 418 317 401T595 410Q792 419 946 402T1280 413V526H0Z', 'url(#mist)')}
    ${skyline(151, 532, 35, 115, '#444a68', '#545a77', true)}
    ${line('M44 434Q275 471 426 426M940 445q152 36 340-8', '#77798a', .9, 'opacity=".75"')}
    ${freckles}`;
}

function rooftop() {
  const rand = randomSequence(72);
  let tiles = '';
  for (let row = 0; row < 7; row++) {
    const y = 581 + row * 26 + row * row * .8;
    for (let col = -2; col < 20; col++) {
      const x = 542 + (col - 7) * (84 + row * 9) + (row % 2) * 43;
      const w = 84 + row * 9;
      const dy = (820 - x) * .029;
      const n = rand() * 6;
      const d = `M${f(x)} ${f(y + dy)}q${f(w * .47)} ${f(-6 + n)} ${f(w)} -2
        l-13 ${26 + row}q${f(-w * .46)} 5 ${f(-w + 3)} 2Z`;
      tiles += path(d, row % 2 ? '#202638' : '#282d43', '#171d30', 1.4,
        `opacity="${f(.49 + rand() * .45)}"`);
      tiles += line(`M${f(x + 6)} ${f(y + dy + 4)}q${f(w * .48)} -2 ${f(w - 23)} -3`,
        '#797389', 1.1, 'opacity=".35"');
      for (let i = 0; i < 5; i++) {
        const u = rand() * (w - 17);
        const v = 7 + rand() * 17;
        tiles += line(`M${f(x + u)} ${f(y + dy + v)}l${f(3 + rand() * 19)} -1`, '#8a7f8e', .8,
          `opacity="${f(.1 + rand() * .19)}"`);
      }
    }
  }
  return `
    ${path('M0 546L167 471l126 59 82-6 69 37 472-1 178-49 186 65v144H0Z', '#22263d', '#161c30', 4)}
    ${path('M0 590L265 532l168 29 522-3 325 40v122H0Z', '#30354e')}
    ${group(tiles, 'clip-path="url(#roofClip)"')}
    ${path('M0 597l266-65 169 27 492-2 353 39v12l-357-38-488 2-169-26L0 610Z', '#363a50', '#1a1e31', 2)}
    ${line('M2 596l264-63 170 27 488-2 354 39', '#8c7c88', 2, 'opacity=".68"')}
    ${line('M448 566l82-2m156-1 72-1m122 1 36-2m25 5 78 8', '#bd9e9c', 1, 'opacity=".38"')}
    ${path('M111 567l3-95 79-2 14 74-23 11Z', '#2b3048', '#181f35', 3)}
    ${path('M184 477l10-6 13 73-23 11Z', '#191f33')}
    ${path('M102 477l1-15 92-8 9 10-1 13-84 6Z', '#363d56', '#1d243a', 3)}
    ${path('M115 458v-25l16-3 3 26m20-1v-35l19-2 4 35', '#313950', '#1b243b', 3)}
    ${line('M113 433l20-4m17-8 25-4m-69 49 83-8m-71 42 61-6m-61 23 62-6m-63 24 65-10m-43-28 1-16m21 33-1-16m-24 34v-17', '#70728a', 1.35, 'opacity=".64"')}
    ${path('M1114 576l-1-52 15-1 5 55m-34-51v-7l42-3 2 7Z', '#22283c', '#343b53', 2)}
    ${line('M1132 521q80 26 148-8', '#293146', 2)}
    ${path('M0 680Q69 652 122 639l76 81H0Zm1280-2-122-28-76 70h198Z', '#1d2236', 'none', 0, 'opacity=".67"')}`;
}

const backdrop = sky();
const roof = rooftop();

function gusts(t, near) {
  const rand = randomSequence(near ? 124 : 123);
  let art = '';
  for (let i = 0; i < (near ? 23 : 28); i++) {
    const span = 54 + rand() * 150;
    const x = 1410 - ((rand() * 1640 + t * (140 + rand() * 196)) % 1640);
    const y = (near ? 286 : 120) + rand() * (near ? 410 : 337);
    const a = near ? .22 : .16;
    art += line(`M${f(x)} ${f(y)}q${f(span * .39)} ${f(-span * .12)} ${f(span)} ${f(-span * .17)}`,
      near ? '#bac3cf' : '#d7c6c2', i % 5 === 0 ? 1.65 : .9,
      `opacity="${f(a * (.35 + .65 * (.5 + .5 * Math.sin(t * 5 + i))))}"`);
  }
  for (let i = 0; near && i < 13; i++) {
    const x = 1340 - ((rand() * 1480 + t * (136 + rand() * 121)) % 1480);
    const y = 249 + rand() * 365 + 9 * Math.sin(t * 6 + i);
    art += path('M-3 1q2-3 7-2L1 2Z', i % 4 ? '#bcb1ad' : '#d79476', 'none', 0,
      `transform="translate(${f(x)} ${f(y)}) rotate(${f(t * 160 + i * 55)})" opacity=".58"`);
  }
  return art;
}

const definitions = `
  <linearGradient id="sky" x2="0" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#243654"/><stop offset=".39" stop-color="#52627f"/>
    <stop offset=".7" stop-color="#9c8291"/><stop offset="1" stop-color="#525570"/>
  </linearGradient>
  <radialGradient id="horizon" cx=".59" cy=".76" rx=".79" r=".61">
    <stop stop-color="#edaa92" stop-opacity=".77"/><stop offset="1" stop-color="#d49aa0" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="mist" x2="0" y2="1">
    <stop stop-color="#ad91a2" stop-opacity=".04"/><stop offset=".74" stop-color="#ae91a0" stop-opacity=".56"/>
    <stop offset="1" stop-color="#ae91a0" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="moonAura"><stop stop-color="#ecd8af" stop-opacity=".24"/>
    <stop offset="1" stop-color="#f0d8bf" stop-opacity="0"/></radialGradient>
  <linearGradient id="wing" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#bcc8bc"/><stop offset=".52" stop-color="#798da0"/><stop offset="1" stop-color="#46566f"/>
  </linearGradient>
  <linearGradient id="fur" x1="0" y1="1" x2="1" y2=".15">
    <stop stop-color="#8f808e"/><stop offset=".58" stop-color="#d5b9aa"/><stop offset="1" stop-color="#f1d9b8"/>
  </linearGradient>
  <linearGradient id="coat" x1="0" y1="1" x2="1" y2="0">
    <stop stop-color="#292f46"/><stop offset="1" stop-color="#5a677b"/>
  </linearGradient>
  <linearGradient id="scarf" x1="0" y1="1" x2="1" y2="0">
    <stop stop-color="#7e445b"/><stop offset="1" stop-color="#cc7e72"/>
  </linearGradient>
  <radialGradient id="warm"><stop stop-color="#fff1b1" stop-opacity=".66"/>
    <stop offset=".29" stop-color="#ffc16c" stop-opacity=".52"/>
    <stop offset=".62" stop-color="#ef894b" stop-opacity=".18"/>
    <stop offset="1" stop-color="#e87949" stop-opacity="0"/></radialGradient>
  <radialGradient id="glass" cx=".54" cy=".78" r=".7">
    <stop stop-color="#fff1b1"/><stop offset=".45" stop-color="#f5b667"/>
    <stop offset="1" stop-color="#976353" stop-opacity=".35"/>
  </radialGradient>
  <linearGradient id="iron" x2="1" y2="0">
    <stop stop-color="#323348"/><stop offset=".43" stop-color="#86716c"/><stop offset="1" stop-color="#2b2c40"/>
  </linearGradient>
  <radialGradient id="edge"><stop offset=".55" stop-color="#151a32" stop-opacity="0"/>
    <stop offset="1" stop-color="#151a32" stop-opacity=".55"/></radialGradient>
  <clipPath id="roofClip"><path d="M0 605L266 541l167 24 491-1 356 39v117H0Z"/></clipPath>
  <clipPath id="pane"><path d="M777 454Q809 463 845 453l-11 70q-24 9-48 0Z"/></clipPath>`;

function limb(d) {
  return line(d, '#222537', 24) + line(d, '#4b5369', 18);
}

function legs(p) {
  const rear = point(523 + 21 * p.relax, 571);
  const knee = point(p.hip.x - 28, p.hip.y + 34);
  const frontKnee = point(mix(p.hip.x + 35, p.boot.x + 9, .53), p.hip.y + 28);
  const front = `M${xy(p.hip)}Q${xy(frontKnee)} ${xy(point(p.boot.x - 8, p.boot.y - 9))}`;
  return `
    ${ellipse(602, 573, 106, 9, '#161b2c', 'opacity=".58"')}
    ${line(`M${xy(p.hip)}Q${xy(knee)} ${xy(point(rear.x + 8, rear.y - 8))}`, '#24283e', 19)}
    ${path('M-16 0q1-6 11-8l9-10 11 5L10 0Q-1 3-16 0Z', '#303649', '#212637', 2.5,
      `transform="${move(rear)}"`)}
    ${limb(front)}
    ${line(`M${xy(point(frontKnee.x - 5, frontKnee.y + 5))}l9 5m-6 1 9 5`, '#8792a0', 1.1)}
    ${group(`
      ${path('M-19-9l7-10 12 4 5 5q16 2 21 8Q22 1 9 0l-28 0Z', '#363847', '#222536', 2.5)}
      ${line('M-15-6q14 1 33 0m-21-5 5 2m-9-5 5 3', '#849099', 1.15)}
      ${line('M-16 0L0 0 21-1', '#a28d81', 1.7)}
    `, `transform="${move(p.boot, -12 * Math.sin(Math.PI * ramp(p.t, .66, BRACE)))}"`)}
  `;
}

function wings(p) {
  const angle = p.air * (8 - p.relax * 4) + p.brace * 9 - p.relax * 15;
  return group(`
    ${path('M15 7C-19-44-78-63-112-39c-23 16 6 59 43 75-22 8-10 36 36 30C2 62 12 33 15 7Z',
      '#4f607a', '#2a3047', 3, 'transform="translate(-12 6) rotate(-17)"')}
    ${path('M15 8C-13-33-76-57-121-51l5 8-13 3 7 11-9 4c7 25 31 50 61 61-20 9-6 34 15 33 l-1 10 11-8 4 5C-3 67 11 35 15 8Z', 'url(#wing)', '#30364c', 3.2)}
    ${line('M3 9Q-53-33-121-43M3 12Q-52-15-118-22M3 16Q-47 20-91 45M1 22Q-27 56-46 67',
      '#4c6076', 1.45)}
    ${line('M-116-34C-84-30-63-19-52-10M-116-20q35 8 49 21m-19 41q24-2 48-15m-15 36q22-16 30-28',
      '#d0ccbd', 2, 'opacity=".72"')}
    ${path('M-100-11q13-15 33-2 12 9 7 20-8 11-26 3-15-7-14-21Z', '#d5b5a2', '#66748a', 2)}
    ${path('M-94-9q12-9 23 0 8 7 4 13-8 6-17 1-11-6-10-14Z', '#56647e')}
    ${path('M-88-9q5-2 9 3l-5 5-6-4Z', '#e5c7ac')}
    ${line('M-111-6l11 6m-7 1 11 6m-4 4 10 5m10 30 9-4m-7 12 14-8m-2 12 10-9m-64-83 8 3m-6-7 9 3',
      '#50627a', 1.2, 'opacity=".78"')}
  `, `transform="${move(point(p.shoulder.x - 13, p.shoulder.y + 18), angle)}"`);
}

function scarf(p) {
  const base = point(p.shoulder.x - 9, p.shoulder.y - 10);
  const lift = p.air * 23;
  return group(`
    ${path(`M13-2C-19-17-40-7-66 ${f(-19 + lift * .3)}S-109 ${f(-40 + lift)}
      -153 ${f(-23 + lift)}l13 7-11 10C-121 ${f(-9 + lift)}-95 ${f(-12 + lift * .5)}-73 ${f(-3 + lift * .35)}
      S-12 21 14 13Z`, 'url(#scarf)', '#59384c', 2.4)}
    ${line(`M-8 1Q-40 1-73 ${f(-12 + lift * .35)}T-140 ${f(-24 + lift)}`, '#e39a83', 1.6)}
    ${line(`M-140 ${f(-23 + lift)}l5 5-5 8m7-14 5 5-5 8`, '#d58a81', 1.2)}
  `, `transform="${move(base)}"`);
}

function torso(p) {
  const tilt = Math.atan2(p.shoulder.x - p.hip.x, p.hip.y - p.shoulder.y) * 180 / Math.PI;
  return group(`
    ${path('M-22 6Q-10-8 16-6 30 12 20 34l9 40-17 8-7-4-10 8q-18-1-32-10l11-35q-8-20 4-35Z',
      'url(#coat)', '#242a40', 3)}
    ${path('M-17 18q-6 39-12 54 15 10 27 7l7-14-5-42Z', '#37445c')}
    ${line('M12 19q-12 26-9 52m-30-2q14 8 25 7M-22 50l12-2-3 9-10 2',
      '#9c9b9f', 1.15, 'opacity=".78"')}
    ${ellipse(10, 38, 2.4, 2.6, '#bd9c7d')}
    ${ellipse(9, 53, 2.1, 2.4, '#a68d7e')}
    ${path('M-27-12q17-7 48-2l5 15-9 10-11-4-6 8-5-8-12 7-3-7-12 3 4-8-7-3Z',
      'url(#fur)', '#554b5d', 2.1)}
    ${line('M-25-3l4 4 6-3m11 1 3 5 9-3m7-3 3 4 4-3', '#f1d5b3', 1.25)}
    ${path('M-28-9q21 5 52-6l1 7Q5 4-27-1Z', 'url(#scarf)', '#684855', 1.6)}
  `, `transform="${move(p.shoulder, tilt)}"`);
}

function face(p) {
  const blink = Math.max(1 - clamp(Math.abs(p.t - .57) / .081),
    1 - clamp(Math.abs(p.sinceLand - .32) / .105),
    1 - clamp(Math.abs(p.sinceLand - 1.18) / .091));
  const eyeHeight = 10.4 * (1 - blink) * (1 - .35 * p.relax);
  const smile = p.relax;
  const bend = p.air * 11;
  return group(`
    ${line(`M-19-24Q-29-60 ${f(-55 - bend)} -74M6-27Q7-65 ${f(-13 - bend)} -88`, '#303247', 3)}
    ${line(`M-19-27Q-30-58 ${f(-55 - bend)} -74M6-29Q7-65 ${f(-13 - bend)} -88`, '#c4aa9d', 1.3)}
    ${path('M2 2Q-22-1-31-22Q-11-21 1-7Z', '#bca99f', '#3e3b50', 1.65,
      `transform="translate(${f(-47 - bend)} -64) rotate(-7)"`)}
    ${path('M1 2Q-19-1-21-26Q-1-21 1-6Z', '#d6baaa', '#494357', 1.65,
      `transform="translate(${f(-8 - bend)} -76) rotate(-10)"`)}
    ${line(`M${f(-50 - bend)}-66l-26-16m${f(64)} 4-16-21`, '#766478', 1)}
    ${path('M-31-17l-3-9 10 1 1-9 14 5 10-6 5 7 11-2 3 8q10 3 14 20l5 8-5 6 q-1 15-19 19l-7 6-6-5-12 4-3-7-13 1 2-7-9-2 2-8-7-4 4-8-4-8Z',
      'url(#fur)', '#443d50', 2.6)}
    ${line('M-25-14l8-5m-11 13 8-3m-7 12 7-3m-4 12 6-3m1 14 5-3m-1-37 8-3m7-1 6-1',
      '#ead2b7', 1.55, 'opacity=".77"')}
    ${path('M24-6q8-1 13 7l5 3-6 4-7-1Z', '#b18e85', '#6e5c67', 1.15)}
    ${line(`M3 ${f(-12 - 2 * smile)}q8 ${f(-7 - 2 * smile)} 19 -2`, '#66535e', 1.9)}
    ${eyeHeight > 1.25 ? `
      ${ellipse(15, -1, 9.2, eyeHeight, '#2b2838', 'transform="rotate(15 15 -1)"')}
      ${ellipse(18.5, -4 + 3 * p.follow, 2.55, Math.max(.85, eyeHeight * .3),
        p.heat > .2 ? '#ffe0a2' : '#f5e2c7')}
      ${ellipse(13, 3, 1, 1.05, '#ac8d91')}
    ` : line('M7-1q8 6 17-2', '#493b4e', 2.3)}
    ${line(`M21 15q6 ${f(1 + 8 * smile)} 13 ${f(2 - 7 * smile)}`, '#644551', 1.8)}
    ${ellipse(21, 10, 5, 2, '#d98e7a', 'opacity=".57"')}
    ${line('M29-20q6 7 7 16m1 14q-3 13-15 17', '#ffd198', 2.2, `opacity="${f(.82 * p.heat)}"`)}
  `, `transform="${move(p.head, -8 + p.reach * 12 + p.follow * 13 - p.relax * 10)}"`);
}

const handDrawings = {
  closed: `
    <path d="M-25 7q5-9 14-15l7-5q6-2 9 2 3 3-2 7l-4 3 5 2q6-2 8 3 2 6-7 8l-10 2q-10 2-20 0Z" fill="#806879" stroke="#382f47" stroke-width="2.3"/>
    <path d="M-18 6q10-2 13-7m-6 11q9 0 15-5" fill="none" stroke="#b99593" stroke-width="1.4"/>
    <path d="M-5-10q4-3 8-1M2 10l6-3" fill="none" stroke="#e1ae94" stroke-width="1.25"/> `,
  open: `
    <path d="M-25 7q7-11 14-14l0-12q0-5 4-5t4 6l0 10 5-19q2-4 6-3 4 2 1 9L6-8l10-14q3-4 6-1 2 3-2 9L12-3l7-4q5-2 7 1 1 3-4 7L9 10Q-3 19-25 14Z" fill="#957585" stroke="#3b3047" stroke-width="2.3"/>
    <path d="M-17 8q11-8 20-7m-7 9 10-6m-3-22 3-8m7 13 6-8" fill="none" stroke="#e0b0a1" stroke-width="1.5"/> `,
  relaxed: `
    <path d="M-25 7q9-12 18-14l7-8q4-4 7 0l-4 9 12-4q5-1 6 3l-7 8q-1 7-10 11l-11 4q-9 2-18-2Z" fill="#937183" stroke="#3b3047" stroke-width="2.3"/>
    <path d="M-11 9Q2 7 10 0M3-6l6-3" fill="none" stroke="#d7a093" stroke-width="1.4"/> `
};

function arms(p) {
  const a = p.shoulder;
  const g = p.grasp;
  const elbow = point(mix(a.x, g.x, .38) - 5, mix(a.y, g.y, .35) + 43 - 19 * p.reach);
  const wrist = point(g.x - 22, g.y + 9);
  const backElbow = point(a.x - 15 + 34 * p.shelter, a.y + 31 + 18 * p.relax);
  const backWrist = point(p.guard.x - 13, p.guard.y + 3);
  const forearm = `M${f(a.x + 9)} ${f(a.y + 9)}Q${xy(elbow)} ${f(elbow.x + 14)} ${f(elbow.y - 3)}
    Q${f(wrist.x - 15)} ${f(wrist.y + 6)} ${xy(wrist)}`;
  const hand = p.dt < 0 ? 'closed' : p.withdraw < .82 ? 'open' : 'relaxed';
  return `
    ${line(`M${f(a.x + 12)} ${f(a.y + 2)}Q${xy(backElbow)} ${xy(backWrist)}`, '#303449', 18)}
    ${line(`M${f(a.x + 12)} ${f(a.y + 2)}Q${xy(backElbow)} ${xy(backWrist)}`, '#6c6d80', 11)}
    ${group(handDrawings.closed, `transform="translate(${xy(p.guard)}) scale(.79) rotate(${f(-13 - 38 * p.shelter)})" opacity=".95"`)}
    ${limb(forearm)}
    ${line(`M${f(a.x + 11)} ${f(a.y + 3)}Q${f(elbow.x + 5)} ${f(elbow.y - 12)}
        ${f(elbow.x + 16)} ${f(elbow.y - 8)}L${f(wrist.x - 5)} ${f(wrist.y - 7)}`, '#8e8d9b', 1.5)}
    ${line(`M${f(wrist.x - 5)} ${f(wrist.y - 7)}l6 15m-10-13 5 14`, '#ada0a2', 1.7)}
    ${group(handDrawings[hand], `transform="${move(g)}" data-hand="${hand}"`)}
  `;
}

function lantern(p) {
  const h = p.heat;
  const glow = f(h);
  return `
    ${ellipse(811, 570, 91, 13, '#171b2d', 'opacity=".64"')}
    ${ellipse(811, 567, 164, 40, 'url(#warm)', `opacity="${glow}"`)}
    ${path('M785 543l-11 14-33 6v7l110 1 25-6-4-7-28-5-7-12Z', 'url(#iron)', '#242538', 3)}
    ${line('M744 563l105 1 22-4m-82-9 44 0', '#ad9182', 1.25, 'opacity=".72"')}
    ${path('M773 450q39-15 76 1l-11 77q-25 12-56 1Z', '#3b3e50', '#282c40', 3)}
    ${path('M777 454Q809 463 845 453l-11 70q-24 9-48 0Z', '#777489', 'none', 0, 'opacity=".57"')}
    ${path('M777 454Q809 463 845 453l-11 70q-24 9-48 0Z', 'url(#glass)', 'none', 0, `opacity="${glow}"`)}
    ${line('M788 465l7 49m7-46 4 50m29-55-6 34', '#e0cfba', 1.2, 'opacity=".38"')}
    ${ellipse(810, 511, 20, 6, '#342a39', 'opacity=".62"')}
    ${path('M793 510q18 5 34 0l-4 6q-15 5-27 0Z', 'url(#iron)', '#343042', 1.6)}
    ${group(`
      ${path(`M800 512q-3-8 9-19 8-9 5-${f(5 + p.air * 8 + 9)}
        13 17 7 31-4 6-11 4Z`, '#ffba67', 'none', 0, 'opacity=".85"')}
      ${path('M805 513q-3-7 7-16 6 11 2 16Z', '#fff0b0')}
    `, `opacity="${glow}" clip-path="url(#pane)"`)}
    ${path('M776 457l6 71m63-70-10 71m-27-66 1 67', 'none', '#3c3547', 4)}
    ${line('M778 460l7 62m58-63-9 63m-24-56 2 61', '#f4bd83', 1.45, `opacity="${f(.35 + .5 * h)}"`)}
    ${path('M777 522q36 10 63-1l4 10-8 12q-23 10-50-1l-10-10Z', 'url(#iron)', '#292a3c', 2.7)}
    ${line('M783 530q28 10 54 0m-42 9q13 4 27 1', '#c4a393', 1.5, `opacity="${f(.55 + .3 * h)}"`)}
    ${path('M771 448q34-15 80 0l1 7q-39 17-81 1Z', '#373447', '#2a2a3c', 2.5)}
    ${ellipse(811, 449, 38, 7, '#24283b', 'stroke="#99848c" stroke-width="1.7"')}
    ${path('M776 449q7 8 35 8 23-1 34-7-9 12-34 12-24-1-35-9Z', 'url(#iron)')}
    ${line('M783 452q30 10 55 0', '#ffe1a1', 1.55, `opacity="${f(.24 + .7 * h)}"`)}
    ${path('M846 449q17-13 27-35l9 6q-12 28-29 33Z', '#444054', '#28293e', 2.2)}
    ${path('M864 417q5-25 24-36l21 8q-6 15-25 30l-11 5Z', 'url(#iron)', '#29283c', 2.8)}
    ${ellipse(899, 385, 15, 5, '#666071', 'transform="rotate(20 899 385)" stroke="#29283c" stroke-width="2"')}
    ${line('M878 412q10-5 18-17m-23 15 3-7m11-22 7-7 11 5-2 6', '#a3969b', 1.4)}
  `;
}

function sparks(p) {
  const rand = randomSequence(7);
  let result = '';
  const landed = p.dt >= DROP;
  for (let i = 0; i < 11; i++) {
    const age = (p.t * (1.3 + rand() * 1.6) + rand()) % 1;
    const d = rand() * 32;
    const x = p.ember.x - age * (12 + d) + Math.sin(i + age * 5) * 4;
    const y = p.ember.y - age * (landed ? 99 + d : 24 + d);
    const life = Math.sin(Math.PI * age) * (landed ? p.heat * .78 : .8);
    if (landed && y > 447 && Math.abs(x - seat.x) > 24) continue;
    result += ellipse(x, y, .65 + rand() * 1.15, .55 + rand() * 1.1,
      i % 3 ? '#ffd58b' : '#f09261', `opacity="${f(life)}"`);
  }
  return result;
}

function liveEmber(p) {
  const flicker = Math.sin(p.t * 42) * .65;
  const size = 6 + flicker;
  return group(`
    ${ellipse(0, 0, 47, 42, 'url(#warm)', 'opacity=".92"')}
    ${path(`M${f(-size)} 2q-1-5 3-8 3-2 7-2 4 5 3 9-2 7-9 5Z`, '#ffaf62', '#ffe39e', 1.35)}
    ${path('M-3 3q-2-4 3-7 5 0 4 4-2 4-7 3Z', '#fff6c4')}
    ${line('M-4 1l2-4 3-1', '#fffbea', 1)}
  `, `transform="translate(${xy(p.ember)})"`);
}

export function renderFrame(t, release = 3.25) {
  const p = choreography(t, release);
  const h = p.heat;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <title>The Last Ember</title>
    <defs>${definitions}</defs>
    <g stroke-linecap="round" stroke-linejoin="round">
      ${backdrop}
      ${gusts(p.t, false)}
      ${roof}
      ${ellipse(810, 493, 242, 207, 'url(#warm)', `opacity="${f(h * .61)}"`)}
      ${legs(p)}
      ${scarf(p)}
      ${wings(p)}
      ${torso(p)}
      ${face(p)}
      ${arms(p)}
      ${lantern(p)}
      ${p.dt < DROP ? liveEmber(p) : ellipse(p.seat.x, p.seat.y, 3.8, 2.8, '#fff3bb')}
      ${sparks(p)}
      ${gusts(p.t, true)}
    </g>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#edge)"/>
  </svg>`;
}
