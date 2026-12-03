const palette = {
  sky: '#E8F0EC', paper: '#F7ECDC', ink: '#182C3C', slate: '#36566C',
  teal: '#4B9892', light: '#A3D2B9', orange: '#CB613D',
  yellow: '#EFB956', violet: '#696280', track: '#A6B8AE',
};

const rect = (id, x, y, w, h, fill) => ({ type: 'rect', id, x, y, w, h, fill });
const circle = (id, x, y, r, fill) => ({ type: 'circle', id, x, y, r, fill });
const decimal = value => Number(value.toFixed(9));
const keys = (...pairs) => pairs.map(([time, value]) => [decimal(time), decimal(value)]);
const map = (track, fn) => track.map(([time, value]) => [time, decimal(fn(value))]);
const move = (start, end, depart, speed) => keys([depart, start], [depart + Math.abs(end - start) / speed, end]);
const sample = duration => [0, 0.675, 1.225, 1.825, 2.475, 3.125, 3.875, 4.725, 5.425, 6.175, 7.425,
  8.225, 9.075, 10.075, 11.325, duration].filter(time => time <= duration);

function scene(shapes, duration, bg = palette.sky) {
  return { width: 320, height: 180, duration, fps: 20, bg, shapes };
}

function scenario({id, family, title, description, initial, build, conditions, edits}) {
  const startingWorld = build(initial);
  let state = initial;
  let accepted = startingWorld;
  const steps = edits.map(({change, request, conflicts}) => {
    const proposed = { ...state, ...change };
    if (!conflicts) {
      state = proposed;
      accepted = build(state);
    }
    return { request, conditions: conditions(proposed), expected: accepted, ...(conflicts && { conflicts }) };
  });
  return {id, family, title, description, initial: startingWorld, times: sample(startingWorld.duration), steps};
}

const cargo = (prefix, x, bottom, width, height, fill) => [
  rect(prefix, x, bottom - height, width, height, fill),
  rect(prefix + 'Stripe', map(x, left => left + width * 0.18), bottom - height + 5, width * 0.29, 4, palette.paper),
  circle(prefix + 'Lamp', map(x, left => left + width * 0.79), bottom - height / 2, 3, palette.yellow),
];

function transportConditions(s) {
  return [
    'FRAME: Preserve established shape IDs, fill colors, heights, fixed scenery and compositing order except for explicitly requested variables. The two freight cars run on their own lanes.',
    `PORTAL: The foreground portal arch in the upper lane is opaque. Its left x is ${s.gateX} and width is ${s.gateW}. Its y and height stay fixed. Its header stays flush with the opening left edge and matches its width.`,
    `CARS: The upper car A has width ${s.widthA} and height ${s.heightA}. B has fixed dimensions and lane. Their rigid bodies keep their bottom edges on their established rails. Both start with left x=16. Both finish with right edge x=306 and stay there.`,
    `MOTION: A departs at ${s.start}s and drives right at ${s.speedA} units/second whenever it is moving. It stops with its center aligned to the portal center, waits ${s.dwell}s, then drives to its finish. B departs ${s.gap}s after A's trailing edge reaches the portal's right edge. B drives unbroken at ${s.speedB} units/second until its finish. Hold all positions outside their motion intervals.`,
    'COVER: A must be fully covered by the portal for the entire stop, including both endpoints of the stop. Exact boundary contact is allowed.',
    'CAR_DETAILS: On each car, its white stripe begins 18% of the body width in from the left edge, 5 below the top edge, and spans 29% of the body width. Each round lamp stays at 79% of the body width from the left edge and halfway down from the top. Stripe height, lamp size, and colors are fixed.',
    `DISPATCH: The dispatch light starts at x=30. It stays there until ${s.signalLag}s after A clears the portal with its trailing edge. From then it moves right to x=124 over ${s.signalTravel}s, stays there until B has arrived, and then moves to x=283 in 0.44s. All these moves are linear and every other dispatch property is fixed.`,
  ];
}

function transportWorld(s) {
  const origin = 16, finish = 306;
  const dock = s.gateX + (s.gateW - s.widthA) / 2;
  const docked = s.start + (dock - origin) / s.speedA;
  const release = docked + s.dwell;
  const clear = release + (s.gateX + s.gateW - dock) / s.speedA;
  const finishA = release + (finish - s.widthA - dock) / s.speedA;
  const startB = clear + s.gap;
  const finishB = startB + (finish - 34 - origin) / s.speedB;
  const signalStart = clear + s.signalLag;
  const a = keys([s.start, origin], [docked, dock], [release, dock], [finishA, finish - s.widthA]);
  const b = move(origin, finish - 34, startB, s.speedB);
  const signal = keys([signalStart, 30], [signalStart + s.signalTravel, 124], [finishB, 124], [finishB + 0.44, 283]);
  return scene([
    rect('signalPanel', 14, 14, 291, 27, palette.ink),
    rect('signalRail', 29, 26, 255, 3, palette.slate),
    rect('signalMark', 119, 22, 10, 11, palette.slate),
    rect('upperRail', 8, 118, 304, 5, palette.track),
    rect('lowerRail', 8, 153, 304, 5, palette.track),
    ...cargo('carA', a, 118, s.widthA, s.heightA, palette.orange),
    ...cargo('carB', b, 153, 34, 20, palette.teal),
    rect('portal', s.gateX, 75, s.gateW, 47, palette.slate),
    rect('portalHeader', s.gateX, 71, s.gateW, 6, palette.ink),
    circle('dispatch', signal, 27, 5, palette.yellow),
  ], 8);
}

function transport(i) {
  const conflicts = ['PORTAL', 'CARS', 'COVER'];
  return scenario({
    id: 'dispatch_transport_' + (i + 1), family: 'dispatch_transport',
    title: 'Timed freight dispatch ' + (i + 1),
    description: 'Two freight cars travel right in separate tracks. The upper one stops under an opaque scanner arch. Its clearance starts a separate car and a dispatch light. The accepted source defines the existing layout. Time is in seconds and moving spans are linear.',
    initial: {gateX: 115 + i * 6, gateW: 64 - i * 4, widthA: 32, heightA: 25, start: 0.31,
      speedA: 104 + i * 4, dwell: 0.42, speedB: 97 + i * 2, gap: 0.27, signalLag: 0.2, signalTravel: 0.28},
    build: transportWorld, conditions: transportConditions,
    edits: [
      {change: {gateX: 128 + i * 7, dwell: 0.67, speedA: 96}, request: `Slide the scanner arch to x=${128+i*7}. A now drives at 96 units per second and pauses for 0.67 seconds. Keep B and dispatch responding to the actual clearance.`},
      i === 1
        ? {change: {widthA: 71}, conflicts, request: 'Fit A with a rigid 71-unit-wide body. Keep the current portal completely unchanged and fully conceal A during its stop.'}
        : {change: {widthA: 47, heightA: 30, gap: 0.43}, request: 'Fit A with a 47-by-30 load and increase the clearance-to-B wait to 0.43 seconds. Keep the established appearance and derived details.'},
      {change: {speedB: 109 - i * 5, signalLag: 0.32, signalTravel: 0.38}, request: `B should drive at ${109-i*5} units per second. The dispatch light should wait 0.32 seconds after A actually clears the portal and take 0.38 seconds to reach the middle mark.`},
      {change: {gateW: 66 - i * 3, start: 0.52, widthA: 56}, request: `Start A at t=0.52 and fit it with a width-56 body. Widen the existing arch to ${66-i*3} units from its current left edge; carry its header with it. Preserve all active speeds, dwell and timing relationships.`},
    ],
  });
}

function gantryConditions(s) {
  return [
    'FRAME: Keep all established colors, IDs, radii, dimensions and static decorations except the named editable parameters. Motion is linear between the specified events and held otherwise.',
    `RUNNER: The upper orange runner starts at center x=24 and moves only right along its fixed lane. It departs at ${s.start}s, traveling at ${s.speed} units/second while in motion. It must stop ${s.clearance} units before the bridge left edge, measured from the runner's right edge. It resumes exactly 0.18s after the platform reaches its raised position, crosses the bridge, and stops when its right edge reaches x=300.`,
    `BRIDGE: The bridge starts at x=${s.bridgeX} and has width ${s.bridgeW}; its y and height stay fixed. The platform starts rising at the moment the runner first stops. The platform stays raised until 0.24s after the runner's left edge passes the bridge right edge. It returns to parking using the same speed.`,
    `PLATFORM: The elevator deck height is ${s.deckH}. Its bottom rests at y=151 and reaches raised bottom y=${s.raisedBottom}. It moves vertically at ${s.liftSpeed} units/second, with its x and width fixed.`,
    'ROOF: The gantry roof underside stays at y=87; the deck top must have y≥87 throughout. Edge contact is allowed.',
    'ACCESSORIES: The handle stripe is fixed 4 units below the raised or lowered deck top, at its original x and size. The little meter dot stays horizontally fixed. Its center y is 0.66 times the current deck bottom y plus 26, at every instant. Keep the runner hub centered in its body.',
    'FLAG: The flag indicator starts at x=28. When the deck first lifts it travels to x=90, arriving when the deck reaches its raised position. It waits there until the deck begins lowering and then moves to x=134, arriving when the deck reaches parking. Hold endpoints.',
  ];
}

function gantryWorld(s) {
  const radius = 8, park = 151;
  const approach = s.bridgeX - s.clearance - radius;
  const arrive = s.start + (approach - 24) / s.speed;
  const rise = (park - s.raisedBottom) / s.liftSpeed;
  const raised = arrive + rise;
  const depart = raised + 0.18;
  const clear = depart + (s.bridgeX + s.bridgeW + radius - approach) / s.speed;
  const down = clear + 0.24, parked = down + rise;
  const end = depart + (300 - radius - approach) / s.speed;
  const run = keys([s.start, 24], [arrive, approach], [depart, approach], [end, 300-radius]);
  const platform = keys([arrive, park], [raised, s.raisedBottom], [down, s.raisedBottom], [parked, park]);
  return scene([
    rect('runnerRail', 11, 64, 297, 5, palette.track),
    rect('bridge', s.bridgeX, 53, s.bridgeW, 23, palette.slate),
    rect('elevatorLeft', 176, 76, 5, 85, palette.track),
    rect('elevatorRight', 260, 76, 5, 85, palette.track),
    rect('roof', 175, 81, 91, 6, palette.ink),
    rect('meterHousing', 290, 76, 14, 62, palette.ink),
    rect('flagHousing', 16, 113, 132, 16, palette.slate),
    circle('runner', run, 63, radius, palette.orange),
    circle('runnerHub', run, 63, 3, palette.paper),
    rect('deck', 182, map(platform, y => y - s.deckH), 77, s.deckH, palette.teal),
    rect('handle', 201, map(platform, y => y - s.deckH + 4), 35, 3, palette.light),
    circle('meter', 297, map(platform, y => 0.66*y + 26), 4, palette.yellow),
    circle('arrivalFlag', keys([arrive, 28], [raised, 90], [down, 90], [parked, 134]), 121, 4, palette.yellow),
  ], 8);
}

function gantry(i) {
  return scenario({
    id: 'interlocked_gantry_' + (i+1), family: 'interlocked_gantry',
    title: 'Interlocked bridge and lift ' + (i+1),
    description: 'An upper runner waits while a separate gantry platform travels to its raised position. It resumes from that derived event and its crossing releases the lift. The deck, handle, meter and flag show the interlock. Below the roof means a larger screen-space y.',
    initial: {bridgeX: 127+i*6, bridgeW: 59-i*4, clearance: 12, start: 0.31, speed: 115-i*5,
      deckH: 17, raisedBottom: 116+i*2, liftSpeed: 63},
    build: gantryWorld, conditions: gantryConditions,
    edits: [
      {change: {bridgeX: 142+i*5, clearance: 18, liftSpeed: 52}, request: `Set the bridge left edge to x=${142+i*5}. Increase the approach clearance to 18 units and use a lift speed of 52. Re-time the interlock around the resulting arrival and clearance events.`},
      i === 0
        ? {change: {deckH: 39}, conflicts: ['PLATFORM', 'ROOF'], request: 'Install a deck that is exactly 39 units high. Keep the now-established raised bottom and the fixed roof clearance.'}
        : {change: {deckH: 24, raisedBottom: 118}, request: 'Install a 24-unit-high deck and set its raised bottom to 118. Respect the roof and retain the accepted behavior of the runner, meter and flag.'},
      {change: {speed: 91+i*3, raisedBottom: 112+i*2}, request: `Make the runner travel at ${91+i*3} units per second. The platform raised bottom is now y=${112+i*2}. Preserve the last accepted deck height and derive the new timing.`},
      {change: {bridgeW: 67-i*4, start: 0.58, deckH: 25}, request: `Make the bridge width ${67-i*4} and the deck height 25. Depart at 0.58 seconds, leaving the approach clearance and current speeds unchanged. Maintain all dependent movements.`},
    ],
  });
}

function terminalConditions(s) {
  return [
    'FRAME: Preserve established IDs, fills, shape order, static scenery, all y values and all noneditable dimensions. The upper two trains share one running line without overlap. Three upper meters report the position of each train. Their colors match their trains.',
    `WEST: West arch left x=${s.westX}, width ${s.westW}. Keep the lintel width and left edge equal to the arch. The two small west posts are 3 units wide and flush with the arch left and right edges, inside its bounds.`,
    `EAST: East arch left x=${s.eastX}, width ${s.eastW}. Its lintel matches the arch left edge and width. Its two inset 3-unit posts follow the same edge rule as West.`,
    `LOAD: The rigid orange lead train has width ${s.leadWidth}. The teal relief train is 31 wide and the lower violet local train is 25 wide. Each train's established height stays fixed. Lead runs from body left x=62 to body right x=308. Relief runs from body left x=12 to body right x=256. Local runs from body left x=12 to body right x=308. They hold these end positions.`,
    `LEAD: Lead starts at ${s.start}s, runs right at ${s.leadSpeed} units/second while moving, and stops centered under West for ${s.westDwell}s. Then it continues at the same speed to finish. For the entire stop the opaque West arch must fully cover the lead body and on-train signs. The lead train may touch the arch edges.`,
    `RELIEF: Relief departs ${s.gap}s after lead clears West with its trailing edge. It drives right at ${s.reliefSpeed} units/second while moving, stops centered under East for ${s.eastDwell}s, then runs to the end at the same speed.`,
    `LOCAL: Local starts ${s.localLag}s after relief's trailing edge passes the East right edge. It drives right on the lower track at ${s.localSpeed} units/second until its finish. It makes no stops.`,
    'TRAIN_SIGNS: Preserve each train’s original four attachments. The light stays at 80% of car width and halfway down the body; rainstrip starts 15% in and spans 50% of body width, 3 below body top; the two wheel dots stay 22% and 75% of body width from the left edge and 1 unit above the bottom. All attachment dimensions and colors are fixed except for the proportional rainstrip width.',
    'METERS: For each train, its upper meter dot x is 42 plus 224 times its completion fraction. Completion is the fraction of travel from its start left edge to its finish left edge. Hold its original y, radius and color. The timeline lamps below are additional and separate.',
    `GATE_SIGNALS: West signal rests at x=44 until ${s.lampDelay}s after lead actually clears West by its trailing edge; then it slides right to x=131 over 0.34s and stays. East signal rests at x=188 until ${s.lampDelay}s after relief actually clears East by its trailing edge; then it slides right to x=280 over 0.34s and stays. Signals retain their original height and appearance.`,
  ];
}

function terminalWorld(s) {
  const full = (origin, limit, start, width, gate, gateWidth, speed, dwell) => {
    const centered = gate + (gateWidth - width) / 2;
    const inPlace = start + (centered - origin) / speed;
    const reopen = inPlace + dwell;
    const clear = reopen + (gate + gateWidth - centered) / speed;
    const finish = reopen + (limit - width - centered) / speed;
    return {track:keys([start, origin], [inPlace, centered], [reopen, centered], [finish, limit - width]), clear};
  };
  const lead = full(62, 308, s.start, s.leadWidth, s.westX, s.westW, s.leadSpeed, s.westDwell);
  const relief = full(12, 256, lead.clear + s.gap, 31, s.eastX, s.eastW, s.reliefSpeed, s.eastDwell);
  const local = move(12, 308 - 25, relief.clear + s.localLag, s.localSpeed);
  const carriage = (id, track, width, y, fill) => [
    rect(id, track, y, width, 23, fill),
    rect(id+'Rainstrip', map(track, x => x+width*0.15), y+3, width*0.50, 3, palette.paper),
    circle(id+'Light', map(track, x => x+width*0.80), y+11.5, 3.4, palette.yellow),
    circle(id+'WheelA', map(track, x => x+width*0.22), y+22, 3, palette.ink),
    circle(id+'WheelB', map(track, x => x+width*0.75), y+22, 3, palette.ink),
  ];
  const gateway = (id, x, width) => [
    rect(id, x, 75, width, 48, palette.slate),
    rect(id+'Lintel', x, 71, width, 8, palette.ink),
    rect(id+'LeftPost', x, 79, 3, 42, palette.light),
    rect(id+'RightPost', x+width-3, 79, 3, 42, palette.light),
  ];
  const meter = (id, track, y, fill) => {
    const origin = track[0][1], end = track.at(-1)[1];
    return circle(id, map(track, x => 42 + (x-origin)*224/(end-origin)), y, 4, fill);
  };
  const signal = (id, trigger, start, end) => circle(id, move(start, end, trigger+s.lampDelay, (end-start)/0.34), 62, 4.4, palette.yellow);
  return scene([
    rect('instrumentPanel', 12, 9, 296, 45, palette.ink),
    ...[19,31,43].map((y,i) => rect('meterRail'+i, 42, y-0.8, 224, 1.6, palette.slate)),
    rect('meterStart', 41, 15, 2, 32, palette.light),
    rect('meterFinish', 265, 15, 2, 32, palette.light),
    rect('timingPanel', 13, 57, 292, 12, palette.ink),
    rect('westSignalRail', 39, 61, 96, 2, palette.slate),
    rect('eastSignalRail', 183, 61, 102, 2, palette.slate),
    rect('lineUpper', 7, 116, 306, 6, palette.track),
    rect('lineLower', 7, 153, 306, 6, palette.track),
    ...[31,79,127,175,223,271].map((x,i) => rect('sleeper'+i, x, 159, 10, 4, palette.slate)),
    ...carriage('lead', lead.track, s.leadWidth, 94, palette.orange),
    ...carriage('relief', relief.track, 31, 94, palette.teal),
    ...carriage('local', local, 25, 131, palette.violet),
    ...gateway('west', s.westX, s.westW),
    ...gateway('east', s.eastX, s.eastW),
    meter('leadMeter', lead.track, 19, palette.orange),
    meter('reliefMeter', relief.track, 31, palette.teal),
    meter('localMeter', local, 43, palette.violet),
    signal('westSignal', lead.clear, 44, 131),
    signal('eastSignal', relief.clear, 188, 280),
  ], 12, '#E7EEE5');
}

function terminal() {
  return scenario({
    id: 'terminal_showcase', family: 'terminal_showcase', title: 'Interlocked freight terminal',
    description: 'Two sequential freight trains use the upper route under two opaque checkpoint houses. The lower train departs only after the second checkpoint clears. The instrument panel tracks each train and holds separate delayed release signals. Several shapes together make each rigid train while static and dynamic shapes preserve their established identity across edits.',
    initial: {westX: 101, westW: 52, eastX: 171, eastW: 48, leadWidth: 29, start: 0.42, leadSpeed: 99,
      reliefSpeed: 82, localSpeed: 95, westDwell: 0.47, eastDwell: 0.56, gap: 0.29, localLag: 0.33, lampDelay: 0.2},
    build: terminalWorld, conditions: terminalConditions,
    edits: [
      {change: {westX: 116, start: 0.57, westDwell: 0.78, leadSpeed: 91}, request: 'Move West to x=116 without changing its width. Launch the lead at t=0.57, use 91 units per second, and wait 0.78 seconds beneath West. Re-time the entire dispatch, including all dashboard meters and both release signals.'},
      {change: {eastX: 173, eastDwell: 0.72, reliefSpeed: 98, gap: 0.39, localLag: 0.51}, request: 'Shift East to x=173 and increase its inspection to 0.72 seconds. Relief now travels at 98 units per second and should leave 0.39 seconds after lead clears. Delay the local train by 0.51 seconds from actual East clearance.'},
      {change: {leadWidth: 60}, conflicts: ['LOAD','WEST','LEAD'], request: 'Use a rigid lead train of exactly width 60. The West arch dimensions are fixed for this request. The lead may not change height or orientation, and must still fit completely under West while stopped.'},
      {change: {leadWidth: 48, westW: 55, lampDelay: 0.33, localSpeed: 108}, request: 'Use a 48-unit lead load and a 55-unit West arch with the same left edge. The two release signals should each wait 0.33 seconds after actual clearance, and the local train travels at 108 units per second. Retain the timing and geometry from the last feasible plan.'},
    ],
  });
}

export const logistics = [terminal(), transport(0), transport(1), gantry(0), gantry(1)];
