export const path = (d, fill, style = {}) => ({ type: 'path', d, fill, ...style });
export const ink = (d, stroke, strokeWidth = 2, opacity = 1) =>
  path(d, 'none', { stroke, strokeWidth, opacity, strokeLinecap: 'round', strokeLinejoin: 'round' });
export const shape = (d, fill, stroke = '#202332', strokeWidth = 3) =>
  path(d, fill, { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' });
export const ellipse = (cx, cy, rx, ry, fill, opacity = 1) =>
  ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });
export const dot = (cx, cy, r, fill, opacity = 1) =>
  ({ type: 'circle', cx, cy, r, fill, opacity });
export const rect = (x, y, width, height, fill, opacity = 1) =>
  ({ type: 'rect', x, y, width, height, fill, opacity });
export const layer = (id, shapes, extra = {}) => ({ id, shapes, ...extra });
export const linear = (colors, coordinates = { x1: 0, x2: 0, y1: 0, y2: 1 }) => ({
  type: 'linear', ...coordinates, stops: colors.map(([offset, color, opacity]) => ({ offset, color, opacity })),
});
export const radial = (colors, coordinates = {}) => ({
  type: 'radial', ...coordinates, stops: colors.map(([offset, color, opacity]) => ({ offset, color, opacity })),
});
export const grain = (seed, count, x, y, width, height, colors, size, opacity, kind = 'grain', angle) =>
  ({ seed, count, bounds: { x, y, width, height }, colors, size, opacity, kind, angle });
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const after = offset => ({ event: 'release', offset });
export const wait = fraction => ({ between: ['brace', 'release'], fraction });
export const key = (at, value, ease = 'smooth') => ({ at, value, ease });
export const foot = { x: 476, y: 582 };
export const wick = { x: 817, y: 521 };

