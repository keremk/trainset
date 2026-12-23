// Kyoto in Spring on the built site, with its production headers: from the start page to a
// changed train, the track plan, the parts list and the offline file. Pictures: .local/kyoto
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { kyoto } from '../src/project/kyoto.ts';
import { serveSite } from './site.mjs';

const dir = '.local/kyoto';
await mkdir(dir, { recursive: true });
const { origin, close } = await serveSite();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const failures = [];
async function open(address, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1360, height: 850 }, ...options }),
    p = await context.newPage();
  p.setDefaultTimeout(25_000);
  p.on('pageerror', (e) => failures.push(e.stack));
  p.on('console', (m) => m.type() === 'error' && failures.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && failures.push(r.status() + ' ' + r.url()));
  await p.goto(address);
  return p;
}
const ready = (p) => p.waitForSelector('#boot.ready', { state: 'attached' });
const shot = (p, name) => p.screenshot({ path: dir + '/' + name + '.png' });
async function moving(p) {
  const at = () => p.getAttribute('#dot0', 'transform'),
    first = await at();
  await p.waitForFunction((was) => document.getElementById('dot0').getAttribute('transform') !== was, first);
}

const parts = {
  // Start page, ride, every camera
  async ride() {
    const p = await open(origin + '/#kyoto');
    await p.waitForSelector('[data-coach=kyoto] video.playing');
    await shot(p, 'start');
    await p.click('[data-coach=kyoto] .go .main');
    await ready(p);
    assert.equal(await p.title(), 'Kyoto in Spring — Layout Yard');
    assert.equal(await p.textContent('#carname'), 'Shinkansen N700S');
    await moving(p);
    const names = await p.locator('[data-cam]').allTextContents();
    for (const { name } of kyoto.look.cameras.shots) {
      assert.ok(names.some((n) => n.trim() === name), 'No camera for ' + name);
      await p.locator('[data-cam]', { hasText: name }).first().click();
      await p.waitForTimeout(300);
    }
    await shot(p, 'ride');
  },
  // A change in Build stays, under a name of its own
  async build() {
    const p = await open(origin + '/?layout=kyoto&build');
    await ready(p);
    await p.waitForSelector('#workshop .project-switch');
    const saved = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    await p.waitForTimeout(800);
    await p.keyboard.press('Delete');
    await p.waitForFunction((key) => localStorage.getItem(key), kyoto.save);
    const after = await saved();
    // The second entry holds what the layout started from, for a later version of its scenery.
    assert.ok(Object.keys(after).every((key) => [kyoto.save, kyoto.save + '.base'].includes(key)), Object.keys(after).join());
    const cars = JSON.parse(after[kyoto.save]).train.map((c) => c.model);
    assert.equal(cars.length, kyoto.service.length - 1);
    await p.reload();
    await ready(p);
    await p.waitForTimeout(500);
    assert.deepEqual(JSON.parse((await saved())[kyoto.save]).train.map((c) => c.model), cars);
    await shot(p, 'build');
  },
  async track() {
    const p = await open(origin + '/?layout=kyoto&track');
    await p.waitForSelector('#show-scenery');
    assert.equal(await p.textContent('#plan-name'), kyoto.track.title);
    await p.goto(origin + '/?layout=kyoto&parts');
    await p.waitForSelector('#parts');
    const text = await p.textContent('#parts');
    assert.match(text, /53 pieces/);
    assert.match(text, /Doctor Yellow/);
    await shot(p, 'parts');
  },
  async phone() {
    const p = await open(origin + '/?layout=kyoto&view=layout', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    await ready(p);
    const bar = await p.locator('.cameras').boundingBox();
    assert.ok(bar.x >= 0 && bar.x + bar.width <= 390, 'The cameras reach past the screen');
    assert.ok(await p.isVisible('#map'));
    await p.waitForTimeout(700);
    await shot(p, 'phone');
  },
  async offline() {
    const p = await open(pathToFileURL('dist/falkenried.html').href + '?layout=kyoto&view=follow');
    await ready(p);
    await moving(p);
  },
  // Scenery that can't be built needs an answer instead of an empty table.
  async broken() {
    const context = await browser.newContext(),
      p = await context.newPage();
    await p.route('**/assets/files-*.js', async (route) => {
      const body = await (await route.fetch()).text();
      await route.fulfill({ body: body.replace(/export default function ?\(kit\) ?\{/, (start) => start + ' throw 7;'), contentType: 'text/javascript' });
    });
    await p.goto(origin + '/?layout=kyoto');
    await p.waitForFunction(() => /could not be built/.test(document.getElementById('boot').textContent), null, { timeout: 25_000 });
  },
};
try {
  // Two at a time. More would only wait for each other's graphics.
  const queue = Object.entries(parts);
  await Promise.all(
    [0, 1].map(async () => {
      for (let next; (next = queue.shift()); ) {
        await next[1]();
        console.log('✓ ' + next[0]);
      }
    }),
  );
  assert.deepEqual(failures, []);
  console.log('Kyoto in Spring opened from the start page, kept a change and worked offline.');
} finally {
  await browser.close();
  close();
}
