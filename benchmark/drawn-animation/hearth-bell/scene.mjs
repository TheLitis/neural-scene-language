import { maskOval, maskPath } from './art.mjs';
import { keeper, shoes, strainedSleeve } from './keeper.mjs';
import { plant, shutter, workshop } from './workshop.mjs';

const at = (event, offset) => ({ event, offset });
const pose = (x, y, torso, head, upper, forearm, hand = 0, shoulderY = -73) => ({
  x, y, 'parts.torso.rotation': torso, 'parts.head.rotation': head, 'parts.upper.rotation': upper,
  'parts.forearm.rotation': forearm, 'parts.hand.rotation': hand, 'parts.upper.y': shoulderY,
});
const to = (at, destination, ease) => ({ at, to: destination, ease, anchor: 'ring' });
const foot = (id, part, point) => ({
  id, actor: 'keeper', anchor: point, chain: [part, part + 'Shin'], to: point,
  start: 0, end: 5.5, bend: -1,
});

export function makeProject({ zones = true } = {}) {
  const lighting = {
    sources: [
      { id: 'oven', position: 'hearth', color: '#ffc16f', radius: 400, keys: [
        { at: 0, value: 0, ease: 'hold' },
        { at: at('lift', -.23), value: .04 }, { at: at('lift', .13), value: .91, ease: 'out' },
        { at: 5.5, value: .7 },
      ] },
      { id: 'window', position: 'ambient', color: '#adcfcb', radius: 345, intensity: .44 },
    ],
    receivers: [
      { actor: 'keeper', layer: 'face', strength: .8, ...(zones ? { zones: [
        { id: 'cheekbone', mask: maskPath('M7-20 Q32-22 46-9 L42 5 Q26 16 11 2 L4-6Z'),
          origin: [29,-5], normal: [1,.15], tint: '#ffc98d', softness: 2.8, lights: ['oven'] },
        { id: 'coolTemple', mask: maskOval(-17, -31, 25, 30),
          origin: [-14,-30], normal: [-1,0], tint: '#bfd2ce', softness: 4.5, lights: ['window'] },
      ] } : {}) },
      { actor: 'keeper', layer: 'upper', strength: .52, ...(zones ? { zones: [
        { id: 'sleeveRidge', mask: maskPath('M-16-16 Q-4-30 30-23 L90-15 L91-3 Q38-10-19 2Z'),
          origin: [34,-18], tint: '#ffcb8d', softness: 3.2, lights: ['oven'] },
      ] } : {}) },
      { actor: 'keeper', layer: 'hand', strength: .74, ...(zones ? { zones: [
        { id: 'knuckles', mask: maskOval(4,-8,17,7), normal: [1,0], origin: [3,-7], softness: 1.5, lights: ['oven'] },
      ] } : {}) },
      { actor: 'room', layer: 'stoneLip', strength: .77, ...(zones ? { zones: [
        { id: 'roughTop', mask: maskPath('M451 327 L652 312 L669 324 L470 355Z'),
          origin: [521,332], normal: [0,-1], tint: '#ffbe6d', softness: 4.6, lights: ['oven'] },
      ] } : {}) },
      { actor: 'plant', layer: 'pot', strength: .91, ...(zones ? { zones: [
        { id: 'rim', mask: maskOval(0,0,29,9), origin: [5,0], softness: 1.2, tint: '#fdd18b', lights: ['oven'] },
        { id: 'belly', mask: maskPath('M4 5 L26 2 Q24 17 10 24 L3 22Z'),
          origin: [15,10], softness: 1.4, tint: '#ffe2a6', lights: ['oven'] },
      ] } : {}) },
      { actor: 'plant', layer: 'leaves', strength: .47, lights: ['oven'] },
      { actor: 'cover', layer: 'plate', strength: .31, lights: ['window'] },
    ],
  };
  return {
    width: 768, height: 432, fps: 24, duration: 5.5, background: '#192637', minShotDuration: .44,
    events: { lean: .61, grip: 1.48, lift: 2.67, release: 3.19, look: 3.79, flower: 4.57 },
    points: {
      shutterHome: { x: 437, y: 242 }, shutterOpen: { x: 438, y: 122 },
      bootBack: { x: 222, y: 373 }, bootFront: { x: 314, y: 373 },
      hearth: { x: 583, y: 260 }, ambient: { x: 93, y: 144 },
    },
    assets: { workshop: workshop(), keeper: keeper(), panel: shutter(), plant: plant(), shoes: shoes() },
    actors: [
      { id: 'room', asset: 'workshop', tracks: { 'parts.heat.opacity': [
        { at: 0, value: .035, ease: 'hold' }, { at: at('lift', -.22), value: .06 },
        { at: at('lift', .15), value: .93, ease: 'out' },
      ] } },
      { id: 'plant', asset: 'plant', transform: { x: 549, y: 316, scaleX: .86, scaleY: .86 }, performance: {
        poses: { rest: { 'parts.leaves.rotation': -7 }, awake: { 'parts.leaves.rotation': 3 } },
        beats: [{ at: 0, pose: 'rest' }, { at: at('lift', .1), pose: 'rest' },
          { at: 'flower', pose: 'awake', ease: 'overshoot' }],
        secondary: [{ channel: 'parts.leaves.rotation', amplitude: 1.3, period: .94,
          start: at('lift', .13), end: 5.5, fadeIn: .5, fadeOut: .53 }],
      } },
      { id: 'cover', asset: 'panel', path: [
        to(0, 'shutterHome'), to(at('grip', .15), 'shutterHome', 'hold'), to('lift', 'shutterOpen', 'smooth'),
      ] },
      { id: 'keeper', asset: 'keeper', performance: {
        poses: {
          idle: pose(274,273,-3,6,67,48,-8),
          notice: pose(280,276,4,0,45,56,-8),
          reach: pose(293,279,9,-7,31,-12,-12),
          brace: pose(292,294,9,-7,22,-42,-6),
          lift: pose(294,271,-6,-12,4,-42,7),
          lower: pose(279,279,-2,2,56,28,9,-62),
          relax: pose(282,275,2,11,73,20,-11,-60),
        },
        beats: [
          { at: 0, pose: 'idle' }, { at: 'lean', pose: 'notice' },
          { at: at('grip', -.13), pose: 'reach' }, { at: at('grip', .33), pose: 'brace' },
          { at: 'lift', pose: 'lift', ease: 'out' },
          { at: 'release', pose: 'lift' }, { at: at('release', .32), pose: 'lower' },
          { at: 'look', pose: 'relax' },
        ],
      }, exposures: {
        face: [{ at: at('grip', .21), drawing: 'effort' }, { at: at('release', .12), drawing: 'default' },
          { at: 'look', drawing: 'smile' }],
        hand: [{ at: 'grip', drawing: 'clasp' }, { at: at('release', .001), drawing: 'default' }],
      } },
      { id: 'boots', asset: 'shoes' },
    ],
    shots: [
      { id: 'liftWide', start: 0, cues: [{ event: 'grip', before: .85, after: 1.1 },
        { event: 'release', after: .13 }] },
      { id: 'keeperClose', group: 'endInserts', start: at('look', -.14), camera: { x: 142, y: 64, width: 416 },
        moveTo: { x: 152, y: 62, width: 386 }, cues: [{ event: 'look', after: .15 }] },
      { id: 'flowerClose', group: 'endInserts', start: at('flower', -.14), camera: { x: 389, y: 151, width: 353 },
        moveTo: { x: 402, y: 149, width: 328 }, cues: [{ event: 'flower', after: .15 }] },
    ],
    conditions: [
      { before: 'lean', after: 'grip', minGap: .62 },
      { before: 'grip', after: 'lift', minGap: .84 },
      { before: 'lift', after: 'release', minGap: .28 },
      { before: 'release', after: 'look', minGap: .44 },
      { before: 'release', after: 'flower', minGap: .44 },
    ],
    contacts: [
      foot('rearSupport', 'back', 'bootBack'), foot('frontSupport', 'front', 'bootFront'),
      { id: 'heavyGrip', actor: 'keeper', anchor: 'grip', chain: ['upper', 'forearm'], to: 'cover.ring',
        start: 'grip', end: 'release', approach: .27, release: .19, bend: 1 },
    ],
    visibility: [
      { id: 'seeClasp', target: 'keeper.grip', start: 'grip', end: 'release', margin: 20, radius: 4, minInk: .82 },
      { id: 'seeReaction', target: 'keeper.mouth', start: 'look', end: at('look', .19), margin: 24,
        radius: 4, minInk: .8, occluders: ['keeper.upper', 'keeper.forearm', 'keeper.hand'], maxCoverage: .12 },
    ],
    lighting,
  };
}

export function sleevePatch(revision) {
  return { revision, ops: [
    { op: 'addDrawing', id: 'keeper', layer: 'forearm', drawing: 'strainFolds',
      value: { ...strainedSleeve, holdOnly: true } },
    { op: 'setDrawingOverride', id: 'keeper', override: 'strainFolds',
      value: { layer: 'forearm', drawing: 'strainFolds', start: at('grip', .32), end: at('lift', -.04) } },
  ] };
}
