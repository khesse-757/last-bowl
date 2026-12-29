import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the same build works at khesse-757.github.io/last-bowl/ and at lastbowl.kahdev.me.
  base: './',
  server: { port: 5190, strictPort: true },
  preview: { port: 4190, strictPort: true },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
