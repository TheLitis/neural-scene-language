export function path(d, fill, stroke, strokeWidth = 1, opacity = 1) {
  return {
    type: 'path', d, fill, opacity,
    ...(stroke && { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }),
  };
}

export const line = (d, color, width = 1, opacity = 1) => path(d, 'none', color, width, opacity);
export const box = (x, y, width, height, fill, opacity = 1) =>
  ({ type: 'rect', x, y, width, height, fill, opacity });
export const oval = (cx, cy, rx, ry, fill, opacity = 1) =>
  ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });
export const brush = (fill, points, opacity = 1) => ({ type: 'brush', fill, points, opacity });
export const layer = (id, shapes = [], extra = {}) => ({ id, shapes, ...extra });
export const joint = (id, x, y, parent) => layer(id, [], {
  transform: { x, y }, ...(parent && { parent }),
});

export function contour(commands, fill, stroke, strokeWidth = 1.5, opacity = 1) {
  return {
    type: 'rigPath', commands, fill, opacity,
    ...(stroke && { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }),
  };
}

export const between = (a, b, mix = 0.5) => ({ a, b, mix });
export const at = id => (x, y) => [id, x, y];
export const mark = (layer, x, y) => ({ layer, x, y });

export function stops(rows) {
  return rows.map(([offset, color, opacity = 1]) => ({ offset, color, opacity }));
}

export function linear(x1, y1, x2, y2, rows) {
  return { type: 'linear', x1, y1, x2, y2, units: 'userSpaceOnUse', stops: stops(rows) };
}

export function radial(rows) {
  return { type: 'radial', stops: stops(rows) };
}

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const xy = (id, [x, y], rotation) => ({
  [`parts.${id}.x`]: x, [`parts.${id}.y`]: y,
  ...(rotation !== undefined && { [`parts.${id}.rotation`]: rotation }),
});
export const turn = (id, rotation) => ({ [`parts.${id}.rotation`]: rotation });
export const show = (id, opacity) => ({ [`parts.${id}.opacity`]: opacity });

export function poses(rows) {
  const library = {};
  const beats = rows.map(([time, name, channels, ease]) => {
    library[name] = channels;
    return { at: time, pose: name, ...(ease && { ease }) };
  });
  return { poses: library, beats };
}

export const exposure = rows => rows.map(([time, drawing, ease]) => ({
  at: time, drawing, ...(ease && { interpolation: 'morph', ease }),
}));

export function motionTracks(id, rows, fields = ['x', 'y']) {
  return Object.fromEntries(fields.map((field, index) => [
    `parts.${id}.${field}`,
    rows.map(([time, ...values]) => ({
      at: time, value: values[index], ease: values[fields.length] ?? 'linear',
    })),
  ]));
}
