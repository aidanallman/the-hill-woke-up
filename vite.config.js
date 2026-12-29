import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
const input = { main: resolve('index.html') };
if (existsSync('watch/index.html')) input.watch = resolve('watch/index.html');
export default defineConfig({
  base: './',
  build: { target: 'es2022', rollupOptions: { input }, chunkSizeWarningLimit: 1500 },
  server: { host: '127.0.0.1', watch: { ignored: ['**/live/data/**', '**/shots/**', '**/*.nosync/**', '**/qa/out/**', '**/deliverables/**'] } },
});
