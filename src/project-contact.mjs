const radiansPerDegree = Math.PI / 180;
const tolerance = 64 * Number.EPSILON;

function assert(ok, label, detail) {
  if (!ok) throw new RangeError(`${label}: ${detail}`);
}

export function compileContactChain(art, anchor, chain, label = 'Contact') {
  assert(Array.isArray(chain) && chain.length === 2, label, 'chain needs two joint layers');
  const [upperId, lowerId] = chain;
  const upper = art.layers.find(layer => layer.id === upperId);
  const lower = art.layers.find(layer => layer.id === lowerId);
  assert(upper && lower?.parent === upper.id, label, 'second joint must be a direct child of the first');
  const endpoint = art.anchors.find(point => point.id === anchor);
  assert(endpoint, label, `unknown contact anchor ${anchor}`);
  let layer = endpoint.layer;
  while (layer !== undefined && layer !== lower.id) {
    layer = art.layers.find(candidate => candidate.id === layer)?.parent;
  }
  assert(layer === lower.id, label, 'contact anchor must belong to the second joint or a descendant');
  return { upper, lower, endpoint };
}

function inverse(matrix, label) {
  const scale = Math.max(Math.abs(matrix.a), Math.abs(matrix.b), Math.abs(matrix.c), Math.abs(matrix.d));
  assert(scale > 0 && Number.isFinite(scale), label, 'contact has a singular transform');
  const a = matrix.a / scale;
  const b = matrix.b / scale;
  const c = matrix.c / scale;
  const d = matrix.d / scale;
  const determinant = a * d - b * c;
  assert(determinant !== 0, label, 'contact has a singular transform');
  return {
    orientation: Math.sign(determinant),
    point(world) {
      const x = (world.x - matrix.x) / scale;
      const y = (world.y - matrix.y) / scale;
      const result = { x: (d * x - c * y) / determinant, y: (a * y - b * x) / determinant };
      assert(Number.isFinite(result.x) && Number.isFinite(result.y), label, 'contact transform exceeds numeric range');
      return result;
    },
  };
}

function rotate({ x, y }, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function direction({ x, y }) {
  return Math.atan2(y, x);
}

function degreesNear(angle, reference) {
  const value = angle / radiansPerDegree;
  return value + 360 * Math.round(((reference % 360) - value) / 360);
}

function layerPose(layer, parts) {
  return { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, pivotX: 0, pivotY: 0,
    ...layer.transform, ...parts[layer.id] };
}

export function solveContactChain(pose, parts, chain, target, bend, label = 'Contact') {
  assert(Number.isFinite(target?.x) && Number.isFinite(target?.y), label, 'target must be a finite point');
  assert(bend === undefined || bend === 1 || bend === -1, label, 'bend must be 1 or -1');
  const { upper, lower, endpoint } = chain;
  const first = layerPose(upper, parts);
  const second = layerPose(lower, parts);
  const upperScale = Math.abs(first.scaleX);
  assert(upperScale > 0 && Math.abs(first.scaleY) === upperScale,
    label, 'first joint needs equal nonzero absolute scales');
  assert(second.scaleX !== 0 && second.scaleY !== 0, label, 'second joint has a singular transform');
  const parent = inverse(upper.parent === undefined ? pose.rootMatrix : pose.matrices.get(upper.parent), label);
  const goal = parent.point(target);
  goal.x -= first.x + first.pivotX;
  goal.y -= first.y + first.pivotY;
  const localAnchor = lower.id === endpoint.layer ? endpoint :
    inverse(pose.matrices.get(lower.id), label).point(pose.anchors[endpoint.id]);
  // Rotating the first joint carries both link vectors. Its scale can
  // reflect the second joint, reversing the sign of that joint's angle.
  const upperVector = {
    x: first.scaleX * (second.x + second.pivotX - first.pivotX),
    y: first.scaleY * (second.y + second.pivotY - first.pivotY),
  };
  const lowerVector = {
    x: first.scaleX * second.scaleX * (localAnchor.x - second.pivotX),
    y: first.scaleY * second.scaleY * (localAnchor.y - second.pivotY),
  };
  const firstLength = Math.hypot(upperVector.x, upperVector.y);
  const secondLength = Math.hypot(lowerVector.x, lowerVector.y);
  const distance = Math.hypot(goal.x, goal.y);
  const scale = Math.max(firstLength, secondLength, distance);
  assert(firstLength > 0 && secondLength > 0 && Number.isFinite(scale), label, 'contact needs two finite nonzero links');
  const a = firstLength / scale;
  const b = secondLength / scale;
  const minReach = Math.abs(a - b);
  const maxReach = a + b;
  const normalizedDistance = distance / scale;
  assert(normalizedDistance >= minReach - tolerance && normalizedDistance <= maxReach + tolerance,
    label, 'target is outside the chain reach');
  const reach = Math.min(maxReach, Math.max(minReach, normalizedDistance));
  const mirror = Math.sign(first.scaleX) * Math.sign(first.scaleY);
  const upperDirection = direction(upperVector);
  const lowerDirection = direction(lowerVector);
  const currentUpper = (first.rotation % 360) * radiansPerDegree;
  const currentLower = (second.rotation % 360) * radiansPerDegree;
  const currentBend = Math.sin(upperDirection - lowerDirection - mirror * currentLower);
  const side = bend === undefined ? Math.sign(currentBend) || 1 : bend * parent.orientation;
  // Solve the triangle in joint coordinates. At a complete fold there is
  // no target direction, so the authored first joint resolves the ambiguity.
  let upperAngle = currentUpper;
  if (reach > 0) {
    const cosine = ((a - b) * (a + b) + reach * reach) / (2 * a * reach);
    upperAngle = direction(goal) + side * Math.acos(Math.max(-1, Math.min(1, cosine))) - upperDirection;
  }
  const rotatedGoal = rotate({ x: goal.x / scale, y: goal.y / scale }, -upperAngle);
  const lowerAngle = mirror * (direction({
    x: rotatedGoal.x - upperVector.x / scale,
    y: rotatedGoal.y - upperVector.y / scale,
  }) - lowerDirection);
  assert(Number.isFinite(upperAngle) && Number.isFinite(lowerAngle), label, 'contact angles exceed numeric range');
  return {
    ...parts,
    [upper.id]: { ...parts[upper.id], rotation: degreesNear(upperAngle, first.rotation) },
    [lower.id]: { ...parts[lower.id], rotation: degreesNear(lowerAngle, second.rotation) },
  };
}
