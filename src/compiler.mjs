import { NSLError, parsePatch, parseScene } from './parse.mjs';

const properties = new Map([
  ['circle', ['x', 'y', 'r', 'fill']],
  ['rect', ['x', 'y', 'w', 'h', 'fill']],
  ['path', ['x', 'y', 'd', 'fill']],
]);
const ref = name => ({ kind: 'ref', name });
const binary = (op, left, right) => ({ kind: 'binary', op, left, right });
const operations = new Map([
  ['+', (a, b) => a + b], ['-', (a, b) => a - b],
  ['*', (a, b) => a * b], ['/', (a, b) => a / b],
]);
const literalProperty = prop => prop === 'd' || prop === 'fill';
const geometryTolerance = 1e-6;
const staticTracks = new Set();

function fail(code, message, line, time) {
  throw new NSLError(code, message, line, time);
}

function finite(value, name, line, time) {
  if (!Number.isFinite(value)) fail('E_NUMBER', `Non-finite result in ${name}`, line, time);
  return value;
}

// Compile arithmetic once. References read previously evaluated graph entries.
function expression(node, deps, name, line) {
  switch (node.kind) {
    case 'number': return () => node.value;
    case 'ref':
      deps.add(node.name);
      return values => values.get(node.name);
    case 'unary': {
      const arg = expression(node.arg, deps, name, line);
      return (values, time) => -arg(values, time);
    }
    case 'call': {
      const fn = node.name === 'sin' ? Math.sin : Math.cos;
      const arg = expression(node.arg, deps, name, line);
      return (values, time) => fn(arg(values, time));
    }
    case 'extremum': {
      const left = expression(node.left, deps, name, line);
      const right = expression(node.right, deps, name, line);
      const fn = node.name === 'min' ? Math.min : Math.max;
      return (values, time) => fn(left(values, time), right(values, time));
    }
    case 'binary': {
      const left = expression(node.left, deps, name, line);
      const right = expression(node.right, deps, name, line);
      const op = operations.get(node.op);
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
  if (shape.type === 'circle') {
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

function trackPoints(keys, name, line, duration, constants) {
  const points = keys.map(k => ({ t: k.time(constants), v: k.value(constants) }));
  for (const [i, { t }] of points.entries()) {
    if (t < 0 || t > duration || (i && t <= points[i - 1].t))
      fail('E_TRACK', `${name}: key times must increase strictly within [0,${duration}]; got ${t}`, line);
  }
  return points;
}

function trackEvaluator(points, name, line) {
  return (_values, t) => {
    if (t <= points[0].t) return points[0].v;
    const i = points.findIndex(key => key.t >= t);
    if (i < 0) return points.at(-1).v;
    const a = points[i - 1], b = points[i];
    if (t === b.t) return b.v;
    const mix = (t - a.t) / (b.t - a.t);
    return finite((1 - mix) * a.v + mix * b.v, name, line, t);
  };
}

function firstReach(points, level, target, name, line) {
  if (points[0].v === level) return 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (b.v === level) return b.t;
    if (Math.min(a.v, b.v) < level && level < Math.max(a.v, b.v)) {
      // Halve coordinates if subtracting opposite endpoints would overflow.
      const distance = b.v - a.v;
      const weight = Number.isFinite(distance) ? (level - a.v) / distance
        : (level / 2 - a.v / 2) / (b.v / 2 - a.v / 2);
      return a.t + (b.t - a.t) * weight;
    }
  }
  fail('E_EVENT', `${name}: track ${target} does not reach ${level}`, line);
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

function proofTimes(requirement, constants, tracksByName, graph) {
  const { operator, a, b, line, startKey, endKey } = requirement;
  const start = constants.get(startKey);
  const end = constants.get(endKey);
  if (start > end) fail('E_INTERVAL', `Interval starts at ${start}s after it ends at ${end}s`, line);
  if (start === end) return [start];
  const names = operator === 'gap' ? [`${a}.right`, `${b}.left`]
    : [a, b].flatMap(id => ['left', 'right', 'top', 'bottom'].map(bound => `${id}.${bound}`));
  const times = new Set([start, end]);
  // The difference between two affine bounds is affine on each segment.
  // It can take its greatest or least value at a segment boundary.
  for (const name of names) {
    const tracks = tracksByName.get(name);
    if (!tracks) fail('E_INTERVAL', `${operator}(${a},${b}) requires piecewise-linear bounds, including ${name}`, line);
    for (const track of tracks) {
      for (const { t } of graph.get(track).points) {
        if (t > start && t < end) times.add(t);
      }
    }
  }
  return times;
}

function build(model) {
  const { statements, width, height, duration, bg } = model;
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
    graph.set(name, { kind, line, deps, expr, run: expression(expr, deps, name, line) });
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
          const level = expression(threshold, thresholdDeps, stmt.id, line);
          graph.set(stmt.id, {
            kind: 'crossing-event', line, deps: new Set([target, ...thresholdDeps]),
            thresholdDeps, target, level,
          });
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
            time: expression(k.time, deps, stmt.target, line),
            value: expression(k.value, deps, stmt.target, line),
          }));
          graph.set(stmt.target, { kind, line, deps, keys });
        }
        break;
      }
      case 'place': {
        const a = getShape(stmt.a, line), b = getShape(stmt.b, line);
        if (a.type === 'path' || b.type !== 'rect') fail('E_TYPE', `Unsupported placement of ${a.id} on ${b.id}`, line);
        const target = `${a.id}.y`;
        claim(target, kind, line);
        addExpr(target, binary('-', ref(`${b.id}.top`), ref(`${a.id}.${a.type === 'rect' ? 'h' : 'r'}`)), line);
        break;
      }
      case 'require': {
        const operator = stmt.operator ?? 'covered';
        const a = getShape(stmt.a, line), b = getShape(stmt.b, line);
        const invalid = a.type === 'path' || (operator === 'gap' ? b.type === 'path' : b.type !== 'rect');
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
      constants.set(name, firstReach(track.points, node.level(constants), node.target, name, node.line));
      continue;
    }
    const moving = [...node.deps].some(dep => dynamic.has(dep));
    if (moving && ['track', 'event', 'require-time', 'require-minimum'].includes(node.kind))
      fail('E_CONSTANT', `${name} requires constant inputs`, node.line);
    if (node.kind === 'track') {
      node.points = trackPoints(node.keys, name, node.line, duration, constants);
      node.run = trackEvaluator(node.points, name, node.line);
    }
    if (node.kind === 'track' || moving) {
      dynamic.add(name);
    } else {
      const value = node.run(constants);
      if (['event', 'require-time'].includes(node.kind) && (value < 0 || value > duration))
        fail('E_TIME', `${name} time ${value} outside [0,${duration}]`, node.line);
      constants.set(name, value);
    }
  }

  const tracksByName = new Map();
  if (requirements.some(req => req.startKey)) {
    for (const name of order) {
      const node = graph.get(name);
      if (!dynamic.has(name)) tracksByName.set(name, staticTracks);
      else if (node.kind === 'track') tracksByName.set(name, new Set([name]));
      else tracksByName.set(name, affineTracks(node.expr, tracksByName));
    }
  }
  const poses = new Map([[0, []], [duration, []]]);
  for (const req of requirements) {
    const minimum = req.minimumKey ? constants.get(req.minimumKey) : undefined;
    if (minimum < 0) fail('E_INTERVAL', `gap(${req.a},${req.b}) minimum must be nonnegative`, req.line);
    const times = req.when ? [constants.get(req.when)] : proofTimes(req, constants, tracksByName, graph);
    for (const time of times) {
      if (!poses.has(time)) poses.set(time, []);
      poses.get(time).push({ ...req, minimum });
    }
  }
  const drawOrder = new Map([...shapes.keys()].map((name, i) => [name, i]));
  function frame(time) {
    if (!Number.isFinite(time) || time < 0 || time > duration)
      fail('E_TIME', `Requested time ${time} outside [0,${duration}]`, undefined, time);
    const values = new Map(constants);
    for (const name of dynamic) values.set(name, graph.get(name).run(values, time));
    const output = [];
    for (const shape of shapes.values()) {
      const fields = {};
      for (const prop of properties.get(shape.type)) {
        const name = `${shape.id}.${prop}`;
        const value = literalProperty(prop) ? shape.fields[prop] : values.get(name);
        if (['w', 'h', 'r'].includes(prop) && value <= 0)
          fail('E_DOMAIN', `${name} must be positive; got ${value}`, graph.get(name).line, time);
        fields[prop] = value;
      }
      output.push({ type: shape.type, id: shape.id, ...fields });
    }
    for (const { a, b, line, operator, minimum } of poses.get(time) ?? []) {
      if (operator === 'gap') {
        const right = values.get(`${a}.right`);
        const left = values.get(`${b}.left`);
        if (minimum - (left - right) > geometryTolerance)
          fail('E_REQUIRE', `gap(${a},${b}): ${b}.left ${left} - ${a}.right ${right} is below minimum ${minimum}`, line, time);
        continue;
      }
      if (drawOrder.get(a) >= drawOrder.get(b))
        fail('E_REQUIRE', `covered(${a},${b}): ${b} must be drawn after ${a} (indices ${drawOrder.get(b)} and ${drawOrder.get(a)})`, line, time);
      for (const [axis, min, max] of [['x', 'left', 'right'], ['y', 'top', 'bottom']]) {
        const aMin = values.get(`${a}.${min}`), aMax = values.get(`${a}.${max}`);
        const bMin = values.get(`${b}.${min}`), bMax = values.get(`${b}.${max}`);
        if (bMin - aMin > geometryTolerance || aMax - bMax > geometryTolerance)
          fail('E_REQUIRE', `${a}.${axis} bounds [${aMin},${aMax}] exceed ${b}.${axis} bounds [${bMin},${bMax}]`, line, time);
      }
    }
    return { width, height, bg, time, shapes: output };
  }
  for (const t of [...poses.keys()].sort((a, b) => a - b)) frame(t);
  return { frame, checkTarget, sources };
}

export function compile(text) {
  return compileModel(parseScene(text));
}

// Both source formats lower to this scene representation before resolving
// dependencies or checking requirements. The caller owns input validation.
export function compileModel(input) {
  let model = structuredClone(input);
  let current = build(model);
  let revision = 0;
  const { width, height, duration, fps, bg } = model;
  const scene = Object.freeze({
    width, height, duration, fps, bg,
    get revision() { return revision; },
    frame(time) { return current.frame(time); },
    applyPatch(patchText, expectedRevision) {
      if (expectedRevision !== revision)
        fail('E_REVISION', `Expected revision ${expectedRevision}; current revision is ${revision}`, 1);
      const changes = new Map();
      const targets = new Set();
      for (const { target, value, line } of parsePatch(patchText)) {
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
      const next = build(candidate);
      model = candidate;
      current = next;
      revision++;
      return scene;
    },
  });
  return scene;
}
