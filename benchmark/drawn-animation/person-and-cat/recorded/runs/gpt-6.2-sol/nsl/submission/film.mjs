import { makeStreet } from './street.mjs';
import { makeAdult } from './adult.mjs';
import { makeCat } from './cat.mjs';
import { layer, mark } from './drawing.mjs';

const duration = 6;

export function makeProject() {
  const events = {
    swivel: 0.42, notice: 0.87, lower: 1.5, offer: 2.45,
    sniff: 3.13, approach: 3.3, cheek: 3.67, stroke: 4.12, settle: 4.8, blink: 5.34,
  };
  const street = makeStreet();
  const adult = makeAdult();
  const cat = makeCat();
  const targets = [...adult.targets, ...cat.targets];
  return {
    width: 960, height: 540, fps: 24, duration, events,
    background: '#222f3c',
    assets: {
      ...street.assets, adultDrawing: adult.asset, handDrawing: adult.handAsset, catDrawing: cat.asset,
      targetsDrawing: {
        layers: targets.map(({ id, transform }) => layer(id, [], { ...(transform && { transform }) })),
        anchors: Object.fromEntries(targets.map(({ id }) => [id, mark(id, 0, 0)])),
      },
    },
    actors: [
      ...street.actors,
      { id: 'targets', asset: 'targetsDrawing', tracks: { ...adult.guideTracks, ...cat.guideTracks } },
      adult.actor, cat.actor, adult.handActor,
    ],
    shots: [{ id: 'underTheAwning', start: 0, camera: { x: 66, y: 33, width: 864 } }],
    points: adult.points,
    attachments: [{ actor: 'openHand', anchor: 'wrist', to: 'adult.reachWrist', start: 0, end: duration }],
    contacts: [...adult.contacts, ...cat.contacts],
    visibility: [...adult.visibility, ...cat.visibility],
    conditions: [
      { before: 'swivel', after: 'notice' },
      { before: 'offer', after: 'cheek' },
    ],
  };
}
