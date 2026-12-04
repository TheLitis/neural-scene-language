function assert(condition, location, message) {
  if (!condition) throw new RangeError(`${location}: ${message}`);
}

export function compileEdgeZones(zones, compileMask, location) {
  assert(Array.isArray(zones) && zones.length <= 8, location, 'expected up to eight edge zones');
  const ids = new Set();
  return Array.from(zones, (zone, index) => {
    const here = `${location}[${index}]`;
    assert(zone && typeof zone === 'object' && !Array.isArray(zone), here, 'expected an object');
    for (const field of Object.keys(zone)) {
      assert(['id', 'mask', 'radius', 'feather'].includes(field), here, `unknown field "${field}"`);
    }
    const { id, mask, radius, feather = 0 } = zone;
    assert(typeof id === 'string' && /^[A-Za-z_][\w-]*$/.test(id) && !ids.has(id), here,
      'expected a unique zone identifier');
    ids.add(id);
    assert(Number.isFinite(radius) && radius > 0, here, 'radius must be positive and finite');
    assert(Number.isFinite(feather) && feather >= 0, here, 'feather must be nonnegative and finite');
    return { id, mask: compileMask(mask, `${here}.mask`), radius, feather };
  });
}

export function softenEdgeZones(paint, zones, viewport, prefix, definitions, transform) {
  if (!zones?.length || !viewport) return paint;
  const { x, y, width, height } = viewport;
  const area = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  const limit = Math.min(32 * Math.max(width, height), 3.4e38);
  const guard = `<rect ${area} fill="#000" fill-opacity="0"/>`;
  const filter = `${prefix}-edge`;
  const primitives = [];
  let base = 'SourceGraphic';
  for (const [index, { mask, radius, feather }] of zones.entries()) {
    const stencil = `${filter}-mask${index}`;
    definitions.push(`<g id="${stencil}" transform="translate(${-x} ${-y})">${guard}` +
      `<g transform="${transform}">${mask}</g></g>`);
    primitives.push(`<feImage href="#${stencil}" ${area} result="stencil${index}"/>`);
    const alpha = feather > 0 ? `feather${index}` : `stencil${index}`;
    if (feather > 0) {
      primitives.push(`<feGaussianBlur in="stencil${index}" stdDeviation="${Math.min(feather, limit)}" result="${alpha}"/>`);
    }
    primitives.push(
      `<feGaussianBlur in="${base}" stdDeviation="${Math.min(radius, limit)}" result="blur${index}"/>`,
      `<feComposite in="${base}" in2="${alpha}" operator="out" result="sharp${index}"/>`,
      `<feComposite in="blur${index}" in2="${alpha}" operator="in" result="soft${index}"/>`,
      `<feComposite in="sharp${index}" in2="soft${index}" operator="arithmetic" k2="1" k3="1" result="mix${index}"/>`,
    );
    base = `mix${index}`;
  }
  definitions.push(`<filter id="${filter}" ${area} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" ` +
    `color-interpolation-filters="sRGB">${primitives.join('')}</filter>`);
  return `<g filter="url(#${filter})">${guard}${paint}</g>`;
}
