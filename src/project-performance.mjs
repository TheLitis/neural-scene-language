import { rational as q } from './rational.mjs';

const smooth = x => x * x * (3 - 2 * x);
export const baseEasings = Object.freeze({
  linear: x => x,
  smooth,
  in: x => x * x,
  out: x => x * (2 - x),
  hold: () => 0,
});
const easings = {
  ...baseEasings,
  overshoot: x => 1 + (1 - x) ** 2 * (2.5 * x - 1),
  anticipate: x => x * x * (2.5 * x - 1.5),
};

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

export function compileEasing(value, label, named = baseEasings) {
  if (!Array.isArray(value)) {
    assert(typeof value === 'string' && Object.hasOwn(named, value), `${label} has unknown easing ${value}`);
    return named[value];
  }
  assert(value.length >= 2, `${label} needs at least two spacing points`);
  let previous;
  const points = Array.from(value, (point, index) => {
    const here = `${label} spacing point ${index}`;
    assert(Array.isArray(point) && point.length === 2, `${here} must be [time, progress]`);
    const [time, progress] = point;
    assert([time, progress].every(value => Number.isFinite(value) && value >= 0 && value <= 1),
      `${here} must use finite values between zero and one`);
    assert(!previous || (time > previous[0] && progress >= previous[1]),
      `${here} needs increasing time and nondecreasing progress`);
    previous = [time, progress];
    return previous;
  });
  assert(points[0][0] === 0 && points[0][1] === 0 && points.at(-1)[0] === 1 && points.at(-1)[1] === 1,
    `${label} must start at [0, 0] and end at [1, 1]`);
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const next = points.findIndex(([time]) => time > x);
    const [start, before] = points[next - 1];
    const [end, after] = points[next];
    const weight = (x - start) / (end - start);
    return before + (after - before) * weight;
  };
}

function object(value, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  return value;
}

function list(value, label) {
  assert(Array.isArray(value), `${label} must be an array`);
  return value;
}

function number(value, label) {
  assert(Number.isFinite(value), `${label} must be a finite number`);
  return value;
}

function nonnegative(value, label) {
  assert(number(value, label) >= 0, `${label} must be nonnegative`);
  return value;
}

function compileSecondary(items, stamp, property, duration, label) {
  return list(items, label).map((item, index) => {
    const location = `${label}[${index}]`;
    const {
      channel, amplitude, period, phase = 0, start = 0, end = duration, fadeIn = 0, fadeOut = 0,
    } = object(item, location);
    assert(typeof channel === 'string', `${location}.channel must be a transform property`);
    property(channel, 0, location);
    nonnegative(amplitude, `${location}.amplitude`);
    assert(number(period, `${location}.period`) > 0, `${location}.period must be positive`);
    number(phase, `${location}.phase`);
    nonnegative(fadeIn, `${location}.fadeIn`);
    nonnegative(fadeOut, `${location}.fadeOut`);
    const first = stamp(start, `${location}.start`);
    const last = stamp(end, `${location}.end`);
    const from = q.toNumber(first);
    const until = q.toNumber(last);
    assert(until > from, `${location} end must follow start`);
    const span = q.sub(last, first);
    assert(q.cmp(q.from(fadeIn), span) <= 0 && q.cmp(q.from(fadeOut), span) <= 0,
      `${location} fades must fit within its interval`);
    return { channel, amplitude, period, phase: phase % 1, from, until, fadeIn, fadeOut };
  });
}

export function compilePerformance(spec, { stamp, property, duration, drawingChannels = new Map() }, label = 'Performance') {
  const { poses = {}, beats = [], delays = {}, secondary = [] } = object(spec, label);
  const end = q.from(duration);
  const library = new Map(Object.entries(object(poses, `${label}.poses`)).map(([name, pose]) => {
    const location = `${label}.poses.${name}`;
    assert(/^[A-Za-z_][\w-]*$/.test(name), `${location} must have an identifier`);
    const entries = Object.entries(object(pose, location));
    assert(entries.length > 0, `${location} needs a transform property or drawing`);
    for (const [channel, value] of entries) {
      const layer = drawingChannels.get(channel);
      if (channel.endsWith('.drawing')) {
        assert(layer, `${location} has unknown drawing channel ${channel}`);
        assert(typeof value === 'string', `${location} drawing ${channel} must name a drawing`);
        assert(layer.drawings.has(value), `${location} has unknown drawing ${value} for ${channel}`);
      } else property(channel, number(value, location), location);
    }
    return [name, entries];
  }));
  const channelDelays = new Map(Object.entries(object(delays, `${label}.delays`)).map(([channel, delay]) => {
    const location = `${label}.delays.${channel}`;
    if (!drawingChannels.has(channel)) property(channel, 0, location);
    return [channel, q.from(nonnegative(delay, location))];
  }));
  const channels = new Map();
  let previous;
  for (const [index, item] of list(beats, `${label}.beats`).entries()) {
    const location = `${label}.beats[${index}]`;
    const { at, pose, ease = 'smooth' } = object(item, location);
    const exact = stamp(at, `${location}.at`);
    assert(!previous || q.cmp(exact, previous) > 0, `${label} beats must increase after resolving events`);
    assert(library.has(pose), `${location} has unknown pose ${pose}`);
    const spacing = compileEasing(ease, location, easings);
    previous = exact;
    for (const [channel, value] of library.get(pose)) {
      const delayed = q.add(exact, channelDelays.get(channel) ?? q.zero);
      const layer = drawingChannels.get(channel);
      if (layer) {
        assert(q.cmp(delayed, end) <= 0, `${location} delayed drawing ${channel} is outside the episode`);
      }
      const time = q.toNumber(delayed);
      const timeline = channels.get(channel) ?? [];
      assert(Number.isFinite(time) && (!timeline.length || time > timeline.at(-1).time),
        `${location} time exceeds sampling precision for ${channel}`);
      const lastKey = timeline.at(-1);
      if (layer?.drawingInterpolation === 'morph' && lastKey && lastKey.value !== value && ease !== 'hold') {
        layer.prepareDrawingMorph(lastKey.value, value, `${location} (${lastKey.value} to ${value})`);
      }
      timeline.push({ time, value, ease: spacing });
      channels.set(channel, timeline);
    }
  }
  for (const channel of channelDelays.keys()) {
    assert(channels.has(channel), `${label} delay references ${channel}, which has no pose beats`);
  }
  const oscillations = compileSecondary(secondary, stamp, property, duration, `${label}.secondary`);

  function at(time) {
    const pose = {};
    const drawings = [];
    for (const [channel, timeline] of channels) {
      if (time < timeline[0].time) continue;
      const next = timeline.findIndex(key => key.time > time);
      const layer = drawingChannels.get(channel);
      if (layer) {
        const from = timeline.at(next === -1 ? -1 : next - 1);
        const to = timeline[next];
        let selection = from.value;
        if (layer.drawingInterpolation === 'morph' && to && from.value !== to.value) {
          const weight = to.ease((time - from.time) / (to.time - from.time));
          if (weight >= 1) selection = to.value;
          else if (weight > 0) selection = { from: from.value, to: to.value, weight };
        }
        drawings.push([layer.id, selection]);
        continue;
      }
      if (next === -1) {
        pose[channel] = timeline.at(-1).value;
        continue;
      }
      const from = timeline[next - 1];
      const to = timeline[next];
      const weight = to.ease((time - from.time) / (to.time - from.time));
      let value = from.value === to.value ? from.value : from.value * (1 - weight) + to.value * weight;
      if (channel.split('.').at(-1) === 'opacity') value = Math.max(0, Math.min(1, value));
      pose[channel] = number(value, `${label} sampled ${channel}`);
    }
    const secondary = {};
    for (const { channel, amplitude, period, phase, from, until, fadeIn, fadeOut } of oscillations) {
      if (time < from || time > until) continue;
      const elapsed = time - from;
      const enter = fadeIn > 0 ? smooth(Math.min(1, elapsed / fadeIn)) : 1;
      const leave = fadeOut > 0 ? smooth(Math.min(1, (until - time) / fadeOut)) : 1;
      const cycles = (elapsed % period) / period + phase;
      const offset = amplitude * enter * leave * Math.sin(2 * Math.PI * cycles);
      secondary[channel] = number((secondary[channel] ?? 0) + offset, `${label} sampled secondary ${channel}`);
    }
    return drawings.length ? { pose, secondary, drawings: Object.fromEntries(drawings) } : { pose, secondary };
  }
  at.drawingLayers = new Set([...channels.keys()].filter(channel => drawingChannels.has(channel))
    .map(channel => drawingChannels.get(channel).id));
  return at;
}
