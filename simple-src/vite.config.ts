import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Builds into ../simple, which is committed so GitHub Pages can serve it without a build step.
export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src/beui', import.meta.url)) } },
  build: { outDir: '../simple', emptyOutDir: true, chunkSizeWarningLimit: 800 },
});
