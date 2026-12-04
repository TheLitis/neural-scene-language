import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { buildComparison, verifyDrawnRelease } from './verify.mjs';

const firstFrame = 60;
const endFrame = 126;
const fps = 24;
const masterWidth = 960;
const checkpoints = [60, 69, 77, 78, 84, 90, 92, 93, 102, 105, 125];
const encode = ['-an', '-c:v', 'libx264', '-threads', '4', '-preset', 'fast', '-crf', '17',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

function command(program, args, options = {}) {
  const result = spawnSync(program, args, { windowsHide: true, maxBuffer: 8 * 1024 * 1024, ...options });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, String(result.stderr));
  return result.stdout;
}

async function rasterize(index, target, start, end) {
  const { scenes } = buildComparison();
  const scene = scenes[index];
  assert.ok(scene && start >= firstFrame && start < end && end <= endFrame);
  const masterHeight = scene.height * masterWidth / scene.width;
  const encoder = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-video_size', `${masterWidth}x${masterHeight}`, '-framerate', String(scene.fps), '-i', 'pipe:0',
    '-c:v', 'ffv1', '-pix_fmt', 'bgr0', '-threads', '2', target],
  { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const done = once(encoder, 'close');
  const streamError = once(encoder.stdin, 'error');
  streamError.catch(() => {});
  try {
    for (let frame = start; frame < end; frame++) {
      const { pixels } = new Resvg(scene.svg(frame / fps), { font: { loadSystemFonts: false },
        fitTo: { mode: 'width', value: masterWidth } }).render();
      if (!encoder.stdin.write(pixels)) await Promise.race([
        once(encoder.stdin, 'drain'),
        streamError.then(([error]) => { throw error; }),
        done.then(([code]) => { throw new Error(`FFmpeg exited early with code ${code}`); }),
      ]);
    }
    encoder.stdin.end();
    const [code] = await done;
    assert.equal(code, 0, 'Lossless raster sequence must encode successfully');
  } catch (error) {
    encoder.stdin.destroy();
    encoder.kill();
    await done.catch(() => {});
    throw error;
  }
}

function probe(file, dimensions) {
  const json = command('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=codec_name,width,height,avg_frame_rate,duration,nb_read_frames,pix_fmt',
    '-of', 'json', file], { encoding: 'utf8' });
  const [info] = JSON.parse(json).streams;
  assert.equal(info.codec_name, 'h264');
  assert.equal(info.pix_fmt, 'yuv420p');
  assert.deepEqual([info.width, info.height], dimensions);
  assert.equal(info.avg_frame_rate, '24/1');
  assert.equal(Number(info.duration), (endFrame - firstFrame) / fps);
  assert.equal(Number(info.nb_read_frames), endFrame - firstFrame);
  const decoded = command('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-map', '0:v:0',
    '-f', 'framemd5', '-'], { encoding: 'utf8' }).split(/\r?\n/).filter(line => /^\s*0,/.test(line));
  assert.equal(decoded.length, endFrame - firstFrame);
  const decodedCheckpoints = Object.fromEntries(checkpoints.map(frame => {
    const [, , pts, , , hash] = decoded[frame - firstFrame].split(',').map(value => value.trim());
    assert.equal(Number(pts), frame - firstFrame);
    assert.match(hash, /^[a-f0-9]{32}$/);
    return [frame, hash];
  }));
  assert.ok(new Set(Object.values(decodedCheckpoints)).size >= 6);
  return { ...info, fullyDecoded: true, decodedCheckpoints };
}

function panel(input, width, label, output) {
  return `${input}scale=${width}:-2,pad=iw:ih+32:0:32:0x1c252e,` +
    `drawtext=fontfile=label.ttf:text=${label}:fontcolor=0xf3e5d6:fontsize=18:x=12:y=7${output}`;
}

async function run(out) {
  const comparison = buildComparison();
  const verification = verifyDrawnRelease(comparison);
  mkdirSync(out, { recursive: true });
  const temp = realpathSync(tmpdir());
  const scratch = realpathSync(mkdtempSync(join(temp, 'last-ember-drawn-')));
  assert.equal(dirname(scratch), temp);
  assert.match(basename(scratch), /^last-ember-drawn-[a-zA-Z0-9]+$/);
  const ffmpeg = (inputs, outputArgs, target) => command('ffmpeg', ['-v', 'error', '-nostdin', '-y',
    '-filter_complex_threads', '2', ...inputs.flatMap(input => ['-i', input]), ...outputArgs, target],
  { cwd: scratch });
  try {
    const font = [
      join(process.env.SystemRoot ?? 'C:/Windows', 'Fonts', 'arial.ttf'),
      '/System/Library/Fonts/Supplemental/Arial.ttf',
      '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    ].find(existsSync);
    assert.ok(font, 'A label font is required');
    copyFileSync(font, join(scratch, 'label.ttf'));
    const sources = comparison.scenes.map((_, index) => join(scratch, `master-${index}.mkv`));
    const parts = sources.map((_, index) => [[firstFrame, 96], [96, endFrame]].map(([start, end]) =>
      ({ start, end, file: join(scratch, `part-${index}-${start}.mkv`) })));
    const workers = await Promise.allSettled(parts.flatMap((chunks, index) => chunks.map(async ({ file, start, end }) => {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--raster', index, file, start, end]
        .map(String), { windowsHide: true, stdio: 'inherit' });
      const [code] = await once(child, 'close');
      assert.equal(code, 0, `Raster worker ${index}, frames ${start}–${end - 1} failed`);
    })));
    for (const result of workers) if (result.status === 'rejected') throw result.reason;
    for (const [index, chunks] of parts.entries()) {
      const list = join(scratch, `parts-${index}.txt`);
      writeFileSync(list, chunks.map(({ file, start, end }) =>
        `file '${basename(file)}'\nduration ${(end - start) / fps}\n`).join(''));
      command('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'concat', '-i', list, '-c', 'copy', sources[index]]);
    }
    const masterTimestamps = sources.map(source => JSON.parse(command('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-show_packets', '-show_entries', 'packet=pts_time',
      '-of', 'json', source,
    ], { encoding: 'utf8' })).packets.map(packet => Number(packet.pts_time)));
    assert.equal(masterTimestamps[0].length, endFrame - firstFrame);
    for (const stamps of masterTimestamps) assert.deepEqual(stamps, masterTimestamps[0]);
    for (const [index, stamp] of masterTimestamps[0].entries()) assert.ok(Math.abs(stamp - index / fps) <= 0.001);
    const media = {};
    for (const [name, inputs, labels] of [
      ['release-art', sources.slice(0, 2), ['Previous artwork', 'New drawings']],
      ['release-retime', sources.slice(1), ['Release 3.250 s', 'Release 3.875 s']],
    ]) {
      const filter = labels.map((label, index) => panel(`[${index}:v]`, masterWidth, label, `[p${index}]`))
        .concat('[p0][p1]hstack[out]').join(';');
      const filename = `${name}.mp4`;
      const target = join(out, filename);
      ffmpeg(inputs, ['-filter_complex', filter, '-map', '[out]', ...encode], target);
      media[filename] = probe(target, [1920, 572]);
    }
    const stripFrames = [69, 78, 84, 102];
    const strip = ['[0:v]split=4[a0][a1][a2][a3]', '[1:v]split=4[b0][b1][b2][b3]'];
    for (const [row, label] of [['a', 'Previous'], ['b', 'New']]) {
      for (const [column, frame] of stripFrames.entries()) {
        const time = (frame / fps).toFixed(3);
        const input = `[${row}${column}]trim=start_frame=${frame - firstFrame}:end_frame=${frame - firstFrame + 1},setpts=PTS-STARTPTS,`;
        strip.push(panel(input, 480, `${label} | ${time} s`, `[${row}p${column}]`));
      }
      strip.push(`[${row}p0][${row}p1][${row}p2][${row}p3]hstack=inputs=4[${row}row]`);
    }
    strip.push('[arow][brow]vstack[out]');
    const still = join(out, 'release-frames.png');
    ffmpeg(sources.slice(0, 2), ['-filter_complex', strip.join(';'), '-map', '[out]', '-frames:v', '1',
      '-c:v', 'png', '-pix_fmt', 'rgb24', '-threads', '1', '-update', '1'], still);
    const dimensions = command('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height', '-of', 'csv=p=0', still], { encoding: 'utf8' }).trim();
    assert.equal(dimensions, '1920,604');
    command('ffmpeg', ['-v', 'error', '-xerror', '-i', still, '-f', 'null', '-']);
    media['release-frames.png'] = { width: 1920, height: 604, sceneFrames: stripFrames };
    const frameWindow = { startSeconds: firstFrame / fps, endSecondsExclusive: endFrame / fps, fps,
      sameTimestampsInAllLosslessMasters: true };
    writeFileSync(join(out, 'verification.json'), JSON.stringify({ ...verification, frameWindow, media }, null, 2) + '\n');
    console.log(JSON.stringify({ out, media: Object.keys(media) }, null, 2));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const [output, variant, target, start, end] = process.argv.slice(2);
if (output === '--raster') {
  await rasterize(Number(variant), target, Number(start), Number(end));
} else {
  assert.ok(output, 'Usage: node preview.mjs OUTPUT_DIRECTORY');
  await run(resolve(output));
}
