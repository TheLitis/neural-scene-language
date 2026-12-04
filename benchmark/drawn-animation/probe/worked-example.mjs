// Runnable unrelated still. Save as submission/still.mjs to render with node render.mjs.
// This still draws a coastal boulder using different marks for form, texture and shadow.
export function makeProject() {
  const silhouette = 'M 102 166 Q 106 124 146 84 L 198 63 Q 239 70 257 104 L 275 166 Z';
  return {
    width: 384, height: 256, fps: 24, duration: 1, background: '#dddacf', events: {},
    assets: {
      shore: { layers: [{
        id: 'shore',
        shapes: [{ type: 'rect', x: 0, y: 145, width: 384, height: 111, fill: '#d1bc9e' },
          // Resolved geometry gives the shadow a defined edge and direction.
          { type: 'path', d: 'M 105 165 L 273 158 L 327 178 L 309 190 L 196 184 Z', fill: '#9b806f' },
          { type: 'ellipse', cx: 191, cy: 167, rx: 85, ry: 5, fill: '#766355' }],
      }] },
      boulder: { layers: [{
        id: 'stone',
        clip: { type: 'path', d: silhouette },
        shapes: [{ type: 'path', d: silhouette, fill: '#8b9090' },
          { type: 'path', d: 'M 199 63 L 256 99 L 281 177 L 149 177 L 182 130 Z', fill: '#646b71' },
          // Each knot is [x, y, full width]. The first and last taper.
          { type: 'brush', points: [[114, 139, 0], [127, 121, 3], [153, 107, 6], [177, 105, 3], [190, 99, 0]],
            fill: '#c4bfaf' }],
        details: [{ kind: 'grain', seed: 'coast', count: 100,
          bounds: { x: 100, y: 65, width: 180, height: 102 },
          colors: ['#ebe0c6', '#1d333e'], size: [1, 3], opacity: [.12, .30] }],
      }] },
    },
    actors: [{ id: 'shore', asset: 'shore' }, { id: 'boulder', asset: 'boulder' }],
    shots: [{ id: 'still', start: 0, camera: { x: 0, y: 0, width: 384 } }],
  };
}

