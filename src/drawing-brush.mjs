const MAX_CONTROLS = 1024;
const SAMPLES_PER_SEGMENT = 12;

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`);
}

function sameCenter(first, second) {
  return first.x === second.x && first.y === second.y;
}

function unit(x, y) {
  const length = Math.hypot(x, y);
  return length > 0 ? [x / length, y / length] : [0, 0];
}

function tangent(before, after) {
  if (!before) return [after.x * after.step, after.y * after.step];
  if (!after) return [before.x * before.step, before.y * before.step];

  // Centripetal Catmull–Rom uses the square root of the chord length as its
  // parameter interval. Weight unit chords to avoid dividing by tiny intervals.
  const weight = before.step * (after.step / (before.step + after.step));
  return [(before.x + after.x) * weight, (before.y + after.y) * weight];
}

function pressureWeight(t, start, end) {
  if (start && end) return t;
  if (start) return t + t * t * (1 - t);
  if (end) return t * t * (2 - t);
  return t * t * (3 - 2 * t);
}

function sampleStroke(controls, closed) {
  const count = controls.length;
  const chords = controls.slice(0, closed ? count : count - 1).map((from, index) => {
    const to = controls[(index + 1) % count];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const [x, y] = unit(dx, dy);
    return { dx, dy, x, y, step: Math.sqrt(Math.hypot(dx, dy)) };
  });
  const tangents = controls.map((_, index) =>
    tangent(chords[index - 1] ?? (closed ? chords.at(-1) : undefined), chords[index]));
  const samples = [];

  for (const [index, chord] of chords.entries()) {
    const from = controls[index];
    const next = (index + 1) % count;
    const to = controls[next];
    const [mx, my] = tangents[index].map(value => value * chord.step);
    const [nx, ny] = tangents[next].map(value => value * chord.step);
    const start = !closed && index === 0;
    const end = !closed && next === count - 1;
    const lastSample = end ? SAMPLES_PER_SEGMENT : SAMPLES_PER_SEGMENT - 1;

    for (let sample = 0; sample <= lastSample; sample += 1) {
      const t = sample / SAMPLES_PER_SEGMENT;
      const u = 1 - t;
      const blend = t * t * (3 - 2 * t);
      const x = t === 1 ? to.x : from.x + blend * chord.dx + t * u * (u * mx - t * nx);
      const y = t === 1 ? to.y : from.y + blend * chord.dy + t * u * (u * my - t * ny);
      const weight = pressureWeight(t, start, end);
      const radius = from.radius * (1 - weight) + to.radius * weight;
      samples.push({ x, y, radius });
    }
  }
  return samples;
}

export function compileBrushPath(points, closed = false, location = 'brush') {
  assert(typeof closed === 'boolean', `${location}.closed`, 'expected a boolean');
  const minimum = closed ? 3 : 2;
  assert(Array.isArray(points) && points.length >= minimum && points.length <= MAX_CONTROLS,
    `${location}.points`, `expected ${minimum} to ${MAX_CONTROLS} brush points`);

  // Normalize only extreme magnitudes, keeping spline arithmetic finite and
  // preserving ordinary coordinates at their original precision.
  let magnitude = 0;
  for (const [index, point] of points.entries()) {
    const pointAt = `${location}.points[${index}]`;
    assert(Array.isArray(point) && point.length === 3, pointAt, 'expected [x, y, width]');
    const [x, y, width] = point;
    assert(Number.isFinite(x) && Number.isFinite(y), pointAt, 'expected finite coordinates');
    assert(Number.isFinite(width) && width >= 0, `${pointAt}[2]`, 'expected a finite nonnegative width');
    magnitude = Math.max(magnitude, Math.abs(x), Math.abs(y), width);
  }
  const scale = magnitude && (magnitude > 1e100 || magnitude < 1e-100) ? magnitude : 1;
  const controls = [];
  for (const [x, y, width] of points) {
    const current = { x: x / scale, y: y / scale, radius: (width / scale) / 2 };
    const previous = controls.at(-1);
    if (previous && sameCenter(previous, current)) {
      previous.radius = Math.max(previous.radius, current.radius);
    } else {
      controls.push(current);
    }
  }
  const first = controls[0];
  if (closed && controls.length > 1 && sameCenter(first, controls.at(-1))) {
    first.radius = Math.max(first.radius, controls.pop().radius);
  }

  const number = value => {
    const coordinate = value * scale;
    assert(Number.isFinite(coordinate), `${location}.points`, 'brush outline exceeds the finite coordinate range');
    const rounded = Number(coordinate.toPrecision(14));
    return String(Number.isFinite(rounded) ? rounded : coordinate);
  };
  const pair = ([x, y]) => `${number(x)} ${number(y)}`;
  if (controls.every(({ radius }) => radius === 0)) {
    return `M ${pair([first.x, first.y])} Z`;
  }
  const loop = closed && controls.length > 2;
  const samples = controls.length === 1 ? controls : sampleStroke(controls, loop);
  const paths = [];
  // Use one nonzero-filled path for the swept strips and round joins. Identical winding
  // makes overlaps solid and applies paint or opacity only once.
  for (const [index, center] of samples.entries()) {
    const { x, y, radius } = center;
    if (radius > 0) {
      const r = number(radius);
      const right = pair([x + radius, y]);
      const left = pair([x - radius, y]);
      paths.push(`M ${right} A ${r} ${r} 0 0 1 ${left} A ${r} ${r} 0 0 1 ${right} Z`);
    }
    const next = samples[index + 1] ?? (loop ? samples[0] : undefined);
    if (!next || sameCenter(center, next) || (radius === 0 && next.radius === 0)) continue;
    const [tx, ty] = unit(next.x - x, next.y - y);
    paths.push(`M ${pair([x - ty * radius, y + tx * radius])}` +
      ` L ${pair([x + ty * radius, y - tx * radius])}` +
      ` L ${pair([next.x + ty * next.radius, next.y - tx * next.radius])}` +
      ` L ${pair([next.x - ty * next.radius, next.y + tx * next.radius])} Z`);
  }
  return paths.join(' ');
}
