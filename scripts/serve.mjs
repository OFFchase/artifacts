#!/usr/bin/env node
// Static file server for previewing the site locally: node scripts/serve.mjs [port]
// The gallery fetches artifacts.json and the artifacts' files, so it needs http://, not file://.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './build-manifest.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const send = (code, body, headers = {}) => res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', ...headers }).end(body);
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return send(400, 'Bad request');
    }
    let file = path.join(ROOT, pathname);
    if ((file !== ROOT && !file.startsWith(ROOT + path.sep)) || pathname.split('/').some(p => p.startsWith('.'))) {
      return send(404, 'Not found');
    }
    try {
      let info = await stat(file);
      if (info.isDirectory()) {
        if (!pathname.endsWith('/')) return send(301, '', { Location: new URL(req.url, 'http://localhost').pathname + '/' });
        file = path.join(file, 'index.html');
        info = await stat(file);
      }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': info.size,
        'Cache-Control': 'no-store'
      });
      createReadStream(file).pipe(res);
    } catch {
      send(404, 'Not found');
    }
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(Number(process.argv[2]) || 8000);
  console.log(`Serving ${ROOT} at http://localhost:${server.address().port}/`);
}
