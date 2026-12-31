import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const lintOnly = process.argv.includes('--lint-only');

// Validate JS syntax for all browser ES modules + server entry
const jsDir = path.join(rootDir, 'js');
const jsFiles = fs.existsSync(jsDir)
  ? fs.readdirSync(jsDir).filter((f) => f.endsWith('.js')).map((f) => path.join(jsDir, f))
  : [];

const checkFiles = [path.join(rootDir, 'server.mjs'), ...jsFiles];
for (const file of checkFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

if (lintOnly) {
  console.log(`Lint OK: ${checkFiles.length} files checked.`);
  process.exit(0);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const item of [
  'index.html',
  'favicon.ico',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'favicon-192x192.png',
  'apple-touch-icon.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
  'manifest.webmanifest',
  'sw.js',
  'robots.txt',
  'sitemap.xml',
  'css',
  'js',
  'supabase',
  'README_SUPABASE_GITHUB.md',
  '.nojekyll',
]) {
  const src = path.join(rootDir, item);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(distDir, item), { recursive: true, force: true });
  }
}

console.log(`Build OK: copied static portal (${checkFiles.length} JS modules verified) to dist/`);
