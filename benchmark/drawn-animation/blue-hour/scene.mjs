import { catProject } from './cat.mjs';
import { humanProject } from './human.mjs';
import { terrace } from './terrace.mjs';
import { direction } from './timing.mjs';
export { direction, retake } from './timing.mjs';

export function makeProject(options = direction) {
  const cues = { ...direction, ...options };
  const human = humanProject(cues);
  const cat = catProject(cues);
  return {
    width: 960, height: 540, fps: 24, duration: 6, background: '#bcc1bb',
    assets: { terrace: terrace(), ...human.assets, ...cat.assets },
    events: { opening: 0, approach: cues.approachEnd, touch: cues.touch, end: 6 },
    points: { ...human.points, ...cat.points },
    palette: { ...human.palette, ...cat.palette },
    actors: [{ id: 'landing', asset: 'terrace' }, ...cat.actors, ...human.actors],
    contacts: [...(human.contacts ?? []), ...(cat.contacts ?? [])],
    attachments: [...(human.attachments ?? []), ...(cat.attachments ?? [])],
    visibility: [...(human.visibility ?? []), ...(cat.visibility ?? [])],
    conditions: [...(human.conditions ?? []), ...(cat.conditions ?? [])],
    shots: [
      { id: 'aboveTheBay', start: 0, camera: { x: 55, y: 26, width: 905 } },
      { id: 'firstTouch', start: { event:'touch', offset:-.43 },
        camera: { x:261, y:172, width:477 } },
    ],
  };
}
