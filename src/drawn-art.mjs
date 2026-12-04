import { isDeepStrictEqual } from 'node:util';
import { compilePaintDetails } from './project-paint.mjs';
import { assertMorphCompatible, compileMorphShape, mixMorphShape } from './drawing-morph.mjs';
import { compileBrushPath } from './drawing-brush.mjs';
import { compilePigment, pigmentAssetAreaLimit } from './drawing-pigment.mjs';
import { compileEdgeZones, softenEdgeZones } from './drawing-edges.mjs';
import { compileRigPath, resolveRigPaths, rigPathMarker } from './drawing-rig-path.mjs';

const identifier = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const numberText = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
const percentage = new RegExp(`^(${numberText})%$`);
const numericList = new RegExp(`^\\s*${numberText}(?:[\\s,]+${numberText})*\\s*$`);
const color = /^(?:#[\da-f]{3}|#[\da-f]{4}|#[\da-f]{6}|#[\da-f]{8}|[a-z]+|(?:rgb|rgba|hsl|hsla)\([\d.,%+\-/\s]+\))$/i;
const paintMarker = '__NSL_PAINT__';

export const DRAWN_TRANSFORM_FIELDS = Object.freeze([
  'x', 'y', 'rotation', 'scaleX', 'scaleY', 'pivotX', 'pivotY', 'opacity',
]);
const detailTransformFields = DRAWN_TRANSFORM_FIELDS.filter(field => field !== 'opacity');

const transformDefaults = Object.freeze({
  x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, pivotX: 0, pivotY: 0, opacity: 1,
});
export { transformDefaults as DRAWN_TRANSFORM_DEFAULTS };

const geometry = {
  path: { d: 'path' },
  rigPath: { commands: 'rigCommands' },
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

function transform(value, location, allowed = DRAWN_TRANSFORM_FIELDS) {
  fields(value, allowed, location);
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

function compilePaints(source, location, resolveColor) {
  const tags = { linear: 'linearGradient', radial: 'radialGradient' };
  const axes = { linear: ['x1', 'y1', 'x2', 'y2'], radial: ['cx', 'cy', 'r', 'fx', 'fy'] };
  const paints = new Map();
  let remainingPigmentArea = pigmentAssetAreaLimit;
  for (const [name, definition] of Object.entries(record(source, location))) {
    const here = `${location}.${id(name, location)}`;
    const { type, units, stops } = record(definition, here);
    choice(type, ['linear', 'radial', 'pigment'], `${here}.type`);
    if (type === 'pigment') {
      const pigment = compilePigment(definition, here, resolveColor, remainingPigmentArea);
      remainingPigmentArea -= pigment.area;
      paints.set(name, pigment);
      continue;
    }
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
      markup += `<stop offset="${offset}" stop-color="${resolveColor(stop.color, `${stopAt}.color`)}"`;
      if (stop.opacity !== undefined) markup += attribute('stop-opacity', number(stop.opacity, `${stopAt}.opacity`, 0, 1));
      markup += '/>';
    }
    paints.set(name, { markup: `${markup}</${tag}>` });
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

function shapeStyle(field, value, { paints, resolveColor }, location) {
  switch (field) {
    case 'fill':
    case 'stroke':
      if (typeof value === 'string' && value.startsWith('@')) {
        const name = value.slice(1);
        const paint = paints.get(name);
        assert(paint, location, `unknown paint "${name}"`);
        assert(field === 'fill' || !paint.pigment, location, 'pigment paint requires a fill');
        return `url(#${paintMarker}${name})`;
      }
      return resolveColor(value, location);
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

function compileShape(shape, materials, location, { clipping = false, ruleAttribute = 'clip-rule', rigPaths } = {}) {
  const { type } = record(shape, location);
  if (type === 'brush') {
    fields(shape, clipping ? ['type', 'points', 'closed'] : ['type', 'points', 'closed', 'fill', 'opacity'], location);
    const d = compileBrushPath(shape.points, shape.closed, location);
    const paint = clipping ? {} : { fill: shape.fill, opacity: shape.opacity };
    const { markup, opacity, fill, pigment } = compileShape({ type: 'path', d, fillRule: 'nonzero', ...paint },
      materials, location, { clipping, ruleAttribute });
    return { markup, opacity, ink: fill, pigment };
  }
  choice(type, Object.keys(geometry), `${location}.type`);
  assert(type !== 'rigPath' || rigPaths, location, 'rigPath is only supported in drawing shapes');
  const properties = geometry[type];
  const styles = clipping ? ['fillRule'] : Object.keys(styleAttributes);
  fields(shape, ['type', ...Object.keys(properties), ...styles], location);
  let markup = `<${type === 'rigPath' ? 'path' : type}`;
  for (const [field, kind] of Object.entries(properties)) {
    const value = shape[field];
    if (value === undefined && kind.endsWith('?')) continue;
    const here = `${location}.${field}`;
    if (kind === 'path') markup += attribute(field, parsePath(value, here));
    else if (kind === 'rigCommands') {
      markup += attribute('d', rigPathMarker(rigPaths.length));
      rigPaths.push(compileRigPath(value, materials.layerIds, here));
    }
    else if (kind === 'points') markup += attribute(field, points(value, here, type === 'polygon' ? 3 : 2));
    else markup += attribute(field, number(value, here, kind.startsWith('size') ? 0 : -Infinity));
  }
  const attributes = [];
  for (const field of styles) {
    if (field !== 'opacity' && shape[field] !== undefined) {
      const name = clipping ? ruleAttribute : styleAttributes[field];
      attributes.push([field, attribute(name, shapeStyle(field, shape[field], materials, `${location}.${field}`))]);
    }
  }
  const full = `${markup}${attributes.map(([, value]) => value).join('')}/>`;
  const opacity = number(shape.opacity ?? 1, `${location}.opacity`, 0, 1);
  if (clipping) return { markup: full, opacity };
  const hasFill = type !== 'line' && shape.fill?.toLowerCase() !== 'none' && shape.fillOpacity !== 0;
  const hasStroke = shape.stroke !== undefined && shape.stroke.toLowerCase() !== 'none' &&
    shape.strokeWidth !== 0 && shape.strokeOpacity !== 0;
  const without = field => `${markup}${attributes.filter(([key]) => key !== field)
    .map(([, value]) => value).join('')} ${field}="none"/>`;
  const paintName = shape.fill?.startsWith('@') && shape.fill.slice(1);
  if (paintName && materials.paints.get(paintName)?.pigment) {
    const ink = hasStroke ? without('fill') : undefined;
    if (!hasFill) return { markup: ink, opacity, ink };
    const clipId = `${paintMarker}-pigment-clip-${Buffer.from(location).toString('base64url')}`;
    const silhouette = shape.fillRule === undefined ? markup : markup + attribute('clip-rule', shape.fillRule);
    const alpha = shape.fillOpacity === undefined ? '' : attribute('opacity', shape.fillOpacity);
    const fill = `<defs><clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">${silhouette}/></clipPath></defs>` +
      `<g clip-path="url(#${clipId})"><use href="#${paintMarker}${paintName}"${alpha}/></g>`;
    return { markup: fill + (ink ?? ''), opacity, fill, ink, pigment: paintName };
  }
  if (hasFill && hasStroke) {
    return { markup: full, opacity, fill: without('stroke'), ink: without('fill') };
  }
  return { markup: full, opacity, fill: hasFill ? full : undefined, ink: hasStroke ? full : undefined };
}

export function compileLightingMask(shape, location) {
  return compileShape(shape, {}, location, { clipping: true, ruleAttribute: 'fill-rule' }).markup;
}

function addRun(runs, markup, opacity, pigment) {
  if (!markup || opacity === 0) return;
  const previous = runs.at(-1);
  if (opacity === 1 && previous?.opacity === 1) {
    previous.markup += markup;
    if (pigment) (previous.pigments ??= new Set()).add(pigment);
  } else {
    runs.push({ markup, opacity, ...(pigment ? { pigments: new Set([pigment]) } : {}) });
  }
}

function compileDrawing(shapes, details, detailTransform, clip, materials, location) {
  assert(Array.isArray(shapes), `${location}.shapes`, 'expected an array of shapes');
  const runs = [];
  const ink = [];
  const paint = [];
  const rigPaths = [];
  let hasPigment = false;
  for (const [index, shape] of shapes.entries()) {
    const { markup, opacity, fill, ink: stroke, pigment } = compileShape(shape, materials,
      `${location}.shapes[${index}]`, { rigPaths });
    if (pigment && opacity > 0) hasPigment = true;
    addRun(runs, markup, opacity, pigment);
    addRun(ink, stroke, opacity, shape.type === 'brush' ? pigment : undefined);
    addRun(paint, fill, opacity, pigment);
  }
  let marks = details;
  if (marks && detailTransformFields.some(field => detailTransform[field] !== transformDefaults[field])) {
    const matrix = localMatrix(detailTransform);
    const { a, b, c, d, x, y } = matrix;
    assert([a, b, c, d, x, y].every(Number.isFinite), `${location}.detailTransform`, 'transform overflow');
    marks = `<g transform="matrix(${a} ${b} ${c} ${d} ${x} ${y})">${marks}</g>`;
  }
  addRun(runs, marks, 1);
  addRun(paint, marks, 1);
  return { runs, passes: { ink, paint }, shapeCount: shapes.length, clip: clip?.id, clipMarkup: clip?.markup,
    ...(rigPaths.length ? { rigPaths } : {}),
    ...(hasPigment ? { hasPigment } : {}),
    ...(clip?.definition === undefined ? {} : { definition: clip.definition }) };
}

function morphTopology(shapes, clip, label) {
  const compile = (shape, location) => {
    assert(shape.type !== 'rigPath', location, 'rigPath geometry cannot be morphed');
    return compileMorphShape(shape, geometry[shape.type], { path: parsePath, points }, location);
  };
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

export function compileDrawnAsset(asset, name = 'drawn', palette = new Map()) {
  const location = `asset ${id(name, 'asset name')}`;
  fields(asset, ['layers', 'anchors', 'paints'], location);
  function resolveColor(value, at) {
    if (typeof value !== 'string' || !value.startsWith('$')) return solidColor(value, at);
    const slot = id(value.slice(1), at);
    assert(palette.has(slot), at, `unknown palette slot "${slot}"`);
    return solidColor(palette.get(slot), at);
  }
  const paints = compilePaints(asset.paints ?? {}, `${location}.paints`, resolveColor);
  assert(Array.isArray(asset.layers) && asset.layers.length > 0, `${location}.layers`, 'expected at least one layer');
  const layerIds = new Set(asset.layers.map(entry => entry?.id));
  const materials = { paints, resolveColor, layerIds };
  const definitions = [];
  const pigmentDefinitions = new Map();
  for (const [name, paint] of paints) {
    if (paint.pigment) pigmentDefinitions.set(name, paint.image);
    else definitions.push(paint.markup);
  }
  function addClip(shape, suffix, here, dynamic = false) {
    const { markup } = compileShape(shape, materials, here, { clipping: true });
    const clip = `${paintMarker}-${suffix}`;
    const definition = `<clipPath id="${clip}" clipPathUnits="userSpaceOnUse">${markup}</clipPath>`;
    if (!dynamic) definitions.push(definition);
    return { id: clip, markup, ...(dynamic ? { definition } : {}) };
  }
  const byId = new Map();
  const layers = asset.layers.map((entry, index) => {
    const here = `${location}.layers[${index}]`;
    fields(entry, ['id', 'parent', 'role', 'edgeSoftness', 'edgeZones', 'transform', 'shapes', 'clip', 'details', 'detailTransform',
      'drawings', 'drawingInterpolation'], here);
    const layerId = id(entry.id, `${here}.id`);
    assert(!byId.has(layerId), here, `duplicate layer "${layerId}"`);
    const clip = entry.clip === undefined ? undefined : addClip(entry.clip, `clip-${layerId}`, `${here}.clip`);
    const details = entry.details === undefined ? '' : compilePaintDetails(entry.details, `${here}.details`, resolveColor);
    const detailTransform = entry.detailTransform === undefined ? transformDefaults : {
      ...transformDefaults, ...transform(entry.detailTransform, `${here}.detailTransform`, detailTransformFields),
    };
    const base = compileDrawing(entry.shapes, details, detailTransform, clip, materials, here);
    const interpolation = choice(entry.drawingInterpolation === undefined ? 'hold' : entry.drawingInterpolation,
      ['hold', 'morph'], `${here}.drawingInterpolation`);
    const layer = {
      id: layerId,
      parent: entry.parent === undefined ? undefined : id(entry.parent, `${here}.parent`),
      ...(entry.role === undefined ? {} : { role: id(entry.role, `${here}.role`) }),
      ...(entry.edgeSoftness === undefined ? {} : { edgeSoftness: number(entry.edgeSoftness, `${here}.edgeSoftness`, 0) }),
      ...(entry.edgeZones === undefined ? {} : { edgeZones: compileEdgeZones(entry.edgeZones, compileLightingMask, `${here}.edgeZones`) }),
      transform: transform(entry.transform ?? {}, `${here}.transform`),
      drawingInterpolation: interpolation,
      ...base,
    };
    if (entry.drawings !== undefined) {
      const drawings = Object.entries(record(entry.drawings, `${here}.drawings`));
      layer.drawings = new Map([['default', base]]);
      const detailRecipes = entry.details ?? [];
      const sources = new Map([['default', { shapes: entry.shapes, clip: entry.clip, details, detailRecipes, detailTransform, label: here }]]);
      const topologies = new Map();
      const heldDrawings = new Set();
      function topology(drawingId) {
        if (!topologies.has(drawingId)) {
          const { shapes, clip, label } = sources.get(drawingId);
          topologies.set(drawingId, morphTopology(shapes, clip, label));
        }
        return topologies.get(drawingId);
      }
      for (const [drawingId, drawing] of drawings) {
        const label = `${here}.drawings.${id(drawingId, `${here}.drawings`)}`;
        const morphLabel = `${label} (layer ${layerId})`;
        assert(drawingId !== 'default', label, 'default is reserved for the base drawing');
        fields(drawing, ['shapes', 'clip', 'details', 'detailTransform', 'holdOnly'], label);
        const { holdOnly = false } = drawing;
        assert(typeof holdOnly === 'boolean', `${label}.holdOnly`, 'expected a boolean');
        if (holdOnly) heldDrawings.add(drawingId);
        const morph = interpolation === 'morph' && !holdOnly;
        assert(!morph || drawing.details === undefined, `${morphLabel}.details`, 'morph drawings inherit the layer details');
        let drawingClip = clip;
        if (drawing.clip === null) drawingClip = undefined;
        else if (drawing.clip !== undefined) {
          drawingClip = addClip(drawing.clip, `drawing-clip-${layerId.length}-${layerId}-${drawingId}`, `${label}.clip`, holdOnly);
        }
        const drawingDetails = drawing.details === undefined ? details
          : compilePaintDetails(drawing.details, `${label}.details`, resolveColor);
        const drawingDetailTransform = drawing.detailTransform === undefined ? detailTransform : {
          ...detailTransform, ...transform(drawing.detailTransform, `${label}.detailTransform`, detailTransformFields),
        };
        const compiledDrawing = compileDrawing(drawing.shapes, drawingDetails, drawingDetailTransform,
          drawingClip, materials, label);
        layer.drawings.set(drawingId, compiledDrawing);
        if (compiledDrawing.hasPigment) layer.hasPigment = true;
        sources.set(drawingId, { shapes: drawing.shapes, clip: drawing.clip === undefined ? entry.clip : drawing.clip,
          details: drawingDetails, detailRecipes: drawing.details ?? detailRecipes, detailTransform: drawingDetailTransform, label: morphLabel });
        if (morph) {
          validateDrawingMorph(topology('default'), topology(drawingId), morphLabel);
        }
      }
      layer.prepareDrawingMorph = (from, to, label) => {
        assert(!heldDrawings.has(from) && !heldDrawings.has(to), label, 'holdOnly drawings cannot be blended');
        assert(isDeepStrictEqual(sources.get(from).detailRecipes, sources.get(to).detailRecipes),
          label, 'morph drawings must have matching details');
        validateDrawingMorph(topology(from), topology(to), label);
      };
      layer.blendDrawing = ({ from, to, weight }) => {
        const start = topology(from);
        const end = topology(to);
        const shapes = start.shapes.map((shape, index) => mixMorphShape(shape, end.shapes[index], weight));
        const activeClip = start.clip && mixMorphShape(start.clip, end.clip, weight);
        const clipId = activeClip && `${paintMarker}-morph-clip-${layerId}`;
        const activeClipMarkup = activeClip && compileShape(activeClip, materials, `${here}.clip`, { clipping: true }).markup;
        const clip = activeClip && { id: clipId, markup: activeClipMarkup };
        const fromSource = sources.get(from);
        const toSource = sources.get(to);
        const detailPose = fromSource.detailTransform === toSource.detailTransform ? fromSource.detailTransform
          : Object.fromEntries(detailTransformFields.map(field => {
            const start = fromSource.detailTransform[field];
            const end = toSource.detailTransform[field];
            return [field, start === end ? start : start * (1 - weight) + end * weight];
          }));
        const drawing = compileDrawing(shapes, fromSource.details, detailPose, clip, materials, here);
        if (clip) drawing.definition = `<clipPath id="${clip.id}" clipPathUnits="userSpaceOnUse">${clip.markup}</clipPath>`;
        return drawing;
      };
    }
    assert(interpolation !== 'morph' || layer.drawings?.size > 1, here, 'morph interpolation needs at least one named drawing');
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
  return { id: name, layers, layerIds, poseOrder, anchors, definitions: defs, pigmentDefinitions };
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

function inverseViewport(viewport, matrix) {
  const scale = Math.max(Math.abs(matrix.a), Math.abs(matrix.b), Math.abs(matrix.c), Math.abs(matrix.d));
  const a = matrix.a / scale;
  const b = matrix.b / scale;
  const c = matrix.c / scale;
  const d = matrix.d / scale;
  const determinant = a * d - b * c;
  if (!determinant) return undefined;
  const corners = [];
  for (const x of [viewport.x, viewport.x + viewport.width]) {
    for (const y of [viewport.y, viewport.y + viewport.height]) {
      const dx = (x - matrix.x) / scale;
      const dy = (y - matrix.y) / scale;
      corners.push({ x: (d * dx - c * dy) / determinant, y: (a * dy - b * dx) / determinant });
    }
  }
  const xs = corners.map(point => point.x);
  const ys = corners.map(point => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const width = Math.max(...xs) - x;
  const height = Math.max(...ys) - y;
  if ([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0) return { x, y, width, height };
}

function illuminateLayer(paint, lights, viewport, prefix, definitions, matrix, transform) {
  if (!lights?.length || !viewport) return paint;
  const { x, y, width, height } = viewport;
  const area = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  const maskAttributes = `${area} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse"`;

  const overlays = new Map();
  lights.forEach((light, index) => {
    const gradient = `${prefix}-${index}-falloff`;
    definitions.push(`<radialGradient id="${gradient}" gradientUnits="userSpaceOnUse" cx="${light.x}" cy="${light.y}" r="${light.radius}">` +
      `<stop offset="0" stop-color="${light.color}" stop-opacity="${light.strength}"/>` +
      `<stop offset="0.56" stop-color="${light.color}" stop-opacity="${light.strength * 0.41}"/>` +
      `<stop offset="1" stop-color="${light.color}" stop-opacity="0"/></radialGradient>`);
    let fill = `<rect ${area} fill="url(#${gradient})"/>`;
    if (light.shadows.length) {
      const shadow = `${prefix}-${index}-shadow`;
      const polygons = light.shadows.map(points => {
        const coordinates = points.map(point => `${point.x},${point.y}`).join(' ');
        return `<polygon points="${coordinates}" fill="#000"/>`;
      }).join('');
      definitions.push(`<mask id="${shadow}" ${maskAttributes} mask-type="luminance"><rect ${area} fill="#fff"/>${polygons}</mask>`);
      fill = `<g mask="url(#${shadow})">${fill}</g>`;
    }
    if (!overlays.has(light.zone)) overlays.set(light.zone, []);
    overlays.get(light.zone).push(fill);
  });
  const local = lights.some(light => light.zone?.softness > 0) ? inverseViewport(viewport, matrix) : undefined;
  const overlayArt = [...overlays].map(([zone, fills], index) => {
    const fill = fills.join('');
    if (!zone) return fill;
    const mask = `${prefix}-zone-${index}`;
    let geometry = zone.markup;
    if (local && zone.softness > 0) {
      const blur = `${mask}-blur`;
      const deviation = Math.min(zone.softness, 32 * Math.max(local.width, local.height), 3.4e38);
      const padding = 4 * deviation;
      const region = `x="${local.x - padding}" y="${local.y - padding}" ` +
        `width="${local.width + padding * 2}" height="${local.height + padding * 2}"`;
      definitions.push(`<filter id="${blur}" ${region} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse">` +
        `<feGaussianBlur stdDeviation="${deviation}"/></filter>`);
      geometry = `<g filter="url(#${blur})">${geometry}</g>`;
    }
    definitions.push(`<mask id="${mask}" ${maskAttributes} mask-type="alpha"><g transform="${transform}">${geometry}</g></mask>`);
    return `<g mask="url(#${mask})">${fill}</g>`;
  }).join('');
  const overlay = `${prefix}-overlay`;
  const filter = `${prefix}-on-paint`;
  definitions.push(`<g id="${overlay}" transform="translate(${-x} ${-y})">${overlayArt}</g>`,
    `<filter id="${filter}" ${area} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feImage href="#${overlay}" ${area} result="light"/>` +
    '<feComposite in="light" in2="SourceGraphic" operator="atop"/></filter>');
  return `<g filter="url(#${filter})">${paint}</g>`;
}

export function drawDrawnAsset({ compiled, matrices, opacity, drawings }, prefix = compiled.id, viewport, lighting,
    { layer: selectedLayer, role, pass, clipHasPaint, guardClips } = {}) {
  id(prefix, 'drawing prefix');
  if (opacity === 0) return '';
  const paintPrefix = `p${prefix.length}-${prefix}-`;
  const paintDefinitions = compiled.definitions.replaceAll(paintMarker, paintPrefix);
  const visiblePigments = new Set();
  const pigmentMarkup = names => names?.size ? `<defs>${Array.from(names, name =>
    `<image id="${paintPrefix}${name}" ${compiled.pigmentDefinitions.get(name)}/>`).join('')}</defs>` : '';
  // Resvg 2.6.2 aborts when an isolated opacity group's bounds do not
  // intersect its raster buffer. A transparent in-view rect contributes
  // bounds while leaving the group's compositing and output pixels intact.
  const area = viewport ? `x="${viewport.x}" y="${viewport.y}" width="${viewport.width}" height="${viewport.height}"`
    : 'x="0%" y="0%" width="100%" height="100%"';
  const guard = `<rect ${area} fill="#000" fill-opacity="0"/>`;
  const bounds = viewport ? guard : '';
  const fade = (content, amount) => amount < 1 ? `<g opacity="${amount}">${bounds}${content}</g>` : content;
  const dynamicDefinitions = [];
  const markup = compiled.layers.map(layer => {
    if (selectedLayer !== undefined && layer.id !== selectedLayer) return '';
    if (role !== undefined && layer.role !== role) return '';
    const world = matrices.get(layer.id);
    const { a, b, c, d, x, y, opacity } = world;
    if (opacity === 0) return '';
    const selection = drawings && Object.hasOwn(drawings, layer.id) ? drawings[layer.id] : undefined;
    const drawing = typeof selection === 'object' && layer.blendDrawing
      ? layer.blendDrawing(selection) : layer.drawings?.get(selection) ?? layer;
    const runs = pass === undefined ? drawing.runs : drawing.passes[pass];
    if (!runs.length) return '';
    const resolvePaths = drawing.rigPaths && resolveRigPaths(drawing.rigPaths, world, matrices);
    const matrix = `matrix(${a} ${b} ${c} ${d} ${x} ${y})`;
    const effects = lighting?.get(layer.id);
    const maskedReceiver = effects && (effects.length === 0 || effects.some(light => light.zone));
    const filter = layer.edgeSoftness > 0 ? `${paintPrefix}-soft-${layer.id.length}-${layer.id}` : undefined;
    let clip = drawing.clip?.replaceAll(paintMarker, paintPrefix);
    const guardedClip = clip && (filter || guardClips || maskedReceiver || layer.edgeZones?.length);
    if (guardedClip) {
      // Apply the world-space clip to an in-view guard so off-camera drawings still have raster bounds.
      clip = filter ? `${filter}-clip` : `${paintPrefix}-${guardClips ? 'onion' : 'zone'}-guard-${layer.id}`;
      dynamicDefinitions.push(`<clipPath id="${clip}" clipPathUnits="userSpaceOnUse" transform="${matrix}">${drawing.clipMarkup}</clipPath>`);
    } else if (drawing.definition) {
      dynamicDefinitions.push(drawing.definition.replaceAll(paintMarker, paintPrefix));
    }
    const content = runs.map(run => {
      const artMarkup = resolvePaths ? resolvePaths(run.markup) : run.markup;
      const paint = artMarkup.replaceAll(paintMarker, paintPrefix);
      const art = `<g transform="${matrix}">${paint}</g>`;
      if (clip && !guardedClip && clipHasPaint && !clipHasPaint(`${paintDefinitions}${pigmentMarkup(run.pigments)}${art}`)) {
        return '';
      }
      if (run.pigments) for (const name of run.pigments) visiblePigments.add(name);
      if (!clip) return fade(art, run.opacity);
      if (guardedClip) return fade(`<g clip-path="url(#${clip})">${guard}${art}</g>`, run.opacity);
      return fade(`<g transform="${matrix}" clip-path="url(#${clip})">${paint}</g>`, run.opacity);
    }).join('');
    const softened = filter ? `<g filter="url(#${filter})">${guard}${content}</g>` : content;
    if (filter) {
      // Beyond 32 frame widths or heights, even an opaque viewport blurs below 8-bit alpha precision.
      // Bound the SVG number so Resvg does not discard the blur on a single-precision overflow.
      const visibleLimit = viewport ? 32 * Math.max(viewport.width, viewport.height) : Infinity;
      const deviation = Math.min(layer.edgeSoftness, visibleLimit, 3.4e38);
      dynamicDefinitions.push(`<filter id="${filter}" ${area} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
        `<feGaussianBlur stdDeviation="${deviation}"/></filter>`);
    }
    const contours = softenEdgeZones(softened, layer.edgeZones, viewport,
      `${paintPrefix}-${layer.id.length}-${layer.id}`, dynamicDefinitions, matrix);
    const lit = illuminateLayer(contours, effects, viewport, `${paintPrefix}-light-${layer.id.length}-${layer.id}`,
      dynamicDefinitions, world, matrix);
    return fade(lit, opacity);
  }).join('');
  const dynamic = dynamicDefinitions.length ? `<defs>${dynamicDefinitions.join('')}</defs>` : '';
  return paintDefinitions + pigmentMarkup(visiblePigments) + dynamic + fade(markup, opacity);
}
