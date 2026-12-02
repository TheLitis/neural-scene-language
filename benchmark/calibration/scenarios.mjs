// Fixed fixtures for the calibration set. The analytic state is consumed by the
// evaluator. Only description, request, and the active conditions go to the model.
const canvas = { width: 320, height: 180, duration: 4, fps: 20, bg: '#F3EFE8' };
const theme = {
  steel: '#355066', paper: '#FDFBF6', rust: '#BF593F',
  mint: '#80C8AD', gold: '#EEAB57', ink: '#253747', violet: '#6259A3',
};

const rect = (id, x, y, w, h, fill) => ({ type: 'rect', id, x, y, w, h, fill });
const circle = (id, x, y, r, fill) => ({ type: 'circle', id, x, y, r, fill });
const world = shapes => ({ ...canvas, shapes });
const shift = (track, amount) => track.map(([t, v]) => [t, v + amount]);
const mapValues = (track, fn) => track.map(([t, v]) => [t, fn(v)]);
const pairs = (times, values) => times.map((t, i) => [t, values[i]]);
const number = value => String(Math.round(value * 1000000) / 1000000);

function createScenario({
  id, family, title, initial, describe, build, conditions, steps, times,
}) {
  let state = initial;
  let accepted = build(state);
  const startingWorld = accepted;
  const description = describe(state);
  return {
    id, family, title, description, initial: startingWorld, times,
    steps: steps.map(action => {
      const requested = { ...state, ...action.change };
      if (!action.conflicts) {
        state = requested;
        accepted = build(state);
      }
      return {
        request: action.request,
        conditions: conditions(requested),
        expected: accepted,
        ...(action.conflicts && { conflicts: action.conflicts }),
      };
    }),
  };
}

function conveyorConditions(s) {
  return [
    'FRAME: Use the established colors, object IDs, and shape order. Background, track and signal housing stay fixed.',
    `SCREEN: The opaque screen is x=${s.screenX}, y=62, width ${s.screenW}, height 78. Its size and location are fixed for this request. It is drawn in front of the cargo and its label.`,
    `SIZE: Cargo is rigid, width ${s.width} and height ${s.height}. Its bottom stays at y=138.`,
    `OCCLUSION: The cargo center is aligned under the screen center at t=${s.arrive}s and remains there until t=${s.depart}s. At arrival the screen must fully cover the cargo, including its whole silhouette. Edge contact counts as coverage.`,
    'TRAVEL: Cargo starts with its left edge x=20 at t=0 and ends with its right edge x=300 at t=4. Its travel is linear before arrival and after departure.',
    'LABEL: The center of the small label stays one quarter of the cargo width from its left edge and halfway down from its top. Label radius and color stay fixed.',
    'STATUS: The indicator starts at x=24. It reaches x=112 at cargo arrival and holds there until departure. It reaches x=196 at t=4. It has linear motion between these positions and holds its original y, radius and color.',
    `TROLLEY: A small independent trolley travels at fixed y=148. Its x is 275 at t=0, 144 at t=${s.meet}s, and 36 at t=4. Use linear travel. Its size and color stay fixed.`,
  ];
}

function conveyorWorld(s) {
  const keys = [0, s.arrive, s.depart, 4];
  const coveredX = s.screenX + (s.screenW - s.width) / 2;
  const x = pairs(keys, [20, coveredX, coveredX, 300 - s.width]);
  return world([
    rect('rail', 15, 138, 290, 5, theme.steel),
    rect('housing', 14, 14, 192, 20, theme.ink),
    rect('trolley', [[0, 275], [s.meet, 144], [4, 36]], 148, 18, 12, theme.violet),
    rect('cargo', x, 138 - s.height, s.width, s.height, theme.rust),
    circle('label', shift(x, s.width / 4), 138 - s.height / 2, 4, theme.paper),
    rect('screen', s.screenX, 62, s.screenW, 78, theme.steel),
    circle('indicator', pairs(keys, [24, 112, 112, 196]), 24, 5, theme.gold),
  ]);
}

function conveyor(i) {
  const n = i + 1;
  const initial = {
    width: 42 + i * 2, height: 37 + i * 3, screenX: 104 + i * 6,
    screenW: 76 + i * 4, arrive: 1.24 + i * 0.1, depart: 1.86 + i * 0.1, meet: 2.45,
  };
  const width = initial.width + 12, height = initial.height + 8;
  const moved = 127 + i * 7, arrive = 1.13 + i * 0.16, depart = 1.91 + i * 0.12;
  const wider = initial.screenW + 18, meet = 2.73 + i * 0.1;
  const conflicts = ['SIZE', 'SCREEN', 'OCCLUSION'];
  return createScenario({
    id: 'conveyor_' + n, family: 'conveyor', title: 'Conveyor ' + n,
    initial,
    build: conveyorWorld, conditions: conveyorConditions,
    times: [0, 0.475, 0.925, 1.175, 1.425, 1.675, 1.975, 2.425, 2.825, 3.275, 3.675, 4],
    describe: s => [
      'A cargo crate travels along a rail under a stationary foreground screen. The warm status light follows the crate schedule along a dark housing. A small cart crosses independently on a lower lane.',
      ...conveyorConditions(s),
    ].join('\n'),
    steps: [
      {
        change: { width, height },
        request: `Resize the cargo to ${width} × ${height} under SIZE. It still rests on the same rail. Reapply the label offsets, coverage at the same time and the fixed right edge at the finish.`,
      },
      i === 1 ? {
        change: { width: wider }, conflicts,
        request: `Set the rigid cargo width exactly to ${wider}. Require full cover by the same fixed screen at the same arrival time. Preserve every other active condition.`,
      } : {
        change: { screenX: moved, arrive, depart },
        request: `Move the screen to x=${moved} and keep its width. Bring the cargo to the new screen center at ${number(arrive)}s, hold until ${number(depart)}s and preserve both endpoint edges at their original times. The status indicator still follows the arrival and departure.`,
      },
      i === 2 ? {
        change: { width: wider }, conflicts,
        request: `Set cargo width to exactly ${wider} without changing the rigid shape. The moved screen stays fixed and must still fully cover it on arrival. Preserve the active schedule and geometry.`,
      } : {
        change: { arrive: 1.47, depart: 2.12, meet },
        request: `Set arrival to 1.47s and departure to 2.12s. The independent trolley crosses x=144 at ${number(meet)}s. Update the linked status timing and preserve the geometry and endpoints of the last accepted scene.`,
      },
      {
        change: { width: initial.screenW, meet: 2.23 },
        request: `Make cargo width exactly ${initial.screenW} and change nothing about the screen. At arrival the cargo's horizontal edges may touch the screen's edges. Retain the accepted timings, except move the independent trolley's x=144 crossing to 2.23s.`,
      },
    ],
  });
}

function liftConditions(s) {
  return [
    'FRAME: Rails, roof, skins, object IDs and shape order stay as in the starting scene.',
    `CABIN: Cabin x=111, width ${s.width} and height ${s.height}. Cabin shape stays rigid for this request.`,
    `STOPS: Cabin's bottom edge is at y=151 at t=0, y=${s.top} at t=${number(s.arrive)}s, y=${s.top} at t=${number(s.leave)}s, and y=151 at t=4. It has linear travel and holds between top arrival and departure.`,
    'CEILING: Roof lower edge is fixed at y=27. The cabin top edge must stay at or below it in the picture (y ≥ 27) throughout the run. Touching is allowed.',
    'PANEL: The window upper left remains 10 right and 7 down from the cabin upper left. The round cabin light remains 13 left of the cabin right edge and 13 below its top. Their sizes and colors stay fixed.',
    'WEIGHT: Counterweight x stays at 245. The cabin bottom y and the counterweight bottom y sum to 194 at each instant. Counterweight size stays fixed.',
    'GAUGE: The separate gauge dot stays at x=59. Its center y equals 0.75 times cabin bottom y plus 18. Its size stays fixed.',
  ];
}

function liftWorld(s) {
  const bottom = pairs([0, s.arrive, s.leave, 4], [151, s.top, s.top, 151]);
  return world([
    rect('leftRail', 98, 19, 5, 144, theme.steel),
    rect('rightRail', 202, 19, 5, 144, theme.steel),
    rect('gaugeRail', 55, 27, 8, 118, theme.steel),
    rect('weightRail', 248, 19, 8, 143, theme.steel),
    rect('roof', 99, 17, 108, 10, theme.ink),
    rect('cabin', 111, shift(bottom, -s.height), s.width, s.height, theme.rust),
    rect('window', 121, shift(bottom, 7 - s.height), 34, 12, theme.mint),
    circle('cabinLight', 111 + s.width - 13, shift(bottom, 13 - s.height), 4, theme.gold),
    rect('counterweight', 245, mapValues(bottom, y => 194 - y - 18), 14, 18, theme.violet),
    circle('gaugeDot', 59, mapValues(bottom, y => y * 0.75 + 18), 5, theme.gold),
  ]);
}

function lift(i) {
  const n = i + 1;
  const initial = { width: 69 + 3 * i, height: 30 + 2 * i, top: 72 + 2 * i, arrive: 1.4, leave: 1.94 };
  const width = 64 + i * 4, height = 37 + 2 * i, top = 69 + 2 * i;
  const arrive = 1.16 + i * 0.13, leave = 2.13 + i * 0.11;
  const conflicts = ['CABIN', 'STOPS', 'CEILING'];
  const taller = 58 + i;
  return createScenario({
    id: 'lift_' + n, family: 'lift', title: 'Freight lift ' + n,
    initial, build: liftWorld, conditions: liftConditions,
    times: [0, 0.475, 0.925, 1.175, 1.425, 1.675, 1.975, 2.425, 2.825, 3.275, 3.675, 4],
    describe: s => [
      'An elevator between two rails shares its motion with a counterweight and a side gauge while carrying a window and a round lamp. The roof is fixed above its top stop.',
      ...liftConditions(s),
    ].join('\n'),
    steps: [
      {
        change: { width, height },
        request: `Resize the cabin to ${width} × ${height}. Retain the bottom edge schedule, window and light relationships, counterweight and gauge.`,
      },
      i === 2 ? {
        change: { height: taller }, conflicts,
        request: `Make the cabin exactly ${taller} high. Hold the accepted bottom edge schedule and the fixed clearance requirement at the roof. Leave all other conditions active.`,
      } : {
        change: { top, arrive, leave },
        request: `Move the top stop so the cabin bottom is at y=${top}. Arrive at ${number(arrive)}s, hold until ${number(leave)}s, then return to the original bottom stop at t=4. Keep accepted dimensions and update the window, lamp, counterweight and gauge relationships.`,
      },
      i === 3 ? {
        change: { height: taller }, conflicts,
        request: `Use a rigid cabin height of ${taller} with exactly the current bottom edge stops. The fixed roof still requires the cabin to stay below it throughout the trip.`,
      } : {
        change: { top: 71 + 2 * i, arrive: 1.27, leave: 2.27 },
        request: `Readjust the top stop to a cabin bottom y=${71 + 2 * i}, arrive at 1.27s, and hold until 2.27s. All associated parts follow the accepted layout and the new schedule.`,
      },
      {
        change: { width: 78 - i * 2, height: 40 + i },
        request: `Change only the cabin dimensions to ${78 - i * 2} × ${40 + i}. Keep the accepted timing and its bottom edge. Reapply the interior fittings and roof clearance.`,
      },
    ],
  });
}

const barX = index => 34 + 43 * index;
const BAR_COUNT = 6;

function waveConditions(s) {
  const first = s.reverse ? 'bar5' : 'bar0';
  return [
    'FRAME: Keep established colors, object IDs, and shape order. The backdrop, rail, clearance line and scanner housing are stationary.',
    `BARS: Bars 0–5 stand with their bottom edges exactly on y=${s.base}. Their left coordinates are 34 + 43*i and width is 24, where i is the index. Keep the two alternating bar colors.`,
    `AMPLITUDE: A bar rests at height ${s.rest}. At its peak its height is ${s.even} for even indices and ${s.odd} for odd indices.`,
    `CLEARANCE: Keep all bars below the fixed clearance line at y=${s.clearance}. At every moment each top edge must have y ≥ ${s.clearance}; touching is acceptable.`,
    `TIMING: Pulses start with ${first} at ${number(s.start)}s, followed by adjacent bars in ${s.reverse ? 'right-to-left' : 'left-to-right'} order with a delay of ${number(s.delay)}s. Each rises linearly for ${number(s.rise)}s, then falls linearly for ${number(s.fall)}s. Its rest height applies outside that one pulse.`,
    'SCAN: The round scanner travels at its original y. It is horizontally centered over the first bar at its peak and the last bar at its peak. It moves linearly between those two times and holds the corresponding x outside them.',
  ];
}

function waveWorld(s) {
  const bars = Array.from({ length: BAR_COUNT }, (_, i) => {
    const start = s.start + (s.reverse ? BAR_COUNT - 1 - i : i) * s.delay;
    const h = pairs([start, start + s.rise, start + s.rise + s.fall], [s.rest, i % 2 ? s.odd : s.even, s.rest]);
    return rect('bar' + i, barX(i), mapValues(h, v => s.base - v), 24, h, i % 2 ? theme.mint : theme.gold);
  });
  const ends = s.reverse ? [BAR_COUNT - 1, 0] : [0, BAR_COUNT - 1];
  const scan = pairs([s.start + s.rise, s.start + s.rise + (BAR_COUNT - 1) * s.delay], ends.map(i => barX(i) + 12));
  return world([
    rect('board', 20, 33, 278, 124, theme.ink),
    rect('baseRail', 29, s.base, 258, 3, theme.mint),
    rect('clearanceLine', 29, s.clearance - 2, 258, 2, theme.steel),
    rect('scannerHousing', 28, 12, 258, 12, theme.ink),
    ...bars,
    circle('scanner', scan, 18, 4, theme.rust),
  ]);
}

function wave(i) {
  const n = i + 1;
  const initial = {
    base: 145, clearance: 49 + i * 2, rest: 13 + i,
    even: 61 + i, odd: 66 + i, start: 0.25, delay: 0.32 + i * 0.02,
    rise: 0.51, fall: 0.57, reverse: false,
  };
  const even = 76 + i, odd = 56 + i * 2, bad = 112 + i;
  const moveStart = 0.2 + i * 0.045, moveDelay = 0.27 + i * 0.03, fall = 0.64 - i * 0.02;
  const conflicts = ['AMPLITUDE', 'BARS', 'CLEARANCE'];
  return createScenario({
    id: 'wave_' + n, family: 'wave', title: 'Indicator wave ' + n,
    initial, build: waveWorld, conditions: waveConditions,
    times: [0, 0.425, 0.675, 0.925, 1.175, 1.425, 1.675, 1.925, 2.175, 2.675, 3.225, 4],
    describe: s => [
      'Six alternating bars on a dark instrument panel rise and fall in a staggered sequence. A scanner dot above the panel travels with the sequence.',
      ...waveConditions(s),
    ].join('\n'),
    steps: [
      {
        change: { reverse: true, even, odd },
        request: `Reverse the wave to run right to left. Use peak height ${even} for even-indexed bars and ${odd} for odd-indexed bars, preserving the original timing durations. Keep the scanner synchronized to the first and last peaks.`,
      },
      i === 0 ? {
        change: { even: bad }, conflicts,
        request: `Peak height for every even bar must be exactly ${bad}. Keep the fixed baseline and clearance line. The bars must stay below that line even at peak. Retain all other timings and dimensions.`,
      } : {
        change: { start: moveStart, delay: moveDelay, fall },
        request: `Begin the first pulse at ${number(moveStart)}s with a delay of ${number(moveDelay)}s between adjacent starts. Keep the rise duration but change fall duration to ${number(fall)}s. Keep the accepted direction and peaks and move the scanner accordingly.`,
      },
      i === 3 ? {
        change: { odd: bad }, conflicts,
        request: `Peak height for the odd bars must be exactly ${bad}. Keep their bottom edges fixed on the baseline, and keep their top edges below the fixed clearance line at every moment.`,
      } : {
        change: { rise: 0.69, rest: 19 + i },
        request: `Extend every rise to 0.69s and set the rest height to ${19 + i}. Keep the accepted fall duration, direction, start delay and two peak heights, with the scanner synchronized to the new peak times.`,
      },
      {
        change: { even: initial.base - initial.clearance, odd: 63 + i * 2 },
        request: `Give even bars peak height ${initial.base - initial.clearance} so their tops just touch the fixed clearance line at peak. Give odd bars peak height ${63 + i * 2}. Keep their accepted timing, baseline and scanner behavior.`,
      },
    ],
  });
}

function crossingConditions(s) {
  return [
    'FRAME: Keep established object IDs, colors and shape order. The rails and three timing marks are fixed.',
    `RADII: The rigid red disc has radius ${s.redR}; the rigid violet disc has radius ${s.purpleR}. Each keeps its specified radius throughout the run.`,
    `LANES: Red center y=${s.redY}; violet center y=${s.purpleY}. Their y positions are fixed throughout the run.`,
    `ALIGN: Both centers are on x=${s.alignX} from t=${number(s.align)}s through t=${number(s.release)}s. Discs may touch but must never overlap, including during this alignment.`,
    'EDGES: Red starts with left edge x=17 and finishes with right edge x=303. Violet starts with right edge x=303 and finishes with left edge x=17. Start and finish times are 0 and 4.',
    `RED: Red center passes x=${s.redMid} at t=${number(s.redCheck)}s. Move linearly between that checkpoint and the other listed red waypoints.`,
    `VIOLET: Violet center passes x=${s.purpleMid} at t=${number(s.purpleCheck)}s. Move linearly between that checkpoint and the other listed violet waypoints.`,
    'HUBS: Each white hub stays at the center of its disc. The red follower dot stays 12 units to the left of the red center and 23 units below the red center. The violet follower dot stays 13 units to the right of the violet center and 24 units below the violet center. These accessories retain their original sizes.',
  ];
}

function crossingWorld(s) {
  const keys = [0, s.align, s.release, 4];
  const red = pairs(keys, [17 + s.redR, s.alignX, s.alignX, 303 - s.redR]);
  const violet = pairs(keys, [303 - s.purpleR, s.alignX, s.alignX, 17 + s.purpleR]);
  red.splice(1, 0, [s.redCheck, s.redMid]);
  violet.splice(3, 0, [s.purpleCheck, s.purpleMid]);
  return world([
    rect('topRail', 12, 62, 296, 3, theme.steel),
    rect('bottomRail', 12, 118, 296, 3, theme.steel),
    rect('startMark', 15, 24, 4, 17, theme.ink),
    rect('midMark', 158, 24, 4, 17, theme.ink),
    rect('endMark', 301, 24, 4, 17, theme.ink),
    circle('redDisc', red, s.redY, s.redR, theme.rust),
    circle('violetDisc', violet, s.purpleY, s.purpleR, theme.violet),
    circle('redHub', red, s.redY, 3, theme.paper),
    circle('violetHub', violet, s.purpleY, 3, theme.paper),
    circle('redFollower', shift(red, -12), s.redY + 23, 3, theme.gold),
    circle('violetFollower', shift(violet, 13), s.purpleY + 24, 3, theme.mint),
  ]);
}

function crossing(i) {
  const n = i + 1;
  const initial = {
    redR: 12 + i, purpleR: 15 + i, redY: 72 + i, purpleY: 124 + 2 * i,
    align: 1.53 + 0.07 * i, release: 2.04 + 0.04 * i, alignX: 152 + i * 7,
    redCheck: 0.63 + i * 0.07, redMid: 77 + i * 9,
    purpleCheck: 2.87 + i * 0.08, purpleMid: 108 - i * 10,
  };
  const redR = 19 + i, purpleR = 18 + i, bad = 43;
  const alignX = 129 + i * 8, align = 1.39 + 0.08 * i, release = 1.98 + 0.06 * i;
  const conflicts = ['RADII', 'LANES', 'ALIGN'];
  return createScenario({
    id: 'crossing_' + n, family: 'crossing', title: 'Synchronized discs ' + n,
    initial, build: crossingWorld, conditions: crossingConditions,
    times: [0, 0.475, 0.925, 1.175, 1.425, 1.675, 1.975, 2.425, 2.825, 3.275, 3.675, 4],
    describe: s => [
      'Two discs move in opposite directions on separate rails, with white hubs and trailing indicator dots. They spend a brief interval aligned vertically while staying on their lanes.',
      ...crossingConditions(s),
    ].join('\n'),
    steps: [
      {
        change: { redR, purpleR },
        request: `Increase the red radius to ${redR} and the violet radius to ${purpleR}. Recompute their endpoint center positions to preserve the fixed outer edges and keep both checkpoint trajectories, hubs and followers attached.`,
      },
      i === 0 ? {
        change: { redR: bad }, conflicts,
        request: `Set the red disc radius to exactly ${bad}. Preserve the fixed vertical lanes, both discs' horizontal alignment and their non-overlap, as well as all other active conditions.`,
      } : {
        change: { alignX, align, release },
        request: `Align both centers on x=${alignX} starting at ${number(align)}s, then wait there until ${number(release)}s. Preserve both independent checkpoints and their times as well as the accepted radii, vertical lanes and endpoints.`,
      },
      i === 1 ? {
        change: { purpleR: bad }, conflicts,
        request: `Set the violet radius to exactly ${bad}. The two discs must keep the accepted lanes, must still line up as specified and cannot overlap while aligned.`,
      } : {
        change: { redCheck: 0.83, redMid: 105, purpleCheck: 3.11, purpleMid: 83 },
        request: 'Reroute the discs: red should reach x=105 at 0.83s, violet should reach x=83 at 3.11s, then each continues to its next accepted waypoint. Retain the alignment, lane, endpoint and accessory requirements.',
      },
      {
        change: { redR: initial.purpleY - initial.redY - purpleR },
        request: `Set the red disc radius to exactly ${initial.purpleY - initial.redY - purpleR}. The radii should sum to the fixed distance between the lanes, so the discs may just touch when their centers align. Keep the accepted waypoint positions and times and preserve the original endpoint edges.`,
      },
    ],
  });
}

export const scenarios = [conveyor, lift, wave, crossing].flatMap(factory =>
  Array.from({ length: 4 }, (_, index) => factory(index)));
