import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loadKey } from './audit.mjs';
import { criteria, exactKeys, minimumCoverage, readJson, requireThat, version, writeJson } from './common.mjs';

const measures = Object.keys(criteria);

function viewed(playback) {
  if (playback?.mode === 'attested') {
    return exactKeys(playback, ['mode', 'watchedEntireClipAtNormalSpeed']) &&
      playback.watchedEntireClipAtNormalSpeed === true;
  }
  return exactKeys(playback, ['mode', 'ended', 'coverage']) && playback.mode === 'observed' &&
    playback.ended === true && Number.isFinite(playback.coverage) &&
    playback.coverage >= minimumCoverage && playback.coverage <= 1;
}

export function validateBallot(key, ballot) {
  requireThat(exactKeys(ballot, ['version', 'batch', 'ballot', 'scenes']) &&
    ballot.version === version && ballot.batch === key.batch, 'Wrong batch or ballot schema');
  const slot = key.slots.find(({ id }) => id === ballot.ballot);
  requireThat(slot && Array.isArray(ballot.scenes) && ballot.scenes.length === slot.scenes.length,
    'Unknown or incomplete ballot assignment');
  return ballot.scenes.map((scene, index) => {
    const assigned = slot.scenes[index];
    requireThat(exactKeys(scene, ['number', 'preference', 'note', 'clips']) && scene.number === assigned.number &&
      typeof scene.note === 'string' && scene.note.length <= 1500 &&
      Array.isArray(scene.clips) && scene.clips.length === assigned.clips.length, 'Invalid scene response');
    let preference = scene.preference;
    if (!['tie', 'unsure'].includes(preference)) {
      preference = assigned.clips.find(({ label }) => label === preference)?.arm;
      requireThat(preference, 'Invalid preference');
    }
    return {
      id: assigned.id,
      preference,
      note: scene.note.trim(),
      clips: scene.clips.map((clip, clipIndex) => {
        const { label, arm } = assigned.clips[clipIndex];
        requireThat(exactKeys(clip, ['label', 'playback', 'scores']) && clip.label === label &&
          viewed(clip.playback) && exactKeys(clip.scores, measures) &&
          Object.values(clip.scores).every(score => Number.isInteger(score) && score >= 1 && score <= 5),
        `Invalid rating or playback evidence for scene ${scene.number} clip ${label}`);
        return { arm, position: clipIndex + 1, mode: clip.playback.mode, scores: clip.scores };
      }),
    };
  });
}

function pairwise(arms, responses) {
  return arms.flatMap((first, index) => arms.slice(index + 1).map(second => {
    const comparison = Object.fromEntries(measures.map(id => [id, { first: 0, tie: 0, second: 0 }]));
    for (const { clips } of responses) {
      const a = clips.find(({ arm }) => arm === first).scores;
      const b = clips.find(({ arm }) => arm === second).scores;
      for (const id of measures) comparison[id][a[id] > b[id] ? 'first' : a[id] < b[id] ? 'second' : 'tie']++;
    }
    return { first, second, ratingsCompared: responses.length, comparison };
  }));
}

export function aggregate(key, incoming) {
  const seen = new Map();
  for (const { ballot } of incoming) {
    if (ballot?.batch === key.batch && key.slots.some(({ id }) => id === ballot.ballot)) {
      seen.set(ballot.ballot, (seen.get(ballot.ballot) ?? 0) + 1);
    }
  }
  const accepted = [];
  const rejected = [];
  for (const { filename, ballot, error } of incoming) {
    try {
      requireThat(!error, error);
      requireThat(!(ballot?.batch === key.batch && seen.get(ballot.ballot) > 1),
        'Multiple files for this ballot assignment; request one final file');
      accepted.push(validateBallot(key, ballot));
    } catch (issue) {
      rejected.push({ filename, reason: issue.message });
    }
  }
  const scenes = key.scenes.map(({ id, title, model, control, cohort, arms }) => {
    const preferences = Object.fromEntries([...arms, 'tie', 'unsure'].map(arm => [arm, 0]));
    const byArm = Object.fromEntries(arms.map(arm => [arm, {
      orderPositions: Array(arms.length).fill(0),
      playback: { observed: 0, attested: 0 },
      ratingHistograms: Object.fromEntries(measures.map(metric => [metric, [0, 0, 0, 0, 0]])),
    }]));
    const responses = accepted.map(ballot => ballot.find(scene => scene.id === id));
    for (const response of responses) {
      preferences[response.preference]++;
      for (const { arm, position, mode, scores } of response.clips) {
        byArm[arm].orderPositions[position - 1]++;
        byArm[arm].playback[mode]++;
        for (const [metric, score] of Object.entries(scores)) byArm[arm].ratingHistograms[metric][score - 1]++;
      }
    }
    return {
      id, title, model, control, cohort, preferences, byArm, pairwise: pairwise(arms, responses),
      observedOnlyPairwise: pairwise(arms, responses.filter(({ clips }) => clips.every(clip => clip.mode === 'observed'))),
      comments: responses.filter(response => response.note).map(({ preference, note }) => ({ preference, note })),
    };
  });
  return {
    version,
    batch: key.batch,
    viewerPackages: key.slots.length,
    receivedFiles: incoming.length,
    acceptedBallots: accepted.length,
    fullyObservedBallots: accepted.filter(ballot => ballot.every(scene =>
      scene.clips.every(clip => clip.mode === 'observed'))).length,
    rejected,
    criteria,
    scenes,
    limitations: [
      'Local player reports visible, near-complete 1× playback. Attestation is self-report. Neither establishes attention or resistance to forged ballot files.',
      'Anonymous packages hide arm labels, file names and metadata. Familiar viewers may recognize previously released material. The organizer holds the key.',
      'Assigned order is balanced in complete blocks. Missing or excluded ballots can break balance; order counts reflect accepted ballots.',
      'Results are per scene and descriptive. Each viewer provides repeated judgments and each arm has one frozen submission per scene. Treat film, viewer and scope as separate sources of variation.',
      'Original-art films are workflow comparisons with differing controls. Shared-art films have matched historical post-turn acceptance limits and support a comparison of the two shared-operation authoring interfaces.',
    ],
  };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    key: { type: 'string' }, ballots: { type: 'string' }, output: { type: 'string' },
  } });
  requireThat(values.key && values.ballots, 'Provide --key and --ballots directory');
  const key = loadKey(resolve(values.key));
  const files = readdirSync(values.ballots, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(entry => entry.name).sort();
  const incoming = files.map(filename => {
    try {
      return { filename, ballot: readJson(join(values.ballots, filename)) };
    } catch (error) {
      return { filename, error: 'Could not read ballot JSON: ' + error.message };
    }
  });
  const report = aggregate(key, incoming);
  if (values.output) writeJson(resolve(values.output), report);
  else console.log(JSON.stringify(report, null, 2));
  if (report.rejected.length) process.exitCode = 1;
}
