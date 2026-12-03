const zero = Object.freeze({ n: 0n, d: 1n });
const one = Object.freeze({ n: 1n, d: 1n });
const decimal = /^([+-]?)([0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE]([+-]?[0-9]+))?$/;
const fraction = /^([+-]?[0-9]+)\/([+-]?[0-9]+)$/;

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function make(n, d) {
  if (d === 0n) throw new RangeError('Division by zero');
  if (n === 0n) return zero;
  if (d < 0n) [n, d] = [-n, -d];
  const divisor = gcd(n < 0n ? -n : n, d);
  return Object.freeze({ n: n / divisor, d: d / divisor });
}

function from(value) {
  if (typeof value === 'bigint') return make(value, 1n);
  if (value && typeof value.n === 'bigint' && typeof value.d === 'bigint') return make(value.n, value.d);
  if (typeof value === 'number' && Number.isFinite(value)) value = String(value);
  if (typeof value !== 'string') throw new TypeError('Expected a finite rational value');
  const text = value.trim();
  const ratio = fraction.exec(text);
  if (ratio) return make(BigInt(ratio[1]), BigInt(ratio[2]));
  const match = decimal.exec(text);
  if (!match) throw new TypeError(`Invalid rational value: ${text}`);
  const [, sign, significand, exponent = '0'] = match;
  const power = Number(exponent);
  // Source decimals have no exponent. This also handles scientific notation
  // from Number.toString without allowing a tiny input to request a huge power.
  if (!Number.isSafeInteger(power) || Math.abs(power) > 10_000) {
    throw new RangeError('Rational exponent outside supported range');
  }
  const [whole, part = ''] = significand.split('.');
  const digits = BigInt((sign === '-' ? '-' : '') + (whole + part));
  const scale = part.length - power;
  return scale < 0 ? make(digits * (10n ** BigInt(-scale)), 1n)
    : make(digits, 10n ** BigInt(scale));
}

function cmp(a, b) {
  const difference = a.n * b.d - b.n * a.d;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

function toNumber({ n, d }) {
  if (n === 0n) return 0;
  const sign = n < 0n ? -1 : 1;
  const magnitude = n < 0n ? -n : n;
  let exponent = magnitude.toString(2).length - d.toString(2).length;
  if (exponent > 1024) return sign * Infinity;
  if (exponent < -1075) return sign * 0;
  if (exponent < 0 ? (magnitude << BigInt(-exponent)) < d : magnitude < (d << BigInt(exponent))) {
    exponent--;
  }
  if (exponent > 1023) return sign * Infinity;
  const shift = Math.min(1074, 52 - exponent);
  const numerator = shift >= 0 ? magnitude << BigInt(shift) : magnitude;
  const denominator = shift >= 0 ? d : d << BigInt(-shift);
  let mantissa = numerator / denominator;
  const twiceRemainder = (numerator % denominator) * 2n;
  if (twiceRemainder > denominator || (twiceRemainder === denominator && (mantissa & 1n))) mantissa++;
  return sign * Number(mantissa) * 2 ** -shift;
}

export const rational = Object.freeze({
  zero, one, from, cmp, toNumber,
  add: (a, b) => make(a.n * b.d + b.n * a.d, a.d * b.d),
  sub: (a, b) => make(a.n * b.d - b.n * a.d, a.d * b.d),
  mul: (a, b) => make(a.n * b.n, a.d * b.d),
  div: (a, b) => make(a.n * b.d, a.d * b.n),
  neg: a => make(-a.n, a.d),
  min: (a, b) => cmp(a, b) <= 0 ? a : b,
  max: (a, b) => cmp(a, b) >= 0 ? a : b,
  format: ({ n, d }) => d === 1n ? String(n) : `${n}/${d}`,
});
