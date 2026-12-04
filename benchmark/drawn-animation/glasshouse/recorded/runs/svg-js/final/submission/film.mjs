import * as room from './glasshouse.mjs';
import * as keeper from './keeper.mjs';

const defaults = { touch: 1.65, open: 3.05, release: 3.45, lightDelay: .14, handleDx: 0, handleDy: 0 };
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, x) => a + (b - a) * x;
const ease = (x) => x * x * (3 - 2 * x);
const phase = (t, from, to) => clamp((t - from) / (to - from));
const step = (t, from, to) => ease(phase(t, from, to));
const point = (x, y) => ({ x, y });
const blend = (a, b, x) => point(lerp(a.x, b.x, x), lerp(a.y, b.y, x));
const characterScale = .88;
const characterX = 7;
const characterY = -2;
const toScene = ({x,y}) => point(characterX + x*characterScale, characterY + y*characterScale);
const toCharacter = ({x,y}) => point((x-characterX)/characterScale, (y-characterY)/characterScale);

function compareTimes(a, b) {
  const difference = a-b;
  const rounding = Number.EPSILON * Math.max(Math.abs(a), Math.abs(b));
  return Math.abs(difference) <= rounding ? 0 : difference;
}

function arc(a, b, c, d, x) {
  return blend(blend(blend(a,b,x),blend(b,c,x),x), blend(blend(b,c,x),blend(c,d,x),x), x);
}

function bentElbow(shoulder, wrist) {
  const x = wrist.x - shoulder.x, y = wrist.y - shoulder.y;
  const distance = Math.hypot(x, y);
  const fold = Math.sqrt(Math.max(21 ** 2, 105 ** 2 - (distance * .515) ** 2));
  return point(shoulder.x + x*.515 - y/distance*fold, shoulder.y + y*.515 + x/distance*fold);
}

function blinkAt(t, center, width) {
  return ease(1 - clamp(Math.abs(t-center)/width));
}

function freeHandle(handle, elapsed) {
  const cableX = 452, cableY = 77.4;
  const x = handle.x+4-cableX, y = handle.y-15-cableY;
  const length = Math.hypot(x, y);
  const start = Math.atan2(x, y);
  const damping = 3.6, frequency = 7.7;
  const angle = start*Math.exp(-damping*elapsed) *
    (Math.cos(frequency*elapsed) + damping/frequency*Math.sin(frequency*elapsed));
  return point(cableX + length*Math.sin(angle)-4, cableY + length*Math.cos(angle)+15);
}

function animate(t, { touch, open, release, reveal }, dx, dy) {
  const notice = step(t, touch*.12, touch*.34);
  const turn = step(t, touch*.39, touch*.60);
  const approach = phase(t, touch - Math.min(.72, touch*.45), touch);
  const extension = step(approach, .08, .95);
  const haul = phase(t, touch, open);
  const pull = ease(phase(haul, .10, 1));
  const brace = step(haul, 0, .23);
  const unload = step(t, release, release+.38);
  const settle = step(t, release+.18, release+.69);
  const lookBack = step(t, reveal+.06, reveal+.33);
  const smile = step(t, reveal+.28, reveal+.88);
  const effort = brace*(1-.59*step(haul,.58,1))*(1-unload)*(1-.8*lookBack);
  const shift = step(haul, .06, .94);
  const rebound = Math.sin(Math.PI*phase(t, release, release+.53));
  const breath = Math.sin(2.6*t);
  const lean = (extension*(24+dx*.30) - shift*47)*(1-unload) + settle*8 + rebound*2;
  const drop = -13 + (extension*(-6+dy*.12) + brace*7 + shift*35)*(1-unload) + settle*5 - rebound*5;
  const bodyAngle = (extension*9 - brace*2 - shift*15)*(1-unload) + settle*3;
  const angle = bodyAngle * Math.PI / 180;
  const onBody = (x,y) => {
    const position = keeper.offsetPoint(point(235, 350), x-235, y-350, angle);
    return point(position.x+lean, position.y+drop);
  };
  const shoulder = onBody(252, 240);
  const loadedHandle = point(434 - 39*pull, 145 + 73*pull);
  const hung = t > release ? freeHandle(loadedHandle, t-release) : loadedHandle;
  const handle = point(hung.x+dx, hung.y+dy);
  const localHandle = toCharacter(point(loadedHandle.x+dx, loadedHandle.y+dy));
  const rest = onBody(295 + settle*8, 320 + settle*7 + breath);
  const released = phase(t, release, release+.67);
  let grip = localHandle;
  if (t < touch) {
    grip = arc(rest, point(rest.x+64, rest.y-9), point(localHandle.x-37, localHandle.y+44), localHandle,
      ease(approach));
  } else if (t > release) {
    grip = arc(localHandle, point(localHandle.x-4, localHandle.y+51), point(rest.x+44, rest.y+38), rest,
      released*(2-released));
  }
  const closure = Number(t >= touch && t <= release);
  const curl = t < touch ? step(approach,.78,1)*.86 : 1-step(released,0,.24);
  const spread = .12 + .88 * (t > release ? 1-step(released,.31,1) : step(approach,.28,.7));
  const palmAngle = lerp(-.65, -.19, extension)*(1-unload) - unload*.51 + pull*.22*(1-unload);
  const wrist = keeper.offsetPoint(grip,-15,6,palmAngle);
  const active = step(approach,0,.77) * (1-step(released,.25,1));
  const elbow = blend(onBody(246, 309), bentElbow(shoulder,wrist), active);
  const neck = onBody(280, 201);
  const liftHead = turn*(1-lookBack);
  const tilt = lerp(1,13,notice) - (24 - dy*.20)*liftHead + 17*liftHead*pull + 4*effort - 7*smile + breath*.45;
  const gaze = lerp(.03,.94,notice) - liftHead*(1.9-dy*.022) + liftHead*pull*1.32 - smile*.26;
  const blink = Math.max(
    blinkAt(t, touch*.45, Math.min(.09, touch*.10)),
    blinkAt(t, reveal+.36, .12),
    blinkAt(t, 5.66, .09)*(1-step(reveal,4.6,5.25)),
  );
  return {
    grip, handle, shoulder, elbow, palmAngle, closure, curl, spread, lean, drop, bodyAngle,
    hips: [onBody(207,345), onBody(267,347)],
    headX: neck.x-280 + liftHead*1.4, headY: neck.y-201 - liftHead*3 + effort*3,
    tilt, gaze, blink, strain: effort, worry: notice*(1-turn), smile, pull,
    reach: extension*(1-unload), load: shift*(1-unload), rebound,
  };
}

function breathCloud(t, start, duration, pose) {
  const life = phase(t, start, start+duration);
  if (life === 0 || life === 1) return '';
  const lip = keeper.offsetPoint(point(280+pose.headX, 201+pose.headY), 56, -11, pose.tilt*Math.PI/180);
  const fade = Math.sin(life*Math.PI)**1.35;
  return `<g transform="translate(${lip.x+8+life*30} ${lip.y+4-life*7}) scale(${.4+life*.86})" opacity="${fade*.28}">
    <path d="M-19 2Q-8-5 3-4Q8-9 20-5Q28-6 28-2Q33 4 24 6Q15 9 10 5Q-4 9-9 5Z" fill="url(#breath)"/>
    <path d="M-15 3Q-2-2 7 0T25-2M3 4q10 3 19-1" fill="none" stroke="#d3e2d5" stroke-width=".75" opacity=".58"/>
  </g>`;
}

export function createFilm(settings = {}) {
  const { touch, open, release, lightDelay, handleDx, handleDy } = { ...defaults, ...settings };
  if (![touch, open, release].every(Number.isFinite) ||
      touch <= 0 || compareTimes(open, touch+.6) < 0 ||
      compareTimes(release, open+.23) < 0 || release > 4.9) {
    throw new Error('TIMING: invalid grip, pull, or release times');
  }
  if (![handleDx, handleDy].every(Number.isFinite) || Math.hypot(handleDx, handleDy) > 32) {
    throw new Error('REACH: handle offset exceeds 32 scene units');
  }
  const reveal = open + lightDelay;
  if (!Number.isFinite(lightDelay) || lightDelay < 0 || compareTimes(reveal, release) >= 0) {
    throw new Error('REVEAL: daylight must arrive between opening and release');
  }
  const events = Object.freeze({ touch, open, release, reveal });
  const frame = (t) => animate(t, events, handleDx, handleDy);
  return {
    events,
    observe(t) {
      const { grip, handle } = frame(t);
      return { grip: toScene(grip), handle };
    },
    svg(t) {
      const pose = frame(t);
      const warm = step(t, reveal, reveal+.23);
      const lift = step(t, reveal+.29, reveal+1.12);
      const light = .58*step(pose.pull,.48,1) + .42*warm;
      const edge = lerp(85, 260, step(pose.pull,.49,1)) + 116*warm;
      const sway = Math.sin(t*5.2)*.6*(1-lift*.82);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="432" viewBox="0 0 768 432">
        <defs>${room.defs}${keeper.defs}</defs>
        ${room.room}${room.shutter(pose.pull, pose.handle, handleDx)}${room.bench}${room.sunlight(light, edge, t)}
        ${room.flower(warm, lift, sway)}
        <g transform="translate(${characterX} ${characterY}) scale(${characterScale})">
          ${keeper.legs(pose)}${keeper.body(pose)}${keeper.head(pose)}${keeper.scarf(pose)}${keeper.arm(pose)}
          ${keeper.hand(pose)}
          ${breathCloud(t, Math.min(.23,touch*.14), Math.min(.59,touch*.38), pose)}
          ${breathCloud(t, reveal+.41, .61, pose)}
        </g>
        ${room.brass(pose.handle)}
        <g transform="translate(${characterX} ${characterY}) scale(${characterScale})">${keeper.hand(pose, true)}</g>
        ${room.foreground}${room.filmGrain}
      </svg>`;
    },
  };
}
