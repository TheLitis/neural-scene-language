import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { assertVideo } from '../tide-lantern/render-performance.mjs';
import { direction, makeProject, retake } from './scene.mjs';
import { stroke } from './timing.mjs';
import { catPawAnchors } from './cat.mjs';

const [destination, version = 'original', mode = 'film'] = process.argv.slice(2);
if (!destination || !['original', 'retake'].includes(version) || !['film', 'review'].includes(mode)) {
  throw new Error('Usage: node render.mjs OUTPUT_DIRECTORY [original|retake] [film|review]');
}
const output = resolve(destination);
mkdirSync(output, { recursive: true });
const options = version === 'original' ? direction : retake;
// The position edit uses the source direction parameters. Two native event edits
// then retime the serialized pose keys, exposures, footfalls and close shot.
const reblocked = makeProject({ handX:options.handX, handY:options.handY });
const edit = { revision:0, ops:[
  { op:'setEvent', id:'approach', value:options.approachEnd },
  { op:'setEvent', id:'touch', value:options.touch },
] };
const revised = version === 'retake' ? patchProject({ revision:0, project:reblocked }, edit) : undefined;
const source = revised?.project ?? reblocked;
const scene = revised?.scene ?? compileProject(reblocked);
const save = (suffix, content) => writeFileSync(join(output, version + suffix), content);

function poses(at) {
  return new Map(scene.frame(at).drawn);
}
function audit() {
  const paws = Object.keys(catPawAnchors);
  const timeSet = new Set([0, scene.duration, options.touch]);
  // Sample between output frames as well. Include every exact lift, apex and landing.
  for (let frame = 0; frame < scene.duration * 48; frame++) timeSet.add(frame / 48);
  const guide = source.actors.find(actor => actor.id === 'catGuide');
  const events = scene.inspect().events;
  const stamp = at => {
    if (typeof at === 'number') return at;
    if (typeof at === 'string') return events[at];
    if (at.between) {
      const [a,b] = at.between.map(name => events[name]);
      return a + (b-a)*at.fraction + (at.offset ?? 0);
    }
    return events[at.event] + (at.offset ?? 0);
  };
  const steps = Object.fromEntries(paws.map(id => [id, guide.footfalls[id].steps.map(step => {
    const lift = stamp(step.lift), land = stamp(step.land);
    for (const t of [lift, (lift + land) / 2, land]) timeSet.add(t);
    return { ...step, lift, land };
  })]));
  const initial = poses(0).get('human').anchors;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  let maxSoleDrift = 0, maxPadDrift = 0, maxIKError = 0;
  let plantedSamples = 0;
  for (const at of timeSet) {
    const frame = poses(at);
    const read = ref => {
      const [actor, anchor] = ref.split('.');
      return frame.get(actor).anchors[anchor];
    };
    const actor = frame.get('human').anchors;
    for (const sole of ['farSole','nearSole']) {
      maxSoleDrift = Math.max(maxSoleDrift, distance(actor[sole], initial[sole]));
    }
    for (const id of paws) {
      const { end, pad, guide:target } = catPawAnchors[id];
      maxIKError = Math.max(maxIKError, distance(read(end), read(target)));
      const last = steps[id].findLast(step => at >= step.lift);
      if (last && at < last.land) continue;
      const plant = last?.to ?? guide.footfalls[id].start;
      maxPadDrift = Math.max(maxPadDrift, distance(read(pad), plant));
      plantedSamples++;
    }
  }
  const touch = poses(options.touch);
  const fingertip = touch.get('human').anchors.fingertip, cheek = touch.get('cat').anchors.cheek;
  const rub = poses(stamp(stroke));
  const strokeError = distance(rub.get('human').anchors.fingertip, rub.get('cat').anchors.cheekStroke);
  const target = { x:options.handX,y:options.handY };
  const contactError = distance(fingertip, cheek);
  assert.ok(distance(fingertip,target)<1, 'Finger misses its authored contact');
  assert.ok(contactError<1, 'Fingertip misses the cheek');
  assert.ok(strokeError<.1, 'Fingertip misses the interior of the cheek at the stroke');
  assert.ok(maxPadDrift<1, 'A visible paw slips out of its authored plant');
  assert.ok(maxIKError<1e-6, 'The leg separates from its target');
  assert.ok(maxSoleDrift<1, 'The crouch displaces a planted sole');
  return { direction:options, samples:timeSet.size, plantedSamples, maxSoleDrift, maxPadDrift, maxIKError,
    contactError, strokeError, fingertip, cheek, steps:Object.fromEntries(paws.map(id => [id, steps[id].length])) };
}
function sheet() {
  const times = [.25, 1.65, options.touch, options.touch + .4];
  const panels = times.map((at,i) => {
    const frame = scene.frame(at);
    frame.drawn = frame.drawn.filter(([id]) => id !== 'landing');
    frame.viewport = { x:45, y:25, width:915 };
    const source = scene.svgFrame(frame, 'pose'+i, { background:false });
    const image = renderPng(source).toString('base64');
    const x = i%2*570, y=Math.floor(i/2)*315;
    return `<image x="${x}" y="${y}" width="570" height="321" href="data:image/png;base64,${image}"/>` +
      `<text x="${x+24}" y="${y+28}" fill="#615b58" font-family="Arial" font-size="15">${at.toFixed(2)} s</text>`;
  });
  return renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="630"><rect width="100%" height="100%" fill="#e9e1d4"/>${panels.join('')}</svg>`);
}

if (mode === 'review') {
  save('-key.png', renderPng(scene.svg(options.touch)));
  save('-poses.png', sheet());
  save('-checks.json', JSON.stringify(audit(), null, 2)+'\n');
} else {
  const film = join(output, version + '.mp4');
  const stage = mkdtempSync(join(output, '.encoding-'));
  try {
    const worker = fileURLToPath(new URL('../tide-lantern/render-performance.mjs', import.meta.url));
    const input = join(stage,'scene.json');
    writeFileSync(input, JSON.stringify({ project:source }));
    const parts = ['a.mp4','b.mp4','c.mp4'];
    const results = await Promise.allSettled(parts.map((part,i) =>
      promisify(execFile)(process.execPath, [worker,'--frames',input,join(stage,part),String(48*i),String(48*(i+1))],
        { windowsHide:true })));
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length) throw new AggregateError(failures.map(r => r.reason),'Could not render all frames');
    const list = join(stage,'parts.txt'), stitched = join(stage,'film.mp4');
    writeFileSync(list,parts.map(part => "file '" + part + "'").join('\n')+'\n');
    execFileSync('ffmpeg',['-v','error','-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',stitched],
      { windowsHide:true });
    const media = assertVideo(stitched, scene.width, scene.height, scene.fps, 144);
    renameSync(stitched,film);
    save('-media.json', JSON.stringify(media,null,2)+'\n');
  } finally {
    rmSync(stage, { recursive:true, force:true });
  }
  // Inspectable still from the distributed encode, sampled at the nearest displayed frame.
  execFileSync('ffmpeg', ['-y','-v','error','-i',film,'-vf',`select=eq(n\\,${Math.round(options.touch*scene.fps)})`,
    '-frames:v','1',join(output, version+'-decoded.png')], { windowsHide:true });
}
