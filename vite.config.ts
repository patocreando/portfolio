import { defineConfig } from 'vite';

export default defineConfig({
  // three.js alone is ~550 kB minified (~140 kB gzip): one chunk is fine for a single-scene site
  build: { chunkSizeWarningLimit: 900 },
});
