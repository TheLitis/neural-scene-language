const coordinateLimit = 1_000_000;
const markLimit = 3000;
const layerMarkLimit = 12000;
const recipeFields = ['seed', 'count', 'bounds', 'colors', 'kind', 'size', 'opacity', 'angle'];

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`);
}

function fields(value, allowed, location) {
  assert(value && typeof value === 'object' && !Array.isArray(value), location, 'expected an object');
  for (const key of Object.keys(value)) {
    assert(allowed.includes(key), location, `unknown field "${key}"`);
  }
}

function number(value, min, max, location) {
  assert(Number.isFinite(value) && value >= min && value <= max, location, `expected a number in [${min}, ${max}]`);
  return value;
}

function range(value, min, max, location) {
  assert(Array.isArray(value) && value.length === 2, location, 'expected an ordered [min, max] pair');
  const start = number(value[0], min, max, `${location}[0]`);
  return [start, number(value[1], start, max, `${location}[1]`)];
}

function randomFor(seed) {
  const key = `${typeof seed}:${seed}`;
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let bits = Math.imul(state ^ (state >>> 15), state | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

function compact(value) {
  return Number(value.toFixed(5));
}

function scatter({ seed, count, bounds, colors, kind, size, opacity, angle }) {
  const random = randomFor(seed);
  const between = ([min, max]) => min + (max - min) * random();
  const marks = [];
  for (let i = 0; i < count; i++) {
    const x = compact(bounds.x + bounds.width * random());
    const y = compact(bounds.y + bounds.height * random());
    const diameter = between(size);
    const alpha = compact(between(opacity));
    const color = colors[Math.floor(colors.length * random())];
    const degrees = between(angle);
    if (alpha === 0) continue;
    if (kind === 'stipple') {
      marks.push(`<circle cx="${x}" cy="${y}" r="${compact(diameter / 2)}" fill="${color}" fill-opacity="${alpha}"/>`);
    } else if (kind === 'grain') {
      const rx = compact(diameter / 2);
      const ry = compact(diameter * (0.12 + random() * 0.18));
      const rotation = compact(degrees % 360);
      marks.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" fill-opacity="${alpha}" transform="rotate(${rotation} ${x} ${y})"/>`);
    } else {
      const radians = (degrees % 360) * Math.PI / 180;
      const dx = Math.cos(radians) * diameter / 2;
      const dy = Math.sin(radians) * diameter / 2;
      const width = compact(diameter * 0.18);
      marks.push(`<path d="M${compact(x - dx)} ${compact(y - dy)}L${compact(x + dx)} ${compact(y + dy)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${alpha}" stroke-linecap="round"/>`);
    }
  }
  return marks.join('');
}

export function compilePaintDetails(details, location, validateColor) {
  assert(Array.isArray(details) && details.length <= 64, location, 'expected an array of up to 64 brush recipes');
  let totalMarks = 0;
  return Array.from(details, (recipe, index) => {
    const here = `${location}[${index}]`;
    fields(recipe, recipeFields, here);
    const { seed, count, bounds, colors, kind, size, opacity, angle } = recipe;
    assert(Number.isSafeInteger(seed) || (typeof seed === 'string' && seed.length > 0 && seed.length <= 256),
      `${here}.seed`, 'expected a safe integer or a nonempty string of up to 256 characters');
    assert(Number.isInteger(count) && count >= 1 && count <= markLimit, `${here}.count`,
      `expected an integer in [1, ${markLimit}]`);
    totalMarks += count;
    assert(totalMarks <= layerMarkLimit, here, `layer brush recipes may specify up to ${layerMarkLimit} marks in total`);
    const boundsAt = `${here}.bounds`;
    fields(bounds, ['x', 'y', 'width', 'height'], boundsAt);
    for (const axis of ['x', 'y']) number(bounds[axis], -coordinateLimit, coordinateLimit, `${boundsAt}.${axis}`);
    for (const axis of ['width', 'height']) number(bounds[axis], 0.0001, coordinateLimit, `${boundsAt}.${axis}`);
    assert(Array.isArray(colors) && colors.length > 0 && colors.length <= 32, `${here}.colors`,
      'expected an array of 1 to 32 solid SVG colors');
    const palette = Array.from(colors, (color, i) => {
      const colorAt = `${here}.colors[${i}]`;
      assert(typeof color === 'string' && color.length <= 128, colorAt, 'expected a solid SVG color of up to 128 characters');
      return validateColor(color, colorAt);
    });
    assert(['grain', 'stipple', 'dash'].includes(kind), `${here}.kind`, 'expected one of grain, stipple, dash');
    const angleAt = `${here}.angle`;
    const direction = angle === undefined ? (kind === 'dash' ? [-25, 25] : [0, 360])
      : Array.isArray(angle) ? range(angle, -36000, 36000, angleAt) : [
        number(angle, -36000, 36000, angleAt), angle,
      ];
    return scatter({
      seed, count, bounds, colors: palette, kind, angle: direction,
      size: range(size, 0.0001, 100000, `${here}.size`),
      opacity: range(opacity, 0, 1, `${here}.opacity`),
    });
  }).join('');
}
