import { cueSheet } from '../../../src/project-timing.mjs';

export const direction = Object.freeze({ approachEnd: 2.8, touch: 3.65, handX: 510, handY: 309 });
export const retake = Object.freeze({ approachEnd: 3.1, touch: 4.15, handX: 527, handY: 318 });
export const at = cueSheet({ opening: 0, approach: direction.approachEnd, touch: direction.touch, end: 6 });
export const stroke = at(4.05);
