export const path = (d, fill, extra = {}) => ({ type: 'path', d, fill, ...extra });
export const ink = (d, stroke, strokeWidth = 1, opacity = 1) =>
  path(d, 'none', { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', opacity });
export const brush = (fill, points, opacity = 1) => ({ type: 'brush', fill, points, opacity });
export const ellipse = (cx, cy, rx, ry, fill, opacity = 1) =>
  ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });
export const circle = (cx, cy, r, fill, opacity = 1) => ({ type: 'circle', cx, cy, r, fill, opacity });
export const rect = (x, y, width, height, fill, rx = 0, opacity = 1) =>
  ({ type: 'rect', x, y, width, height, rx, fill, opacity });
export const layer = (id, shapes, rest = {}) => ({ id, shapes, ...rest });
export const linear = (x1, y1, x2, y2, entries) => ({
  type: 'linear', units: 'userSpaceOnUse', x1, y1, x2, y2,
  stops: entries.map(([offset, color, opacity]) => ({ offset, color, ...(opacity === undefined ? {} : { opacity }) })),
});
export const radial = (cx, cy, r, entries) => ({
  type: 'radial', units: 'userSpaceOnUse', cx, cy, r,
  stops: entries.map(([offset, color, opacity]) => ({ offset, color, ...(opacity === undefined ? {} : { opacity }) })),
});
export function grain(seed, x, y, width, height, colors, count, size = [0.35, 1.15], opacity = [0.12, 0.25]) {
  return { kind: 'grain', seed, count, bounds: { x, y, width, height }, colors, size, opacity };
}
export function random(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
