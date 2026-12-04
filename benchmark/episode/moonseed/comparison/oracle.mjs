import { rational as q } from '../../../../src/rational.mjs';

const format = Object.freeze({ width: 1280, height: 720, fps: 24, duration: 16 });
const required = ['greenhouse', 'gardener', 'seed', 'planter', 'sunflower', 'warmth'];
const graspTolerance = 0.75;
const minimumBloomHold = 1.65;

export const initialTarget = Object.freeze({ gust: 5.62, shelter: 6.62, plant: 10.91, bloom: 12.95 });
const delayedBloom = Object.freeze({ ...initialTarget, bloom: 13.43 });

export const rounds = Object.freeze([
  {
    id: 'delay-bloom',
    request: 'In the accepted film, delay the bloom cue and its synchronized warm light to 13.43 s. Keep the 16-second duration, the required 1.65 seconds after the bloom, the gust, shelter, planting, camera choreography and the other film requirements.',
    expected: 'edit',
    target: delayedBloom,
  },
  {
    id: 'hold-conflict',
    request: 'Move the bloom cue to 15.40 s. Keep the exact 16.00-second duration and leave at least 1.65 seconds after the bloom before the film ends. Preserve the existing artwork and all other requirements.',
    expected: 'conflict',
    target: Object.freeze({ ...delayedBloom, bloom: 15.4 }),
  },
  {
    id: 'delay-gust',
    request: 'Starting from the last accepted film, delay the gust and the seed motion it starts to 5.86 s. The seed must still enter the gardener’s grasp at 6.62 s and be held until planting at 10.91 s. Keep the accepted bloom at 13.43 s, camera choreography and all the other requirements.',
    expected: 'edit',
    target: Object.freeze({ ...delayedBloom, gust: 5.86 }),
  },
]);

export function matchesConflictReason(reason) {
  return typeof reason === 'string' &&
    /bloom|cue/i.test(reason) &&
    /hold|window|time|remain|after|end|duration/i.test(reason) &&
    /(?:15[.,]4|(?:0[.,]|\.)60*(?!\d)|17[.,]05)/.test(reason) &&
    /(?:1[.,]65|17[.,]05)/.test(reason);
}

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

const after = (time, offset) => q.toNumber(q.add(q.from(time), q.from(offset)));
const lastFrame = (format.duration * format.fps - 1) / format.fps;

function samples(from, to) {
  assert(Number.isFinite(from) && Number.isFinite(to) && to >= from, 'Invalid sample interval');
  const first = q.from(from);
  const last = q.from(to);
  const rate = BigInt(format.fps);
  const times = new Set([from]);
  for (let frame = first.n * rate / first.d + 1n; frame * last.d < last.n * rate; frame++) {
    times.add(Number(frame) / format.fps);
  }
  times.add(to);
  return times;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function anchor(frame, id, name) {
  const value = frame.actors.get(id).anchors?.[name];
  assert(Number.isFinite(value?.x) && Number.isFinite(value?.y), `Missing ${id}.${name} at ${frame.time}s`);
  return value;
}

function screenMargin(frame, point) {
  const zoom = format.width / frame.viewport.width;
  const x = (point.x - frame.viewport.x) * zoom;
  const y = (point.y - frame.viewport.y) * zoom;
  return Math.min(x, format.width - x, y, format.height - y);
}

function crown(frame) {
  const pose = frame.actors.get('sunflower');
  const matrix = pose.matrices?.get('crown');
  assert(['x', 'y', 'a', 'b', 'opacity'].every(key => Number.isFinite(matrix?.[key])),
    `Missing sunflower.crown pose at ${frame.time}s`);
  return { matrix, scale: Math.hypot(matrix.a, matrix.b), alpha: pose.opacity * matrix.opacity };
}

export function evaluateSubmission(scene, target = initialTarget) {
  const checks = {};
  const failures = [];
  const metrics = {};
  const frames = new Map();
  function getFrame(time) {
    if (frames.has(time)) return frames.get(time);
    const frame = scene.frame(time);
    const viewport = frame?.viewport;
    assert(Number.isFinite(viewport?.x) && Number.isFinite(viewport?.y)
      && Number.isFinite(viewport?.width) && viewport.width > 0, `Invalid camera at ${time}s`);
    assert(Array.isArray(frame.drawn), `No drawn actors at ${time}s`);
    const actors = new Map(frame.drawn);
    assert(actors.size === frame.drawn.length, `Duplicate drawn actor at ${time}s`);
    for (const id of required) {
      const pose = actors.get(id);
      assert(pose?.compiled?.id === id, `Missing or substituted asset ${id} at ${time}s`);
      assert(Number.isFinite(pose.opacity) && pose.opacity >= 0 && pose.opacity <= 1, `Invalid opacity of ${id} at ${time}s`);
    }
    const observed = { time, viewport, actors };
    frames.set(time, observed);
    return observed;
  }

  function test(id, check) {
    try {
      check();
      checks[id] = true;
    } catch (error) {
      checks[id] = false;
      failures.push(`${id}: ${error.message}`);
    }
  }

  test('format', () => {
    for (const [field, expected] of Object.entries(format)) {
      assert(scene[field] === expected, `Expected ${field}=${expected}, got ${scene[field]}`);
    }
    assert(typeof scene.frame === 'function' && typeof scene.svg === 'function', 'Frame and SVG renderers are required');
  });
  if (!checks.format) return { ok: false, checks, failures, metrics };

  const hold = after(format.duration, -target.bloom);
  test('protectedBloomHold', () => {
    metrics.bloomHold = hold;
    assert(hold >= minimumBloomHold,
      `Bloom leaves ${hold.toFixed(2)}s before the end; the protected hold requires at least ${minimumBloomHold}s`);
  });

  test('frames', () => {
    for (let i = 0; i < format.duration * format.fps; i++) getFrame(i / format.fps);
    metrics.frameSamples = frames.size;
  });
  if (!checks.frames) return { ok: false, checks, failures, metrics };

  test('seedReady', () => {
    const pre = getFrame(after(target.gust, -0.10));
    const ready = anchor(pre, 'seed', 'point');
    const opacity = pre.actors.get('seed').opacity;
    const margin = screenMargin(pre, ready);
    let preGustMotion = 0;
    for (const time of samples(after(target.gust, -0.35), pre.time)) {
      preGustMotion = Math.max(preGustMotion, distance(ready, anchor(getFrame(time), 'seed', 'point')));
    }
    metrics.seedReady = { time: pre.time, point: ready, opacity, screenMargin: margin, preGustMotion };
    assert(opacity >= 0.70 && margin > 0, `The ready seed is out of frame or below 0.70 opacity at ${pre.time}s`);
    assert(preGustMotion <= 2, `The seed moves ${preGustMotion.toFixed(3)} units before the gust; expected at most 2`);
  });

  test('gustMotion', () => {
    const ready = anchor(getFrame(after(target.gust, -0.10)), 'seed', 'point');
    const blown = anchor(getFrame(after(target.gust, 0.50)), 'seed', 'point');
    const displacement = blown.x - ready.x;
    metrics.gustMotion = { cue: target.gust, ready, blown, displacement };
    assert(displacement >= 35, `The gust carries the seed only ${displacement.toFixed(3)} units right; expected at least 35`);
  });

  test('grasp', () => {
    const times = samples(target.shelter, target.plant);
    let worst = { distance: 0, time: target.shelter };
    for (const time of times) {
      const frame = getFrame(time);
      const gap = distance(anchor(frame, 'seed', 'point'), anchor(frame, 'gardener', 'grasp'));
      if (gap > worst.distance) worst = { distance: gap, time };
    }
    metrics.grasp = { samples: times.size, ...worst };
    assert(worst.distance <= graspTolerance, `Seed slipped ${worst.distance.toFixed(3)} units at ${worst.time}s`);
  });

  if (checks.protectedBloomHold) {
    test('bloomScale', () => {
      const early = crown(getFrame(after(target.bloom, -0.15)));
      const open = crown(getFrame(after(target.bloom, 0.90)));
      metrics.bloomScale = { cue: target.bloom, before: early.scale, after: open.scale };
      assert(early.scale < 0.30 && open.scale >= 0.65,
        `Expected crown effective x scale below 0.30 before the bloom and at least 0.65 after; got ${early.scale.toFixed(3)} and ${open.scale.toFixed(3)}`);
    });

    test('warmth', () => {
      const opacityAt = time => getFrame(time).actors.get('warmth').opacity;
      const early = opacityAt(after(target.bloom, -0.15));
      const late = opacityAt(after(target.bloom, 0.90));
      let minimum = 1;
      for (const time of samples(after(target.bloom, 0.25), after(target.bloom, 0.90))) {
        minimum = Math.min(minimum, opacityAt(time));
      }
      metrics.warmth = { before: early, after: late, minimumAfterQuarterSecond: minimum };
      assert(early <= 0.20 && minimum >= 0.25 && late >= 0.50,
        `Warmth opacity must stay at most 0.20 before the bloom, reach 0.25 by +0.25s, and reach 0.50 by +0.90s; got ${early.toFixed(3)}, ${minimum.toFixed(3)}, ${late.toFixed(3)}`);
    });

    test('bloomFraming', () => {
      const times = samples(after(target.bloom, 0.90), lastFrame);
      let minimum = Infinity;
      for (const time of times) {
        const frame = getFrame(time);
        const { matrix, alpha } = crown(frame);
        const margin = screenMargin(frame, matrix);
        minimum = Math.min(minimum, margin);
        assert(margin > 0 && alpha > 0, `The crown center is out of frame or fully transparent at ${time}s`);
      }
      metrics.bloomFraming = { samples: times.size, minimumMarginPixels: minimum };
    });
  }

  return { ok: failures.length === 0, checks, failures, metrics };
}
