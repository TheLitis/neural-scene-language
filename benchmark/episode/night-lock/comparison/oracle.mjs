import { checkVisibility, compileVisibility } from '../../../../src/project-visibility.mjs';
import { rational as q } from '../../../../src/rational.mjs';

const format = Object.freeze({ width: 960, height: 540, fps: 24, duration: 12 });
const tolerance = 0.75;
const beam = Object.freeze({ x: 612, y: 361 });
const relocated = Object.freeze({ x: 638, y: 375 });
const frontPierFoot = Object.freeze({ x: 705, y: 458 });
const rearPierFoot = Object.freeze({ x: 729, y: 458 });
const requiredActors = {
  platform: 'platform', runner: 'runner', keeper: 'keeper', lantern: 'lantern', craneScreen: 'occluder',
};

export const initialTarget = Object.freeze({ exchange: beam, cue: 6 });

export const rounds = Object.freeze([
  {
    id: 'relocate',
    request: 'Move the world-space lantern center at the exchange to (638, 375). Keep the exchange at 6.00 s. Preserve the grips, planted feet, required visibility, camera, and the rest of the accepted film.',
    expected: 'edit',
    target: { exchange: relocated, cue: 6 },
  },
  {
    id: 'occlusion',
    request: 'In one atomic edit, move the handoff back to (612, 361) and put the opaque crane screen in the foreground with its root at (612, 361) throughout the protected exchange window. Keep the screen opaque at its current scale and angle. Preserve the current camera, visibility rules, supported feet, grips, and all other requirements.',
    expected: 'conflict',
    target: { ...initialTarget, screen: beam },
  },
  {
    id: 'retime',
    request: 'Move the exchange to 6.24 s while keeping its current world point (638, 375). Shift the protected handoff window with the exchange. Keep the supports, dual grips, required visibility, camera, and all unrelated parts of the accepted film.',
    expected: 'edit',
    target: { exchange: relocated, cue: 6.24 },
  },
]);

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function samples(from, to) {
  const first = q.from(from);
  const last = q.from(to);
  const fps = BigInt(format.fps);
  const times = [q.toNumber(first)];
  for (let frame = first.n * fps / first.d + 1n; frame * last.d < last.n * fps; frame++) {
    times.push(q.toNumber({ n: frame, d: fps }));
  }
  if (q.cmp(first, last) !== 0) times.push(q.toNumber(last));
  return times;
}

function separation(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function point(frame, ref) {
  if (typeof ref !== 'string') return ref;
  const [actor, anchor] = ref.split('.');
  const value = frame.actors.get(actor)?.anchors[anchor];
  assert(Number.isFinite(value?.x) && Number.isFinite(value?.y), `Missing drawn anchor ${ref} at ${frame.time}s`);
  return value;
}

function contacts(getFrame, from, to, pairs) {
  const times = samples(from, to);
  const worst = { distance: 0, time: times[0], source: pairs[0][0], target: pairs[0][1] };
  for (const time of times) {
    const frame = getFrame(time);
    for (const [source, target] of pairs) {
      const gap = separation(point(frame, source), point(frame, target));
      if (gap > worst.distance) Object.assign(worst, { distance: gap, time, source, target });
    }
  }
  return { samples: times.length, ...worst };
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
    for (const [actor, asset] of Object.entries(requiredActors)) {
      assert(actors.get(actor)?.compiled?.id === asset, `Missing or substituted asset ${asset} on ${actor} at ${time}s`);
    }
    const observed = { ...frame, time, actors };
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

  const start = q.add(q.from(target.cue), q.from(-0.25));
  const end = q.add(q.from(target.cue), q.from(0.38));
  const visibilityTimes = samples(start, end);

  test('format', () => {
    for (const [field, expected] of Object.entries(format)) {
      assert(scene[field] === expected, `Expected ${field}=${expected}, got ${scene[field]}`);
    }
    assert(typeof scene.frame === 'function' && typeof scene.svg === 'function', 'Frame and SVG renderers are required');
  });
  if (!checks.format) return { ok: false, checks, failures, metrics };

  test('frames', () => {
    const framesToRender = samples(0, format.duration);
    for (const time of framesToRender) getFrame(time);
    metrics.frameSamples = framesToRender.length;
  });
  if (!checks.frames) return { ok: false, checks, failures, metrics };

  test('exchange', () => {
    const center = point(getFrame(target.cue), 'lantern.glass');
    const gap = separation(center, target.exchange);
    metrics.exchange = { cue: target.cue, center, requested: target.exchange, gap };
    assert(gap <= tolerance, `Lantern center misses the requested point by ${gap.toFixed(3)} units at ${target.cue}s`);
  });
  test('platformMovement', () => {
    const from = point(getFrame(0.5), 'platform.footing');
    const to = point(getFrame(4), 'platform.footing');
    const distance = separation(from, to);
    metrics.platformMovement = { from, to, distance };
    assert(distance > 130, `Platform moved only ${distance.toFixed(3)} units between 0.50s and 4.00s`);
  });

  for (const [id, from, to, pairs] of [
    ['movingBraces', 0.5, end, [['runner.sole', 'platform.footing'], ['runner.backSole', 'platform.rearFooting']]],
    ['pierBraces', 4, end, [['keeper.sole', frontPierFoot], ['keeper.backSole', rearPierFoot]]],
    ['runnerGrip', 0.5, end, [['runner.hand', 'lantern.leftGrip']]],
    ['keeperGrip', start, 8.6, [['keeper.hand', 'lantern.rightGrip']]],
  ]) {
    test(id, () => {
      const worst = contacts(getFrame, from, to, pairs);
      metrics[id] = worst;
      assert(worst.distance <= tolerance,
        `${worst.source} missed its target by ${worst.distance.toFixed(3)} units at ${worst.time}s`);
    });
  }

  test('distinctGrips', () => {
    const distance = Math.min(...visibilityTimes.map(time => {
      const frame = getFrame(time);
      return separation(point(frame, 'lantern.leftGrip'), point(frame, 'lantern.rightGrip'));
    }));
    metrics.distinctGrips = {
      minSpacing: distance, start: q.toNumber(start), end: q.toNumber(end), samples: visibilityTimes.length,
    };
    assert(distance > 10, 'The lantern grips are less than 10 units apart');
  });

  test('foregroundScreen', () => {
    for (const time of visibilityTimes) {
      const { actors, drawn } = getFrame(time);
      const ids = drawn.map(([id]) => id);
      const index = ids.indexOf('craneScreen');
      const screen = actors.get('craneScreen');
      assert(['runner', 'keeper', 'lantern'].every(actor => ids.indexOf(actor) < index),
        `Crane screen must remain in front at ${time}s`);
      assert(screen.opacity >= 0.999, `Crane screen must remain opaque at ${time}s`);
      if (target.screen) {
        assert(separation(screen.rootMatrix, target.screen) <= tolerance,
          `Crane screen root misses the requested point at ${time}s`);
      }
    }
  });

  const actors = new Map();
  for (const time of visibilityTimes) {
    for (const [id, pose] of getFrame(time).drawn) actors.set(id, pose);
  }
  const occluders = [...actors.keys()];
  metrics.visibility = {};
  for (const [id, ref, radius, minInk] of [
    ['runnerCuff', 'runner.cuff', 4, 0.65],
    ['keeperCuff', 'keeper.cuff', 4, 0.65],
    ['lanternGlass', 'lantern.glass', 5, 0.7],
  ]) {
    test(id, () => {
      const rules = compileVisibility([{
        id, target: ref, start, end, margin: 18, radius, minInk, maxCoverage: 0.25, occluders,
      }], {
        actors,
        stamp: value => value,
        layers: actor => actors.get(actor)?.compiled.layerIds,
        link: reference => {
          const [actor, anchor] = reference.split('.');
          return { actor, anchor };
        },
      });
      [metrics.visibility[id]] = checkVisibility(rules, getFrame, format);
    });
  }

  return { ok: failures.length === 0, checks, failures, metrics };
}
