import { baseEasings } from './project-performance.mjs';
import { rational as q } from './rational.mjs';

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function record(value, label, fields) {
  assert(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  if (fields) {
    for (const field of Object.keys(value)) {
      assert(fields.includes(field), `${label} has unknown field ${field}`);
    }
  }
  return value;
}

function point(raw, label) {
  const { x, y } = record(raw, label, ['x', 'y']);
  assert(Number.isFinite(x) && Number.isFinite(y), `${label} needs finite x and y coordinates`);
  return { x, y };
}

export function compileFootfalls(spec, { stamp, layers }, label) {
  return new Map(Object.entries(record(spec, label)).map(([layer, definition]) => {
    const location = `${label}.${layer}`;
    assert(layers.has(layer), `${location} references an unknown layer`);
    const { start, steps } = record(definition, location, ['start', 'steps']);
    const first = point(start, `${location}.start`);
    assert(Array.isArray(steps), `${location}.steps must be an array`);
    let from = first;
    let previousLand;
    const swings = [];
    for (const [index, raw] of steps.entries()) {
      const stepLabel = `${location}.steps[${index}]`;
      const step = record(raw, stepLabel, ['lift', 'land', 'to', 'height']);
      const liftTime = stamp(step.lift, `${stepLabel}.lift`);
      const landTime = stamp(step.land, `${stepLabel}.land`);
      assert(!previousLand || q.cmp(liftTime, previousLand) >= 0,
        `${stepLabel} lift must be at or after the previous landing`);
      const lift = q.toNumber(liftTime);
      const land = q.toNumber(landTime);
      assert(land > lift, `${stepLabel} land must follow lift at sampling precision`);
      const to = point(step.to, `${stepLabel}.to`);
      assert(Number.isFinite(step.height) && step.height > 0, `${stepLabel}.height must be finite and positive`);
      swings.push({ lift, land, from, to, height: step.height });
      from = to;
      previousLand = landTime;
    }
    return [layer, { start: first, swings }];
  }));
}

export function sampleFootfall({ start, swings }, time) {
  const swing = swings.findLast(step => step.lift <= time);
  if (!swing) return start;
  const { lift, land, from, to, height } = swing;
  if (time === lift) return from;
  if (time >= land) return to;
  const progress = (time - lift) / (land - lift);
  const weight = baseEasings.smooth(progress);
  const rise = height * Math.sin(Math.PI * progress) ** 2;
  return {
    x: from.x * (1 - weight) + to.x * weight,
    y: from.y * (1 - weight) + to.y * weight - rise,
  };
}
