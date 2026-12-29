import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the same build works at khesse-757.github.io/last-bowl/ and at lastbowl.kahdev.me.
  base: './',
  server: { port: 5190, strictPort: true },
  preview: { port: 4190, strictPort: true },
  // not the copies in agent worktrees
  test: { include: ['tests/**/*.test.ts'] },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
