// Bundle the card that AI apps show in a conversation into one HTML text. Those apps load
// nothing from outside for it, so its script and styles are part of the page.
import { build } from 'vite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const folder = resolve(import.meta.dirname, '../connector/card'),
  entry = folder + '/card.ts',
  styles = folder + '/card.css';

export async function cardPage(watch = () => {}) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: { write: false, target: 'es2022', lib: { entry, formats: ['iife'], name: 'card' } },
  });
  const [bundle] = Array.isArray(result) ? result : [result];
  const [chunk, ...rest] = bundle.output;
  if (rest.length) throw Error('The card must be a single script.');
  for (const file of [styles, ...Object.keys(chunk.modules)]) if (!file.includes('\0')) watch(file.split('?')[0]);
  const css = await readFile(styles, 'utf8');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Layout Yard</title><style>${css}</style></head><body><main id="card"></main><script>${chunk.code.replaceAll('</script', '<\\/script')}</script></body></html>`;
}
export function card() {
  const id = '\0virtual:card';
  return {
    name: 'conversation-card',
    resolveId: (source) => (source === 'virtual:card' ? id : null),
    async load(name) {
      if (name !== id) return null;
      return 'export default ' + JSON.stringify(await cardPage((file) => this.addWatchFile(file))) + ';';
    },
  };
}
