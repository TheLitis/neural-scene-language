export const styles = Object.freeze(['graphic', 'wash', 'painted']);

const colors = {
  dusk: ['#244958', '#a7a9a0', '#0d2333'],
  horizon: ['#64847c', '#d4cabe', '#598b8c'],
  haze: ['#7e9786', '#e3daca', '#94aaa0'],
  cloud: ['#365c62', '#b9b6aa', '#254959'],
  sea: ['#365e62', '#b1b8ae', '#284e5d'],
  headland: ['#264854', '#8d9b93', '#1d3d4b'],
  spray: ['#a4b9a1', '#eee2ce', '#a6c1b4'],
  night: ['#182c3f', '#7b8078', '#0b1927'],
  oak: ['#584e52', '#b8a595', '#413436'],
  endgrain: ['#816a60', '#8a7869', '#7e5a4b'],
  sill: ['#414a50', '#a7a397', '#2d3e47'],
  table: ['#48565b', '#a7a399', '#253a46'],
  tableLit: ['#826358', '#c8b49a', '#754736'],
  shadow: ['#292d3e', '#665b5e', '#201b27'],
  brass: ['#bb8259', '#a18061', '#af7450'],
  brassLit: ['#edb877', '#dfc398', '#ffd38a'],
  bronze: ['#654957', '#726b61', '#694346'],
  catchLight: ['#fbe5a0', '#fdf0be', '#fff0bd'],
  flame: ['#ffc063', '#d9a563', '#ffb75e'],
  cherry: ['#e18048', '#bd7953', '#f37e41'],
  paneInk: ['#374959', '#81918d', '#2b4957'],
  pane: ['#5b7b7c', '#b4c0b4', '#51716d'],
  paneLight: ['#9db7a1', '#eee3cc', '#acd4bf'],
  paneWarm: ['#c19c60', '#d6ac75', '#cf9560'],
  wool: ['#436277', '#8fa1a4', '#254255'],
  woolLit: ['#728a8e', '#bbc8bf', '#456775'],
  woolShade: ['#314a64', '#666f79', '#161f33'],
  woolBounce: ['#986d62', '#aa8570', '#7d564f'],
  stitch: ['#c6a37b', '#665d59', '#c29775'],
  skin: ['#d59b87', '#e5c4aa', '#d39a82'],
  skinLit: ['#ffcc9e', '#fce4c5', '#ffd2a0'],
  skinCool: ['#c5a5a3', '#c1aaa4', '#a47880'],
  skinShade: ['#ad6d6f', '#ac8277', '#8f555f'],
  skinCore: ['#773f5a', '#80646a', '#5d354c'],
  skinInk: ['#613955', '#645557', '#53374c'],
  nail: ['#eab29e', '#ebc7ab', '#e1a79a'],
  paper: ['#ceb28c', '#e2d3bb', '#b99576'],
};

export function paletteFor(style) {
  const index = styles.indexOf(style);
  if (index < 0) throw new Error(`Unknown Lantern Seed treatment "${style}"`);
  return Object.fromEntries(Object.entries(colors).map(([role, choices]) => [role, choices[index]]));
}

export const slot = name => `$${name}`;
export const lin = (x1, y1, x2, y2, ...stops) => ({
  type: 'linear', units: 'userSpaceOnUse', x1, y1, x2, y2,
  stops: stops.map(([offset, color, opacity]) => ({ offset, color: slot(color), opacity })),
});
export const rad = (cx, cy, r, ...stops) => ({
  type: 'radial', units: 'userSpaceOnUse', cx, cy, r,
  stops: stops.map(([offset, color, opacity]) => ({ offset, color: slot(color), opacity })),
});
export const path = (d, fill, opacity) => ({ type: 'path', d, fill, opacity });
export const ink = (d, stroke, strokeWidth, opacity) => ({
  type: 'path', d, fill: 'none', stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', opacity,
});
export const box = (x, y, width, height, fill, opacity) => ({ type: 'rect', x, y, width, height, fill, opacity });
export const oval = (cx, cy, rx, ry, fill, opacity) => ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });
export const brush = (points, fill, opacity) => ({ type: 'brush', points, fill, opacity });
export const texture = (kind, seed, count, [x, y, width, height], roles, size, opacity, angle) => ({
  kind, seed, count, bounds: { x, y, width, height }, colors: roles.map(slot), size, opacity, angle,
});

export function layer(id, role, shapes, controls = {}) {
  return { id, role, shapes, ...controls };
}

export const at = (event, offset) => ({ event, offset });
export const between = (start, end, fraction) => ({ between: [start, end], fraction });
export const ignition = (offset = 0) => at('drop', Number((.405 + offset).toFixed(4)));
