import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../../../src/project.mjs';
import { artifactTree, fileHash, hash as digest } from './artifacts.mjs';
import { defaults, expectedEvents, format, retakeSeries } from './retakes.mjs';

const rasterOptions = { font: { loadSystemFonts: false } };
const contactTolerance = 2;
const relocationTolerance = 0.75;
const timeTolerance = 1e-8;
const round = value => Math.round(value * 10000) / 10000;
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function requirePoint(point, label) {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) throw new Error(`Missing finite ${label}`);
  return { x: point.x, y: point.y };
}

function cameraPoint(point, { x, y, width }) {
  const scale = format.width / width;
  return { x: (point.x - x) * scale, y: (point.y - y) * scale };
}

function svgPixel(point, markup) {
  const root = /<svg\b[^>]*>/.exec(markup)?.[0];
  const value = root?.match(/\bviewBox\s*=\s*(["'])(.*?)\1/i)?.[2];
  const coords = value?.trim().split(/[\s,]+/).map(Number) ?? [0, 0, format.width, format.height];
  const [x, y, width, height] = coords;
  if (coords.length !== 4 || !coords.every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new Error('Cannot project SVG observations using the root viewBox');
  }
  const aspect = root?.match(/\bpreserveAspectRatio\s*=\s*(["'])(.*?)\1/i)?.[2]?.trim() ?? 'xMidYMid';
  const widthScale = format.width / width;
  const heightScale = format.height / height;
  if (aspect === 'none') return { x: (point.x - x) * widthScale, y: (point.y - y) * heightScale };
  const [alignment = 'xMidYMid', fit] = aspect.replace(/^defer\s+/, '').split(/\s+/);
  const scale = fit === 'slice' ? Math.max(widthScale, heightScale) : Math.min(widthScale, heightScale);
  const factors = { Min: 0, Mid: 0.5, Max: 1 };
  const [, horizontal, vertical] = /^x(Min|Mid|Max)Y(Min|Mid|Max)$/.exec(alignment) ?? [];
  if (!horizontal) throw new Error(`Unknown SVG viewport alignment ${alignment}`);
  return {
    x: (point.x - x) * scale + (format.width - width * scale) * factors[horizontal],
    y: (point.y - y) * scale + (format.height - height * scale) * factors[vertical],
  };
}

function openFilm(arm, author, settings) {
  let stage = 'factory';
  try {
    if (arm === 'nsl') {
      const source = author.makeProject(settings);
      stage = 'compileProject';
      const scene = compileProject(source);
      return {
        film: {
          inspect: scene.inspect,
          observe(time) {
            const frame = scene.frame(time);
            const drawn = new Map(frame.drawn);
            return {
              grip: requirePoint(drawn.get('keeper')?.anchors.grip, 'keeper.grip'),
              handle: requirePoint(drawn.get('lever')?.anchors.handle, 'lever.handle'),
              viewport: frame.viewport,
              frame,
            };
          },
          markup: time => scene.svg(time),
          layerMarkup({ frame }, actor, anchor) {
            const pose = frame.drawn.find(([id]) => id === actor)?.[1];
            const layer = pose?.compiled.anchors.find(point => point.id === anchor)?.layer;
            if (!layer) throw new Error(`Missing rendered layer for ${actor}.${anchor}`);
            return scene.svgFrame(frame, 'retake-layer', { actor, layer, background: false, guardClips: true });
          },
          state: () => source,
        },
      };
    }
    const film = author.createFilm(settings);
    return {
      film: {
        inspect: () => ({ events: film.events }),
        observe(time) {
          const { grip, handle } = film.observe(time);
          return { grip: requirePoint(grip, 'grip'), handle: requirePoint(handle, 'handle') };
        },
        markup: time => film.svg(time),
        state: () => film.events,
      },
    };
  } catch (error) {
    const message = typeof error?.message === 'string' ? error.message : String(error);
    const codes = typeof error?.message === 'string'
      ? [...new Set(message.match(/\b(?:TIMING|REACH|REVEAL)\b/g) ?? [])] : [];
    return { refusal: { stage, message, code: codes.length === 1 ? codes[0] : null } };
  }
}

function rasterize(markup, { isolated = false } = {}) {
  if (typeof markup !== 'string' || !/<svg\b/.test(markup)) throw new Error('Expected native SVG markup');
  const image = new Resvg(markup, isolated ? rasterOptions : { ...rasterOptions, background: '#000000' }).render();
  if (image.width !== format.width || image.height !== format.height) {
    throw new Error(`Expected ${format.width}×${format.height} frame, got ${image.width}×${image.height}`);
  }
  return image.pixels;
}

function frameTimes(start, end) {
  const times = [start];
  for (let tick = Math.floor(start * format.fps) + 1; tick / format.fps < end; tick++) {
    const time = tick / format.fps;
    if (time - start > timeTolerance && end - time > timeTolerance) times.push(time);
  }
  if (end !== start) times.push(end);
  return times;
}

function contactTimes({ touch, open, release }) {
  return [...new Set([...frameTimes(touch, release), open])].sort((a, b) => a - b);
}

function alphaNear(pixels, { x, y }, radius) {
  let alpha = 0;
  for (let py = Math.max(0, Math.ceil(y - radius)); py < Math.min(y + radius, format.height); py++) {
    for (let px = Math.max(0, Math.ceil(x - radius)); px < Math.min(x + radius, format.width); px++) {
      if (Math.hypot(px - x, py - y) <= radius) alpha = Math.max(alpha, pixels[4 * (py * format.width + px) + 3]);
    }
  }
  return alpha;
}

function pixelChanges(before, after, region) {
  let changed = 0;
  const left = Math.max(0, region ? Math.floor(region.x - region.radius) : 0);
  const top = Math.max(0, region ? Math.floor(region.y - region.radius) : 0);
  const right = Math.min(format.width, region ? Math.ceil(region.x + region.radius) + 1 : format.width);
  const bottom = Math.min(format.height, region ? Math.ceil(region.y + region.radius) + 1 : format.height);
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const offset = (y * format.width + x) * 4;
      if (Math.max(
        Math.abs(before[offset] - after[offset]), Math.abs(before[offset + 1] - after[offset + 1]),
        Math.abs(before[offset + 2] - after[offset + 2]), Math.abs(before[offset + 3] - after[offset + 3]),
      ) >= 8) changed++;
    }
  }
  return changed;
}

function evaluateFilm(film, settings, arm) {
  const checks = {};
  const failures = [];
  const evidence = {};
  const expected = expectedEvents(settings);
  const markupAt = new Map();
  const rasters = new Map();
  const observations = new Map();
  function markup(time) {
    if (!markupAt.has(time)) markupAt.set(time, film.markup(time));
    return markupAt.get(time);
  }
  function pixels(time) {
    if (!rasters.has(time)) rasters.set(time, rasterize(markup(time)));
    return rasters.get(time);
  }
  function observe(time) {
    if (!observations.has(time)) observations.set(time, film.observe(time));
    return observations.get(time);
  }
  function projected(time, anchor) {
    const observed = observe(time);
    return observed.viewport ? cameraPoint(observed[anchor], observed.viewport) : svgPixel(observed[anchor], markup(time));
  }
  function check(name, run) {
    try {
      run();
      checks[name] = true;
    } catch (error) {
      checks[name] = false;
      failures.push(`${name}: ${error.message}`);
    }
  }

  check('events', () => {
    const actual = film.inspect();
    evidence.events = actual.events;
    evidence.engine = arm === 'nsl' ? { shots: actual.shots, contacts: actual.contacts ?? [], visibility: actual.visibility ?? [] } : undefined;
    for (const [name, time] of Object.entries(expected)) {
      if (!Number.isFinite(actual.events?.[name]) || Math.abs(actual.events[name] - time) > timeTolerance) {
        throw new Error(`${name} expected ${time}s, observed ${actual.events?.[name]}`);
      }
    }
  });
  check('format', () => {
    if (arm === 'nsl') {
      const actual = film.inspect();
      for (const [field, value] of Object.entries(format)) {
        if (actual[field] !== value) throw new Error(`${field} expected ${value}, observed ${actual[field]}`);
      }
      if (actual.shots?.length !== 1) throw new Error(`Expected one shot, observed ${actual.shots?.length}`);
    }
    for (const time of [0.25, expected.touch, expected.open, expected.reveal, expected.release, 5.70]) pixels(time);
  });
  check('grip', () => {
    const times = contactTimes(expected);
    const distances = times.map(time => {
      const { grip, handle } = observe(time);
      return separation(grip, handle);
    });
    const maximum = Math.max(...distances);
    evidence.grip = { samples: times.length, maxSeparation: round(maximum), atSeconds: times[distances.indexOf(maximum)] };
    if (maximum > contactTolerance + timeTolerance) throw new Error(`Grip separation reaches ${round(maximum)} scene units`);
  });
  check('pull', () => {
    const from = observe(expected.touch).handle;
    const to = observe(expected.open).handle;
    const travel = separation(from, to);
    evidence.pull = { from, to, endToEndSceneUnits: round(travel) };
    if (travel + timeTolerance < 24) throw new Error(`Handle moved ${round(travel)} scene units from touch to open`);
  });
  check('disengagement', () => {
    const groups = {
      beforeTouch: [0.25, expected.touch - 0.75, expected.touch - 0.35],
      afterRelease: [expected.release + 0.35, expected.release + 0.75, 5.70],
    };
    evidence.disengagement = Object.fromEntries(Object.entries(groups).map(([id, times]) => [id, times.map(time => {
      const { grip, handle } = observe(time);
      return { time, separation: round(separation(grip, handle)) };
    })]));
    for (const [phase, samples] of Object.entries(evidence.disengagement)) {
      if (!samples.some(sample => sample.separation > contactTolerance)) throw new Error(`Grip remains engaged at all ${phase} samples`);
    }
  });

  if (film.layerMarkup) {
    try {
      evidence.nslLayerSupport = [expected.touch, (expected.touch + expected.open) / 2, expected.open, expected.release].map(time => {
        const sample = observe(time);
        return { time, ...Object.fromEntries([['keeper', 'grip'], ['lever', 'handle']].map(([actor, anchor]) => [
          `${anchor}Alpha`, alphaNear(rasterize(film.layerMarkup(sample, actor, anchor), { isolated: true }), projected(time, anchor), 7),
        ])) };
      });
    } catch (error) {
      evidence.layerDiagnosticError = error.message;
    }
  }
  return { checks, failures, evidence, observe, pixels, projected };
}

function evaluateChange(retake, reference, current) {
  if (!reference) throw new Error('The previous planned film has no usable observation or render');
  const earlier = expectedEvents(retake.prior);
  const edited = expectedEvents(retake.settings);
  if (retake.id === 'relocate-handle') {
    const delta = { x: retake.settings.handleDx - retake.prior.handleDx, y: retake.settings.handleDy - retake.prior.handleDy };
    const times = contactTimes(edited);
    const deviations = times.map(time => {
      const old = reference.observe(time).handle;
      const moved = current.observe(time).handle;
      return separation({ x: moved.x - old.x, y: moved.y - old.y }, delta);
    });
    const maxDeviation = Math.max(...deviations);
    const witnesses = [edited.touch, (edited.touch + edited.open) / 2, edited.open].map(time => {
      const before = reference.pixels(time);
      const after = current.pixels(time);
      const old = reference.projected(time, 'handle');
      const moved = current.projected(time, 'handle');
      return { time, old, moved, changedNearOld: pixelChanges(before, after, { ...old, radius: 12 }),
        changedNearNew: pixelChanges(before, after, { ...moved, radius: 12 }) };
    });
    return {
      ok: maxDeviation <= relocationTolerance && witnesses.some(row => row.changedNearOld > 0 && row.changedNearNew > 0),
      evidence: { delta, samples: times.length, maxDeviation: round(maxDeviation), witnesses },
    };
  }

  const times = retake.id === 'retime-light-only'
    ? [(earlier.reveal + edited.reveal) / 2, edited.reveal, edited.reveal + 0.10, edited.reveal + 0.30]
    : [earlier.touch, (earlier.open + edited.open) / 2, earlier.reveal, edited.open, edited.reveal];
  const witnesses = times.map(time => ({ time, changedPixels: pixelChanges(reference.pixels(time), current.pixels(time)) }));
  let poseChanges;
  if (retake.id === 'retime-light-only') {
    const times = contactTimes(edited);
    const changes = times.map(time => {
      const old = reference.observe(time);
      const changed = current.observe(time);
      return { grip: separation(old.grip, changed.grip), handle: separation(old.handle, changed.handle) };
    });
    poseChanges = Object.fromEntries(['grip', 'handle'].map(anchor => [anchor,
      Math.max(...changes.map(change => change[anchor]))]));
  }
  let maxHandleTimingChange;
  if (retake.id === 'retime-grip-and-pull') {
    const times = frameTimes(Math.min(earlier.touch, edited.touch), Math.max(earlier.open, edited.open));
    maxHandleTimingChange = Math.max(...times.map(time => separation(reference.observe(time).handle, current.observe(time).handle)));
  }
  return {
    ok: witnesses.some(row => row.changedPixels > 0) && (!poseChanges || poseChanges.handle <= relocationTolerance) &&
      (maxHandleTimingChange === undefined || maxHandleTimingChange > relocationTolerance),
    evidence: {
      witnesses, ...(poseChanges && { maxGripPoseChange: round(poseChanges.grip), maxHandlePoseChange: round(poseChanges.handle) }),
      ...(maxHandleTimingChange !== undefined && { maxHandleTimingChange: round(maxHandleTimingChange) }),
    },
  };
}

function capture(accepted) {
  if (!accepted) return { error: 'No prior accepted film' };
  try {
    const events = expectedEvents(accepted.settings);
    const times = [0.25, events.touch, (events.touch + events.open) / 2, events.open, events.reveal + 0.10,
      events.release, 4.5, 5.70];
    const { film } = accepted;
    const frames = times.map(time => digest(rasterize(film.markup(time))));
    const observations = times.map(time => {
      const { grip, handle, viewport } = film.observe(time);
      return { grip, handle, viewport };
    });
    return { state: digest(JSON.stringify({ settings: accepted.settings, film: film.state(), inspect: film.inspect(), observations })),
      frames: digest(JSON.stringify(frames)), frameSamples: times.length };
  } catch (error) {
    return { error: error.message };
  }
}

function summary(edits) {
  const feasible = edits.filter(row => row.expected === 'accept');
  const conflicts = edits.filter(row => row.expected !== 'accept');
  const passedConflicts = conflicts.filter(row => row.passed);
  return {
    total: edits.length, passed: edits.filter(row => row.passed).length,
    feasiblePassed: feasible.filter(row => row.passed).length, feasibleTotal: feasible.length,
    conflictPassed: passedConflicts.length, conflictTotal: conflicts.length,
    expectedCodes: conflicts.filter(row => row.refusal?.code === row.expected).length,
    preservedPrior: conflicts.filter(row => row.unchangedState && row.unchangedFrames).length,
    factoryRefusalsPassed: passedConflicts.filter(row => row.refusal.stage === 'factory').length,
    compilerRefusalsPassed: passedConflicts.filter(row => row.refusal.stage === 'compileProject').length,
  };
}

export async function verifyArm(arm, filename) {
  if (arm !== 'nsl' && arm !== 'svg-js') throw new Error(`Unknown arm ${arm}`);
  const path = resolve(filename);
  const entrySha256 = fileHash(path);
  const plan = retakeSeries();
  const observation = arm === 'nsl' ? 'runtime-evaluated drawing anchors' : 'author-provided SVG observations';
  let author;
  try {
    author = await import(pathToFileURL(path));
  } catch (error) {
    const baseline = { passed: false, loadError: error.message };
    const edits = plan.map(({ id, change, expected, settings }) => ({ id, change, expected, settings, decision: 'not-evaluated', passed: false }));
    return { arm, entrySha256, observation, baseline, edits, summary: summary(edits) };
  }
  let accepted;
  let plannedReference;
  const baselineSettings = { ...defaults };
  const baseline = { settings: { ...defaults }, ...openFilm(arm, author, baselineSettings) };
  if (baseline.film) {
    const baselineEvaluation = evaluateFilm(baseline.film, baseline.settings, arm);
    const { checks, evidence, failures } = baselineEvaluation;
    Object.assign(baseline, { checks, evidence, failures, passed: failures.length === 0 });
    if (baseline.passed) accepted = { settings: baselineSettings, film: baseline.film };
    plannedReference = baselineEvaluation;
    delete baseline.film;
  } else {
    baseline.passed = false;
  }

  const edits = [];
  for (const retake of plan) {
    const { id, change, expected, settings } = retake;
    const row = { id, change, expected, settings, passed: false };
    const priorSnapshot = expected === 'accept' ? undefined : capture(accepted);
    const attemptSettings = { ...settings };
    const candidate = openFilm(arm, author, attemptSettings);
    row.decision = candidate.refusal ? 'threw' : 'constructed';
    if (candidate.refusal) row.refusal = candidate.refusal;
    if (expected === 'accept') {
      if (candidate.film) {
        const current = evaluateFilm(candidate.film, settings, arm);
        const { checks, failures, evidence } = current;
        Object.assign(row, { checks, failures, evidence });
        try {
          const changeResult = evaluateChange(retake, plannedReference, current);
          checks.requestedChange = changeResult.ok;
          evidence.requestedChange = changeResult.evidence;
          if (!changeResult.ok) failures.push('requestedChange: numerical or raster evidence did not match the edit');
        } catch (error) {
          checks.requestedChange = false;
          failures.push(`requestedChange: ${error.message}`);
        }
        row.passed = failures.length === 0;
        plannedReference = current;
        if (row.passed) accepted = { settings: attemptSettings, film: candidate.film };
      } else {
        plannedReference = undefined;
      }
    } else {
      const after = capture(accepted);
      row.priorSettings = accepted ? { ...accepted.settings } : undefined;
      row.priorSnapshot = { before: priorSnapshot, after };
      row.unchangedState = Boolean(priorSnapshot.state && priorSnapshot.state === after.state);
      row.unchangedFrames = Boolean(priorSnapshot.frames && priorSnapshot.frames === after.frames);
      row.passed = row.refusal?.code === expected && row.unchangedState && row.unchangedFrames;
    }
    edits.push(row);
  }
  return { arm, entrySha256, observation, baseline, edits, summary: summary(edits) };
}

const methods = ['nsl', 'svg-js'];

function frozenEntry(root, arm) {
  const stages = [resolve(root, 'runs', arm, 'final'), resolve(root, arm, 'final')];
  const stage = stages.find(path => existsSync(resolve(path, 'receipt.json')));
  if (!stage) throw new Error(`Missing frozen final ${arm} receipt under ${root}`);
  const receiptPath = resolve(stage, 'receipt.json');
  const receiptBytes = readFileSync(receiptPath);
  const receipt = JSON.parse(receiptBytes);
  const submission = resolve(stage, 'submission');
  if (!receipt.passed || receipt.arm !== arm || receipt.stage !== 'review' || receipt.model !== 'gpt-6.2-sol') {
    throw new Error(`Final ${arm} receipt does not identify a completed GPT-6.2 Sol review turn`);
  }
  const verify = () => {
    if (digest(JSON.stringify(artifactTree(submission))) !== receipt.sourceTreeSha256) {
      throw new Error(`Final ${arm} source tree differs from its frozen receipt`);
    }
  };
  verify();
  return { filename: resolve(submission, 'film.mjs'), verify,
    evidence: { receiptSha256: digest(receiptBytes), sourceTreeSha256: receipt.sourceTreeSha256, model: receipt.model } };
}

async function main() {
  const { values } = parseArgs({ options: {
    study: { type: 'string' }, nsl: { type: 'string' }, 'svg-js': { type: 'string' }, output: { type: 'string' },
  } });
  if (!values.study && !methods.every(arm => values[arm])) {
    throw new Error('Usage: node verify.mjs (--study DIRECTORY | --nsl FILM.mjs --svg-js FILM.mjs) [--output FILE.json]');
  }
  const arms = [];
  for (const arm of methods) {
    const frozen = values.study ? frozenEntry(values.study, arm) : undefined;
    const result = await verifyArm(arm, frozen?.filename ?? values[arm]);
    if (frozen) {
      frozen.verify();
      result.frozen = frozen.evidence;
    }
    arms.push(result);
  }
  const result = {
    format, contactTolerance, relocationTolerance,
    limits: [
      'Contact is checked at 24 fps and exact touch, open, and release times. The sampled result gives no guarantee between those times.',
      'NSL anchors are evaluated by the project runtime. Layer alpha witnesses are 0–255 maxima in a 7-pixel radius before composition.',
      'SVG coordinates are supplied by the author. Local raster changes show on-screen retake activity and do not independently identify particular illustrated parts.',
      'Timing raster witnesses detect visible differences. The contact sheet and playback determine whether the differences read as the requested action, light, and reaction.',
      'Reject counts refer to the submission API and its stated story rules. An author-level refusal supplies no evidence that the scene engine itself would reject the invalid candidate.',
    ],
    arms,
  };
  const json = JSON.stringify(result, null, 2) + '\n';
  if (values.output) writeFileSync(values.output, json);
  else process.stdout.write(json);
  if (arms.some(arm => !arm.baseline.passed || arm.summary.passed !== arm.summary.total)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
