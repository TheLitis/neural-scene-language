import assert from 'node:assert/strict';

const tolerance = 1e-8;
const rounded = value => Number(value.toFixed(6));
const point = ({ x, y }) => ({ x: rounded(x), y: rounded(y) });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const offset = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const within = (value, limit, message) => assert.ok(value < limit, `${message}: ${value}`);

function measure(scene, time) {
  const { drawn, viewport } = scene.frame(time);
  const poses = new Map(drawn);
  const sailor = poses.get('sailor');
  const arm = poses.get('arm');
  const lamp = poses.get('lamp');
  return {
    time, viewport,
    shoulder: sailor.anchors.shoulder,
    neck: sailor.anchors.neckPivot,
    eye: sailor.anchors.eye,
    upper: arm.matrices.get('upper'),
    elbow: arm.matrices.get('lower'),
    wrist: arm.matrices.get('hand'),
    grasp: arm.anchors.grasp,
    ring: lamp.anchors.grip,
    base: lamp.anchors.base,
    flameOpacity: lamp.matrices.get('flame').opacity,
  };
}

function onScreen({ x, y }, { viewport }, width) {
  const scale = width / viewport.width;
  return point({ x: (x - viewport.x) * scale, y: (y - viewport.y) * scale });
}

function furthest(samples, name, reference) {
  const maximum = samples.reduce((max, sample) => {
    const displacement = distance(sample[name], reference);
    return displacement > Math.max(max.distance, tolerance) ? { time: sample.time, distance: displacement } : max;
  }, { time: samples[0].time, distance: 0 });
  return { time: rounded(maximum.time), distance: rounded(maximum.distance) };
}

function measureArc(samples, name) {
  const from = samples[0][name];
  const to = samples.at(-1)[name];
  const chord = distance(to, from);
  const delta = offset(to, from);
  let length = 0;
  let deviation = 0;
  for (let i = 1; i < samples.length; i++) {
    const current = samples[i][name];
    length += distance(current, samples[i - 1][name]);
    if (chord > tolerance) {
      const { x, y } = offset(current, from);
      deviation = Math.max(deviation, Math.abs(delta.x * y - delta.y * x) / chord);
    }
  }
  return {
    from: point(from), to: point(to), chord: rounded(chord), sampledLength: rounded(length),
    maximumDistanceFromChord: rounded(deviation),
  };
}

function measureVelocity(grid, start, end, fps) {
  let ringPeak = { frame: start, speed: 0 };
  let basePeak = { frame: start, speed: 0 };
  const samples = [];
  for (let frame = start; frame <= end; frame++) {
    const before = grid[frame - 1];
    const after = grid[frame];
    const ring = offset(after.ring, before.ring);
    const base = offset(after.base, before.base);
    const ringSpeed = Math.hypot(ring.x, ring.y) * fps;
    const baseSpeed = Math.hypot(base.x, base.y) * fps;
    if (ringSpeed > ringPeak.speed) ringPeak = { frame, speed: ringSpeed };
    if (baseSpeed > basePeak.speed) basePeak = { frame, speed: baseSpeed };
    samples.push([frame, ...[ring.x, ring.y, base.x, base.y].map(delta => rounded(delta * fps))]);
  }
  return {
    ringPeak: { ...ringPeak, speed: rounded(ringPeak.speed) },
    basePeak: { ...basePeak, speed: rounded(basePeak.speed) },
    samples,
  };
}

function sampleScene(scene) {
  const info = scene.inspect();
  const grid = Array.from({ length: info.duration * info.fps }, (_, i) => measure(scene, i / info.fps));
  const events = Object.fromEntries(Object.entries(info.events).map(([name, time]) => [name, measure(scene, time)]));
  const ending = measure(scene, info.duration);
  const samples = [...new Map([...grid, ...Object.values(events), ending].map(sample => [sample.time, sample])).values()];
  return { info, grid, events, ending, samples };
}

function describeTake({ info, grid, events, ending, samples }) {
  const { fps, width, points } = info;
  const { ready, grip, lift, ignite } = events;
  const contact = info.contacts.find(({ id }) => id === 'liftLantern');
  assert.equal(contact.start, grip.time);
  assert.equal(contact.end, info.duration);
  const gripping = samples.filter(sample => sample.time >= grip.time);
  const maximumGripError = Math.max(...gripping.map(({ grasp, ring }) => distance(grasp, ring)));
  const maximumShoulderError = Math.max(...samples.map(({ upper, shoulder }) => distance(upper, shoulder)));
  const maximumUpperArmLengthError = Math.max(...samples.map(({ upper, elbow }) => Math.abs(distance(upper, elbow) - 110)));
  const maximumForearmLengthError = Math.max(...samples.map(({ elbow, wrist }) => Math.abs(distance(elbow, wrist) - 114)));
  const maximumWristError = Math.max(...samples.map(({ wrist, grasp }) => distance(wrist, grasp)));
  within(maximumGripError, tolerance, 'Hand and lantern ring alignment');
  within(maximumShoulderError, tolerance, 'Upper arm and coat shoulder alignment');
  within(maximumUpperArmLengthError, tolerance, 'Upper arm length');
  within(maximumForearmLengthError, tolerance, 'Forearm length');
  within(maximumWristError, tolerance, 'Wrist and grasp alignment');
  within(distance(grip.ring, points.ledgeGrip), tolerance, 'Ring at ledge on grip');
  within(distance(lift.ring, points.liftedGrip), tolerance, 'Ring at raised target on lift');

  const firstMovingFrame = grid.findIndex(({ time, ring }) =>
    time > grip.time && distance(ring, points.ledgeGrip) >= tolerance);
  const arrivalFrame = grid.findIndex(({ time, ring }, i) =>
    i >= firstMovingFrame && time >= lift.time && distance(ring, points.liftedGrip) < tolerance);
  assert.ok(firstMovingFrame > 0 && arrivalFrame >= firstMovingFrame, 'Frame grid spans both ledge and raised ring');
  const lastOnLedgeFrame = firstMovingFrame - 1;
  const beforeLift = [grip, ...grid.slice(Math.ceil(grip.time * fps), firstMovingFrame)];
  const lifting = grid.slice(lastOnLedgeFrame, arrivalFrame + 1);
  const afterLift = [lift, ...grid.slice(arrivalFrame), ending];
  const signal = sample => ({
    time: sample.time, ring: point(sample.ring), ringInFrame: onScreen(sample.ring, sample, width),
    base: point(sample.base), shoulder: point(sample.shoulder), elbow: point(sample.elbow),
    eye: point(sample.eye), flameOpacity: rounded(sample.flameOpacity),
  });
  return {
    landmarks: {
      ready: signal(ready), grip: signal(grip), lastOnLedgeFrame: signal(grid[lastOnLedgeFrame]),
      lift: signal(lift), ignite: signal(ignite), end: signal(ending),
    },
    attachment: {
      gripSamples: gripping.length, jointSamples: samples.length,
      gripEventError: distance(grip.grasp, grip.ring),
      maximumGripError, maximumShoulderError, maximumUpperArmLengthError, maximumForearmLengthError, maximumWristError,
    },
    ledgeHold: {
      lastOnLedgeFrame,
      sampledSecondsAfterGrip: rounded(grid[lastOnLedgeFrame].time - grip.time),
      ringExcursion: furthest(beforeLift, 'ring', grip.ring),
      baseExcursion: furthest(beforeLift, 'base', grip.base),
      shoulderExcursion: furthest(beforeLift, 'shoulder', grip.shoulder),
      elbowExcursion: furthest(beforeLift, 'elbow', grip.elbow),
      neckExcursion: furthest(beforeLift, 'neck', grip.neck),
      eyeExcursion: furthest(beforeLift, 'eye', grip.eye),
    },
    activeLift: {
      firstMovingFrame, arrivalFrame, sampledSeconds: rounded((arrivalFrame - lastOnLedgeFrame) / fps),
      ringArc: measureArc(lifting, 'ring'), baseArc: measureArc(lifting, 'base'),
      velocity: measureVelocity(grid, Math.max(firstMovingFrame - 1, 1), Math.min(arrivalFrame + 1, grid.length - 1), fps),
    },
    raisedHold: {
      secondsFromLift: rounded(info.duration - lift.time),
      ringExcursion: furthest(afterLift, 'ring', lift.ring),
      baseExcursion: furthest(afterLift, 'base', lift.base),
    },
  };
}

export function auditPerformance(original, revised, retimed) {
  const before = sampleScene(original);
  const after = sampleScene(revised);
  const retake = sampleScene(retimed);
  const staging = ({ width, height, fps, duration, shots }) => ({ width, height, fps, duration, shots });
  assert.equal(before.info.fps, 24);
  assert.deepEqual(staging(after.info), staging(before.info));
  assert.deepEqual(staging(retake.info), staging(after.info));
  assert.deepEqual(after.info.events, before.info.events);
  assert.deepEqual(after.info.points, before.info.points);
  assert.deepEqual(before.samples.map(({ time, viewport }) => [time, viewport]),
    after.samples.map(({ time, viewport }) => [time, viewport]));
  return {
    sampling: {
      fps: before.info.fps, firstFrame: 0, lastFrame: before.grid.length - 1,
      includesExactEventTimesAndEnd: true, matchingViewportSamples: before.samples.length,
      distanceUnits: 'scene units', projectedDistanceUnits: 'output pixels',
      velocityUnits: 'scene units per second',
      velocityColumns: ['endFrame', 'ringVx', 'ringVy', 'baseVx', 'baseVy'],
      ledgeTolerance: tolerance,
    },
    retime: {
      liftSeconds: rounded(retake.events.lift.time - after.events.lift.time),
      igniteSeconds: rounded(retake.events.ignite.time - after.events.ignite.time),
      raisedRingOffset: point(offset(retake.events.lift.ring, after.events.lift.ring)),
    },
    original: describeTake(before),
    revised: describeTake(after),
    retimed: describeTake(retake),
  };
}
