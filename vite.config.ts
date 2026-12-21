import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const UPSTREAM_PORTFOLIO_ORIGIN = 'https://patocreando.github.io/portfolio';
const ROOT_DIR = import.meta.dirname;
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/portfolio/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'dev-portfolio-media-proxy',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const [urlPath] = (req.url || '/').split('?');

          let assetRelative: string | null = null;
          if (urlPath.startsWith('/assets/')) {
            assetRelative = urlPath.slice(1);
          } else if (urlPath.startsWith('/portfolio/assets/')) {
            assetRelative = urlPath.slice('/portfolio/'.length);
          }

          if (!assetRelative) return next();

          const localPublicFile = path.resolve(PUBLIC_DIR, assetRelative);
          if (
            localPublicFile.startsWith(PUBLIC_DIR + path.sep) &&
            fs.existsSync(localPublicFile) &&
            fs.statSync(localPublicFile).isFile()
          ) {
            return next();
          }

          try {
            const headers: Record<string, string> = {};
            if (req.headers.range) headers.range = String(req.headers.range);
            const upstream = await fetch(`${UPSTREAM_PORTFOLIO_ORIGIN}/${assetRelative}`, {
              headers,
            });
            if (!upstream.ok && upstream.status !== 206) return next();

            res.statusCode = upstream.status;
            for (const key of [
              'content-type',
              'content-length',
              'content-range',
              'accept-ranges',
              'cache-control',
            ]) {
              const val = upstream.headers.get(key);
              if (val) res.setHeader(key, val);
            }
            const buf = Buffer.from(await upstream.arrayBuffer());
            res.end(buf);
          } catch {
            next();
          }
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(ROOT_DIR, 'src'),
    },
  },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));
