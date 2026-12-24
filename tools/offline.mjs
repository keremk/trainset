// Build a self-contained alternative for file:// use. The normal static site
// keeps its separate, cacheable engine and app modules.
import { build } from 'vite';
import { dirname, resolve } from 'node:path';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { box } from './box.mjs';

// Keep the experimental table out of the production asset directory.
const study = process.argv.includes('--track-study');
const input = study ? 'tools/track-study/index.html' : 'index.html';
const directory = study ? '.local' : 'dist';
const file = study ? '.local/high-crossing.html' : 'dist/falkenried.html';

const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  plugins: [
    box({ embed: true }),
    // The start page keeps one picture of each kind and no clips, so that the
    // file stays small enough to pass around.
    // Nor does it send or ask anything for analytics.
    {
      name: 'offline-start',
      enforce: 'pre',
      resolveId: (source, importer) =>
        source === './media.ts' && importer?.endsWith('/src/start/start.ts')
          ? resolve('src/start/media-offline.ts')
          : /\/analytics\.ts$/.test(source) && importer && resolve(dirname(importer), source) === resolve('src/analytics/analytics.ts')
            ? resolve('src/analytics/analytics-offline.ts')
            : null,
    },
  ],
  build: {
    write: false,
    // Fonts, pictures and sound effects become part of the page.
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { input, output: { inlineDynamicImports: true } },
  },
});
const output = result.output;
const chunks = output.filter((x) => x.type === 'chunk');
const css = output.filter((x) => x.fileName.endsWith('.css'));
const html = output.find((x) => x.fileName === input).source;
const notices = await readFile('public/third-party.txt', 'utf8');
assert.equal(chunks.length, 1);
assert.equal(chunks[0].imports.length, 0);
assert.equal(css.length, 1);
assert.equal(output.length, 3, 'New assets need to be embedded before distributing the offline build.');
const code = chunks[0].code.replace(/<\/script/gi, '<\\/script');
// The code goes in last, because it has a page of its own in it: the box for scenery.
const bundled = html
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + notices + '</script></body>')
  .replace(/<link[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css[0].source + '</style>')
  .replace(
    /<script[^>]+src="[^"]+"[^>]*><\/script>/,
    () => '<script type="module">' + code + '</script>',
  );
assert.ok(!code.includes('<!--'), 'A comment mark would hide the end of the script.');
assert.ok(bundled.includes(code) && bundled.includes(css[0].source));
await mkdir(directory, { recursive: true });
await writeFile(file, bundled);
console.log(
  'Portable file written to ' +
    file +
    ' (' +
    Math.round(Buffer.byteLength(bundled) / 1000) +
    ' kB, ' +
    Math.round(gzipSync(bundled).length / 1000) +
    ' kB gzip).',
);
