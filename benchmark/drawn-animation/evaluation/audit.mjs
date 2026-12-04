import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clipFile, exactKeys, fileHash, labelOf, pad, playerHtml, readJson, requireThat, token, version, viewerManifest,
} from './common.mjs';

const hex = (value, size) => typeof value === 'string' && value.length === size && /^[\da-f]+$/.test(value);
const digest = value => hex(value, 64);
const template = readFileSync(new URL('./player.html', import.meta.url), 'utf8');

export function loadKey(filename) {
  const key = readJson(filename);
  requireThat(exactKeys(key, ['version', 'batch', 'recipeSha256', 'scenes', 'slots']) && key.version === version &&
    hex(key.batch, 32) && digest(key.recipeSha256) && Array.isArray(key.scenes) && key.scenes.length >= 2 &&
    Array.isArray(key.slots) && key.slots.length > 0, 'Invalid organizer key');
  const scenes = new Map(key.scenes.map(scene => [scene.id, scene]));
  requireThat(scenes.size === key.scenes.length && key.scenes.every(({ id, arms }) =>
    token(id) && Array.isArray(arms) && arms.length >= 2 && arms.every(token) && new Set(arms).size === arms.length),
  'Invalid scene identifiers in organizer key');
  requireThat(new Set(key.slots.map(({ id }) => id)).size === key.slots.length, 'Duplicate ballot id');
  const media = new Map();
  for (const [index, slot] of key.slots.entries()) {
    requireThat(exactKeys(slot, ['id', 'folder', 'scenes']) && hex(slot.id, 24) && slot.folder === `viewer-${pad(index)}` &&
      Array.isArray(slot.scenes) && slot.scenes.length === scenes.size &&
      new Set(slot.scenes.map(({ id }) => id)).size === scenes.size, 'Invalid ballot assignment');
    for (const [sceneIndex, view] of slot.scenes.entries()) {
      const scene = scenes.get(view.id);
      requireThat(scene && exactKeys(view, ['id', 'number', 'prompt', 'clips']) && view.number === pad(sceneIndex) &&
        view.prompt === scene.prompt && Array.isArray(view.clips) && view.clips.length === scene.arms.length &&
        new Set(view.clips.map(({ arm }) => arm)).size === scene.arms.length, 'Invalid viewer scene');
      for (const [clipIndex, clip] of view.clips.entries()) {
        requireThat(exactKeys(clip, ['label', 'arm', 'duration', 'sha256', 'fromSha256', 'video']) &&
          clip.label === labelOf(clipIndex) && scene.arms.includes(clip.arm) &&
          clip.duration === scene.format.duration && digest(clip.sha256) && digest(clip.fromSha256),
        'Invalid viewer clip assignment');
        const name = `${view.id}/${clip.arm}`;
        const hash = `${clip.sha256}/${clip.fromSha256}`;
        requireThat(!media.has(name) || media.get(name) === hash, 'Clip assignments disagree on media');
        media.set(name, hash);
      }
    }
  }
  return key;
}

function expectEntries(dir, files, directories = []) {
  requireThat(lstatSync(dir).isDirectory(), 'Expected a real directory');
  const types = new Map([...files.map(name => [name, 'file']), ...directories.map(name => [name, 'directory'])]);
  const actual = readdirSync(dir, { withFileTypes: true });
  requireThat(actual.length === types.size && actual.every(entry =>
    entry.isFile() && types.get(entry.name) === 'file' || entry.isDirectory() && types.get(entry.name) === 'directory'),
  `Unexpected files or links in ${dir}`);
}

export function auditStudy(root) {
  const key = loadKey(join(root, 'organizer', 'key.json'));
  const viewers = join(root, 'viewers');
  expectEntries(root, [], ['organizer', 'viewers']);
  expectEntries(viewers, [], key.slots.map(({ folder }) => folder));
  const scenePositions = new Map(key.scenes.map(({ id }) => [id, Array(key.scenes.length).fill(0)]));
  const armPositions = new Map(key.scenes.flatMap(({ id, arms }) =>
    arms.map(arm => [`${id}/${arm}`, Array(arms.length).fill(0)])));
  let clipCount = 0;
  for (const slot of key.slots) {
    const dir = join(viewers, slot.folder);
    const manifest = viewerManifest(key.batch, slot);
    expectEntries(dir, ['index.html', 'manifest.json'], ['clips']);
    const files = slot.scenes.flatMap(({ number, clips }) => clips.map(({ label, sha256 }) =>
      [clipFile(number, label), sha256]));
    expectEntries(join(dir, 'clips'), files.map(([name]) => name.slice('clips/'.length)));
    const expectedJson = JSON.stringify(manifest, null, 2) + '\n';
    requireThat(readFileSync(join(dir, 'manifest.json'), 'utf8') === expectedJson &&
      readFileSync(join(dir, 'index.html'), 'utf8') === playerHtml(template, manifest), 'Viewer manifest or player differs');
    for (const [name, sha256] of files) {
      requireThat(fileHash(join(dir, name)) === sha256, 'Viewer clip differs from frozen package');
      clipCount++;
    }
    for (const [position, scene] of slot.scenes.entries()) {
      scenePositions.get(scene.id)[position]++;
      for (const [clipPosition, { arm }] of scene.clips.entries()) {
        armPositions.get(`${scene.id}/${arm}`)[clipPosition]++;
      }
    }
  }
  const positions = [...scenePositions.values(), ...armPositions.values()];
  requireThat(positions.every(counts => Math.max(...counts) - Math.min(...counts) <= 1),
    'Scene or clip positions are unbalanced');
  return {
    viewerPackages: key.slots.length, scenes: key.scenes.length, distinctClips: armPositions.size,
    clipCopies: clipCount, balancedPositions: true,
  };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  requireThat(process.argv.length === 3, 'Usage: node audit.mjs <built-package-directory>');
  console.log(JSON.stringify(auditStudy(resolve(process.argv[2])), null, 2));
}
