import { patchProject } from '../../src/project.mjs';

const reactionCues = [
  ['gullReaction', 'gullAlert'],
  ['keeperReaction', 'keeperAlert'],
];

export function protectReactions(state, intercept) {
  const shots = new Map(state.project.shots.map(shot => [shot.id, shot]));
  const ops = reactionCues.map(([id, event]) => ({
    op: 'setShot', id, value: { ...shots.get(id), cues: [{ event, before: 0.35, after: 0.7 }] },
  }));
  if (intercept !== undefined) {
    ops.push({ op: 'setShot', id: 'intercept', value: { ...shots.get('intercept'), start: intercept } });
  }
  return patchProject(state, { revision: state.revision, ops });
}
