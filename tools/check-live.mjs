// Public smoke test. All edits happen in a fresh, disposable browser context.
import assert from 'node:assert/strict';
import { coachAtRest, overOpenGround, savedLayout, say } from './controls.mjs';
import { chromium } from 'playwright-core';

const origin = 'https://layoutyard.com';
const get = (url) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
const deepLink = '/?place=cottage&view=layout';
for (const from of [
  'https://www.layoutyard.com',
  'http://www.layoutyard.com',
  'http://layoutyard.com',
]) {
  for (const path of [deepLink, '/assets/test.css?version=1']) {
    const response = await get(from + path);
    assert.equal(response.status, 301, 'Expected a permanent redirect from ' + from + path);
    assert.equal(response.headers.get('location'), origin + path);
  }
}
const home = await get(origin + '/');
assert.equal(home.status, 200);
assert.match(home.headers.get('content-type'), /text\/html/);
assert.match(home.headers.get('cache-control'), /max-age=0|no-cache/);
const html = await home.text();
assert.ok(html.includes('rel="canonical" href="' + origin + '/"'));
const bundles = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
assert.ok(bundles.some((path) => path.endsWith('.js')));
assert.ok(bundles.some((path) => path.endsWith('.css')));
await Promise.all(
  bundles.map(async (path) => {
    const resource = await get(origin + '/' + path);
    assert.equal(resource.status, 200, path);
    assert.match(
      resource.headers.get('content-type'),
      path.endsWith('.css') ? /text\/css/ : /javascript/,
    );
    assert.match(resource.headers.get('cache-control'), /immutable/);
    assert.ok((await resource.arrayBuffer()).byteLength > 0);
  }),
);
const preview = await get(origin + '/falkenried.jpg');
assert.equal(preview.status, 200);
assert.match(preview.headers.get('content-type'), /image\/jpeg/);
// The start page fetches each window clip whole and plays it from a blob.
assert.match(home.headers.get('content-security-policy'), /media-src 'self' blob:/);
// The app draws the owner's models and paints itself, and shows those pictures from memory too.
assert.match(home.headers.get('content-security-policy'), /img-src 'self' data: blob:/);
assert.equal((await get(origin + '/third-party.txt')).status, 200);
// Scenery code runs in a room of its own, without the site's address or any network.
const box = await get(origin + '/box');
assert.equal(box.status, 200);
assert.equal(
  box.headers.get('content-security-policy'),
  "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:",
);
// The connector answers on this host. pnpm check:connector --live designs a whole layout with it.
const connect = await get(origin + '/mcp');
assert.equal(connect.status, 200);
assert.match(await connect.text(), /Layout Yard connector/);
assert.equal((await get(origin + '/falkenried.html')).status, 404);
assert.equal((await get(origin + '/.vite/manifest.json')).status, 404);
assert.equal((await get(origin + '/assets/missing.js')).status, 404);
console.log('Verified both HTTPS hosts, redirects, bundles, caching, link preview, notices and 404s.');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (r) => {
    // Leaving a page cancels the pictures it is still loading.
    const { errorText } = r.failure();
    if (errorText !== 'net::ERR_ABORTED') errors.push(errorText + ' ' + r.url());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  const saved = () => savedLayout(page);
  const moving = async () => {
    const start = await page.getAttribute('#dot0', 'transform');
    await page.waitForFunction(
      (first) => document.getElementById('dot0').getAttribute('transform') !== first,
      start,
    );
  };
  await page.goto('https://www.layoutyard.com' + deepLink);
  assert.equal(page.url(), origin + deepLink);
  await page.waitForSelector('#workshop.carrying');
  assert.match(await say(page), /^Cottage/);
  assert.equal(await saved(), null);
  await page.waitForTimeout(1200);
  const ground = await overOpenGround(page);
  await page.mouse.click(ground.x, ground.y);
  await page.waitForURL(/layout=copy-/);
  const copy = (await saved()).scenery.at(-1);
  assert.equal(copy.model, 'cottage');
  // The change went into a copy of its own.
  const own = new URL(page.url()).searchParams.get('layout');
  assert.match(own, /^copy-/);
  await page.goto(origin + '/');
  await page.click('#shelf [data-to=lapland]');
  await page.waitForSelector('[data-coach=lapland] video.playing');
  await page.click('#shelf [data-to=' + own + ']');
  await coachAtRest(page, own);
  await page.click('[data-coach=' + own + '] .go .main');
  await page.waitForSelector('#boot.ready', { state: 'attached' });
  assert.deepEqual((await saved()).scenery.at(-1), copy);
  await moving();
  console.log('The public site opened, saved a cottage, played its clip and ran the train in Chrome.');

  // Exercise the on-demand bundles through the same links visitors use.
  await page.click('#desk .home');
  await page.click('#open-yard');
  await page.click('#wall [data-to=bernina]');
  await page.click('[data-coach=bernina] .go a:has-text("Track plan")');
  await page.waitForSelector('#show-scenery');
  assert.equal(await page.textContent('#plan-name'), 'High Crossing');
  await page.click('[data-view=follow]');
  await page.click('#show-scenery');
  await page.waitForSelector('#boot.ready', { state: 'attached' });
  assert.equal(await page.getAttribute('[data-cam=follow]', 'aria-pressed'), 'true');
  assert.equal(await page.textContent('#carname'), 'Allegra ABe 8/12');
  assert.equal(await page.locator('#dots circle').count(), 5);
  await moving();
  for (let i = 0; i < 3; i++) await page.click('#next');
  assert.equal(await page.textContent('#carname'), 'Bernina Panorama 1');
  // The copy is still there while another layout is open.
  const kept = await page.evaluate((id) => JSON.parse(localStorage.getItem('layoutyard.project.' + id)), own);
  assert.deepEqual(kept.scenery.at(-1), copy);
  assert.deepEqual(errors, []);
  console.log(
    'High Crossing opened from All layouts. Follow ran on the Allegra and switched to a panorama coach.',
  );

  // Its scenery is built in the box, which has an address and headers of its own.
  for (const [id, engine] of [
    ['lapland', 'Santa Express engine'],
    ['kyoto', 'Shinkansen N700S'],
    ['montana', 'Ten-wheeler No. 328'],
    ['falkenried-1945', 'Class 52 war locomotive'],
  ]) {
    await page.click('#desk .home');
    await page.click(`#shelf [data-to=${id}]`);
    await coachAtRest(page, id);
    await page.click(`[data-coach=${id}] .go .main`);
    await page.waitForSelector('#boot.ready', { state: 'attached' });
    assert.equal(await page.textContent('#carname'), engine);
    await moving();
    assert.deepEqual(errors, []);
  }
  console.log('Christmas in Lapland, Kyoto in Spring, Montana Steam, 1905 and Falkenried 1945 built their scenery and ran their trains.');
} finally {
  await browser.close();
}
