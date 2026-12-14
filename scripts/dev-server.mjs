import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portArgumentIndex = process.argv.indexOf('--port');
const port = Number(portArgumentIndex >= 0 ? process.argv[portArgumentIndex + 1] : 4173) || 4173;
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const requested = decoded === '/' ? '/index.html' : decoded;
  const base = requested.startsWith('/data/') ? path.join(root, 'public') : root;
  const resolved = path.resolve(base, `.${requested}`);
  return resolved.startsWith(base) ? resolved : null;
}

const server = http.createServer((request, response) => {
  const filePath = safePath(request.url ?? '/');
  if (!filePath) { response.writeHead(403); response.end('Forbidden'); return; }
  fs.stat(filePath, (error, stats) => {
    const fallback = path.join(root, 'index.html');
    const target = !error && stats.isFile() ? filePath : fallback;
    fs.readFile(target, (readError, content) => {
      if (readError) { response.writeHead(404); response.end('Not found'); return; }
      response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(target)] ?? 'application/octet-stream' });
      response.end(content);
    });
  });
});

server.listen(port, () => console.log(`Bus Flow is running at http://localhost:${port}`));
