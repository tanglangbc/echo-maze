// Dev server for the game: serves game/ on http://localhost:8080.
//   node serve.ts   (Node 22+ strips the types; no build step.)
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'game');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  let path = join(ROOT, url === '/' ? 'index.html' : url);
  if (!path.startsWith(ROOT)) {
    res.writeHead(403);
    res.end();
    return;
  }
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
});

const port = Number(process.env.PORT || 8080);
server.listen(port, () => console.log(`ECHO MAZE at http://localhost:${port}`));
