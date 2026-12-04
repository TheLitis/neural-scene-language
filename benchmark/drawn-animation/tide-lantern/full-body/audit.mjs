import assert from 'node:assert/strict';

const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const origin = ({ x, y }) => ({ x, y });
const localPoint = ({ a, b, c, d, x, y }, localX, localY = 0) => ({
  x: a * localX + c * localY + x, y: b * localX + d * localY + y,
});
const geometryTolerance = 1e-8;
const upperArm = 62.32;
const forearm = 66.42;
const rightRib = { x: 34, top: -91, bottom: -40 };

// Measure the signed turn from the proximal segment to the distal segment in the drawing plane.
function bend(first, hinge, last) {
  const a = { x: hinge.x - first.x, y: hinge.y - first.y };
  const b = { x: last.x - hinge.x, y: last.y - hinge.y };
  return Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y) * 180 / Math.PI;
}

function dorsiflexion(knee, { ankle, heel, toe }) {
  const shin = Math.atan2(knee.y - ankle.y, knee.x - ankle.x);
  const foot = Math.atan2(toe.y - heel.y, toe.x - heel.x);
  return 90 - (foot - shin) * 180 / Math.PI;
}

export function bodyFigure(frame) {
  const draw = new Map(frame.drawn);
  const keeper = draw.get('keeper');
  const { anchors, matrices, drawings } = keeper;
  const rearBoot = draw.get('backBoot').anchors;
  const nearBoot = draw.get('frontBoot').anchors;
  const spine = matrices.get('spine');
  const named = id => origin(matrices.get(id));
  return {
    crown: anchors.crown, chin: anchors.chin, eye: anchors.eye, shoulder: anchors.shoulder,
    chest: anchors.chest, pelvis: named('pelvis'),
    rearHip: named('backThigh'), rearKnee: named('backShin'), rearAnkle: anchors.backAnkle,
    rearBoot, rearToe: rearBoot.toe,
    nearHip: named('frontThigh'), nearKnee: named('frontShin'), nearAnkle: anchors.frontAnkle,
    nearBoot, nearSole: nearBoot.sole,
    upper: named('upper'), elbow: named('lower'), wrist: anchors.nearWrist, grasp: anchors.grasp,
    rightRibTop: localPoint(spine, rightRib.x, rightRib.top),
    rightRibBottom: localPoint(spine, rightRib.x, rightRib.bottom),
    farShoulder: anchors.farShoulder, farElbow: named('farLower'), farWrist: anchors.farWrist, farPalm: anchors.farPalm,
    nearHandDrawing: drawings?.hand ?? 'default', farHandDrawing: drawings?.farHand ?? 'default',
    ring: draw.get('lamp').anchors.grip,
  };
}

export function auditBody(scene) {
  const { points, events, visibility, exposures = [] } = scene.inspect();
  const neutral = bodyFigure(scene.frame(0));
  const times = new Set([0, scene.duration, ...Object.values(events), events.lift - .37]);
  for (let frame = 0; frame / scene.fps < scene.duration; frame++) times.add(frame / scene.fps);
  const handIntervals = layer => exposures.find(row => row.actor === 'keeper' && row.layer === layer)?.intervals ??
    [{ start: 0, end: scene.duration, kind: 'hold', drawing: 'default' }];
  const handExposures = { near: handIntervals('hand'), far: handIntervals('farHand') };
  for (const intervals of Object.values(handExposures)) {
    for (const { start } of intervals) times.add(start);
  }
  const range = () => ({ min: Infinity, max: -Infinity });
  const limits = {
    supportError: 0, ankleJoinError: 0, graspError: 0, upperArmLengthError: 0, forearmLengthError: 0, legLengthError: 0,
    farUpperArmLengthError: 0, farForearmLengthError: 0, shoulderError: 0, farShoulderError: 0,
    wristJoinError: 0, farWristJoinError: 0, farPalmError: 0,
    minRightElbowClearance: Infinity,
    pelvisDrop: 0, pelvisTravel: 0, stanceMargin: Infinity, graspSamples: 0,
    rearHeelRise: 0, rearAnkleDorsiflexion: 0,
    rearKneeFlexion: range(), nearKneeFlexion: range(), nearElbowFlexion: range(), farElbowFlexion: range(),
    nearElbowTurn: range(), farElbowTurn: range(), projectedHandSeparation: range(),
  };
  for (const time of times) {
    const frame = scene.frame(time);
    const body = bodyFigure(frame);
    const matrices = frame.drawn.find(([id]) => id === 'keeper')[1].matrices;
    const farHand = matrices.get('farHand');
    const spine = matrices.get('spine');
    const elbow = body.elbow;
    const rib = body.rightRibTop;
    const elbowClearance = ((elbow.x - rib.x) * spine.a + (elbow.y - rib.y) * spine.b) / Math.hypot(spine.a, spine.b);
    limits.minRightElbowClearance = Math.min(limits.minRightElbowClearance, elbowClearance);
    if (time >= events.grip) {
      limits.graspError = Math.max(limits.graspError, length(body.grasp, body.ring));
      limits.graspSamples++;
    }
    limits.supportError = Math.max(limits.supportError, length(body.rearToe, points.backToe),
      length(body.nearBoot.ankle, points.frontAnkle), length(body.nearSole, neutral.nearSole));
    limits.ankleJoinError = Math.max(limits.ankleJoinError, length(body.rearAnkle, body.rearBoot.ankle),
      length(body.nearAnkle, body.nearBoot.ankle));
    limits.rearHeelRise = Math.max(limits.rearHeelRise, body.rearToe.y - body.rearBoot.heel.y);
    limits.rearAnkleDorsiflexion = Math.max(limits.rearAnkleDorsiflexion, dorsiflexion(body.rearKnee, body.rearBoot));
    limits.shoulderError = Math.max(limits.shoulderError, length(body.shoulder, body.upper));
    limits.farShoulderError = Math.max(limits.farShoulderError, length(body.farShoulder, origin(matrices.get('farUpper'))),
      length(body.farShoulder, localPoint(matrices.get('spine'), -29, -104)));
    limits.wristJoinError = Math.max(limits.wristJoinError, length(body.wrist, localPoint(matrices.get('lower'), 81)));
    limits.farWristJoinError = Math.max(limits.farWristJoinError, length(body.farWrist, localPoint(matrices.get('farLower'), forearm)),
      length(body.farWrist, origin(farHand)));
    limits.farPalmError = Math.max(limits.farPalmError, length(body.farPalm, localPoint(farHand, 10)));
    limits.upperArmLengthError = Math.max(limits.upperArmLengthError, Math.abs(length(body.upper, body.elbow) - upperArm));
    limits.forearmLengthError = Math.max(limits.forearmLengthError, Math.abs(length(body.elbow, body.wrist) - forearm));
    limits.farUpperArmLengthError = Math.max(limits.farUpperArmLengthError,
      Math.abs(length(body.farShoulder, body.farElbow) - upperArm));
    limits.farForearmLengthError = Math.max(limits.farForearmLengthError,
      Math.abs(length(body.farElbow, body.farWrist) - forearm));
    limits.legLengthError = Math.max(limits.legLengthError,
      Math.abs(length(body.rearHip, body.rearKnee) - 88), Math.abs(length(body.rearKnee, body.rearAnkle) - 88),
      Math.abs(length(body.nearHip, body.nearKnee) - 88), Math.abs(length(body.nearKnee, body.nearAnkle) - 88));
    limits.pelvisDrop = Math.max(limits.pelvisDrop, body.pelvis.y - neutral.pelvis.y);
    limits.pelvisTravel = Math.max(limits.pelvisTravel, length(body.pelvis, neutral.pelvis));
    limits.stanceMargin = Math.min(limits.stanceMargin,
      body.pelvis.x - points.backToe.x, points.frontAnkle.x - body.pelvis.x);
    const nearElbowTurn = bend(body.shoulder, body.elbow, body.wrist);
    const farElbowTurn = bend(body.farShoulder, body.farElbow, body.farWrist);
    const measurements = {
      rearKneeFlexion: Math.abs(bend(body.rearHip, body.rearKnee, body.rearAnkle)),
      nearKneeFlexion: Math.abs(bend(body.nearHip, body.nearKnee, body.nearAnkle)),
      nearElbowTurn, farElbowTurn, nearElbowFlexion: Math.abs(nearElbowTurn), farElbowFlexion: Math.abs(farElbowTurn),
      projectedHandSeparation: length(body.grasp, body.farPalm),
    };
    for (const [name, value] of Object.entries(measurements)) {
      limits[name].min = Math.min(limits[name].min, value);
      limits[name].max = Math.max(limits[name].max, value);
    }
  }
  for (const [name, value] of Object.entries(limits)) {
    if (name.endsWith('Error')) assert.ok(value < geometryTolerance, `${name} = ${value}`);
  }
  assert.ok(limits.nearElbowTurn.max < -geometryTolerance, 'Near elbow crosses its straight axis');
  assert.ok(limits.farElbowTurn.max < -geometryTolerance, 'Far elbow crosses its straight axis');
  assert.ok(limits.minRightElbowClearance > 3, 'Right elbow crosses the projected side of the ribcage');
  assert.ok(limits.farElbowFlexion.max - limits.farElbowFlexion.min > geometryTolerance, 'Far elbow does not articulate');
  assert.ok(limits.projectedHandSeparation.min > geometryTolerance, 'Hand landmarks coincide in the drawing plane');
  assert.ok(limits.graspSamples > 90);
  assert.ok(limits.stanceMargin > 4);
  assert.ok(limits.pelvisDrop > 20);
  assert.ok(limits.rearHeelRise > 15);
  assert.ok(limits.rearAnkleDorsiflexion < 45);
  return { samples: times.size, neutral, proportions: {
    crownToNearSole: neutral.nearSole.y - neutral.crown.y,
    crownToChin: length(neutral.crown, neutral.chin), upperArm, forearm, legLinks: [88, 88],
  }, events, visibility, handExposures, ...limits,
  measurementScope: 'Joint angles and hand landmark distances in the 2D drawing plane. Hand shapes may overlap at distinct landmarks.' };
}
