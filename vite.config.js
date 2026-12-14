import { defineConfig } from 'vite';

// Phase 2: Vite serves the app during the modular migration.
// Legacy classic scripts (api.js, group.js, ...) are still loaded by
// index.html until their features move into src/ modules (Phase 3).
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
