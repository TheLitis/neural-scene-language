import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileProject, patchProject } from '../../src/project.mjs';
import film from './nsl/film.mjs';
import { anchors, DEFAULT_EVENTS, frame, metadata, retime } from './baseline/film.mjs';
import { protectReactions } from './retake.mjs';

const cli = fileURLToPath(new URL('../../src/cli.mjs', import.meta.url));
const digest = value => createHash('sha256').update(value).digest('hex');
const rounds = [
  { event: 'gullAlert', time: 12.4, expected: 'accept' },
  { event: 'release', time: 14, expected: 'reject' },
  { event: 'catch', time: 16.2, expected: 'accept' },
];

function normalized(table) {
  const shots = table.shots ?? table.cuts;
  return shots.map(cut => ({ id: cut.id, start: cut.start, end: cut.end }));
}

function contact(events, sample, fps) {
  const start = events.catch;
  const end = events.release;
  const sampleDistance = t => {
    const { hand, grip } = sample(t);
    return Math.hypot(hand.x - grip.x, hand.y - grip.y);
  };
  const times = [start, end];
  for (let frameNumber = Math.ceil(start * fps); frameNumber <= Math.floor(end * fps); frameNumber++) {
    times.push(frameNumber / fps);
  }
  const distances = times.map(sampleDistance);
  return {
    samples: times.length,
    maxAnchorErrorPx: Math.max(...distances),
    approachErrorPxAtOneMicrosecondBefore: sampleDistance(start - 1e-6),
    departureErrorPxAtOneMicrosecondAfter: sampleDistance(end + 1e-6),
  };
}

function nslContact(scene) {
  return contact(scene.inspect().events, t => {
    const poses = Object.fromEntries(scene.frame(t).drawn);
    return { hand: poses.courier.anchors.hand, grip: poses.boat.anchors.grip };
  }, scene.fps);
}

function cueTails(cuts, cues, events) {
  return cues.map(([id, event]) => {
    const cut = cuts.find(shot => shot.id === id);
    return { id, event, beginsBeforeCue: cut.start <= events[event], secondsAfterCue: cut.end - events[event] };
  });
}

function revisionOutput(file, dir) {
  const image = join(dir, 'witness.png');
  execFileSync(process.execPath, [cli, 'project', 'preview', file, image, '--time', '17.5'], { windowsHide: true });
  return digest(readFileSync(image));
}

const dir = mkdtempSync(join(tmpdir(), 'nsl-passage-audit-'));
const source = join(dir, 'film.json');
const accepted = join(dir, 'project.json');
const patch = join(dir, 'patch.json');
let result;
try {
  writeFileSync(source, JSON.stringify(film));
  const initial = JSON.parse(execFileSync(process.execPath, [cli, 'project', 'init', source, accepted], { encoding: 'utf8' }));
  let baseline = DEFAULT_EVENTS;
  const nsl = { initial: normalized(initial), originalContact: nslContact(compileProject(film)), edits: [] };
  const svg = { initial: normalized(metadata(baseline)), originalContact: contact(baseline, anchors, 24), edits: [] };
  for (const { event, time, expected } of rounds) {
    const bytes = readFileSync(accepted);
    const revision = JSON.parse(bytes).revision;
    const previewHash = revisionOutput(accepted, dir);
    const update = { revision, ops: [{ op: 'setEvent', id: event, value: time }] };
    writeFileSync(patch, JSON.stringify(update));
    const run = spawnSync(process.execPath, [cli, 'project', 'apply', accepted, patch], { encoding: 'utf8', windowsHide: true });
    const nslRow = { event, time, expected, actual: run.status === 0 ? 'accept' : 'reject' };
    if (run.status === 0) {
      const current = JSON.parse(run.stdout);
      Object.assign(nslRow, { revision: current.revision, cuts: normalized(current) });
    } else {
      Object.assign(nslRow, { error: run.stderr.trim(), unchangedState: readFileSync(accepted).equals(bytes),
        unchangedFrame: revisionOutput(accepted, dir) === previewHash });
    }
    nsl.edits.push(nslRow);

    const previous = JSON.stringify(baseline);
    const previousFrame = digest(frame(17.5, baseline));
    const svgRow = { event, time, expected };
    try {
      baseline = retime({ [event]: time }, baseline);
      Object.assign(svgRow, { actual: 'accept', cuts: normalized(metadata(baseline)) });
    } catch (error) {
      Object.assign(svgRow, { actual: 'reject', error: error.message, unchangedState: JSON.stringify(baseline) === previous,
        unchangedFrame: digest(frame(17.5, baseline)) === previousFrame });
    }
    svg.edits.push(svgRow);
  }
  const acceptedState = JSON.parse(readFileSync(accepted, 'utf8'));
  nsl.finalEvents = acceptedState.project.events;
  svg.finalEvents = baseline;
  nsl.finalContact = nslContact(compileProject(acceptedState.project));
  svg.finalContact = contact(baseline, time => anchors(time, baseline), 24);
  const nslCues = film.shots.filter(shot => shot.group === 'reactions').map(shot => [shot.id, shot.start.event]);
  const svgCues = metadata().cuts.filter(shot => ['gullAlert', 'keeperAlert'].includes(shot.event))
    .map(shot => [shot.id, shot.event]);
  for (const [run, cues] of [[nsl, nslCues], [svg, svgCues]]) {
    const [switchCut, conflict, retake] = run.edits;
    const reactionIds = cues.map(([id]) => id);
    const currentCuts = retake.cuts ?? switchCut.cuts ?? run.initial;
    run.finalReactionWindows = cueTails(currentCuts, cues, run.finalEvents);
    const locked = cuts => cuts.filter(cut => !reactionIds.includes(cut.id)).map(cut => cut.id);
    const order = cuts => cuts.filter(cut => reactionIds.includes(cut.id)).map(cut => cut.id);
    const reversed = JSON.stringify(order(run.initial).reverse());
    const contactOK = data => data.maxAnchorErrorPx <= 0.25 &&
      data.approachErrorPxAtOneMicrosecondBefore <= 0.25 &&
      data.departureErrorPxAtOneMicrosecondAfter <= 0.25;
    run.checks = {
      expectedOutcomes: run.edits.every(row => row.actual === row.expected),
      reorderLimitedToTwoReactions: reactionIds.length === 2 && switchCut.actual === 'accept' &&
        JSON.stringify(order(switchCut.cuts)) === reversed &&
        JSON.stringify(locked(switchCut.cuts)) === JSON.stringify(locked(run.initial)),
      conflictPreservesStateAndFrame: conflict.actual === 'reject' && conflict.unchangedState && conflict.unchangedFrame,
      retakeKeepsFirstEdit: retake.actual === 'accept' && run.finalEvents.gullAlert === 12.4 &&
        run.finalEvents.catch === 16.2 && run.finalEvents.release === 19,
      contactAndSeams: contactOK(run.originalContact) && contactOK(run.finalContact),
    };
  }
  const protectedInitial = protectReactions({ project: film, revision: 0 });
  let cueRejection;
  try {
    patchProject(protectedInitial, {
      revision: protectedInitial.revision, ops: [{ op: 'setEvent', id: 'gullAlert', value: 12.4 }],
    });
  } catch (error) {
    cueRejection = error.message;
  }
  const corrected = protectReactions(acceptedState, 13.26);
  const postStudy = {
    protectedRetimeRejected: /after cue gullAlert/.test(cueRejection),
    cueRejection,
    correctedCuts: normalized(corrected.scene.inspect()),
    reactionWindows: cueTails(normalized(corrected.scene.inspect()), nslCues, nsl.finalEvents),
    contact: nslContact(corrected.scene),
  };
  result = { nsl, svg, postStudy };
} finally {
  rmSync(dir, { recursive: true, force: true });
}
const json = JSON.stringify(result, null, 2) + '\n';
if (process.argv[2]) writeFileSync(resolve(process.argv[2]), json);
else process.stdout.write(json);
if (!result.postStudy.protectedRetimeRejected || Object.values(result.nsl.checks).some(check => !check)) {
  process.exitCode = 1;
}
