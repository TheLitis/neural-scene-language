import { NSLError, parsePatch, parseScene } from './parse.mjs';
import { rational } from './rational.mjs';
import { shapeProperties as properties } from './shapes.mjs';
const ref = name => ({ kind: 'ref', name });
const binary = (op, left, right) => ({ kind: 'binary', op, left, right });
const operations = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' };
const approximate = {
  zero: 0, one: 1,
  from: value => value,
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  div: (a, b) => a / b,
  neg: value => -value,
  cmp: (a, b) => a < b ? -1 : a > b ? 1 : 0,
  min: Math.min,
  max: Math.max,
  format: String,
};
const literalProperty = prop => prop === 'd' || prop === 'fill';
const dimensionProperties = new Set(['w', 'h', 'r']);
const boundedShapes = new Set(['circle', 'rect', 'glow']);
const geometryTolerance = 1e-6;
const staticTracks = new Set();

function fail(code, message, line, time) {
  throw new NSLError(code, message, line, time);
}

function finite(value, name, line, time) {
  if (!Number.isFinite(value)) fail('E_NUMBER', `Non-finite result in ${name}`, line, time);
  return value;
}

function diagnosticTime(numeric, time) {
  return numeric === rational && time !== undefined ? rational.format(time) : time;
}

// Compile arithmetic once. References read previously evaluated graph entries.
function expression(node, deps, name, line, numeric) {
  const compile = part => expression(part, deps, name, line, numeric);
  switch (node.kind) {
    case 'number': {
      const value = numeric.from(node.value);
      return () => value;
    }
    case 'ref':
      deps.add(node.name);
      return values => values.get(node.name);
    case 'unary': {
      const arg = compile(node.arg);
      return (values, time) => numeric.neg(arg(values, time));
    }
    case 'call': {
      const fn = node.name === 'sin' ? Math.sin : Math.cos;
      const arg = compile(node.arg);
      if (numeric === rational) return (values, time) => {
        if (numeric.cmp(arg(values, time), numeric.zero) !== 0)
          fail('E_EXACT', `${name}: exact mode supports ${node.name} only at a static zero`, line,
            diagnosticTime(numeric, time));
        return node.name === 'sin' ? numeric.zero : numeric.one;
      };
      return (values, time) => fn(arg(values, time));
    }
    case 'extremum': {
      const left = compile(node.left);
      const right = compile(node.right);
      const fn = numeric[node.name];
      return (values, time) => fn(left(values, time), right(values, time));
    }
    case 'binary': {
      const left = compile(node.left);
      const right = compile(node.right);
      const op = numeric[operations[node.op]];
      if (numeric === rational) return (values, time) => {
        const a = left(values, time), b = right(values, time);
        if (node.op === '/' && numeric.cmp(b, numeric.zero) === 0)
          fail('E_NUMBER', `Division by zero in ${name}`, line, diagnosticTime(numeric, time));
        return op(a, b);
      };
      return (values, time) => finite(op(left(values, time), right(values, time)), name, line, time);
    }
    default: throw new Error(`Unknown expression kind ${node.kind}`);
  }
}

function orderedNodes(graph) {
  const dependents = new Map();
  const pending = new Map();
  const order = [];
  for (const [name, node] of graph) {
    pending.set(name, node.deps.size);
    if (!node.deps.size) order.push(name);
    for (const dep of node.deps) {
      if (!graph.has(dep)) fail('E_REF', `${name} refers to unknown numeric property or name ${dep}`, node.line);
      if (!dependents.has(dep)) dependents.set(dep, []);
      dependents.get(dep).push(name);
    }
  }
  for (const name of order) {
    for (const dependent of dependents.get(name) ?? []) {
      const count = pending.get(dependent) - 1;
      pending.set(dependent, count);
      if (!count) order.push(dependent);
    }
  }
  if (order.length < graph.size) {
    // Follow unresolved references to report the actual cycle, including bounds.
    let name = [...pending].find(([, count]) => count > 0)[0];
    const visited = new Map();
    while (!visited.has(name)) {
      visited.set(name, visited.size);
      name = [...graph.get(name).deps].find(dep => pending.get(dep) > 0);
    }
    const cycle = [...visited.keys()].slice(visited.get(name));
    fail('E_CYCLE', `Dependency cycle: ${[...cycle, name].join(' -> ')}`, graph.get(name).line);
  }
  return order;
}

function bounds(shape) {
  const p = key => ref(`${shape.id}.${key}`);
  if (shape.type === 'circle' || shape.type === 'glow') {
    return {
      left: binary('-', p('x'), p('r')), right: binary('+', p('x'), p('r')),
      top: binary('-', p('y'), p('r')), bottom: binary('+', p('y'), p('r')),
    };
  }
  if (shape.type === 'rect') {
    return { left: p('x'), right: binary('+', p('x'), p('w')), top: p('y'), bottom: binary('+', p('y'), p('h')) };
  }
  return {};
}

function trackPoints(keys, name, line, duration, constants, numeric) {
  const points = keys.map(k => ({ t: k.time(constants), v: k.value(constants) }));
  for (const [i, { t }] of points.entries()) {
    if (numeric.cmp(t, numeric.zero) < 0 || numeric.cmp(t, duration) > 0 ||
        (i && numeric.cmp(t, points[i - 1].t) <= 0))
      fail('E_TRACK', `${name}: key times must increase strictly within [0,${numeric.format(duration)}]; got ${numeric.format(t)}`, line);
  }
  return points;
}

function trackEvaluator(points, name, line, numeric) {
  return (_values, t) => {
    if (numeric.cmp(t, points[0].t) <= 0) return points[0].v;
    const i = points.findIndex(key => numeric.cmp(key.t, t) >= 0);
    if (i < 0) return points.at(-1).v;
    const a = points[i - 1], b = points[i];
    if (numeric.cmp(t, b.t) === 0) return b.v;
    const mix = numeric.div(numeric.sub(t, a.t), numeric.sub(b.t, a.t));
    const value = numeric.add(numeric.mul(numeric.sub(numeric.one, mix), a.v), numeric.mul(mix, b.v));
    return numeric === rational ? value : finite(value, name, line, t);
  };
}

function crossingWeight(left, right, level, numeric) {
  const distance = numeric.sub(right, left);
  if (numeric === rational || Number.isFinite(distance))
    return numeric.div(numeric.sub(level, left), distance);
  // Halve coordinates if subtracting opposite endpoints would overflow.
  return (level / 2 - left / 2) / (right / 2 - left / 2);
}

function firstReach(points, level, target, name, line, numeric) {
  if (numeric.cmp(points[0].v, level) === 0) return numeric.zero;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (numeric.cmp(b.v, level) === 0) return b.t;
    if (numeric.cmp(numeric.min(a.v, b.v), level) < 0 &&
        numeric.cmp(level, numeric.max(a.v, b.v)) < 0) {
      const weight = crossingWeight(a.v, b.v, level, numeric);
      return numeric.add(a.t, numeric.mul(numeric.sub(b.t, a.t), weight));
    }
  }
  fail('E_EVENT', `${name}: track ${target} does not reach ${numeric.format(level)}`, line);
}

function firstReveal(node, name, track, constants, numeric) {
  const { shutter, viewer, target, line } = node;
  const read = (id, prop) => constants.get(`${id}.${prop}`);
  const x = read(shutter, 'x'), height = read(shutter, 'h');
  const eyeX = read(viewer, 'x'), cueX = read(target, 'x');
  const eyeSide = numeric.cmp(eyeX, x), cueSide = numeric.cmp(cueX, x);
  if (eyeSide * cueSide !== -1)
    fail('E_EVENT', `${name}: ${viewer} and ${target} must lie on opposite sides of ${shutter}.x`, line);
  if (numeric.cmp(height, numeric.zero) <= 0)
    fail('E_DOMAIN', `${shutter}.h must be positive`, line);
  const weight = crossingWeight(eyeX, cueX, x, numeric);
  const ray = numeric.add(numeric.mul(numeric.sub(numeric.one, weight), read(viewer, 'y')),
    numeric.mul(weight, read(target, 'y')));
  const threshold = numeric.sub(ray, height);
  if (numeric !== rational) finite(threshold, name, line);
  const start = track.points[0].v;
  if (numeric.cmp(start, ray) > 0 || numeric.cmp(start, threshold) <= 0)
    fail('E_EVENT', `${name}: ${shutter} must initially block the sight line at y=${numeric.format(ray)}`, line);
  for (let i = 1; i < track.points.length; i++) {
    if (numeric.cmp(track.points[i].v, track.points[i - 1].v) > 0)
      fail('E_EVENT', `${name}: ${shutter}.y must be nonincreasing`, line);
  }
  if (numeric.cmp(track.points.at(-1).v, threshold) > 0)
    fail('E_EVENT', `${name}: ${shutter} never clears the sight line at y=${numeric.format(ray)}`, line);
  return firstReach(track.points, threshold, `${shutter}.y`, name, line, numeric);
}

// A set contains the tracks whose keys partition an affine expression.
// null means the available proof cannot establish an affine expression.
function affineTracks(expr, tracksByName) {
  switch (expr.kind) {
    case 'number': return staticTracks;
    case 'ref': return tracksByName.get(expr.name);
    case 'unary': return affineTracks(expr.arg, tracksByName);
    case 'call': return affineTracks(expr.arg, tracksByName)?.size === 0 ? staticTracks : null;
    case 'extremum':
      return affineTracks(expr.left, tracksByName)?.size === 0 &&
        affineTracks(expr.right, tracksByName)?.size === 0 ? staticTracks : null;
    case 'binary': {
      const left = affineTracks(expr.left, tracksByName);
      const right = affineTracks(expr.right, tracksByName);
      if (!left || !right) return null;
      if (expr.op === '*' && left.size && right.size) return null;
      if (expr.op === '/' && right.size) return null;
      if (left.size === 0) return right;
      if (right.size === 0) return left;
      return new Set([...left, ...right]);
    }
    default: throw new Error(`Unknown expression kind ${expr.kind}`);
  }
}

function* trackTimes(tracks, graph) {
  for (const name of tracks) {
    for (const { t } of graph.get(name).points) yield t;
  }
}

function proofTimes(requirement, constants, tracksByName, graph, numeric) {
  const { operator, a, b, line, startKey, endKey } = requirement;
  const start = constants.get(startKey);
  const end = constants.get(endKey);
  if (numeric.cmp(start, end) > 0)
    fail('E_INTERVAL', `Interval starts at ${numeric.format(start)}s after it ends at ${numeric.format(end)}s`, line);
  if (numeric.cmp(start, end) === 0) return [start];
  const names = operator === 'gap' ? [`${a}.right`, `${b}.left`]
    : [a, b].flatMap(id => ['left', 'right', 'top', 'bottom'].map(bound => `${id}.${bound}`));
  const times = new Map([[numeric.format(start), start], [numeric.format(end), end]]);
  // The difference between two affine bounds is affine on each segment.
  // It can take its greatest or least value at a segment boundary.
  for (const name of names) {
    const tracks = tracksByName.get(name);
    if (!tracks) fail('E_INTERVAL', `${operator}(${a},${b}) requires piecewise-linear bounds, including ${name}`, line);
    for (const time of trackTimes(tracks, graph)) {
      if (numeric.cmp(time, start) > 0 && numeric.cmp(time, end) < 0) times.set(numeric.format(time), time);
    }
  }
  return times.values();
}

function build(model, numeric) {
  const { statements, width, height, bg } = model;
  const duration = numeric.from(model.duration);
  const exact = numeric === rational;
  const shapes = new Map(), ids = new Set(), graph = new Map(), sources = new Map();
  const requirements = [];
  function getShape(id, line) {
    const shape = shapes.get(id);
    if (!shape) fail('E_REF', `Unknown shape ${id}`, line);
    return shape;
  }
  function checkTarget(target, line) {
    const [id, prop] = target.split('.');
    const shape = getShape(id, line);
    if (!properties.get(shape.type).includes(prop)) {
      const derivedBounds = bounds(shape);
      if (Object.hasOwn(derivedBounds, prop)) {
        const derived = derivedBounds[prop];
        const formula = derived.kind === 'ref' ? derived.name : `${derived.left.name} ${derived.op} ${derived.right.name}`;
        fail('E_SOURCE', `${target} is computed from ${formula}`, line);
      }
      fail('E_PROPERTY', `Unknown property ${target} for ${shape.type}`, line);
    }
    return { shape, prop };
  }
  function claim(target, kind, line) {
    if (sources.has(target)) {
      const prior = sources.get(target);
      fail('E_SOURCE', `${target} already has a ${prior.kind} source at line ${prior.line}`, line);
    }
    sources.set(target, { kind, line });
  }
  function addExpr(name, expr, line, kind = 'expr') {
    const deps = new Set();
    graph.set(name, { kind, line, deps, expr, run: expression(expr, deps, name, line, numeric) });
  }
  for (const stmt of statements) {
    if (!['shape', 'event', 'let'].includes(stmt.kind)) continue;
    if (ids.has(stmt.id)) fail('E_NAME', `Duplicate name ${stmt.id}`, stmt.line);
    ids.add(stmt.id);
    if (stmt.kind === 'shape') shapes.set(stmt.id, stmt);
  }
  for (const shape of shapes.values()) {
    for (const [prop, value] of Object.entries(shape.fields)) {
      const target = `${shape.id}.${prop}`;
      checkTarget(target, shape.line);
      claim(target, 'literal', shape.line);
      if (!literalProperty(prop)) addExpr(target, { kind: 'number', value }, shape.line);
    }
    for (const [prop, expr] of Object.entries(bounds(shape)))
      addExpr(`${shape.id}.${prop}`, expr, shape.line);
  }
  for (const stmt of statements) {
    const { kind, line } = stmt;
    switch (kind) {
      case 'shape': break;
      case 'let': case 'event':
        if (kind === 'event' && stmt.expr.kind === 'crossing') {
          const { target, threshold } = stmt.expr;
          const thresholdDeps = new Set();
          const level = expression(threshold, thresholdDeps, stmt.id, line, numeric);
          graph.set(stmt.id, {
            kind: 'crossing-event', line, deps: new Set([target, ...thresholdDeps]),
            thresholdDeps, target, level,
          });
        } else if (kind === 'event' && stmt.expr.kind === 'reveal') {
          const { shutter, viewer, target } = stmt.expr;
          if (getShape(shutter, line).type !== 'rect')
            fail('E_TYPE', `${stmt.id}: reveal requires a rectangular shutter`, line);
          getShape(viewer, line);
          getShape(target, line);
          const trackName = `${shutter}.y`;
          const fixed = [`${shutter}.x`, `${shutter}.h`, `${viewer}.x`, `${viewer}.y`, `${target}.x`, `${target}.y`];
          graph.set(stmt.id, { kind: 'reveal-event', line, deps: new Set([trackName, ...fixed]),
            trackName, fixed, shutter, viewer, target });
        } else {
          addExpr(stmt.id, stmt.expr, line, kind);
        }
        break;
      case 'track': case 'bind': {
        const { prop } = checkTarget(stmt.target, line);
        if (literalProperty(prop)) fail('E_TYPE', `${stmt.target} requires a literal`, line);
        claim(stmt.target, kind, line);
        if (kind === 'bind') {
          addExpr(stmt.target, stmt.expr, line);
        } else {
          const deps = new Set();
          const keys = stmt.keys.map(k => ({
            time: expression(k.time, deps, stmt.target, line, numeric),
            value: expression(k.value, deps, stmt.target, line, numeric),
          }));
          graph.set(stmt.target, { kind, line, deps, keys });
        }
        break;
      }
      case 'place': {
        const a = getShape(stmt.a, line), b = getShape(stmt.b, line);
        if (!boundedShapes.has(a.type) || b.type !== 'rect') fail('E_TYPE', `Unsupported placement of ${a.id} on ${b.id}`, line);
        const target = `${a.id}.y`;
        claim(target, kind, line);
        addExpr(target, binary('-', ref(`${b.id}.top`), ref(`${a.id}.${a.type === 'rect' ? 'h' : 'r'}`)), line);
        break;
      }
      case 'attach': {
        const a = getShape(stmt.a, line), b = getShape(stmt.b, line);
        for (const axis of ['x', 'y']) {
          const target = `${a.id}.${axis}`;
          claim(target, kind, line);
          addExpr(target, ref(`${b.id}.${axis}`), line);
        }
        break;
      }
      case 'require': {
        const operator = stmt.operator ?? 'covered';
        const a = getShape(stmt.a, line), b = getShape(stmt.b, line);
        const invalid = !boundedShapes.has(a.type) || (operator === 'gap' ? !boundedShapes.has(b.type) : b.type !== 'rect');
        if (invalid) fail('E_TYPE', `Unsupported ${operator}(${a.id},${b.id})`, line);
        const when = `@require-${requirements.length}`;
        if (stmt.time) {
          addExpr(when, stmt.time, line, 'require-time');
          requirements.push({ ...stmt, operator, when });
          break;
        }
        const startKey = when + '-start';
        const endKey = when + '-end';
        addExpr(startKey, stmt.start, line, 'require-time');
        addExpr(endKey, stmt.end, line, 'require-time');
        const minimumKey = operator === 'gap' ? when + '-minimum' : undefined;
        if (minimumKey) addExpr(minimumKey, stmt.minimum, line, 'require-minimum');
        requirements.push({ ...stmt, operator, startKey, endKey, minimumKey });
        break;
      }
      default: throw new Error(`Unexpected statement ${kind}`);
    }
  }
  for (const shape of shapes.values()) {
    for (const prop of properties.get(shape.type)) {
      const name = `${shape.id}.${prop}`;
      if (sources.has(name)) continue;
      if (prop !== 'x' && prop !== 'y') fail('E_MISSING', `Missing ${name}`, shape.line);
      addExpr(name, { kind: 'number', value: 0 }, shape.line);
    }
  }

  const constants = new Map(), dynamic = new Set();
  const order = orderedNodes(graph);
  for (const name of order) {
    const node = graph.get(name);
    if (node.kind === 'crossing-event') {
      const track = graph.get(node.target);
      if (track.kind !== 'track')
        fail('E_TYPE', `${name}: crossing requires a direct track, got ${node.target}`, node.line);
      if ([...node.thresholdDeps].some(dep => dynamic.has(dep)))
        fail('E_CONSTANT', `${name}: crossing requires a constant threshold`, node.line);
      constants.set(name, firstReach(track.points, node.level(constants), node.target, name, node.line, numeric));
      continue;
    }
    if (node.kind === 'reveal-event') {
      const track = graph.get(node.trackName);
      if (track.kind !== 'track')
        fail('E_TYPE', `${name}: reveal requires a direct track on ${node.trackName}`, node.line);
      if (node.fixed.some(dep => dynamic.has(dep)))
        fail('E_CONSTANT', `${name}: reveal requires a fixed sight line and shutter x and height`, node.line);
      constants.set(name, firstReveal(node, name, track, constants, numeric));
      continue;
    }
    const moving = [...node.deps].some(dep => dynamic.has(dep));
    if (moving && ['track', 'event', 'require-time', 'require-minimum'].includes(node.kind))
      fail('E_CONSTANT', `${name} requires constant inputs`, node.line);
    if (node.kind === 'track') {
      node.points = trackPoints(node.keys, name, node.line, duration, constants, numeric);
      node.run = trackEvaluator(node.points, name, node.line, numeric);
    }
    if (node.kind === 'track' || moving) {
      dynamic.add(name);
    } else {
      const value = node.run(constants);
      if (['event', 'require-time'].includes(node.kind) &&
          (numeric.cmp(value, numeric.zero) < 0 || numeric.cmp(value, duration) > 0))
        fail('E_TIME', `${name} time ${numeric.format(value)} outside [0,${numeric.format(duration)}]`, node.line);
      constants.set(name, value);
    }
  }

  const tracksByName = new Map();
  if (exact || requirements.some(req => req.startKey)) {
    for (const name of order) {
      const node = graph.get(name);
      if (!dynamic.has(name)) tracksByName.set(name, staticTracks);
      else if (node.kind === 'track') tracksByName.set(name, new Set([name]));
      else {
        const tracks = affineTracks(node.expr, tracksByName);
        if (exact && tracks === null) fail('E_EXACT', `${name}: exact mode requires piecewise-linear motion`, node.line);
        tracksByName.set(name, tracks);
      }
    }
  }
  const poses = new Map();
  function addPose(time, requirement) {
    const key = numeric.format(time);
    if (!poses.has(key)) poses.set(key, { time, requirements: [] });
    if (requirement) poses.get(key).requirements.push(requirement);
  }
  addPose(numeric.zero);
  addPose(duration);
  if (exact) {
    // Every required dimension is affine between its own track knots.
    // Checking all those knots also certifies scenes without requirements.
    for (const { id, type } of shapes.values()) {
      for (const prop of properties.get(type).filter(prop => dimensionProperties.has(prop))) {
        for (const time of trackTimes(tracksByName.get(`${id}.${prop}`), graph)) addPose(time);
      }
    }
  }
  for (const req of requirements) {
    const minimum = req.minimumKey ? constants.get(req.minimumKey) : undefined;
    if (minimum !== undefined && numeric.cmp(minimum, numeric.zero) < 0)
      fail('E_INTERVAL', `gap(${req.a},${req.b}) minimum must be nonnegative`, req.line);
    const times = req.when ? [constants.get(req.when)] : proofTimes(req, constants, tracksByName, graph, numeric);
    for (const time of times) addPose(time, { ...req, minimum });
  }
  const drawOrder = new Map([...shapes.keys()].map((name, i) => [name, i]));
  function readTime(input) {
    let time = input;
    if (exact) {
      try {
        if (!['string', 'number'].includes(typeof input)) throw new TypeError('Expected seconds');
        time = rational.from(input);
      } catch {
        fail('E_TIME', `Invalid exact time ${String(input)}`);
      }
    }
    if ((!exact && !Number.isFinite(time)) ||
        numeric.cmp(time, numeric.zero) < 0 || numeric.cmp(time, duration) > 0)
      fail('E_TIME', `Requested time ${numeric.format(time)} outside [0,${numeric.format(duration)}]`,
        undefined, diagnosticTime(numeric, time));
    return time;
  }
  const tolerance = exact ? numeric.zero : geometryTolerance;
  function exceeds(a, b) {
    return numeric.cmp(numeric.sub(a, b), tolerance) > 0;
  }
  function valuesAt(time) {
    const values = new Map(constants);
    for (const name of dynamic) values.set(name, graph.get(name).run(values, time));
    return values;
  }
  function frame(time) {
    const messageTime = diagnosticTime(numeric, time);
    const values = valuesAt(time);
    const output = [];
    for (const shape of shapes.values()) {
      const fields = {};
      for (const prop of properties.get(shape.type)) {
        const name = `${shape.id}.${prop}`;
        const value = literalProperty(prop) ? shape.fields[prop] : values.get(name);
        if (dimensionProperties.has(prop) && numeric.cmp(value, numeric.zero) <= 0)
          fail('E_DOMAIN', `${name} must be positive; got ${numeric.format(value)}`, graph.get(name).line, messageTime);
        fields[prop] = value;
      }
      output.push({ type: shape.type, id: shape.id, ...fields });
    }
    for (const { a, b, line, operator, minimum } of poses.get(numeric.format(time))?.requirements ?? []) {
      if (operator === 'gap') {
        const right = values.get(`${a}.right`);
        const left = values.get(`${b}.left`);
        if (exceeds(minimum, numeric.sub(left, right)))
          fail('E_REQUIRE', `gap(${a},${b}): ${b}.left ${numeric.format(left)} - ${a}.right ${numeric.format(right)} is below minimum ${numeric.format(minimum)}`, line, messageTime);
        continue;
      }
      if (drawOrder.get(a) >= drawOrder.get(b))
        fail('E_REQUIRE', `covered(${a},${b}): ${b} must be drawn after ${a} (indices ${drawOrder.get(b)} and ${drawOrder.get(a)})`, line, messageTime);
      for (const [axis, min, max] of [['x', 'left', 'right'], ['y', 'top', 'bottom']]) {
        const aMin = values.get(`${a}.${min}`), aMax = values.get(`${a}.${max}`);
        const bMin = values.get(`${b}.${min}`), bMax = values.get(`${b}.${max}`);
        if (exceeds(bMin, aMin) || exceeds(aMax, bMax))
          fail('E_REQUIRE', `${a}.${axis} bounds [${numeric.format(aMin)},${numeric.format(aMax)}] exceed ${b}.${axis} bounds [${numeric.format(bMin)},${numeric.format(bMax)}]`, line, messageTime);
      }
    }
    return { width, height, bg, time, shapes: output };
  }
  for (const { time } of [...poses.values()].sort((a, b) => numeric.cmp(a.time, b.time))) frame(time);
  function readEvent(name) {
    if (!['event', 'crossing-event', 'reveal-event'].includes(graph.get(name)?.kind))
      fail('E_EVENT', `Unknown event ${String(name)}`);
    return constants.get(name);
  }
  function anchorBounds(ids, begin, finish) {
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string'))
      fail('E_REF', 'Expected a nonempty array of anchor IDs');
    const start = readTime(begin), end = readTime(finish);
    if (numeric.cmp(start, end) > 0) fail('E_INTERVAL', 'Anchor bounds require an ordered time interval');
    const names = [...new Set(ids)].map(id => {
      getShape(id);
      return [`${id}.x`, `${id}.y`];
    });
    const tracks = new Set(names.flatMap(pair => pair.flatMap(name => [...tracksByName.get(name)])));
    const times = new Map([[numeric.format(start), start], [numeric.format(end), end]]);
    for (const time of trackTimes(tracks, graph)) {
      if (numeric.cmp(time, start) > 0 && numeric.cmp(time, end) < 0) times.set(numeric.format(time), time);
    }
    // Every anchor coordinate is affine between its transitive track knots.
    const [firstX, firstY] = names[0];
    const first = valuesAt(start);
    let left = first.get(firstX), right = left, top = first.get(firstY), bottom = top;
    for (const time of times.values()) {
      const values = time === start ? first : valuesAt(time);
      for (const [xName, yName] of names) {
        const x = values.get(xName), y = values.get(yName);
        left = numeric.min(left, x);
        right = numeric.max(right, x);
        top = numeric.min(top, y);
        bottom = numeric.max(bottom, y);
      }
    }
    return Object.fromEntries(Object.entries({ left, right, top, bottom }).map(([key, value]) =>
      [key, numeric.format(value)]));
  }
  return { frame, readTime, readEvent, anchorBounds, checkTarget, sources };
}

export function compile(text, { exact = false } = {}) {
  const numeric = exact ? rational : approximate;
  return compileSceneModel(parseScene(text, { exact }), numeric);
}

// Both source formats lower to this scene representation before resolving
// dependencies or checking requirements. The caller owns input validation.
export function compileModel(input) {
  return compileSceneModel(input, approximate);
}

function projectFrame(frame, toOutput) {
  return {
    ...frame,
    time: toOutput(frame.time, 'time'),
    shapes: frame.shapes.map(shape => {
      const output = { ...shape };
      for (const prop of properties.get(shape.type)) {
        if (!literalProperty(prop))
          output[prop] = toOutput(shape[prop], `${shape.id}.${prop}`, dimensionProperties.has(prop));
      }
      return output;
    }),
  };
}

function numericFrame(frame) {
  const exactTime = rational.format(frame.time);
  return projectFrame(frame, (value, name, dimension) => {
    const projection = rational.toNumber(value);
    if (!Number.isFinite(projection) || (dimension && projection === 0))
      fail('E_NUMBER', `Cannot project ${name} to renderable coordinates`, undefined, exactTime);
    return projection;
  });
}

function compileSceneModel(input, numeric) {
  const exact = numeric === rational;
  let model = structuredClone(input);
  let current = build(model, numeric);
  let revision = 0;
  const { width, height, fps, bg } = model;
  const duration = numeric.from(model.duration);
  const frame = time => current.frame(current.readTime(time));
  const scene = Object.freeze({
    width, height, duration: exact ? rational.toNumber(duration) : duration, fps, bg,
    ...(exact && {
      durationExact: rational.format(duration),
      frameExact(time) { return projectFrame(frame(time), rational.format); },
      eventExact(name) { return rational.format(current.readEvent(name)); },
      anchorBoundsExact(ids, start, end) { return current.anchorBounds(ids, start, end); },
    }),
    get revision() { return revision; },
    frame(time) {
      const result = frame(time);
      return exact ? numericFrame(result) : result;
    },
    applyPatch(patchText, expectedRevision) {
      if (expectedRevision !== revision)
        fail('E_REVISION', `Expected revision ${expectedRevision}; current revision is ${revision}`, 1);
      const changes = new Map();
      const targets = new Set();
      for (const { target, value, line } of parsePatch(patchText, { exact })) {
        if (targets.has(target)) fail('E_DUPLICATE', `Repeated edit to ${target}`, line);
        targets.add(target);
        const { shape, prop } = current.checkTarget(target, line);
        const prior = current.sources.get(target);
        if (prior && prior.kind !== 'literal')
          fail('E_SOURCE', `${target} is controlled by ${prior.kind} at scene line ${prior.line}`, line);
        if (!changes.has(shape)) changes.set(shape, { ...shape, fields: { ...shape.fields } });
        changes.get(shape).fields[prop] = value;
      }
      const candidate = { ...model, statements: model.statements.map(stmt => changes.get(stmt) ?? stmt) };
      const next = build(candidate, numeric);
      model = candidate;
      current = next;
      revision++;
      return scene;
    },
  });
  return scene;
}
