import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** VERSION and the commit. Without git it is VERSION alone. */
function build(): string {
  const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim();
  try {
    return `${version}-${execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()}`;
  } catch {
    return version;
  }
}

export default defineConfig({
  // Relative paths, so the same build works at khesse-757.github.io/last-bowl/ and at lastbowl.kahdev.me.
  base: './',
  server: { port: 5190, strictPort: true },
  preview: { port: 4190, strictPort: true },
  // not the copies in agent worktrees
  // some tests play for minutes. A busy machine is not a bug
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30000 },
  // what was built from: two different builds never play together
  // only asked for when somebody plays together, so the dev server has to know about them before
  optimizeDeps: { include: ['peerjs', 'qrcode-generator'] },
  define: { __BUILD__: JSON.stringify(build()) },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
