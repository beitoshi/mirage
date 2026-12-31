import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

const ASSET_EXTS = new Set(['.mp3', '.ogg', '.wav', '.js', '.css', '.json', '.svg', '.png', '.ico', '.webmanifest']);

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  relPath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(PUBLIC_DIR, relPath);
  const reqExt = path.extname(relPath).toLowerCase();
  const isSampleReq = urlPath.startsWith('/samples/');
  const isExplicitAsset = isSampleReq || ASSET_EXTS.has(reqExt);

  const existsAsFile = filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && !fs.statSync(filePath).isDirectory();

  if (!existsAsFile) {
    if (isExplicitAsset) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = isSampleReq
    ? 'public, max-age=31536000, immutable'
    : (ext === '.html' ? 'no-cache' : 'public, max-age=3600');

  const stream = fs.createReadStream(filePath);
  stream.on('error', err => {
    console.error('Static read error:', err);
    if (!res.headersSent) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    } else {
      res.destroy();
    }
  });
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Cache-Control': cacheControl
  });
  stream.pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`MIRAGE Studio listening at http://localhost:${PORT}`);
});
