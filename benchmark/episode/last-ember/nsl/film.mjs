import { makeWorld } from './world.mjs';
import { moth, acting } from './moth.mjs';
import { makeLights } from './lights.mjs';
import { after, foot } from './drawing.mjs';

const defaultRelease = 3.25;

export function makeProject(release = 3.25) {
  if (!Number.isFinite(release) || release < 1.75 || release > 4.75) {
    throw new RangeError('Release must be between 1.75 and 4.75 seconds to allow the brace, hesitation, drop, and aftermath.');
  }

  const retake = release >= defaultRelease + 1 / 24;
  const extraHold = retake ? release - defaultRelease : 0;
  const world = makeWorld();
  const lights = makeLights(retake);
  return {
    width: 1280, height: 720, fps: 24, duration: 6, background: '#273653',
    events: { shelter: 0.75, brace: 1.25, release, end: 6 },
    conditions: [
      { before: 'brace', after: 'release', minGap: 0.5 },
      { before: 'release', after: 'end', minGap: 1.25 },
    ],
    shots: [{ id: 'rooftop', start: 0, camera: { x: 0, y: 0, width: 1280 },
      cues: [{ event: 'release', before: 1.75, after: 1.25 }] }],
    assets: { ...world.assets, ...moth(), ...lights.assets },
    actors: [
      ...world.back,
      ...lights.behind,
      ...acting(extraHold),
      ...lights.front,
      ...world.front,
    ],
    points: {
      footing: foot,
      drift: { x: 800, y: retake ? 427 : 414 },
      mouth: { x: 812, y: 472 },
    },
    attachments: [
      { actor: 'ember', anchor: 'point', to: 'character.grasp', start: 'shelter', end: 'release' },
      { actor: 'heel', anchor: 'sole', to: 'character.boot', start: 0, end: 6 },
    ],
    contacts: [{
      id: 'plant', actor: 'character', anchor: 'boot', chain: ['thigh', 'shin'],
      to: 'footing', start: 'brace', approach: 0.3, end: 6, bend: -1,
    }],
    visibility: [
      { id: 'graspInFrame', target: 'character.grasp', start: 'shelter', end: 'release', margin: 60 },
      { id: 'dropInFrame', target: 'ember.point', start: 'release', end: after(0.5), margin: 60 },
      { id: 'lanternInFrame', target: 'lantern.seat', start: 'release', end: after(1.25), margin: 60 },
    ],
  };
}
