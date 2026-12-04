const roofClip = '<clipPath id="roofClip"><path d="M0 605L266 541l167 24 491-1 356 39v117H0Z"/></clipPath>';
const roofGroup = /(<g clip-path="url\(#roofClip\)">)([^]*?)(<\/g>)/;

function outsideRoof(tile) {
  const path = / d="([^"]+)"/.exec(tile)?.[1];
  if (!path || !/^M[\dqlZ.,\s-]+$/.test(path) || /\btransform=/.test(tile)) return false;
  const tokens = path.match(/[MqlZ]|-?(?:\d+(?:\.\d+)?|\.\d+)/g);
  let x = 0;
  let y = 0;
  const points = [];
  for (let i = 0; i < tokens.length;) {
    const command = tokens[i++];
    if (command === 'Z') continue;
    if (command !== 'M' && command !== 'q' && command !== 'l') return false;
    if (command === 'q') points.push([x + Number(tokens[i++]), y + Number(tokens[i++])]);
    const nextX = Number(tokens[i++]);
    const nextY = Number(tokens[i++]);
    x = command === 'M' ? nextX : x + nextX;
    y = command === 'M' ? nextY : y + nextY;
    points.push([x, y]);
  }
  if (!points.length || points.some(point => !point.every(Number.isFinite))) return false;

  // Bézier curves remain in their control hull. Leave four units for stroke and antialiasing.
  return points.every(([x]) => x < -4) || points.every(([x]) => x > 1284) ||
    points.every(([, y]) => y < 537) || points.every(([, y]) => y > 724);
}

export function prepareForResvg(svg) {
  if (!svg.includes(roofClip)) return svg;
  // Resvg 2.6.2 aborts on some paint fully outside this clip. Cull only invisible roof tiles.
  return svg.replace(roofGroup, (_, open, contents, close) => open +
    contents.replace(/<path\b[^<>]*\/>/g, tile => outsideRoof(tile) ? '' : tile) + close);
}
