import { landscape } from './landscape.mjs';
import { portrait } from './portrait.mjs';
import { arm, lantern } from './props.mjs';

const at = (event, offset) => ({ event, offset });
const across = (first, last, fraction) => ({ between: [first, last], fraction });
const oval = (cx, cy, rx, ry) => ({ type: 'ellipse', cx, cy, rx, ry });
const mask = d => ({ type: 'path', d });
const pose = (upper, lower, hand) => ({
  'parts.upper.rotation': upper, 'parts.lower.rotation': lower, 'parts.hand.rotation': hand,
});
const key = (at, value, ease) => ({ at, value, ease });
const tracking = (at, to, ease) => ({ at, to, ease, anchor: 'grip' });

export const title = 'The Tide Lantern';
export const focusTime = 3.64;
export const beats = [.14, .92, 1.49, 2.19, 2.64, 3.26, 3.91, 4.93];

export function makeProject({ pigment = true, edges = true } = {}) {
  const scenery = landscape({ pigment, edges });
  const sailor = portrait({ pigment, edges });
  if (!edges) sailor.layers = sailor.layers.map(({ edgeZones, ...layer }) => layer);
  return {
    width: 960, height: 540, fps: 24, duration: 5.25, background: '#223640',
    events: { ready: .47, grip: 1.06, lift: 2.56, ignite: 2.92 },
    points: {
      ledgeGrip: { x: 620, y: 318 }, liftedGrip: { x: 590, y: 241 },
    },
    assets: { coast: scenery, sailor, lamp: lantern({ pigment, edges }), arm: arm({ pigment, edges }) },
    actors: [
      { id: 'coast', asset: 'coast' },
      { id: 'sailor', asset: 'sailor', tracks: {
        'parts.head.rotation': [
          key(0, 4), key('ready', 6, 'smooth'), key('grip', 9, 'smooth'),
          key('lift', -1.5, 'smooth'), key(at('ignite', .25), 2.4, 'smooth'), key(5.25, 4, 'smooth'),
        ],
      }, exposures: {
        expression: [
          { at: 'ready', drawing: 'default' },
          { at: at('grip', -.12), drawing: 'notice', interpolation: 'morph', ease: 'out' },
          { at: 'ignite', drawing: 'notice' },
          { at: at('ignite', .34), drawing: 'relief', interpolation: 'morph', ease: 'smooth' },
        ],
        windHair: [
          { at: 0, drawing: 'default' },
          { at: 'ready', drawing: 'gust', interpolation: 'morph', ease: 'smooth' },
          { at: at('grip', .11), drawing: 'default', interpolation: 'morph', ease: 'smooth' },
          { at: 'ignite', drawing: 'default' },
          { at: at('ignite', .2), drawing: 'gust', interpolation: 'morph', ease: 'out' },
          { at: at('ignite', .58), drawing: 'default', interpolation: 'morph', ease: 'smooth' },
        ],
      } },
      { id: 'lamp', asset: 'lamp', path: [
        tracking(0, 'ledgeGrip'), tracking(at('grip', .11), 'ledgeGrip', 'hold'), tracking('lift', 'liftedGrip', 'smooth'),
      ], tracks: {
        'parts.haze.opacity': [
          key(0, 0), key('ignite', 0, 'hold'), key(at('ignite', .14), .86, 'out'), key(5.25, .79, 'smooth'),
        ],
        'parts.flame.opacity': [
          key(0, 0), key('ignite', 0, 'hold'), key(at('ignite', .065), .93, 'out'),
          key(at('ignite', .18), .81, 'smooth'), key(at('ignite', .39), 1, 'smooth'),
          key(at('ignite', .67), .89, 'smooth'), key(5.25, .94, 'smooth'),
        ],
      }, performance: {
        secondary: [{ channel: 'parts.flame.opacity', amplitude: .032, period: .41,
          start: at('ignite', .22), end: 5.25, fadeIn: .16, fadeOut: .52 }],
      } },
      { id: 'arm', asset: 'arm', transform: { x: 411, y: 354 }, exposures: {
        hand: [{ at: 'grip', drawing: 'clasp' }],
      }, performance: {
        poses: {
          hanging: pose(74, -36, 15),
          gather: pose(47, -58, 12),
          hold: pose(24, -45, 28),
          lift: pose(15, -72, 44),
          settle: pose(13, -71, 39),
        },
        beats: [
          { at: 0, pose: 'hanging' }, { at: 'ready', pose: 'gather', ease: 'anticipate' },
          { at: at('grip', -.14), pose: 'hold' },
          { at: 'lift', pose: 'lift' }, { at: at('ignite', .28), pose: 'settle' },
        ],
      } },
    ],
    shots: [{ id: 'tide', start: 0, cameraKeys: [
      { at: 0, width: 960, x: 0, y: 0, ease: 'hold' },
      { at: across('grip', 'lift', .55), width: 960, x: 0, y: 0, ease: 'hold' },
      { at: 5.25, width: 919, x: 21, y: 13, ease: 'smooth' },
    ], cues: [{ event: 'ignite', before: .85, after: .88 }] }],
    conditions: [
      { before: 'ready', after: 'grip', minGap: .42 },
      { before: 'grip', after: 'lift', minGap: .85 },
      { before: 'lift', after: 'ignite', minGap: .24 },
    ],
    contacts: [{
      id: 'liftLantern', actor: 'arm', anchor: 'grasp', chain: ['upper', 'lower'], to: 'lamp.grip',
      start: 'grip', end: 5.25, approach: .27, bend: 1,
    }],
    visibility: [
      { id: 'handReads', target: 'arm.grasp', start: 'grip', end: 5.25, margin: 20, radius: 5, minInk: .86 },
      { id: 'lampStaysInFrame', target: 'lamp.base', start: 'grip', end: 5.25, margin: 31, radius: 4 },
      { id: 'reactionReads', target: 'sailor.eye', start: at('ignite', .34), margin: 32, radius: 2,
        minInk: .35, maxCoverage: .28, occluders: ['lamp', 'arm'] },
    ],
    lighting: {
      sources: [{ id: 'flameWash', position: 'lamp.flame', color: '#ffc486', radius: 340, keys: [
        key(0, 0), key('ignite', 0, 'hold'), key(at('ignite', .15), .92, 'out'), key(5.25, .84, 'smooth'),
      ] }],
      receivers: [
        { actor: 'sailor', layer: 'face', strength: .8, zones: [
          { id: 'litCheek', mask: oval(424,221,42,37), origin: [429,223], normal: [1,.4], softness: 7 },
          { id: 'brow', mask: oval(412,183,33,12), origin: [422,190], normal: [1,.58], softness: 4,
            tint: '#f5cb91', strength: .68 },
        ] },
        { actor: 'sailor', layer: 'scarf', strength: .54, zones: [
          { id: 'fold', mask: mask('M354 272 Q412 278 457 295 L440 389 L383 390Z'), softness: 9, tint: '#f0a35f' },
        ] },
        { actor: 'arm', layer: 'hand', strength: .96, zones: [
          { id: 'warmThumb', mask: oval(7,8,22,10), origin: [9,7], softness: 4, tint: '#ffc071' },
        ] },
        { actor: 'arm', layer: 'lower', strength: .85, zones: [
          { id: 'cuffRim', mask: oval(96,10,37,11), origin: [105,12], softness: 4, tint: '#eeb675' },
        ] },
        { actor: 'lamp', layer: 'foot', strength: .56, zones: [
          { id: 'rim', mask: oval(0,128,50,12), origin: [0,126], softness: 3.2 },
        ] },
        { actor: 'coast', layer: 'stoneLedge', strength: .61, zones: [
          { id: 'wetReflection', mask: oval(607,473,100,11), origin: [607,472],
            normal: [0,-1], softness: 7, tint: '#e9b46b' },
        ] },
      ],
    },
  };
}

export const liftRetake = {
  revision: 0,
  ops: [
    { op: 'setPoint', id: 'liftedGrip', value: { x: 600, y: 234 } },
    { op: 'setEvent', id: 'lift', value: 2.83 },
    { op: 'setEvent', id: 'ignite', value: 3.22 },
  ],
};
