import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const forbidden = /\.(?:ts|tsx|mts|cts|d\.ts)$/i;
const excluded = new Set(['.git', 'node_modules', 'dist', 'build', 'android/.gradle']);
const violations = [];
async function walk(dir) {
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (excluded.has(entry.name)) continue;
    if (entry.isDirectory()) await walk(path);
    else if (forbidden.test(entry.name) || entry.name === 'tsconfig.json') violations.push(path);
    else if (entry.name.endsWith('.svelte')) {
      const source = await readFile(path, 'utf8');
      if (/<script\b[^>]*\blang\s*=\s*["']ts["']/i.test(source)) violations.push(path + ' (TypeScript Svelte script)');
    }
  }
}
await walk('.');
if (violations.length) {
  console.error('TypeScript policy failed:\n' + violations.join('\n'));
  process.exit(1);
}
console.log('TypeScript policy passed: 0 forbidden authored files or script attributes.');