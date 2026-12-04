import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../../../src/project.mjs';

const destination = process.argv[2];
if (!destination) throw new Error('Provide a new destination directory.');

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const audit = JSON.parse(readFileSync(new URL('./audit.json', import.meta.url), 'utf8'));
const output = resolve(destination);
mkdirSync(output);

for (const run of audit) {
  const file = new URL(`./recorded/${run.model}/${run.arm}/still.mjs`, import.meta.url);
  if (hash(readFileSync(file)) !== run.files['still.mjs']) {
    throw new Error(`Frozen source digest mismatch for ${run.model}/${run.arm}.`);
  }
  const { makeProject } = await import(file.href);
  const scene = compileProject(makeProject());
  const frame = new Resvg(scene.svg(0)).render();
  if (frame.width !== 384 || frame.height !== 256) throw new Error(`Unexpected size for ${run.panel}.`);

  const png = frame.asPng();
  const filename = join(output, `${run.panel}.png`);
  writeFileSync(filename, png, { flag: 'wx' });
  const digest = hash(png);
  console.log(run.panel, digest, digest === run.canonicalSha256 ? 'original raster' : 'different raster');
}
