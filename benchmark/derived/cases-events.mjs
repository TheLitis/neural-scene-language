const canvas = { width: 320, height: 180, duration: 6, fps: 24 };
const frameTimes = [0, 0.875, 1.625, 2.375, 3.125, 3.875, 4.625, 5.375, 6];
const paint = { night: '#101D32', panel: '#1C2E48', beam: '#375773', soft: '#647D9D',
  white: '#F3F4EC', teal: '#56D4B5', pink: '#EE748A', amber: '#F4B459', lilac: '#AC9AF9' };

const rect = (id, x, y, w, h, fill) => ({ type: 'rect', id, x, y, w, h, fill });
const circle = (id, x, y, r, fill) => ({ type: 'circle', id, x, y, r, fill });
const world = shapes => ({ ...canvas, bg: paint.night, shapes });
const clean = value => Math.round(value * 1e6) / 1e6;
const track = (...keys) => keys.map(([time, value]) => [clean(time), clean(value)]);
const mapTrack = (keys, transform) => keys.map(([time, value]) => [time, clean(transform(value))]);

function valueAt(keys, time) {
  if (time <= keys[0][0]) return keys[0][1];
  for (let index = 1; index < keys.length; index++) {
    const [rightTime, right] = keys[index];
    if (time <= rightTime) {
      const [leftTime, left] = keys[index - 1];
      return left + (right - left) * ((time - leftTime) / (rightTime - leftTime));
    }
  }
  return keys.at(-1)[1];
}

function combinedTrack(inputs, combine) {
  const times = [...new Set(inputs.flatMap(keys => keys.map(([t]) => t)))].sort((a, b) => a - b);
  return times.map(t => [t, clean(combine(inputs.map(keys => valueAt(keys, t))))]);
}

function scenario({id, family, title, description, initial, build, describe, edits}) {
  let state = initial;
  const initialWorld = build(initial);
  let accepted = initialWorld;
  const steps = edits.map(({request, change, conflicts, extra}) => {
    const requested = { ...state, ...change };
    const conditions = describe(requested);
    if (extra) conditions.push(extra);
    if (!conflicts) {
      state = requested;
      accepted = build(state);
    }
    return { request, conditions, expected: accepted, ...(conflicts && { conflicts }) };
  });
  return { id, family, title, description, initial: initialWorld, steps, times: frameTimes };
}

const detectors = ['a', 'b', 'c'];
const detectorColor = [paint.teal, paint.pink, paint.amber];
const weights = [0.75, 1, 1.25];
const scannerStart = 32, scannerEnd = 286, bendX = 149;
const barBase = 149, barRest = 7, mixRest = 5;

function timingDecoder(s) {
  const scan = s.release === s.bend
    ? track([s.launch, scannerStart], [s.bend, bendX], [s.end, scannerEnd])
    : track([s.launch, scannerStart], [s.bend, bendX], [s.release, bendX], [s.end, scannerEnd]);
  function crossingTime(x) {
    if (x <= bendX) return s.launch + (s.bend - s.launch) * (x - scannerStart) / (bendX - scannerStart);
    return s.release + (s.end - s.release) * (x - bendX) / (scannerEnd - bendX);
  }
  const pulses = s.gates.map((gate, index) => {
    const onset = crossingTime(gate) + s.lag + index * 0.06;
    const peakTime = onset + s.rise + index * 0.04;
    return track([onset, barRest], [peakTime, barRest + s.gain * weights[index]],
      [peakTime + s.fall, barRest]);
  });
  const mix = combinedTrack(pulses, heights => mixRest + (heights[0] + 2 * heights[1] + heights[2] - 4 * barRest) / 4);
  const shapes = [
    rect('scannerPanel', 16, 20, 288, 41, paint.panel),
    rect('scanAxis', 26, 40, 267, 2, paint.soft),
    rect('readoutPanel', 16, 76, 288, 87, paint.panel),
    rect('readoutAxis', 27, barBase, 265, 2, paint.soft),
    rect('bendMark', bendX - 1, 23, 2, 34, paint.soft),
  ];
  detectors.forEach((id, index) => {
    shapes.push(rect('gate_' + id, s.gates[index] - 1, 28, 2, 27, detectorColor[index]));
  });
  shapes.push(circle('scanner', scan, 41, 5, paint.white));
  shapes.push(circle('scannerPilot', mapTrack(scan, x => x - 9), 41, 2, paint.lilac));
  detectors.forEach((id, index) => {
    const x = 56 + index * 65, pulse = pulses[index];
    shapes.push(rect('bar_' + id, x, mapTrack(pulse, h => barBase - h), 20, pulse, detectorColor[index]));
    shapes.push(circle('tip_' + id, x + 10, mapTrack(pulse, h => barBase - h - 5), 2.5, paint.white));
  });
  shapes.push(rect('mix', 260, mapTrack(mix, h => barBase - h), 18, mix, paint.lilac));
  shapes.push(circle('mixTip', 269, mapTrack(mix, h => barBase - h - 5), 2.5, paint.white));
  return world(shapes);
}

function timingConditions(s) {
  return [
    'FRAME: Keep all established object IDs, shapes, palette, panels, axes, and paint order. Geometry fields not redefined below remain as in the input artwork.',
    `SWEEP: The white scanner center starts at x=${scannerStart} at ${s.launch}s, reaches x=${bendX} at ${s.bend}s, pauses there until ${s.release}s, and reaches x=${scannerEnd} at ${s.end}s. Hold the endpoint values before and after the sweep. Each traveling leg is linear. The small pilot dot stays 9 units left of the white scanner center.`,
    `DETECTORS: The center x of detector lines A, B, and C is respectively ${s.gates.join(', ')}. These are screen coordinates, not each line's left edge. Their vertical geometry is fixed.`,
    `PULSES: For detector index i (A=0, B=1, C=2), the pulse starts ${s.lag}s plus i×0.06s after the scanner center reaches that detector center. Then its bar height rises from 7 by gain×weight[i] over ${s.rise}s plus i×0.04s, and falls back over ${s.fall}s. Gain is ${s.gain}. The A/B/C weights are 0.75/1/1.25. Ramps are linear; height is 7 outside the pulse.`,
    'ANCHORS: All bars stand on the lower axis. Each white tip is centered over its own bar and is 5 units above its bar top. Preserve the existing bar widths and lower axis location.',
    'MIX: At every moment, the purple mix bar height is 5 plus the weighted mean of the three detector bars’ excursions from rest, with weights A:B:C = 1:2:1. Its tip follows the same rule as the other tips. Preserve the color, width, and x of the mix.',
  ];
}

function decoder(index) {
  const initial = {
    launch: 0.24 + index * 0.08, bend: 1.38 + index * 0.12, release: 1.38 + index * 0.12,
    end: 4.72 + index * 0.08, gates: [85 + index * 2, 182 + index * 8, 226 + index * 4],
    lag: 0.17, gain: 33 + index * 3, rise: 0.37, fall: 0.46,
  };
  const moved = 246 + index * 5;
  const bend = clean(initial.bend - 0.15);
  const stopped = clean(bend + 0.48);
  const earlyB = 138 - index * 4;
  const lag = 0.26 + index * 0.03;
  const gain = 35 + index * 4;
  const deadline = 3.97;
  return scenario({
    id: 'phase_decoder_' + (index + 1), family: 'phase_decoder', title: 'Phase decoder ' + (index + 1),
    description: 'A moving white scanner triggers three colored detector lines. A row of diagnostic pulses and a purple weighted mix show the induced response.',
    initial, build: timingDecoder, describe: timingConditions,
    edits: [
      { change: { gates: [initial.gates[0], initial.gates[1], moved], bend, release: bend },
        request: `Move detector C’s center to x=${moved} and move the scanner’s change of speed to ${bend}s. Keep the bend position and the scanner’s start/end schedule. Keep the current acquisition and mix rules.` },
      index === 1 ? {
        request: `Make detector C’s lower bar start rising by absolute time ${deadline}s. Keep the accepted sweep, detector positions, and pulse delay exactly as specified. If the requirement is impossible, identify the incompatible condition IDs before changing anything.`,
        extra: `DEADLINE: The C bar must start rising no later than absolute time ${deadline}s.`,
        conflicts: ['SWEEP', 'DETECTORS', 'PULSES', 'DEADLINE'],
      } : {
        change: { release: stopped }, request: `Keep the current bend arrival and add a pause there through ${stopped}s. The scanner still reaches the final position on the accepted schedule. Carry the pause’s consequences through each detector pulse and mix.`,
      },
      { change: { gates: [initial.gates[0], earlyB, moved], lag, gain },
        request: `Move B’s center to x=${earlyB}; set the common response lag to ${clean(lag)}s and gain to ${gain}. Retain C’s accepted location and the scanner’s active sweep schedule. The three pulses and mix still follow the timing/level rules.` },
      { change: { rise: 0.54, fall: 0.51, end: clean(initial.end - 0.23) },
        request: `Advance the scanner’s finishing time by 0.23s from its accepted value. Set the common rise duration to 0.54s and the fall duration to 0.51s, keeping the detector-specific rise additions. Keep the accepted bend schedule, geometry and mix rule.` },
    ],
  });
}

const leftStart = 26, rightStart = 294;
const probeNames = ['a', 'b'];
const probeColor = [paint.teal, paint.amber];
const gateMinX = 119, gateMaxX = 212;
const readoutY = 156;

function orbitTiming(s) {
  const left = s.center - s.span / 2, right = s.center + s.span / 2;
  const trajectories = [
    track([s.aLaunch, leftStart], [s.aEnd, rightStart]),
    track([s.bLaunch, rightStart], [s.bEnd, leftStart]),
  ];
  const atX = (keys, x) => {
    const [[t0, x0], [t1, x1]] = keys;
    return t0 + (t1 - t0) * (x - x0) / (x1 - x0);
  };
  const transits = [
    [atX(trajectories[0], left), atX(trajectories[0], right)],
    [atX(trajectories[1], right), atX(trajectories[1], left)],
  ];
  const begin = Math.max(transits[0][0], transits[1][0]);
  const end = Math.min(transits[0][1], transits[1][1]);
  return { left, right, trajectories, transits, begin, end };
}

function observatoryWorld(s) {
  const { left, right, trajectories, transits, begin, end } = orbitTiming(s);
  const focus = combinedTrack(trajectories, ([a, b]) => (s.weight * a + b) / (1 + s.weight));
  const exposure = track([begin, 5], [end, 92], [end + s.reset, 5]);
  const shapes = [
    rect('field', 13, 19, 294, 102, paint.panel),
    rect('readout', 13, 131, 294, 35, paint.panel),
    rect('gateWash', left, 24, right - left, 92, '#273C5B'),
    rect('gateLeft', left - 1, 24, 2, 92, paint.lilac),
    rect('gateRight', right - 1, 24, 2, 92, paint.lilac),
    rect('lane_a', 19, 49, 282, 2, paint.beam),
    rect('lane_b', 19, 89, 282, 2, paint.beam),
    rect('scopeGuide', 19, 106, 282, 3, paint.soft),
  ];
  probeNames.forEach((id, index) => {
    const y = 50 + index * 40, x = trajectories[index], [entry, exit] = transits[index];
    const gain = track([entry, 4], [exit, 18], [exit + s.reset, 4]);
    shapes.push(circle('probe_' + id, x, y, 6, probeColor[index]));
    shapes.push(circle('spark_' + id, mapTrack(x, position => position + (index ? 10 : -10)), y, 2, paint.white));
    shapes.push(rect('gain_' + id, 42 + index * 31, mapTrack(gain, h => readoutY - h), 17, gain, probeColor[index]));
  });
  shapes.push(rect('focus', mapTrack(focus, x => x - 3), 101, 6, 12, paint.white));
  shapes.push(rect('exposure', 165, 143, exposure, 9, paint.pink));
  shapes.push(circle('exposureTip', mapTrack(exposure, w => 165 + w + 4), 147.5, 2, paint.white));
  return world(shapes);
}

function observatoryConditions(s) {
  return [
    'FRAME: Preserve the existing field and readout panels, rails, global colors, shape IDs, and order. The moving objects retain all geometry except the explicitly described fields.',
    `TRACKS: Probe A travels linearly rightward from center x=${leftStart} at ${s.aLaunch}s to x=${rightStart} at ${s.aEnd}s. Probe B travels linearly leftward from center x=${rightStart} at ${s.bLaunch}s to x=${leftStart} at ${s.bEnd}s. Center x holds outside the stated time ranges. Keep their lanes fixed. Each white spark stays 10 units behind its own direction of travel.`,
    `WINDOW: The observation window is centered at x=${s.center} and has span ${s.span}. The purple gate lines are 2 units wide and centered on the window edges. The darker gate wash is exactly as wide as the window. The gate remains stationary during the clip.`,
    'TRANSIT: A probe is in the observation window from the instant its center reaches the first edge it meets to the instant its center reaches the other edge.',
    `READOUT: Each colored gain bar rises linearly in height from 4 on its probe’s entry to 18 on its exit, then falls to 4 over ${s.reset}s. It holds at 4 outside this period and keeps its bottom at y=${readoutY}.`,
    `FOCUS: The center x of the white marker over the scope guide is the weighted mean of the two probes’ current center x values. The relative weight applied to A is ${s.weight} and B’s weight is 1.`,
    `EXPOSURE: Use the common interval when both probe centers are in the observation window. The exposure rectangle stays 5 units wide until that interval begins, then grows linearly to 92 at the interval end, then shrinks back to 5 over ${s.reset}s. Its x does not change. The small white tip remains 4 units right of its right edge.`,
  ];
}

function observatory(index) {
  const initial = {
    aLaunch: 0.25 + 0.12 * index, aEnd: 5.39 - 0.08 * index,
    bLaunch: 0.51 + 0.12 * index, bEnd: 5.67 - 0.07 * index,
    center: 153 + 9 * index, span: 61 + 8 * index, reset: 0.36, weight: 1.75,
  };
  const center = 169 + 4 * index, span = 68 + 7 * index;
  const bLaunch = clean(initial.bLaunch + 0.44), aEnd = clean(initial.aEnd - 0.18);
  const actual = orbitTiming({ ...initial, center, span, bLaunch, aEnd });
  if (actual.end - actual.begin >= 1.19 || actual.end <= actual.begin) throw new Error('Invalid transit test schedule');
  if (center - span / 2 < gateMinX || center + span / 2 > gateMaxX) throw new Error('Window extends outside the readout scale');
  return scenario({
    id: 'twin_transit_' + (index + 1), family: 'twin_transit', title: 'Twin transit ' + (index + 1),
    description: 'Two colored probes travel through an astronomical aperture in opposite directions. A focus marker follows their weighted positions, the paired bars follow the individual transits, and the exposure meter follows the shared transit.',
    initial, build: observatoryWorld, describe: observatoryConditions,
    edits: [
      { change: { center, span },
        request: `Move the aperture center to x=${center} and give it a span of ${span}. Preserve both trajectories and update each readout’s event schedule so it still follows the actual transits.` },
      { change: { bLaunch, aEnd },
        request: 'Delay B’s launch by 0.44s while holding its accepted finish time. Advance A’s finish by 0.18s while holding its accepted launch time. Retain the aperture and recompute the consequences for the transit and tracking marks.' },
      index === 0 ? {
        request: 'The two probes must now share the aperture for at least 1.19s. Hold the current trajectories and aperture geometry fixed. If these conditions cannot hold together, return the incompatible condition IDs before changing anything.',
        extra: 'MINIMUM: Require both probe centers to be in the observation window together for at least 1.19s.',
        conflicts: ['TRACKS', 'WINDOW', 'MINIMUM'],
      } : {
        change: { weight: 2.25, reset: 0.48 },
        request: 'Reweight the focus so A has 2.25 times B’s weight and set the common reset duration to 0.48s. Keep both probe trajectories and the aperture on their accepted values.',
      },
      { change: { center: center - 11, span: span + 13, weight: 1.5 },
        request: 'Move the aperture 11 units left from its accepted center. Widen it by 13 units in total about the new center, and give A a focus weight of 1.5 times B’s. Preserve both probe trajectories and the accepted reset behavior.' },
    ],
  });
}

export const events = [
  ...Array.from({ length: 3 }, (_, index) => decoder(index)),
  ...Array.from({ length: 2 }, (_, index) => observatory(index)),
];
