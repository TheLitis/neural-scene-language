import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { compile, compileModel } from '../../src/compiler.mjs';
import { eventExpression, expression, NSLError, objectName, targetName, validateLiteral } from '../../src/parse.mjs';

export const jsInstructions = `Return a complete plain JavaScript function with this signature:
function build({scene, rect, circle, path, value, event, bind, track, place, covered, coveredDuring, gap}) { /* declare scene */ }

Call scene({width,height,duration,fps,bg}) once, before the other calls.
Draw shapes back to front using rect(id,{x,y,w,h,fill}), circle(id,{x,y,r,fill}),
or path(id,{x,y,d,fill}). Rectangle x,y is top left; circle x,y is center.
Path commands are absolute M/L/C/Z with local coordinates. x,y default to 0.
Fills and bg are hex strings. Omit a numeric field if a binding or track supplies it.

value(name,expr) defines a numeric expression, event(name,time) names a constant time,
bind("id.prop",expr) assigns a computed property, and track("id.prop",[[time,expr],...])
assigns at least two strictly increasing keys. Times are in seconds. Tracks interpolate
linearly and hold their endpoint values outside the keys. Each property has one source.
In these calls an expression is a JS number or a string such as "box.left + 5".
Strings can refer to names and id.prop, use + - * / and parentheses, and call
sin(x), cos(x), min(a,b), and max(a,b).
An event string "crossing(id.prop, level)" gives the first time a direct linear
track reaches a constant level, including time zero when it starts there.
The bounds left/right/top/bottom are computed for circles and rectangles. Track keys and
event times are constant. place("object","surface") puts a circle or rectangle on a
rectangular surface by binding its y. covered("object","screen",time) requires the
object to be fully covered by a later rectangle at that time.
coveredDuring("object","screen",start,end) requires coverage throughout an inclusive interval.
gap("a","b",minimum,start,end) requires b.left - a.right >= minimum throughout it.
Interval bounds use affine combinations of tracks and constants. Times and the minimum are constant.

Use ordinary JavaScript constants, arrays, functions, and loops as useful when
declaring the scene. The function runs synchronously. Return no value from build.
Use no imports, I/O, DOM, or external assets in the submission.`;

// Calibration and derived-motion reruns retain their original instructions.
export const jsResearchInstructions = `${jsInstructions}

For this study also destructure segment, glow, and attach in the build signature.
Draw a round-capped line using segment(id,{x,y,x2,y2,w,fill}) and a soft radial glow
using glow(id,{x,y,r,fill}). Use attach(child,parent) to bind the child's x and y
to the parent's x and y. Omit both child coordinates in its declaration.
An event string "reveal(shutter, viewer, target)" for an upward-moving rectangular
shutter names the first time its lower edge reaches the ray from a stationary
viewer to a stationary target on opposite sides of the shutter's fixed x plane.`;

const sandbox = fileURLToPath(new URL('./js-sandbox.mjs', import.meta.url));

function fail(message, line = 1) {
  throw new NSLError('E_JS', message, line);
}

function execute(source) {
  if (typeof source !== 'string' || Buffer.byteLength(source) > 256 * 1024) {
    fail('Expected JavaScript source no larger than 256 KiB');
  }
  const result = spawnSync(process.execPath,
    ['--max-old-space-size=64', '--unhandled-rejections=strict', sandbox],
    { input: source, encoding: 'utf8', timeout: 3000, maxBuffer: 512 * 1024, windowsHide: true });
  if (result.error) {
    if (result.error.code === 'ETIMEDOUT') fail('JavaScript evaluation timed out');
    if (result.error.code === 'ENOBUFS') fail('JavaScript scene exceeds the output limit');
    throw result.error;
  }
  if (result.status !== 0) fail('JavaScript evaluation process ended unexpectedly');
  const payload = JSON.parse(result.stdout);
  if (typeof payload.error === 'string') fail(payload.error, payload.line);
  if (!Array.isArray(payload.calls)) fail('Expected JavaScript scene declarations');
  return payload.calls;
}

function record(input, name, line) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(`${name} must be an object`, line);
  return input;
}

function color(raw, line) {
  if (typeof raw !== 'string') fail('Expected a hex color string', line);
  return validateLiteral('fill', raw, line);
}

function numericExpression(raw, line) {
  if (Number.isFinite(raw)) return { kind: 'number', value: raw };
  if (typeof raw === 'string') return expression(raw, line);
  fail('Expected a number or an arithmetic expression string', line);
}

function sceneHeader(raw, line) {
  const { width, height, duration, fps, bg } = record(raw, 'Scene header', line);
  if (![width, height, fps].every(value => Number.isSafeInteger(value) && value > 0) ||
      !Number.isFinite(duration) || duration < 0) fail('Invalid scene dimensions, duration or fps', line);
  return { width, height, duration, fps, bg: color(bg, line) };
}

function shape(type, rawId, rawFields, line) {
  const id = objectName(rawId, line);
  const fields = Object.create(null);
  for (const [prop, raw] of Object.entries(record(rawFields, 'Shape fields', line))) {
    if (prop === 'd') {
      if (typeof raw !== 'string') fail('Expected a path string', line);
      fields[prop] = validateLiteral(prop, `"${raw}"`, line);
    } else if (prop === 'fill') {
      fields[prop] = color(raw, line);
    } else {
      if (!Number.isFinite(raw)) fail(`Expected a finite literal for ${id}.${prop}`, line);
      fields[prop] = raw;
    }
  }
  return { kind: 'shape', type, id, fields, line };
}

const arity = new Map([
  ['scene', 1], ['rect', 2], ['circle', 2], ['path', 2], ['segment', 2], ['glow', 2],
  ['value', 2], ['event', 2], ['bind', 2], ['track', 2], ['place', 2], ['attach', 2],
  ['covered', 3], ['coveredDuring', 4], ['gap', 5],
]);

function keys(points, line) {
  if (!Array.isArray(points) || points.length < 2) fail('Track needs at least two keys', line);
  return points.map(point => {
    if (!Array.isArray(point) || point.length !== 2) fail('Track keys are [time, expression]', line);
    return { time: numericExpression(point[0], line), value: numericExpression(point[1], line) };
  });
}

function statement({ command, args: [a, b, t, u, v], line }) {
  switch (command) {
    case 'rect': case 'circle': case 'path': case 'segment': case 'glow':
      return shape(command, a, b, line);
    case 'value': case 'event': {
      const expr = command === 'event' && typeof b === 'string'
        ? eventExpression(b, line) : numericExpression(b, line);
      return { kind: command === 'value' ? 'let' : command, id: objectName(a, line), expr, line };
    }
    case 'bind':
      return { kind: command, target: targetName(a, line), expr: numericExpression(b, line), line };
    case 'track':
      return { kind: command, target: targetName(a, line), keys: keys(b, line), line };
    case 'place': case 'attach':
      return { kind: command, a: objectName(a, line), b: objectName(b, line), line };
    case 'covered':
      return { kind: 'require', a: objectName(a, line), b: objectName(b, line), time: numericExpression(t, line), line };
    case 'coveredDuring':
      return { kind: 'require', operator: 'covered', a: objectName(a, line), b: objectName(b, line),
        start: numericExpression(t, line), end: numericExpression(u, line), line };
    case 'gap':
      return { kind: 'require', operator: 'gap', a: objectName(a, line), b: objectName(b, line),
        minimum: numericExpression(t, line), start: numericExpression(u, line), end: numericExpression(v, line), line };
    default:
      fail('Use a single scene header at the start', line);
  }
}

export function compileFor(method, text) {
  if (method === 'nsl') return compile(text);
  if (method !== 'js') throw new Error(`Invalid shared-engine method: ${method}`);
  const calls = execute(text);
  for (const { command, args, line } of calls) {
    if (arity.get(command) !== args.length) fail(`Invalid ${command} arguments`, line);
  }
  const [header, ...rest] = calls;
  if (header?.command !== 'scene') fail('Declare the scene first', header?.line);
  const statements = rest.map(statement);
  return compileModel({ ...sceneHeader(header.args[0], header.line), statements });
}
