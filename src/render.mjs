import { Resvg } from '@resvg/resvg-js';

function escapeXml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function drawShape(shape) {
  const { type, id, x, y, fill } = shape;
  const style = `id="${escapeXml(id)}" fill="${escapeXml(fill)}"`;
  switch (type) {
    case 'circle':
      return `<circle ${style} cx="${x}" cy="${y}" r="${shape.r}"/>`;
    case 'rect':
      return `<rect ${style} x="${x}" y="${y}" width="${shape.w}" height="${shape.h}"/>`;
    case 'path':
      return `<path ${style} transform="translate(${x} ${y})" d="${escapeXml(shape.d)}" fill-rule="nonzero"/>`;
    default:
      throw new Error(`Unsupported shape: ${type}`);
  }
}

function svg(width, height, content, scale = 1) {
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Scale must be positive');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

function sceneContent(frame) {
  return [`<rect width="${frame.width}" height="${frame.height}" fill="${frame.bg}"/>`,
    ...frame.shapes.map(drawShape)].join('\n');
}

export function renderSvg(frame, scale = 1) {
  return svg(frame.width, frame.height, sceneContent(frame), scale);
}

export function renderPng(svgText) {
  const font = { loadSystemFonts: svgText.includes('<text '), defaultFontFamily: 'Arial' };
  return new Resvg(svgText, { font }).render().asPng();
}

// Each panel has its own viewport so geometry outside one canvas cannot
// paint into its neighbour. Prefix IDs to keep the combined SVG valid.
export function compareSvg(before, after, scale = 1) {
  const header = 44;
  const gap = 2;
  const width = before.width + gap + after.width;
  const height = header + Math.max(before.height, after.height);
  const panels = [before, after].map((frame, i) => {
    const x = i === 0 ? 0 : before.width + gap;
    const shapes = frame.shapes.map(shape => ({ ...shape, id: `panel${i}-${shape.id}` }));
    const label = i === 0 ? 'До правки' : 'После правки';
    return `<text x="${x + 16}" y="29" font-family="Arial, sans-serif" font-size="21" fill="white">${label}</text>
<svg x="${x}" y="${header}" width="${frame.width}" height="${frame.height}" overflow="hidden">${sceneContent({ ...frame, shapes })}</svg>`;
  });
  return svg(width, height, `<rect width="${width}" height="${height}" fill="#243441"/>${panels.join('\n')}`, scale);
}
