#!/usr/bin/env node

/**
 * Copio Documents Static Site Assembler for Cloudflare Pages (CPO-9)
 *
 * Produces a clean static publish directory in dist/site/ containing only
 * runtime site assets, vendored @copio/sdk files, and Cloudflare Pages
 * _headers — excluding node_modules/, .git/, tests, and repo docs.
 */

import { cp, mkdir, rm, stat } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const defaultOutputDir = path.join(rootDir, 'dist', 'site');

const ROOT_FILES = [
  'index.html',
  'manifest.webmanifest',
  'favicon.ico',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'copio.svg',
  'book.svg',
  'sw.js',
  'files-to-cache.json',
  '_headers',
];

const STATIC_DIRS = [
  '.well-known',
  'assets',
  'css',
  'fonts',
  'js',
  'vendor',
];

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

export async function buildSite({ outputDir = defaultOutputDir } = {}) {
  const vendorEntry = path.join(rootDir, 'vendor', 'copio-sdk', 'cdn.js');
  if (!(await exists(vendorEntry))) {
    throw new Error(
      'vendor/copio-sdk/cdn.js not found — run "npm run postinstall" before "node scripts/build-site.mjs".',
    );
  }

  await rm(outputDir, { recursive: true, force: true });
  await mkdir(outputDir, { recursive: true });

  for (const file of ROOT_FILES) {
    const src = path.join(rootDir, file);
    if (await exists(src)) {
      await cp(src, path.join(outputDir, file));
    }
  }

  for (const dir of STATIC_DIRS) {
    const src = path.join(rootDir, dir);
    if (await exists(src)) {
      await cp(src, path.join(outputDir, dir), { recursive: true });
    }
  }

  return { outputDir };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  buildSite()
    .then((res) => {
      console.log(`🌐 Assembled Copio Documents static site -> ${path.relative(rootDir, res.outputDir)}`);
    })
    .catch((err) => {
      console.error('❌ Site build failed:', err.message || err);
      process.exit(1);
    });
}
