import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

export const version = 1;
export const minimumCoverage = 0.95;
export const criteria = Object.freeze({
  story: 'Story and action clarity',
  acting: 'Acting and weight',
  motion: 'Motion and timing',
  staging: 'Staging and composition',
  art: 'Drawing and lighting',
});

export const sha256 = content => createHash('sha256').update(content).digest('hex');
export const fileHash = filename => sha256(readFileSync(filename));
export const readJson = filename => JSON.parse(readFileSync(filename, 'utf8'));
export const writeJson = (filename, value) =>
  writeFileSync(filename, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
export const token = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(value);
export const labelOf = index => String.fromCharCode(65 + index);
export const pad = index => String(index + 1).padStart(2, '0');
export const clipFile = (number, label) => `clips/${number}-${label.toLowerCase()}.mp4`;

export function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

export function exactKeys(record, keys) {
  return record && typeof record === 'object' && !Array.isArray(record) &&
    Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key));
}

// Williams sequences balance position within n assignments and neighbors within
// n assignments for even n, or within 2n assignments for odd n.
export function orderFor(items, index) {
  const size = items.length;
  const order = Array.from({ length: size }, (_, position) => {
    const offset = position % 2 ? (position + 1) / 2 : -(position / 2);
    return items[(offset + index % size + size) % size];
  });
  if (size % 2 && Math.floor(index / size) % 2) order.reverse();
  return order;
}

export function viewerManifest(batch, slot) {
  return {
    version,
    batch,
    ballot: slot.id,
    minimumCoverage,
    criteria,
    scenes: slot.scenes.map(({ number, prompt, clips }) => ({
      number, prompt,
      clips: clips.map(({ label, duration }) => ({ label, duration, file: clipFile(number, label) })),
    })),
  };
}

export function playerHtml(template, manifest) {
  return template.replace('<!--DATA-->', JSON.stringify(manifest).replaceAll('<', '\\u003c'));
}
