import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPng } from '../../src/render.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const media = join(root, 'media');
const duration = 24;
const sampleRate = 48_000;

function soundscape() {
  const count = duration * sampleRate;
  const wav = Buffer.alloc(44 + count * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 4, 40);
  let seed = 193131, wind = 0, slowWind = 0;
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2 ** 31 - 1;
    wind = 0.94 * wind + 0.06 * noise;
    slowWind = 0.9996 * slowWind + 0.0004 * noise;
    const interior = Math.max(0, Math.min(1, (t - 11.6) / 0.8));
    const pressure = 0.35 + interior * 0.45 + Math.max(0, t - 19) * 0.035;
    const distance = 0.58 - 0.4 * interior;
    const ground = Math.sin(2 * Math.PI * 43.5 * t + 0.9 * Math.sin(t * 0.37)) * 0.055
      + Math.sin(2 * Math.PI * 65.2 * t) * 0.021
      + Math.sin(2 * Math.PI * 44.12 * t) * 0.023;
    const air = (wind * 0.08 + slowWind * 0.55) * distance * (0.6 + 0.4 * Math.sin(t * 0.43) ** 2);
    const tread = t >= 6.7 && t <= 11.6
      ? Math.exp(-14 * ((t - 6.7) % 0.87)) * (0.042 * Math.sin(2 * Math.PI * 53 * t) + 0.035 * wind)
      : 0;
    const rattle = interior * (0.5 + 0.5 * Math.sin(t * 2.8)) ** 14
      * (Math.sin(t * 2 * Math.PI * 143) + 0.4 * Math.sin(t * 2 * Math.PI * 291)) * 0.019;
    const end = Math.max(0, (t - 18.1) / 5.9);
    const pulse = end * Math.exp(-12 * ((t - 18.1 + 10) % 0.58)) * Math.sin(2 * Math.PI * 49 * t) * 0.06;
    const envelope = Math.min(1, t * 7) * Math.min(1, (duration - t) * 220);
    const center = (ground * pressure + air + tread + rattle + pulse) * envelope;
    const side = (0.014 * wind * Math.sin(t * 0.6) + 0.008 * Math.sin(t * 2 * Math.PI * 82.4)) * envelope;
    wav.writeInt16LE(Math.round((center + side) * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round((center - side) * 32767), 46 + i * 4);
  }
  return wav;
}

function run(tool, args) {
  return execFileSync(tool, args, {encoding:'utf8', windowsHide:true});
}
function ffmpeg(args) { run('ffmpeg', ['-nostdin','-v','error','-y',...args]); }

function verify(file, width, height) {
  const result = JSON.parse(run('ffprobe', ['-v','error','-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,nb_frames,duration,sample_rate,channels','-of','json',file]));
  const video = result.streams.find(stream => stream.codec_type === 'video');
  const audio = result.streams.find(stream => stream.codec_type === 'audio');
  if (!video || video.width !== width || video.height !== height || video.avg_frame_rate !== '24/1' ||
      Number(video.nb_frames) !== 576 || Number(video.duration) !== duration || !audio || audio.channels !== 2 ||
      Number(audio.duration) !== duration || Number(audio.sample_rate) !== sampleRate) {
    throw new Error('Unexpected final encoding: ' + JSON.stringify(result));
  }
}

const stage = mkdtempSync(join(tmpdir(), 'nsl-film-finish-'));
try {
  const wav = join(stage,'common.wav');
  writeFileSync(wav, soundscape());
  for (const method of ['svg','nsl']) {
    const input = join(media,method + '-silent.mp4');
    if (!existsSync(input)) throw new Error('Render both methods first');
    const file = join(media,method + '.mp4');
    ffmpeg(['-i',input,'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy',
      '-c:a','aac','-b:a','160k','-movflags','+faststart',file]);
    verify(file,960,540);
  }
  const header = join(stage,'compare.png');
  writeFileSync(header,renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="48">
<rect width="1920" height="48" fill="#141C28"/>
<text x="20" y="32" fill="#FFFFFF" font-size="24" font-family="Arial">SVG + JavaScript</text>
<text x="980" y="32" fill="#FFFFFF" font-size="24" font-family="Arial">NSL</text>
</svg>`));
  const comparison = join(media,'comparison.mp4');
  ffmpeg(['-i',join(media,'svg.mp4'),'-i',join(media,'nsl.mp4'),'-loop','1','-framerate','24','-i',header,
    '-filter_complex','[0:v][1:v]hstack=inputs=2[panels];[2:v][panels]vstack=inputs=2[out]',
    '-map','[out]','-map','0:a:0','-t',String(duration),'-c:v','libx264','-preset','medium','-crf','17',
    '-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',comparison]);
  verify(comparison,1920,588);
  ffmpeg(['-ss','12','-t','6','-i',comparison,'-filter_complex',
    '[0:v]fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=sierra2_4a',
    '-loop','0',join(media,'depot-preview.gif')]);
  console.log('Verified SVG, NSL and comparison, 24 seconds each');
} finally { rmSync(stage, {recursive:true,force:true}); }
