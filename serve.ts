// Hearth & Ledger — local preview server (Node 22, standard library only).
// Serves app/ on http://localhost:8080 (`--port <n>` for another port).
// Static files only; requests are kept inside app/ (no path traversal),
// unknown paths fall back to index.html so hash routes load directly.

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./app', import.meta.url)));

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const requested = portIndex === -1 ? 8080 : Number(args[portIndex + 1]);
const port = Number.isInteger(requested) && requested > 0 && requested < 65536 ? requested : 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const cleaned = normalize(join(sep, decoded)).replace(/^\/+/, '');
  return join(root, cleaned);
}

createServer((request, response) => {
  try {
    let file = safePath(request.url || '/');
    let stat = null;
    try {
      stat = statSync(file);
    } catch (e) {
      stat = null;
    }
    if (stat && stat.isDirectory()) file = join(file, 'index.html');
    try {
      stat = statSync(file);
    } catch (e) {
      file = join(root, 'index.html');
      stat = statSync(file);
    }
    if (!file.startsWith(root) || !stat.isFile()) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('not found');
      return;
    }
    const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  } catch (e) {
    response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('server error');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`app/ is on http://localhost:${port}`);
});
