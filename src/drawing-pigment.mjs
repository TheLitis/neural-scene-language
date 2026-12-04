import { deflateSync } from 'node:zlib';

const coordinateLimit = 1_000_000;
const rasterSideLimit = 768;
const rasterAreaLimit = 160_000;
export const pigmentAssetAreaLimit = 4_000_000;
const rampSteps = 2048;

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

function mix(a, b, weight) {
  return a + (b - a) * weight;
}

function hash(x, y, seed) {
  let bits = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ seed;
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 0x100000000;
}

function noise(x, y, seed) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const dx = x - left;
  const dy = y - top;
  const u = dx * dx * (3 - 2 * dx);
  const v = dy * dy * (3 - 2 * dy);
  return mix(
    mix(hash(left, top, seed), hash(left + 1, top, seed), u),
    mix(hash(left, top + 1, seed), hash(left + 1, top + 1, seed), u),
    v,
  ) - 0.5;
}

function parseHex(color, location) {
  assert(/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color), location, 'expected a hex color');
  const digits = color.slice(1);
  const full = digits.length < 5 ? Array.from(digits, digit => digit + digit).join('') : digits;
  return [...Buffer.from(full, 'hex').subarray(0, 3), full.length === 8 ? parseInt(full.slice(6), 16) : 255];
}

function buildRamp(colors) {
  const ramp = Buffer.allocUnsafe((rampSteps + 1) * 4);
  for (let index = 0; index <= rampSteps; index++) {
    const position = index / rampSteps * (colors.length - 1);
    const start = Math.min(Math.floor(position), colors.length - 2);
    const weight = position - start;
    const a = colors[start];
    const b = colors[start + 1];
    const alpha = mix(a[3], b[3], weight);
    for (let channel = 0; channel < 3; channel++) {
      ramp[index * 4 + channel] = alpha === 0 ? 0
        : Math.round(mix(a[channel] * a[3], b[channel] * b[3], weight) / alpha);
    }
    ramp[index * 4 + 3] = Math.round(alpha);
  }
  return ramp;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return value;
});

function chunk(name, data) {
  const bytes = Buffer.allocUnsafe(data.length + 12);
  bytes.writeUInt32BE(data.length, 0);
  bytes.write(name, 4, 'ascii');
  data.copy(bytes, 8);
  let crc = 0xffffffff;
  for (let index = 4; index < data.length + 8; index++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[index]) & 255];
  }
  bytes.writeUInt32BE((crc ^ 0xffffffff) >>> 0, data.length + 8);
  return bytes;
}

function encodePng(width, height, channels, scanlines) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 3 ? 2 : 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines, { level: 4 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function bake(width, height, bounds, colors, { seed, angle, scale, grain, streak, variation }) {
  const channels = colors.every(color => color[3] === 255) ? 3 : 4;
  const stride = 1 + width * channels;
  const scanlines = Buffer.allocUnsafe(stride * height);
  const ramp = buildRamp(colors);
  const radians = (angle % 360) * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const span = Math.max(bounds.width, bounds.height);
  const stepX = bounds.width / span / width;
  const stepY = bounds.height / span / height;
  const poolFrequency = 4.2 / scale;
  const streakFrequency = 25 / Math.sqrt(scale);
  const previous = new Uint8Array(channels);
  for (let row = 0; row < height; row++) {
    const y = (row + 0.5) * stepY;
    // PNG's Sub filter stores each channel relative to the preceding pixel.
    scanlines[row * stride] = 1;
    previous.fill(0);
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5) * stepX;
      const u = x * poolFrequency;
      const v = y * poolFrequency;
      const warpX = noise(u * 0.64 + 28, v * 0.64, seed) * 1.15;
      const warpY = noise(u * 0.64, v * 0.64 + 38, seed) * 1.15;
      const wash = 1.18 * noise(u + warpX, v + warpY, seed)
        + 0.43 * noise(u * 2.26 + warpY + 13, v * 2.26 + warpX, seed);
      const along = x * cos + y * sin;
      const across = y * cos - x * sin;
      const dragged = streak === 0 ? 0 : streak * (
        0.52 * noise(along * poolFrequency * 0.78 + 61, across * streakFrequency + warpY * 0.8, seed)
        + 0.22 * noise(along * poolFrequency * 1.9, across * streakFrequency * 2.6 + warpX * 0.9 + 25, seed)
      );
      const tone = Math.max(0, Math.min(1, 0.5 + variation * (wash + dragged)));
      const sample = Math.round(tone * rampSteps) * 4;
      const tooth = grain === 0 ? 0 : grain * (
        27 * (hash(column, row, seed ^ 0x39e07b29) - 0.5) + 35 * noise(column * 0.29, row * 0.53, seed ^ 0x5c832a0b)
      );
      const offset = row * stride + 1 + column * channels;
      for (let channel = 0; channel < channels; channel++) {
        const value = channel === 3 ? ramp[sample + channel]
          : Math.max(0, Math.min(255, Math.round(ramp[sample + channel] + tooth)));
        scanlines[offset + channel] = value - previous[channel];
        previous[channel] = value;
      }
    }
  }
  return encodePng(width, height, channels, scanlines);
}

export function compilePigment(definition, location, resolveColor, remainingArea) {
  fields(definition, ['type', 'colors', 'bounds', 'seed', 'angle', 'scale', 'grain', 'streak', 'variation'], location);
  const { colors, bounds, seed = 1, angle = 0, scale = 1, grain = 0.18, streak = 0.55, variation = 1 } = definition;
  fields(bounds, ['x', 'y', 'width', 'height'], `${location}.bounds`);
  for (const axis of ['x', 'y']) number(bounds[axis], -coordinateLimit, coordinateLimit, `${location}.bounds.${axis}`);
  for (const axis of ['width', 'height']) number(bounds[axis], 0.0001, coordinateLimit, `${location}.bounds.${axis}`);
  assert(Number.isSafeInteger(seed) || (typeof seed === 'string' && seed.length > 0 && seed.length <= 256),
    `${location}.seed`, 'expected a safe integer or a nonempty string of up to 256 characters');
  number(angle, -36000, 36000, `${location}.angle`);
  number(scale, 0.25, 4, `${location}.scale`);
  number(grain, 0, 1, `${location}.grain`);
  number(streak, 0, 1, `${location}.streak`);
  number(variation, 0, 2, `${location}.variation`);
  assert(Array.isArray(colors) && colors.length >= 2 && colors.length <= 8, `${location}.colors`,
    'expected an array of 2 to 8 hex colors');
  const palette = Array.from(colors, (color, index) => {
    const at = `${location}.colors[${index}]`;
    return parseHex(resolveColor(color, at), at);
  });
  const ratio = Math.min(1, rasterSideLimit / Math.max(bounds.width, bounds.height),
    Math.sqrt(rasterAreaLimit / (bounds.width * bounds.height)));
  const width = Math.max(1, Math.floor(bounds.width * ratio));
  const height = Math.max(1, Math.floor(bounds.height * ratio));
  const area = width * height;
  assert(area <= remainingArea, location, `pigment bakes may use up to ${pigmentAssetAreaLimit} pixels per asset`);
  const key = `${typeof seed}:${seed}`;
  let hashSeed = 2166136261;
  for (let index = 0; index < key.length; index++) {
    hashSeed = Math.imul(hashSeed ^ key.charCodeAt(index), 16777619);
  }
  const { x, y } = bounds;
  const png = bake(width, height, bounds, palette, { seed: hashSeed, angle, scale, grain, streak, variation });
  const image = `x="${x}" y="${y}" width="${bounds.width}" height="${bounds.height}" ` +
    `preserveAspectRatio="none" href="data:image/png;base64,${png.toString('base64')}"`;
  return { image, area, pigment: true };
}
