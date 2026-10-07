#!/usr/bin/env node
// Writes artifacts.json, the list the gallery reads.
//
// Every top-level folder is an artifact, except dot-folders and the ones in
// NOT_ARTIFACTS. For each one the README's first heading and paragraph give the
// title and summary, index.html (or the first other page) is what opens, and a
// preview.{png,jpg,webp,...} becomes the card image. The output only changes when
// the artifacts do, so it is safe to commit; the Pages workflow rebuilds it anyway.
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOT_ARTIFACTS = new Set(['site', 'scripts', 'node_modules']);
export const PREVIEW = /^preview\.(png|jpe?g|webp|avif|gif|svg)$/i;

const KINDS = [
  ['html', /\.html?$/i],
  ['markdown', /\.(md|markdown)$/i],
  ['json', /\.(json|geojson)$/i],
  ['image', /\.(png|jpe?g|gif|webp|avif|svg)$/i],
  ['text', /\.(txt|csv|tsv|js|mjs|ts|css|xml|ya?ml|toml|py|sh|scad)$/i]
];
const kindOf = name => (KINDS.find(([, re]) => re.test(name)) || ['file'])[0];

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/* GitHub URL of the repo, for "Source" links. Credentials in the remote URL are dropped. */
function repository() {
  const env = process.env.GITHUB_REPOSITORY;
  let url = env ? `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${env}` : git(['remote', 'get-url', 'origin']);
  url = url.replace(/^git@github\.com:/, 'https://github.com/').replace(/\/\/[^/@]+@/, '//').replace(/\.git$/, '').replace(/\/$/, '');
  return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(url) ? url : null;
}

/* Markdown inline syntax to plain text, enough for a title or a card summary. */
function plain(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/(^|[\s(])_{1,2}([^_]+?)_{1,2}(?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Title from the first "# " heading, summary from the first plain paragraph after it. */
function readmeInfo(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  let title = '';
  let i = lines.findIndex(l => /^#\s+\S/.test(l));
  if (i >= 0) title = lines[i++].replace(/^#\s+/, '').replace(/\s+#+\s*$/, '');
  else i = 0;
  const para = [];
  for (; i < lines.length; i++) {
    const l = lines[i].trim();
    const block = !l || /^(#|[-*+]\s|\d+[.)]\s|\||```|~~~|>|<|!\[)/.test(l);
    if (block && para.length) break;
    if (!block) para.push(l);
  }
  return { title: plain(title), summary: plain(para.join(' ')) };
}

function decodeEntities(s) {
  return s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[e]);
}

function htmlInfo(html) {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const meta = /<meta\s[^>]*name=["']description["'][^>]*>/i.exec(html);
  const content = meta && /content=["']([^"']*)["']/i.exec(meta[0]);
  return {
    title: title ? decodeEntities(title[1].replace(/\s+/g, ' ').trim()) : '',
    summary: content ? decodeEntities(content[1].trim()) : ''
  };
}

const humanize = slug => slug.replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase());

async function readArtifact(slug) {
  const dir = path.join(ROOT, slug);
  const entries = await readdir(dir, { withFileTypes: true });
  const names = entries.filter(e => e.isFile() && !e.name.startsWith('.')).map(e => e.name).sort();
  if (!names.length) return null;

  const preview = names.find(n => PREVIEW.test(n)) || null;
  const shown = names.filter(n => n !== preview);
  const pages = shown.filter(n => kindOf(n) === 'html');
  const readme = shown.find(n => /^readme\.(md|markdown)$/i.test(n));
  const entry = pages.find(n => n.toLowerCase() === 'index.html') || pages[0] || readme || shown[0];
  if (!entry) return null;

  const fromReadme = readme ? readmeInfo(await readFile(path.join(dir, readme), 'utf8')) : { title: '', summary: '' };
  const fromPage = kindOf(entry) === 'html' ? htmlInfo(await readFile(path.join(dir, entry), 'utf8')) : { title: '', summary: '' };

  /* entry first, then the README, then the rest */
  const rank = n => (n === entry ? 0 : n === readme ? 1 : 2);
  const files = await Promise.all(
    shown
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
      .map(async name => ({ name, kind: kindOf(name), size: (await stat(path.join(dir, name))).size }))
  );

  /* last commit touching the folder, ignoring preview changes; mtime for untracked work */
  let updated = git(['log', '-1', '--format=%cI', '--', slug, `:(exclude)${slug}/preview.*`]);
  if (!updated) {
    const times = await Promise.all(shown.map(async n => (await stat(path.join(dir, n))).mtimeMs));
    updated = new Date(Math.max(...times)).toISOString();
  }

  return {
    slug,
    title: fromReadme.title || fromPage.title || humanize(slug),
    summary: fromReadme.summary || fromPage.summary,
    entry,
    preview,
    updated,
    files
  };
}

export async function collect() {
  const top = await readdir(ROOT, { withFileTypes: true });
  const slugs = top
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_') && !NOT_ARTIFACTS.has(e.name))
    .map(e => e.name);
  const artifacts = (await Promise.all(slugs.map(readArtifact))).filter(Boolean);
  artifacts.sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated) || a.title.localeCompare(b.title));
  return { repository: repository(), artifacts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = await collect();
  await writeFile(path.join(ROOT, 'artifacts.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`artifacts.json: ${manifest.artifacts.length} artifact(s)`);
  for (const a of manifest.artifacts) console.log(`  ${a.slug}  →  ${a.entry}${a.preview ? '' : '  (no preview image)'}`);
}
