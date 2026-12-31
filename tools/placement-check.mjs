// End-to-end checks of placing in Build: looking around, choosing what stands on the table, a model in
// the hand, moving, turning, undo, painted models, saved layouts, touch and the portable file. Run after pnpm build.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { measureLap, stats } from './lap.mjs';
import { length } from '../src/railway/line.ts';
import { builtIn, catalog, buildingModels, peopleModels } from '../src/railway/catalog.ts';
import { storageKey, original } from '../src/railway/layout.ts';
import { setOf } from '../src/catalog/sets.ts';
import { modelsName } from '../src/catalog/layout-models.ts';
import { act, chosenPiece, controls, inFront, onTable, overOpenGround, ownKey, pictured, savedLayout, savedPaint, say, swapEngine } from './controls.mjs';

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
      document.querySelector('#railway').dataset.settled === 'true',
  );
  await p.waitForFunction(pictured, '#row');
  assert.deepEqual(failures, []);
}
// Without a path it opens what is open once more: the starter, or the copy that the first change made.
async function go(path) {
  const id = new URL(p.url()).searchParams.get('layout');
  await p.goto(url + (path ?? (id ? '?layout=' + id + '&build' : '?build')));
  await p.waitForSelector('#boot.ready', { state: 'attached', timeout: 20000 });
  await settle();
}
async function shot(name) {
  if (!shots) return;
  await settle();
  await p.screenshot({ path: dir + '/' + name + '.png' });
}
const ui = () => controls(p);
const click = (selector) => p.locator(selector).click();
const key = (k) => p.keyboard.press(k);
const state = () => savedLayout(p);
const piece = async (id) => (await state()).scenery.find((s) => s.id === id);
const last = async () => {
  await p.waitForURL(/layout=copy-/);
  return (await state()).scenery.at(-1);
};
const added = async () => ((await state())?.scenery ?? []).filter((s) => s.id.startsWith('piece-')).length;
const chosen = () => p.textContent('#tag b');
const holding = () => p.locator('#workshop.carrying').count();
const inHand = async () => {
  await p.waitForSelector('#workshop.carrying');
  // The ground lights up once it has been searched, and the camera has come closer.
  await p.waitForFunction(() => document.querySelector('#say').innerText.includes('should stand'));
  await p.waitForTimeout(800);
};
// Take a model from the row and put it down on open ground.
async function place(id, where) {
  const n = await added();
  await (await inFront(p, id)).click();
  await inHand();
  const at = await overOpenGround(p, where);
  await p.mouse.click(at.x, at.y);
  await p.waitForSelector('#workshop:not(.carrying)');
  await p.waitForURL(/layout=copy-/);
  assert.equal(await added(), n + 1, id + ' was placed');
  await p.waitForSelector('#tag:not([hidden])');
  return last();
}
async function drag(from, by) {
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  await p.mouse.move(from.x + by.x, from.y + by.y, { steps: 12 });
  await p.waitForTimeout(150);
  await p.mouse.up();
}
const near = (a, b, by = 1e-6) => Math.abs(a - b) < by;

async function onDesktop() {
  await page();
  await go();
  const view = () => p.screenshot({ clip: { x: 200, y: 120, width: 1087, height: 480 } });
  // The greeting leaves by itself.
  await p.waitForSelector('#say', { state: 'hidden' });
  await settle();
  const before = await view();
  // Taking a model and putting it back changes nothing.
  await (await inFront(p, 'cottage')).click();
  await inHand();
  assert.match(await say(p), /^Cottage: click where it should stand/);
  await overOpenGround(p);
  await shot('desk-carry');
  await key('Escape');
  assert.equal(await holding(), 0);
  await p.mouse.move(1, 1);
  await p.waitForTimeout(800);
  await settle();
  assert.ok(before.equals(await view()), 'The table looks as before after putting a model back');
  assert.equal(await state(), null);

  const first = await place('cottage');
  assert.equal(first.model, 'cottage');
  assert.equal(await chosen(), 'Cottage');
  await shot('desk-placed');
  const placed = await state();
  await key('Control+z');
  assert.equal(await piece(first.id), undefined);
  await key('Control+Shift+z');
  assert.deepEqual(await state(), placed);
  assert.equal(await chosen(), 'Cottage');
  // Turn it by a click on its handle, or with the keys
  const turned = async () => (await piece(first.id)).pose.yaw;
  let yaw = first.pose.yaw;
  for (const [press, by] of [
    [() => click('#rotation-handle'), 1],
    [() => key('r'), 1],
    [() => key('Shift+r'), -1],
  ]) {
    await press();
    const now = await turned();
    // A place between trees may leave no room to turn. Then it stays, and says so.
    if (near(now, yaw)) assert.match(await say(p), /no room to turn/);
    else assert.ok(near(Math.cos(now - yaw - (by * Math.PI) / 12), 1, 1e-4), 'Turned by a step');
    yaw = now;
  }
  // Take it up and put it down somewhere else. It stays chosen, so that it can be turned.
  const start = (await piece(first.id)).pose;
  await key('m');
  await inHand();
  assert.match(await say(p), /^Cottage: click where it should stand/);
  const other = await overOpenGround(p, { x: 0.62, y: 0.4 });
  await p.mouse.click(other.x, other.y);
  assert.equal(await holding(), 0);
  assert.equal(await chosen(), 'Cottage');
  const shifted = (await piece(first.id)).pose;
  assert.ok(Math.hypot(shifted.x - start.x, shifted.z - start.z) > 0.3, 'Moved to another place');
  // Take it up again and set it down with the keyboard.
  await act(p, 'Move').click();
  await inHand();
  await key('Escape');
  assert.deepEqual((await piece(first.id)).pose, shifted);
  await key('Shift+ArrowLeft');
  await p.waitForSelector('#workshop.carrying');
  await key('Enter');
  if (await holding()) {
    // It stood close to something on that side.
    await key('Shift+ArrowRight');
    await key('Shift+ArrowRight');
    await key('Enter');
  }
  const nudged = (await piece(first.id)).pose;
  assert.ok(near(Math.hypot(nudged.x - shifted.x, nudged.z - shifted.z), 0.05, 1e-4), 'Moved by half a millimeter');
  // Paint it
  await act(p, 'Paint').click();
  assert.equal(await p.textContent('#apply-model'), 'Apply to this building');
  await click('#colors button:nth-child(2)');
  await addLayer('Rain', 42);
  await click('#apply-model');
  const painted = await piece(first.id);
  assert.deepEqual(painted.wear.coats, { Rain: 42 });
  assert.deepEqual(painted.pose, nudged);
  // Off the table, and back with one click
  await act(p, 'Take off').click();
  assert.equal(await piece(first.id), undefined);
  assert.match(await say(p), /Cottage is off the table/);
  await click('#say button');
  assert.deepEqual(await piece(first.id), painted);
  // A different building instead of it stands the way it stood.
  await key('Delete');
  assert.equal(await piece(first.id), undefined);
  const second = await place('house');
  assert.equal(second.model, 'house');
  assert.ok(near(second.pose.yaw, painted.pose.yaw), 'In the direction of the one before');
  while (await p.isEnabled('#undo')) await click('#undo');
  await key('Escape');
  await key('0');
  await p.mouse.move(1, 1);
  await p.waitForTimeout(3200);
  await settle();
  // The hillside is as it was, with its trees and shadows.
  assert.ok(before.equals(await view()), 'The cleared hillside should match the image from before');
  console.log('Placing, moving, turning, keys, paint, another building instead, undo and restoration passed');
}

// Keys, wheel and drags always move the camera, and nothing else.
async function around() {
  await page();
  await go();
  await onTable(p, 'Station');
  const saved = await state();
  // The tag stays above the station, so it shows how the camera moves.
  const spot = async () => {
    await p.waitForTimeout(500);
    const { x, y, width, height } = await p.locator('#tag').boundingBox();
    return { x: x + width / 2, y: y + height };
  };
  const hold = async (k, ms = 260) => {
    await p.keyboard.down(k);
    await p.waitForTimeout(ms);
    await p.keyboard.up(k);
    return spot();
  };
  const home = async () => {
    await key('0');
    await p.waitForSelector('#whole-table', { state: 'hidden' });
    await p.waitForTimeout(500);
    return spot();
  };
  const start = await home();
  let at = await hold('d');
  assert.ok(at.x < start.x - 15, 'D moves to the right over the table: ' + [start.x, at.x]);
  assert.ok(await p.isVisible('#whole-table'));
  assert.ok((await hold('a', 520)).x > at.x + 30, 'A moves to the left');
  await home();
  at = await hold('s');
  assert.ok(at.y < start.y - 8, 'S moves towards the viewer: ' + [start.y, at.y]);
  assert.ok((await hold('w', 520)).y > at.y + 15, 'W moves away');
  await home();
  const [left, right] = [await hold('q'), (await home(), await hold('e'))];
  assert.ok(Math.hypot(left.x - right.x, left.y - right.y) > 40, 'Q and E turn the table both ways');
  assert.deepEqual(await home(), start);
  // The wheel goes to what is under the pointer.
  const box = await chosenPiece(p);
  await p.mouse.move(box.x, box.y);
  for (let i = 0; i < 5; i++) await p.mouse.wheel(0, -160);
  at = await spot();
  const near = await chosenPiece(p);
  assert.ok(Math.hypot(near.x - box.x, near.y - box.y) < 130, 'The station stays near the pointer');
  assert.ok(await p.isVisible('#whole-table'));
  await home();
  // Letters go into the search field, not to the camera.
  await key('/');
  await p.keyboard.type('was');
  assert.equal(await p.inputValue('#find-model'), 'was');
  await key('Escape');
  await key('Escape');
  await onTable(p, 'Station');
  assert.ok(await p.isHidden('#whole-table'));

  // A drag turns the table, even when it starts on what is chosen, and lets go of nothing.
  const on = await home();
  await drag(await chosenPiece(p), { x: 90, y: 0 });
  assert.notDeepEqual(await spot(), on);
  assert.deepEqual(await state(), saved);
  assert.equal(await holding(), 0);
  assert.equal(await chosen(), 'Station');
  await home();
  // A click beside the models lets go. The land has no name.
  await p.mouse.click(1300, 160);
  assert.ok(await p.isHidden('#tag'));
  assert.ok(await p.isHidden('#label'));

  // With a model in the hand, everything still looks around.
  await (await inFront(p, 'cottage')).click();
  await inHand();
  await overOpenGround(p);
  const seen = () => p.screenshot({ clip: { x: 20, y: 90, width: 200, height: 160 } });
  let was = await seen();
  await p.keyboard.down('a');
  await p.waitForTimeout(200);
  await p.keyboard.up('a');
  assert.equal(await holding(), 1);
  assert.ok(!was.equals(await seen()), 'A moves over the table with a model in the hand');
  was = await seen();
  await drag({ x: 1200, y: 260 }, { x: -70, y: 10 });
  assert.equal(await holding(), 1, 'A drag puts nothing down');
  assert.equal(await added(), 0);
  assert.ok(!was.equals(await seen()), 'A drag turns the table with a model in the hand');
  // Without room it stays in the hand, and says what is in the way.
  let blocked;
  for (let i = 0; i < 200 && !blocked; i++) {
    await p.mouse.move(300 + ((i * 197) % 900), 200 + ((i * 113) % 420));
    blocked = await p.evaluate(() => document.querySelector('#railway').classList.contains('blocked'));
  }
  await p.mouse.down();
  await p.mouse.up();
  assert.equal(await holding(), 1);
  assert.match(await say(p), /Cottage: no room there\. \w+/);
  // A hand that slips a little still puts it down.
  const free = await overOpenGround(p);
  await p.mouse.down();
  await p.mouse.move(free.x + 3, free.y + 2, { steps: 2 });
  const room = await p.evaluate(() => !document.querySelector('#railway').classList.contains('blocked'));
  await p.mouse.up();
  assert.equal(await holding(), room ? 0 : 1);
  if (room) await p.waitForURL(/layout=copy-/);
  assert.equal(await added(), room ? 1 : 0);
  console.log('W A S D, Q and E, the wheel and drags look around, with and without a model in the hand');
}

// Whatever can be put on the table can be chosen there: animals, people, and those who are on their way.
async function alive() {
  await page();
  await go();
  await onTable(p, 'Grazing sheep');
  await shot('desk-sheep');
  assert.equal((await place('grazingSheep')).model, 'grazingSheep');
  assert.equal(await chosen(), 'Grazing sheep');
  await key('Escape');
  // Someone with a way stands still while the table is built. Taken up and put back, nothing has changed.
  await onTable(p, 'Cyclist');
  const before = await state();
  await act(p, 'Move').click();
  await inHand();
  await key('Escape');
  assert.deepEqual(await state(), before);
  await act(p, 'Take off').click();
  assert.equal(await piece('cyclist-1'), undefined);
  await click('#undo');
  assert.ok(await piece('cyclist-1'));
  // A save from the time when the sheep were part of the land gets them, except where someone has built.
  const saved = await state(),
    sheep = saved.scenery.find((s) => s.id === 'sheep-3');
  const old = { version: 2, train: saved.trains[0].cars, variants: [], scenery: [...saved.scenery.filter((s) => !/^(sheep|cyclist|piece)-/.test(s.id)), { ...original('porter'), id: 'piece-1', pose: sheep.pose }] };
  await p.evaluate(([key, save]) => {
    localStorage.removeItem(key + '.base');
    localStorage.setItem(key, JSON.stringify(save));
  }, [storageKey, old]);
  // It becomes a copy, like a change made today.
  await go('?build');
  assert.equal(await p.evaluate((key) => localStorage.getItem(key), storageKey), null);
  assert.equal(await p.locator('#workshop .project-switch').innerText(), 'My Falkenried 2');
  assert.equal(await p.isVisible('#storage-warning'), false);
  const now = await state();
  assert.equal(now.scenery.filter((s) => s.id.startsWith('sheep-')).length, 18);
  assert.ok(now.scenery.some((s) => s.id === 'cyclist-1'));
  assert.ok(now.scenery.some((s) => s.id === 'piece-1'));
  assert.equal(now.scenery.some((s) => s.id === 'sheep-3'), false);
  console.log('Sheep and the cyclist on the table, and saves from before they were models passed');
}

async function people() {
  await page();
  await go('?place=master');
  await inHand();
  await shot('desk-place-master');
  const ground = await overOpenGround(p);
  await p.mouse.click(ground.x, ground.y);
  const figure = await last();
  assert.equal(figure.model, 'master');
  assert.equal(await chosen(), 'Stationmaster');
  // Pull a person out of the row onto the table, in one drag.
  await inFront(p, 'traveler');
  await p.waitForTimeout(700);
  const start = await (await inFront(p, 'traveler')).boundingBox();
  await p.mouse.move(start.x + start.width / 2, start.y + 40);
  await p.mouse.down();
  await p.mouse.move(start.x + start.width / 2, start.y - 60, { steps: 6 });
  await inHand();
  await overOpenGround(p, { x: 0.4, y: 0.5 });
  await p.waitForTimeout(100);
  await p.mouse.up();
  const traveler = await last();
  assert.equal(traveler.model, 'passenger');
  assert.equal(traveler.style, 'person-3');
  assert.equal(await chosen(), 'Traveler');
  await act(p, 'Paint').click();
  assert.equal(await p.textContent('[data-part="trousers"]'), 'Skirt');
  await click('[data-part="hat"]');
  await p.fill('#color-code', '#abc');
  await p.press('#color-code', 'Enter');
  assert.equal(await p.inputValue('#color-code'), '#aabbcc');
  await click('#apply-model');
  assert.equal((await piece(traveler.id)).paints.hat.color, 0xaabbcc);
  await key('Home');
  await settle();
  await shot('place-person');
  await click('#build-light');
  await shot('place-dusk');
  await click('#build-light');
  // Search, with the keys only
  await key('/');
  await p.keyboard.type('porter');
  assert.equal(await p.locator('#row .model').count(), 1);
  await p.locator('#row .model > button:first-child').press('Enter');
  await p.waitForSelector('#workshop.carrying');
  assert.match(await say(p), /arrow keys move it, Enter puts it down/);
  await p.waitForTimeout(900);
  await key('ArrowRight');
  await key('ArrowLeft');
  await key('Enter');
  assert.equal(await holding(), 0);
  assert.equal((await last()).model, 'porter');
  await p.fill('#find-model', '');
  const saved = await state();
  await go();
  assert.ok(!(await p.isVisible('#storage-warning')));
  assert.deepEqual(await state(), saved);
  // What came with the layout can leave, too.
  await onTable(p, 'Station');
  await act(p, 'Take off').click();
  assert.equal(await piece('station-1'), undefined);
  await click('#undo');
  assert.deepEqual(await state(), saved);
  console.log('Figures, a drag out of the row, paint, search by keys and reload passed');
}

async function addLayer(name, amount) {
  await click('#layers .more');
  await p.locator('#layers .extra').filter({ hasText: name }).click();
  await ui().slide('#layer-amount', amount);
}
async function saves() {
  await page();
  await go();
  // A painted model stands in front with the others and goes onto the table as often as wanted.
  const house = await inFront(p, 'cottage');
  await house.hover();
  await house.locator('xpath=..').locator('.about').click();
  await p.locator('.card').getByRole('button', { name: 'Paint', exact: true }).click();
  await click('#colors button:nth-child(2)');
  await click('[data-part="roof"]');
  await click('#colors button:nth-child(2)');
  await click('#sheens [value="Satin"]');
  // Two layers, one after the other
  await addLayer('Moss', 32);
  await addLayer('Soot', 20);
  await click('#save-variant');
  await p.fill('#variant-name', 'Green cottage');
  await click('#save-dialog [type=submit]');
  const saved = await state();
  const [custom] = await savedPaint(p);
  assert.ok(custom && custom.color !== original('cottage').color);
  assert.deepEqual(custom.paints.roof, { color: 0x484c50, sheen: 'Satin' });
  assert.deepEqual(custom.wear.coats, { Moss: 32, Soot: 20 });
  await click('#apply-model');
  await inHand();
  assert.deepEqual(await state(), saved);
  const at = await overOpenGround(p);
  await p.mouse.click(at.x, at.y);
  const first = await last();
  assert.equal(first.color, custom.color);
  assert.deepEqual(first.paints, custom.paints);
  assert.deepEqual(first.wear.coats, custom.wear.coats);
  const second = await place(custom.id, { x: 0.65, y: 0.45 });
  assert.equal(second.color, custom.color);
  assert.deepEqual(second.paints, first.paints);
  assert.notDeepEqual(first.pose, second.pose);
  // A model from another layout, whose shape is built when it's first needed
  await p.evaluate(([key, ids]) => {
    const kept = JSON.parse(localStorage.getItem(key))?.added ?? [];
    localStorage.setItem(key, JSON.stringify({ added: [...kept, ...ids] }));
    window.dispatchEvent(new StorageEvent('storage', { key }));
  }, [modelsName(await ownKey(p)), ['lapland/candle-stall', 'kyoto/monk']]);
  const guest = await place('kyoto/monk');
  assert.equal(guest.model, 'kyoto/monk');
  await swapEngine(p, 'electric');
  const layout = await state();
  assert.equal(layout.trains[0].cars[0].model, 'electric');

  // Load a real previous-format save with no positions or mill.
  const legacy = {
    train: layout.trains[0].cars,
    variants: [{ ...original('tank'), id: 'variant-1', name: 'Dairy wagon', color: 0xe6d6ad }],
    scenery: layout.scenery
      .filter((s) => !s.id.startsWith('piece-') && s.id !== 'mill-1')
      .map(({ pose, style, ...copy }) => copy),
  };
  await p.evaluate(([key, save]) => localStorage.setItem(key, JSON.stringify(save)), [storageKey, legacy]);
  await go('?place=shed');
  assert.equal(await p.isVisible('#storage-warning'), false);
  await inHand();
  const spot = await overOpenGround(p);
  await p.mouse.click(spot.x, spot.y);
  const upgraded = await state();
  assert.equal(upgraded.version, 3);
  assert.deepEqual(upgraded.trains, layout.trains);
  assert.deepEqual((await savedPaint(p)).map((c) => c.name), ['Green cottage', 'Dairy wagon']);
  assert.ok((await piece('mill-1')).pose);
  // Run and come back. What was placed is still there.
  await click('#run-tab');
  const start = await p.getAttribute('#dot0', 'transform');
  await p.waitForFunction((value) => document.getElementById('dot0').getAttribute('transform') !== value, start);
  await click('#enter-build');
  await settle();
  const running = await state();
  await go();
  assert.equal(await p.isVisible('#storage-warning'), false);
  assert.deepEqual(running, await state());
  console.log('Variants, models of other layouts, existing saves, a moving train and persistence passed');
}

async function mobile() {
  await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await go();
  const tap = (selector) => p.locator(selector).tap();
  // Tap a model, then tap the ground. Without a pointer, the lit ground is read from the picture of the page.
  const put = async (id) => {
    const n = await added();
    await (await inFront(p, id)).tap();
    await inHand();
    for (let i = 0; i < 40 && (await holding()); i++) {
      const [x, y] = [60 + ((i * 97) % 270), 260 + ((i * 151) % 380)];
      await p.touchscreen.tap(x, y);
      await p.waitForTimeout(60);
    }
    assert.equal(await added(), n + 1, id + ' was placed by touch');
    return last();
  };
  const building = await put('cottage');
  assert.equal(building.model, 'cottage');
  await p.waitForTimeout(700);
  await shot('phone-placed');
  const { yaw } = building.pose;
  await tap('#rotation-handle');
  if (near((await piece(building.id)).pose.yaw, yaw)) assert.match(await say(p), /no room to turn/);
  await act(p, 'Take off').tap();
  assert.equal(await piece(building.id), undefined);
  await tap('#undo');
  assert.ok(await piece(building.id));
  await tap('#redo');
  assert.equal(await piece(building.id), undefined);
  const figure = await put('passenger');
  await p.waitForTimeout(700);
  await shot('phone-figure');
  await act(p, 'Move').tap();
  await inHand();
  // Without a keyboard it turns with the buttons beside its name.
  await p.locator('#say').getByRole('button', { name: /^Turn it left/ }).tap();
  assert.equal(await holding(), 1);
  await p.locator('#say').getByRole('button', { name: 'Put back' }).tap();
  assert.equal(await holding(), 0);
  assert.equal((await last()).id, figure.id);
  await tap('#whole-table');
  await p.waitForSelector('#whole-table', { state: 'hidden' });
  await tap('#line [data-does=everything]');
  await p.waitForTimeout(700);
  await p.locator('#everything .model button').first().tap();
  await p.waitForSelector('.card:not([hidden])');
  await tap('.card .x');
  await tap('#everything [data-does=close]');
  await tap('#run-tab');
  await tap('#enter-build');
  await settle();
  console.log('Touch placement, turning, history and removal passed');
}

async function offline() {
  await page({ viewport: { width: 1280, height: 800 } });
  await p.route(/^https?:/, (request) => request.abort());
  await p.goto(pathToFileURL('dist/falkenried.html').href + '?place=master');
  await settle();
  await inHand();
  const at = await overOpenGround(p);
  await p.mouse.click(at.x, at.y);
  await p.waitForURL(/layout=copy-/);
  assert.equal((await last()).model, 'master');
  // Models of other layouts come from the catalog, which works without a network, too.
  await click('#line [data-does=catalog]');
  await p.waitForSelector('#catalog[open] .model');
  const others = [...buildingModels, ...peopleModels].filter((id) => setOf(id) !== 'falkenried');
  for (const kind of ['Buildings', 'People']) {
    await click('#index [data-value=' + kind + ']');
    for (let end = false; !end; ) {
      const put = p.locator('.hall .model .add[aria-pressed=false]').first();
      while (await put.count()) await put.click({ force: true });
      // Rows further down join the page as they come into view.
      end = await p.locator('#results').evaluate((wall) => {
        const end = wall.scrollTop + wall.clientHeight >= wall.scrollHeight - 2;
        wall.scrollBy(0, 500);
        return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(end))));
      });
    }
  }
  await click('#catalog .leave');
  await p.waitForSelector('#catalog', { state: 'hidden' });
  // Every one of them can be taken in the hand, or says that the table has no room for it.
  const without = [];
  for (const id of others) {
    await (await inFront(p, id)).click();
    const { name } = catalog[id];
    await p.waitForFunction((name) => document.querySelector('#say:not([hidden])')?.innerText.includes(name), name);
    await p.waitForFunction(
      () => document.querySelector('#say').innerText.startsWith('There is no open ground') || document.querySelector('#railway').dataset.settled === 'true',
    );
    if ((await say(p)).startsWith('There is no')) without.push(id);
    else await key('Escape');
    assert.equal(await holding(), 0);
    assert.deepEqual(failures, []);
  }
  console.log('No room on this small table for', without.length, 'of', others.length);
  assert.ok(without.length < others.length / 2);
  const copy = await place('cottage');
  await act(p, 'Paint').click();
  await click('#colors button:nth-child(3)');
  await click('#apply-model');
  assert.notEqual((await piece(copy.id)).color, copy.color);
  await click('#build-help');
  await click('#reset-layout');
  assert.ok((await piece('mill-1')).pose);
  assert.equal(await piece(copy.id), undefined);
  await shot('place-restored');
  console.log('Every model of every layout, painting, reset and portable HTML passed');
}

async function populatedLap() {
  await page({ viewport: { width: 1280, height: 800 } });
  await go();
  // Simulate ordinary additions, including several different building recipes.
  // Leave the original four vehicles and their quality settings intact.
  const known = (list) => list.filter((id) => builtIn.has(id));
  let n = 0;
  for (const id of [...known(buildingModels), ...known(peopleModels), ...known(peopleModels), ...known(peopleModels)]) {
    await place(id, { x: 0.3 + ((n * 7) % 10) / 20, y: 0.3 + ((n * 3) % 10) / 25 }).then(
      () => n++,
      () => key('Escape'),
    );
    await key('Escape');
  }
  await key('0');
  await shot('place-populated');
  await go();
  assert.ok(!(await p.isVisible('#storage-warning')));
  assert.equal(await added(), n);
  await click('#run-tab');
  const run = await measureLap(p);
  assert.ok(run.distance >= length);
  assert.deepEqual(run.sizes, ['1600x1000']);
  console.log('Full lap with', n, 'extra buildings and figures', stats(run.ms), run.sizes[0], run.gpu);
}
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  if (process.argv.includes('--lap')) await populatedLap();
  // "--only=alive,people" runs only these parts.
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
  for (const part of [mobile, offline, saves, people, around, alive, onDesktop]) if (!only || only.includes(part.name)) await part();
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
