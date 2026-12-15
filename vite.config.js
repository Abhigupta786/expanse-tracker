import { defineConfig } from 'vite';

// Phase 3.5 complete: all features are ES modules under src/; the
// legacy classic scripts are deleted and index.html loads only
// /src/main.js. Moment/jQuery/daterangepicker remain CDN globals
// until Phase 5.
export default defineConfig({
  server: {
    host: 'localhost',
    port: 5173,
  },
  preview: {
    host: 'localhost',
    port: 5173,
  },
});
