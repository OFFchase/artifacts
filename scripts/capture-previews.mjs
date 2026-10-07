#!/usr/bin/env node
// Screenshots each artifact's page into <folder>/preview.jpg for its gallery card.
//
//   npm run previews                  folders with an HTML page and no preview yet
//   npm run previews -- some-folder   just these folders
//   npm run previews -- --force       also replace existing preview.jpg files
//
// Needs `npm install` and a Chromium for Playwright (`npx playwright install chromium`).
// A hand-made preview in another format (preview.png, .webp, ...) is never overwritten.
import path from 'node:path';
import { chromium } from 'playwright';
import { collect, ROOT } from './build-manifest.mjs';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter(a => !a.startsWith('--'));
const SETTLE_MS = 2500; /* time for WebGL scenes and web fonts to draw after the network goes quiet */

const { artifacts } = await collect();
const unknown = only.filter(slug => !artifacts.some(a => a.slug === slug));
if (unknown.length) {
  console.error(`Not an artifact folder: ${unknown.join(', ')}`);
  process.exit(1);
}

const todo = artifacts.filter(a => {
  if (only.length && !only.includes(a.slug)) return false;
  if (!/\.html?$/i.test(a.entry)) return console.log(`skip ${a.slug}: no HTML page to capture`), false;
  if (a.preview && !/^preview\.jpe?g$/i.test(a.preview)) return console.log(`skip ${a.slug}: keeps its own ${a.preview}`), false;
  if (a.preview && !force) return console.log(`skip ${a.slug}: already has ${a.preview} (use --force to replace)`), false;
  return true;
});

if (todo.length) {
  const server = await serve(0);
  const { port } = server.address();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
    for (const a of todo) {
      const url = `http://127.0.0.1:${port}/${encodeURIComponent(a.slug)}/${encodeURIComponent(a.entry)}`;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(SETTLE_MS);
      const file = path.join(ROOT, a.slug, a.preview || 'preview.jpg');
      await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
      console.log(`wrote ${path.relative(ROOT, file)}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('Run `npm run build` to add the new previews to artifacts.json.');
}
