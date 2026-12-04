export const path = (d, fill, extra = {}) => ({ type: 'path', d, fill, ...extra });
export const rect = (x, y, width, height, fill, extra = {}) => ({ type: 'rect', x, y, width, height, fill, ...extra });
export const oval = (cx, cy, rx, ry, fill, extra = {}) => ({ type: 'ellipse', cx, cy, rx, ry, fill, ...extra });
export const dot = (cx, cy, r, fill, extra = {}) => ({ type: 'circle', cx, cy, r, fill, ...extra });
export const line = (d, stroke, strokeWidth = 1, opacity = 1) =>
  path(d, 'none', { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', opacity });
export const edged = (d, fill, stroke, strokeWidth = 2) =>
  path(d, fill, { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' });
export const layer = (id, shapes, extra = {}) => ({ id, shapes, ...extra });
export const drawings = entries => Object.fromEntries(
  Object.entries(entries).map(([name, shapes]) => [name, { shapes }]));
export const linear = (colors, axis = { x1: '0%', y1: '0%', x2: '0%', y2: '100%' }) => ({
  type: 'linear', ...axis,
  stops: colors.map(([offset, color, opacity]) => ({ offset, color, ...(opacity === undefined ? {} : { opacity }) })),
});
export const grain = (seed, count, x, y, width, height, colors, size = [0.8, 3.2], opacity = [0.08, 0.26]) => ({
  kind: 'grain', seed, count, bounds: { x, y, width, height }, colors, size, opacity,
});
