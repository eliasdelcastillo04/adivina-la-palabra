/**
 * Static integrity check for the deployed build (runs in CI and locally).
 * Validates: JSON/wordlists parse, every JS bundle parses, and every local
 * asset referenced from index.html / the web manifest exists on disk.
 * Asset URLs are absolute /adivina-la-palabra/... (GitHub Pages project
 * base); the prefix is stripped before checking the filesystem.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const BASE_PREFIX = '/adivina-la-palabra/';
const failures = [];

function check(label, fn) {
  try {
    fn();
  } catch (err) {
    failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function walk(dir, exts, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

// 1. JSON + webmanifest must parse.
for (const file of walk(ROOT, ['.json', '.webmanifest'])) {
  if (file.includes('node_modules')) continue;
  check(file, () => JSON.parse(readFileSync(file, 'utf8')));
}

// 2. Every JS bundle (incl. the service worker) must parse. Skips .map.
for (const file of walk(ROOT, ['.js'])) {
  if (file.includes('node_modules')) continue;
  check(file, () => {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  });
}

// 3. Local references from index.html + manifest icons must exist.
function toDiskPath(ref) {
  const clean = ref.split('?')[0].split('#')[0];
  if (!clean || /^(https?:)?\/\//.test(clean) || clean.startsWith('data:')) return null;
  return clean.startsWith(BASE_PREFIX) ? clean.slice(BASE_PREFIX.length) : clean.replace(/^\//, '');
}

const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
check('index.html <title>', () => {
  if (!/<title>[^<]+<\/title>/.test(indexHtml)) throw new Error('missing <title>');
});
for (const [, ref] of indexHtml.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const rel = toDiskPath(ref);
  if (rel && !existsSync(join(ROOT, rel))) failures.push(`index.html refs missing file: ${ref}`);
}

const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
for (const icon of manifest.icons ?? []) {
  const rel = toDiskPath(icon.src ?? '');
  if (rel && !existsSync(join(ROOT, rel))) failures.push(`manifest icon missing: ${icon.src}`);
}

if (failures.length > 0) {
  console.error(`ci-check FAILED (${failures.length}):`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('ci-check OK: JSON, JS syntax, asset references and manifest icons verified.');
