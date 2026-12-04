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
const orbit = (x, y, angle) => keeper.offsetPoint(point(225, 421), x - 225, y - 421, angle);

function arc(a, b, c, d, x) {
  return blend(blend(blend(a,b,x),blend(b,c,x),x), blend(blend(b,c,x),blend(c,d,x),x), x);
}

function bentElbow(shoulder, wrist) {
  const x = wrist.x - shoulder.x, y = wrist.y - shoulder.y;
  const distance = Math.hypot(x, y);
  // The sleeve hides the joints. Preserve its bend as perspective shortens the upper arm.
  const fold = Math.sqrt(Math.max(19 ** 2, 98 ** 2 - (distance * .515) ** 2));
  return point(shoulder.x + x*.515 - y/distance*fold, shoulder.y + y*.515 + x/distance*fold);
}

function blinkAt(t, center, width) {
  return ease(1 - clamp(Math.abs(t-center)/width));
}

function animate(t, { touch, open, release, reveal }, dx, dy) {
  const turn = step(t, touch*.40, touch*.65);
  const approach = phase(t, touch - Math.min(.69, touch*.49), touch);
  const reach = ease(approach);
  const haul = phase(t, touch, open);
  const pull = .72*ease(haul) + .28*ease(clamp((haul-.17)/.79));
  const relax = step(t, release, release+.49);
  const lookBack = step(t, reveal, reveal+.32);
  const smile = step(t, reveal+.26, reveal+.81);
  const effort = Math.sin(Math.PI * haul) * (1-relax);
  const extension = step(approach, .08, .95);
  const breath = Math.sin(2.35*t);
  const lean = (extension*(7+dx*.32) - pull*18)*(1-relax) + relax*3 + (1-extension+relax)*breath*.65;
  const drop = (extension*(-3+dy*.14) + pull*13 + effort*2.7)*(1-relax) + relax*4 + breath*.9;
  const bodyAngle = (extension*3.1 - pull*8.6 - effort*1.35)*(1-relax) + relax*1.2;
  const angle = bodyAngle * Math.PI / 180;
  const onBody = (x,y) => {
    const position = orbit(x,y,angle);
    return point(position.x+lean, position.y+drop);
  };
  const shoulder = onBody(254, 242);
  const handle = point(445 + dx - 29*pull, 151 + dy + 66*pull);
  const rest = onBody(325, 313);
  const released = phase(t, release, release+.67);
  let grip = handle;
  if (t < touch) {
    grip = arc(rest, point(rest.x+30, rest.y-21), point(handle.x-59, handle.y+32), handle,
      approach**2*(2.25-1.25*approach));
  } else if (t > release) {
    grip = arc(handle, point(handle.x+4, handle.y+49), point(rest.x+19, rest.y+33), rest,
      released*(1.9-.9*released));
  }
  const closure = Number(t >= touch && t <= release);
  const spread = .18 + .82 * (t > release ? 1-relax : reach);
  const palmAngle = lerp(-.34, -.11, extension)*(1-relax) + relax*(-.34) + pull*.14*(1-relax);
  const wrist = keeper.offsetPoint(grip,-15,6,palmAngle);
  const active = step(approach,0,.7) * (1-step(released,.3,1));
  const elbow = blend(onBody(271, 316), bentElbow(shoulder,wrist), active);
  const neck = onBody(280, 201);
  const liftHead = turn*(1-lookBack);
  const tilt = 8 - (16 - dy*.16)*liftHead + 12*liftHead*pull - 3.3*smile;
  const gaze = .82 - liftHead*(1.46-dy*.02) + liftHead*pull*.96 - smile*.10;
  const blink = Math.max(
    blinkAt(t, touch*.49, Math.min(.09, touch*.108)),
    blinkAt(t, reveal+.32, .105),
    blinkAt(t, 5.29, .095),
  );
  const strain = (.3 * extension + .66 * effort + .12 * pull) * (1-relax);
  return {
    grip, handle, shoulder, elbow, palmAngle, closure, spread, lean, drop, bodyAngle,
    headX: neck.x-280 + liftHead*1.2, headY: neck.y-201 - liftHead*2.7,
    tilt, gaze, blink, strain, smile, pull,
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
      touch <= 0 || open-touch < .6 || release-open < .23 || release > 4.9) {
    throw new Error('TIMING: invalid grip, pull, or release times');
  }
  if (![handleDx, handleDy].every(Number.isFinite) || Math.hypot(handleDx, handleDy) > 32) {
    throw new Error('REACH: handle offset exceeds 32 scene units');
  }
  const reveal = open + lightDelay;
  if (!Number.isFinite(lightDelay) || lightDelay < 0 || reveal >= release) {
    throw new Error('REVEAL: daylight must arrive between opening and release');
  }
  const events = Object.freeze({ touch, open, release, reveal });
  const frame = (t) => animate(t, events, handleDx, handleDy);
  return {
    events,
    observe(t) {
      const { grip, handle } = frame(t);
      return { grip, handle };
    },
    svg(t) {
      const pose = frame(t);
      const warm = step(t, reveal, reveal+.29);
      const lift = step(t, reveal+.26, reveal+1.24);
      const light = .72*step(pose.pull,.57,1) + .28*warm;
      const edge = lerp(85, 251, step(pose.pull,.56,1)) + 117*step(t,reveal,reveal+.25);
      const sway = Math.sin(t*5.2)*.6*(1-lift*.82);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="432" viewBox="0 0 768 432">
        <defs>${room.defs}${keeper.defs}</defs>
        ${room.room}${room.shutter(pose.pull, pose.handle, handleDx)}${room.bench}${room.sunlight(light, edge, t)}
        ${room.flower(warm, lift, sway)}
        ${keeper.body(pose)}${keeper.head(pose)}${keeper.scarf(pose)}${keeper.arm(pose)}
        ${keeper.hand(pose)}${room.brass(pose.handle)}${keeper.hand(pose, true)}
        ${breathCloud(t, Math.min(.23,touch*.14), Math.min(.59,touch*.38), pose)}
        ${breathCloud(t, reveal+.36, .66, pose)}
        ${room.foreground}${room.filmGrain}
      </svg>`;
    },
  };
}
