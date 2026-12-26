// Run after pnpm build. Exercises the shipped UI via real pointer, keyboard and touch events.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { catalog, modelIds, isEngine, isVehicle, originalTrain } from '../src/railway/catalog.ts';
import { catalogChoices } from '../src/railway/choices.ts';
import { storageKey } from '../src/railway/layout.ts';
import { partsFor, treatments } from '../src/railway/finish.ts';
import { controls, cutout } from './controls.mjs';

const dir = '.local/builder';
const shots = process.argv.includes('--shots');
const allModels = process.argv.includes('--models');
const lap = process.argv.includes('--lap');
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser, p;
const failures = [];
const entry = (id) => '.tile[data-entry="' + id + '"]';
const car = (id) => '.side-view[data-id="' + id + '"]';
const models = () =>
  p.locator('.side-view').evaluateAll((elements) => elements.map((n) => n.dataset.model));
const state = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
const motion = () => p.getAttribute('#dot0', 'transform');
// Changing wheelbase can round a midpoint either way on the two-decimal map.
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
const clickMenu = async (label) => {
  await ui().fromMenu('#more-actions', label);
};
async function ready() {
  await p.waitForSelector('#boot.ready', { state: 'attached', timeout: 20000 });
  await p.waitForFunction(() => getComputedStyle(document.getElementById('boot')).opacity === '0');
}
async function settle() {
  // Give the scene a frame to invalidate the previous camera's still.
  await p.evaluate(() => new Promise(requestAnimationFrame));
  await p.waitForFunction(() => document.querySelector('#railway').dataset.settled === 'true');
  await p.waitForFunction(() =>
    [...document.querySelectorAll('#workshop img')].every((i) => {
      if (!i.getClientRects().length) return true;
      if (i.closest('#collection')) {
        const box = i.getBoundingClientRect(),
          clip = i.closest('#collection').getBoundingClientRect();
        if (box.bottom <= clip.top || box.top >= clip.bottom) return true;
      }
      return i.naturalWidth && i.complete;
    }),
  );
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
  page.on('requestfailed', (request) => failures.push(request.url()));
}
async function checkModels() {
  // Compare just the rendered scene, outside the UI for presets and original/edited.
  let total = 0;
  for (const item of catalogChoices()) {
    const { id, model } = item;
    await click(entry(id));
    await settle();
    assert.equal(await p.textContent('#model-name'), item.name);
    assert.equal(await p.isVisible('#number-control'), isVehicle(model));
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
      assert(!before.equals(await photo()), id + ' ' + part.label + ' did not respond to paint');
      await click('#undo');
      total++;
    }
    await click('[data-part="body"]');
    await click('#sheens [value="Gloss"]');
    await settle();
    assert(!before.equals(await photo()), id + ' did not respond to a change in sheen');
    await click('#undo');
    if (isVehicle(model)) {
      await p.fill('#model-number', '99 888');
      await settle();
      assert(!before.equals(await photo()), id + ' has no visible number plate');
      await click('#undo');
    }
    await ui().slide('#weather', 85);
    await settle();
    assert(!before.equals(await photo()), id + ' did not respond to weathering');
    await click('#undo');
    if (['house', 'tank', 'master'].includes(id)) {
      const looks = [];
      for (const effect of treatments(model)) {
        await ui().choose('#patina', effect);
        await ui().slide('#weather', 24);
        await settle();
        const low = await photo();
        assert(!before.equals(low), id + ' ' + effect + ' low');
        await ui().slide('#weather', 76);
        await settle();
        const high = await photo();
        assert(!low.equals(high), id + ' ' + effect + ' high');
        assert(!looks.some((previous) => previous.equals(high)), effect + ' should be distinct');
        looks.push(high);
        await ui().slide('#weather', 0);
        await settle();
        assert(before.equals(await photo()), id + ' zero should be clean');
      }
      await click('#reset-finish');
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
      assert(!before.equals(edited));
      await click('#compare-finish');
      await settle();
      assert(before.equals(await photo()), 'Compare must show factory finish');
      await click('#compare-finish');
      await settle();
      assert(edited.equals(await photo()), 'Compare lost the draft');
      await click('#undo');
    }
    if (id === 'house') {
      const x = surface.x + surface.width * 0.47,
        y = surface.y + surface.height * 0.34;
      await p.mouse.click(x, y);
      assert.equal(await p.getAttribute('#paint-parts [aria-pressed=true]', 'data-part'), 'roof');
      await p.mouse.click(x, y);
      await settle();
      assert(!before.equals(await photo()), 'Double-click should focus a specific detail');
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
    assert(before.equals(restored), id + ' failed to restore the original appearance');
    await click('#back-to-layout');
    assert.equal(await p.isVisible('#discard-dialog'), false, id + ' showed a false discard warning');
    console.log('Model checked', id);
  }
  console.log('Paint regions checked', total);
  await click('#catalog-tab');
}

// Keys belong to an open list, menu or dialog, or to the slider in focus.
// Safari's bars leave an iPhone 714 px of height upright and as little as 292 px
// on its side, where the camera cutout also covers 62 px at each end.
async function phones() {
  const views = {
    '?build': '.build-header button, .library-tabs button, #find-model, #append',
    '?model=tank': '.build-header button, #back-to-layout, .inspect-tabs button, .commit-actions button',
    '?place=cottage':
      '.build-header button, .plot-nav button, .shelf-top > button, #plot-toolbar button',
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
      await p.goto(url + query);
      if (query.endsWith('track')) await p.waitForSelector('#routes button');
      else await ready();
      if (/build|model|place/.test(query)) await settle();
      await p.setViewportSize({ width, height });
      await p.waitForFunction(() => {
        const canvas = [...document.querySelectorAll('canvas')].find((el) => el.checkVisibility());
        const { width, height, right } = canvas.getBoundingClientRect();
        const view = ['#board-window', '#model-window', '#place-view', '#stage']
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
        // Chimneys and cab roofs stay inside the display case.
        const cropped = await p.evaluate(async () => {
          const top = document.querySelector('#lineup').getBoundingClientRect().top;
          const out = [];
          for (const img of document.querySelectorAll('#lineup img')) {
            await img.decode();
            const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight).getContext('2d');
            c.drawImage(img, 0, 0);
            const { data, width } = c.getImageData(0, 0, img.naturalWidth, img.naturalHeight);
            let i = 3;
            while (i < data.length && data[i] < 128) i += 4;
            const r = img.getBoundingClientRect();
            const y = r.top + (Math.floor(i / 4 / width) / img.naturalHeight) * r.height;
            if (y < top) out.push([img.alt, Math.round(top - y)]);
          }
          return out;
        });
        assert.deepEqual(cropped, [], 'Cut off in the train strip at ' + width + ' × ' + height);
      }
      await shot('phone-' + width + '-' + Object.keys(views).indexOf(query));
    }
    await p.close();
  }
  console.log('Phone sizes and the camera cutout passed');
}

async function overlays() {
  await click(entry('tank'));
  await click('#patina button');
  await p.waitForSelector('#patina ui-select-content[data-open]');
  await p.keyboard.press('b');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#patina ui-select-content', { state: 'hidden' });
  assert.ok(await p.isVisible('#model-view'), 'Escape closed the model along with the list');
  await p.focus('#weather input');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('PageUp');
  const wear = Number(await ui().value('#weather'));
  assert.ok(wear > 1, 'The keyboard should move the slider');
  assert.equal(await p.textContent('#wear-amount'), wear + '%');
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
  assert.equal(await ui().value('#weather'), String(wear));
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
  await click(car('car-2'));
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
  assert.deepEqual(await models(), originalTrain);
  assert.equal(await p.locator('.tile').count(), catalogChoices().length);
  assert.equal(await p.textContent('#car-tools strong'), 'Tank wagon');
  await shot('desk-train');
  // Select the engine on the canvas itself. The train strip follows the same selection.
  const rect = await p.locator('#railway').boundingBox();
  await p.mouse.click(rect.x + rect.width * 0.31, rect.y + rect.height * 0.56);
  assert.equal(await p.getAttribute(car('car-1'), 'aria-pressed'), 'true');
  await click('#edit');
  await settle();
  await shot('edit-engine');
  assert.equal(await p.textContent('#apply-model'), 'Apply to this engine');
  await click('#back-to-layout');
  await click(entry('engine'));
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
  // Six alternatives now overflow the carousel at this viewport. The same
  // arrow inspects the next model on wider screens where all cards fit.
  const overflow = await p
    .locator('#other-models')
    .evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  assert.equal(
    await p.getAttribute('#more-models', 'aria-label'),
    overflow ? 'Browse more models' : 'Inspect next model',
  );
  await click('#more-models');
  if (overflow) {
    await p.waitForFunction(() => document.querySelector('#other-models').scrollLeft > 0);
    assert.equal(await p.textContent('#model-name'), 'Tank engine');
    await click('#other-models [data-entry="shunter"]');
  }
  assert.equal(await p.textContent('#model-name'), 'Shunter');
  await p.locator('#other-models [data-entry="engine"]').click();
  assert.equal(await p.textContent('#model-name'), 'Tank engine');
  await click('#back-to-layout');
  await click(entry('coach'));
  await click('#colors button:nth-child(2)');
  await click('#run-tab');
  await click('#discard');
  assert.deepEqual(await models(), originalTrain);
  assert.equal(await state(), null);
  await p.keyboard.press('b');
  await p.fill('#find-model', 'no models match');
  await click('#collection .empty button');
  await p.fill('#find-model', '24 136');
  assert.equal(await p.locator('.tile').count(), 1);
  await p.fill('#find-model', '');
  // The list stays whole. A category button jumps to its group.
  assert.equal(
    await p.locator('[data-group=Locomotives] .tile').count(),
    modelIds.filter(isEngine).length,
  );
  await click('#kinds [data-kind=Buildings]');
  await p.waitForFunction(
    () =>
      document.querySelector('#kinds [aria-pressed=true]').dataset.kind === 'Buildings' &&
      document.querySelector('#collection').scrollTop > 0,
  );
  await click('#kinds [data-kind=Locomotives]');
  await p.waitForFunction(() => document.querySelector('#collection').scrollTop === 0);
  await overlays();
  if (allModels) await checkModels();
  console.log('Catalog, canvas selection and inspection passed');

  // Inspect and cancel an engine, then switch from a preview. Neither action resets the route.
  const start = await motion();
  await click(car('car-1'));
  await click('#replace');
  await click(entry('branch'));
  assert.equal((await models())[0], 'branch');
  await click('#cancel-edit');
  assert.deepEqual(await models(), originalTrain);
  await click('#replace');
  await click(entry('shunter'));
  await settle();
  await shot('shunter-preview');
  await click('#accept');
  assert.equal((await state()).train[0].model, 'shunter');
  assert.equal(await motion(), start);
  await click(car('car-2'));
  await click('#replace');
  await click(entry('timber'));
  await click('#accept');
  assert.equal((await models())[1], 'timber');
  await click('#undo');
  assert.equal((await models())[1], 'tank');
  await click('#append');
  await click(entry('tank'));
  await click('#preview-edit');
  assert.equal(await p.textContent('#apply-model'), 'Add to train');
  await click('#colors button:nth-child(2)');
  await click('[data-part="trim"]');
  await click('#sheens [value="Satin"]');
  await ui().choose('#patina', 'Soot');
  await ui().slide('#weather', 42);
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
  assert.equal((await state()).train.length, 4, 'saving a variant must leave the train alone');
  await click('#apply-model');
  assert.deepEqual(await models(), ['shunter', 'tank', 'van', 'coach', 'tank']);
  const edited = await state();
  const second = edited.train[4];
  assert.equal(second.number, '42 001');
  assert.equal(second.weather, 42);
  assert.equal(second.color, 0xe6d6ad);
  assert.equal(second.paints.trim.sheen, 'Satin');
  assert.equal(second.patina, 'Soot');
  assert.equal(edited.train[1].paints, undefined);
  assert.equal(edited.train[1].number, '24 136');
  assert.equal(edited.train[1].color, catalog.tank.color);
  assert.notEqual(edited.train[1].id, second.id);
  await settle();
  await shot('assembled');
  await click('#kinds [data-kind="My variants"]');
  await click(entry(edited.variants[0].id));
  assert.equal(await p.inputValue('#model-number'), '42 001');
  await click('[data-part="trim"]');
  assert.equal(await ui().value('#patina'), 'Soot');
  assert.equal(await p.getAttribute('#sheens [aria-pressed=true]', 'value'), 'Satin');
  await click('#back-to-layout');
  await click('#layout-tab');
  await click(entry(second.id));
  await click('#edit');
  await p.fill('#model-number', '42 002');
  await click('#apply-model');
  assert.equal((await state()).train[4].number, '42 002');
  assert.equal((await state()).variants[0].number, '42 001');
  console.log('Replacements, preview, variant and independent numbering passed');
  await click('#catalog-tab');

  await p.locator(car(second.id)).dragTo(p.locator(car('car-2')), { targetPosition: { x: 12, y: 30 } });
  assert.equal((await state()).train[1].id, second.id);
  await clickMenu('Move later');
  assert.equal((await state()).train[2].id, second.id);
  await p.locator(car(second.id)).press('Alt+ArrowLeft');
  assert.equal((await state()).train[1].id, second.id);
  await clickMenu('Remove from train');
  assert.equal((await models()).length, 4);
  await click('#undo');
  assert.equal((await state()).train[1].number, '42 002');
  await click('#redo');
  assert.equal((await models()).length, 4);
  await click('#undo');
  await p.locator(entry('timber')).dragTo(p.locator(car('car-3')), { targetPosition: { x: 15, y: 25 } });
  assert.deepEqual(await models(), ['shunter', 'tank', 'tank', 'timber', 'van', 'coach']);
  await clickMenu('Insert wagon after');
  await click(entry('coach'));
  await click('#accept');
  assert.equal((await models())[4], 'coach');
  await clickMenu('Duplicate wagon');
  assert.equal((await models())[5], 'coach');
  for (let i = 0; i < 2; ++i) await click('#undo');
  await click('#layout-tab');
  await click(entry('person-1'));
  await click('#edit');
  await click('#colors button:nth-child(2)');
  await click('#apply-model');
  assert.equal((await state()).scenery.find((s) => s.id === 'person-1').color, 0xcc9034);
  await click('#catalog-tab');
  await click(entry('branch'));
  await click('#apply-model');
  assert.equal((await models())[0], 'branch');
  const saved = await state();
  // The scenery goes on while the train is paused. Here it rests, so that the pictures settle.
  await p.evaluate(() => localStorage.setItem('layoutyard.animation', 'off'));
  await p.reload();
  await ready();
  assert.deepEqual(await state(), saved);
  assert.deepEqual(
    await models(),
    saved.train.map((c) => c.model),
  );
  await settle();
  await shot('restored');
  console.log('Reordering, inserting, removing, scenery and reload passed');
  await p.keyboard.press('b');
  assert.equal(await p.getAttribute('[data-cam][aria-pressed=true]', 'data-cam'), 'follow');
  assert.equal(await p.locator('#dots circle').count(), saved.train.length);
  const position = await motion();
  await p.waitForFunction(
    (value) => document.getElementById('dot0').getAttribute('transform') !== value,
    position,
  );
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Space');
  await settle();
  const stopped = await motion();
  await p.keyboard.press('b');
  assert.equal(await p.getAttribute(car(second.id), 'aria-pressed'), 'true');
  await clickMenu('Move later');
  await click(entry('electric'));
  await click('#apply-model');
  await click('#run-tab');
  await settle();
  assertSameStop(stopped, await motion());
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
  assert.deepEqual(await models(), originalTrain);
  assert.equal((await state()).variants[0].name, 'Dairy wagon');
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
  await shot('phone-train');
  await tap(car('car-1'));
  await tap('#edit');
  await settle();
  await shot('phone-model');
  for (const action of ['#apply-model', '#save-variant']) {
    const bounds = await p.locator(action).boundingBox();
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 844, action + ' is outside the phone screen');
  }
  await tap('#finish-presets');
  await tap('#preset-choices button:nth-child(2)');
  assert.equal(await ui().value('#weather'), '32');
  await tap('#undo');
  assert.equal(await ui().value('#weather'), '0');
  await p.locator('#other-models button').filter({ hasText: 'Shunter' }).tap();
  await tap('#apply-model');
  assert.equal((await models())[0], 'shunter');
  await tap('#append');
  await tap(entry('timber'));
  await tap('#accept');
  await ui().fromMenu('#more-actions', 'Move earlier', true);
  assert.equal((await models())[3], 'timber');
  await ui().fromMenu('#more-actions', 'Remove from train', true);
  assert.equal((await models()).length, 4);
  await tap('#run-tab');
  await tap('#enter-build');
  await settle();
  await p.close();

  await phones();
  p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  monitor(p);
  await p.route(/^https?:/, (request) => request.abort());
  await p.goto(pathToFileURL('dist/falkenried.html').href + '?model=engine');
  await ready();
  await settle();
  assert.equal(await p.textContent('#model-name'), 'Tank engine');
  await click('#back-to-layout');
  await click('#append');
  await click(entry('coach'));
  await click('#accept');
  assert.equal((await models()).length, 5);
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
