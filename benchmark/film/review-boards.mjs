import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPng } from '../../src/render.mjs';

const require = createRequire(new URL('../pilot/package.json', import.meta.url));
const { PNG } = require('pngjs');
const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(),'nsl-film-blind-'));
const order = randomInt(2) ? ['svg','nsl'] : ['nsl','svg'];
const localTimes = [0.8, 2.1, 3.5, 5.35];
const panelWidth = 272, panelHeight = 153, gap = 9;
const width = 4 * (panelWidth + gap) + gap;
const height = 68 + localTimes.length * (panelHeight + gap);

function frame(file, time) {
  const png = execFileSync('ffmpeg', ['-nostdin','-v','error','-ss',String(time),'-i',file,
    '-frames:v','1','-vf',`scale=${panelWidth}:${panelHeight}:flags=lanczos`, '-c:v','png',
    '-f','image2pipe','pipe:1'], { windowsHide:true, maxBuffer:2e6 });
  return PNG.sync.read(png);
}

mkdirSync(out,{recursive:true});
for (const [i, method] of order.entries()) {
  const label = i === 0 ? 'A' : 'B';
  const labels = Array.from({length:4}, (_, shot) =>
    `<text x="${gap + shot * (panelWidth + gap)}" y="58" fill="#CBD8E5" font-size="16" font-family="Arial">Shot ${shot + 1}</text>`);
  const board = PNG.sync.read(renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<rect width="${width}" height="${height}" fill="#101825"/>
<text x="${gap}" y="29" fill="#FFFFFF" font-size="22" font-family="Arial">Version ${label}</text>
${labels.join('')}</svg>`));
  const video = join(root,'media',method+'.mp4');
  copyFileSync(video,join(out,label+'.mp4'));
  for (const [row, time] of localTimes.entries()) {
    for (let shot = 0; shot < 4; shot++) {
      const sample = frame(video,6*shot + time);
      PNG.bitblt(sample,board,0,0,panelWidth,panelHeight,gap+shot*(panelWidth+gap),68+row*(panelHeight+gap));
    }
  }
  writeFileSync(join(out,label+'.png'),PNG.sync.write(board));
}
console.log(JSON.stringify({out, A:order[0], B:order[1]}));
