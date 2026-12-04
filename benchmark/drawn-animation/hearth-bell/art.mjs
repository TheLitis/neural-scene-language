import { brush, ink, layer, oval, path } from '../production/art.mjs';

export { brush, ink, layer, oval, path };

export const maskPath = d => ({ type: 'path', d });
export const maskOval = (cx, cy, rx, ry) => ({ type: 'ellipse', cx, cy, rx, ry });

export const gradient = (x1, y1, x2, y2, ...stops) => ({
  type: 'linear', units: 'userSpaceOnUse', x1, y1, x2, y2,
  stops: stops.map(([offset, color, opacity]) => ({ offset, color, opacity })),
});

export const radial = (cx, cy, r, ...stops) => ({
  type: 'radial', units: 'userSpaceOnUse', cx, cy, r,
  stops: stops.map(([offset, color, opacity]) => ({ offset, color, opacity })),
});

export function pigment(seed, count, [x, y, width, height], colors, size, opacity, kind = 'grain') {
  return { kind, seed, count, bounds: { x, y, width, height }, colors, size, opacity };
}

export const crease = (d, opacity = 0.62) => ink(d, '#39303b', 1.65, opacity);
export const thread = (d, opacity = 0.65) => ink(d, '#bc956e', 0.9, opacity);
