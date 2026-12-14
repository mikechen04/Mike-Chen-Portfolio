import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Builds the homepage into the repo root, where it is committed so GitHub Pages can serve it without a build step.
// emptyOutDir must stay false: the root also holds the drive and the CNAME. The build script clears ../assets instead.
export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src/beui', import.meta.url)) } },
  build: { outDir: '..', emptyOutDir: false, chunkSizeWarningLimit: 800 },
});
