import { rational as q } from './rational.mjs';

const fields = new Set(['id', 'layer', 'start', 'end', 'drawing']);
const identifier = /^[A-Za-z_][\w-]*$/;

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function resolveBound(value, stamp, label) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const allowed = Object.hasOwn(value, 'between') ? ['between', 'fraction', 'offset'] : ['event', 'offset'];
    for (const field of Object.keys(value)) {
      assert(allowed.includes(field), `${label} time reference has unknown field ${field}`);
    }
    assert(!Object.hasOwn(value, 'offset') || Number.isFinite(value.offset), `${label} offset must be a finite number`);
  }
  return stamp(value, label);
}

export function compileDrawingOverrides(spec, stamp, layers, label) {
  assert(Array.isArray(spec), `${label} must be an array`);
  const layerIndex = new Map(layers.map(layer => [layer.id, layer]));
  const ids = new Set();
  const byLayer = new Map();
  for (const [index, raw] of spec.entries()) {
    const at = `${label}[${index}]`;
    assert(raw && typeof raw === 'object' && !Array.isArray(raw), `${at} must be an object`);
    for (const field of Object.keys(raw)) assert(fields.has(field), `${at} has unknown field ${field}`);
    const { id, layer, start, end, drawing } = raw;
    assert(typeof id === 'string' && identifier.test(id), `${at}.id must be an identifier`);
    const location = `${label} ${id}`;
    assert(!ids.has(id), `Duplicate ${location}`);
    ids.add(id);
    const target = layerIndex.get(layer);
    assert(target, `${location} has unknown layer ${layer}`);
    assert(drawing === 'default' || target.drawings?.has(drawing), `${location} has unknown drawing ${drawing}`);
    const first = resolveBound(start, stamp, `${location} start`);
    const last = resolveBound(end, stamp, `${location} end`);
    assert(q.cmp(first, last) < 0, `${location} must end after it starts`);
    const from = q.toNumber(first);
    const until = q.toNumber(last);
    assert(from < until, `${location} is too short for the renderer`);
    if (!byLayer.has(layer)) byLayer.set(layer, []);
    byLayer.get(layer).push({ id, drawing, first, last, start: from, end: until });
  }
  for (const [layer, windows] of byLayer) {
    windows.sort((a, b) => q.cmp(a.first, b.first));
    for (let i = 1; i < windows.length; i++) {
      const previous = windows[i - 1];
      const current = windows[i];
      assert(q.cmp(previous.last, current.first) <= 0,
        `${label} ${current.id} overlaps ${previous.id} on layer ${layer}`);
    }
    byLayer.set(layer, windows.map(({ id, drawing, start, end }) => ({ id, drawing, start, end })));
  }
  return byLayer;
}

export function sampleDrawingOverride(windows, time) {
  const window = windows?.findLast(({ start }) => start <= time);
  return window && time < window.end ? window.drawing : undefined;
}
