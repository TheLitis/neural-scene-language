import { renderSvg } from '../../../../src/render.mjs';

const ink = '#171822';
const paper = '#FFF0BA';
const copper = ['#27202A', '#542B37', '#91463F', '#CA6350', '#F3A66D', paper];
const verdigris = ['#141D2B', '#24404A', '#35636A', '#519487', '#A9D0A1', '#F0E6AD'];
const bands = [31, 58, 84, 121, 177];

const washes = new Map(Object.entries({
  ceiling: 'night',
  left_wall: 'brick',
  wall_lower_l: 'brickShadow',
  right_wall: 'paint',
  wall_lower_r: 'paintShadow',
  window_recess: 'glass',
  window_cool: 'glassShade',
  floor: 'ground',
  floor_walk: 'walkway',
  floor_light: 'warmFloor',
  floor_cool: 'coldFloor',
  shutter: 'steel',
  shutter_dark: 'steelDark',
  body_front: 'jacket',
}));

const accents = new Map(Object.entries({
  scarf: '#F07842', scarf_tail: '#D94A39', scarf_highlight: '#F7AB55',
  face_skin: '#F3C385', face_umber: '#C77A54', face_mask: '#A95240',
  l_spot_core: paper, l_spot_glow: '#ED5738', r_spot_core: '#C6E5A7',
  r_spot_glow: '#70AF87', rail_far: '#A6AB83', rail_near: '#738A78',
  lantern_glass: '#FFB257', lantern_halo: '#E57039', lantern_core: paper,
  handle: '#E2AE73', fingers: '#E0A365', hand: '#512F37',
  shutter_rim: '#C5A26F', shutter_brass: '#EDB775', window_haze: '#719F79',
  amber_reflection: '#DD663F', cold_reflection: '#649381',
}));

const courier = /^(?:nina_|leg_(?:away|near|rim)$|boot_(?:left|right)|backpack|body_(?:main|front|back|zip|reflector)|webbing|buckle|jacket_|scarf|hood|face_(?:skin|umber|mask)|cue$|sleeve_|wrist_left|glove_left|lantern_|hand$|fingers$)/;
const straightWarm = /^(?:left_|l_spot|roof_rim|floor_sheen$)/;
const deepShadow = /^(?:foreground_[lr]$|wall_lower_shadow|shadow\d|nina_shadow|gate_lintel$)/;
const contours = ['body_main', 'body1', 'body2', 'body3', 'hood_shadow', 'leg_away',
  'leg_near', 'backpack', 'boot_left', 'boot_right', 'skull1', 'skull2', 'skull3', 'hand'];

function brightness(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16));
  return red * 0.21 + green * 0.72 + blue * 0.07;
}

function colorFor({ id, fill }) {
  if (accents.has(id)) return accents.get(id);
  if (deepShadow.test(id)) return ink;
  if (/^eye[123]$/.test(id)) return '#E0F1B3';
  const tone = brightness(fill);
  const index = bands.findIndex(limit => tone < limit);
  const scale = courier.test(id) || straightWarm.test(id) ? copper : verdigris;
  return scale[index < 0 ? scale.length - 1 : index];
}

const screens = {
  night: ['#201D2A', '#5D434B', 0.22, 8],
  brick: ['#6F3742', '#DD8160', 0.32, 7],
  brickShadow: ['#542D3B', '#CB6955', 0.25, 7],
  paint: ['#284750', '#6FA895', 0.27, 8],
  paintShadow: ['#203743', '#57817A', 0.25, 8],
  glass: ['#569387', '#C7D9A5', 0.31, 6],
  glassShade: ['#679C8A', '#D6D9A1', 0.27, 6],
  ground: ['#342A37', '#AF7372', 0.25, 8],
  walkway: ['#58525A', '#CCA287', 0.26, 7],
  warmFloor: ['#80504D', '#F29665', 0.29, 7],
  coldFloor: ['#435B5D', '#A3BA93', 0.24, 7],
  steel: ['#453C4D', '#B4A67C', 0.29, 5],
  steelDark: ['#342F41', '#917D71', 0.33, 5],
  jacket: ['#D8724D', '#F9BD79', 0.32, 4],
};

function screensSvg() {
  return Object.entries(screens).map(([id, [, dots, opacity, step]]) =>
    `<pattern id="print-${id}" width="${step}" height="${step * 2}" patternUnits="userSpaceOnUse">
      <g fill="${dots}" opacity="${opacity}">
        <circle cx="${step * 0.26}" cy="${step * 0.5}" r="${step * 0.15}"/>
        <circle cx="${step * 0.76}" cy="${step * 1.5}" r="${step * 0.15}"/>
      </g>
    </pattern>`).join('');
}

function fibersSvg() {
  let state = 0x7d2a965;
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  const threads = Array.from({ length: 205 }, (_, i) => {
    const x = (random() * 117).toFixed(2);
    const y = (random() * 109).toFixed(2);
    const width = (0.32 + random() * 2.12).toFixed(2);
    const height = (0.20 + random() * 0.51).toFixed(2);
    const fill = i % 4 === 0 ? paper : ink;
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
  }).join('');
  return `<pattern id="print-fibers" width="117" height="109" patternUnits="userSpaceOnUse">${threads}</pattern>`;
}

const fixedTextures = screensSvg() + fibersSvg();

function printShape(shape) {
  const surface = washes.get(shape.id);
  if (!surface) return [{ ...shape, fill: colorFor(shape) }];
  return [
    { ...shape, fill: screens[surface][0] },
    { ...shape, id: shape.id + '__printDots', fill: `url(#print-${surface})` },
  ];
}

// Textures stay in scene coordinates, including when a cut changes the crop.
export function renderPrint(frame, viewport = { x: 0, y: 0, width: frame.width, height: frame.height }) {
  const { x, y, width, height } = viewport;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new RangeError('The print viewport requires finite coordinates and positive dimensions');
  }
  const artwork = renderSvg({ ...frame, bg: ink,
    shapes: frame.shapes.filter(shape => shape.id !== 'timing').flatMap(printShape),
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="${x} ${y} ${width} ${height}">
    <defs>${fixedTextures}
      <radialGradient id="print-vignette" cx="51%" cy="47%" r="68%">
        <stop offset=".40" stop-color="${ink}" stop-opacity="0"/>
        <stop offset="1" stop-color="${ink}" stop-opacity=".38"/>
      </radialGradient>
      <style>${contours.map(id => '#' + id).join(',')}{stroke:${ink};stroke-width:1.55;stroke-linejoin:round}</style>
    </defs>
    ${artwork}
    <rect width="${frame.width}" height="${frame.height}" fill="url(#print-fibers)" opacity=".26"/>
    <rect width="${frame.width}" height="${frame.height}" fill="url(#print-vignette)"/>
  </svg>`;
}
