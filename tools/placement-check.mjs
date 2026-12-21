// End-to-end checks for the production editor. Coordinates below are CSS
// pixels in the station and overhead views at the specified viewport.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { measureLap, stats } from './lap.mjs';
import { length } from '../src/railway/line.ts';
import { catalogChoices } from '../src/railway/choices.ts';
import { catalog, buildingShelf, peopleShelf } from '../src/railway/catalog.ts';
import { storageKey, original } from '../src/railway/layout.ts';

const dir = '.local/builder';
const shots = process.argv.includes('--shots');
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
const desktop = { width: 1487, height: 1058 };
const failures = [];
let browser, p;
async function page(options = {}) {
  await p?.close();
  p = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, ...options });
  p.setDefaultTimeout(13000);
  p.on('pageerror', (err) => failures.push(err.stack));
  p.on('console', (msg) => {
    if (msg.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|shader error/i.test(msg.text()))
      failures.push(msg.text());
  });
  p.on('requestfailed', (request) => failures.push(request.url()));
}
async function settle() {
  await p.evaluate(() => new Promise(requestAnimationFrame));
  await p.waitForFunction(
    () =>
      getComputedStyle(document.getElementById('boot')).opacity === '0' &&
      document.querySelector('#railway').dataset.settled === 'true' &&
      [...document.querySelectorAll('#place-items img')].every(
        (i) => !i.getClientRects().length || (i.complete && i.naturalWidth),
      ),
  );
  assert.deepEqual(failures, []);
}
async function go(path = '?build') {
  await p.goto(url + path);
  await p.waitForSelector('#boot.ready', { state: 'attached', timeout: 20000 });
  await settle();
}
async function shot(name) {
  if (!shots) return;
  await p.mouse.move(1, 1);
  await settle();
  await p.screenshot({ path: dir + '/' + name + '.png' });
}
const click = (selector) => p.locator(selector).click();
const key = (k) => p.keyboard.press(k);
const tile = (id) => '.tile[data-entry="' + id + '"]';
const shelf = (id) => '#place-items button[data-entry="' + id + '"]';
const tab = (kind) => '#shelf-categories button[data-kind="' + kind + '"]';
const state = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
const piece = async (id) => (await state()).scenery.find((s) => s.id === id);
const label = () => p.textContent('#plot-name');
const last = async () => (await state()).scenery.at(-1);
async function drag(x, y, u, v) {
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(u, v, { steps: 10 });
  await p.mouse.up();
}
async function handleDrag(dx, dy) {
  const r = await p.locator('#rotation-handle').boundingBox();
  assert.ok(r);
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2;
  await drag(x, y, x + dx, y + dy);
}
async function valid() {
  assert.ok(await p.isVisible('#accept-site'));
  assert.ok(await p.isEnabled('#accept-site'), await p.textContent('#plot-problem'));
}
async function populatedLap() {
  await page({ viewport: { width: 1280, height: 800 } });
  await go('?place=cottage');
  // Simulate ordinary additions, including several different building recipes.
  // Leave the original four vehicles and their quality settings intact.
  for (const id of [...buildingShelf, ...peopleShelf, ...peopleShelf, ...peopleShelf]) {
    await click(tab(catalog[id].kind));
    await click(shelf(id));
    await valid();
    await click('#accept-site');
  }
  const populated = await state();
  assert.equal(populated.scenery.filter((s) => s.id.startsWith('piece-')).length, 18);
  await click('#overview');
  await shot('place-populated');
  await go();
  assert.ok(!(await p.isVisible('#storage-warning')));
  await click('#layout-tab');
  assert.equal(await p.locator('.tile[data-entry^="piece-"]').count(), 18);
  await click('#run-tab');
  const run = await measureLap(p);
  assert.ok(run.distance >= length);
  assert.deepEqual(run.sizes, ['1600x1000']);
  console.log(
    'Full lap with nine extra buildings and nine extra figures',
    stats(run.ms),
    run.sizes[0],
    run.gpu,
  );
}
async function onDesktop() {
  await page();
  await go();
  await click('#enter-placement');
  await settle();
  await valid();
  await shot('desk-place');
  assert.equal(await state(), null);
  assert.equal(await label(), 'Cottage');
  assert.equal(await p.locator('#place-items button').count(), buildingShelf.length);
  await click('#cancel-site');
  await settle();
  const landscape = () => p.screenshot({ clip: { x: 550, y: 196, width: 847, height: 469 } });
  const before = await landscape();
  await click(shelf('cottage'));
  await click('#turn-site');
  await key('Enter');
  const first = await last();
  assert.equal(first.model, 'cottage');
  assert.ok(Math.abs(first.pose.yaw - Math.PI / 12) < 1e-6);
  assert.ok(await p.isVisible('#remove-site'));
  const added = await state();
  await key('Control+z');
  assert.equal(await piece(first.id), undefined);
  await key('Control+Shift+z');
  assert.deepEqual(await state(), added);
  assert.equal(await label(), 'Cottage');
  await drag(1142, 283, 1162, 283);
  assert.equal(await p.textContent('#accept-site'), 'Apply');
  await valid();
  assert.deepEqual(await state(), added);
  await click('#accept-site');
  const shifted = await piece(first.id);
  assert.ok(shifted.pose.x > first.pose.x);
  await handleDrag(-35, -36);
  await valid();
  await click('#accept-site');
  const turned = await piece(first.id);
  assert.notEqual(turned.pose.yaw, shifted.pose.yaw);
  await click('#move-site');
  await p.mouse.click(731, 621);
  assert.match(await p.textContent('#plot-problem'), /track/);
  assert.ok(await p.isDisabled('#accept-site'));
  await shot('place-blocked');
  await key('Enter');
  assert.deepEqual(await piece(first.id), turned);
  await click('#find-space');
  await valid();
  await key('Escape');
  assert.deepEqual(await piece(first.id), turned);
  await click('#move-site');
  await click('#overview');
  await settle();
  await shot('place-overhead');
  // From above, move beyond the bend, to the open meadow at the near right corner.
  await p.mouse.click(1188, 604);
  await valid();
  await click('#accept-site');
  const moved = await piece(first.id);
  assert.ok(moved.pose.x > 63 && moved.pose.z > 31);
  await click('#focus-site');
  await click('#edit-site');
  await click('#colors button:nth-child(2)');
  await p.fill('#weather', '42');
  await click('#apply-model');
  const painted = await piece(first.id);
  assert.equal(painted.weather, 42);
  assert.deepEqual(painted.pose, moved.pose);
  await click('#duplicate-site');
  await valid();
  await click('#accept-site');
  const second = await last();
  assert.notEqual(first.id, second.id);
  assert.equal(second.color, painted.color);
  assert.notDeepEqual(second.pose, painted.pose);
  await click('#remove-site');
  assert.equal(await piece(second.id), undefined);
  await click('#undo');
  assert.deepEqual(await piece(second.id), second);
  await click('#remove-site');
  await click('#exit-placement');
  await click('#layout-tab');
  await click(tile(first.id));
  await click('#move-piece');
  await key('Shift+ArrowLeft');
  await valid();
  await key('Enter');
  const nudged = await piece(first.id);
  assert.ok(
    Math.abs(Math.hypot(nudged.pose.x - painted.pose.x, nudged.pose.z - painted.pose.z) - 0.05) < 1e-5,
  );
  await key('Delete');
  assert.equal(await piece(first.id), undefined);
  await click('#exit-placement');
  // A fresh station view should be fully restored, including sun, terrain and trees.
  await click('#enter-placement');
  await click('#cancel-site');
  await settle();
  assert.ok(before.equals(await landscape()), 'The cleared hillside should match the pre-edit image');
  console.log(
    'Building preview, drag, rotation, warnings, edit, duplicate, undo and restoration passed',
  );
}

async function people() {
  await page();
  await go('?place=master');
  await shot('desk-place-master');
  await click('#collapse-shelf');
  assert.equal(await p.isVisible('#place-items'), false);
  await click('#collapse-shelf');
  await settle();
  assert.equal(await p.locator('#place-items button').count(), catalogChoices(peopleShelf).length);
  await valid();
  await click('#accept-site');
  const figure = await last();
  assert.equal(figure.model, 'master');
  assert.equal(figure.pose.y, 1.026);
  await click('#cancel-site');
  // Select the painted figure directly on the platform, independent of the catalog.
  await p.mouse.click(746, 454);
  assert.equal(await label(), 'Stationmaster');
  assert.ok(await p.isVisible('#move-site'));
  await drag(741, 462, 851, 490);
  await valid();
  await key('Shift+r');
  await key('Enter');
  const moved = await piece(figure.id);
  assert.ok(moved.pose.x > figure.pose.x + 0.3);
  assert.ok(Math.abs(moved.pose.yaw + Math.PI / 12) < 1e-6);
  await click('#turn-site');
  assert.ok(Math.abs((await piece(figure.id)).pose.yaw) < 1e-6);
  await click('#duplicate-site');
  await valid();
  await click('#accept-site');
  const copy = await last();
  assert.notEqual(copy.id, figure.id);
  await click('#edit-site');
  await click('#colors button:nth-child(3)');
  await click('#apply-model');
  assert.notEqual((await piece(copy.id)).color, (await piece(figure.id)).color);
  await click('#move-site');
  await key('0');
  await settle();
  await p.mouse.click(1188, 604);
  await valid();
  await key('Enter');
  const onGrass = await piece(copy.id);
  assert.ok(onGrass.pose.x > 63 && onGrass.pose.z > 31 && onGrass.pose.y !== 1.026);
  await key('Home');
  await settle();
  await shot('place-grass');
  await click('#place-light');
  await shot('place-dusk');
  await click('#place-light');
  await click('#search-shelf');
  await p.fill('#find-scenery', 'zzz');
  assert.ok(await p.isVisible('.no-scenery'));
  await click('.no-scenery button');
  await p.fill('#find-scenery', 'porter');
  await key('Enter');
  assert.equal(await label(), 'Porter');
  await valid();
  await click('#accept-site');
  assert.equal((await last()).model, 'porter');
  await click('#search-shelf');
  await click(tab('Buildings'));
  await click(shelf('signal'));
  await valid();
  await key('Escape');
  await click(tab('Wagons'));
  assert.equal(await p.inputValue('#category'), 'Wagons');
  await click('#layout-tab');
  await click(tile('person-1'));
  await click('#more-actions');
  await p.locator('#car-menu').getByRole('button', { name: 'Remove from layout' }).click();
  assert.equal(await piece('person-1'), undefined);
  await click('#undo');
  assert.ok(await piece('person-1'));
  await click('#redo');
  assert.equal(await piece('person-1'), undefined);
  const saved = await state();
  await go();
  assert.ok(!(await p.isVisible('#storage-warning')));
  await click('#layout-tab');
  assert.ok(!(await p.locator(tile('person-1')).count()));
  await click(tile(copy.id));
  await click('#move-piece');
  await click('#cancel-site');
  await click('#remove-site');
  assert.equal(await piece(copy.id), undefined);
  await click('#undo');
  assert.deepEqual(await state(), saved);
  await click('#exit-placement');
  await click('#catalog-tab');
  await p.locator(tile('master')).hover();
  await click(tile('master') + ' + .quick');
  await valid();
  await click('#accept-site');
  assert.equal((await last()).model, 'master');
  await click(shelf('traveler'));
  await valid();
  await click('#accept-site');
  const traveler = await last();
  assert.equal(traveler.style, 'person-3');
  assert.equal(await label(), 'Traveler');
  await click('#edit-site');
  assert.equal(await p.textContent('[data-part="trousers"]'), 'Skirt');
  await click('[data-part="hat"]');
  await p.fill('#color-code', '#abc');
  await p.press('#color-code', 'Enter');
  assert.equal(await p.inputValue('#color-code'), '#aabbcc');
  await click('#apply-model');
  await click('#duplicate-site');
  await valid();
  await click('#accept-site');
  const second = await last();
  assert.equal(second.style, 'person-3');
  assert.equal(second.paints.hat.color, 0xaabbcc);
  assert.notEqual(second.id, traveler.id);
  await go();
  assert.deepEqual(await last(), second);
  console.log('Figures, on-canvas selection, platform to field, search, undo and reload passed');
}

async function fromCatalog() {
  await page();
  await go();
  await click(tile('cottage'));
  await click('#colors button:nth-child(2)');
  await click('[data-part="roof"]');
  await click('#colors button:nth-child(2)');
  await click('#sheens [value="Satin"]');
  await p.selectOption('#patina', 'Moss');
  await p.fill('#weather', '32');
  await click('#save-variant');
  await p.fill('#variant-name', 'Green cottage');
  await click('#save-dialog [type=submit]');
  const saved = await state();
  const custom = saved.variants[0];
  assert.ok(custom && custom.color !== original('cottage').color);
  assert.deepEqual(custom.paints.roof, { color: 0x484c50, sheen: 'Satin' });
  assert.equal(custom.patina, 'Moss');
  await click('#apply-model');
  await valid();
  assert.deepEqual(await state(), saved);
  await click('#accept-site');
  const first = await last();
  assert.equal(first.color, custom.color);
  assert.equal(first.weather, 32);
  assert.deepEqual(first.paints, custom.paints);
  assert.equal(first.patina, 'Moss');
  await click('#next-sites');
  await click(shelf(custom.id));
  await valid();
  await key('Enter');
  const second = await last();
  assert.equal(second.color, custom.color);
  assert.deepEqual(second.paints, first.paints);
  assert.equal(second.patina, first.patina);
  assert.notDeepEqual(first.pose, second.pose);
  await click('#remove-site');
  await click('#exit-placement');
  await click('#layout-tab');
  await click(tile('station-1'));
  await click('#more-actions');
  await p.locator('#car-menu').getByRole('button', { name: 'Rotate' }).click();
  assert.ok(await p.isDisabled('#accept-site'));
  await click('#find-space');
  await valid();
  await click('#cancel-site');
  await click('#remove-site');
  assert.equal(await piece('station-1'), undefined);
  await click('#undo');
  assert.ok(await piece('station-1'));
  await click('#exit-placement');
  await click('#catalog-tab');
  // Drop on the regular Build canvas, then reposition on the overhead view.
  await p.locator(tile('porter')).dragTo(p.locator('#railway'), { targetPosition: { x: 397, y: 315 } });
  assert.equal(await label(), 'Porter');
  await click('#overview');
  await settle();
  await p.mouse.click(1188, 604);
  await valid();
  await click('#accept-site');
  assert.equal((await last()).model, 'porter');
  await click(tab('Buildings'));
  await p.locator(shelf('tower')).dragTo(p.locator('#railway'), { targetPosition: { x: 318, y: 179 } });
  assert.equal(await label(), 'Water tower');
  await valid();
  await click('#accept-site');
  assert.ok((await last()).pose.x < -60);
  await click('#exit-placement');
  await click('#catalog-tab');
  await click(tile('electric'));
  await click('#apply-model');
  const layout = await state();
  assert.equal(layout.train[0].model, 'electric');
  // Load a real previous-format save with no positions or mill.
  const legacy = {
    ...layout,
    scenery: layout.scenery
      .filter((s) => !s.id.startsWith('piece-') && s.id !== 'mill-1')
      .map(({ pose, style, ...copy }) => copy),
  };
  delete legacy.version;
  await p.evaluate(
    ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
    [storageKey, legacy],
  );
  await go('?place=shed');
  assert.equal(await p.isVisible('#storage-warning'), false);
  assert.deepEqual(await state(), legacy);
  await valid();
  await click('#accept-site');
  const upgraded = await state();
  assert.equal(upgraded.version, 2);
  assert.deepEqual(upgraded.train, layout.train);
  assert.deepEqual(upgraded.variants, layout.variants);
  assert.ok((await piece('mill-1')).pose);
  await click(tab('People'));
  await click(shelf('passenger'));
  await valid();
  await click('#accept-site');
  const passenger = await last();
  await click('#run-tab');
  const start = await p.getAttribute('#dot0', 'transform');
  await p.waitForFunction(
    (value) => document.getElementById('dot0').getAttribute('transform') !== value,
    start,
  );
  await click('#enter-build');
  await click('#layout-tab');
  await click(tile(passenger.id));
  await click('#move-piece');
  await key('r');
  await key('Enter');
  await click('#exit-placement');
  const running = await state();
  await go();
  assert.equal(await p.isVisible('#storage-warning'), false);
  await click('#layout-tab');
  assert.ok(await p.locator(tile(passenger.id)).count());
  await click(tile(passenger.id));
  await click('#edit');
  assert.equal(await p.textContent('#model-name'), catalog.passenger.name);
  await click('#back-to-layout');
  assert.deepEqual(running, await state());
  console.log(
    'Variants, station, both catalog drags, existing saves, moving train and persistence passed',
  );
}

async function mobile() {
  await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await go();
  const tap = (selector) => p.locator(selector).tap();
  await tap('#enter-placement');
  await shot('phone-place');
  await tap('#rotation-handle');
  await valid();
  await tap('#accept-site');
  const building = await last();
  assert.ok(building.pose.yaw > 0);
  await tap('#move-site');
  await tap('#overview');
  await settle();
  await shot('phone-overview');
  // Portrait runs the longer side down the screen, with the station to the left.
  await p.locator('#railway').tap({ position: { x: 99, y: 500 } });
  await valid();
  await tap('#accept-site');
  assert.ok((await piece(building.id)).pose.x > 60);
  await tap('#remove-site');
  assert.equal(await piece(building.id), undefined);
  await tap('#undo');
  assert.ok(await piece(building.id));
  await tap('#redo');
  assert.equal(await piece(building.id), undefined);
  await tap(tab('People'));
  await tap(shelf('passenger'));
  await tap('#focus-site');
  await settle();
  await shot('phone-figure');
  await tap('#accept-site');
  const figure = await last();
  assert.equal(figure.model, 'passenger');
  await tap('#turn-site');
  assert.ok((await piece(figure.id)).pose.yaw > 0);
  await tap('#duplicate-site');
  await tap('#accept-site');
  const second = await last();
  await tap('#remove-site');
  assert.equal(await piece(second.id), undefined);
  await tap('#exit-placement');
  await tap('#layout-tab');
  await tap(tile(figure.id));
  await tap('#move-piece');
  await tap('#turn-site');
  await tap('#accept-site');
  await shot('phone-selected');
  await tap('#remove-site');
  assert.equal(await piece(figure.id), undefined);
  await tap('#run-tab');
  await tap('#enter-build');
  await settle();
  console.log('Touch placement, rotation, relocation, duplication, history and removal passed');
}
async function offline() {
  await page({ viewport: { width: 1280, height: 800 } });
  await p.route(/^https?:/, (request) => request.abort());
  await p.goto(pathToFileURL('dist/falkenried.html').href + '?place=master');
  await settle();
  await click('#accept-site');
  await click(tab('Buildings'));
  for (const id of buildingShelf) {
    await click(shelf(id));
    await valid();
    assert.equal(await label(), catalog[id].name);
    await settle();
  }
  await click('#accept-site');
  assert.equal((await last()).model, buildingShelf.at(-1));
  await click('#exit-placement');
  await click('#layout-tab');
  await click(tile('mill-1'));
  await click('#more-actions');
  await p.locator('#car-menu').getByRole('button', { name: 'Duplicate' }).click();
  await valid();
  await click('#accept-site');
  const copy = await last();
  assert.equal(copy.style, 'mill-1');
  await click('#exit-placement');
  await click('#layout-tab');
  await click(tile('mill-1'));
  await click('#more-actions');
  await p.locator('#car-menu').getByRole('button', { name: 'Remove from layout' }).click();
  assert.equal(await piece('mill-1'), undefined);
  await click(tile(copy.id));
  await click('#edit');
  await click('#colors button:nth-child(3)');
  await click('#apply-model');
  assert.notEqual((await piece(copy.id)).color, copy.color);
  await click('#build-help');
  await click('#reset-layout');
  assert.ok((await piece('mill-1')).pose);
  assert.equal(await piece(copy.id), undefined);
  await shot('place-restored');
  console.log(
    'All building previews, original mill, independent copies, reset and portable HTML passed',
  );
}
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  if (process.argv.includes('--lap')) await populatedLap();
  await mobile();
  await offline();
  await fromCatalog();
  await people();
  await onDesktop();
  assert.deepEqual(failures, []);
  console.log('No failed requests or WebGL errors.');
} catch (e) {
  if (p && !p.isClosed() && shots)
    await p.screenshot({ path: dir + '/placement-failed.png' }).catch(() => {});
  if (failures.length) console.error(failures);
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
