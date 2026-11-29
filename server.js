// Minimal static file server for the built Vite app (runs on Bun).
// Serves files from ./dist and falls back to index.html for client-side routes.
import { join, normalize } from 'node:path';

const distDir = join(import.meta.dir, 'dist');
const indexFile = join(distDir, 'index.html');
const port = Number(process.env.PORT) || 3000;

Bun.serve({
  port,
  async fetch(req) {
    const { pathname } = new URL(req.url);

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(pathname);
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const filePath = normalize(join(distDir, decodedPath));

    // Prevent path traversal outside dist
    if (filePath.startsWith(distDir) && decodedPath !== '/') {
      const file = Bun.file(filePath);
      if (await file.exists()) {
        const isHashedAsset = decodedPath.startsWith('/assets/');
        return new Response(file, {
          headers: {
            'Cache-Control': isHashedAsset
              ? 'public, max-age=31536000, immutable'
              : 'public, max-age=0, must-revalidate',
          },
        });
      }

      // Missing build assets should 404 instead of returning HTML
      if (decodedPath.startsWith('/assets/')) {
        return new Response('Not Found', { status: 404 });
      }
    }

    // SPA fallback
    return new Response(Bun.file(indexFile), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  },
});

console.log(`Riyder web running on http://0.0.0.0:${port}`);
