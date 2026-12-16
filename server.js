import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

const apiRoutes = {
  '/api/portfolio': () => import('./api/portfolio.js'),
  '/api/auth': () => import('./api/auth.js'),
  '/api/cms': () => import('./api/cms.js'),
  '/api/upload': () => import('./api/upload.js'),
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (apiRoutes[pathname]) {
    try {
      const mod = await apiRoutes[pathname]();
      return await mod.default(req, res);
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: false, error: err.message }));
      return;
    }
  }

  // Static file resolution mirroring Vercel cleanUrls
  const candidates = [];
  if (pathname === '/' || pathname === '') {
    candidates.push(path.join(PUBLIC_DIR, 'index.html'));
  } else {
    const cleanRel = pathname.replace(/^\/+/, '');
    const exact = path.join(PUBLIC_DIR, cleanRel);
    candidates.push(exact);
    candidates.push(path.join(exact, 'index.html'));
    candidates.push(`${exact}.html`);
  }

  for (const filePath of candidates) {
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(PUBLIC_DIR)) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      fs.createReadStream(resolved).pipe(res);
      return;
    }
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('404 Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Portfolio & CMS local server running at http://127.0.0.1:${PORT}`);
});
