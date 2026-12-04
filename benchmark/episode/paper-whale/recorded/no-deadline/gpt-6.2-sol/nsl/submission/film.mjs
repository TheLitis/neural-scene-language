import { room, furniture, setDressing, loosePaper, air, paperShadow } from './workshop.mjs';
import { apprentice } from './apprentice.mjs';
import { flight, whale } from './whale.mjs';
import { layer } from './drawing.mjs';

const keys = rows => rows.map(([at, value, ease]) => ({ at, value, ease: ease ?? 'smooth' }));
const motion = channels => Object.fromEntries(
  Object.entries(channels).map(([channel, rows]) => [channel, keys(rows)]));
const travel = rows => rows.map(([at, x, y, ease]) => ({ at, x, y, ease: ease ?? 'smooth' }));
const still = (id, asset = id, transform = {}) => ({ id, asset, transform });

export function makeProject() {
  const events = { crease: 0.53, gust: 1.5, lift: 1.92, lunge: 2.58, catch: 3.25, relief: 3.91 };
  const reaches = [
    [0, 490, 373], [0.26, 501, 367], ['crease', 524, 368], [0.77, 507, 372],
    [1.1, 494, 370], [1.39, 502, 371], [1.64, 488, 364], [1.95, 475, 348],
    [2.16, 475, 377], [2.41, 496, 373], ['lunge', 530, 363, 'in'],
    [2.92, 580, 351, 'linear'], [3.125, 612, 318, 'linear'], ['catch', 636, 291, 'out'],
    [3.45, 645, 286], [3.68, 631, 291], ['relief', 626, 303], [4.23, 630, 305],
    [4.8, 632, 301], [5.4, 633, 304], [6, 630, 301],
  ];
  const ribbonFlight = [
    [0, 465, 410], [1.49, 465, 410], [1.68, 454, 395], [1.85, 460, 396],
    ['lift', 469, 391, 'in'], [2.19, 488, 375, 'linear'], [2.51, 531, 348, 'linear'],
    [2.86, 574, 315, 'linear'], [3.125, 605, 286, 'linear'],
  ];
  const apprenticeTracks = motion({
    x: [[0, 345], [0.76, 350], [1.42, 347], [1.92, 342], [2.19, 352], [2.43, 372], [2.67, 398, 'linear'], [3.05, 429], ['catch', 442], [3.48, 448], [3.75, 433], [4.27, 429], [6, 430]],
    y: [[0, 455], [0.64, 458], [1.34, 455], [1.94, 452], [2.25, 460], [2.52, 456], ['catch', 447], [3.52, 451], [4.11, 455], [6, 455]],
    rotation: [[0, 9], [0.6, 13], [1.34, 8], [1.91, -2], [2.22, 7], [2.53, 14], ['catch', 20], [3.53, 22], ['relief', 19], [4.52, 18], [6, 18]],
    'parts.head.rotation': [[0, 1], [0.62, 3], [1.28, 0], [1.66, -4], [2.01, -17], [2.23, -10], [2.73, -13], ['catch', -31], [3.55, -34], [4.29, -42], [5.06, -38], [6, -42]],
    'parts.head.y': [[0, -169], [0.69, -165], [1.31, -170], [1.96, -177], [2.25, -168], ['catch', -174], [4.26, -177], [6, -177]],
    'parts.hairLock.rotation': [[0, 0], [1.48, 0], [1.75, -16], [1.92, -7], [2.11, -23], [2.39, -7], [2.72, -21], [3.04, -17], [3.34, -26], [3.69, -6], [3.89, -13], [4.24, -4], [5.03, -10], [5.48, -3], [6, -9]],
    'parts.neckerchief.rotation': [[0, 1], [1.45, 0], [1.71, -28], [1.87, -13], [2.12, -32], [2.58, -37], [2.93, -23], [3.31, -32], [3.83, -17], [4.18, -9], [4.88, -15], [5.45, -8], [6, -11]],
    'parts.hand.rotation': [[0, 10], [1.44, 8], [2.17, 0], [2.83, -10], ['catch', 6], [3.58, 12], [4.15, 8], [6, 8]],
  });
  const poses = {
    working: { 'parts.expression.drawing': 'default', 'parts.hand.drawing': 'default', 'parts.farHand.drawing': 'default' },
    blink: { 'parts.expression.drawing': 'blink' },
    notice: { 'parts.expression.drawing': 'notice' },
    alarm: { 'parts.expression.drawing': 'alarm' },
    reach: { 'parts.hand.drawing': 'reach' },
    brace: { 'parts.farHand.drawing': 'brace' },
    caught: { 'parts.hand.drawing': 'pinch', 'parts.expression.drawing': 'strain' },
    realizing: { 'parts.expression.drawing': 'soften' },
    smile: { 'parts.expression.drawing': 'smile' },
    happyBlink: { 'parts.expression.drawing': 'happyBlink' },
  };
  const beats = [
    [0, 'working'], [0.91, 'blink'], [1, 'working'], [1.72, 'notice'], [2.02, 'alarm'],
    [2.5, 'brace'], [2.73, 'reach'], ['catch', 'caught'], [3.69, 'realizing'],
    ['relief', 'smile'], [4.67, 'happyBlink'], [4.79, 'smile'],
  ].map(([at, pose]) => ({ at, pose }));
  const figure = apprentice();
  // Draw the bench between the torso and the working arms. Both halves share
  // the same root motion, and the foreground half owns the contact rig.
  const armLayers = new Set(['upperArm', 'forearm', 'hand', 'farUpper', 'farFore', 'farHand']);
  const torso = { paints: figure.paints, layers: figure.layers.filter(part => !armLayers.has(part.id)) };
  const arms = { ...figure, layers: figure.layers.filter(part => armLayers.has(part.id)) };
  const performer = (id, asset, foreground) => {
    const channels = entries => Object.fromEntries(Object.entries(entries).filter(([channel]) => {
      const part = channel.split('.')[1];
      return part === undefined || armLayers.has(part) === foreground;
    }));
    const selected = Object.fromEntries(Object.entries(poses)
      .map(([name, pose]) => [name, channels(pose)])
      .filter(([, pose]) => Object.keys(pose).length > 0));
    return {
      ...still(id, asset),
      tracks: channels(apprenticeTracks),
      performance: { poses: selected, beats: beats.filter(beat => Object.hasOwn(selected, beat.pose)) },
    };
  };
  return {
    width: 960, height: 540, fps: 24, duration: 6, background: '#302937',
    assets: { room: room(), furniture: furniture(), dressing: setDressing(), paper: loosePaper(),
      air: air(), shadow: paperShadow(), whale: whale(), torso, arms, guide: { layers: [layer('mark', [])],
        anchors: { tip: { layer: 'mark', x: 0, y: 0 } } } },
    events,
    conditions: [
      { before: 'crease', after: 'gust', minGap: 0.5 },
      { before: 'gust', after: 'lift', minGap: 0.3 },
      { before: 'lift', after: 'catch', minGap: 0.8 },
      { before: 'catch', after: 'relief', minGap: 0.5 },
    ],
    shots: [{
      id: 'attic', start: 0, camera: { x: 0, y: 0, width: 960 },
      cameraKeys: [
        { at: 0 }, { at: 2.2, ease: 'smooth' }, { at: 4.72, x: 38, y: 11, width: 915 },
      ],
      cues: [{ event: 'catch', before: 0.3, after: 0.65 }],
    }],
    actors: [
      { ...still('room'), tracks: motion({
        'parts.curtainHem.rotation': [[0, 0], ['gust', 0], [1.76, -24], [1.95, -16], [2.14, -32], [2.44, -15], [2.78, -22], [3.2, -6], [3.52, -11], [4, -3], [4.83, -5], [6, -2]],
      }) },
      performer('torso', 'torso', false),
      still('furniture'),
      { ...still('shadow', 'shadow', { x: 514, y: 398 }), tracks: motion({
        x: [[0, 514], ['gust', 514], [1.84, 521], [2.23, 559], [2.66, 622]],
        scaleX: [[0, 0.9], [1.7, 0.93], [2.23, 1.24], [2.66, 1.46]],
        opacity: [[0, 0.83], [1.79, 0.76], [2.22, 0.4], [2.69, 0]],
      }) },
      { ...still('paperA', 'paper', { x: 561, y: 407, rotation: -7 }), tracks: motion({
        x: [[0, 561], [1.54, 561, 'in'], [1.82, 602, 'linear'], [2.18, 753, 'linear'], [2.67, 1000]],
        y: [[0, 407], [1.54, 407], [1.78, 397], [2.12, 340], [2.64, 298]],
        rotation: [[0, -7], [1.54, -7], [1.83, -30], [2.14, 127], [2.68, 258]],
        opacity: [[0, 1], [2.33, 1], [2.67, 0]],
      }) },
      { ...still('paperB', 'paper', { x: 583, y: 408, scaleX: -0.75, scaleY: 0.8 }), tracks: motion({
        x: [[0, 583], [1.69, 583, 'in'], [2.03, 661, 'linear'], [2.45, 832, 'linear'], [2.9, 1000]],
        y: [[0, 408], [1.69, 408], [2.03, 412], [2.39, 366], [2.9, 322]],
        rotation: [[0, 0], [1.69, 0], [2.06, -142], [2.48, -250], [2.9, -310]],
        opacity: [[0, 1], [2.52, 1], [2.9, 0]],
      }) },
      { ...still('paperWhale', 'whale'),
        path: [
          ...travel(ribbonFlight),
          { at: 'catch', to: 'maker.grip', anchor: 'tip' },
          { at: 6, to: 'maker.grip', anchor: 'tip' },
        ],
        performance: whalePerformance(),
        tracks: motion({
          'parts.body.x': flight.map(row => [row[0], row[1]]),
          'parts.body.y': flight.map(row => [row[0], row[2]]),
          'parts.body.rotation': flight.map(row => [row[0], row[3]]),
        }),
      },
      { ...still('air'), tracks: motion({
        x: [[0, -120], [1.47, -120, 'out'], [1.93, 79, 'linear'], [2.49, 289], [3.1, 410]],
        y: [[0, 24], [1.5, 24], [2.3, -34], [3.1, -64]],
        opacity: [[0, 0], [1.49, 0], [1.68, 0.66], [2.08, 0.7], [2.55, 0.29], [3.06, 0]],
      }) },
      { ...still('reachGuide', 'guide'), path: travel(reaches) },
      { ...still('braceGuide', 'guide'), path: travel([
        [0, 459, 388], [0.66, 469, 389], [1.12, 465, 387], [1.55, 467, 387],
        [1.9, 446, 385], [2.17, 443, 391], [2.5, 462, 397], [2.96, 512, 402],
        [3.17, 525, 402], [6, 525, 402],
      ]) },
      performer('maker', 'arms', true),
      still('dressing'),
    ],
    attachments: [
      { actor: 'paperWhale', anchor: 'tip', to: 'maker.grip', start: 'catch', end: 6 },
    ],
    contacts: [
      { id: 'foldAndCatch', actor: 'maker', anchor: 'grip', chain: ['upperArm', 'forearm'], to: 'reachGuide.tip', start: 0, end: 6, bend: 1 },
      { id: 'braceOnBench', actor: 'maker', anchor: 'brace', chain: ['farUpper', 'farFore'], to: 'braceGuide.tip', start: 0, end: 6, bend: 1 },
    ],
    visibility: [
      { id: 'showWhale', target: 'paperWhale.eye', start: 0, end: 6, margin: 20 },
      { id: 'showCatch', target: 'maker.grip', start: 'catch', end: { event: 'catch', offset: 0.4 }, margin: 24, radius: 2, minInk: 0.45, occluders: ['dressing'] },
    ],
  };
}

function whalePerformance() {
  const folds = [[0, 'default'], [0.31, 'pressed'], [0.62, 'creased'], [1.18, 'finished']];
  const ribbon = flight.map(([at], i) => [at, i === 0 ? 'default' : `ribbon${i}`]);
  const poses = {};
  const beats = [
    { at: 0, pose: 'initial' },
    ...folds.slice(1).map(([at, name]) => {
      poses[name] = { 'parts.flipper.drawing': name };
      return { at, pose: name };
    }),
    ...ribbon.slice(1).map(([at, name]) => {
      poses[name] = { 'parts.ribbon.drawing': name };
      return { at, pose: name };
    }),
  ];
  poses.initial = { 'parts.flipper.drawing': 'default', 'parts.ribbon.drawing': 'default' };
  return { poses, beats };
}
