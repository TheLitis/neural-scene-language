import { describeDrawing } from './project-exposures.mjs';
import { rational as q } from './rational.mjs';
import { renderPng } from './render.mjs';

const thumbnailEdge = 320;
const layerReference = /^([A-Za-z_][\w-]*)\.([A-Za-z_][\w-]*)$/;
const luminance = '0.2126 0.7152 0.0722 0 0';
const onionColors = { before: '#e25362', after: '#429fca' };
const onionOpacity = 0.45;

function pixelCrop(crop, frameWidth, frameHeight) {
  if (crop === undefined) return null;
  const { x, y, width, height } = crop ?? {};
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
      x > frameWidth - width || y > frameHeight - height) {
    throw new RangeError('Review crop must use integer x, y, width, height within the frame');
  }
  return { x, y, width, height };
}

function layerView(layer, { drawn }, viewport, width) {
  if (layer === undefined) return null;
  const match = typeof layer === 'string' && layerReference.exec(layer);
  if (!match) throw new RangeError('Review layer must reference actor.layer');
  const [, actor, id] = match;
  const pose = drawn.find(([name]) => name === actor)?.[1];
  const source = pose?.compiled.layers.find(candidate => candidate.id === id);
  if (!source) throw new RangeError(`Unknown review layer ${layer}`);

  const selection = pose.drawings && Object.hasOwn(pose.drawings, id) ? pose.drawings[id] : 'default';
  const drawing = describeDrawing(selection);
  // Morph topology validation requires the endpoints to have matching shape counts and clips.
  const authored = source.drawings?.get(drawing.kind === 'morph' ? drawing.from : drawing.id) ?? source;
  const pigments = new Set(authored.runs.flatMap(run => run.pigments ? [...run.pigments] : []));
  const edgeZones = source.edgeZones?.map(({ id, radius, feather }) => ({ id, radius, feather }));
  const scale = width / viewport.width;
  const { a, b, c, d, x, y, opacity } = pose.matrices.get(id);
  const localToPixel = [a * scale, b * scale, c * scale, d * scale, (x - viewport.x) * scale, (y - viewport.y) * scale];
  return { actor, asset: pose.compiled.id, id, source: layer, parent: source.parent ?? null,
    ...(source.role === undefined ? {} : { role: source.role }),
    ...(pigments.size ? { pigments: [...pigments] } : {}),
    ...(edgeZones?.length ? { edgeZones } : {}),
    opacity: pose.opacity * opacity, drawing, shapeCount: authored.shapeCount, clipped: Boolean(authored.clip), localToPixel };
}

function rasterSvg(width, height, viewBox, artwork) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}" preserveAspectRatio="none">${artwork}</svg>`;
}

function neighborFrames(scene, time, neighbors) {
  if (neighbors === undefined) return [];
  if (!neighbors || typeof neighbors !== 'object' || Array.isArray(neighbors) ||
      Object.keys(neighbors).some(key => !Object.hasOwn(onionColors, key))) {
    throw new RangeError('Review neighbors must contain before and/or after times');
  }
  const frames = [];
  for (const direction of Object.keys(onionColors)) {
    const at = neighbors[direction];
    if (at === undefined) continue;
    if (!Number.isFinite(at) || at < 0 || at > scene.duration || (direction === 'before' ? at >= time : at <= time)) {
      throw new RangeError(`Review ${direction} time must be within the episode and strictly ${direction} the current time`);
    }
    frames.push([direction, scene.frame(at)]);
  }
  return frames;
}

function renderOnion(scene, frame, neighbors, scope) {
  const { width, height } = scene;
  const render = (sample, name, guardClips = false) => scene.svgFrame({ ...sample, viewport: frame.viewport }, name,
    { ...scope, background: false, guardClips });
  const ghosts = neighbors.map(([direction, sample]) => {
    const filter = `onion-tint-${direction}`;
    const rgb = onionColors[direction].slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
    const matrix = rgb.map(channel => `0 0 0 0 ${channel}`).join(' ') + ` 0 0 0 ${onionOpacity} 0`;
    return `<defs><filter id="${filter}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
      `<feColorMatrix type="matrix" values="${matrix}"/></filter></defs>` +
      `<g filter="url(#${filter})">${render(sample, `onion-${direction}`, true)}</g>`;
  });
  return renderPng(rasterSvg(width, height, `0 0 ${width} ${height}`, ghosts.join('') + render(frame, 'onion-current')));
}

function motionSheet(samples, dimensions, imageKey) {
  const { width, height } = dimensions;
  const scale = Math.min(1, 384 / Math.max(width, height));
  const imageWidth = Math.max(1, Math.round(width * scale));
  const imageHeight = Math.max(1, Math.round(height * scale));
  const cellWidth = Math.max(106, imageWidth);
  const rowHeight = imageHeight + 24;
  const columns = Math.min(samples.length, 3);
  const sheetWidth = cellWidth * columns;
  const sheetHeight = rowHeight * Math.ceil(samples.length / columns);
  const markup = samples.map(({ index, frame, [imageKey]: png }, i) => {
    const x = i % columns * cellWidth;
    const y = Math.floor(i / columns) * rowHeight;
    return `<image x="${x + (cellWidth - imageWidth) / 2}" y="${y}" width="${imageWidth}" height="${imageHeight}" ` +
      `href="data:image/png;base64,${png.toString('base64')}"/>` +
      `<text x="${x + 7}" y="${y + imageHeight + 16}" fill="#f3f5f7" ` +
      `font-family="Arial, sans-serif" font-size="12">${index} · ${frame.time.toFixed(3)}s</text>`;
  }).join('');
  return renderPng(rasterSvg(sheetWidth, sheetHeight, `0 0 ${sheetWidth} ${sheetHeight}`,
    '<rect width="100%" height="100%" fill="#141921"/>' + markup));
}

function measureAnchorSteps(scene, anchor, count, timeFor) {
  const match = typeof anchor === 'string' && layerReference.exec(anchor);
  if (!match) throw new RangeError('Motion review anchor must reference actor.anchor');
  const [, actor, point] = match;
  const result = { anchor, samples: count, cutsSkipped: 0, maxWorldStep: null, maxScreenStep: null };
  let previous;
  for (let index = 0; index < count; index++) {
    const time = q.toNumber(timeFor(index));
    const { drawn, viewport, shot } = scene.frame(time);
    const pose = drawn.find(([name]) => name === actor)?.[1];
    if (!pose || !Object.hasOwn(pose.anchors, point)) throw new RangeError(`Unknown motion review anchor ${anchor}`);
    const world = pose.anchors[point];
    const scale = scene.width / viewport.width;
    const screen = { x: (world.x - viewport.x) * scale, y: (world.y - viewport.y) * scale };
    if (previous && shot !== previous.shot) {
      result.cutsSkipped++;
    } else if (previous) {
      for (const [field, before, after] of [
        ['maxWorldStep', previous.world, world],
        ['maxScreenStep', previous.screen, screen],
      ]) {
        const distance = Math.hypot(after.x - before.x, after.y - before.y);
        if (!result[field] || distance > result[field].distance) {
          result[field] = { distance, from: { index: index - 1, time: previous.time }, to: { index, time }, shot };
        }
      }
    }
    previous = { time, shot, world, screen };
  }
  return result;
}

export function renderProjectMotionReview(scene, { from, to, crop, layer, anchor, samples = 6 } = {}) {
  const { width, height, fps } = scene;
  if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to > scene.duration || from >= to) {
    throw new RangeError('Motion review range must increase within the episode');
  }
  if (!Number.isSafeInteger(samples) || samples < 2 || samples > 12) {
    throw new RangeError('Motion review samples must be an integer from 2 to 12');
  }
  const region = pixelCrop(crop, width, height);
  const start = q.from(from);
  const durationExact = q.format(q.sub(q.from(to), start));
  const { n, d } = q.from(durationExact);
  const count = (n * BigInt(fps) + d - 1n) / d;
  if (count > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Motion review frame count exceeds supported range');
  const size = Math.min(samples, Number(count));
  const timeFor = index => q.add(start, q.from(`${index}/${fps}`));
  const motion = anchor === undefined ? undefined : measureAnchorSteps(scene, anchor, Number(count), timeFor);
  const cropPng = png => {
    if (!region) return png;
    return renderPng(rasterSvg(region.width, region.height,
      `${region.x} ${region.y} ${region.width} ${region.height}`,
      `<image width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/>`));
  };
  const selectedFrames = Array.from({ length: size }, (_, i) => {
    const steps = BigInt(size - 1);
    const index = size === 1 ? 0 : Number((BigInt(i) * (count - 1n) + steps / 2n) / steps);
    const frame = scene.frame(q.toNumber(timeFor(index)));
    const selection = layerView(layer, frame, frame.viewport, width);
    const full = renderPng(scene.svgFrame(frame));
    const item = { index, frame, selection, full, detail: cropPng(full) };
    if (selection) {
      const scope = { actor: selection.actor, layer: selection.id };
      const neighbors = [];
      for (const [direction, adjacent] of [['before', index - 1], ['after', index + 1]]) {
        if (adjacent < 0 || adjacent >= Number(count)) continue;
        const nearby = scene.frame(q.toNumber(timeFor(adjacent)));
        if (nearby.shot === frame.shot) neighbors.push([direction, nearby]);
      }
      item.onion = cropPng(renderOnion(scene, frame, neighbors, scope));
    }
    return item;
  });
  const dimensions = { width, height };
  const images = { 'contact.png': motionSheet(selectedFrames, dimensions, 'full') };
  if (region) images['detail.png'] = motionSheet(selectedFrames, region, 'detail');
  if (layer !== undefined) images['onion.png'] = motionSheet(selectedFrames, region ?? dimensions, 'onion');
  const view = {
    dimensions, videoDimensions: { width: width + width % 2, height: height + height % 2 },
    fps, range: { from, to }, crop: region, layer: layer ?? null, frameCount: Number(count),
    ...(motion ? { motion } : {}),
    frames: selectedFrames.map(({ index, frame, selection }) =>
      ({ index, time: frame.time, shot: frame.shot, ...(selection ? { layer: selection } : {}) })),
  };
  return { images, view, clip: {
    format: { ...dimensions, fps, durationExact },
    svgAt: offset => scene.svg(q.toNumber(q.add(start, q.from(offset)))),
  } };
}

export function renderProjectReview(scene, { time = 0, crop, layer, neighbors, role } = {}) {
  const { width, height } = scene;
  const region = pixelCrop(crop, width, height);
  const frame = scene.frame(time);
  const viewport = { ...frame.viewport, height: frame.viewport.width * (height / width) };
  const selected = layerView(layer, frame, viewport, width);
  const scope = selected ? { actor: selected.actor, layer: selected.id } : {};
  if (role !== undefined && !frame.drawn.some(([actor, pose]) => (!selected || actor === selected.actor) &&
      pose.compiled.layers.some(candidate => candidate.role === role && (!selected || candidate.id === selected.id)))) {
    throw new RangeError(`Unknown review role ${role}${layer === undefined ? '' : ` for ${layer}`}`);
  }
  const samples = neighborFrames(scene, time, neighbors);
  const dimensions = { width, height };
  const frameViewBox = `0 0 ${width} ${height}`;
  const full = renderPng(scene.svgFrame(frame));
  const source = `<image width="${width}" height="${height}" href="data:image/png;base64,${full.toString('base64')}"/>`;
  const scale = Math.min(1, thumbnailEdge / Math.max(width, height));
  const thumbnail = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  const gray = `<defs><filter id="values" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feColorMatrix type="matrix" values="${luminance} ${luminance} ${luminance} 0 0 0 1 0"/></filter></defs>` +
    `<g filter="url(#values)">${source}</g>`;
  const images = {
    'frame.png': full,
    'thumbnail.png': scale === 1 ? full : renderPng(rasterSvg(thumbnail.width, thumbnail.height, frameViewBox, source)),
    'values.png': renderPng(rasterSvg(width, height, frameViewBox, gray)),
  };
  if (region) {
    const { x, y, width, height } = region;
    images['crop.png'] = renderPng(rasterSvg(width, height, `${x} ${y} ${width} ${height}`, source));
  }
  if (selected) images['layer.png'] = renderPng(scene.svgFrame(frame, 'layer', scope));
  if (role !== undefined) images['role.png'] = renderPng(scene.svgFrame(frame, 'role', { ...scope, role }));
  for (const pass of ['ink', 'paint']) {
    images[`${pass}.png`] = renderPng(scene.svgFrame(frame, pass, { ...scope, pass }));
  }

  const roles = new Map();
  const actors = frame.drawn.map(([id, { compiled }]) => {
    for (const layer of compiled.layers) {
      if (layer.role === undefined) continue;
      if (!roles.has(layer.role)) roles.set(layer.role, []);
      roles.get(layer.role).push(`${id}.${layer.id}`);
    }
    return { id, asset: compiled.id, layers: compiled.layers.map(layer => layer.id) };
  });
  const view = { time: frame.time, shot: frame.shot, dimensions, viewport, crop: region, layer: selected, thumbnail, actors };
  if (roles.size) view.roles = Object.fromEntries(roles);
  if (role !== undefined) view.role = role;
  if (samples.length) {
    images['onion.png'] = renderOnion(scene, frame, samples, { ...scope, role });
    view.onion = { registration: 'current-camera', ...Object.fromEntries(samples.map(([direction, sample]) => [direction, {
      time: sample.time, shot: sample.shot, color: onionColors[direction], opacity: onionOpacity,
      ...(selected ? { layer: layerView(layer, sample, viewport, width) } : {}),
    }])) };
  }
  return { images, view };
}
