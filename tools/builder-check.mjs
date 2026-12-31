// Run after pnpm build. Exercises the shipped UI via real pointer, keyboard and touch events.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { catalog, isVehicle, listed, originalTrain } from '../src/railway/catalog.ts';
import { catalogChoices } from '../src/railway/choices.ts';
import { setOf } from '../src/catalog/sets.ts';
import { projects } from '../src/railway/projects.ts';
import { partsFor } from '../src/railway/finish.ts';
import { storiesFor } from '../src/railway/stories.ts';
import { modelsName } from '../src/catalog/layout-models.ts';
import { act, controls, cutout, inFront, onTable, pictured, savedLayout, savedPaint, say, swapEngine } from './controls.mjs';

const dir = '.local/builder';
const shots = process.argv.includes('--shots');
const allModels = process.argv.includes('--models');
const lap = process.argv.includes('--lap');
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser, p;
const failures = [];
const pick = async (id) => (await inFront(p, id)).click();
// The card with everything about a model, and from there to its paint
const about = async (id) => {
  const model = await inFront(p, id);
  await model.hover();
  await model.locator('xpath=..').locator('.about').click();
  await p.waitForSelector('.card:not([hidden])');
};
const paint = async (id) => {
  await about(id);
  await p.locator('.card').getByRole('button', { name: 'Paint', exact: true }).click();
  await p.waitForSelector('#model-view', { state: 'visible' });
};
const trains = () => click('#line [data-kind=Trains]');
const car = (id) => '#coupled .car[data-car="' + id + '"]';
// The train in front, from the locomotive on
const models = () =>
  p.locator('#coupled .car').evaluateAll((all) =>
    all.sort((a, b) => b.style.zIndex - a.style.zIndex).map((n) => JSON.parse(n.dataset.finish)[0]),
  );
const chosenCar = () => p.locator('#coupled .car[aria-pressed=true]').getAttribute('data-car');
const state = () => savedLayout(p);
const said = async () => (await say(p)).replace(/\s+/g, ' ');
const motion = () => p.getAttribute('#dot0', 'transform');
// Measuring again can round a midpoint either way on the two-decimal map.
// For example at 32.555 m the same stop displays x = 6.45 or 6.44.
function assertSameStop(before, after) {
  const marker = (value) => {
    const match = /^translate\((-?\d+\.\d{2}) (-?\d+\.\d{2})\)$/.exec(value);
    assert.ok(match, 'Expected a map position, got ' + value);
    return match.slice(1).map((n) => Math.round(Number(n) * 100));
  };
  const [x, z] = marker(before);
  const [nextX, nextZ] = marker(after);
  assert.ok(Math.hypot(nextX - x, nextZ - z) <= 1, 'Train moved from ' + before + ' to ' + after);
}
const ui = () => controls(p);
const click = (selector) => p.locator(selector).click();
async function ready() {
  await p.waitForSelector('#boot.ready', { state: 'attached', timeout: 20000 });
  await p.waitForFunction(() => getComputedStyle(document.getElementById('boot')).opacity === '0');
}
async function settle() {
  // Give the scene a frame to invalidate the previous camera's still.
  await p.evaluate(() => new Promise(requestAnimationFrame));
  await p.waitForFunction(() => document.querySelector('#railway').dataset.settled === 'true');
  await p.waitForFunction(pictured, '#workshop');
  assert.deepEqual(failures, []);
}
async function shot(name) {
  if (!shots) return;
  await p.mouse.move(1, 1);
  await p.screenshot({ path: dir + '/' + name + '.png' });
}
function monitor(page) {
  page.setDefaultTimeout(13000);
  page.on('pageerror', (err) => failures.push(err.stack));
  page.on('console', (message) => {
    if (message.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|shader error/i.test(message.text()))
      failures.push(message.text());
  });
  page.on('requestfailed', (request) => failures.push(request.failure()?.errorText + ' ' + request.url()));
}
// The catalog opens over the layout. What is added there stands in front of the table, and nothing else changes.
async function fromCatalog() {
  await trains();
  const before = await models(),
    first = await p.textContent('#line [data-does=everything]');
  await click('#line [data-does=catalog]');
  await p.waitForSelector('#catalog[open] .model');
  const color = (selector) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).getPropertyValue('--act').trim(), selector);
  assert.notEqual(await color('#catalog'), await color('#workshop'), 'The catalog has the colors of the app');
  for (const kind of ['Locomotives', 'Wagons', 'Buildings', 'People']) {
    await click('#index [data-value=' + kind + ']');
    const [count, listed] = await p.evaluate(() => [
      parseInt(document.querySelector('.hall .lead .count').textContent),
      parseInt(document.querySelector('#index [data-facet=kind][aria-pressed=true] small').textContent),
    ]);
    assert.ok(count > 10 && count === listed, kind);
    // Only the rows in view are in the page.
    assert.ok((await p.locator('.hall .model').count()) <= count + 1);
  }
  await click('.hall .lead .pill');
  await p.fill('#catalog .find input', 'pagoda');
  const pagoda = '.hall .model[data-entry="kyoto/pagoda"] .add';
  await p.locator('.hall .model[data-entry="kyoto/pagoda"]').hover();
  await click(pagoda);
  assert.equal(await p.getAttribute(pagoda, 'aria-pressed'), 'true');
  assert.equal(await p.textContent('#catalog .goal'), '1 added to Falkenried');
  await shot('catalog');
  // Keys of the layout below do nothing here. Escape goes back step by step, and closes the catalog last.
  await p.locator(pagoda).press('b');
  assert.ok(await p.isVisible('#catalog[open]'));
  await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#catalog[open] .door'));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#catalog', { state: 'hidden' });
  // The new model is in sight at once.
  await p.waitForSelector('#row .model.new[data-entry="kyoto/pagoda"]');
  assert.notEqual(await p.textContent('#line [data-does=everything]'), first);
  assert.equal(await state(), null);
  await trains();
  assert.deepEqual(await models(), before);
  // A search in front leads on to the catalog. The back button of the browser closes it.
  await p.fill('#find-model', 'temple');
  assert.equal(await p.locator('#row .model').count(), 2, 'The chapel and the pagoda');
  await p.fill('#find-model', 'santa');
  await click('#row .nothing button');
  await p.waitForSelector('#catalog[open] .model');
  assert.equal(await p.inputValue('#catalog .find input'), 'santa');
  await p.goBack();
  await p.waitForSelector('#catalog', { state: 'hidden' });
  await p.fill('#find-model', '');
  // Away again
  await about('kyoto/pagoda');
  await p.locator('.card').getByRole('button', { name: 'Remove from this layout' }).click();
  assert.equal(await p.locator('#row .model[data-entry="kyoto/pagoda"]').count(), 0);
  assert.equal(await say(p), 'Five-story pagoda is still in the catalog');
  // A model that was made for this layout stays.
  await about('cottage');
  assert.equal(await p.locator('.card').getByRole('button', { name: 'Remove from this layout' }).count(), 0);
  await p.keyboard.press('Escape');
  await p.waitForSelector('.card', { state: 'hidden' });
  // Everything at once
  await click('#line [data-does=everything]');
  await p.waitForSelector('#workshop.browsing');
  assert.equal(await p.locator('#everything .model').count(), catalogChoices().filter((c) => setOf(c.model) === 'falkenried').length);
  await shot('everything');
  await click('#everything [data-kind=People]');
  assert.ok((await p.locator('#everything .model').count()) < 12);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#workshop:not(.browsing)');
}
async function checkModels() {
  // All of them at hand for one layout
  await p.evaluate(
    ([key, added]) => {
      localStorage.setItem(key, JSON.stringify({ added }));
      window.dispatchEvent(new StorageEvent('storage', { key }));
    },
    [modelsName(projects.falkenried.rules.key), catalogChoices().map((c) => c.id)],
  );
  // Compare just the rendered scene, outside the UI for presets and original/edited.
  let total = 0;
  // Collected, so that one run names every model with a problem.
  const problems = [];
  const expect = (ok, problem) => ok || problems.push(problem);
  for (const item of catalogChoices()) {
    const { id, model } = item;
    await paint(id);
    // Models from files are built when they are first shown.
    await p.waitForFunction((name) => document.querySelector('#model-name').textContent === name, item.name);
    await settle();
    const plate = isVehicle(model) && !listed.has(model);
    assert.equal(await p.isVisible('#number-control'), plate);
    const surface = await p.locator('#railway').boundingBox();
    const photo = () =>
      p.screenshot({
        // Buttons over the model come and go with edits.
        style: '.breadcrumbs, .compare-view, .viewer-controls { visibility: hidden; }',
        clip: {
          x: surface.x + 8,
          y: surface.y + 56,
          width: surface.width - 16,
          height: surface.height - 133,
        },
      });
    const before = await photo();
    await shot('asset-' + id);
    const parts = partsFor(item);
    assert.equal(await p.locator('#paint-parts button').count(), parts.length);
    for (const part of parts) {
      await click('[data-part="' + part.id + '"]');
      assert.equal(await p.isVisible('#sheen-control'), part.id !== 'skin');
      await p.fill('#color-code', '#478afc');
      await p.press('#color-code', 'Enter');
      await settle();
      expect(!before.equals(await photo()), id + ' ' + part.label + ' did not respond to paint');
      await click('#undo');
      total++;
    }
    await click('[data-part="body"]');
    await click('#sheens [value="Gloss"]');
    await settle();
    expect(!before.equals(await photo()), id + ' did not respond to a change in sheen');
    await click('#undo');
    if (plate) {
      await p.fill('#model-number', '99 888');
      await settle();
      expect(!before.equals(await photo()), id + ' has no visible number plate');
      await click('#undo');
    }
    await ui().slide('#age', 85);
    await settle();
    expect(!before.equals(await photo()), id + ' did not respond to weathering');
    await click('#undo');
    if (['house', 'tank', 'master'].includes(id)) {
      const looks = [];
      const story = (name) => p.locator('#stories').getByRole('button', { name, exact: true }).click();
      for (const { name } of storiesFor(model)) {
        await story(name);
        await ui().slide('#age', 30);
        await settle();
        const low = await photo();
        expect(!before.equals(low), id + ' ' + name + ' young');
        await ui().slide('#age', 90);
        await settle();
        const high = await photo();
        expect(!low.equals(high), id + ' ' + name + ' old');
        expect(!looks.some((previous) => previous.equals(high)), name + ' should be distinct');
        looks.push(high);
        if (looks.length === 1) {
          await click('#new-stains');
          await settle();
          expect(!high.equals(await photo()), id + ' has the same stains again');
          await click('#undo');
          await click('#layers button:first-child');
          await ui().slide('#layer-amount', 100);
          await settle();
          expect(!high.equals(await photo()), id + ' did not respond to one layer');
          await click('#layer-off');
          const left = await p.locator('#layers button:not(.more)').count();
          await click('#layers .more');
          await p.locator('#layers .extra').first().click();
          assert.equal(await p.locator('#layers button:not(.more)').count(), left + 1);
        }
        await ui().slide('#age', 0);
        await story('Clean');
        await settle();
        expect(before.equals(await photo()), id + ' clean should be clean');
      }
      assert.ok(await p.isDisabled('#reset-finish'), id + ' is as it was, so there is nothing to reset');
      await click('#finish-presets');
      await p.waitForFunction(() =>
        [...document.querySelectorAll('#preset-choices img')].every((i) => i.naturalWidth),
      );
      assert.equal(await p.locator('#preset-choices button').count(), 3);
      await shot('presets-' + id);
      await click('#preset-choices button:last-child');
      for (const part of ['content', 'backdrop'])
        await p.waitForSelector('#preset-dialog ui-dialog-' + part, { state: 'hidden' });
      await settle();
      const edited = await photo();
      expect(!before.equals(edited));
      await click('#compare-finish');
      await settle();
      expect(before.equals(await photo()), 'Compare must show factory finish');
      await click('#compare-finish');
      await settle();
      expect(edited.equals(await photo()), 'Compare lost the draft');
      await click('#undo');
    }
    if (id === 'house') {
      const x = surface.x + surface.width * 0.47,
        y = surface.y + surface.height * 0.34;
      await p.mouse.click(x, y);
      assert.equal(await p.getAttribute('#paint-parts [aria-pressed=true]', 'data-part'), 'roof');
      await p.mouse.click(x, y);
      await settle();
      expect(!before.equals(await photo()), 'Double-click should focus a specific detail');
      await click('#frame-model');
      // The top edge of the hovered Reset button is inside the camera crop.
      await p.mouse.move(1, 1);
    }
    await settle();
    const restored = await photo();
    if (shots && !before.equals(restored)) {
      await writeFile(dir + '/expected-' + id + '.png', before);
      await writeFile(dir + '/actual-' + id + '.png', restored);
    }
    expect(before.equals(restored), id + ' failed to restore the original appearance');
    await click('#back-to-layout');
    assert.equal(await p.isVisible('#discard-dialog'), false, id + ' showed a false discard warning');
    console.log('Model checked', id);
  }
  console.log('Paint regions checked', total);
  // The needles and logs of these two are blended from many shades, so no single one can be painted.
  const blended = /^lapland\/(christmas-tree|market-station) (Main color did not respond to paint|did not respond to a change in sheen)$/;
  assert.deepEqual(problems.filter((problem) => !blended.test(problem)), []);
}

// Keys belong to an open list, menu or dialog, or to the slider in focus.
// Safari's bars leave an iPhone 714 px of height upright and as little as 292 px
// on its side, where the camera cutout also covers 62 px at each end.
async function phones() {
  const views = {
    '?build': '.build-header button, #line .kinds button, #line .pill, #line .find',
    '?model=tank': '.build-header button, #back-to-layout, .inspect-tabs button, .commit-actions button',
    '?place=cottage': '.build-header button, #say button',
    '?build#everything': '.build-header .switch button, #everything .lead button, #everything .lead .find',
    '?build#about': '.build-header .switch button, .card .x, .card .acts button',
    '?build#catalog': '#catalog header button, #catalog header .find, #index button:nth-child(-n + 2)',
    '?layout=bernina&view=follow&still': '#desk button',
    '?layout=bernina&track':
      '.bar button, #views button, #routes button, #motion button, .caption button, #start',
  };
  for (const [width, height, cut] of [
    [402, 714, 0],
    [874, 292, 62],
  ]) {
    const narrow = { width: width - 2 * cut, height };
    p = await browser.newPage({ viewport: narrow, hasTouch: true, isMobile: true });
    monitor(p);
    await cutout(p, cut);
    // Safari widens the page under the cutout without a resize event the page can use.
    await p.addInitScript(() => addEventListener('resize', (e) => e.stopImmediatePropagation(), true));
    for (const [query, buttons] of Object.entries(views)) {
      await p.setViewportSize(narrow);
      await p.goto('about:blank');
      await p.goto(url + query);
      if (query.endsWith('track')) await p.waitForSelector('#routes button');
      else await ready();
      if (/build|model|place/.test(query)) await settle();
      const [, over] = query.split('#');
      if (over === 'about') {
        await p.tap('#line [data-does=everything]');
        await p.locator('#everything .model > button').first().tap();
      } else if (over) await p.tap('#line [data-does=' + over + ']');
      // Sheets slide in.
      if (over) await p.waitForTimeout(700);
      await p.setViewportSize({ width, height });
      await p.waitForFunction(() => {
        const canvas = [...document.querySelectorAll('canvas')].find((el) => el.checkVisibility());
        const { width, height, right } = canvas.getBoundingClientRect();
        const view = ['#board-window', '#model-window', '#stage']
          .map((id) => document.querySelector(id))
          .find((el) => el?.checkVisibility());
        return (
          Math.abs(right - (view?.getBoundingClientRect().right ?? innerWidth)) < 1 &&
          Math.abs(canvas.width / canvas.height / (width / height) - 1) < 0.02
        );
      });
      const covered = await p.evaluate(
        ([buttons, cut]) =>
          [...document.querySelectorAll(buttons)]
            .filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            .filter((el) => {
              const r = el.getBoundingClientRect();
              const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
              const inside =
                r.left >= cut - 0.5 &&
                r.right <= innerWidth - cut + 0.5 &&
                r.bottom <= innerHeight + 0.5;
              return !inside || !(el.contains(top) || top?.contains(el));
            })
            .map((el) => el.id || el.textContent.trim()),
        [buttons, cut],
      );
      assert.deepEqual(covered, [], 'Out of reach at ' + width + ' × ' + height + ' on ' + query);
      if (query === '?build') {
        // The actions of what is chosen fit the width.
        const actions = await p.evaluate(async () => {
          const canvas = document.querySelector('#railway'),
            tag = document.querySelector('#tag'),
            { x, y, width, height } = canvas.getBoundingClientRect();
          for (let i = 0; i < 900 && (tag.hidden || !tag.querySelector('.go')); i++) {
            const at = { clientX: x + width * ((i * 0.618) % 1), clientY: y + height * (0.2 + ((i * 0.377) % 0.45)), pointerId: 1, isPrimary: true, bubbles: true, pointerType: 'touch' };
            canvas.dispatchEvent(new PointerEvent('pointerdown', at));
            canvas.dispatchEvent(new PointerEvent('pointerup', at));
          }
          await new Promise((done) => setTimeout(done, 300));
          const { left, right } = tag.getBoundingClientRect();
          return { shown: !tag.hidden, fits: left >= 0 && right <= innerWidth };
        });
        assert.deepEqual(actions, { shown: true, fits: true }, 'Actions at ' + width + ' × ' + height);
        await p.tap('#line [data-kind=Trains]');
        await p.waitForTimeout(600);
        // Nothing of the train in front is cut off, and the kinds stay in reach.
        const cropped = await p.evaluate(() =>
          [...document.querySelectorAll('#coupled .car')].filter((n) => {
            const { left, right, top, bottom } = n.getBoundingClientRect();
            return left < 0 || right > innerWidth || top < 40 || bottom > innerHeight;
          }).length,
        );
        assert.equal(cropped, 0, 'Cut off in the train at ' + width + ' × ' + height);
      }
      await shot('phone-' + width + '-' + Object.keys(views).indexOf(query));
    }
    await p.close();
  }
  console.log('Phone sizes and the camera cutout passed');
}

async function overlays() {
  await paint('tank');
  await click('#finish-presets');
  await p.waitForSelector('#preset-dialog ui-dialog-content[data-open]');
  await p.keyboard.press('b');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#preset-dialog ui-dialog-content', { state: 'hidden' });
  assert.ok(await p.isVisible('#model-view'), 'Escape closed the model along with the presets');
  await p.focus('#age input');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('PageUp');
  const wear = Number(await ui().value('#age'));
  assert.ok(wear > 1, 'The keyboard should move the slider');
  assert.equal(await p.textContent('#age-amount'), String(wear));
  // An unsaved finish asks before leaving, for the start page and other layouts.
  for (const leave of [
    () => ui().fromMenu('#workshop .project-switch', 'Bernina Pass'),
    () => click('#workshop .home'),
  ]) {
    await leave();
    await p.waitForSelector('#discard-dialog ui-dialog-content[data-open]');
    await p.keyboard.press('b');
    await click('#stay');
    await p.waitForSelector('#discard-dialog ui-dialog-content', { state: 'hidden' });
  }
  assert.equal(await ui().value('#age'), String(wear));
  while (await p.isEnabled('#undo')) await click('#undo');
  await click('#back-to-layout');
  await click('#build-help');
  await p.waitForSelector('#build-guide ui-dialog-content[data-open]');
  await p.keyboard.press('b');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#build-guide ui-dialog-content', { state: 'hidden' });
  assert.ok(await p.isVisible('#board-view'));
  await click('#run-tab');
  await p.focus('#slider input');
  const speed = Number(await p.textContent('#speed'));
  await p.keyboard.press('ArrowRight');
  assert.equal(Number(await p.textContent('#speed')), speed + 1);
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.textContent('#speed'), String(speed));
  await click('#enter-build');
}

// Choose, start, couple, turn and take off trains, and let all of them drive.
async function severalTrains() {
  p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  monitor(p);
  const cars = () => p.locator('#coupled .car').evaluateAll((all) => all.sort((a, b) => b.style.zIndex - a.style.zIndex).map((n) => { const f = JSON.parse(n.dataset.finish); return f[0] + (f.at(-1) ? '<' : ''); }));
  const names = () => p.locator('.trains [data-train]').evaluateAll((all) => all.map((b) => (b.ariaPressed === 'true' ? '*' : '') + b.textContent.trim()));
  await p.goto(url + '?layout=lapland&build');
  await ready();
  await trains();
  await settle();
  assert.deepEqual(await names(), ['*Santa Express', 'Night train']);
  await p.locator('.trains [data-train]').nth(1).click();
  assert.deepEqual(await names(), ['Santa Express', '*Night train']);
  assert.equal((await cars())[0], 'lapland/nordic-loco');
  assert.equal(await state(), null, 'Looking changes nothing');
  // An engine at the back faces back, and R turns it.
  const before = await cars();
  await pick('lapland/nordic-loco');
  assert.deepEqual(await cars(), [...before, 'lapland/nordic-loco<']);
  assert.match(await said(), /facing back\. R turns it\.$/);
  await p.keyboard.press('r');
  assert.deepEqual(await cars(), [...before, 'lapland/nordic-loco']);
  await p.keyboard.press('r');
  await settle();
  await shot('engine-at-the-back');
  // A new train by keys, one with the mouse, and one that is given up
  await click('.trains [data-does=start]');
  assert.match(await say(p), /click the lit track/);
  await pick('lapland/santa-loco');
  await p.keyboard.press('ArrowLeft');
  assert.match(await say(p), /^New train with Santa Express engine: arrow keys move it, Enter puts it down/);
  await settle();
  await shot('free-track');
  await p.keyboard.press('Enter');
  assert.deepEqual(await cars(), ['lapland/santa-loco']);
  await pick('lapland/santa-coach');
  await pick('lapland/tree-wagon');
  assert.deepEqual(await cars(), ['lapland/santa-loco', 'lapland/santa-coach', 'lapland/tree-wagon']);
  assert.deepEqual(await names(), ['Santa Express', 'Night train', '*Santa Express engine']);
  await click('.trains [data-does=start]');
  await p.keyboard.press('Escape');
  assert.equal((await names()).length, 3);
  await click('.trains [data-does=scrap]');
  assert.equal(await said(), 'Santa Express engine is off the table Undo');
  assert.equal((await names()).length, 2);
  await click('#say button');
  assert.equal((await names()).length, 3);
  // The train on the table is chosen by a click, too.
  await onTable(p, 'Night train sleeper');
  assert.deepEqual(await names(), ['Santa Express', '*Night train', 'Santa Express engine']);
  await p.keyboard.press('Escape');
  await settle();
  await shot('three-trains');
  const saved = await state();
  assert.deepEqual(saved.trains.map((t) => t.cars.length), [5, 6, 3]);
  await p.reload();
  await ready();
  await settle();
  assert.deepEqual((await state()).trains, saved.trains);
  // All of them drive in Run, and in Play they are at hand.
  await click('#run-tab');
  const board = p.locator('#desk [data-train]');
  await p.waitForFunction(() => document.querySelectorAll('#desk [data-train]').length === 3);
  const dots = () => p.locator('#traffic .train > :last-child, #dot0').evaluateAll((all) => all.map((n) => n.getAttribute('transform') ?? n.getAttribute('cx') + ' ' + n.getAttribute('cy')));
  const from = await dots();
  assert.equal(from.length, 3);
  // One may have to wait at a signal first.
  const moved = new Set();
  for (let i = 0; i < 40 && moved.size < 3; i++) {
    await p.waitForTimeout(1000);
    (await dots()).forEach((at, i) => at !== from[i] && moved.add(i));
  }
  assert.equal(moved.size, 3, 'Every train drives');
  assert.equal(await board.count(), 3);
  await shot('three-in-run');
  // The last train can't go.
  await click('#enter-build');
  await trains();
  await settle();
  await click('.trains [data-does=scrap]');
  await click('.trains [data-does=scrap]');
  assert.equal(await p.locator('.trains [data-does=scrap]').count(), 0);
  // Check that the train pictures loaded before leaving each table.
  await settle();
  // The starter still has its two trains, and it knows the copy.
  await p.goto(url + '?layout=lapland&build');
  await ready();
  assert.match(await said(), /^You have your own copy of this layout: My Christmas in Lapland/);
  await trains();
  assert.deepEqual(await names(), ['*Santa Express', 'Night train']);
  await settle();
  await p.close();
  console.log('Several trains: choose, turn, add, couple, remove, run and the starter behind the copy passed');
}

// Engines in the stalls of a roundhouse
async function roundhouse() {
  p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  monitor(p);
  const names = () => p.locator('.trains [data-train]').evaluateAll((all) => all.map((b) => (b.ariaPressed === 'true' ? '*' : '') + b.textContent.trim()));
  await p.goto(url + '?layout=falkenried-1945&build');
  await ready();
  await trains();
  await settle();
  const before = (await names()).length;
  assert.equal(before, 4);
  // A new engine in a free stall. The keys go from one free place to the next, and say where it is.
  await click('.trains [data-does=start]');
  await pick('shunter');
  const go = async (key, to, most) => {
    for (let i = 0; i < most && !to.test(await say(p)); i++) await p.keyboard.press(key);
  };
  await go('ArrowDown', / at (Turntable|Open|Stall)/, 60);
  for (let i = 0; i < 6; i++) for (const key of ['ArrowLeft', 'ArrowUp']) await go(key, / at Stall/, 2);
  assert.match(await say(p), /^New train with Shunter at Stall \d: arrow keys move it, Enter puts it down/);
  await shot('free-stall');
  await p.keyboard.press('Enter');
  assert.equal((await names()).length, before + 1);
  await p.waitForURL(/layout=copy-/);
  const { trains: all } = await state(),
    added = all.at(-1);
  assert.match(added.stand?.on ?? '', /^line:stall/);
  const stall = projects['falkenried-1945'].line.runs.find((r) => 'line:' + r.id === added.stand.on).line.name;
  // In Run it is one of the engines of the roundhouse, and in Play it goes out over the bridge.
  await click('#run-tab');
  await p.waitForFunction((n) => document.querySelectorAll('#desk [data-train]').length === n, before + 1);
  await p.goto(url + '?layout=' + new URL(p.url()).searchParams.get('layout') + '&play&view=roundhouse');
  await ready();
  const table = p.locator('.table-state');
  await p.locator('#trains button').last().click();
  // After a click on the dial, Space still starts the engine.
  await p.locator('#turntable .spoke[aria-label^="' + stall + '"]').click();
  await p.waitForFunction((name) => { const now = document.querySelector('.table-state').textContent; return now.startsWith('At') && now.includes(name); }, stall);
  const heading = () => p.locator('#trains button').last().textContent();
  await p.keyboard.press('Space');
  // It may look at the buffer stop.
  await p.waitForTimeout(2500);
  if (!/turntable/.test(await heading())) for (const key of ['Space', 'r', 'Space']) await p.keyboard.press(key), await p.waitForTimeout(700);
  await p.waitForFunction(() => /On the turntable/.test([...document.querySelectorAll('#trains button')].at(-1).textContent));
  await shot('from-the-stall');
  await p.keyboard.press('u');
  await p.waitForFunction(() => /^Turning/.test(document.querySelector('.table-state').textContent));
  await p.waitForFunction(() => /^At/.test(document.querySelector('.table-state').textContent));
  assert.ok((await table.textContent()).includes(stall));
  await p.close();
  console.log('A new engine stands in a stall of the roundhouse and works there');
}

try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  p = await browser.newPage({ viewport: { width: 1487, height: 1058 } });
  monitor(p);
  await p.goto(url + '?build');
  await ready();
  await settle();
  console.log(
    'Ready, ms',
    await p.evaluate(() => Math.round(performance.getEntriesByName('railway-ready')[0].startTime)),
  );
  // In front stand the models of this layout, each kind on its own.
  const own = catalogChoices().filter((c) => setOf(c.model) === 'falkenried');
  for (const kind of ['Trains', 'People', 'Buildings']) {
    await click('#line [data-kind=' + kind + ']');
    const expected = own.filter((c) => (isVehicle(c.model) ? 'Trains' : catalog[c.model].kind) === kind).map((c) => c.id);
    assert.deepEqual((await p.locator('#row .model').evaluateAll((all) => all.map((t) => t.dataset.entry))).sort(), expected.sort());
    assert.equal(await p.textContent('#line [data-kind=' + kind + '] small'), String(expected.length));
  }
  assert.match(await p.textContent('#line [data-does=everything]'), new RegExp('All ' + own.length));
  await settle();
  await shot('desk-buildings');
  await click('#line [data-type=home]');
  assert.deepEqual(await p.locator('#row .model').evaluateAll((all) => all.map((t) => t.dataset.entry)), ['cottage', 'house']);
  await trains();
  await settle();
  assert.deepEqual(await models(), originalTrain);
  await shot('desk-train');
  // Select the engine on the table itself.
  await onTable(p, 'Tank engine');
  assert.equal(await chosenCar(), 'car-1');
  await act(p, 'Paint').click();
  await settle();
  await shot('edit-engine');
  assert.equal(await p.textContent('#apply-model'), 'Apply to this engine');
  await click('#back-to-layout');
  await about('engine');
  await p.waitForFunction(() => document.querySelector('.card canvas, .card img'));
  await shot('card-engine');
  await p.locator('.card').getByRole('button', { name: 'Paint', exact: true }).click();
  await settle();
  await shot('desk-model');
  await click('#details-tab');
  assert.match(await p.textContent('#details-pane'), /115 mm/);
  await click('#finish-tab');
  const studio = p.locator('#railway');
  const front = await studio.screenshot();
  const window = await p.locator('#model-window').boundingBox();
  await p.mouse.move(window.x + window.width * 0.4, window.y + window.height * 0.55);
  await p.mouse.down();
  await p.mouse.move(window.x + window.width * 0.66, window.y + window.height * 0.43, { steps: 10 });
  await p.mouse.up();
  await settle();
  assert(!front.equals(await studio.screenshot()), 'Dragging should rotate the model');
  await click('#spin-model');
  assert.equal(await p.getAttribute('#spin-model', 'aria-pressed'), 'true');
  await click('#frame-model');
  await click('#zoom-in');
  await settle();
  assert(!front.equals(await studio.screenshot()), 'Zoom should change the view');
  await click('#frame-model');
  // The arrow inspects the next model, or scrolls to more of them where not all fit.
  const overflow = await p.locator('#other-models').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  assert.equal(await p.getAttribute('#more-models', 'aria-label'), overflow ? 'Browse more models' : 'Inspect next model');
  await click('#more-models');
  if (overflow) await p.waitForFunction(() => document.querySelector('#other-models').scrollLeft > 0);
  else assert.notEqual(await p.textContent('#model-name'), 'Tank engine');
  const other = (id) => '#other-models [data-entry="' + id + '"] > button';
  if ((await p.textContent('#model-name')) !== 'Shunter') await click(other('shunter'));
  assert.equal(await p.textContent('#model-name'), 'Shunter');
  await click(other('engine'));
  assert.equal(await p.textContent('#model-name'), 'Tank engine');
  await click('#back-to-layout');
  await paint('coach');
  await click('#colors button:nth-child(2)');
  await click('#run-tab');
  await click('#discard');
  assert.equal(await state(), null);
  await p.keyboard.press('b');
  await p.fill('#find-model', 'no models match');
  assert.ok(await p.isVisible('#row .nothing'));
  await p.press('#find-model', 'Escape');
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#find-model'), '');
  await p.keyboard.press('/');
  await p.keyboard.type('timber');
  assert.ok(await p.locator('#row .model[data-entry=timber]').count());
  await p.fill('#find-model', '');
  await fromCatalog();
  await overlays();
  if (allModels) await checkModels();
  console.log('Models in front, catalog, canvas selection and inspection passed');

  // Another engine takes over, a car joins with a click. Neither resets the route.
  const standing = () => p.locator('#dots circle:not(#dot0)').evaluateAll((all) => all.map((n) => n.getAttribute('transform')));
  const start = await standing();
  await click(car('car-1'));
  await act(p, 'Take off').click();
  assert.equal(await said(), 'Tank engine is off the train. The cars stay parked until they get an engine. Undo');
  assert.match(await p.textContent('#coupled .tail'), /It needs an engine to run/);
  await pick('shunter');
  assert.equal(await said(), 'Shunter took its place');
  // The first change went into a copy. The starter is as it was.
  assert.match(p.url(), /layout=copy-/);
  assert.equal(await p.locator('#workshop .project-switch').innerText(), 'My Falkenried');
  assert.equal(await p.title(), 'My Falkenried — Layout Yard');
  assert.equal(await p.evaluate((key) => localStorage.getItem(key), projects.falkenried.rules.key), null);
  assert.equal((await state()).trains[0].cars[0].model, 'shunter');
  // The cars stay where they stand, and the shorter engine comes up to them.
  assert.deepEqual(await standing(), start);
  await settle();
  await shot('shunter');
  await pick('timber');
  assert.deepEqual(await models(), ['shunter', 'tank', 'van', 'coach', 'timber']);
  await click('#undo');
  assert.equal((await models()).length, 4);
  // Paint a car before it joins.
  await paint('tank');
  assert.equal(await p.textContent('#apply-model'), 'Add to the train');
  await click('#colors button:nth-child(2)');
  await click('[data-part="trim"]');
  await click('#sheens [value="Satin"]');
  await p.locator('#stories').getByRole('button', { name: 'Dirt road' }).click();
  await ui().slide('#age', 42);
  await p.fill('#model-number', '42 001');
  await click('#back-to-layout');
  await click('#stay');
  await click('#undo');
  assert.equal(await p.inputValue('#model-number'), '24 136');
  await click('#redo');
  assert.equal(await p.inputValue('#model-number'), '42 001');
  await settle();
  await shot('custom-tank');
  await click('#save-variant');
  await p.fill('#variant-name', 'Dairy wagon');
  await click('#save-dialog [type=submit]');
  assert.equal((await state()).trains[0].cars.length, 4, 'saving a variant must leave the train alone');
  await click('#apply-model');
  assert.deepEqual(await models(), ['shunter', 'tank', 'van', 'coach', 'tank']);
  const edited = await state();
  const second = edited.trains[0].cars[4];
  assert.equal(second.number, '42 001');
  assert.equal(second.wear.age, 42);
  assert.equal(second.color, 0xe6d6ad);
  assert.equal(second.paints.trim.sheen, 'Satin');
  assert.equal(second.wear.story, 'Dirt road');
  assert.equal(edited.trains[0].cars[1].paints, undefined);
  assert.equal(edited.trains[0].cars[1].number, '24 136');
  assert.equal(edited.trains[0].cars[1].color, catalog.tank.color);
  assert.notEqual(edited.trains[0].cars[1].id, second.id);
  await settle();
  await shot('assembled');
  // The painted model stands in front with the others.
  const [dairy] = await savedPaint(p);
  await paint(dairy.id);
  assert.equal(await p.inputValue('#model-number'), '42 001');
  await click('[data-part="trim"]');
  assert.equal(await p.locator('#stories [aria-pressed=true]').textContent(), 'Dirt road');
  assert.equal(await p.getAttribute('#sheens [aria-pressed=true]', 'value'), 'Satin');
  await click('#back-to-layout');
  await trains();
  if ((await p.locator(car(second.id)).getAttribute('aria-pressed')) !== 'true') await click(car(second.id));
  await act(p, 'Paint').click();
  await p.fill('#model-number', '42 002');
  await click('#apply-model');
  assert.equal((await state()).trains[0].cars[4].number, '42 002');
  assert.equal((await savedPaint(p))[0].number, '42 001');
  console.log('Replacements, painting, variant and independent numbering passed');

  // Drag within the train in front, step by step, and off it
  const order = async () => (await state()).trains[0].cars.map((c) => c.id);
  const drag = async (from, to, dx) => {
    // With many models the row is wider than the window.
    await p.locator(from).scrollIntoViewIfNeeded();
    const a = await p.locator(from).boundingBox(),
      b = await p.locator(to).boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height * 0.6);
    await p.mouse.down();
    await p.mouse.move(b.x + dx, b.y + b.height * 0.6, { steps: 12 });
    await p.waitForSelector('#coupled .joint');
    await p.mouse.up();
  };
  await drag(car(second.id), car('car-2'), 12);
  assert.equal((await order())[1], second.id);
  if (!(await p.isVisible('#tag'))) await click(car(second.id));
  await act(p, 'Move back in the train').click();
  assert.equal((await order())[2], second.id);
  await act(p, 'Move forward in the train').click();
  assert.equal((await order())[1], second.id);
  await act(p, 'Take off').click();
  assert.equal((await models()).length, 4);
  assert.equal(await say(p).then((text) => text.replace(/\s+/g, ' ')), 'Tank wagon is off the train Undo');
  await click('#say button');
  assert.equal((await state()).trains[0].cars[1].number, '42 002');
  await click('#redo');
  assert.equal((await models()).length, 4);
  await click('#undo');
  // A car from the row, dropped between two others
  await inFront(p, 'timber');
  await drag('#row .model[data-entry=timber] > button:first-child', car('car-3'), 12);
  assert.deepEqual(await models(), ['shunter', 'tank', 'tank', 'timber', 'van', 'coach']);
  await (await inFront(p, 'coach')).click();
  assert.deepEqual((await models()).slice(4), ['van', 'coach', 'coach']);
  await click('#undo');
  await swapEngine(p, 'branch');
  assert.equal((await models())[0], 'branch');
  const saved = await state();
  // The scenery goes on while the train is paused. Here it rests, so that the pictures settle.
  await p.evaluate(() => localStorage.setItem('layoutyard.animation', 'off'));
  await p.reload();
  await ready();
  assert.deepEqual(await state(), saved);
  await trains();
  assert.deepEqual(
    await models(),
    saved.trains[0].cars.map((c) => c.model),
  );
  await settle();
  await shot('restored');
  console.log('Reordering, inserting, removing and reload passed');
  await p.keyboard.press('b');
  assert.equal(await p.getAttribute('[data-cam][aria-pressed=true]', 'data-cam'), 'follow');
  assert.equal(await p.locator('#dots circle').count(), saved.trains[0].cars.length);
  const position = await motion();
  await p.waitForFunction(
    (value) => document.getElementById('dot0').getAttribute('transform') !== value,
    position,
  );
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Space');
  await settle();
  await p.keyboard.press('b');
  await trains();
  if ((await p.locator(car(second.id)).getAttribute('aria-pressed')) !== 'true') await click(car(second.id));
  await act(p, 'Move back in the train').click();
  const stopped = await standing();
  await swapEngine(p, 'electric');
  assert.equal((await models())[0], 'electric');
  await click('#run-tab');
  await settle();
  (await standing()).forEach((at, i) => assertSameStop(stopped[i], at));
  assert.equal(await p.textContent('#direction'), 'Paused');
  assert.equal(await p.textContent('#carname'), 'Tank wagon');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.textContent('#carname'), 'Tank wagon');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.textContent('#carname'), 'Electric');
  await settle();
  await shot('electric-follow');
  await click('[data-cam=cab]');
  await settle();
  await shot('electric-cab');
  await click('[data-cam=follow]');
  await click('#play');
  if (lap) {
    await ui().slide('#slider', 60);
    const data = await p.evaluate(async () => {
      const read = () =>
        Array.from(document.querySelectorAll('#dots circle'), (n) =>
          n.getAttribute('transform').slice(10, -1).trim().split(' ').map(Number),
        );
      const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);
      let prev = read(),
        total = 0,
        steps = 0,
        maxGap = 0,
        minGap = Infinity;
      const start = performance.now();
      while (total < 364 && performance.now() - start < 55000) {
        await new Promise(requestAnimationFrame);
        const cars = read();
        total += distance(cars[0], prev[0]);
        for (let i = 1; i < cars.length; i++) {
          const gap = distance(cars[i], cars[i - 1]);
          maxGap = Math.max(maxGap, gap);
          minGap = Math.min(minGap, gap);
        }
        prev = cars;
        steps++;
      }
      const { width, height } = document.getElementById('railway');
      return {
        total,
        steps,
        cars: prev.length,
        maxGap,
        minGap,
        width,
        height,
        fps: Math.round((steps * 1000) / (performance.now() - start)),
      };
    });
    console.log('Edited train lap', data);
    assert(data.total >= 364 && data.minGap > 8 && data.maxGap < 13 && data.cars === 6);
  }
  await click('#enter-build');
  await click('#build-help');
  await click('#reset-layout');
  await trains();
  assert.deepEqual(await models(), originalTrain);
  assert.equal((await savedPaint(p))[0].name, 'Dairy wagon');
  await click('#undo');
  assert.equal((await models())[0], 'electric');
  console.log('Run controls, pause and restore passed');
  await p.close();

  p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  monitor(p);
  const tap = (selector) => p.locator(selector).tap();
  await p.goto(url + '?build');
  await ready();
  await settle();
  await shot('phone-buildings');
  await tap('#line [data-kind=Trains]');
  await p.waitForTimeout(500);
  await shot('phone-train');
  await tap(car('car-1'));
  await act(p, 'Paint').tap();
  await settle();
  await shot('phone-model');
  for (const action of ['#apply-model', '#save-variant']) {
    const bounds = await p.locator(action).boundingBox();
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 844, action + ' is outside the phone screen');
  }
  await tap('#finish-presets');
  await tap('#preset-choices button:nth-child(2)');
  assert.equal(await ui().value('#age'), '45');
  await tap('#undo');
  assert.equal(await ui().value('#age'), '0');
  await p.locator('#other-models button').filter({ hasText: 'Shunter' }).tap();
  await tap('#apply-model');
  assert.equal((await models())[0], 'shunter');
  await (await inFront(p, 'timber')).tap();
  assert.equal((await models())[4], 'timber');
  await tap(car((await state()).trains[0].cars[4].id));
  await act(p, 'Move forward in the train').tap();
  assert.equal((await models())[3], 'timber');
  await act(p, 'Take off').tap();
  assert.equal((await models()).length, 4);
  await tap('#run-tab');
  await tap('#enter-build');
  await settle();
  await p.close();

  await phones();
  await severalTrains();
  await roundhouse();
  p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  monitor(p);
  await p.route(/^https?:/, (request) => request.abort());
  await p.goto(pathToFileURL('dist/falkenried.html').href + '?model=engine');
  await ready();
  await settle();
  assert.equal(await p.textContent('#model-name'), 'Tank engine');
  await click('#back-to-layout');
  await pick('coach');
  assert.equal((await models()).length, 5);
  // No AI app reaches a file on somebody's disk.
  assert.equal(await p.getByText('Ask AI').filter({ visible: true }).count(), 0);
  assert.deepEqual(failures, []);
  console.log('Touch and standalone HTML passed. No failed requests or WebGL errors.');
} catch (e) {
  if (p && !p.isClosed() && shots) await shot('failed').catch(() => {});
  if (failures.length) console.error(failures);
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
