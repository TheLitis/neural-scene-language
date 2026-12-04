import { renderPng } from './render.mjs';

const thumbnailEdge = 320;
const layerReference = /^([A-Za-z_][\w-]*)\.([A-Za-z_][\w-]*)$/;
const luminance = '0.2126 0.7152 0.0722 0 0';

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
  const isMorph = typeof selection === 'object';
  const drawing = isMorph ? { kind: 'morph', ...selection } : { kind: 'drawing', id: selection };
  // Morph topology validation requires the endpoints to have matching shape counts and clips.
  const authored = source.drawings?.get(isMorph ? selection.from : selection) ?? source;
  const scale = width / viewport.width;
  const { a, b, c, d, x, y, opacity } = pose.matrices.get(id);
  const localToPixel = [a * scale, b * scale, c * scale, d * scale, (x - viewport.x) * scale, (y - viewport.y) * scale];
  return { actor, asset: pose.compiled.id, id, source: layer, parent: source.parent ?? null,
    opacity: pose.opacity * opacity, drawing, shapeCount: authored.shapeCount, clipped: Boolean(authored.clip), localToPixel };
}

function rasterSvg(width, height, viewBox, artwork) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}" preserveAspectRatio="none">${artwork}</svg>`;
}

export function renderProjectReview(scene, { time = 0, crop, layer } = {}) {
  const { width, height } = scene;
  const region = pixelCrop(crop, width, height);
  const frame = scene.frame(time);
  const viewport = { ...frame.viewport, height: frame.viewport.width * (height / width) };
  const selected = layerView(layer, frame, viewport, width);
  const scope = selected ? { actor: selected.actor, layer: selected.id } : {};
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
  for (const pass of ['ink', 'paint']) {
    images[`${pass}.png`] = renderPng(scene.svgFrame(frame, pass, { ...scope, pass }));
  }

  const actors = frame.drawn.map(([id, { compiled }]) => ({
    id, asset: compiled.id, layers: compiled.layers.map(layer => layer.id),
  }));
  const view = { time: frame.time, shot: frame.shot, dimensions, viewport, crop: region, layer: selected, thumbnail, actors };
  return { images, view };
}
