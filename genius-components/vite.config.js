import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { createReadStream, existsSync, statSync } from 'node:fs';

// Vite refuses to serve files under `public/` through its dev module pipeline
// — it throws "This file is in /public and ... should not be imported from
// source code" when an `import()` resolves to a public asset. Our runtime
// modules (built by scripts/build-runtime-modules.js) must be importable,
// so this middleware intercepts the request before Vite's pipeline checks
// and streams the file directly with the correct MIME. In production builds
// public/ is copied to dist/ and served as-is, so no special handling.
const serveRuntimeModules = () => ({
  name: 'serve-runtime-modules',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url?.split('?')[0];
      if (!url || !url.startsWith('/runtime-modules/')) {
        next();
        return;
      }
      const filePath = path.resolve('public', url.slice(1));
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        next();
        return;
      }
      const ext = path.extname(filePath);
      const mime =
        {
          '.js': 'application/javascript; charset=utf-8',
          '.mjs': 'application/javascript; charset=utf-8',
          '.json': 'application/json; charset=utf-8',
          '.map': 'application/json; charset=utf-8',
        }[ext] ?? 'application/octet-stream';
      res.setHeader('Content-Type', mime);
      createReadStream(filePath).pipe(res);
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), serveRuntimeModules()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3003',
    },
  },
});
