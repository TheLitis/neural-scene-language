import { landscape } from '../landscape.mjs';
import { lantern } from '../props.mjs';
import { createFarArm } from './far-arm.mjs';
import { createLimbs } from './limbs.mjs';
import { createTorso } from './torso.mjs';

const eventAt = (event, offset) => ({ event, offset });
const across = (first, last, fraction) => ({ between: [first, last], fraction });
const key = (at, value, ease) => ({ at, value, ease });
const beginLift = eventAt('lift', -.37);
const bodySpacing = [[0, 0], [.23, .10], [.55, .63], [.84, .96], [1, 1]];
const liftSpacing = [[0, 0], [.14, .045], [.32, .24], [.52, .66], [.74, .94], [1, 1]];
const reachSpacing = [[0, 0], [.17, .08], [.40, .38], [.70, .83], [.91, .98], [1, 1]];
const upperScale = .82;
const stance = { backToe: { x: 290, y: 476 }, frontAnkle: { x: 368, y: 466 } };

function tracks(properties, poses) {
  return Object.fromEntries(properties.map((property, index) => [
    property, poses.map(([at, ease, ...values]) => key(at, values[index], ease)),
  ]));
}

function footContact(id, anchor, upper, lower, boot) {
  return { id, actor: 'keeper', anchor, chain: [upper, lower], to: `${boot}.ankle`, start: 0, end: 5.25, bend: -1 };
}

function groundShadows() {
  return { paints: {
    broad: { type: 'radial', stops: [{ offset: 0, color: '#131b24', opacity: .53 },
      { offset: .49, color: '#182b33', opacity: .32 }, { offset: 1, color: '#192933', opacity: 0 }] },
    contact: { type: 'radial', stops: [{ offset: 0, color: '#111820', opacity: .89 },
      { offset: .63, color: '#142532', opacity: .62 }, { offset: 1, color: '#172c37', opacity: 0 }] },
  }, layers: [{ id: 'shoreShadow', role: 'shadow', shapes: [
    { type: 'ellipse', cx: 321, cy: 480, rx: 112, ry: 16, fill: '@broad' },
    { type: 'ellipse', cx: 275, cy: 475.5, rx: 30, ry: 6, fill: '@contact' },
    { type: 'ellipse', cx: 383, cy: 479.5, rx: 33, ry: 7.5, fill: '@contact' },
    { type: 'ellipse', cx: 448, cy: 465.5, rx: 56, ry: 7, fill: '@broad' },
  ] }] };
}

function stoneStand() {
  const top = 'M408 424 Q416 418 437 419 L478 418 Q489 420 493 426 L484 438 L415 439Z';
  return {
    paints: {
      stone: { type: 'linear', units: 'userSpaceOnUse', x1: 406, y1: 418, x2: 489, y2: 469,
        stops: [{ offset: 0, color: '#728077' }, { offset: .41, color: '#4c6266' }, { offset: 1, color: '#293f47' }] },
    },
    layers: [{ id: 'shoreBlock', role: 'stone', shapes: [
      { type: 'path', d: 'M411 429 L456 422 L491 428 L484 463 L461 474 L416 470 L411 460Z', fill: '@stone' },
      { type: 'path', d: 'M461 436 L492 428 L484 464 L462 473Z', fill: '#2d4149', opacity: .8 },
      { type: 'path', d: top, fill: '#728780' },
      { type: 'path', d: 'M411 425 Q438 422 473 421 L486 424 L478 427 L425 432Z', fill: '#a8a99a', opacity: .48 },
      { type: 'path', d: 'M415 439 L431 435 L451 435 L465 439 L451 442 L418 446Z M418 453 L443 447 L457 449 L455 453 L435 454 L419 462Z',
        fill: '#84928a', opacity: .31 },
      { type: 'path', d: 'M417 463 L448 459 L458 465 L463 471 L440 473 L417 470Z', fill: '#304952', opacity: .87 },
      { type: 'path', d: 'M416 446 Q430 442 440 443 M425 460 l14-4 m29-8 l11-5 m-43-13 l26-2',
        fill: 'none', stroke: '#c4b8a0', strokeWidth: 1.15, opacity: .46 },
    ] }],
  };
}

export const retake = { revision: 0, ops: [
  { op: 'setPoint', id: 'raised', value: { x: 448, y: 241 } },
  { op: 'setEvent', id: 'lift', value: 2.84 },
  { op: 'setEvent', id: 'ignite', value: 3.22 },
] };

export function makeFullBodyProject({ pigment = true, edges = true } = {}) {
  const torso = createTorso({ pigment, edges });
  const limbs = createLimbs({ pigment, edges });
  const farArm = createFarArm({ pigment });
  const boots = { rear: limbs.rearBootAsset, near: limbs.bootAsset };
  const { x: toeX, y: toeY } = boots.rear.anchors.toe;
  const person = {
    paints: { ...torso.paints, ...limbs.paints, ...farArm.paints },
    layers: [...limbs.rearLayers, ...limbs.frontLegLayers, ...farArm.layers, ...torso.layers, ...limbs.armLayers.map(layer =>
      layer.id === 'upper' ? { ...layer, transform: { ...layer.transform, scaleX: upperScale, scaleY: upperScale } } : layer)],
    anchors: { ...torso.anchors, ...limbs.anchors, ...farArm.anchors },
  };
  const phaseRotation = [
    [0, 'hold', 1], [.28, reachSpacing, 1], ['grip', 'smooth', 19.5],
    [eventAt('lift', -.58), bodySpacing, 19.5], [beginLift, liftSpacing, 23.8],
    ['lift', 'out', -2.5], [eventAt('lift', .12), 'smooth', -4],
    [eventAt('lift', .42), 'smooth', 4.8], [eventAt('ignite', .78), 'smooth', 4.2],
    [5.25, 'hold', 4.35],
  ];
  return {
    width: 960, height: 540, fps: 24, duration: 5.25, background: '#223640',
    events: { lookDown: .46, grip: 1.16, lift: 2.56, ignite: 2.96 },
    points: {
      ...stance,
      ledge: { x: 448, y: 340 }, raised: { x: 436, y: 248 },
    },
    assets: {
      coast: landscape({ pigment, edges }), shadows: groundShadows(), stand: stoneStand(), keeper: person,
      lamp: lantern({ pigment, edges }), bootFar: boots.rear, bootNear: boots.near,
    },
    actors: [
      { id: 'coast', asset: 'coast' },
      { id: 'shadows', asset: 'shadows' },
      { id: 'stand', asset: 'stand' },
      { id: 'backBoot', asset: 'bootFar', transform: { pivotX: toeX, pivotY: toeY },
        path: [{ at: 0, to: 'backToe', anchor: 'toe' }],
        tracks: { rotation: [
          key(0, 0, 'hold'), key(.26, 0, reachSpacing), key('grip', 24, 'smooth'),
          key(eventAt('lift', -.58), 24, bodySpacing), key(beginLift, 40, liftSpacing),
          key('lift', 8, 'out'), key(eventAt('lift', .30), 0, 'hold'),
        ] },
      },
      { id: 'frontBoot', asset: 'bootNear', path: [{ at: 0, to: 'frontAnkle', anchor: 'ankle' }] },
      { id: 'lamp', asset: 'lamp', transform: { scaleX: .57, scaleY: .57 },
        path: [
          { at: 0, to: 'ledge', anchor: 'grip', ease: 'hold' },
          { at: beginLift, to: 'ledge', anchor: 'grip', ease: liftSpacing },
          { at: 'lift', to: 'raised', anchor: 'grip', ease: 'hold' },
        ],
        tracks: {
          rotation: [
            key(0, 0, 'hold'), key(beginLift, 0, 'in'), key(eventAt('lift', -.09), -7, 'smooth'),
            key('lift', -4.5, 'out'), key(eventAt('lift', .15), 3.8, 'smooth'),
            key(eventAt('lift', .36), -1.7, 'smooth'), key(eventAt('lift', .58), .6, 'smooth'),
            key(eventAt('ignite', .62), 0, 'hold'),
          ],
          'parts.flame.opacity': [
            key(0, 0, 'hold'), key('ignite', 0, 'out'), key(eventAt('ignite', .088), .98, 'smooth'),
            key(eventAt('ignite', .23), .87, 'smooth'), key(eventAt('ignite', .58), .97, 'smooth'),
            key(5.25, .92),
          ],
          'parts.haze.opacity': [
            key(0, 0, 'hold'), key('ignite', 0, 'out'), key(eventAt('ignite', .27), .93, 'smooth'),
            key(5.25, .83),
          ],
        },
      },
      { id: 'keeper', asset: 'keeper', tracks: {
        ...tracks(['x', 'y'], [
          [0, 'hold', 319, 295], [.26, reachSpacing, 319, 295],
          [eventAt('grip', -.2), 'out', 342, 322], ['grip', 'smooth', 350, 329],
          [across('grip', 'lift', .36), 'hold', 348, 327],
          [eventAt('lift', -.58), bodySpacing, 348, 327], [beginLift, liftSpacing, 357, 336],
          ['lift', 'out', 329, 302], [eventAt('lift', .12), 'smooth', 326, 301.4],
          [eventAt('lift', .43), 'smooth', 331, 304],
          [eventAt('ignite', .72), 'smooth', 328, 299.8], [5.25, 'hold', 327, 299],
        ]),
        'parts.spine.rotation': phaseRotation.map(([at, ease, value]) => key(at, value, ease)),
        ...tracks(['parts.farUpper.rotation', 'parts.farLower.rotation', 'parts.farHand.rotation'], [
          [0, 'hold', 104, -10, 5], [.26, reachSpacing, 104, -10, 5],
          ['grip', 'smooth', 107, -12, 8], [eventAt('lift', -.58), bodySpacing, 107, -14, 6],
          [beginLift, liftSpacing, 110, -16, 4], ['lift', 'out', 116, -20, 6],
          [eventAt('lift', .12), 'smooth', 112, -27, 11], [eventAt('lift', .43), 'smooth', 102, -15, 4],
          [eventAt('ignite', .78), 'smooth', 103, -14, 5], [5.25, 'hold', 103, -14, 5],
        ]),
        'parts.head.rotation': [
          key(0, 1.8, 'hold'), key(.26, 1.8, 'out'), key('lookDown', 8, 'smooth'), key('grip', -4, 'smooth'),
          key(eventAt('lift', -.58), -2.5, 'smooth'), key(beginLift, -7, 'hold'),
          key(eventAt('lift', -.155), -7, 'out'), key(eventAt('lift', .11), 4, 'smooth'),
          key(eventAt('lift', .38), .8, 'smooth'), key(eventAt('ignite', .49), 5, 'smooth'), key(5.25, 4.6),
        ],
      }, performance: {
        poses: {
          rest: { 'parts.upper.rotation': 81, 'parts.lower.rotation': -14, 'parts.hand.rotation': -9 },
          anticipate: { 'parts.upper.rotation': 97, 'parts.lower.rotation': -28, 'parts.hand.rotation': -17 },
          approach: { 'parts.upper.rotation': 72, 'parts.lower.rotation': -45, 'parts.hand.rotation': -12 },
          grasp: { 'parts.upper.rotation': 56, 'parts.lower.rotation': -30, 'parts.hand.rotation': -12 },
          raise: { 'parts.upper.rotation': 59, 'parts.lower.rotation': -45, 'parts.hand.rotation': -6 },
        },
        beats: [
          { at: 0, pose: 'rest' }, { at: .34, pose: 'anticipate', ease: 'in' },
          { at: eventAt('grip', -.31), pose: 'approach', ease: reachSpacing },
          { at: 'grip', pose: 'grasp', ease: 'out' },
          { at: beginLift, pose: 'grasp', ease: 'hold' }, { at: 'lift', pose: 'raise', ease: liftSpacing },
        ],
      }, exposures: {
        hand: [{ at: eventAt('grip', -.11), drawing: 'hook' }, { at: 'grip', drawing: 'clasp' }],
        expression: [
          { at: 'lookDown', drawing: 'default' }, { at: eventAt('grip', -.29), drawing: 'notice', interpolation: 'morph', ease: 'out' },
          { at: eventAt('ignite', .15), drawing: 'notice' },
          { at: eventAt('ignite', .49), drawing: 'relief', interpolation: 'morph', ease: 'smooth' },
        ],
        windHair: [
          { at: 0, drawing: 'default' }, { at: eventAt('lift', -.1), drawing: 'default' },
          { at: eventAt('lift', .18), drawing: 'gust', interpolation: 'morph', ease: 'out' },
          { at: eventAt('ignite', .36), drawing: 'default', interpolation: 'morph', ease: 'smooth' },
        ],
      } },
    ],
    shots: [{ id: 'fullFigure', start: 0, camera: { x: 63, y: 79, width: 800 },
      cues: [{ event: 'ignite', before: .85, after: .88 }] }],
    conditions: [
      { before: 'lookDown', after: 'grip', minGap: .42 },
      { before: 'grip', after: 'lift', minGap: .85 },
      { before: 'lift', after: 'ignite', minGap: .24 },
    ],
    contacts: [
      footContact('farBoot', 'backAnkle', 'backThigh', 'backShin', 'backBoot'),
      footContact('nearBoot', 'frontAnkle', 'frontThigh', 'frontShin', 'frontBoot'),
      { id: 'lanternHold', actor: 'keeper', anchor: 'grasp', chain: ['upper', 'lower'], to: 'lamp.grip',
        start: 'grip', end: 5.25, approach: .22, bend: 1 },
    ],
    visibility: [
      { id: 'nearFoot', target: 'frontBoot.sole', start: 0, end: 5.25, margin: 20 },
      { id: 'farFoot', target: 'backBoot.toe', start: 0, end: 5.25, margin: 20 },
      { id: 'wholeHead', target: 'keeper.crown', start: 0, end: 5.25, margin: 24 },
      { id: 'freeHandRead', target: 'keeper.farPalm', start: 0, end: 5.25, margin: 24, radius: 2, minInk: .86 },
      { id: 'graspRead', target: 'keeper.grasp', start: 'grip', end: 5.25, margin: 28, radius: 2, minInk: .86 },
    ],
    lighting: {
      sources: [{ id: 'lanternWarmth', position: 'lamp.flame', color: '#ffcb8c', radius: 310, keys: [
        key(0, 0, 'hold'), key('ignite', 0, 'out'), key(eventAt('ignite', .16), .92, 'smooth'), key(5.25, .8),
      ] }],
      receivers: [
        { actor: 'keeper', layer: 'face', strength: .47 },
        { actor: 'keeper', layer: 'hand', strength: .72 },
        { actor: 'keeper', layer: 'scarf', strength: .61 },
        { actor: 'lamp', layer: 'foot', strength: .42 },
      ],
    },
  };
}
