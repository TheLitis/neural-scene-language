import { randomBytes, randomInt } from 'node:crypto';
import {
  copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  clipFile, exactKeys, fileHash, labelOf, orderFor, pad, playerHtml, readJson, requireThat, token, version,
  viewerManifest, writeJson,
} from './common.mjs';
import { sanitizeClip } from './media.mjs';

const script = fileURLToPath(import.meta.url);
const template = readFileSync(new URL('./player.html', import.meta.url), 'utf8');

function within(root, filename) {
  const resolved = realpathSync(resolve(root, filename));
  const local = relative(root, resolved);
  requireThat(local && !isAbsolute(local) && !/^\.\.(?:[\\/]|$)/.test(local) &&
    statSync(resolved).isFile(), `Invalid asset file: ${filename}`);
  return resolved;
}

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function parseScene(root, entry) {
  requireThat(exactKeys(entry, ['id', 'title', 'cohort', 'model', 'control', 'prompt', 'format', 'legacy', 'arms']) &&
    token(entry.id) && token(entry.cohort) &&
    typeof entry.model === 'string' && /^[a-z0-9][a-z0-9.-]{0,79}$/.test(entry.model) &&
    typeof entry.control === 'string' && entry.control.trim() &&
    typeof entry.title === 'string' && entry.title.trim() &&
    typeof entry.prompt === 'string' && entry.prompt.trim() && entry.prompt.length <= 350,
  `Invalid scene record: ${entry?.id ?? 'unknown'}`);
  requireThat(!entry.prompt.toLowerCase().includes(entry.title.toLowerCase()) &&
    !/\b(?:nsl|javascript|svg|gpt|luna|astra|sol)\b/i.test(entry.prompt),
  `Scene prompt must omit the title and arm identity: ${entry.id}`);
  requireThat(exactKeys(entry.format, ['width', 'height', 'fps', 'duration']) &&
    Object.values(entry.format).every(value => Number.isSafeInteger(value) && value > 0),
  `Invalid format for ${entry.id}`);
  requireThat(exactKeys(entry.legacy, ['key', 'clips', 'fields', 'aliases']) &&
    typeof entry.legacy.key === 'string' && typeof entry.legacy.clips === 'string' &&
    entry.legacy.clips.split('{label}').length === 2 &&
    [null, 'arm', 'method'].includes(entry.legacy.fields) &&
    entry.legacy.aliases && typeof entry.legacy.aliases === 'object' && !Array.isArray(entry.legacy.aliases),
  `Invalid legacy media descriptor for ${entry.id}`);
  requireThat(Array.isArray(entry.arms) && entry.arms.length >= 2 && entry.arms.length <= 6 &&
    entry.arms.every(token) && new Set(entry.arms).size === entry.arms.length,
  `Invalid arms for ${entry.id}`);
  const { legacy, ...scene } = entry;
  const originalKey = readJson(within(root, legacy.key));
  const discovered = new Map();
  for (const [label, value] of Object.entries(originalKey)) {
    requireThat(/^[A-F]$/.test(label), 'Invalid original media label');
    const method = legacy.fields ? value[legacy.fields] : value;
    const arm = Object.hasOwn(legacy.aliases, method) ? legacy.aliases[method] : method;
    requireThat(token(arm), 'Invalid original media arm');
    if ((value.model && value.model !== entry.model) || !entry.arms.includes(arm)) continue;
    requireThat(!discovered.has(arm), `Ambiguous source for ${entry.id}/${arm}`);
    const video = legacy.clips.replace('{label}', label);
    discovered.set(arm, { video, absolute: within(root, video) });
  }
  const arms = scene.arms.map(arm => {
    requireThat(discovered.has(arm), `Missing ${entry.id}/${arm}`);
    return { arm, ...discovered.get(arm) };
  });
  return { ...scene, arms };
}

export function buildStudy(configFile, assets, output, viewers) {
  requireThat(Number.isSafeInteger(viewers) && viewers > 0 && viewers <= 48, 'Choose between 1 and 48 viewers');
  const config = readJson(configFile);
  requireThat(exactKeys(config, ['version', 'scenes']) && config.version === version &&
    Array.isArray(config.scenes) && config.scenes.length >= 2 && config.scenes.length <= 12,
  'Recipe must contain 2–12 scenes');
  const root = realpathSync(assets);
  const scenes = config.scenes.map(entry => parseScene(root, entry));
  requireThat(new Set(scenes.map(({ id }) => id)).size === scenes.length, 'Duplicate scene id');
  requireThat(new Set(scenes.flatMap(({ arms }) => arms.map(({ absolute }) => absolute))).size ===
    scenes.reduce((total, { arms }) => total + arms.length, 0), 'Duplicate source clip');

  mkdirSync(dirname(output), { recursive: true });
  const parent = realpathSync(dirname(output));
  const stage = mkdtempSync(join(parent, '.blind-study-'));
  try {
    const organizer = join(stage, 'organizer');
    const normalized = join(stage, 'normalized');
    mkdirSync(organizer);
    mkdirSync(normalized);
    const media = new Map();
    const originalHashes = new Set();
    const normalizedHashes = new Set();
    for (const { id, format, arms } of scenes) {
      for (const { arm, video, absolute } of arms) {
        const fromSha256 = fileHash(absolute);
        requireThat(!originalHashes.has(fromSha256), 'Duplicate input clip content');
        originalHashes.add(fromSha256);
        const file = join(normalized, `${id}-${arm}.mp4`);
        sanitizeClip(absolute, file, format);
        requireThat(fromSha256 === fileHash(absolute), 'Input clip changed while being packaged');
        const sha256 = fileHash(file);
        requireThat(!normalizedHashes.has(sha256), 'Duplicate remuxed clip content');
        normalizedHashes.add(sha256);
        media.set(`${id}/${arm}`, { file, sha256, fromSha256, video });
      }
    }

    const plan = shuffled(scenes);
    const starts = new Map(plan.map(scene => [scene.id, shuffled(scene.arms)]));
    const batch = randomBytes(16).toString('hex');
    const slots = Array.from({ length: viewers }, (_, index) => {
      const id = randomBytes(12).toString('hex');
      const dir = join(stage, 'viewers', `viewer-${pad(index)}`);
      mkdirSync(join(dir, 'clips'), { recursive: true });
      const slot = {
        id,
        folder: `viewer-${pad(index)}`,
        scenes: orderFor(plan, index).map((scene, sceneIndex) => {
          const number = pad(sceneIndex);
          const clips = orderFor(starts.get(scene.id), index).map(({ arm }, armIndex) => {
            const label = labelOf(armIndex);
            const { file, sha256, fromSha256, video } = media.get(`${scene.id}/${arm}`);
            copyFileSync(file, join(dir, clipFile(number, label)));
            return { label, arm, duration: scene.format.duration, sha256, fromSha256, video };
          });
          return { id: scene.id, number, prompt: scene.prompt, clips };
        }),
      };
      const manifest = viewerManifest(batch, slot);
      writeJson(join(dir, 'manifest.json'), manifest);
      writeFileSync(join(dir, 'index.html'), playerHtml(template, manifest), { flag: 'wx' });
      return slot;
    });

    writeJson(join(organizer, 'key.json'), {
      version,
      batch,
      recipeSha256: fileHash(configFile),
      scenes: scenes.map(({ arms, ...scene }) => ({ ...scene, arms: arms.map(({ arm }) => arm) })),
      slots,
    });
    const actual = realpathSync(normalized);
    requireThat(dirname(actual) === stage && basename(actual) === 'normalized', 'Media directory scope changed');
    rmSync(actual, { recursive: true });
    renameSync(stage, output);
  } finally {
    if (statSync(stage, { throwIfNoEntry: false })) {
      const actual = realpathSync(stage);
      requireThat(dirname(actual) === parent && basename(actual).startsWith('.blind-study-') &&
        actual === stage, 'Staging directory scope changed');
      rmSync(actual, { recursive: true });
    }
  }
}

if (resolve(process.argv[1] ?? '') === script) {
  const { values } = parseArgs({ options: {
    config: { type: 'string', default: fileURLToPath(new URL('./pilot.json', import.meta.url)) },
    assets: { type: 'string' }, output: { type: 'string' }, viewers: { type: 'string', default: '6' },
  } });
  requireThat(values.assets && values.output, 'Provide --assets and a new --output directory');
  const output = resolve(values.output);
  requireThat(!statSync(output, { throwIfNoEntry: false }), 'Output directory must be new');
  buildStudy(resolve(values.config), values.assets, output, Number(values.viewers));
  console.log(output);
}
