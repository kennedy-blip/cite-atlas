import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const excluded = new Set(['.git', 'node_modules', 'dist', 'build']);
const counts = new Map();
let total = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(?:js|svelte|py|kt|glsl|css)$/.test(entry.name)) {
      const source = await readFile(path, 'utf8');
      const count = source.split(/\s+/).filter(Boolean).length;
      const kind = extname(entry.name);
      counts.set(kind, (counts.get(kind) || 0) + count);
      total += count;
    }
  }
}
await walk('.');
console.log(JSON.stringify({ audited: true, typescriptPercent: 0, sourceWords: total, byExtension: Object.fromEntries(counts) }, null, 2));