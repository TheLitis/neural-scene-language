import { compileLightingMask } from './drawn-art.mjs';
import { baseEasings } from './project-performance.mjs';
import { rational as q } from './rational.mjs';

const identifier = /^[A-Za-z_][\w-]*$/;
const lightBounds = [
  { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 },
];

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function fields(value, allowed, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  for (const key of Object.keys(value)) {
    assert(allowed.includes(key), `Unknown lighting property ${label}.${key}`);
  }
  return value;
}

function list(value, label) {
  assert(Array.isArray(value), `${label} must be an array`);
  return value;
}

function id(value, label) {
  assert(typeof value === 'string' && identifier.test(value), `${label} must be an identifier`);
  return value;
}

function number(value, label) {
  assert(Number.isFinite(value), `${label} must be a finite number`);
  return value;
}

function unit(value, label) {
  assert(number(value, label) >= 0 && value <= 1, `${label} must be between 0 and 1`);
  return value;
}

function vector(value, label) {
  assert(Array.isArray(value) && value.length === 2, `${label} must be an [x, y] pair`);
  return { x: number(value[0], `${label}[0]`), y: number(value[1], `${label}[1]`) };
}

function normal(value, label) {
  if (value === undefined) return undefined;
  const result = direction(vector(value, label));
  assert(result, `${label} must be nonzero`);
  return result;
}

function unique(items, label) {
  const index = new Map();
  for (const entry of items) {
    assert(!index.has(entry.id), `Duplicate ${label} id ${entry.id}`);
    index.set(entry.id, entry);
  }
  return index;
}

function references(value, index, label) {
  if (value === undefined) return [...index.keys()];
  const refs = new Set();
  for (const ref of list(value, label)) {
    assert(index.has(ref), `${label} references unknown id ${ref}`);
    assert(!refs.has(ref), `${label} repeats id ${ref}`);
    refs.add(ref);
  }
  return [...refs];
}

function layerReference(value, layers, label) {
  const actor = id(value.actor, `${label}.actor`);
  const layer = id(value.layer, `${label}.layer`);
  const known = layers(actor);
  assert(known, `${label} references unknown actor ${actor}`);
  assert(known.has(layer), `${label} references unknown layer ${actor}.${layer}`);
  return { actor, layer };
}

function compileKeys(items, stamp, label) {
  if (items === undefined) return undefined;
  assert(list(items, label).length > 0, `${label} needs at least one key`);
  let previous;
  return Array.from(items, (item, index) => {
    const here = `${label}[${index}]`;
    const { at, value, ease = 'linear' } = fields(item, ['at', 'value', 'ease'], here);
    const exact = stamp(at, `${here}.at`);
    const time = q.toNumber(exact);
    assert(!previous || (q.cmp(exact, previous.exact) > 0 && time > previous.time),
      `${label} must increase after resolving events`);
    previous = { exact, time };
    assert(typeof ease === 'string' && Object.hasOwn(baseEasings, ease), `${here} has unknown easing ${ease}`);
    return { time, value: unit(value, `${here}.value`), ease: baseEasings[ease] };
  });
}

function intensityAt(source, time) {
  const { keys, intensity } = source;
  if (!keys) return intensity;
  const next = keys.findIndex(key => key.time > time);
  if (next === 0) return keys[0].value;
  if (next === -1) return keys.at(-1).value;
  const from = keys[next - 1];
  const to = keys[next];
  const weight = from.ease((time - from.time) / (to.time - from.time));
  return from.value * (1 - weight) + to.value * weight;
}

function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

function subtract(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

function direction({ x, y }) {
  const scale = Math.max(Math.abs(x), Math.abs(y));
  if (!Number.isFinite(scale) || scale === 0) return undefined;
  const length = Math.hypot(x / scale, y / scale);
  return { x: x / scale / length, y: y / scale / length };
}

function compileOutline(value, label) {
  const outline = Array.from(list(value, label), (vertex, index) => vector(vertex, `${label}[${index}]`));
  assert(outline.length >= 3, `${label} needs at least three vertices`);
  const scale = outline.reduce((largest, { x, y }) => Math.max(largest, Math.abs(x), Math.abs(y)), 0);
  const points = outline.map(({ x, y }) => ({ x: x / scale, y: y / scale }));
  const winding = Math.sign(cross(subtract(points[1], points[0]), subtract(points[2], points[0])));
  assert(winding && points.every((start, index) => {
    const next = (index + 1) % points.length;
    const edge = subtract(points[next], start);
    return points.every((point, other) =>
      other === index || other === next || cross(edge, subtract(point, start)) * winding > 0);
  }), `${label} must be a strictly convex polygon in boundary order`);
  return winding > 0 ? outline : outline.reverse();
}

function visibleLayer(pose, layer) {
  if (!pose || pose.opacity === 0) return undefined;
  const matrix = pose.matrices.get(layer);
  return matrix?.opacity === 0 ? undefined : matrix;
}

function determinantSign(matrix) {
  const scale = Math.max(Math.abs(matrix.a), Math.abs(matrix.b), Math.abs(matrix.c), Math.abs(matrix.d));
  return scale && Math.sign((matrix.a / scale) * (matrix.d / scale) - (matrix.b / scale) * (matrix.c / scale));
}

function facing(normal, matrix, light, origin = matrix) {
  if (!normal) return 1;
  const sign = determinantSign(matrix);
  if (!sign) return 0;
  const towardLight = direction(subtract(light, origin));
  if (!towardLight) return 1;
  // The cofactor matrix gives the inverse transpose up to scale and the determinant sign.
  const scale = Math.max(Math.abs(matrix.a), Math.abs(matrix.b), Math.abs(matrix.c), Math.abs(matrix.d));
  const world = direction({
    x: matrix.d / scale * normal.x - matrix.b / scale * normal.y,
    y: matrix.a / scale * normal.y - matrix.c / scale * normal.x,
  });
  if (!world) return 0;
  return Math.max(0, Math.min(1, sign * (world.x * towardLight.x + world.y * towardLight.y)));
}

function compileZones(zones, receiver, sources, label) {
  if (zones === undefined) return [receiver];
  return [...unique(Array.from(list(zones, label), (item, index) => {
    const here = `${label}[${index}]`;
    const zone = fields(item, ['id', 'mask', 'strength', 'normal', 'origin', 'tint', 'softness', 'lights'], here);
    const name = id(zone.id, `${here}.id`);
    const softness = zone.softness === undefined ? 0 : number(zone.softness, `${here}.softness`);
    assert(softness >= 0, `${here}.softness must be nonnegative`);
    assert(zone.tint === undefined || (typeof zone.tint === 'string' && /^#[\da-f]{6}$/i.test(zone.tint)),
      `${here}.tint must be #rrggbb`);
    return {
      id: name,
      mask: compileLightingMask(zone.mask, `${here}.mask`),
      softness,
      normal: normal(zone.normal, `${here}.normal`) ?? receiver.normal,
      origin: zone.origin === undefined ? undefined : vector(zone.origin, `${here}.origin`),
      strength: receiver.strength * (zone.strength === undefined ? 1 : unit(zone.strength, `${here}.strength`)),
      tint: zone.tint,
      lights: zone.lights === undefined ? receiver.lights : references(zone.lights, sources, `${here}.lights`),
    };
  }), 'lighting zone').values()];
}

function clip(polygon, signedDistance) {
  if (!polygon.length) return polygon;
  const result = [];
  let from = polygon.at(-1);
  let fromDistance = signedDistance(from);
  for (const to of polygon) {
    const toDistance = signedDistance(to);
    if ((fromDistance < 0 && toDistance > 0) || (fromDistance > 0 && toDistance < 0)) {
      const fraction = fromDistance / (fromDistance - toDistance);
      result.push({ x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction });
    }
    if (toDistance >= 0) result.push(to);
    from = to;
    fromDistance = toDistance;
  }
  return result;
}

function shadow(outline, matrix, light) {
  const sign = determinantSign(matrix);
  if (!sign) return undefined;
  const outlineInLight = outline.map(({ x, y }) => ({
    x: (matrix.a * x + matrix.c * y + (matrix.x - light.x)) / light.radius,
    y: (matrix.b * x + matrix.d * y + (matrix.y - light.y)) / light.radius,
  }));
  if (outlineInLight.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return undefined;
  if (sign < 0) outlineInLight.reverse();
  const points = outlineInLight;
  const edges = points.map((point, index) => direction(subtract(points[(index + 1) % points.length], point)));
  if (edges.some(edge => !edge)) return undefined;
  const front = edges.map((edge, index) => cross(edge, points[index]) > 0);
  // A light in or on a silhouette emits without that silhouette's shadow.
  if (!front.includes(true)) return undefined;
  let polygon = lightBounds;
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const previous = front[(index + points.length - 1) % points.length];
    // At either end of the visible edge chain, a tangent ray bounds the shadow.
    if (front[index] !== previous) {
      const ray = direction(start);
      if (ray) polygon = clip(polygon, point => (front[index] ? -1 : 1) * cross(ray, point));
    }
    if (front[index]) polygon = clip(polygon, point => cross(edges[index], subtract(point, start)));
  }
  if (polygon.length < 3) return undefined;
  const world = polygon.map(({ x, y }) => ({ x: light.x + x * light.radius, y: light.y + y * light.radius }));
  return world.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)) ? world : undefined;
}

export function compileLighting(spec, { stamp, destination, layers }) {
  if (spec === undefined) return undefined;
  const { sources, receivers, blockers = [] } = fields(spec, ['sources', 'receivers', 'blockers'], 'lighting');
  const sourceIndex = unique(Array.from(list(sources, 'lighting.sources'), (item, index) => {
    const here = `lighting.sources[${index}]`;
    const source = fields(item, ['id', 'position', 'color', 'radius', 'intensity', 'keys'], here);
    assert(typeof source.color === 'string' && /^#[\da-f]{6}$/i.test(source.color), `${here}.color must be #rrggbb`);
    assert(number(source.radius, `${here}.radius`) > 0, `${here}.radius must be positive`);
    return {
      id: id(source.id, `${here}.id`),
      position: destination(source.position, `${here}.position`),
      color: source.color,
      radius: source.radius,
      intensity: unit(source.intensity === undefined ? 1 : source.intensity, `${here}.intensity`),
      keys: compileKeys(source.keys, stamp, `${here}.keys`),
    };
  }), 'lighting source');
  const blockerIndex = unique(Array.from(list(blockers, 'lighting.blockers'), (item, index) => {
    const here = `lighting.blockers[${index}]`;
    const blocker = fields(item, ['id', 'actor', 'layer', 'outline'], here);
    return {
      id: id(blocker.id, `${here}.id`),
      ...layerReference(blocker, layers, here),
      outline: compileOutline(blocker.outline, `${here}.outline`),
    };
  }), 'lighting blocker');
  const receiverIndex = new Map();
  for (const [index, item] of list(receivers, 'lighting.receivers').entries()) {
    const here = `lighting.receivers[${index}]`;
    const receiver = fields(item, ['actor', 'layer', 'strength', 'normal', 'lights', 'blockers', 'zones'], here);
    const { actor, layer } = layerReference(receiver, layers, here);
    if (!receiverIndex.has(actor)) receiverIndex.set(actor, new Map());
    const actorLayers = receiverIndex.get(actor);
    assert(!actorLayers.has(layer), `Duplicate lighting receiver ${actor}.${layer}`);
    actorLayers.set(layer, {
      masked: receiver.zones !== undefined,
      zones: compileZones(receiver.zones, {
        normal: normal(receiver.normal, `${here}.normal`),
        strength: unit(receiver.strength === undefined ? 1 : receiver.strength, `${here}.strength`),
        lights: references(receiver.lights, sourceIndex, `${here}.lights`),
      }, sourceIndex, `${here}.zones`),
      blockers: references(receiver.blockers, blockerIndex, `${here}.blockers`),
    });
  }

  return (time, drawn) => {
    const poses = new Map(drawn);
    const lights = new Map();
    for (const source of sourceIndex.values()) {
      const intensity = intensityAt(source, time);
      if (!(intensity > 0)) continue;
      const { actor, anchor, point } = source.position;
      let position = point;
      if (actor !== undefined) {
        const pose = poses.get(actor);
        const layer = pose?.compiled?.anchors?.find(entry => entry.id === anchor)?.layer;
        if (!pose || pose.opacity === 0 || (layer !== undefined && !visibleLayer(pose, layer))) continue;
        position = pose.anchors?.[anchor];
      }
      if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) continue;
      lights.set(source.id, { id: source.id, ...position, radius: source.radius, color: source.color, intensity });
    }
    const shadows = new Map();
    for (const light of lights.values()) {
      const byBlocker = new Map();
      for (const blocker of blockerIndex.values()) {
        const matrix = visibleLayer(poses.get(blocker.actor), blocker.layer);
        if (!matrix) continue;
        const polygon = shadow(blocker.outline, matrix, light);
        if (polygon) byBlocker.set(blocker.id, polygon);
      }
      shadows.set(light.id, byBlocker);
    }
    const effects = new Map();
    for (const [actor, actorLayers] of receiverIndex) {
      const layerEffects = new Map();
      for (const [layer, receiver] of actorLayers) {
        const matrix = visibleLayer(poses.get(actor), layer);
        if (!matrix) continue;
        const layerLights = [];
        const cutouts = new Map();
        for (const zone of receiver.zones) {
          if (zone.strength === 0) continue;
          const origin = zone.origin && {
            x: matrix.a * zone.origin.x + matrix.c * zone.origin.y + matrix.x,
            y: matrix.b * zone.origin.x + matrix.d * zone.origin.y + matrix.y,
          };
          if (origin && (!Number.isFinite(origin.x) || !Number.isFinite(origin.y))) continue;
          const mask = zone.mask && { id: zone.id, markup: zone.mask, softness: zone.softness };
          for (const source of zone.lights) {
            const light = lights.get(source);
            if (!light) continue;
            const { intensity, ...effect } = light;
            const strength = intensity * zone.strength * facing(zone.normal, matrix, light, origin);
            if (!(strength > 0)) continue;
            if (!cutouts.has(source)) {
              const polygons = [];
              for (const id of receiver.blockers) {
                const blocker = blockerIndex.get(id);
                if (blocker.actor === actor && blocker.layer === layer) continue;
                const polygon = shadows.get(source).get(id);
                if (polygon) polygons.push(polygon);
              }
              cutouts.set(source, polygons);
            }
            layerLights.push({ ...effect, color: zone.tint ?? effect.color, strength, shadows: cutouts.get(source),
              ...(mask && { zone: mask }) });
          }
        }
        // Keep masked receivers available even while their sources are inactive so
        // rendering uses the same clipped bounds throughout the shot.
        if (layerLights.length || receiver.masked) layerEffects.set(layer, layerLights);
      }
      if (layerEffects.size) effects.set(actor, layerEffects);
    }
    return effects;
  };
}
