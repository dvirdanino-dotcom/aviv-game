import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: true, port: 5193, strictPort: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 2500 },
});
