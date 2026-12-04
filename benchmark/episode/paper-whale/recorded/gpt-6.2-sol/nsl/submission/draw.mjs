export const path = (d, fill, more = {}) => ({ type: 'path', d, fill, ...more });
export const line = (d, stroke, strokeWidth = 1, opacity = 1) =>
  path(d, 'none', { stroke, strokeWidth, opacity, strokeLinecap: 'round', strokeLinejoin: 'round' });
export const rect = (x, y, width, height, fill, more = {}) =>
  ({ type: 'rect', x, y, width, height, fill, ...more });
export const ellipse = (cx, cy, rx, ry, fill, more = {}) =>
  ({ type: 'ellipse', cx, cy, rx, ry, fill, ...more });
export const dot = (cx, cy, r, fill, more = {}) => ({ type: 'circle', cx, cy, r, fill, ...more });
export const layer = (id, shapes, more = {}) => ({ id, shapes, ...more });
export const gradient = (top, bottom, diagonal = false) => ({
  type: 'linear', x1: '0%', y1: '0%', x2: diagonal ? '100%' : '0%', y2: '100%',
  stops: [{ offset: 0, color: top }, { offset: 1, color: bottom }],
});
export const grain = (seed, count, x, y, width, height, colors, opacity = [0.07, 0.22], size = [1, 3]) =>
  ({ kind: 'grain', seed, count, bounds: { x, y, width, height }, colors, opacity, size });
