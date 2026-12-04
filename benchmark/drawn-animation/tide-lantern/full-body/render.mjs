import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { compileProject, patchProject } from '../../../../src/project.mjs';
import { renderPng } from '../../../../src/render.mjs';
import { assertVideo } from '../render-performance.mjs';
import { auditBody, bodyFigure } from './audit.mjs';
import { makeFullBodyProject, retake } from './scene.mjs';

const parallel = promisify(execFile);
const chunksScript = fileURLToPath(new URL('../render-performance.mjs', import.meta.url));
const figureActors = new Set(['keeper', 'backBoot', 'frontBoot']);
const stages = [['Stance', .13], ['Load', 2.17], ['Lift', 2.42], ['Raised', 3.32]];
const region = { x: 175, y: 30, width: 365, height: 480 };

function strip(scene) {
  const { x, y, width, height } = region;
  const labelHeight = 32;
  const rows = 2 * height + labelHeight;
  const columns = stages.length * width;
  const panels = stages.map(([label, at], index) => {
    const frame = scene.frame(at);
    const figure = bodyFigure(frame);
    const isolated = { ...frame, drawn: frame.drawn.filter(([id]) => figureActors.has(id)) };
    const png = renderPng(scene.svgFrame(isolated, `study${index}`, { background: false })).toString('base64');
    const image = `<image width="${scene.width}" height="${scene.height}" href="data:image/png;base64,${png}"/>`;
    const project = name => {
      const point = figure[name];
      const zoom = scene.width / frame.viewport.width;
      return [(point.x - frame.viewport.x) * zoom, (point.y - frame.viewport.y) * zoom];
    };
    const chain = (steps, stroke) => `<polyline points="${steps.map(name => project(name).join(',')).join(' ')}" ` +
      `fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>` +
      steps.map(name => {
        const [cx, cy] = project(name);
        return `<circle cx="${cx}" cy="${cy}" r="3.1" fill="${stroke}" stroke="#172733" stroke-width="1"/>`;
      }).join('');
    const rig = [
      chain(['crown', 'chin', 'chest', 'pelvis'], '#ffdc9c'),
      chain(['rearHip', 'rearKnee', 'rearAnkle', 'rearToe'], '#a6c4df'),
      chain(['nearHip', 'nearKnee', 'nearAnkle', 'nearSole'], '#f9ba88'),
      chain(['farPalm', 'farWrist', 'farElbow', 'farShoulder', 'shoulder'], '#c6a9dc'),
      `<polyline points="${['rightRibTop', 'rightRibBottom'].map(name => project(name).join(',')).join(' ')}" ` +
        'fill="none" stroke="#e9b869" stroke-width="1.5" stroke-dasharray="5 5"/>',
      chain(['shoulder', 'elbow', 'wrist', 'grasp'], '#d3e2be'),
      chain(['rearHip', 'pelvis', 'nearHip'], '#ecd2a2'),
    ].join('');
    const panel = (top, contents) => `<svg x="${index * width}" y="${top}" width="${width}" height="${height}" ` +
      `viewBox="${x} ${y} ${width} ${height}">${contents}</svg>`;
    return `<text x="${index * width + 14}" y="22" fill="#e9e9dc" font-family="Arial,sans-serif" font-size="16">${label}</text>` +
      panel(labelHeight, image) + panel(labelHeight + height, `<g opacity=".43">${image}</g>${rig}`);
  }).join('');
  return renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${columns}" height="${rows}">` +
    `<rect width="100%" height="100%" fill="#243744"/>${panels}</svg>`);
}

function verifyRejections(project) {
  const accepted = JSON.stringify(project);
  const conflict = (name, value, reason) => {
    let diagnostic;
    assert.throws(() => patchProject({ revision: 0, project }, {
      revision: 0, ops: [{ op: 'setPoint', id: name, value }],
    }), error => {
      diagnostic = error.message;
      return reason.test(diagnostic);
    });
    assert.equal(JSON.stringify(project), accepted);
    return diagnostic;
  };
  return {
    hand: conflict('raised', { x: 674, y: 193 }, /lanternHold.*outside the chain reach/i),
    stance: conflict('backToe', { x: 124, y: 476 }, /farBoot.*outside the chain reach/i),
    preservedAcceptedProject: true,
  };
}

function verifyHandClearance() {
  const project = makeFullBodyProject({ pigment: false, edges: false });
  // Keep the pose and layer geometry while rendering the untextured silhouette masks.
  const rule = project.visibility.find(({ id }) => id === 'freeHandRead');
  rule.occluders = ['keeper'];
  rule.maxCoverage = .1;
  const read = compiled => compiled.inspect().visibility.find(({ id }) => id === rule.id);
  return {
    original: read(compileProject(project)),
    revised: read(patchProject({ revision: 0, project }, retake).scene),
  };
}

if (process.argv.length !== 3) throw new Error('Usage: node render.mjs NEW_OUTPUT_DIRECTORY');
const output = resolve(process.argv[2]);
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const file = name => join(output, name);
const json = (name, value) => writeFileSync(file(name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const save = (name, buffer) => writeFileSync(file(name), buffer, { flag: 'wx' });

const project = makeFullBodyProject();
const scene = compileProject(project);
const moved = patchProject({ revision: 0, project }, retake);
const original = auditBody(scene);
const revised = auditBody(moved.scene);
assert.deepEqual(scene.inspect().points.backToe, moved.scene.inspect().points.backToe);
assert.deepEqual(scene.inspect().points.frontAnkle, moved.scene.inspect().points.frontAnkle);
assert.equal(scene.inspect().events.ignite, 2.96);
assert.equal(moved.scene.inspect().events.ignite, 3.22);
json('study.json', { original, revised, handClearance: verifyHandClearance(), conflicts: verifyRejections(project) });
json('project.json', { revision: 0, project });
json('retake.json', { revision: moved.revision, project: moved.project });
json('retake-patch.json', retake);
save('figure-study.png', strip(scene));
save('key.png', renderPng(scene.svg(3.32)));

const count = scene.duration * scene.fps;
const parts = ['part-1.mp4', 'part-2.mp4', 'part-3.mp4'];
const framesPerPart = count / parts.length;
const chunks = file('chunks');
mkdirSync(chunks);
assert.equal(count, 126);
console.log(`Rendering ${count} full-figure frames in ${parts.length} parallel ranges`);
const results = await Promise.allSettled(parts.map((part, index) =>
  parallel(process.execPath, [chunksScript, '--frames', file('project.json'), join(chunks, part),
    String(index * framesPerPart), String((index + 1) * framesPerPart)], { windowsHide: true })));
const failures = results.flatMap(result => result.status === 'rejected' ? [result.reason] : []);
if (failures.length) throw new AggregateError(failures, 'Full-figure rendering failed');

const list = join(chunks, 'ranges.txt');
writeFileSync(list, parts.map(part => `file '${part}'`).join('\n') + '\n', { flag: 'wx' });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-f', 'concat', '-safe', '1',
  '-i', list, '-c', 'copy', '-movflags', '+faststart', file('full-body.mp4')], { windowsHide: true, encoding: 'utf8' });
json('media.json', assertVideo(file('full-body.mp4'), scene.width, scene.height, scene.fps, count));
console.log(output);
