import assert from 'node:assert/strict';

export const format = Object.freeze({ width: 768, height: 432, fps: 24, duration: 6 });
export const defaults = Object.freeze({ touch: 1.65, open: 3.05, release: 3.45, lightDelay: 0.14, handleDx: 0, handleDy: 0 });

export const retakes = [
  { id: 'retime-grip-and-pull', change: { touch: 1.83, open: 3.30, release: 3.79 }, expected: 'accept' },
  { id: 'undersized-pull-window', change: { open: 2.26, handleDx: 7 }, expected: 'TIMING' },
  { id: 'relocate-handle', change: { handleDx: 18, handleDy: -12 }, expected: 'accept' },
  { id: 'outside-reach-budget', change: { handleDx: 28, handleDy: 21, lightDelay: 0.20 }, expected: 'REACH' },
  { id: 'retime-light-only', change: { lightDelay: 0.31 }, expected: 'accept' },
  { id: 'light-after-release', change: { lightDelay: 0.64, handleDx: 15 }, expected: 'REVEAL' },
];

export function expectedEvents({ touch, open, release, lightDelay }) {
  return { touch, open, release, reveal: open + lightDelay };
}

function storyRule({ touch, open, release, lightDelay, handleDx, handleDy }) {
  if (touch <= 0 || open - touch < 0.60 || release - open < 0.23 || release > 4.9) return 'TIMING';
  if (Math.hypot(handleDx, handleDy) > 32) return 'REACH';
  if (lightDelay < 0 || open + lightDelay >= release) return 'REVEAL';
  return 'accept';
}

export function retakeSeries() {
  let prior = defaults;
  return retakes.map(retake => {
    const settings = { ...prior, ...retake.change };
    assert.equal(storyRule(settings), retake.expected, `Invalid test fixture: ${retake.id}`);
    const row = { ...retake, prior, settings };
    if (retake.expected === 'accept') prior = settings;
    return row;
  });
}
