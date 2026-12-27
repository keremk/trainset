// Update what the app keeps about the models that are written as files: facts for the catalog in
// src/catalog/models.ts, and pictures of every model in src/catalog/pictures: one that stands free,
// and for vehicles one more at the scale of all others, to couple them into a train. Where the model
// is on each picture goes into src/catalog/frames.ts.
//   node tools/catalog.mjs              Everything
//   node tools/catalog.mjs maerklin     One set, after its model files have changed
//   node tools/catalog.mjs --facts      No pictures
import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { write } from './starter.mjs';

export const sets = () =>
  readdirSync('src', { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(`src/${d.name}/files.ts`))
    .map((d) => d.name);
// Changes with every model file of a set, so that a test can tell when the table is old
export function digest(set) {
  const hash = createHash('sha256');
  for (const name of readdirSync('src/' + set, { recursive: true }).sort())
    if (/^(models|shared)\/.*\.js$/.test(name)) hash.update(name + '\n' + readFileSync(`src/${set}/${name}`, 'utf8'));
  return hash.digest('hex').slice(0, 16);
}

const fields = {
  building: ['size'],
  person: ['size'],
  wagon: ['number', 'length', 'pivots', 'axles', 'axleSpan', 'wheel', 'gear'],
  locomotive: ['number', 'length', 'pivots', 'axles', 'axleSpan', 'wheel', 'gear', 'cab', 'headlight', 'chimney', 'sound'],
};
const round = (v) => (typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(round) : v);
const slim = (info) =>
  Object.fromEntries(['kind', 'type', 'name', 'about', 'color', 'shades', 'paints', ...fields[info.kind]].filter((k) => info[k] !== undefined).map((k) => [k, round(info[k])]));

async function page(run) {
  const server = await createServer({ cacheDir: 'node_modules/.vite-media', server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await browser.newPage();
    p.on('pageerror', (e) => console.error(e.stack));
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.text()));
    await p.goto(server.resolvedUrls.local[0] + 'tools/catalog/index.html');
    await p.waitForFunction(() => window.workbench, null, { timeout: 90_000 });
    return await run(p);
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.main) {
  const chosen = process.argv.slice(2).filter((a) => !a.startsWith('--')),
    all = sets();
  for (const set of chosen) if (!all.includes(set) && set !== 'falkenried' && set !== 'bernina') throw Error('There is no set ' + set + '.');
  const wanted = (set) => !chosen.length || chosen.includes(set);
  const { models: before, digests: old } = await import('../src/catalog/models.ts');
  const models = {},
    digests = {};
  await page(async (p) => {
    for (const set of all) {
      if (!wanted(set) && old?.[set]) {
        digests[set] = old[set];
        for (const [id, info] of Object.entries(before)) if (id.startsWith(set + '/')) models[id] = info;
        continue;
      }
      const { models: found, notes } = await p.evaluate((set) => window.workbench.facts(set), set);
      digests[set] = digest(set);
      for (const [name, info] of Object.entries(found)) models[set + '/' + name] = slim(info);
      console.log(set + ': ' + Object.keys(found).length + ' models' + notes.map((n) => '\n  ' + n).join(''));
    }
  });
  const list = Object.entries(models).map(([id, info]) => `  '${id}': ${write(info, '  ', '', id.length + 4)},\n`);
  await writeFile(
    'src/catalog/models.ts',
    `// Made by \`pnpm catalog\` from the model files in src/*/models. Don't edit it by hand.
import type { Facts } from './info.ts';

// The model files that each set was measured from
export const digests: Record<string, string> = ${write(digests)};

export const models: Record<string, Facts> = {
${list.join('')}};
`,
  );
  if (!process.argv.includes('--facts'))
    await page(async (p) => {
      const names = await p.evaluate(() => window.workbench.names()),
        folder = 'src/catalog/pictures/',
        frames = existsSync('src/catalog/frames.ts') ? { ...(await import('../src/catalog/frames.ts')).frames } : {};
      let total = 0;
      for (const { id, name, view } of names) {
        if (!wanted(name.split('/')[0])) continue;
        const { url, frame } = await p.evaluate(([id, view]) => window.workbench.picture(id, view), [id, view]),
          data = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
        await mkdir(dirname(folder + name), { recursive: true });
        await writeFile(folder + name + '.webp', data);
        frames[name] = frame;
        total += data.length;
      }
      await writeFile(
        'src/catalog/frames.ts',
        `// Made by \`pnpm catalog\`. Don't edit it by hand. Where the model stands on each of its pictures:
// see unpack() in stills.ts.
export const frames: Record<string, readonly number[]> = {
${names.flatMap(({ name }) => (frames[name] ? [`  '${name}': [${frames[name].join(', ')}],\n`] : [])).join('')}};
`,
      );
      // Pictures of models that are gone
      const known = new Set(names.map(({ name }) => name + '.webp'));
      for (const file of await readdir(folder, { recursive: true }))
        if (file.endsWith('.webp') && !known.has(file)) await rm(folder + file);
      console.log('Pictures: ' + Math.round(total / 1000) + ' kB');
    });
}
