/**
 * Express positions from a timed pencil test in a project's named cue intervals.
 * The returned stamps remain editable after the authoring program is gone.
 */
export function cueSheet(reference) {
  const cues = Object.entries(reference);
  if (cues.length < 2 || cues.some(([, t]) => !Number.isFinite(t))) {
    throw new RangeError('A cue sheet needs at least two finite cue times');
  }
  cues.sort((a, b) => a[1] - b[1]);
  if (cues.some(([, t], i) => i > 0 && t === cues[i - 1][1])) {
    throw new RangeError('Reference cues must have distinct times');
  }
  return time => {
    if (!Number.isFinite(time) || time < cues[0][1] || time > cues.at(-1)[1]) {
      throw new RangeError('Drawing time outside the reference cue sheet');
    }
    const right = cues.findIndex(([, t]) => t >= time);
    const [to, end] = cues[right];
    if (time === end) return to;
    const [from, start] = cues[right - 1];
    return { between: [from, to], fraction: (time - start) / (end - start) };
  };
}
