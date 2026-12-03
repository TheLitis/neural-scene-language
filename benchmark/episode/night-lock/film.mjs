import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { environment, platform, occluder, ripples, rain, dockEye } from './environment.mjs';
import { runner, keeper, lantern } from './figures.mjs';

const time = (event, offset = 0) => ({ event, offset });
const key = (at, value, ease = 'smooth') => ({ at, value, ease });
const track = (...keys) => keys.map(entry => key(...entry));
const position = (at, x, y, ease = 'smooth') => ({ at, x, y, ease });
const camera = (x, y, width) => ({ x, y, width });
const dock = (offset = 0) => time('dock', offset);
const exchange = (offset = 0) => time('exchange', offset);
const signal = (offset = 0) => time('signal', offset);

const ride = [
  [0, 343, 511], [0.8, 354, 508], [1.65, 400, 490], [2.78, 482, 467],
  [dock(), 543, 458], [dock(0.28), 545, 459], [dock(0.62), 545, 458],
  [8.52, 545, 458], [9.25, 532, 471], [10.55, 472, 496], [12, 405, 508],
];
const path = ride.map(([at, x, y]) => position(at, x, y));
const crewPath = ride.map(([at, x, y]) => position(at, x - 13, y - 74));
const lanternPath = [
  position(0, 401, 413), position(0.8, 411, 410), position(1.65, 456, 394),
  position(2.78, 536, 386), position(dock(), 598, 381), position(dock(0.34), 602, 379),
  position(exchange(-0.45), 610, 374), { at: 'exchange', to: 'exchange', ease: 'smooth' },
  position(exchange(1.05), 668, 376), position(8.35, 715, 385),
  position(signal(-0.7), 760, 407), position(12, 760, 407),
];

const litWindow = {
  paints: {
    glow: { type: 'radial', stops: [
      { offset: 0, color: '#ffe9a8', opacity: 0.9 },
      { offset: 0.28, color: '#ffcb74', opacity: 0.65 },
      { offset: 1, color: '#e39055', opacity: 0 },
    ] },
  },
  layers: [{ id: 'light', shapes: [
    { type: 'circle', cx: 0, cy: 0, r: 64, fill: '@glow' },
    { type: 'rect', x: -8, y: -7, width: 16, height: 14, rx: 2, fill: '#ffeab5', stroke: '#c98858', strokeWidth: 3 },
    { type: 'line', x1: 0, y1: -6, x2: 0, y2: 6, stroke: '#d88752', strokeWidth: 1.5 },
  ] }],
};

const runnerTracks = {
  rotation: track([0, 3], [1.65, -5], [dock(), 7], [dock(0.58), 2], [exchange(-0.2), 10],
    [exchange(0.45), 6], [7.28, -3], [8.52, -1], [9.4, 6], [12, 4]),
  'parts.head.rotation': track([0, -6], [dock(-0.44), 3], [exchange(-0.4), 14],
    [exchange(0.6), 9], [8.1, -3], [12, 3]),
  'parts.upperArm.rotation': track([0, -25], [exchange(0.34), -36], [exchange(1.15), -5], [12, -9]),
  'parts.forearm.rotation': track([0, -66], [exchange(0.38), -62], [exchange(1.15), -24], [12, -19]),
  'parts.backArm.rotation': track([0, 18], [1.8, 25], [dock(), 7], [exchange(0.5), 27], [8, 16], [12, 28]),
  'parts.backForearm.rotation': track([0, -26], [dock(), -17], [exchange(0.4), -44], [8, -27], [12, -30]),
  'parts.thigh.rotation': track([0, 22], [dock(), 24], [12, 20]),
  'parts.shin.rotation': track([0, -57], [dock(), -56], [12, -50]),
  'parts.backThigh.rotation': track([0, 24], [1.8, 19], [dock(), 27], [exchange(), 25], [12, 21]),
  'parts.backShin.rotation': track([0, -26], [1.8, -20], [dock(), -29], [exchange(), -27], [12, -23]),
};

const platformWithStance = {
  ...platform,
  anchors: { ...platform.anchors, rearFooting: { ...platform.anchors.footing, x: -29 } },
};

const keeperTracks = {
  rotation: track([0, 1], [dock(), -2], [exchange(-0.38), -8], [exchange(0.28), -11],
    [7.35, 3], [8.6, 6], [signal(-0.75), -6], [signal(0.25), 0], [12, 1]),
  'parts.head.rotation': track([0, -7], [dock(-0.4), 4], [exchange(-0.38), 16], [exchange(0.58), 6],
    [8.45, 9], [signal(-0.75), 17], [signal(0.28), -12], [12, -5]),
  'parts.upperArm.rotation': track([0, 18], [3.8, 10], [4.75, -24], [exchange(0.23), -39],
    [8.6, -32], [signal(-0.68), -30], [signal(0.06), 12], [12, 15]),
  'parts.forearm.rotation': track([0, -32], [4.75, -55], [exchange(0.2), -74], [8.6, -58],
    [signal(-0.68), -48], [signal(0.06), -26], [12, -26]),
  'parts.backArm.rotation': track([0, -19], [4.75, 4], [exchange(0.24), 22], [7.6, 8],
    [8.15, 28], [8.6, -22], [9.05, 29], [signal(-0.55), 12], [12, 11]),
  'parts.backForearm.rotation': track([0, -20], [4.75, -35], [exchange(0.24), -43],
    [8.15, -20], [8.6, -36], [9.05, -22], [12, -24]),
  'parts.thigh.rotation': track([0, 18], [4.4, 25], [exchange(0.2), 24], [7.65, 26], [8.05, 42],
    [8.36, -21], [8.68, 34], [9.0, -20], [9.36, 16], [12, 17]),
  'parts.shin.rotation': track([0, -26], [4.4, -48], [exchange(0.2), -52], [7.65, -38], [8.05, -61],
    [8.36, -6], [8.68, -46], [9.0, -12], [9.36, -28], [12, -28]),
  'parts.backThigh.rotation': track([0, 22], [exchange(), 28], [7.65, 24], [8.05, -20], [8.36, 36],
    [8.68, -19], [9.0, 35], [9.36, 21], [12, 22]),
  'parts.backShin.rotation': track([0, -29], [exchange(), -32], [7.65, -28], [8.05, -13], [8.36, -56],
    [8.68, -13], [9.0, -51], [9.36, -28], [12, -26]),
};

export const nightLock = {
  width: 960, height: 540, fps: 24, duration: 12, background: '#101b2c',
  events: { dock: 3.85, exchange: 6, signal: 10.1 },
  minShotDuration: 0.65,
  conditions: [
    { before: 'dock', after: 'exchange', minGap: 1.75 },
    { before: 'exchange', after: 'signal', minGap: 3.6 },
  ],
  points: {
    exchange: { x: 612, y: 361 },
    pierFoot: { x: 705, y: 458 }, pierRearFoot: { x: 729, y: 458 },
    socketFoot: { x: 781, y: 458 }, socketRearFoot: { x: 812, y: 458 },
  },
  assets: { environment, platform: platformWithStance, occluder, ripples, rain, dockEye, runner, keeper, lantern, litWindow },
  actors: [
    { id: 'quay', asset: 'environment' },
    { id: 'surface', asset: 'ripples', tracks: {
      x: track([0, -18], [2.9, 14], [6.8, -12], [12, 13]),
      y: track([0, 0], [3.4, 2], [6.2, -2], [9.2, 3], [12, 0]),
    } },
    { id: 'weather', asset: 'rain', tracks: {
      x: track([0, -14, 'linear'], [12, 25]), y: track([0, -28, 'linear'], [12, 33]),
    } },
    { id: 'platform', asset: 'platform', path },
    { id: 'socket', asset: 'dockEye', transform: { x: 760, y: 458 } },
    { id: 'lantern', asset: 'lantern', path: lanternPath, tracks: {
      rotation: track([0, -7], [0.9, 4], [1.5, -8], [2.25, 2], [3.05, -5], [dock(), 3], [exchange(-0.4), -2],
        [exchange(), 0], [exchange(0.98), 6], [8.4, -4], [signal(-0.7), 0], [12, 0]),
    } },
    { id: 'runner', asset: 'runner', path: crewPath, tracks: runnerTracks },
    { id: 'keeper', asset: 'keeper', transform: { scaleX: -1 }, path: [
      position(0, 710, 378), position(dock(-0.2), 709, 379), position(exchange(-0.46), 705, 386),
      position(exchange(0.6), 711, 385), position(7.7, 722, 380), position(8.03, 744, 377),
      position(8.36, 764, 375), position(8.68, 781, 378), position(9.15, 795, 380), position(12, 795, 381),
    ], tracks: keeperTracks },
    { id: 'relay', asset: 'litWindow', transform: { x: 819, y: 278 }, tracks: {
      opacity: track([0, 0, 'hold'], [signal(), 0], [signal(0.32), 0.83], [signal(0.68), 0.73], [12, 0.86]),
    } },
    { id: 'craneScreen', asset: 'occluder', transform: { x: 1015, y: 365 } },
  ],
  contacts: [
    { id: 'movingBrace', actor: 'runner', anchor: 'sole', chain: ['thigh', 'shin'],
      to: 'platform.footing', start: 0, end: 12 },
    { id: 'movingRearBrace', actor: 'runner', anchor: 'backSole', chain: ['backThigh', 'backShin'],
      to: 'platform.rearFooting', start: 0, end: 12 },
    { id: 'pierBrace', actor: 'keeper', anchor: 'sole', chain: ['thigh', 'shin'],
      to: 'pierFoot', start: 0, end: 7.64, release: 0.23 },
    { id: 'pierRearBrace', actor: 'keeper', anchor: 'backSole', chain: ['backThigh', 'backShin'],
      to: 'pierRearFoot', start: 0, end: 7.64, release: 0.23 },
    { id: 'socketBrace', actor: 'keeper', anchor: 'sole', chain: ['thigh', 'shin'],
      to: 'socketFoot', start: 9.56, end: 12, approach: 0.21 },
    { id: 'socketRearBrace', actor: 'keeper', anchor: 'backSole', chain: ['backThigh', 'backShin'],
      to: 'socketRearFoot', start: 9.56, end: 12, approach: 0.21 },
    { id: 'runnerGrip', actor: 'runner', anchor: 'hand', chain: ['upperArm', 'forearm'],
      to: 'lantern.leftGrip', start: 0, end: exchange(0.43), release: 0.34 },
    { id: 'keeperGrip', actor: 'keeper', anchor: 'hand', chain: ['upperArm', 'forearm'],
      to: 'lantern.rightGrip', start: exchange(-0.37), end: signal(-0.68), approach: 0.44, release: 0.32 },
  ],
  shots: [
    { id: 'lock', start: 0, camera: camera(32, 19, 1150), moveTo: camera(92, 54, 1050) },
    { id: 'align', start: 3.05, camera: camera(270, 166, 760), moveTo: camera(335, 176, 670) },
    { id: 'handoff', start: 5.2, camera: camera(412, 216, 511), moveTo: camera(438, 225, 470),
      cues: [{ event: 'exchange', before: 0.52, after: 1.08 }] },
    { id: 'safe', start: 7.7, camera: camera(413, 182, 720), moveTo: camera(552, 155, 637) },
  ],
  visibility: [
    { id: 'runnerGripInView', target: 'runner.cuff', start: exchange(-0.35), end: exchange(0.41),
      margin: 18, radius: 4, minInk: 0.65, maxCoverage: 0.25, occluders: ['keeper', 'craneScreen'] },
    { id: 'keeperGripInView', target: 'keeper.cuff', start: exchange(-0.35), end: exchange(0.41),
      margin: 18, radius: 4, minInk: 0.65, maxCoverage: 0.25, occluders: ['craneScreen'] },
    { id: 'lanternInView', target: 'lantern.glass', start: exchange(-0.35), end: exchange(0.41),
      margin: 18, radius: 5, minInk: 0.7, maxCoverage: 0.25, occluders: ['runner', 'keeper', 'craneScreen'] },
  ],
};

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (!process.argv[2]) throw new Error('Provide an output path for the Night Lock project');
  writeFileSync(process.argv[2], JSON.stringify(nightLock, null, 2) + '\n');
}
