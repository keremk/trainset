// Bundle the scenery worker and hand it to the app as text. The app gives it to a page
// without an origin, which cannot load files from the site itself.
import { build } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const entry = resolve(import.meta.dirname, '../src/box/worker.ts'),
  page = resolve(import.meta.dirname, '../public/box.html');

export function box({ embed = false } = {}) {
  const id = '\0virtual:box';
  return {
    name: 'scenery-box',
    resolveId: (source) => (source === 'virtual:box' ? id : null),
    async load(name) {
      if (name !== id) return null;
      const result = await build({
        configFile: false,
        publicDir: false,
        logLevel: 'error',
        build: {
          write: false,
          target: 'es2022',
          assetsInlineLimit: Number.MAX_SAFE_INTEGER,
          lib: { entry, formats: ['iife'], name: 'sceneryBox' },
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      });
      const [bundle] = Array.isArray(result) ? result : [result];
      const [chunk, ...rest] = bundle.output;
      if (rest.length) throw Error('The scenery worker must be a single file.');
      for (const file of Object.keys(chunk.modules)) if (!file.includes('\0')) this.addWatchFile(file.split('?')[0]);
      // An offline copy of the app has no second page to load.
      const html = embed ? await readFile(page, 'utf8') : '';
      return 'export const code=' + JSON.stringify(chunk.code) + ';\nexport const page=' + JSON.stringify(html) + ';';
    },
  };
}
