import { at, ignition, paletteFor, styles } from './art.mjs';
import { keeperActor, keeperFor, placement } from './keeper.mjs';
import { lanternFor } from './lantern.mjs';
import { setFor } from './set.mjs';

export { styles };

export const sceneDetails = Object.freeze({
  title: 'The Lantern Seed',
  reviewTime: 2.25,
  crop: [338, 102, 240, 252],
  layer: 'keeper.handPaint',
  role: 'shadow',
  anchor: 'keeper.grip',
  propAnchor: 'seed.grip',
  point: 'mouthGrip',
  events: { anticipate: 'anticipate', arrive: 'arrive', release: 'drop', payoff: ignition() },
  beats: [0, .66, 1.33, 1.82, 2.25, 2.64, 3.08, 3.7, 4.95],
  beatLabels: ['Carry', 'Gather', 'Lower', 'Steady', 'Aim', 'Open', 'Catch light', 'Withdraw', 'Afterglow'],
});

export const retake = Object.freeze({
  revision: 0,
  ops: [
    { op: 'setEvent', id: 'drop', value: 2.96 },
    { op: 'setPoint', id: 'mouthGrip', value: { x: 485, y: 180 } },
  ],
});

export function makeProject(style = 'painted') {
  const palette = paletteFor(style);
  const set = setFor(style);
  const lantern = lanternFor(style);
  const painted = style === 'painted';
  return {
    width: 768, height: 432, fps: 24, duration: 5.25, background: palette.dusk, palette,
    events: { anticipate: .66, arrive: 1.82, drop: 2.58 },
    assets: { ...set.assets, ...lantern.assets, keeper: keeperFor(style) },
    actors: [...set.actors, lantern.back, lantern.light, lantern.prop, keeperActor(style), lantern.front],
    points: {
      mouthGrip: { ...placement },
      throat: { x: 485, y: 226 },
    },
    shots: [{
      id: 'workbench', start: 0,
      cameraKeys: [
        { at: 0, x: 0, y: 0, width: 768, ease: 'hold' },
        { at: ignition(.15), x: 0, y: 0, width: 768, ease: 'smooth' },
        { at: 4.95, x: 23, y: 15, width: 733 },
      ],
      cues: [{ event: 'drop', before: .55, after: 1.6 }],
    }],
    conditions: [
      { before: 'anticipate', after: 'arrive', minGap: .63 },
      { before: 'arrive', after: 'drop', minGap: .48 },
    ],
    contacts: [{
      id: 'steadyGrip', actor: 'keeper', anchor: 'grip', chain: ['upperArm', 'forearm'],
      to: 'mouthGrip', start: 'arrive', end: 'drop', approach: .28, release: .24, bend: -1,
    }],
    attachments: [{ actor: 'seed', anchor: 'grip', to: 'keeper.grip', start: 0, end: 'drop' }],
    visibility: [
      { id: 'seeHand', target: 'keeper.palm', start: 0, end: at('drop', .65), margin: 20,
        radius: 5, minInk: .9, occluders: ['cage'], maxCoverage: .1 },
      { id: 'seeGrasp', target: 'seed.grip', start: 'arrive', end: 'drop', margin: 20,
        radius: 3, minInk: .6, occluders: ['keeper.handPaint', 'keeper.handShadow', 'keeper.handInk', 'cage'],
        maxCoverage: .36 },
    ],
    ...(painted ? {
      lighting: {
        sources: [
          { id: 'seedLight', position: 'seed.grip', color: palette.brassLit, radius: 106, keys: [
            { at: 0, value: .42 }, { at: 'anticipate', value: .56 }, { at: 'arrive', value: .62 },
            { at: 'drop', value: .68 }, { at: at('drop', .36), value: .31 }, { at: at('drop', .55), value: 0 },
          ] },
          { id: 'hearthLight', position: 'lantern.hearth', color: palette.flame, radius: 178, keys: [
            { at: 0, value: 0, ease: 'hold' }, { at: ignition(-.02), value: 0, ease: 'out' },
            { at: ignition(.14), value: .84 }, { at: ignition(.6), value: .7 }, { at: 5.2, value: .68 },
          ] },
        ],
        receivers: [
          { actor: 'keeper', layer: 'handPaint', strength: .43, blockers: [] },
          { actor: 'keeper', layer: 'sleevePaint', strength: .35, blockers: [] },
          { actor: 'keeper', layer: 'cuff', strength: .55, blockers: [] },
          { actor: 'lantern', layer: 'glass', strength: .52, blockers: [] },
          { actor: 'lantern', layer: 'copper', strength: .67, blockers: [] },
          { actor: 'cage', layer: 'ribs', strength: .73, blockers: [] },
          { actor: 'bench', layer: 'face', strength: .42, lights: ['hearthLight'], blockers: ['landingFoot'] },
          { actor: 'joinery', layer: 'beams', strength: .14, lights: ['hearthLight'], blockers: [] },
        ],
        blockers: [{
          id: 'landingFoot', actor: 'lantern', layer: 'copper',
          outline: [[421, 333], [547, 332], [550, 344], [442, 355], [419, 345]],
        }],
      },
    } : {}),
  };
}
