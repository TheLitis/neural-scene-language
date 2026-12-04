import { isDeepStrictEqual } from 'node:util';

export function compileMorphShape(source, schema, parsers, label) {
  const { type, ...styles } = source;
  const geometry = new Map();
  for (const [field, kind] of Object.entries(schema)) {
    delete styles[field];
    const value = source[field];
    if (value === undefined) continue;
    const location = `${label}.${field}`;
    if (kind === 'path') {
      const commands = [];
      parsers.path(value, location, (command, parameters) => commands.push({ command, parameters }));
      geometry.set(field, { kind, value: commands });
    } else if (kind === 'points') {
      const coordinates = parsers.points(value, location, type === 'polygon' ? 3 : 2);
      geometry.set(field, { kind, value: coordinates.split(/[\s,]+/).map(Number) });
    } else {
      geometry.set(field, { kind, value });
    }
  }
  return { type, styles, geometry };
}

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`);
}

export function assertMorphCompatible(base, variant, label) {
  assert(base.type === variant.type, `${label}.type`, `expected morph shape type "${base.type}"`);
  const styleFields = new Set([...Object.keys(base.styles), ...Object.keys(variant.styles)]);
  for (const field of styleFields) {
    assert(
      Object.hasOwn(base.styles, field) && Object.hasOwn(variant.styles, field)
        && isDeepStrictEqual(base.styles[field], variant.styles[field]),
      `${label}.${field}`, 'morph style must match the base shape',
    );
  }
  const geometryFields = new Set([...base.geometry.keys(), ...variant.geometry.keys()]);
  for (const field of geometryFields) {
    const location = `${label}.${field}`;
    const from = base.geometry.get(field);
    const to = variant.geometry.get(field);
    assert(from && to && from.kind === to.kind, location, 'morph geometry fields must match the base shape');
    if (from.kind === 'points') {
      assert(from.value.length === to.value.length, location, 'morph point count must match the base shape');
    } else if (from.kind === 'path') {
      assert(from.value.length === to.value.length, location, 'morph path command count must match the base shape');
      for (const [index, { command, parameters }] of from.value.entries()) {
        const next = to.value[index];
        const commandAt = `${location} command ${index + 1}`;
        assert(command === next.command && parameters.length === next.parameters.length,
          commandAt, `expected "${command}" with ${parameters.length} parameters`);
        if (command === 'A' || command === 'a') {
          assert(parameters[3] === next.parameters[3] && parameters[4] === next.parameters[4],
            commandAt, 'morph arc flags must match the base shape');
        }
      }
    }
  }
}

function interpolate(from, to, weight) {
  if (weight === 0 || from === to) return from;
  if (weight === 1) return to;
  const delta = to - from;
  // Finite endpoints of opposite signs can have a difference outside the finite range.
  if (!Number.isFinite(delta)) return from * (1 - weight) + to * weight;
  return weight <= 0.5 ? from + delta * weight : to - delta * (1 - weight);
}

export function mixMorphShape(from, to, weight) {
  const shape = { type: from.type, ...from.styles };
  for (const [field, { kind, value }] of from.geometry) {
    const target = to.geometry.get(field).value;
    if (kind === 'path') {
      shape[field] = value.map(({ command, parameters }, index) => {
        const next = target[index].parameters;
        const values = parameters.map((parameter, offset) => interpolate(parameter, next[offset], weight));
        return [command, ...values].join(' ');
      }).join(' ');
    } else if (kind === 'points') {
      const pairs = [];
      for (let index = 0; index < value.length; index += 2) {
        pairs.push([
          interpolate(value[index], target[index], weight),
          interpolate(value[index + 1], target[index + 1], weight),
        ]);
      }
      shape[field] = pairs;
    } else {
      shape[field] = interpolate(value, target, weight);
    }
  }
  return shape;
}
