export const methods = ['nsl', 'js', 'gsap'];

const numeric = { rect: ['x', 'y', 'w', 'h'], circle: ['x', 'y', 'r'], path: ['x', 'y'] };
const encode = value => JSON.stringify(value);

function decimal(value) {
  const raw = String(value);
  if (!raw.includes('e')) return raw;
  const [mantissa, exponent] = raw.split('e');
  const negative = mantissa.startsWith('-');
  const [integer, fraction = ''] = mantissa.replace(/^-/, '').split('.');
  const digits = integer + fraction;
  const point = integer.length + Number(exponent);
  const unsigned = point <= 0 ? '0.' + '0'.repeat(-point) + digits
    : point >= digits.length ? digits.padEnd(point, '0')
      : digits.slice(0, point) + '.' + digits.slice(point);
  return negative ? '-' + unsigned : unsigned;
}

function fields(shape) {
  return Object.fromEntries([...numeric[shape.type], 'fill', ...(shape.type === 'path' ? ['d'] : [])]
    .map(name => [name, shape[name] ?? 0]));
}

function splitShapes(world) {
  const tracks = [];
  const shapes = world.shapes.map(shape => {
    const literals = {};
    for (const [name, value] of Object.entries(fields(shape))) {
      if (Array.isArray(value)) tracks.push([shape.id, name, value]);
      else literals[name] = value;
    }
    return { type: shape.type, id: shape.id, literals };
  });
  return { shapes, tracks };
}

const attrs = { circle: { x: 'cx', y: 'cy' }, rect: { w: 'width', h: 'height' } };
const svgAttr = (type, key) => attrs[type]?.[key] ?? key;

function gsapSeed(world, shapes, tracks) {
  const initial = new Map(tracks.map(([id, field, keys]) => [id + '.' + field, keys[0][1]]));
  const lines = [
    'function build(svg, gsap) {',
    '  const ns = "http://www.w3.org/2000/svg";',
    '  const nodes = Object.create(null);',
    '  function add(tag, id, fields) {',
    '    const element = document.createElementNS(ns, tag);',
    '    if (id) element.id = id;',
    '    for (const [name, value] of Object.entries(fields)) element.setAttribute(name, value);',
    '    svg.append(element);',
    '    nodes[id] = element;',
    '  }',
    '  const tl = gsap.timeline({ paused: true });',
    `  add("rect", "", { x: 0, y: 0, width: ${world.width}, height: ${world.height}, fill: ${encode(world.bg)} });`,
  ];
  for (const { id, type, literals } of shapes) {
    const attrs = {};
    for (const name of Object.keys(fields(world.shapes.find(shape => shape.id === id)))) {
      if (type === 'path' && (name === 'x' || name === 'y')) continue;
      attrs[svgAttr(type, name)] = literals[name] ?? initial.get(id + '.' + name);
    }
    if (type === 'path') {
      attrs.transform = 'translate(' + (literals.x ?? initial.get(id + '.x')) + ' ' + (literals.y ?? initial.get(id + '.y')) + ')';
    }
    lines.push(`  add(${encode(type)}, ${encode(id)}, ${encode(attrs)});`);
  }
  lines.push(
    '  function tween(id, prop, keys) {',
    '    for (let i = 1; i < keys.length; i++) {',
    '      const [start] = keys[i - 1];',
    '      const [end, value] = keys[i];',
    '      const tween = prop === "pathX" ? { x: value } : prop === "pathY" ? { y: value } : {attr: {[prop]: value}};',
    '      tl.to(nodes[id], {...tween, duration: end - start, ease: "none", overwrite: false}, start);',
    '    }',
    '  }',
  );
  const types = new Map(shapes.map(s => [s.id, s.type]));
  for (const [id, name, keys] of tracks) {
    const type = types.get(id);
    const prop = type === 'path' && (name === 'x' || name === 'y')
      ? 'path' + name.toUpperCase() : svgAttr(type, name);
    lines.push(`  tween(${encode(id)}, ${encode(prop)}, ${encode(keys)});`);
  }
  lines.push(`  tl.to({}, { duration: ${world.duration} }, 0);`, '  return tl;', '}');
  return lines.join('\n');
}

export function fixtureSource(method, world) {
  const { shapes, tracks } = splitShapes(world);
  if (method === 'gsap') return gsapSeed(world, shapes, tracks);
  const header = Object.fromEntries(['width', 'height', 'duration', 'fps', 'bg'].map(key => [key, world[key]]));
  if (method === 'js') {
    return [
      'function build({scene, rect, circle, path, track}) {',
      '  scene(' + encode(header) + ');',
      ...shapes.map(({ type, id, literals }) => `  ${type}(${encode(id)}, ${encode(literals)});`),
      ...tracks.map(([id, prop, keys]) => `  track("${id}.${prop}", ${encode(keys)});`),
      '}',
    ].join('\n');
  }
  return [
    'nsl 0.1',
    `scene ${world.width} ${world.height} duration ${decimal(world.duration)} fps ${world.fps} bg ${world.bg}`,
    ...shapes.map(({ type, id, literals }) => [
      type, id, ...Object.entries(literals).map(([name, value]) =>
        name + '=' + (name === 'fill' ? value : name === 'd' ? encode(value) : decimal(value))),
    ].join(' ')),
    ...tracks.map(([id, prop, keys]) =>
      `track ${id}.${prop} = ${keys.map(pair => pair.map(decimal).join(':')).join(' -> ')}`),
  ].join('\n');
}
