// Check the start page of the built site. Files are served as on Cloudflare:
// with the same headers, and always whole, even when a browser asks for a part.
import { coachAtRest, cutout } from './controls.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
import { projects } from '../src/railway/projects.ts';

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
const policy = /Content-Security-Policy: (.+)/.exec(await readFile('dist/_headers', 'utf8'))[1];
const server = createServer(async (request, response) => {
  const path = normalize(new URL(request.url, 'http://localhost').pathname);
  try {
    const body = await readFile(join('dist', path === '/' ? 'index.html' : path));
    response.writeHead(200, {
      'Content-Type': types[extname(path) || '.html'] ?? 'text/plain',
      'Content-Security-Policy': policy,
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
    // Leaving the page while a clip is still loading is fine.
    if (!request.url().endsWith('.mp4') && request.resourceType() !== 'media') failures.push(request.url());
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

try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  await page();
  await p.waitForSelector(coach(first) + 'video.playing');
  await shot('first');
  // The last coach is the way to a layout of your own.
  assert.equal(await p.locator('.coach').count(), ids.length + 1);
  assert.ok(
    !(await loaded()).some((name) => /three|main-|scene-|controls-/.test(name)),
    'The start page should not load the 3D engine or its controls',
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
  assert.equal(await p.isVisible('#eras'), false);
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

  // A layout of your own: the steps for each AI app, and a file that is not a layout
  await p.click('#shelf [data-to=new]');
  await current('new');
  await visible('new');
  await p.click(coach('new') + '.main');
  await p.waitForSelector('#design ui-dialog-content[data-open]');
  const link = new URL(await p.getAttribute('[data-steps=claude] a', 'href'));
  assert.equal(link.searchParams.get('connectorUrl'), 'https://layoutyard.com/mcp');
  for (const app of ['chatgpt', 'claude-code', 'codex', 'claude']) {
    await p.click('[data-app=' + app + ']');
    assert.equal(await p.locator('[data-steps]:visible').getAttribute('data-steps'), app);
  }
  await shot('design');
  const headings = () => p.locator('#design h3').allTextContents();
  const closeDesign = async () => {
    await p.keyboard.press('Escape');
    await p.waitForSelector('#design ui-dialog-content', { state: 'hidden' });
  };
  const openDesign = async () => {
    await p.click('header [data-design]');
    await p.waitForSelector('#design ui-dialog-content[data-open]');
  };
  assert.deepEqual(await headings(), ['Connect your AI app, once', 'Ask for a layout', 'Say yes to the track']);
  // Once an app is connected, asking comes first. The other apps keep their steps.
  await p.getByLabel('I’ve connected Claude', { exact: true }).check();
  assert.equal(await p.locator('#design .how:visible').count(), 0);
  await closeDesign();
  await p.reload();
  await p.waitForSelector('#start');
  await openDesign();
  assert.deepEqual(await headings(), ['Ask Claude for a layout', 'Say yes to the track', 'Your AI apps']);
  assert.equal(await p.locator('#design [data-app]:visible').count(), 4);
  assert.equal(await p.getAttribute('[data-app=claude]', 'aria-label'), 'Claude, connected');
  await p.click('[data-app=codex]');
  assert.ok(await p.isVisible('[data-steps=codex] .how'));
  await shot('design-connected');
  await p.getByLabel('I’ve connected Codex').check();
  await closeDesign();
  await openDesign();
  assert.equal((await headings())[0], 'Ask Claude or Codex for a layout');
  // Taking both back brings the setup to the top again.
  await p.getByLabel('I’ve connected Claude', { exact: true }).uncheck();
  assert.ok(await p.isVisible('[data-steps=claude] .how'));
  await p.click('[data-app=codex]');
  await p.getByLabel('I’ve connected Codex').uncheck();
  await closeDesign();
  await openDesign();
  assert.equal((await headings())[0], 'Connect your AI app, once');
  await closeDesign();
  await p.setInputFiles('#layout-file', 'package.json');
  await p.waitForFunction(() => /not a Layout Yard/.test(document.getElementById('file-reply').textContent));
  await p.click('#shelf [data-to=' + second + ']');
  await current(second);
  await visible(second);

  // Each button leads to its own mode, and Back returns to the same coach.
  for (const [label, landmark, param] of [
    ['Run the train', '#enter-build', 'view=follow'],
    ['Build', '#run-tab', 'build'],
    ['Track plan', '#show-scenery', 'track'],
  ]) {
    await p.locator(coach(second) + '.go a', { hasText: label }).click();
    await p.waitForSelector(landmark, { state: 'visible', timeout: 20000 });
    assert.ok(p.url().endsWith('?layout=' + second + '&' + param), p.url());
    await p.goBack();
    await p.waitForSelector('#start');
    await current(second);
    await visible(second);
  }
  // The arrow in a layout's header comes back too.
  await p.goto(url + '?layout=' + second + '&track');
  await p.click('.home');
  await p.waitForSelector('#start');
  await current(second);
  console.log('Coaches, turning tables, all layouts, history, help, design steps and links passed.');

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
    await cutout(p, cut);
    for (const id of [...ids, 'new']) {
      if (id !== first) {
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
        const list = document.querySelectorAll('header :is(a, button), #shelf button, .go :is(a, button)');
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
    }
    await shot('size-' + width);
  }
  console.log('Reduced motion and eight window sizes passed.');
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
