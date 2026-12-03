// NSL 0.1 source parser. Expressions are data, and never run as JavaScript.
import { expandComponents, qualifyComponentStatement } from './components.mjs';
import { shapeProperties } from './shapes.mjs';

const namePattern = '[A-Za-z_][A-Za-z0-9_]*';
const numberPattern = '(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)';
const identifier = new RegExp('^' + namePattern + '$');
const targetPattern = new RegExp('^' + namePattern + '\\.' + namePattern + '$');
const decimal = new RegExp('^-?' + numberPattern + '$');
const reserved = new Set(
  'nsl scene duration fps bg circle rect path let event bind place on track require covered at set sin cos'.split(' ')
);

export class NSLError extends Error {
  constructor(code, message, line, time) {
    let location = line == null ? '' : ' (line ' + line + ')';
    if (time != null) location += ' at ' + time + 's';
    super(code + location + ': ' + message);
    this.name = 'NSLError';
    this.code = code;
    this.line = line;
    this.time = time;
  }
}

function fail(line, message, code = 'E_SYNTAX') {
  throw new NSLError(code, message, line);
}

function sourceLines(text) {
  if (text instanceof Uint8Array) {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(text);
    } catch {
      fail(1, 'Expected valid UTF-8');
    }
  }
  if (typeof text !== 'string') fail(1, 'Expected NSL source text');
  return text.split(/\r\n|\r|\n/).map((source, i) => ({
    text: source.split('//', 1)[0].trim(),
    line: i + 1,
  })).filter(row => row.text.length > 0);
}

export function objectName(raw, line) {
  if (typeof raw !== 'string' || !identifier.test(raw) || reserved.has(raw)) fail(line, 'Invalid name: ' + raw);
  return raw;
}

export function targetName(raw, line) {
  if (typeof raw !== 'string' || !targetPattern.test(raw)) fail(line, 'Expected object.property, got ' + raw);
  objectName(raw.split('.')[0], line);
  return raw;
}

function number(raw, line, exact) {
  if (!decimal.test(raw)) fail(line, 'Invalid decimal: ' + raw);
  if (exact) return raw;
  const value = Number(raw);
  if (!Number.isFinite(value)) fail(line, 'Invalid decimal: ' + raw);
  return value;
}

function positiveInteger(raw, line) {
  const value = Number(raw);
  if (!/^[0-9]+$/.test(raw) || !Number.isSafeInteger(value) || value <= 0) {
    fail(line, 'Expected positive integer, got ' + raw);
  }
  return value;
}

function pathData(raw, line, exact) {
  if (!/^"[^"]*"$/.test(raw)) fail(line, 'Path d requires a quoted contour');
  const data = raw.slice(1, -1).trim();
  if (!data) fail(line, 'Empty path');
  const tokens = data.split(/\s+/);
  let open = false;
  let segments = 0;
  let index = 0;
  while (index < tokens.length) {
    const command = tokens[index++];
    if (command === 'Z') {
      if (!open || segments === 0) fail(line, 'Z requires at least one segment after M');
      open = false;
      continue;
    }
    if (!['M', 'L', 'C'].includes(command)) fail(line, 'Invalid path command: ' + command);
    if (command === 'M') {
      if (open) fail(line, 'Close the previous contour with Z');
      open = true;
      segments = 0;
    } else {
      if (!open) fail(line, command + ' requires an open contour');
      segments++;
    }
    const count = command === 'C' ? 6 : 2;
    for (let k = 0; k < count; k++) {
      if (index >= tokens.length) fail(line, 'Missing coordinates after ' + command);
      number(tokens[index++], line, exact);
    }
  }
  if (open) fail(line, 'Open contour: expected Z');
  return data;
}

export function validateLiteral(prop, raw, line, exact = false) {
  if (prop === 'd') return pathData(raw, line, exact);
  if (prop === 'fill') {
    if (!/^#[a-fA-F0-9]{6}$/.test(raw)) fail(line, 'Invalid #RRGGBB color: ' + raw);
    return raw;
  }
  return number(raw, line, exact);
}

// Each precedence level consumes only its own operators. All input must be
// consumed, including text after a well-formed prefix such as "1 junk".
export function expression(source, line, exact = false) {
  const scanner = new RegExp(numberPattern + '|' + namePattern + '|[()+*/.\\-]|\\S', 'g');
  const tokens = source.match(scanner) ?? [];
  let cursor = 0;
  const take = () => tokens[cursor++];
  function expect(token) {
    if (take() !== token) fail(line, 'Expected ' + token + ' in ' + source);
  }
  function atom() {
    const token = take();
    if (token === '-') return { kind: 'unary', op: '-', arg: atom() };
    if (token === '(') {
      const inner = sum();
      expect(')');
      return inner;
    }
    if (token !== undefined && decimal.test(token)) {
      return { kind: 'number', value: number(token, line, exact) };
    }
    if (token === undefined || !identifier.test(token)) fail(line, 'Expected operand in ' + source);
    if (token === 'sin' || token === 'cos') {
      expect('(');
      const arg = sum();
      expect(')');
      return { kind: 'call', name: token, arg };
    }
    if ((token === 'min' || token === 'max') && tokens[cursor] === '(') {
      expect('(');
      const left = sum();
      expect(',');
      const right = sum();
      expect(')');
      return { kind: 'extremum', name: token, left, right };
    }
    let name = objectName(token, line);
    if (tokens[cursor] === '.') {
      cursor++;
      const prop = take();
      if (prop === undefined || !identifier.test(prop)) fail(line, 'Invalid property in ' + source);
      name += '.' + prop;
    }
    return { kind: 'ref', name };
  }
  function product() {
    let left = atom();
    while (tokens[cursor] === '*' || tokens[cursor] === '/') {
      left = { kind: 'binary', op: take(), left, right: atom() };
    }
    return left;
  }
  function sum() {
    let left = product();
    while (tokens[cursor] === '+' || tokens[cursor] === '-') {
      left = { kind: 'binary', op: take(), left, right: product() };
    }
    return left;
  }
  const result = sum();
  if (cursor !== tokens.length) fail(line, 'Unexpected token ' + tokens[cursor] + ' in ' + source);
  return result;
}

export function eventExpression(source, line, exact = false) {
  if (/^\s*reveal\s*\(/.test(source)) {
    const match = /^\s*reveal\s*\(\s*(\w+)\s*,\s*(\w+)\s*,\s*(\w+)\s*\)\s*$/.exec(source);
    if (!match) fail(line, 'Expected reveal(shutter, viewer, target) as the complete event expression');
    const [shutter, viewer, target] = match.slice(1).map(name => objectName(name, line));
    return { kind: 'reveal', shutter, viewer, target };
  }
  if (!/^\s*crossing\s*\(/.test(source)) return expression(source, line, exact);
  const match = /^\s*crossing\s*\(\s*([^\s,()]+)\s*,\s*(.+)\)\s*$/.exec(source);
  if (!match) fail(line, 'Expected crossing(track, threshold) as the complete event expression');
  return {
    kind: 'crossing',
    target: targetName(match[1], line),
    threshold: expression(match[2], line, exact),
  };
}

function shape(type, body, line, exact) {
  const match = /^(\S+)(.*)$/.exec(body);
  if (!match) fail(line, 'Expected object name after ' + type);
  const id = objectName(match[1], line);
  const rest = match[2];
  const fields = Object.create(null);
  const field = /\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*("[^"]*"|[^\s"]+)/y;
  while (field.lastIndex < rest.length) {
    const start = field.lastIndex;
    const pair = field.exec(rest);
    if (!pair) fail(line, 'Invalid field on ' + id + ': ' + rest.slice(start));
    const [, prop, raw] = pair;
    if (!shapeProperties.get(type).includes(prop)) fail(line, 'Unknown property: ' + id + '.' + prop);
    if (Object.hasOwn(fields, prop)) fail(line, 'Duplicate property: ' + id + '.' + prop, 'E_SOURCE');
    fields[prop] = validateLiteral(prop, raw, line, exact);
  }
  if (!Object.hasOwn(fields, 'fill')) fail(line, 'Missing ' + id + '.fill');
  if (type === 'path' && !Object.hasOwn(fields, 'd')) fail(line, 'Missing ' + id + '.d');
  return { kind: 'shape', type, id, fields, line };
}

function assignment(body, line) {
  const match = /^([^\s=]+)\s*=\s*(.+)$/.exec(body);
  if (!match) fail(line, 'Expected assignment, got ' + body);
  return [match[1], match[2]];
}

// Boundary words are contextual. For example, an expression can refer to a
// constant named "to" without making the first occurrence the delimiter.
function splitExpressions(source, keyword, before, after, line, exact) {
  const separator = new RegExp('(?<=\\s)' + keyword + '(?=\\s)', 'g');
  for (const match of source.matchAll(separator)) {
    try {
      return [
        before(source.slice(0, match.index), line, exact),
        after(source.slice(match.index + keyword.length).trim(), line, exact),
      ];
    } catch (error) {
      if (!(error instanceof NSLError) || error.code !== 'E_SYNTAX') throw error;
    }
  }
  fail(line, 'Expected expressions separated by ' + keyword);
}

function interval(source, line, exact) {
  const [start, end] = splitExpressions(source, 'to', expression, expression, line, exact);
  return { start, end };
}

function requirement(body, line, exact) {
  const match = /^(covered|gap)\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)\s+(.+)$/.exec(body);
  if (!match) fail(line, 'Expected require covered(a,b) or require gap(a,b)');
  const [, operator, a, b, clause] = match;
  const result = { kind: 'require', operator, a: objectName(a, line), b: objectName(b, line), line };
  if (operator === 'covered') {
    const at = /^at\s+(.+)$/.exec(clause);
    if (at) return { ...result, time: expression(at[1], line, exact) };
    const from = /^from\s+(.+)$/.exec(clause);
    if (from) return { ...result, ...interval(from[1], line, exact) };
    fail(line, 'Expected covered(a,b) at time or covered(a,b) from start to end');
  }
  const minimumClause = /^>=\s*(.+)$/.exec(clause);
  if (!minimumClause) fail(line, 'Expected gap(a,b) >= minimum from start to end');
  const [minimum, range] = splitExpressions(minimumClause[1], 'from', expression, interval, line, exact);
  return { ...result, minimum, ...range };
}

function sceneStatement({ text, line }, exact) {
  const [, kind, body = ''] = /^(\S+)(?:\s+(.*))?$/.exec(text);
  if (shapeProperties.has(kind)) return shape(kind, body, line, exact);
  if (kind === 'let' || kind === 'event') {
    const [name, raw] = assignment(body, line);
    const parse = kind === 'event' ? eventExpression : expression;
    return { kind, id: objectName(name, line), expr: parse(raw, line, exact), line };
  }
  if (kind === 'bind' || kind === 'track') {
    const [name, raw] = assignment(body, line);
    const target = targetName(name, line);
    if (kind === 'bind') return { kind, target, expr: expression(raw, line, exact), line };
    const keys = raw.split('->').map(key => {
      const parts = key.split(':');
      if (parts.length !== 2) fail(line, 'Expected time:value key in ' + target);
      return { time: expression(parts[0], line, exact), value: expression(parts[1], line, exact) };
    });
    if (keys.length < 2) fail(line, 'Track needs at least two keys: ' + target);
    return { kind, target, keys, line };
  }
  if (kind === 'place') {
    const match = /^(\S+)\s+on\s+(\S+)$/.exec(body);
    if (!match) fail(line, 'Expected place a on b');
    return { kind, a: objectName(match[1], line), b: objectName(match[2], line), line };
  }
  if (kind === 'attach') {
    const match = /^(\S+)\s+to\s+(\S+)$/.exec(body);
    if (!match) fail(line, 'Expected attach child to parent');
    return { kind, a: objectName(match[1], line), b: objectName(match[2], line), line };
  }
  if (kind === 'require') return requirement(body, line, exact);
  fail(line, 'Unknown scene command: ' + kind);
}

export function parseScene(source, { exact = false } = {}) {
  const rows = sourceLines(source);
  const [version, header, ...body] = rows;
  if (!version || !/^nsl\s+0\.1$/.test(version.text)) {
    fail(version?.line ?? 1, 'Expected nsl 0.1', 'E_VERSION');
  }
  const match = /^scene\s+(\S+)\s+(\S+)\s+duration\s+(\S+)\s+fps\s+(\S+)\s+bg\s+(\S+)$/.exec(header?.text ?? '');
  if (!match) fail(header?.line ?? version.line + 1, 'Expected scene W H duration D fps F bg COLOR');
  const { line } = header;
  const duration = number(match[3], line, exact);
  const negativeDuration = exact ? duration.startsWith('-') && /[1-9]/.test(duration) : duration < 0;
  if (negativeDuration) fail(line, 'Duration must be nonnegative');
  return {
    width: positiveInteger(match[1], line), height: positiveInteger(match[2], line),
    duration, fps: positiveInteger(match[4], line), bg: validateLiteral('fill', match[5], line),
    statements: expandComponents(body, fail, objectName, exact)
      .map(row => qualifyComponentStatement(sceneStatement(row, exact), row)),
  };
}

export function parsePatch(source, { exact = false } = {}) {
  return sourceLines(source).map(({ text, line }) => {
    const match = /^set\s+(.+)$/.exec(text);
    if (!match) fail(line, 'Expected set object.property = literal');
    const [name, raw] = assignment(match[1], line);
    const target = targetName(name, line);
    return { target, value: validateLiteral(target.split('.')[1], raw, line, exact), line };
  });
}
