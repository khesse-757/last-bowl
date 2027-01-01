import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import type { Plugin } from 'vite';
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

/** Every drawing goes out as lossless WebP: the same pixels in about half the bytes. In the repo they stay PNG. */
const webp = (): Plugin => ({
  name: 'webp',
  apply: 'build',
  async generateBundle(_, bundle) {
    const names = new Map<string, string>();
    const pictures = Object.values(bundle).filter((f) => f.type === 'asset' && /assets\/.*\.png$/.test(f.fileName));
    const pack = async (): Promise<void> => {
      const f = pictures.pop();
      if (!f || f.type !== 'asset') return;
      const small = await sharp(f.source as Uint8Array)
        .webp({ lossless: true, exact: true, effort: 5 })
        .toBuffer();
      if (small.length < f.source.length) {
        const to = f.fileName.replace(/\.png$/, '.webp');
        names.set(f.fileName.split('/').pop() as string, to.split('/').pop() as string);
        delete bundle[f.fileName];
        this.emitFile({ type: 'asset', fileName: to, source: small });
      }
      return pack();
    };
    await Promise.all(Array.from({ length: 6 }, pack));
    const rename = (text: string) => text.replace(/[\w-]+\.png/g, (n) => names.get(n) ?? n);
    for (const f of Object.values(bundle)) {
      if (f.type === 'chunk') f.code = rename(f.code);
      else if (/\.(css|html)$/.test(f.fileName)) f.source = rename(String(f.source));
    }
  },
});

export default defineConfig({
  plugins: [webp()],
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
