import { Resvg } from '@resvg/resvg-js';

function escapeXml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function drawShape(shape) {
  const { type, id, x, y, fill } = shape;
  const shapeId = escapeXml(id);
  const color = escapeXml(fill);
  const style = `id="${shapeId}" fill="${color}"`;
  switch (type) {
    case 'circle':
      return `<circle ${style} cx="${x}" cy="${y}" r="${shape.r}"/>`;
    case 'rect':
      return `<rect ${style} x="${x}" y="${y}" width="${shape.w}" height="${shape.h}"/>`;
    case 'path':
      return `<path ${style} transform="translate(${x} ${y})" d="${escapeXml(shape.d)}" fill-rule="nonzero"/>`;
    case 'segment':
      return `<line id="${shapeId}" x1="${x}" y1="${y}" x2="${shape.x2}" y2="${shape.y2}" stroke="${color}" stroke-width="${shape.w}" stroke-linecap="round"/>`;
    case 'glow': {
      const gradient = `${shapeId}-gradient`;
      const stops = [[0, 0.95], [0.22, 0.46], [0.56, 0.12], [0.79, 0.025], [1, 0]];
      const colors = stops.map(([offset, opacity]) =>
        `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('');
      return `<defs><radialGradient id="${gradient}">${colors}</radialGradient></defs>` +
        `<circle id="${shapeId}" cx="${x}" cy="${y}" r="${shape.r}" fill="url(#${gradient})"/>`;
    }
    default:
      throw new Error(`Unsupported shape: ${type}`);
  }
}

function viewportBounds(viewport) {
  const { x, y, width, height } = viewport;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0)
    throw new RangeError('Viewport requires finite coordinates and positive dimensions');
  return `${x} ${y} ${width} ${height}`;
}

function svg(width, height, content, scale = 1, viewport) {
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Scale must be positive');
  const viewBox = viewport ? viewportBounds(viewport) : `0 0 ${width} ${height}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="${viewBox}">${content}</svg>`;
}

function sceneContent(frame) {
  return [`<rect width="${frame.width}" height="${frame.height}" fill="${frame.bg}"/>`,
    ...frame.shapes.map(drawShape)].join('\n');
}

export function renderSvg(frame, scale = 1, viewport) {
  return svg(frame.width, frame.height, sceneContent(frame), scale, viewport);
}

export function renderPng(svgText) {
  const font = { loadSystemFonts: svgText.includes('<text '), defaultFontFamily: 'Arial' };
  return new Resvg(svgText, { font }).render().asPng();
}

// Each panel has its own viewport so geometry outside one canvas cannot
// paint into its neighbour. Prefix IDs to keep the combined SVG valid.
export function compareSvg(before, after, scale = 1, viewport) {
  const header = 44;
  const gap = 2;
  const width = before.width + gap + after.width;
  const height = header + Math.max(before.height, after.height);
  const viewBox = viewport ? ` viewBox="${viewportBounds(viewport)}"` : '';
  const panels = [before, after].map((frame, i) => {
    const x = i === 0 ? 0 : before.width + gap;
    const shapes = frame.shapes.map(shape => ({ ...shape, id: `panel${i}-${shape.id}` }));
    const label = i === 0 ? 'Before edit' : 'After edit';
    return `<text x="${x + 16}" y="29" font-family="Arial, sans-serif" font-size="21" fill="white">${label}</text>
<svg x="${x}" y="${header}" width="${frame.width}" height="${frame.height}"${viewBox} overflow="hidden">${sceneContent({ ...frame, shapes })}</svg>`;
  });
  return svg(width, height, `<rect width="${width}" height="${height}" fill="#243441"/>${panels.join('\n')}`, scale);
}
