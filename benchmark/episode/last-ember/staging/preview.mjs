import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { once } from 'node:events';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../../../../src/project.mjs';
import { makeStaging } from './film.mjs';
import { verifyStaging, measurePixels } from './verify.mjs';

const release = 3.25;
const movedRelease = 3.875;
const variants = [
  { camera: false, lighting: false },
  { camera: true, lighting: false },
  { camera: false, lighting: true },
  { camera: true, lighting: true },
  { camera: true, lighting: true, retimed: true },
];
const edit = (current, value) => patchProject(current, {
  revision: current.revision,
  ops: [{ op: 'setEvent', id: 'release', value }],
});

function command(program, args, options = {}) {
  const result = spawnSync(program, args, { windowsHide: true, maxBuffer: 8 * 1024 * 1024, ...options });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, String(result.stderr));
  return result.stdout;
}

async function rasterize(index, target, firstFrame, endFrame) {
  const { retimed, ...variant } = variants[index];
  const project = makeStaging(variant);
  const scene = retimed ? edit({ revision: 0, project }, movedRelease).scene : compileProject(project);
  const { width, height, fps, duration } = scene;
  const encoder = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-video_size', `${width}x${height}`, '-framerate', String(fps), '-i', 'pipe:0',
    '-c:v', 'ffv1', '-pix_fmt', 'bgr0', '-threads', '2', target],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const done = once(encoder, 'close');
  const streamError = once(encoder.stdin, 'error');
  streamError.catch(() => {});
  assert.ok(firstFrame >= 0 && endFrame <= fps * duration && firstFrame < endFrame);
  for (let frame = firstFrame; frame < endFrame; frame++) {
    const image = new Resvg(scene.svg(frame / fps), { font: { loadSystemFonts: false } }).render();
    if (!encoder.stdin.write(image.pixels)) await Promise.race([
      once(encoder.stdin, 'drain'),
      streamError.then(([error]) => { throw error; }),
      done.then(([code]) => { throw new Error(`FFmpeg exited early with code ${code}`); }),
    ]);
  }
  encoder.stdin.end();
  const [code] = await done;
  assert.equal(code, 0, 'Lossless raster sequence must encode successfully');
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function labeledStack(labels, panelWidth, columns) {
  const cells = labels.map((label, index) =>
    `[${index}:v]scale=${panelWidth}:-2,pad=iw:ih+30:0:30:0x1c252e,` +
    `drawtext=fontfile=label.ttf:text=${label}:fontcolor=0xf3e5d6:fontsize=16:x=12:y=7[p${index}]`);
  const inputs = labels.map((_, index) => `[p${index}]`).join('');
  const layout = labels.map((_, index) => `${index % columns === 0 ? 0 : 'w0'}_${index < columns ? 0 : 'h0'}`).join('|');
  return [...cells, `${inputs}xstack=inputs=${labels.length}:layout=${layout}[out]`].join(';');
}

const encode = ['-an', '-c:v', 'libx264', '-threads', '4', '-preset', 'fast', '-crf', '17',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

function probe(file, dimensions) {
  const info = JSON.parse(command('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=codec_name,width,height,avg_frame_rate,duration,nb_read_frames,pix_fmt',
    '-of', 'json', file], { encoding: 'utf8' })).streams[0];
  assert.equal(info.codec_name, 'h264');
  assert.equal(info.pix_fmt, 'yuv420p');
  assert.deepEqual([info.width, info.height], dimensions);
  assert.equal(info.avg_frame_rate, '24/1');
  assert.equal(Number(info.duration), 6);
  assert.equal(Number(info.nb_read_frames), 144);
  for (const time of [0, release, movedRelease, 5.958333]) {
    const image = command('ffmpeg', ['-v', 'error', '-ss', String(time), '-i', file, '-frames:v', '1',
      '-f', 'framemd5', '-'], { encoding: 'utf8' });
    assert.match(image, /\n0,\s+\d+,\s+\d+,\s+1,\s+\d+,\s+[a-f0-9]{32}/);
  }
  return { ...info, decodedCheckpoints: [0, release, movedRelease, 143 / 24] };
}

async function run(out, keyPath) {
  mkdirSync(out, { recursive: true });
  const temp = realpathSync(tmpdir());
  const scratch = realpathSync(mkdtempSync(join(temp, 'last-ember-staging-')));
  assert.equal(dirname(scratch), temp);
  assert.match(basename(scratch), /^last-ember-staging-[a-zA-Z0-9]+$/);
  const ffmpeg = (inputs, outputArgs, target) => command('ffmpeg', ['-v', 'error', '-nostdin', '-y',
    '-filter_complex_threads', '2', ...inputs.flatMap(input => ['-i', input]), ...outputArgs, target], { cwd: scratch });
  try {
    const projects = variants.slice(0, 4).map(variant => makeStaging(variant));
    const scenes = projects.map(compileProject);
    const source = { revision: 0, project: projects[3] };
    const snapshot = structuredClone(source);
    const edited = edit(source, movedRelease);
    const acceptedSnapshot = structuredClone({ revision: edited.revision, project: edited.project });
    assert.equal(projects[3].events.release, release);
    assert.equal(edited.revision, 1);
    assert.deepEqual(edited.project, { ...source.project, events: { ...source.project.events, release: movedRelease } });
    let conflict;
    assert.throws(() => edit(edited, 5), error => {
      conflict = error.message;
      return error instanceof RangeError && /end must follow release by at least 1\.25s/.test(conflict);
    });
    assert.deepEqual(source, snapshot);
    assert.deepEqual({ revision: edited.revision, project: edited.project }, acceptedSnapshot);
    assert.equal(edited.scene.inspect().events.release, movedRelease);
    const verification = verifyStaging(scenes, edited.scene);
    const labels = ['A', 'B', 'C', 'D'];
    const order = shuffle([0, 1, 2, 3]);
    const rasters = variants.map((_, index) => join(scratch, `source-${index}.mkv`));
    const font = [
      join(process.env.SystemRoot ?? 'C:/Windows', 'Fonts', 'arial.ttf'),
      '/System/Library/Fonts/Supplemental/Arial.ttf',
      '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    ].find(existsSync);
    assert.ok(font, 'A label font is required');
    copyFileSync(font, join(scratch, 'label.ttf'));

    const worker = async (index, file, firstFrame, endFrame) => {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--raster', String(index), file,
        String(firstFrame), String(endFrame)],
        { windowsHide: true, stdio: 'inherit' });
      const [code] = await once(child, 'close');
      assert.equal(code, 0, `Raster worker ${index}, frames ${firstFrame}–${endFrame - 1} failed`);
    };
    const cache = process.env.LAST_EMBER_UNLIT_CACHE;
    const parts = variants.map(({ lighting }, index) => {
      if (cache && !lighting) {
        const cached = resolve(cache, basename(rasters[index]));
        for (const time of [0, 3.5, 5.5]) {
          const current = new Resvg(scenes[index].svg(time), { font: { loadSystemFonts: false } }).render().pixels;
          const previous = ffmpeg([cached], ['-ss', String(time), '-frames:v', '1', '-c:v', 'rawvideo', '-pix_fmt',
            'rgba', '-threads', '1', '-f', 'rawvideo'], 'pipe:1');
          assert.ok(current.equals(previous), `Unlit cache raster disagrees at ${time}s`);
        }
        copyFileSync(cached, rasters[index]);
        return [];
      }
      return (lighting ? [0, 48, 96] : [0]).map(first => ({
        first, end: lighting ? first + 48 : 144,
        file: lighting ? join(scratch, `part-${index}-${first}.mkv`) : rasters[index],
      }));
    });
    const workers = await Promise.allSettled(parts.flatMap((chunks, index) =>
      chunks.map(({ file, first, end }) => worker(index, file, first, end))));
    for (const result of workers) if (result.status === 'rejected') throw result.reason;
    for (const [index, chunks] of parts.entries()) {
      if (chunks.length <= 1) continue;
      const list = join(scratch, `parts-${index}.txt`);
      writeFileSync(list, chunks.map(({ file }) => `file '${basename(file)}'\nduration 2\n`).join(''));
      command('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'concat', '-i', list, '-c', 'copy', rasters[index]]);
    }

    const output = {};
    for (const [position, index] of order.entries()) {
      const name = `take-${labels[position]}.mp4`;
      ffmpeg([rasters[index]], encode, join(out, name));
      output[name] = probe(join(out, name), [1280, 720]);
    }

    function stack(directory, name, sources, titles, width, columns, dimensions, stillTime) {
      const filter = ['-filter_complex', labeledStack(titles, width, columns), '-map', '[out]'];
      ffmpeg(sources, [...filter, ...encode], join(directory, `${name}.mp4`));
      output[`${name}.mp4`] = probe(join(directory, `${name}.mp4`), dimensions);
      ffmpeg(sources, [...filter, '-ss', String(stillTime), '-frames:v', '1',
        '-c:v', 'png', '-pix_fmt', 'rgb24', '-threads', '1', '-update', '1'], join(directory, `${name}.png`));
    }

    stack(out, 'four-takes', order.map(index => rasters[index]), labels.map(label => `Take ${label}`),
      640, 2, [1280, 780], 3.5);
    const retimeDirectory = `${out}-retime`;
    mkdirSync(retimeDirectory, { recursive: true });
    stack(retimeDirectory, 'release-retime', rasters.slice(3), ['Release 3.250 s', 'Release 3.875 s'],
      960, 2, [1920, 570], 3.5);
    writeFileSync(keyPath, JSON.stringify(Object.fromEntries(order.map((index, pos) =>
      [`Take ${labels[pos]}`, variants[index]])), null, 2) + '\n');
    const pixelSamples = measurePixels(scenes, (index, time) => ffmpeg([rasters[index]], [
      '-ss', String(time), '-frames:v', '1', '-c:v', 'rawvideo', '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo',
    ], 'pipe:1'));
    const report = { ...verification, conflict, retimeChangesOnlyRelease: true,
      rejectedEditLeavesAcceptedRevisionUnchanged: true, media: output, pixelSamples };
    writeFileSync(`${out}-verification.json`, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ out, keyPath, media: Object.keys(output) }, null, 2));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const [output, key] = process.argv.slice(2);
if (output === '--raster') {
  await rasterize(Number(key), process.argv[4], Number(process.argv[5]), Number(process.argv[6]));
} else {
  assert.ok(output, 'Usage: node preview.mjs OUTPUT_DIRECTORY [PRIVATE_KEY_FILE]');
  const out = resolve(output);
  await run(out, key ? resolve(key) : `${out}-key.json`);
}
