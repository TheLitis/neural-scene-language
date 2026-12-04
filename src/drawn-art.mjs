import { compilePaintDetails } from './project-paint.mjs';
import { assertMorphCompatible, compileMorphShape, mixMorphShape } from './drawing-morph.mjs';
import { compileBrushPath } from './drawing-brush.mjs';

const identifier = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const numberText = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
const percentage = new RegExp(`^(${numberText})%$`);
const numericList = new RegExp(`^\\s*${numberText}(?:[\\s,]+${numberText})*\\s*$`);
const color = /^(?:#[\da-f]{3}|#[\da-f]{4}|#[\da-f]{6}|#[\da-f]{8}|[a-z]+|(?:rgb|rgba|hsl|hsla)\([\d.,%+\-/\s]+\))$/i;
const paintMarker = '__NSL_PAINT__';

export const DRAWN_TRANSFORM_FIELDS = Object.freeze([
  'x', 'y', 'rotation', 'scaleX', 'scaleY', 'pivotX', 'pivotY', 'opacity',
]);

const transformDefaults = Object.freeze({
  x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, pivotX: 0, pivotY: 0, opacity: 1,
});
export { transformDefaults as DRAWN_TRANSFORM_DEFAULTS };

const geometry = {
  path: { d: 'path' },
  brush: { points: 'brushPoints' },
  rect: { x: 'coordinate?', y: 'coordinate?', width: 'size', height: 'size', rx: 'size?', ry: 'size?' },
  circle: { cx: 'coordinate?', cy: 'coordinate?', r: 'size' },
  ellipse: { cx: 'coordinate?', cy: 'coordinate?', rx: 'size', ry: 'size' },
  line: { x1: 'coordinate?', y1: 'coordinate?', x2: 'coordinate?', y2: 'coordinate?' },
  polyline: { points: 'points' },
  polygon: { points: 'points' },
};

const styleAttributes = {
  fill: 'fill',
  stroke: 'stroke',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  opacity: 'opacity',
  fillOpacity: 'fill-opacity',
  strokeOpacity: 'stroke-opacity',
  fillRule: 'fill-rule',
};

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`);
}

function record(value, location) {
  assert(value && typeof value === 'object' && !Array.isArray(value), location, 'expected an object');
  return value;
}

function fields(value, allowed, location) {
  for (const key of Object.keys(record(value, location))) {
    assert(allowed.includes(key), location, `unknown field "${key}"`);
  }
}

function id(value, location) {
  assert(typeof value === 'string' && identifier.test(value), location, 'expected an identifier');
  return value;
}

function number(value, location, minimum = -Infinity, maximum = Infinity) {
  assert(Number.isFinite(value) && value >= minimum && value <= maximum, location,
    minimum === -Infinity ? 'expected a finite number' : `expected a number in [${minimum}, ${maximum}]`);
  return value;
}

function transform(value, location) {
  fields(value, DRAWN_TRANSFORM_FIELDS, location);
  return Object.fromEntries(Object.entries(value).map(([field, amount]) => [
    field, field === 'opacity' ? number(amount, `${location}.${field}`, 0, 1)
      : number(amount, `${location}.${field}`),
  ]));
}

function choice(value, options, location) {
  assert(options.includes(value), location, `expected one of ${options.join(', ')}`);
  return value;
}

function solidColor(value, location) {
  assert(typeof value === 'string' && color.test(value), location, 'expected a solid SVG color');
  return value;
}

function gradientCoordinate(value, location) {
  if (typeof value !== 'string') return number(value, location);
  const match = percentage.exec(value);
  assert(match && Number.isFinite(Number(match[1])), location, 'expected a finite SVG percentage');
  return value;
}

function attribute(name, value) {
  return ` ${name}="${value}"`;
}

function compilePaints(source, location) {
  const tags = { linear: 'linearGradient', radial: 'radialGradient' };
  const axes = { linear: ['x1', 'y1', 'x2', 'y2'], radial: ['cx', 'cy', 'r', 'fx', 'fy'] };
  const paints = new Map();
  for (const [name, definition] of Object.entries(record(source, location))) {
    const here = `${location}.${id(name, location)}`;
    const { type, units, stops } = record(definition, here);
    choice(type, Object.keys(tags), `${here}.type`);
    fields(definition, ['type', 'units', 'stops', ...axes[type]], here);
    const tag = tags[type];
    let markup = `<${tag} id="${paintMarker}${name}"`;
    if (units !== undefined) {
      markup += attribute('gradientUnits', choice(units, ['objectBoundingBox', 'userSpaceOnUse'], `${here}.units`));
    }
    for (const axis of axes[type]) {
      if (definition[axis] === undefined) continue;
      const coordinate = gradientCoordinate(definition[axis], `${here}.${axis}`);
      assert(axis !== 'r' || parseFloat(coordinate) >= 0, `${here}.r`, 'expected a nonnegative radius');
      markup += attribute(axis, coordinate);
    }
    assert(Array.isArray(stops) && stops.length >= 2, `${here}.stops`, 'expected at least two gradient stops');
    let offset = 0;
    markup += '>';
    for (const [index, stop] of stops.entries()) {
      const stopAt = `${here}.stops[${index}]`;
      fields(stop, ['offset', 'color', 'opacity'], stopAt);
      offset = number(stop.offset, `${stopAt}.offset`, offset, 1);
      markup += `<stop offset="${offset}" stop-color="${solidColor(stop.color, `${stopAt}.color`)}"`;
      if (stop.opacity !== undefined) markup += attribute('stop-opacity', number(stop.opacity, `${stopAt}.opacity`, 0, 1));
      markup += '/>';
    }
    paints.set(name, `${markup}</${tag}>`);
  }
  return paints;
}

function parsePath(value, location, onCommand) {
  const commands = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  const coordinate = new RegExp(numberText, 'y');
  const whitespace = /[\t\r\n ]*/y;
  const separator = /[\t\r\n ]*,?[\t\r\n ]*/y;
  assert(typeof value === 'string' && /^[\t\r\n ]*[Mm]/.test(value), location, 'expected a path starting with M or m');
  let cursor = 0;
  let command;
  while (cursor < value.length) {
    whitespace.lastIndex = cursor;
    whitespace.exec(value);
    cursor = whitespace.lastIndex;
    if (cursor === value.length) break;
    const explicit = Object.hasOwn(commands, value[cursor].toUpperCase());
    if (explicit) command = value[cursor++];
    assert(command !== undefined, location, 'expected an SVG path command');
    const upper = command.toUpperCase();
    const parameters = onCommand && [];
    for (let parameter = 0; parameter < commands[upper]; parameter++) {
      const gap = explicit && parameter === 0 ? whitespace : separator;
      gap.lastIndex = cursor;
      gap.exec(value);
      cursor = gap.lastIndex;
      if (upper === 'A' && (parameter === 3 || parameter === 4)) {
        assert(value[cursor] === '0' || value[cursor] === '1', location, 'arc flags must be 0 or 1');
        parameters?.push(Number(value[cursor]));
        cursor++;
      } else {
        coordinate.lastIndex = cursor;
        const token = coordinate.exec(value);
        assert(token && Number.isFinite(Number(token[0])), location, 'expected a finite path coordinate');
        assert(upper !== 'A' || parameter >= 2 || Number(token[0]) >= 0, location, 'arc radii must be nonnegative');
        parameters?.push(Number(token[0]));
        cursor = coordinate.lastIndex;
      }
    }
    onCommand?.(command, parameters);
    if (upper === 'M') command = command === 'M' ? 'L' : 'l';
    if (upper === 'Z') command = undefined;
  }
  return value;
}

function numberList(value, location) {
  assert(typeof value === 'string' && numericList.test(value), location, 'expected a list of finite numbers');
  return value.trim().split(/[\s,]+/).map(entry => number(Number(entry), location));
}

function points(value, location, minimum) {
  if (Array.isArray(value)) {
    assert(value.length >= minimum, location, `expected at least ${minimum} points`);
    return Array.from(value, pair => {
      assert(Array.isArray(pair) && pair.length === 2, location, 'expected an [x, y] pair');
      return Array.from(pair, coordinate => number(coordinate, location)).join(',');
    }).join(' ');
  }
  const values = numberList(value, location);
  assert(values.length >= minimum * 2 && values.length % 2 === 0, location, `expected at least ${minimum} [x, y] pairs`);
  return values.join(' ');
}

function shapeStyle(field, value, paints, location) {
  switch (field) {
    case 'fill':
    case 'stroke':
      if (typeof value === 'string' && value.startsWith('@')) {
        const name = value.slice(1);
        assert(paints.has(name), location, `unknown paint "${name}"`);
        return `url(#${paintMarker}${name})`;
      }
      return solidColor(value, location);
    case 'strokeWidth': return number(value, location, 0);
    case 'strokeLinecap': return choice(value, ['butt', 'round', 'square'], location);
    case 'strokeLinejoin': return choice(value, ['miter', 'round', 'bevel'], location);
    case 'strokeDasharray': {
      if (value === 'none') return value;
      const values = Array.isArray(value) ? value : numberList(value, location);
      assert(values.length > 0, location, 'expected at least one dash length');
      return values.map(length => number(length, location, 0)).join(' ');
    }
    case 'fillRule': return choice(value, ['nonzero', 'evenodd'], location);
    default: return number(value, location, 0, 1);
  }
}

function compileShape(shape, paints, location, clipping = false) {
  const { type } = record(shape, location);
  if (type === 'brush') {
    fields(shape, clipping ? ['type', 'points', 'closed'] : ['type', 'points', 'closed', 'fill', 'opacity'], location);
    const d = compileBrushPath(shape.points, shape.closed, location);
    const paint = clipping ? {} : { fill: shape.fill, opacity: shape.opacity };
    const { markup, opacity, fill } = compileShape({ type: 'path', d, fillRule: 'nonzero', ...paint }, paints, location, clipping);
    return { markup, opacity, ink: fill };
  }
  choice(type, Object.keys(geometry), `${location}.type`);
  const properties = geometry[type];
  const styles = clipping ? ['fillRule'] : Object.keys(styleAttributes);
  fields(shape, ['type', ...Object.keys(properties), ...styles], location);
  let markup = `<${type}`;
  for (const [field, kind] of Object.entries(properties)) {
    const value = shape[field];
    if (value === undefined && kind.endsWith('?')) continue;
    const here = `${location}.${field}`;
    if (kind === 'path') markup += attribute(field, parsePath(value, here));
    else if (kind === 'points') markup += attribute(field, points(value, here, type === 'polygon' ? 3 : 2));
    else markup += attribute(field, number(value, here, kind.startsWith('size') ? 0 : -Infinity));
  }
  const attributes = [];
  for (const field of styles) {
    if (field !== 'opacity' && shape[field] !== undefined) {
      const name = clipping ? 'clip-rule' : styleAttributes[field];
      attributes.push([field, attribute(name, shapeStyle(field, shape[field], paints, `${location}.${field}`))]);
    }
  }
  const full = `${markup}${attributes.map(([, value]) => value).join('')}/>`;
  const opacity = number(shape.opacity ?? 1, `${location}.opacity`, 0, 1);
  if (clipping) return { markup: full, opacity };
  const hasFill = type !== 'line' && shape.fill?.toLowerCase() !== 'none' && shape.fillOpacity !== 0;
  const hasStroke = shape.stroke !== undefined && shape.stroke.toLowerCase() !== 'none' &&
    shape.strokeWidth !== 0 && shape.strokeOpacity !== 0;
  if (hasFill && hasStroke) {
    const without = field => `${markup}${attributes.filter(([key]) => key !== field)
      .map(([, value]) => value).join('')} ${field}="none"/>`;
    return { markup: full, opacity, fill: without('stroke'), ink: without('fill') };
  }
  return { markup: full, opacity, fill: hasFill ? full : undefined, ink: hasStroke ? full : undefined };
}

function addRun(runs, markup, opacity) {
  if (!markup || opacity === 0) return;
  const previous = runs.at(-1);
  if (opacity === 1 && previous?.opacity === 1) previous.markup += markup;
  else runs.push({ markup, opacity });
}

function compileDrawing(shapes, details, clip, paints, location) {
  assert(Array.isArray(shapes), `${location}.shapes`, 'expected an array of shapes');
  const runs = [];
  const ink = [];
  const paint = [];
  for (const [index, shape] of shapes.entries()) {
    const { markup, opacity, fill, ink: stroke } = compileShape(shape, paints, `${location}.shapes[${index}]`);
    addRun(runs, markup, opacity);
    addRun(ink, stroke, opacity);
    addRun(paint, fill, opacity);
  }
  addRun(runs, details, 1);
  addRun(paint, details, 1);
  return { runs, passes: { ink, paint }, shapeCount: shapes.length, clip };
}

function morphTopology(shapes, clip, label) {
  const compile = (shape, location) => compileMorphShape(shape, geometry[shape.type], { path: parsePath, points }, location);
  return {
    shapes: shapes.map((shape, index) => compile(shape, `${label}.shapes[${index}]`)),
    clip: clip == null ? undefined : compile(clip, `${label}.clip`),
  };
}

function validateDrawingMorph(base, variant, label) {
  assert(base.shapes.length === variant.shapes.length, label, 'morph drawings need the same number of shapes');
  assert(Boolean(base.clip) === Boolean(variant.clip), `${label}.clip`, 'morph drawings cannot add or remove a clip');
  if (base.clip) assertMorphCompatible(base.clip, variant.clip, `${label}.clip`);
  for (const [index, shape] of base.shapes.entries()) {
    assertMorphCompatible(shape, variant.shapes[index], `${label}.shapes[${index}]`);
  }
}

export function compileDrawnAsset(asset, name = 'drawn') {
  const location = `asset ${id(name, 'asset name')}`;
  fields(asset, ['layers', 'anchors', 'paints'], location);
  const paints = compilePaints(asset.paints ?? {}, `${location}.paints`);
  const definitions = [...paints.values()];
  function addClip(shape, suffix, here) {
    const { markup } = compileShape(shape, paints, here, true);
    const clip = `${paintMarker}-${suffix}`;
    definitions.push(`<clipPath id="${clip}" clipPathUnits="userSpaceOnUse">${markup}</clipPath>`);
    return clip;
  }
  assert(Array.isArray(asset.layers) && asset.layers.length > 0, `${location}.layers`, 'expected at least one layer');
  const byId = new Map();
  const layers = asset.layers.map((entry, index) => {
    const here = `${location}.layers[${index}]`;
    fields(entry, ['id', 'parent', 'transform', 'shapes', 'clip', 'details', 'drawings', 'drawingInterpolation'], here);
    const layerId = id(entry.id, `${here}.id`);
    assert(!byId.has(layerId), here, `duplicate layer "${layerId}"`);
    const clip = entry.clip === undefined ? undefined : addClip(entry.clip, `clip-${layerId}`, `${here}.clip`);
    const details = entry.details === undefined ? '' : compilePaintDetails(entry.details, `${here}.details`, solidColor);
    const base = compileDrawing(entry.shapes, details, clip, paints, here);
    const interpolation = choice(entry.drawingInterpolation === undefined ? 'hold' : entry.drawingInterpolation,
      ['hold', 'morph'], `${here}.drawingInterpolation`);
    const morph = interpolation === 'morph' ? new Map([['default', morphTopology(entry.shapes, entry.clip, here)]]) : undefined;
    const layer = {
      id: layerId,
      parent: entry.parent === undefined ? undefined : id(entry.parent, `${here}.parent`),
      transform: transform(entry.transform ?? {}, `${here}.transform`),
      ...base,
    };
    if (entry.drawings !== undefined) {
      const drawings = Object.entries(record(entry.drawings, `${here}.drawings`));
      layer.drawings = new Map([['default', base]]);
      for (const [drawingId, drawing] of drawings) {
        const label = `${here}.drawings.${id(drawingId, `${here}.drawings`)}`;
        const morphLabel = `${label} (layer ${layerId})`;
        assert(drawingId !== 'default', label, 'default is reserved for the base drawing');
        fields(drawing, ['shapes', 'clip', 'details'], label);
        assert(!morph || drawing.details === undefined, `${morphLabel}.details`, 'morph drawings inherit the layer details');
        let drawingClip = clip;
        if (drawing.clip === null) drawingClip = undefined;
        else if (drawing.clip !== undefined) {
          drawingClip = addClip(drawing.clip, `drawing-clip-${layerId.length}-${layerId}-${drawingId}`, `${label}.clip`);
        }
        const drawingDetails = drawing.details === undefined ? details
          : compilePaintDetails(drawing.details, `${label}.details`, solidColor);
        layer.drawings.set(drawingId, compileDrawing(drawing.shapes, drawingDetails, drawingClip, paints, label));
        if (morph) {
          const topology = morphTopology(drawing.shapes, drawing.clip === undefined ? entry.clip : drawing.clip, morphLabel);
          validateDrawingMorph(morph.get('default'), topology, morphLabel);
          morph.set(drawingId, topology);
        }
      }
    }
    if (morph) {
      assert(morph.size > 1, here, 'morph interpolation needs at least one named drawing');
      layer.blendDrawing = ({ from, to, weight }) => {
        const start = morph.get(from);
        const end = morph.get(to);
        const shapes = start.shapes.map((shape, index) => mixMorphShape(shape, end.shapes[index], weight));
        const activeClip = start.clip && mixMorphShape(start.clip, end.clip, weight);
        const clipId = activeClip && `${paintMarker}-morph-clip-${layerId}`;
        const drawing = compileDrawing(shapes, details, clipId, paints, here);
        if (activeClip) {
          const { markup } = compileShape(activeClip, paints, `${here}.clip`, true);
          drawing.definition = `<clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">${markup}</clipPath>`;
        }
        return drawing;
      };
    }
    byId.set(layerId, layer);
    return layer;
  });
  const poseOrder = [];
  const processing = new Set();
  const ordered = new Set();
  function visit(layer) {
    if (ordered.has(layer.id)) return;
    assert(!processing.has(layer.id), location, `parent cycle through layer "${layer.id}"`);
    processing.add(layer.id);
    if (layer.parent !== undefined) {
      const parent = byId.get(layer.parent);
      assert(parent, location, `layer "${layer.id}" references unknown parent "${layer.parent}"`);
      visit(parent);
    }
    processing.delete(layer.id);
    ordered.add(layer.id);
    poseOrder.push(layer);
  }
  layers.forEach(visit);

  const anchors = Object.entries(record(asset.anchors ?? {}, `${location}.anchors`)).map(([anchorId, anchor]) => {
    const here = `${location}.anchors.${id(anchorId, location)}`;
    fields(anchor, ['layer', 'x', 'y'], here);
    assert(byId.has(anchor.layer), here, `unknown layer "${anchor.layer}"`);
    return { id: anchorId, layer: anchor.layer, x: number(anchor.x, `${here}.x`), y: number(anchor.y, `${here}.y`) };
  });
  const defs = definitions.length ? `<defs>${definitions.join('')}</defs>` : '';
  return { id: name, layers, layerIds: new Set(byId.keys()), poseOrder, anchors, definitions: defs };
}

function localMatrix({ x, y, rotation, scaleX, scaleY, pivotX, pivotY, opacity }) {
  const angle = (rotation % 360) * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const a = cos * scaleX;
  const b = sin * scaleX;
  const c = -sin * scaleY;
  const d = cos * scaleY;
  return { a, b, c, d, x: x + pivotX - a * pivotX - c * pivotY, y: y + pivotY - b * pivotX - d * pivotY, opacity };
}

function worldMatrix(parent, local) {
  return {
    a: parent.a * local.a + parent.c * local.b,
    b: parent.b * local.a + parent.d * local.b,
    c: parent.a * local.c + parent.c * local.d,
    d: parent.b * local.c + parent.d * local.d,
    x: parent.a * local.x + parent.c * local.y + parent.x,
    y: parent.b * local.x + parent.d * local.y + parent.y,
    opacity: parent.opacity * local.opacity,
  };
}

export function poseDrawnAsset(compiled, root = {}, parts = {}) {
  const rootPose = localMatrix({ ...transformDefaults, ...transform(root, `pose ${compiled.id}.root`) });
  const opacity = rootPose.opacity;
  rootPose.opacity = 1;
  const overrides = new Map();
  for (const [part, value] of Object.entries(record(parts, `pose ${compiled.id}.parts`))) {
    const here = `pose ${compiled.id}.parts.${part}`;
    assert(compiled.layerIds.has(part), here, 'unknown layer');
    overrides.set(part, transform(value, here));
  }
  const matrices = new Map();
  for (const layer of compiled.poseOrder) {
    const local = localMatrix({ ...transformDefaults, ...layer.transform, ...overrides.get(layer.id) });
    const parent = layer.parent === undefined ? rootPose : matrices.get(layer.parent);
    const matrix = worldMatrix(parent, local);
    assert(Object.values(matrix).every(Number.isFinite), `pose ${compiled.id}.${layer.id}`, 'transform overflow');
    matrices.set(layer.id, matrix);
  }
  const anchors = Object.fromEntries(compiled.anchors.map(anchor => {
    const { a, b, c, d, x, y } = matrices.get(anchor.layer);
    const point = { x: a * anchor.x + c * anchor.y + x, y: b * anchor.x + d * anchor.y + y };
    assert(Number.isFinite(point.x) && Number.isFinite(point.y), `pose ${compiled.id}.${anchor.id}`, 'anchor overflow');
    return [anchor.id, point];
  }));
  return { compiled, rootMatrix: rootPose, matrices, anchors, opacity };
}

function illuminateLayer(paint, lights, viewport, prefix, definitions) {
  if (!lights?.length || !viewport) return paint;
  const { x, y, width, height } = viewport;
  const area = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  const maskAttributes = `${area} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse"`;

  const overlays = lights.map((light, index) => {
    const gradient = `${prefix}-${index}-falloff`;
    definitions.push(`<radialGradient id="${gradient}" gradientUnits="userSpaceOnUse" cx="${light.x}" cy="${light.y}" r="${light.radius}">` +
      `<stop offset="0" stop-color="${light.color}" stop-opacity="${light.strength}"/>` +
      `<stop offset="0.56" stop-color="${light.color}" stop-opacity="${light.strength * 0.41}"/>` +
      `<stop offset="1" stop-color="${light.color}" stop-opacity="0"/></radialGradient>`);
    const fill = `<rect ${area} fill="url(#${gradient})"/>`;
    if (!light.shadows.length) return fill;

    const shadow = `${prefix}-${index}-shadow`;
    const polygons = light.shadows.map(points => {
      const coordinates = points.map(point => `${point.x},${point.y}`).join(' ');
      return `<polygon points="${coordinates}" fill="#000"/>`;
    }).join('');
    definitions.push(`<mask id="${shadow}" ${maskAttributes} mask-type="luminance"><rect ${area} fill="#fff"/>${polygons}</mask>`);
    return `<g mask="url(#${shadow})">${fill}</g>`;
  });
  const overlay = `${prefix}-overlay`;
  const filter = `${prefix}-on-paint`;
  definitions.push(`<g id="${overlay}" transform="translate(${-x} ${-y})">${overlays.join('')}</g>`,
    `<filter id="${filter}" ${area} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feImage href="#${overlay}" ${area} result="light"/>` +
    '<feComposite in="light" in2="SourceGraphic" operator="atop"/></filter>');
  return `<g filter="url(#${filter})">${paint}</g>`;
}

export function drawDrawnAsset({ compiled, matrices, opacity, drawings }, prefix = compiled.id, viewport, lighting,
    { layer: selectedLayer, pass, clipHasPaint } = {}) {
  id(prefix, 'drawing prefix');
  if (opacity === 0) return '';
  const paintPrefix = `p${prefix.length}-${prefix}-`;
  const paintDefinitions = compiled.definitions.replaceAll(paintMarker, paintPrefix);
  // Resvg 2.6.2 aborts when an isolated opacity group's bounds do not
  // intersect its raster buffer. A transparent in-view rect contributes
  // bounds while leaving the group's compositing and output pixels intact.
  const bounds = viewport ? `<rect x="${viewport.x}" y="${viewport.y}" width="${viewport.width}" height="${viewport.height}" fill="#000" fill-opacity="0"/>` : '';
  const fade = (content, amount) => amount < 1 ? `<g opacity="${amount}">${bounds}${content}</g>` : content;
  const dynamicDefinitions = [];
  const markup = compiled.layers.map(layer => {
    if (selectedLayer !== undefined && layer.id !== selectedLayer) return '';
    const { a, b, c, d, x, y, opacity } = matrices.get(layer.id);
    if (opacity === 0) return '';
    const selection = drawings?.[layer.id];
    const drawing = typeof selection === 'object' && layer.blendDrawing
      ? layer.blendDrawing(selection) : layer.drawings?.get(selection) ?? layer;
    const runs = pass === undefined ? drawing.runs : drawing.passes[pass];
    if (!runs.length) return '';
    if (drawing.definition) dynamicDefinitions.push(drawing.definition.replaceAll(paintMarker, paintPrefix));
    const matrix = `matrix(${a} ${b} ${c} ${d} ${x} ${y})`;
    const clip = drawing.clip ? ` clip-path="url(#${drawing.clip.replaceAll(paintMarker, paintPrefix)})"` : '';
    const content = runs.map(run => {
      const paint = run.markup.replaceAll(paintMarker, paintPrefix);
      if (clip && clipHasPaint && !clipHasPaint(`${paintDefinitions}<g transform="${matrix}">${paint}</g>`)) return '';
      return fade(`<g transform="${matrix}"${clip}>${paint}</g>`, run.opacity);
    }).join('');
    const effects = lighting?.get(layer.id);
    const lit = illuminateLayer(content, effects, viewport, `${paintPrefix}-light-${layer.id.length}-${layer.id}`, dynamicDefinitions);
    return fade(lit, opacity);
  }).join('');
  const dynamic = dynamicDefinitions.length ? `<defs>${dynamicDefinitions.join('')}</defs>` : '';
  return paintDefinitions + dynamic + fade(markup, opacity);
}
