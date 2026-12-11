import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The page may only use what is inside it: no requests of any kind.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; " +
  "media-src blob:; font-src data:; connect-src 'none'; worker-src blob:; base-uri 'none'; form-action 'none'";

export default defineConfig({
  plugins: [
    preact(),
    viteSingleFile(),
    {
      name: 'csp',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: (html: string) =>
          html.replace(/<head>/i, `<head><meta http-equiv="Content-Security-Policy" content="${CSP}">`),
      },
    },
  ],
  build: { assetsInlineLimit: 100_000_000 },
  test: { environment: 'jsdom', setupFiles: ['tests/setup.ts'], globals: true },
});
