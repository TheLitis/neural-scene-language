import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const hash = data => createHash('sha256').update(data).digest('hex');
export const fileHash = path => hash(readFileSync(path));

export function artifactTree(root, relative = '') {
  const files = [];
  const entries = readdirSync(join(root, relative), { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1)) {
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...artifactTree(root, path));
    } else if (entry.isFile()) {
      const contents = readFileSync(join(root, path));
      files.push({ path, bytes: contents.length, sha256: hash(contents) });
    } else {
      throw new Error(`Unexpected artifact type: ${path}`);
    }
  }
  return files;
}
