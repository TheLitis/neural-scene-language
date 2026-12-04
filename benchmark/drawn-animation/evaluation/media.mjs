import { execFileSync } from 'node:child_process';
import { requireThat } from './common.mjs';

function command(program, args) {
  try {
    return execFileSync(program, args, { windowsHide: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  } catch (error) {
    throw new Error(`${program} failed: ${error.stderr?.trim() || error.message}`, { cause: error });
  }
}

function probe(filename, format) {
  const { streams, chapters, format: container } = JSON.parse(command('ffprobe', [
    '-v', 'error', '-show_streams', '-show_format', '-show_chapters', '-of', 'json', filename,
  ]));
  const [stream] = streams;
  const { width, height, fps, duration } = format;
  requireThat(streams.length === 1 && stream.codec_type === 'video' && stream.codec_name === 'h264' &&
    stream.pix_fmt === 'yuv420p' && stream.width === width && stream.height === height &&
    stream.avg_frame_rate === `${fps}/1` && stream.r_frame_rate === `${fps}/1` &&
    Number(stream.start_time) === 0 && Number(stream.duration) === duration &&
    Number(stream.nb_frames) === fps * duration, `Unexpected clip format: ${filename}`);
  return { stream, container, chapters };
}

function decodedFrames(filename, format) {
  const raw = command('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', filename,
    '-map', '0:v:0', '-c:v', 'rawvideo', '-pix_fmt', 'yuv420p', '-threads', '1',
    '-fps_mode', 'passthrough', '-f', 'framemd5', '-']);
  const rows = raw.trim().split(/\r?\n/).filter(line => !line.startsWith('#')).map(line => line.split(/\s*,\s*/));
  requireThat(raw.includes(`#tb 0: 1/${format.fps}`) && rows.length === format.fps * format.duration &&
    rows.every((row, index) => Number(row[2]) === index && Number(row[3]) === 1),
  `Unexpected decoded timeline: ${filename}`);
  return rows.map(row => row.slice(2).join(',')).join('\n');
}

export function sanitizeClip(from, to, format) {
  const original = probe(from, format).stream;
  command('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', from, '-map', '0:v:0',
    '-map_metadata', '-1', '-map_metadata:s:v', '-1', '-map_chapters', '-1', '-an', '-sn', '-dn',
    '-c:v', 'copy', '-bsf:v', 'filter_units=remove_types=6',
    '-metadata:s:v', 'handler_name=Video', '-movflags', '+faststart', to]);
  const { stream, container, chapters } = probe(to, format);
  const allowedContainer = { major_brand: 'isom', minor_version: '512', compatible_brands: 'isomiso2avc1mp41' };
  const allowedStream = { handler_name: 'Video', language: 'und', vendor_id: '[0][0][0][0]' };
  requireThat(chapters.length === 0 &&
    Object.entries(container.tags ?? {}).every(([name, value]) => value === allowedContainer[name] ||
      (name === 'encoder' && /^Lavf[\d.]+$/.test(value))) &&
    Object.entries(stream.tags ?? {}).every(([name, value]) => value === allowedStream[name]),
  `Unexpected metadata in packaged clip: ${to}`);
  for (const field of ['color_range', 'color_space', 'color_transfer', 'color_primaries', 'sample_aspect_ratio']) {
    requireThat(original[field] === stream[field], `Remux changed ${field}: ${to}`);
  }
  requireThat(decodedFrames(from, format) === decodedFrames(to, format),
    `Remux changed decoded frames or timing: ${to}`);
}
