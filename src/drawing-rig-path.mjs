const MAX_COMMANDS = 1024;
const pointCounts = { M: 1, L: 1, Q: 2, C: 3, Z: 0 };
const pathMarker = / d="__NSL_RIG_PATH_(\d+)__"/g;

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`);
}

function compilePoint(source, layerIds, location) {
  assert(Array.isArray(source) && source.length === 3, location, 'expected a [layer, x, y] point');
  const [layer, x, y] = source;
  assert(typeof layer === 'string', location, 'expected a layer name');
  assert(layerIds.has(layer), location, `unknown layer "${layer}"`);
  assert(Number.isFinite(x) && Number.isFinite(y), location, 'expected finite coordinates');
  return [layer, x, y];
}

export function compileRigPath(source, layerIds, location) {
  assert(Array.isArray(source) && source.length >= 1 && source.length <= MAX_COMMANDS, location,
    `expected 1 to ${MAX_COMMANDS} rigPath commands`);
  const commands = Array.from(source, (command, index) => {
    const here = `${location}[${index}]`;
    assert(Array.isArray(command), here, 'expected a command array');
    const type = command[0];
    assert(typeof type === 'string' && Object.hasOwn(pointCounts, type), here, 'expected M, L, Q, C, or Z');
    assert(index !== 0 || type === 'M', here, 'rigPath must begin with M');
    const count = pointCounts[type];
    assert(command.length === count + 1, here, `expected ${count} point(s) for ${type}`);
    return [type, ...Array.from(command.slice(1), (point, index) => {
      const at = `${here}[${index + 1}]`;
      if (Array.isArray(point)) return compilePoint(point, layerIds, at);
      assert(point && typeof point === 'object' && Object.keys(point).length === 3 &&
        ['a', 'b', 'mix'].every(key => Object.hasOwn(point, key)), at,
        'expected a [layer, x, y] point or {a, b, mix}');
      const { mix } = point;
      assert(Number.isFinite(mix) && mix >= 0 && mix <= 1, `${at}.mix`, 'expected a number in [0, 1]');
      const a = compilePoint(point.a, layerIds, `${at}.a`);
      const b = compilePoint(point.b, layerIds, `${at}.b`);
      return mix === 0 ? a : mix === 1 ? b : { a, b, mix };
    })];
  });
  return { location, commands };
}

export function rigPathMarker(index) {
  return `__NSL_RIG_PATH_${index}__`;
}

function projectIntoLayer(world, matrices) {
  const scale = Math.max(Math.abs(world.a), Math.abs(world.b), Math.abs(world.c), Math.abs(world.d));
  const a = world.a / scale;
  const b = world.b / scale;
  const c = world.c / scale;
  const d = world.d / scale;
  const determinant = a * d - b * c;
  if (!determinant) return undefined;
  return ([layer, x, y]) => {
    const bone = matrices.get(layer);
    if (bone === world) return [x, y];
    // Subtract the emitting layer's translation before applying its inverse.
    const dx = (bone.x - world.x) / scale + (bone.a / scale) * x + (bone.c / scale) * y;
    const dy = (bone.y - world.y) / scale + (bone.b / scale) * x + (bone.d / scale) * y;
    return [(d * dx - c * dy) / determinant, (a * dy - b * dx) / determinant];
  };
}

function pathData({ location, commands }, project) {
  // SVG drops paint at a singular transform. Supply a valid empty path in that frame.
  if (!project) return 'M 0 0';
  return commands.map(([type, ...points]) => [type, ...points.flatMap(point => {
    let coordinates;
    if (Array.isArray(point)) {
      coordinates = project(point);
    } else {
      const a = project(point.a);
      const b = project(point.b);
      coordinates = a.map((value, index) => value * (1 - point.mix) + b[index] * point.mix);
    }
    assert(coordinates.every(Number.isFinite), location, 'rigPath projection exceeds numeric range');
    return coordinates;
  })].join(' ')).join(' ');
}

export function resolveRigPaths(paths, world, matrices) {
  const project = projectIntoLayer(world, matrices);
  const resolved = [];
  return markup => markup.replaceAll(pathMarker, (_, index) => {
    resolved[index] ??= ` d="${pathData(paths[index], project)}"`;
    return resolved[index];
  });
}
