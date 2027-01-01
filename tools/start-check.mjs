// Check the start page of the built site. Files are served as on Cloudflare:
// with the same headers, and always whole, even when a browser asks for a part.
import { coachAtRest, cutout, opened } from './controls.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
import { newDraft, saveName } from '../src/project/draft.ts';
import { unwrap } from '../src/project/transfer.ts';
import { vehicles } from '../src/railway/layout.ts';
import { projects } from '../src/railway/projects.ts';
import { design } from '../src/track/design.ts';

const dir = '.local/start';
const shots = process.argv.includes('--shots');
if (shots) await mkdir(dir, { recursive: true });
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};
// One policy for the site, and one for the page where scenery code runs
const [policy, boxed] = [...(await readFile('dist/_headers', 'utf8')).matchAll(/ Content-Security-Policy: (.+)/g)].map((m) => m[1]);
const server = createServer(async (request, response) => {
  const path = normalize(new URL(request.url, 'http://localhost').pathname);
  try {
    const body = await readFile(join('dist', path === '/' ? 'index.html' : path));
    response.writeHead(200, {
      'Content-Type': types[extname(path) || '.html'] ?? 'text/plain',
      'Content-Security-Policy': path === '/box.html' ? boxed : policy,
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const ids = Object.keys(projects);
const failures = [];
let browser, p;
async function page(options = {}, query = '') {
  await p?.close();
  p = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  p.setDefaultTimeout(12000);
  p.on('pageerror', (error) => failures.push(error.stack));
  p.on('console', (message) => message.type() === 'error' && failures.push(message.text()));
  p.on('requestfailed', (request) => {
    // Leaving the page is fine while a clip, a picture or what the next page needs is still loading.
    const left = request.failure()?.errorText === 'net::ERR_ABORTED' && ['image', 'script'].includes(request.resourceType());
    if (!left && !request.url().endsWith('.mp4') && request.resourceType() !== 'media')
      failures.push([request.failure()?.errorText, request.resourceType(), request.url(), p.url()]);
  });
  await p.goto(url + query);
  await p.waitForSelector('#start');
}
const shot = async (name) => {
  if (shots) await p.screenshot({ path: dir + '/' + name + '.png' });
};
const current = (id) =>
  p.waitForFunction(
    (id) =>
      document.querySelector('#shelf [aria-current=true]').dataset.to === id &&
      (location.hash || '#' + id) === '#' + id,
    id,
  );
const loaded = () => p.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
const [first, second] = ids;
const coach = (id) => '[data-coach=' + id + '] ';
const visible = (id) => coachAtRest(p, id);

// A layout of the owner, as this browser keeps it
const artwork = async (name) => 'data:image/webp;base64,' + (await readFile('src/start/media/' + name)).toString('base64');
const { plan, places, crossings, findings } = design({
  title: 'Harbour branch',
  tracks: [{ id: 'main', kind: 'loop', points: [[0, 0], [2000, 0], [2000, 1200], [0, 1200]] }],
});
const own = {
  id: 'harbour-1234',
  draft: Object.assign(newDraft('harbour-1234', 'Harbour branch'), {
    track: { revision: 1, plan, places, crossings, findings },
    files: { 'landscape.js': { text: 'export default (kit) => kit.ground({ height: () => 0 });', revision: 1 } },
  }),
  key: 'the-way-to-the-chat',
  saved: 1,
};
const changes = {
  '': JSON.stringify({ version: 2, train: vehicles(['engine']), scenery: [], variants: [] }),
  '.base': JSON.stringify({ train: vehicles(['engine']), scenery: [{ id: 'cottage-1', model: 'cottage' }] }),
  '.models': JSON.stringify({ added: ['kyoto/pagoda'], removed: [] }),
};
async function seed(kept, edits = changes) {
  await p.evaluate(
    ([kept, name, changes]) => {
      for (const [suffix, text] of Object.entries(changes)) localStorage.setItem(name + suffix, text);
      return new Promise((resolve, reject) => {
        const opening = indexedDB.open('layoutyard', 1);
        opening.onupgradeneeded = () => opening.result.createObjectStore('layouts', { keyPath: 'id' });
        opening.onsuccess = () => {
          const change = opening.result.transaction('layouts', 'readwrite');
          change.objectStore('layouts').put(kept);
          change.oncomplete = () => resolve(opening.result.close());
          change.onabort = () => reject(change.error);
        };
      });
    },
    [JSON.parse(JSON.stringify(kept)), saveName(kept.id), edits],
  );
  await p.reload();
  await p.waitForSelector('#start');
}
const stored = (id) =>
  p.evaluate(
    ([id, name]) =>
      new Promise((resolve) => {
        const opening = indexedDB.open('layoutyard');
        opening.onsuccess = () => {
          const read = opening.result.transaction('layouts').objectStore('layouts').get(id);
          read.onsuccess = () => {
            opening.result.close();
            resolve({ kept: read.result, changes: ['', '.base', '.models'].map((suffix) => localStorage.getItem(name + suffix)) });
          };
        };
      }),
    [id, saveName(id)],
  );

try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  await page();
  await p.waitForSelector(coach(first) + 'video.playing');
  await shot('first');
  // The last coach is the way to a layout of your own.
  assert.equal(await p.locator('.coach').count(), ids.length + 1);
  assert.ok(
    !(await loaded()).some((name) => /three|main-|scene-/.test(name)),
    'The start page should not load the 3D engine',
  );
  assert.equal(await p.evaluate(() => localStorage.length), 0);

  // Turn the table by hand and from the keyboard.
  const table = p.locator(coach(first) + '.turn');
  const picture = p.locator(coach(first) + '.table img');
  const angle = async () => Number(await table.getAttribute('aria-valuenow'));
  const box = await table.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const [before, still] = [await angle(), await picture.getAttribute('src')];
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x - 90, y + 4, { steps: 9 });
  await p.mouse.up();
  const turned = await angle();
  assert.equal(turned - before, 24);
  await p.waitForFunction(
    ([selector, src]) => document.querySelector(selector).getAttribute('src') !== src,
    [coach(first) + '.table img', still],
  );
  await p.mouse.move(x + 60, y);
  assert.equal(await angle(), turned, 'Moving without a press must not turn the table');
  await table.press('ArrowRight');
  assert.equal(await angle(), turned - 4);
  for (let i = 0; i < 30; i++) await table.press('ArrowLeft');
  assert.equal(await angle(), 48);
  assert.equal(await p.getAttribute('#shelf [data-to=' + first + ']', 'aria-current'), 'true');

  // Reach the next coach from the keyboard and from the row of tables.
  await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press('ArrowRight');
  await current(second);
  await visible(second);
  await p.waitForSelector(coach(second) + 'video.playing');
  await shot('second');
  await p.waitForFunction((id) => document.querySelector('[data-coach=' + id + '] video').paused, first);
  await p.click('#shelf [data-to=' + first + ']');
  await current(first);

  // All layouts, with Back and Forward.
  await p.click('#open-yard');
  await p.waitForSelector('#yard .field');
  assert.equal(await p.locator('.field').count(), ids.length + 1);
  // Six layouts are enough for a filter by era.
  assert.equal(await p.isVisible('#eras'), ids.length >= 6);
  const era = projects[ids.at(-1)].era;
  await p.click(`#eras button:text-is("${era}")`);
  const tablesShown = (count) => p.waitForFunction((count) => document.querySelectorAll('.plot:not([hidden]) .field[data-to]').length === count, count);
  await tablesShown(ids.filter((id) => projects[id].era === era).length);
  assert.equal(await p.isVisible(`.field[data-to=${ids.at(-1)}]`), true);
  await p.click('#eras button:text-is("All")');
  await tablesShown(ids.length);
  const widths = await p
    .locator('.field img')
    .evaluateAll((images) => images.map((image) => image.getBoundingClientRect().width));
  const metre = await p.locator('.metre').evaluate((rule) => rule.getBoundingClientRect().width);
  assert.ok(
    widths.every((width) => width > metre),
    'Both tables are longer than the 1 metre rule',
  );
  await shot('all');
  await p.goBack();
  await p.waitForSelector('#coaches', { state: 'visible' });
  await p.goForward();
  await p.waitForSelector('#yard', { state: 'visible' });
  await p.keyboard.press('Escape');
  await p.waitForSelector('#yard', { state: 'hidden' });
  await p.click('#open-yard');
  await p.click('.field[data-to=' + second + ']');
  await current(second);
  await visible(second);

  // Help is a dialog. Its keys must not move the coaches behind it.
  await p.click('#open-help');
  await p.waitForSelector('#start-help ui-dialog-content[data-open]');
  await shot('help');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#start-help ui-dialog-content', { state: 'hidden' });
  await current(second);

  // A layout of your own: say what to build, connect the app once, and carry on there
  await p.click('#shelf [data-to=new]');
  await current('new');
  await visible('new');
  await p.context().route(/^https:\/\/(claude\.ai|chatgpt\.com)\//, (route) => route.fulfill({ body: 'ok' }));
  const title = () => p.textContent('#design ui-dialog-title');
  const main = () => p.locator('#design .primary:visible');
  const openDesign = async (button = 'header [data-design]') => {
    await p.click(button);
    await p.waitForSelector('#design ui-dialog-content[data-open]');
  };
  const closeDesign = async () => {
    await p.keyboard.press('Escape');
    await p.waitForSelector('#design ui-dialog-content', { state: 'hidden' });
  };
  // Follow a link into a new tab, and return what the app would receive.
  const follow = async (link) => {
    const [tab] = await Promise.all([p.context().waitForEvent('page'), link.click()]);
    const url = new URL(tab.url());
    await tab.close();
    return url;
  };
  await openDesign(coach('new') + '.main');
  assert.equal(await title(), 'What would you like to build?');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'wish');
  await p.click('[data-idea="1"]');
  await p.fill('#wish', 'A tram & a harbour, 100% rain #1');
  await p.click('[data-idea="0"]');
  assert.match(await p.inputValue('#wish'), /^A tram & a harbour, 100% rain #1\n.*drawing/, 'An example must not replace what someone wrote');
  // Each app that isn't connected shows how, with one main button at a time.
  for (const [app, name] of [['chatgpt', 'ChatGPT'], ['claude-code', 'Claude Code CLI'], ['codex', 'Codex'], ['claude', 'Claude Code']]) {
    await p.click('[data-app=' + app + ']');
    assert.deepEqual(await main().allTextContents(), ['Connect ' + name]);
    await main().click();
    assert.equal(await title(), 'Connect ' + name);
    assert.equal(await p.locator('[data-connect]:visible').getAttribute('data-connect'), app);
    assert.equal(await main().count(), 1);
    if (app !== 'claude') await p.click('[data-back]');
  }
  assert.equal(await p.getAttribute('[data-connect=claude-code] [data-copy]', 'data-copy'), 'claude mcp add --transport http --scope user layout-yard https://layoutyard.com/mcp');
  const added = await follow(main());
  assert.equal(added.searchParams.get('connectorUrl'), 'https://layoutyard.com/mcp');
  assert.deepEqual(await main().allTextContents(), ['Open in Claude Code']);
  await shot('design-connect');
  const chat = await follow(main());
  assert.equal(chat.origin + chat.pathname, 'https://claude.ai/code/new');
  assert.match(chat.searchParams.get('q'), /^Use the Layout Yard connector to design this model railway: A tram & a harbour, 100% rain #1\n/);
  assert.equal(await title(), 'Send it in Claude Code');
  assert.match(await p.textContent('#next'), /No repository.*Add your drawing/);
  await shot('design-sent');
  await closeDesign();
  // From then on the dialog goes straight to that app. The others are still there.
  await p.reload();
  await p.waitForSelector('#start');
  await openDesign();
  assert.deepEqual(await main().allTextContents(), ['Open in Claude Code']);
  assert.equal(await p.locator('#design [data-app]:visible').count(), 4);
  await shot('design');
  await p.click('[data-app=codex]');
  assert.deepEqual(await main().allTextContents(), ['Connect Codex']);
  await main().click();
  assert.match(await p.getAttribute('.actions [data-go]', 'href'), /^codex:\/\/new\?prompt=Use%20the%20Layout%20Yard/);
  assert.equal(await p.getAttribute('.actions [data-go]', 'target'), '');
  await closeDesign();
  await p.setInputFiles('#layout-file', 'package.json');
  await p.waitForFunction(() => /not a Layout Yard/.test(document.getElementById('file-reply').textContent));
  await p.click('#shelf [data-to=' + second + ']');
  await current(second);
  await visible(second);

  // Each button leads to its own mode, and Back returns to the same coach.
  for (const [label, landmark, param] of [
    ['Play', '#desk', 'play'],
    ['Build', '#workshop', 'build'],
    ['Plan', '#plan', 'track'],
  ]) {
    await p.locator(coach(second) + '.go a', { hasText: label }).click();
    await p.waitForSelector(landmark, { state: param === 'play' ? 'attached' : 'visible', timeout: 20000 });
    await opened(p);
    assert.equal(await p.getAttribute('#mode-' + label.toLowerCase(), 'aria-pressed'), 'true');
    assert.ok(p.url().endsWith('?layout=' + second + '&' + param), p.url());
    await p.goBack();
    await p.waitForSelector('#start');
    await current(second);
    await visible(second);
  }
  // The engine in a layout's header comes back too.
  await p.goto(url + '?layout=' + second + '&track');
  await p.click('.home');
  await p.waitForSelector('#start');
  await current(second);
  console.log('Coaches, turning tables, all layouts, history, help, design steps and links passed.');

  // A layout of the owner is marked wherever it appears. Export it, import it in an empty
  // browser, and delete it there.
  const pictures = { window: await artwork('lapland-turn-00.webp'), table: await artwork('lapland-turn-07.webp'), top: await artwork('lapland-top.webp'), revision: 1 };
  await page();
  await seed({ ...own, pictures, sketch: pictures.top });
  for (const place of ['[data-coach=', '.plot[data-livery='])
    assert.equal(await p.textContent(place + own.id + '] .tag'), 'Yours', place);
  const marks = () => p.$$eval('.coach .tag', (all) => all.map((t) => t.textContent));
  assert.deepEqual(await marks(), ['Yours', ...ids.map(() => 'Starter')]);
  const groups = () =>
    p.$$eval('#shelf .group', (all) => all.map((g) => [g.innerText.split('\n')[0], [...g.querySelectorAll('[data-to]')].map((b) => b.dataset.to)]));
  assert.deepEqual(await groups(), [
    ['Yours', [own.id]],
    ['Starters', ids],
  ]);
  const reply = (text) => p.waitForFunction((text) => document.querySelector('#file-reply').textContent.includes(text), text);
  // The save dialog belongs to the system. A file of the browser takes the place of the one it returns.
  await p.evaluate(() => {
    window.showSaveFilePicker = async (options) => {
      window.asked = options;
      const folder = await navigator.storage.getDirectory();
      return (window.saved = await folder.getFileHandle(options.suggestedName, { create: true }));
    };
  });
  await p.click('.coach [data-export]');
  await reply('Exported as Harbour branch.zip');
  assert.equal(await p.evaluate(() => window.asked.startIn), 'downloads');
  const zipped = Buffer.from(await p.evaluate(async () => [...new Uint8Array(await (await window.saved.getFile()).arrayBuffer())]));
  const exported = await unwrap(new Uint8Array(zipped));
  assert.ok(!('key' in exported) && !('sketch' in exported), 'The chat link and the drawing stay in this browser');
  // Closing that dialog is not an error. Without one, the browser downloads the file.
  await p.evaluate(() => {
    document.querySelector('#file-reply').textContent = '';
    window.showSaveFilePicker = async () => {
      window.dismissed = true;
      throw new DOMException('Closed', 'AbortError');
    };
  });
  await p.click('.coach [data-export]');
  await p.waitForFunction(() => window.dismissed);
  assert.equal(await p.textContent('#file-reply'), '');
  await p.evaluate(() => (window.showSaveFilePicker = undefined));
  const download = p.waitForEvent('download');
  await p.click('.coach [data-export]');
  assert.equal((await download).suggestedFilename(), 'Harbour branch.zip');
  assert.deepEqual(await unwrap(new Uint8Array(await readFile(await (await download).path()))), exported);
  await reply('Exported as');

  await page();
  assert.deepEqual(await marks(), ids.map(() => 'Starter'));
  assert.deepEqual(await groups(), [], 'Starters alone need no name');
  await p.setInputFiles('#layout-file', { name: 'Harbour branch.zip', mimeType: 'application/zip', buffer: zipped });
  await p.waitForSelector('#proposal');
  const copy = new URL(p.url()).searchParams.get('layout');
  const { kept, changes: brought } = await stored(copy);
  assert.deepEqual({ ...kept.draft, id: own.id }, JSON.parse(JSON.stringify(own.draft)));
  assert.deepEqual(kept.pictures, pictures);
  assert.deepEqual(brought, Object.values(changes));
  await p.goto(url + '?layouts');
  await p.click('.plot [data-delete]');
  await p.waitForSelector('#manage ui-dialog-content[data-open]');
  await shot('delete');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'keep-it');
  await p.click('#keep-it');
  await p.waitForSelector('#manage ui-dialog-content', { state: 'hidden' });
  assert.ok((await stored(copy)).kept);
  await p.click('.plot [data-delete]');
  await p.click('#delete-it');
  await p.waitForFunction(() => document.querySelector('#start') && ![...document.querySelectorAll('.tag')].some((t) => t.textContent === 'Yours'));
  assert.equal(new URL(p.url()).search, '?layouts');
  assert.deepEqual(await stored(copy), { kept: undefined, changes: [null, null, null] });
  console.log('A layout of the owner was marked, exported, imported in an empty browser and deleted.');
  const finished = { ...own, pictures, draft: { ...own.draft, approved: 1 } };

  // One train and a saved finish from the original ZIP exporter.
  await page();
  await p.setInputFiles('#layout-file', 'tests/fixtures/harbour-branch.zip');
  await p.waitForURL(/layout=copy-/);
  const oldId = new URL(p.url()).searchParams.get('layout');
  await opened(p);
  await p.click('#mode-build');
  await p.click('#line [data-kind=Trains]');
  const dairy = p.locator('#row .model[data-entry=variant-local-1]');
  await dairy.locator('button').first().hover();
  await dairy.locator('.about').click();
  await p.locator('.card').getByRole('button', { name: 'Delete this painted model' }).click();
  assert.equal(await dairy.count(), 0);
  await p.click('#say button');
  await dairy.waitFor({ state: 'attached' });
  await p.waitForSelector('#railway[data-settled]');
  assert.equal(await p.locator('#coupled .car').count(), 2);
  assert.equal(await p.isVisible('#storage-warning'), false);
  assert.equal(await p.evaluate(() => localStorage.getItem('layoutyard.creations.v1')), null);
  console.log('The first ZIP format restored the train and paint in Build without changing My creations.');

  // Open the same saved wagon after a change to the available weathering effects.
  const finish = { color: 0x3271ab, weather: 60, patina: 'Layered rust', paints: { trim: { color: 0x991133, layers: [{ rust: 25 }] } } };
  await p.evaluate(([key, finish]) => {
    const table = JSON.parse(localStorage.getItem(key));
    Object.assign((table.train ?? table.trains[0].cars)[1], finish);
    localStorage.setItem(key, JSON.stringify(table));
  }, [saveName(oldId), finish]);
  await p.goto(url + '?layout=' + oldId + '&build');
  await p.waitForSelector('#workshop #line', { timeout: 30_000 });
  await p.click('#line [data-kind=Trains]');
  const van = p.locator('#coupled .car[data-car="car-2"]');
  const shown = JSON.parse(await van.getAttribute('data-finish'));
  assert.deepEqual(shown.slice(0, 3), ['van', finish.color, 0]);
  assert.deepEqual(shown[4], { trim: { color: finish.paints.trim.color } });
  assert.equal(await p.isVisible('#storage-warning'), false);
  await van.click();
  await p.keyboard.press('r');
  const turnedVan = await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).trains[0].cars[1], saveName(oldId));
  assert.equal(turnedVan.turned, true);
  assert.equal(turnedVan.patina, finish.patina);
  assert.deepEqual(turnedVan.paints, finish.paints);
  await p.waitForSelector('#railway[data-settled]');
  console.log('Build kept the wagon and its original weathering data through a turn.');

  // A copy left behind by a previous importer must not take the start page or catalog with it.
  await page();
  const { line, rules, ...bernina } = projects.bernina;
  const broken = { from: 'bernina', title: 'Old copy', project: { ...bernina, track: { ...bernina.track, routes: undefined } } };
  const brokenFile = Buffer.from(JSON.stringify({ format: 'layoutyard/copy@1', ...broken }));
  await p.setInputFiles('#layout-file', { name: 'Old.layout.json', mimeType: 'application/json', buffer: brokenFile });
  await reply('track in this layout file is damaged');
  assert.deepEqual(await marks(), ids.map(() => 'Starter'));
  await seed({ id: 'copy-broken', saved: 1, copy: broken }, {});
  const oldProject = { ...bernina, theme: { ...bernina.theme, 'unknown-token': '#123456' } };
  await seed({ id: 'copy-no-cars', saved: 2, copy: { ...broken, project: oldProject, start: { trains: [{}], scenery: [] } } }, {});
  const oldCoach = p.locator('[data-coach=copy-no-cars]');
  assert.equal(await oldCoach.evaluate((el) => getComputedStyle(el).getPropertyValue('--unknown-token')), '');
  assert.equal(await p.locator(coach('copy-broken') + 'a[href]').count(), 0);
  assert.equal(await p.locator(coach('copy-broken') + '[data-export]').count(), 1);
  assert.equal(await p.locator(coach('copy-broken') + '[data-delete]').count(), 1);
  assert.equal(await p.locator(coach(first) + '.go .main').count(), 1);
  await p.goto(url + '?catalog');
  await p.locator('[data-entry]').first().waitFor({ state: 'attached' });
  console.log('Damaged copies left the other layouts and the catalog accessible.');

  // Nobody has photographed the owner's models, so the catalog draws them itself.
  const hut = `export const info = { kind: 'building', name: 'Harbour hut', color: 0xe8dcc0 };
export default (kit) => kit.wall(kit.batch('Hut'), 0xe8dcc0, [0, 1.5, 0], [5, 3, 4], kit.finish.plaster);`;
  await page();
  const hutFiles = { ...own.draft.files, 'models/hut.js': { text: hut, revision: 1 } };
  await seed({
    id: 'old-track', saved: 2,
    draft: { ...own.draft, id: 'old-track', revision: 2 },
    working: { track: 9, revision: 1, files: hutFiles },
  }, {});
  await seed({ ...finished, draft: { ...finished.draft, files: hutFiles } });
  await p.goto(url + '?catalog');
  const drawing = p.locator('[data-entry="' + own.id + '/hut"] img').first();
  await drawing.waitFor({ state: 'attached' });
  await p.waitForFunction((img) => img.getAttribute('src') && img.complete, await drawing.elementHandle());
  assert.equal(await p.locator('[data-entry="old-track/hut"]').count(), 0, 'Unrelated recovery files do not join the catalog');
  await shot('own-models');
  assert.ok(await drawing.evaluate((img) => img.naturalWidth > 0), 'The picture of a model that the owner made is blocked or broken');
  console.log('The catalog drew a model of the owner.');

  // Less motion: no clip and no smooth scrolling. Everything still works.
  await page({ reducedMotion: 'reduce' });
  await p.click('#shelf [data-to=' + second + ']');
  await current(second);
  assert.ok(!(await loaded()).some((name) => name.endsWith('.mp4')));

  for (const [width, height, touch, cut = 0] of [
    [320, 640, true],
    [390, 844, true],
    // Safari on an iPhone, upright and on its side with the camera cutout
    [402, 714, true],
    [874, 292, true, 62],
    [844, 390, true],
    [820, 1180, true],
    [1024, 768, false],
    [1920, 1080, false],
  ]) {
    await page({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    await seed(finished);
    await cutout(p, cut);
    for (const id of [own.id, ...ids, 'new']) {
      if (id !== own.id) {
        const button = p.locator('#shelf [data-to=' + id + ']');
        await (touch ? button.tap() : button.click());
      }
      await current(id);
      await visible(id);
      const problems = await p.evaluate((cut) => {
        // A background may run under the camera cutout. Its label may not.
        const inside = (el, r) => {
          const { paddingLeft, paddingRight } = getComputedStyle(el);
          return (
            r.left >= -0.5 &&
            r.right <= innerWidth + 0.5 &&
            r.bottom <= innerHeight + 0.5 &&
            r.left + parseFloat(paddingLeft) >= cut - 0.5 &&
            r.right - parseFloat(paddingRight) <= innerWidth - cut + 0.5
          );
        };
        const list = document.querySelectorAll('header :is(a, button), #shelf button, :is(.go, .owner) :is(a, button)');
        const id = document.querySelector('#shelf [aria-current=true]').dataset.to;
        return [...list]
          .filter((el) => el.getClientRects().length)
          // The row of layouts scrolls. The one in front is always in view.
          .filter((el) => !el.dataset.to || el.dataset.to === id)
          .filter((el) => !el.closest('.coach') || el.closest('.coach').dataset.coach === id)
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return !inside(el, r) || !el.contains(top);
          })
          .map((el) => el.textContent);
      }, cut);
      assert.deepEqual(problems, [], 'Unreachable at ' + width + ' × ' + height + ' on ' + id);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (id === own.id) await shot('own-' + width);
    }
    await shot('size-' + width);

    // All layouts keeps its buttons and every table inside the window.
    await p.evaluate(() => document.querySelector('#open-yard').click());
    await p.waitForSelector('#yard', { state: 'visible' });
    await p.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    const outside = await p.evaluate((cut) => {
      const [left, right] = [cut - 0.5, innerWidth - cut + 0.5];
      const buttons = [...document.querySelectorAll('#start > header :is(a, button)')].filter((el) => {
        if (!el.getClientRects().length) return false;
        const r = el.getBoundingClientRect();
        const { paddingLeft, paddingRight } = getComputedStyle(el);
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return r.left + parseFloat(paddingLeft) < left || r.right - parseFloat(paddingRight) > right || r.right > innerWidth + 0.5 || !el.contains(top);
      });
      const tables = [...document.querySelectorAll('.field img')].filter((el) => {
        const r = el.getBoundingClientRect();
        return !r.width || r.left < left || r.right > right;
      });
      const yard = document.querySelector('#yard');
      return [
        ...buttons.map((el) => el.textContent),
        ...tables.map((el) => el.closest('.plot').dataset.livery),
        ...(yard.scrollWidth > yard.clientWidth ? ['The page scrolls sideways'] : []),
      ];
    }, cut);
    assert.deepEqual(outside, [], 'Cut off in All layouts at ' + width + ' × ' + height);
    await shot('all-' + width);
  }
  console.log('Reduced motion and eight window sizes passed, with All layouts at each.');
  assert.deepEqual(failures, []);
  console.log('No failed requests, blocked content or page errors.');
} catch (error) {
  if (failures.length) console.error(failures);
  if (p && !p.isClosed()) await shot('failed').catch(() => {});
  throw error;
} finally {
  await browser?.close();
  server.close();
}
