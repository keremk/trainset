// Exercise a complete user journey on the built site, including page changes.
// Uses the same local Chrome and Vite preview as the other browser checks.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { makeRoute } from '../src/track/plan.ts';
import { unit } from '../src/track/running.ts';
import { projects } from '../src/railway/projects.ts';
import { Yard, otherRoute } from '../src/play/yard.ts';
import { act, coachAtRest, controls, goTo, inFront, onTable, opened, overOpenGround, ownKey, savedLayout, swapEngine } from './controls.mjs';

const dir = '.local/bernina';
const shots = process.argv.includes('--shots');
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser, p;
const failures = [];
async function page(mobile = false) {
  await p?.close();
  p = await browser.newPage({
    viewport: mobile ? { width: 393, height: 852 } : { width: 1360, height: 875 },
    deviceScaleFactor: 1,
    hasTouch: mobile,
  });
  p.setDefaultTimeout(16000);
  // The scenery goes on while the train is paused. Here it rests, so that the pictures settle.
  await p.addInitScript(() => localStorage.setItem('layoutyard.animation', 'off'));
  p.on('pageerror', (err) => failures.push(err.stack));
  p.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|shader error/i.test(m.text()))
      failures.push(m.text());
  });
  // Whoever leaves the start page while its clip still loads doesn't need it any more.
  const given = (req) => req.url().startsWith('blob:') && req.resourceType() === 'media' && req.failure()?.errorText === 'net::ERR_ABORTED';
  p.on('requestfailed', (req) => given(req) || failures.push(req.url()));
}
const ready = () => opened(p);
const settled = () =>
  p.waitForFunction(() => document.querySelector('#railway')?.dataset.settled === 'true');
const click = (s) => p.locator(s).click();
const ui = () => controls(p);
const cam = (id) => '[data-cam="' + id + '"]';
const selected = async (s) => assert.equal(await p.getAttribute(s, 'aria-pressed'), 'true', s);
// The starters stay as they are. A change goes into a copy.
const untouched = async () => {
  for (const id of ['bernina', 'falkenried']) assert.equal(await p.evaluate((key) => localStorage.getItem(key), projects[id].rules.key), null);
};
// The train that stands in front in Build, from the locomotive on
const train = async () => {
  await p.click('#line [data-kind=Trains]');
  return p.locator('#coupled .car').evaluateAll((all) =>
    all.sort((a, b) => b.style.zIndex - a.style.zIndex).map((n) => JSON.parse(n.dataset.finish)[0]),
  );
};
const shot = async (label) => {
  if (shots) await p.screenshot({ path: dir + '/' + label + '.png', animations: 'disabled' });
};
const named = (id) => projects.bernina.line.routes.find((r) => r.id === id).name;
const paused = async () => assert.match(await p.getAttribute('#play', 'aria-label'), /^Resume/);
const marks = () =>
  p.locator('#dots circle').evaluateAll((els) => els.map((el) => el.getAttribute('transform')));
const jig = async () => {
  const old = await marks();
  await p.waitForFunction(
    (prev) => document.querySelector('#dot0').getAttribute('transform') !== prev,
    old[0],
  );
};
// Another layout is a step back in the yard: the engine in the header leads to the start page, and the
// coach of the other one has the buttons.
const change = async (id, label) => {
  await click('#top .home');
  await p.waitForSelector('#shelf');
  await click('#shelf [data-to=' + id + ']');
  await coachAtRest(p, id);
  await p.locator('[data-coach=' + id + '] .go a', { hasText: label }).click();
  await p.waitForURL(new RegExp('layout=' + id));
  await ready();
};
async function controlsFit() {
  const problems = await p.evaluate(() => {
    const controls = document.querySelectorAll('button:enabled,select:enabled,a');
    return [...controls]
      .filter(
        (el) =>
          el.getClientRects().length &&
          el.getBoundingClientRect().width &&
          !el.closest(
            '[hidden],.hidden,#row,#coupled,.types,#other-models,.inspector,.product,.pop,.modal,[inert]',
          ),
      )
      .flatMap((el) => {
        // A row that scrolls sideways brings each of its buttons into view.
        if (el.closest('.slides')) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        if (!r.height || getComputedStyle(el).visibility !== 'visible') return [];
        const visible = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
          return [el.id || el.title || el.textContent, 'outside viewport'];
        if (!visible || !el.contains(visible))
          return [el.id || el.getAttribute('title') || el.textContent];
        return [];
      });
  });
  assert.deepEqual(
    problems,
    [],
    'Unreachable controls in ' + p.viewportSize().width + ' px ' + p.url() + ' ' + problems.join(', '),
  );
}
// Optional real-time pass. Measure rendered positions rather than a synthetic
// timer so a frozen vehicle, jump at a join or invalid camera stops the test.
async function circuit() {
  await page();
  await p.goto(url + '?layout=bernina&view=follow&speed=60&clean');
  await ready();
  const metres = makeRoute('station').length * unit;
  const result = await p.evaluate(async (target) => {
    const dot = document.querySelector('#dot0');
    const point = () =>
      dot
        .getAttribute('transform')
        .match(/[-\d.]+/g)
        .map(Number);
    let last = point(),
      count = 0,
      distance = 0,
      jump = 0;
    const samples = [];
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    let time = await frame();
    const start = time;
    while (distance < target && time - start < 115000) {
      const t = await frame(),
        pos = point(),
        delta = Math.hypot(pos[0] - last[0], pos[1] - last[1]);
      if (!Number.isFinite(delta)) throw new Error('Invalid map position');
      samples.push(t - time);
      time = t;
      last = pos;
      count++;
      jump = Math.max(jump, delta);
      distance += delta;
    }
    samples.sort((a, b) => a - b);
    return {
      distance: Math.round(distance),
      frames: count,
      fps: +((1000 * count) / (time - start)).toFixed(1),
      p95ms: Math.round(samples[Math.floor(0.95 * count)]),
      maxStep: +jump.toFixed(2),
    };
  }, metres);
  assert.ok(result.distance >= Math.floor(metres), 'Did not finish one station circuit');
  assert.ok(result.maxStep < 1.8, 'Train skipped a section of the track');
  console.log('Full Bernina station circuit at 60 km/h, desktop Chrome, 1360 × 875', result);
}
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  await page();
  await p.goto(url + '?layout=falkenried&build');
  await ready();
  await settled();
  assert.deepEqual(await train(), projects.falkenried.service);
  assert.ok(
    (await p.evaluate(() => performance.getEntriesByType('resource').filter((r) => /-(turn|window|run)-/.test(r.name)).length)) <= 1,
    'A layout loads only the picture that it opens with, not those of the start page',
  );
  await click('#top .layout-name');
  await p.waitForSelector('#layout-menu ui-menu-content[data-open]');
  await shot('menu');
  // Keystrokes in an open menu must not edit the train underneath.
  await p.keyboard.press('Delete');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#layout-menu ui-menu-content', { state: 'hidden' });
  assert.deepEqual(await train(), projects.falkenried.service);
  await untouched();
  await change('bernina', 'Build');
  await settled();
  assert.deepEqual(await train(), projects.bernina.service);
  await goTo(p, 'plan');
  await click('#track-play');
  assert.equal(await p.textContent('#track-plan-name'), 'High Crossing');
  await click('#plan [data-view=plan]');
  await selected('#track-path');
  await click('#plan [data-route=transfer]');
  await ui().slide('#track-position', 3419);
  await click('#track-reverse');
  await p.waitForFunction(() => document.querySelector('#track-status').textContent === 'Paused');
  await shot('track-plan');
  await goTo(p, 'play');
  await settled();
  await click(cam('layout'));
  await selected(cam('layout'));
  await paused();
  await selected('#reverse');
  assert.equal(await p.textContent('#route-name'), named('transfer'));
  assert.equal((await marks()).length, 5);
  await shot('snow-plan');
  await click(cam('piste'));
  await settled();
  await shot('ski-run');
  await click(cam('bridge'));
  await click('#bring');
  await settled();
  await shot('bridge');
  await click(cam('follow'));
  await settled();
  await shot('allegra');
  await click('#next');
  await click('#next');
  await click('#next');
  assert.equal(await p.textContent('#carname'), 'Bernina Panorama 1');
  await click(cam('cab'));
  await selected(cam('cab'));
  await click(cam('platform'));
  await click('#bring');
  await settled();
  await shot('station');
  // Tapping points asks the timetable for its route over the other track.
  const yard = new Yard(projects.bernina.line),
    { track } = yard;
  yard.arrange(track.route('transfer').path.map((run) => run.id), track.route('transfer').closed);
  const turn = yard.points.findIndex((points) => otherRoute(track, 'transfer', points) === 'high');
  assert.ok(turn >= 0);
  await p.locator('#map .points').nth(turn).press('Enter');
  await p.waitForFunction((name) => document.querySelector('#route-name').textContent === name, named('high'));
  assert.equal(await p.textContent('#route-state'), 'Next route');
  assert.equal(await p.locator('#map .turning').count(), 1);
  await click('#restart');
  await p.waitForFunction(() => document.querySelector('#route-state').textContent === 'Route');
  await ui().slide('#slider', 26);
  await click('#reverse');
  const where = await marks();
  await goTo(p, 'plan');
  await selected('#plan [data-route=high]');
  await selected('#track-reverse');
  await click('#plan [data-view=follow]');
  await goTo(p, 'play');
  await settled();
  await paused();
  await selected('#reverse');
  assert.equal(await ui().value('#slider'), '26');
  assert.deepEqual(await marks(), where);
  await click('#play');
  await jig();
  await click('#play');
  console.log(
    'Change of layouts, crossover, elevated plan, seven cameras, paused handoff and playback passed.',
  );
  await goTo(p, 'build');
  await settled();
  assert.deepEqual(await train(), projects.bernina.service);
  await shot('builder');
  // Someone on the slope can be chosen where they stand.
  await onTable(p, 'Skier');
  await act(p, 'Paint').click();
  await settled();
  await shot('skier');
  await click('#back-to-layout');

  await swapEngine(p, 're460');
  await (await inFront(p, 'intercity')).click();
  await settled();
  await shot('re460');
  const formation = ['re460', ...projects.bernina.service.slice(1), 'intercity'];
  assert.deepEqual(await train(), formation);
  await (await inFront(p, 'skier')).click();
  await p.waitForSelector('#workshop.carrying');
  await p.waitForTimeout(900);
  const at = await overOpenGround(p);
  await p.mouse.click(at.x, at.y);
  await p.waitForSelector('#workshop:not(.carrying)');
  const saved = await savedLayout(p),
    own = await ownKey(p);
  assert.equal(saved.scenery.at(-1).model, 'skier');
  assert.deepEqual(
    saved.trains[0].cars.map((c) => c.model),
    formation,
  );
  await untouched();
  await goTo(p, 'plan');
  await click('#plan [data-view=follow]');
  await goTo(p, 'play');
  assert.equal(await p.textContent('#carname'), 'SBB Re 460');
  assert.equal((await marks()).length, 6);
  await goTo(p, 'build');
  assert.deepEqual(await train(), formation);
  assert.equal(await p.isVisible('#storage-warning'), false);
  await change('falkenried', 'Plan');
  assert.equal(await p.textContent('#track-plan-name'), 'Single Loop');
  assert.equal(await p.isVisible('#track-routes'), false);
  await ui().slide('#track-position', 7789);
  await click('#notes');
  assert.match(await p.textContent('#track-fit'), /continuous oval/);
  await click('#track-close');
  await goTo(p, 'play');
  await ready();
  await paused();
  assert.equal(await p.locator('#map .points').count(), 0);
  await goTo(p, 'build');
  assert.deepEqual(await train(), projects.falkenried.service);
  assert.deepEqual(await p.evaluate((key) => JSON.parse(localStorage.getItem(key)), own), saved);
  console.log(
    'Swiss replacements, wagon insertion, skier placement, persistence and Single Loop passed.',
  );
  await page(true);
  for (const width of [320, 393, 768, 1024]) {
    await p.setViewportSize({ width, height: width === 320 ? 660 : 852 });
    await p.goto(url + '?layout=bernina&track&still');
    await ready();
    await controlsFit();
    await shot('table-' + width);
    await goTo(p, 'play', true);
    await ready();
    await settled();
    await controlsFit();
    await p.tap(cam('follow'));
    await selected(cam('follow'));
    await settled();
    await controlsFit();
    await shot('follow-' + width);
    await goTo(p, 'build', true);
    await settled();
    await controlsFit();
    await shot('build-' + width);
    if (width === 393) {
      await (await inFront(p, 'chalet')).tap();
      await p.waitForSelector('#workshop.carrying');
      await p.waitForTimeout(900);
      for (let i = 0; i < 40 && (await p.locator('#workshop.carrying').count()); i++) {
        await p.touchscreen.tap(60 + ((i * 97) % 270), 260 + ((i * 151) % 380));
        await p.waitForTimeout(60);
      }
      assert.equal((await savedLayout(p)).scenery.at(-1).model, 'chalet');
    }
  }
  console.log('Touch controls passed at phone and tablet sizes.');
  await page();
  await p.route(/^https?:/, (r) => r.abort());
  const file = pathToFileURL('dist/falkenried.html').href;
  await p.goto(file + '?layouts');
  await p.waitForFunction(() => document.querySelector('.field[data-to=bernina] img')?.naturalWidth);
  await click('.field[data-to=bernina]');
  await p.waitForFunction(() =>
    [...document.querySelectorAll('[data-coach=bernina] img')].every((image) => image.naturalWidth),
  );
  await shot('offline-start');
  await coachAtRest(p, 'bernina');
  await click('[data-coach=bernina] .go a:has-text("Plan")');
  await ready();
  await ui().slide('#track-position', 5000);
  await goTo(p, 'play');
  await ready();
  await settled();
  assert.equal((await marks()).length, 5);
  await goTo(p, 'build');
  await swapEngine(p, 'albula');
  await goTo(p, 'plan');
  await goTo(p, 'play');
  await settled();
  assert.equal((await savedLayout(p)).trains[0].cars[0].model, 'albula');
  await goTo(p, 'build');
  assert.equal((await train())[0], 'albula');
  console.log('Offline start page, train replacement, track and scene passed.');
  if (process.argv.includes('--lap')) await circuit();
  assert.deepEqual(failures, []);
  console.log('No failed requests or WebGL errors.');
} catch (e) {
  if (failures.length) console.error(failures);
  if (shots && p && !p.isClosed()) await shot('failed').catch(() => {});
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
