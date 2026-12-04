import { baseEasings } from './project-performance.mjs';
import { rational as q } from './rational.mjs';

const keyFields = new Set(['at', 'drawing', 'interpolation', 'ease']);

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function record(value, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  return value;
}

export function compileExposures(spec, { stamp, layers, performanceLayers, duration }, label) {
  const byId = new Map(layers.map(layer => [layer.id, layer]));
  return new Map(Object.entries(record(spec, label)).map(([id, entries]) => {
    const location = `${label}.${id}`;
    const layer = byId.get(id);
    assert(layer, `${location} references an unknown layer`);
    assert(!performanceLayers?.has(id), `${location} cannot combine exposures and performance drawing keys`);
    assert(Array.isArray(entries) && entries.length > 0, `${location} needs a nonempty exposure array`);
    const keys = [];
    for (const [index, raw] of entries.entries()) {
      const keyLabel = `${location}[${index}]`;
      const { at, drawing, interpolation = 'hold', ease } = record(raw, keyLabel);
      for (const field of Object.keys(raw)) assert(keyFields.has(field), `${keyLabel} has unknown field ${field}`);
      const time = q.toNumber(stamp(at, `${keyLabel}.at`));
      const previous = keys.at(-1);
      assert(!previous || time > previous.at, `${location} exposure times must increase after resolving events`);
      assert(drawing === 'default' || layer.drawings?.has(drawing), `${keyLabel} has unknown drawing ${drawing}`);
      assert(interpolation === 'hold' || interpolation === 'morph', `${keyLabel} interpolation must be hold or morph`);
      assert(ease === undefined || interpolation === 'morph', `${keyLabel} ease requires morph interpolation`);
      if (interpolation === 'morph') {
        assert(previous, `${keyLabel} morph needs a previous exposure`);
        assert(ease === undefined || (typeof ease === 'string' && ease !== 'hold' && Object.hasOwn(baseEasings, ease)),
          `${keyLabel} has unknown morph easing ${ease}`);
        if (previous.drawing !== drawing) {
          layer.prepareDrawingMorph(previous.drawing, drawing, `${keyLabel} (${previous.drawing} to ${drawing})`);
        }
      }
      keys.push({ at: time, drawing, interpolation, ...(interpolation === 'morph' ? { ease: ease ?? 'linear' } : {}) });
    }
    const intervals = keys.map((key, index) => {
      const next = keys[index + 1];
      const span = { start: key.at, end: next?.at ?? duration };
      return next?.interpolation === 'morph' && next.drawing !== key.drawing
        ? { ...span, kind: 'morph', from: key.drawing, to: next.drawing, ease: next.ease }
        : { ...span, kind: 'hold', drawing: key.drawing };
    });
    if (keys[0].at > 0) intervals.unshift({ start: 0, end: keys[0].at, kind: 'hold', drawing: 'default' });
    return [id, { keys, intervals }];
  }));
}

export function sampleExposure(intervals, time) {
  const interval = intervals.findLast(interval => interval.start <= time);
  if (interval.kind === 'hold') return interval.drawing;
  const { start, end, from, to, ease } = interval;
  const weight = baseEasings[ease]((time - start) / (end - start));
  if (weight <= 0) return from;
  if (weight >= 1) return to;
  return { from, to, weight };
}

export function describeDrawing(selection) {
  return typeof selection === 'object' ? { kind: 'morph', ...selection } : { kind: 'drawing', id: selection };
}
