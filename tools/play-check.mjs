// Build first. Drives trains the way a person does: chooses one, reverses it, takes over the signals,
// holds it at one, lets two trains collide, puts everything back and hands the signals over again.
// Add --shots for pictures.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { opened } from './controls.mjs';

const shots = process.argv.includes('--shots'),
  dir = process.env.REVIEW_DIR ?? '.local/review';
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const failures = [];
  async function open(params, viewport = { width: 1280, height: 800 }, options = {}) {
    const page = await browser.newPage({ viewport, ...options });
    page.on('pageerror', (err) => failures.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(msg.text());
    });
    await page.goto(url + '?' + params);
    await opened(page);
    return page;
  }
  const capture = async (p, name) => {
    if (shots) await p.screenshot({ path: `${dir}/play-${name}.png` });
  };
  const status = (p, i) => p.textContent(`[data-train="${i}"] small`);
  const waitFor = (p, i, text, timeout = 40000) =>
    p.waitForFunction(
      ([i, text]) => document.querySelector(`[data-train="${i}"] small`).textContent.includes(text),
      [i, text],
      { timeout },
    );
  const engines = (p) =>
    p.$$eval('#dot0, #traffic .train > :last-child', (all) =>
      all.sort((a, b) => (b.id === 'dot0') - (a.id === 'dot0')).map((dot) => dot.getAttribute('transform')),
    );
  const press = (p, selector) => p.dispatchEvent(selector, 'keydown', { key: 'Enter', bubbles: true });
  const signal = (id) => `#map [data-signal="${id}"]`;

  // Automatic: every train has a button, and the points on the board choose the route.
  {
    const p = await open('layout=lapland&run');
    assert.deepEqual(await p.$$eval('[data-train] b', (all) => all.map((b) => b.textContent)), ['Santa Express', 'Night train']);
    await p.click('[data-train="1"]');
    assert.equal(await p.getAttribute('[data-train="1"]', 'aria-pressed'), 'true');
    assert.match(await p.textContent('#carname'), /Night train/);
    const other = await status(p, 0);
    await p.keyboard.press('ArrowDown');
    await p.waitForTimeout(200);
    assert.equal(await status(p, 0), other, 'Speed must only change for the chosen train');
    assert.notEqual(await p.textContent('#speed'), other.split(' ')[0]);
    await p.keyboard.press('n');
    assert.equal(await p.getAttribute('[data-train="0"]', 'aria-pressed'), 'true');
    // Each train has its own pause.
    for (const [mine, other] of [[0, 1], [1, 0]]) {
      await p.click(`[data-train="${mine}"]`);
      assert.match(await p.getAttribute('#play', 'aria-label'), /^Pause (Santa Express|Night train) /);
      await p.click('#play');
      await waitFor(p, mine, 'Paused');
      assert.match(await status(p, other), /km\/h/);
      const before = await engines(p);
      await p.waitForTimeout(700);
      const after = await engines(p);
      assert.equal(after[mine], before[mine], 'The paused train should stand still');
      assert.notEqual(after[other], before[other], 'The other train should go on');
      await p.click('#play');
      await waitFor(p, mine, 'km/h');
    }
    await p.click('[data-train="0"]');
    const route = await p.textContent('#route-name');
    const count = await p.locator('#map .points').count();
    assert.ok(count > 2);
    let turned = false;
    for (let i = 0; i < count && !turned; i++) {
      await press(p, `#map .points >> nth=${i}`);
      await p.waitForTimeout(80);
      turned = (await p.textContent('#route-name')) !== route;
    }
    assert.ok(turned, 'Points on the board must change the route');
    await capture(p, 'automatic');
    await p.close();
  }

  // Manual: the train goes on from where it is, and a visitor arrives.
  const p = await open('layout=falkenried&play');
  const pressed = (id) => p.getAttribute('#' + id, 'aria-pressed');
  const manual = (on) => p.click(on ? '#signals-manual' : '#signals-auto');
  assert.equal(await pressed('mode-play'), 'true');
  assert.equal(await pressed('signals-auto'), 'true');
  assert.ok((await p.locator('[data-train]').count()) <= 1);
  await p.waitForTimeout(600);
  await manual(true);
  assert.equal(await pressed('signals-manual'), 'true');
  assert.match(await p.textContent('#tip'), /Trains can crash/);
  await p.waitForSelector('[data-train="1"]');
  await p.waitForSelector('#signs', { state: 'visible' });
  assert.match(await status(p, 0), /km\/h/, 'The train should go on');
  // All trains stop, and go back to where they began.
  await p.click('#halt');
  await waitFor(p, 0, 'Stopped');
  await waitFor(p, 1, 'Stopped');
  // The signs are away while the trains go back.
  const backHome = async () => {
    await p.click('#restart');
    await p.waitForSelector('#signs', { state: 'hidden' });
    await p.waitForSelector('#signs:visible', { timeout: 10000 });
  };
  await backHome();
  const start = await engines(p);
  await p.click('[data-train="0"]');
  await p.click('#play');
  await waitFor(p, 0, 'km/h');
  await p.waitForTimeout(1500);
  const going = await engines(p);
  assert.notEqual(going[0], start[0], 'The chosen train should move');
  assert.equal(going[1], start[1], 'The other train should stand still');
  await p.click('#play');
  await waitFor(p, 0, 'Stopped');
  await p.keyboard.press('r');
  await p.keyboard.press('Space');
  await p.waitForTimeout(1500);
  const at = (all) => all[0].slice(10, -1).trim().split(/[ ,]+/).map(Number),
    way = (from, to) => at(to).map((v, i) => v - at(from)[i]);
  const back = await engines(p);
  await p.waitForTimeout(700);
  const [out, home] = [way(start, going), way(back, await engines(p))];
  assert.ok(out[0] * home[0] + out[1] * home[1] < 0, 'It should come back');
  // All signals at red: it has to stop before the first one.
  const ids = await p.$$eval('#map .signal', (all) => all.map((s) => s.dataset.signal));
  assert.ok(ids.length >= 2);
  for (const id of ids) await press(p, signal(id));
  await p.waitForFunction((n) => document.querySelectorAll('#map .signal.held').length === n, ids.length);
  await waitFor(p, 0, 'Red signal');
  await capture(p, 'red');
  for (const id of ids) await press(p, signal(id));
  await waitFor(p, 0, 'km/h');
  await p.keyboard.press('x');
  await waitFor(p, 0, 'Stopped');
  await p.keyboard.press('r');

  // On Automatic the trains keep apart, even head-on.
  const headOn = async () => {
    await p.click('[data-train="1"]');
    if ((await p.getAttribute('#reverse', 'aria-pressed')) === 'false') await p.keyboard.press('r');
    await p.keyboard.press('Space');
    await p.click('[data-train="0"]');
    await p.keyboard.press('Space');
  };
  await headOn();
  await manual(false);
  assert.match(await p.textContent('#tip'), /keep the trains apart again/);
  await p.waitForSelector('#signs', { state: 'hidden' });
  assert.equal(await p.locator('[data-train]').count(), 2, 'The visitor stays');
  await p.waitForTimeout(9000);
  assert.ok(!(await p.isVisible('#crash')));
  for (const i of [0, 1]) assert.ok(!(await status(p, i)).includes('Off'));
  await manual(true);
  await p.click('#halt');
  await waitFor(p, 0, 'Stopped');
  await waitFor(p, 1, 'Stopped');
  await backHome();

  // Without them they meet.
  const before = await engines(p);
  await headOn();
  await waitFor(p, 0, 'Off the rails');
  assert.ok(await p.isHidden('#signs'));
  await capture(p, 'impact');
  await p.waitForSelector('#crash:visible', { timeout: 20000 });
  assert.match(await p.textContent('#crash-title'), /km\/h/);
  await capture(p, 'wreck');
  await p.click('#crash-again');
  await p.waitForSelector('#crash', { state: 'hidden' });
  await p.waitForSelector('#crash:visible', { timeout: 20000 });
  await p.click('#crash-restore');
  await waitFor(p, 0, 'Stopped');
  await p.waitForSelector('#signs:visible', { timeout: 10000 });
  assert.deepEqual(await engines(p), before, 'The trains should be back where they were');
  await p.click('#play');
  await waitFor(p, 0, 'km/h');
  // Somebody in a hurry gets the last mode they chose.
  for (const way of [['build', 'play'], ['plan', 'build'], ['play', 'plan', 'play']]) {
    await p.evaluate((way) => way.forEach((mode) => document.getElementById('mode-' + mode).click()), way);
    await p.waitForTimeout(1800);
    const shown = await p.evaluate(() => ['plan', 'build'].filter((mode) => document.querySelector({ plan: '#plan', build: '#workshop' }[mode])?.checkVisibility()));
    assert.deepEqual(shown, way.at(-1) === 'play' ? [] : [way.at(-1)], way.join(', '));
  }
  // A while in Build and in Plan leaves the signals to the player.
  await p.click('#mode-build');
  await p.waitForSelector('#workshop', { state: 'visible' });
  await p.click('#mode-plan');
  await p.waitForSelector('#plan', { state: 'visible' });
  await p.click('#mode-play');
  await p.waitForSelector('#signs', { state: 'visible' });
  assert.equal(await pressed('signals-manual'), 'true');
  await manual(false);
  await p.waitForSelector('#signs', { state: 'hidden' });
  await p.close();

  // Controls never cover each other or leave the window, also with the board open.
  for (const layout of ['kyoto', 'lapland', 'falkenried'])
    for (const [width, height] of [
      [1440, 900],
      [1200, 800],
      [1024, 768],
      [800, 600],
      [844, 390],
      [750, 292],
      [667, 375],
      [390, 844],
      [360, 740],
      [320, 640],
    ]) {
      const page = await open('layout=' + layout + '&play&still', { width, height });
      const check = async (what) => {
        await page.waitForTimeout(250);
        // The board slides in.
        await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.animationName === 'board').map((a) => a.finished)));
        const bad = await page.evaluate(() => {
          // The open board of a tablet on its side has the trains and the speed inside it, so its parts count there.
          const map = document.querySelector('.map.panel'),
            board = map && getComputedStyle(map).position === 'fixed' ? [...map.children] : [map];
          const boxes = [...document.querySelectorAll('#top .layout-name,#top .switch,#top .bar-tools,.panel:not(#crash,.map)'), ...board.filter(Boolean)]
            .map((e) => ({ name: e.id || e.className, shown: e.checkVisibility({ visibilityProperty: true }), ...e.getBoundingClientRect().toJSON() }))
            .filter((b) => b.width > 0 && b.shown);
          const whole = map?.checkVisibility() && map.getBoundingClientRect();
          if (whole && (whole.right > innerWidth + 0.01 || whole.bottom > innerHeight + 0.01 || whole.top < 0)) return ['the board leaves the window'];
          const out = boxes.filter(
            (a) => a.left < -0.01 || a.top < -0.01 || a.right > innerWidth + 0.01 || a.bottom > innerHeight + 0.01,
          );
          const over = boxes.flatMap((a, i) =>
            boxes
              .slice(i + 1)
              .filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
              .map((b) => a.name + ' × ' + b.name),
          );
          const cut = [...document.querySelectorAll('#trains b')].filter((b) => b.scrollWidth > b.clientWidth + 1);
          return [...out.map((b) => b.name + ' outside'), ...over, ...cut.map((b) => b.textContent + ' cut off')];
        });
        assert.deepEqual(bad, [], `${layout} at ${width}×${height} ${what}`);
        await capture(page, `${layout}-${width}${what && '-board'}`);
      };
      await check('');
      if (await page.isVisible('#board-toggle')) {
        await page.click('#board-toggle');
        await check('with the board');
      }
      await page.close();
    }
  assert.deepEqual(failures, []);
  console.log('Play checks passed');
} finally {
  await browser?.close();
  await server.close();
}
