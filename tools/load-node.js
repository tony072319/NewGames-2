import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadContent } from '../src/platform/loader.js';

export function loadContentNode(dir = 'content') {
  return loadContent(async (rel) => JSON.parse(await readFile(path.join(dir, rel), 'utf8')));
}
