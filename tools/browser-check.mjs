// Build first. Uses a private loopback port and the installed Chrome, without downloading a browser.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkContact } from './contact-check.mjs';
import { closeView, opened, openView, setView } from './controls.mjs';

const profile = process.argv.includes('--profile'),
  shots = process.argv.includes('--shots');
const dir = process.env.REVIEW_DIR ?? '.local/review';
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await checkContact(p);
  console.log('Contact shadows passed on four sloping planes and a raised edge');
  const failures = [];
  p.on('pageerror', (err) => failures.push(err.message));
  p.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text());
  });
  p.on('requestfailed', (r) => failures.push(r.url()));
  const active = () => p.getAttribute('[data-cam][aria-pressed=true]', 'data-cam');
  const pos = () => p.getAttribute('#dot0', 'transform');
  const settled = () =>
    p.waitForSelector('#railway[data-settled]', { state: 'attached', timeout: 12000 });
  const capture = async (name) => {
    if (shots) await p.screenshot({ path: dir + '/' + name + '.png' });
  };
  async function load(params = 'play') {
    await p.goto(url + '?' + params);
    await opened(p);
    if (new URLSearchParams(params).has('still')) await settled();
  }
  async function measure(n) {
    // Interval timing includes browser scheduling, compositor, CPU and GPU load.
    return p.evaluate(async (n) => {
      const times = [];
      const canvas = document.getElementById('railway');
      let previous = 0;
      for (let f = 0; f <= n + 20; f++) {
        const stamp = await new Promise(requestAnimationFrame);
        if (f > 20) times.push(stamp - previous);
        previous = stamp;
      }
      times.sort((a, b) => a - b);
      return {
        renderSize: [canvas.width, canvas.height],
        samples: times.length,
        medianMs: Number(times[Math.floor(0.5 * n)].toFixed(2)),
        p95Ms: Number(times[Math.ceil(0.95 * n) - 1].toFixed(2)),
        meanFPS: Number(((1000 * n) / times.reduce((a, b) => a + b, 0)).toFixed(1)),
      };
    }, n);
  }
  await load();
  const env = await p.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return [
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'Unknown GPU',
      gl.drawingBufferWidth,
      gl.drawingBufferHeight,
      Math.round(performance.getEntriesByName('railway-ready')[0].startTime),
    ];
  });
  console.log('Chrome', browser.version(), env, '(last number is first scene submission in ms)');
  if (profile) {
    for (const preset of ['follow', 'cab', 'layout']) {
      await load('view=' + preset + '&s=26');
      await p.waitForTimeout(3600);
      console.log(preset, await measure(180));
    }
    await load();
  }
  assert.equal(await active(), 'follow');
  for (const [key, name] of [
    ['ArrowLeft', 'Coach'],
    ['ArrowRight', 'Locomotive'],
  ]) {
    await p.keyboard.press(key);
    assert.equal(await p.textContent('#carname'), name);
  }
  for (const name of ['Tank wagon', 'Goods van', 'Coach', 'Locomotive']) {
    await p.click('#next');
    assert.equal(await p.textContent('#carname'), name);
  }
  const x0 = await pos();
  await p.waitForTimeout(380);
  assert.notEqual(await pos(), x0);
  await p.keyboard.press('Space');
  await p.waitForTimeout(180);
  const x1 = await pos();
  const closeUp = p.locator('#railway');
  const waiting = await closeUp.screenshot();
  await p.waitForTimeout(400);
  assert.equal(await pos(), x1);
  assert.notDeepEqual(await closeUp.screenshot(), waiting, 'The scenery goes on while the train is paused');
  assert.equal(await p.getAttribute('#railway', 'data-settled'), null);
  // Without the scenery's own motion nothing is left that moves.
  const animate = (mode) => setView(p, '#animation-' + mode);
  await animate('off');
  await settled();
  const before = await closeUp.screenshot();
  await p.mouse.move(640, 320);
  await p.mouse.wheel(0, -195);
  await p.waitForTimeout(300);
  await settled();
  assert.equal(await pos(), x1, 'Zoom should preserve the paused train position');
  assert.notDeepEqual(await closeUp.screenshot(), before, 'Zoom must change the rendered railway');
  await animate('auto');
  await p.click('#reverse');
  assert.equal(await p.getAttribute('#reverse', 'aria-pressed'), 'true');
  await p.click('#play');
  await p.waitForTimeout(420);
  assert.notEqual(await pos(), x1);
  await p.click('#play');
  await p.click('#slider', { position: { x: 12, y: 9 } });
  assert.ok(Number(await p.textContent('#speed')) < 20);
  await p.click('#map', { position: { x: 15, y: 25 } });
  assert.notEqual(await pos(), x1);
  for (const view of ['bridge', 'layout', 'platform', 'cab', 'free', 'follow']) {
    await p.click('[data-cam="' + view + '"]');
    assert.equal(await active(), view);
    if (view === 'platform' || view === 'bridge') {
      assert.ok(await p.isVisible('#bring'));
      await p.click('#bring');
      assert.equal(await active(), view);
    }
  }
  await p.click('#restart');
  await p.keyboard.press('2');
  await p.mouse.move(655, 300);
  await p.mouse.down();
  await p.mouse.move(564, 329, { steps: 5 });
  await p.mouse.up();
  await p.mouse.wheel(0, -170);
  await p.keyboard.down('w');
  await p.waitForTimeout(120);
  await p.keyboard.up('w');
  assert.equal(await active(), 'free');
  await p.click('#open-help');
  await p.waitForSelector('#guide ui-dialog-content', { state: 'visible' });
  await p.keyboard.press('Escape');
  await p.waitForSelector('#guide ui-dialog-content', { state: 'hidden' });
  await openView(p);
  await p.click('#light-dusk');
  assert.equal(await p.getAttribute('#light-dusk', 'aria-pressed'), 'true');
  await p.click('#aperture');
  assert.equal(await p.getAttribute('#aperture', 'aria-pressed'), 'false');
  assert.equal(await p.getAttribute('#graphics-auto', 'aria-pressed'), 'true');
  await p.waitForTimeout(210);
  await capture('graphics');
  const pixels = () => p.evaluate(() => document.getElementById('railway').width);
  const normal = await pixels();
  const choose = async (mode) => {
    const before = await pixels();
    await p.click('#graphics-' + mode);
    assert.equal(await p.getAttribute('#graphics-' + mode, 'aria-pressed'), 'true');
    await p.waitForFunction((w) => document.getElementById('railway').width !== w, before);
  };
  await choose('smoother');
  assert.ok((await pixels()) < normal);
  await choose('detail');
  assert.ok((await pixels()) > normal);
  // Off stops the scenery at once, and the choice stays in this browser.
  const animated = (mode) => p.getAttribute('#animation-' + mode, 'aria-pressed');
  assert.equal(await animated('auto'), 'true');
  const hint = await p.textContent('#view-hint');
  await p.click('#animation-off');
  assert.equal(await animated('off'), 'true');
  assert.equal(await animated('auto'), 'false');
  assert.notEqual(await p.textContent('#view-hint'), hint);
  await settled();
  assert.equal(await p.getAttribute('#graphics-detail', 'aria-pressed'), 'true', 'Graphics stay as they are');
  await p.click('#hide');
  assert.ok(await p.isVisible('#restore'));
  await p.click('#restore');
  // The trains go back. The camera stays where the player put it.
  await p.click('#restart');
  assert.equal(await active(), 'free');
  await p.click('[data-cam="follow"]');
  await p.keyboard.press('Space');
  await p.waitForTimeout(210);
  assert.match(await p.getAttribute('#play', 'aria-label'), /^Pause /);
  await load('still');
  await openView(p);
  assert.equal(await p.getAttribute('#graphics-detail', 'aria-pressed'), 'true', 'Remember the graphics setting');
  assert.equal(await animated('off'), 'true', 'Remember the animation setting');
  await p.click('#animation-auto');
  await choose('auto');
  await closeView(p);
  assert.equal(await pixels(), normal);
  // From the fixed default camera, this position hits the broad side of the tank wagon.
  await p.mouse.dblclick(974, 347);
  assert.equal(await p.textContent('#carname'), 'Tank wagon');
  await p.keyboard.press('Home');
  await p.keyboard.press('ArrowLeft');
  await settled();
  assert.equal(await p.textContent('#carname'), 'Locomotive');
  await p.mouse.dblclick(583, 415);
  await settled();
  assert.equal(await active(), 'follow', 'A detail on the currently followed locomotive stays tracked');
  await p.keyboard.press('3');
  await settled();
  const cab = await closeUp.screenshot();
  await p.mouse.move(550, 340);
  await p.mouse.down();
  await p.mouse.move(680, 356, { steps: 5 });
  await p.mouse.up();
  await settled();
  assert.notDeepEqual(await closeUp.screenshot(), cab, 'Dragging in Cab should turn the camera');
  await p.keyboard.press('2');
  // A map jump must remove the old train shadow, including on the far
  // side of the layout. Compare identical, fully settled camera views.
  await load('still&view=layout');
  const mapSize = await p.locator('#map').boundingBox();
  async function jump(fraction) {
    const old = await pos();
    await p.click('#map', { position: { x: mapSize.width * fraction, y: mapSize.height * 0.45 } });
    await p.waitForFunction(
      (before) => document.getElementById('dot0').getAttribute('transform') !== before,
      old,
    );
    await settled();
    return p.screenshot({ clip: { x: 16, y: 95, width: 1248, height: 575 }, animations: 'disabled' });
  }
  const left = await jump(0.09);
  const right = await jump(0.91);
  assert.ok(!left.equals(right), 'The train should cross the layout');
  assert.ok(left.equals(await jump(0.09)), 'Revisiting a position must remove the other train shadow');
  if (shots) {
    for (const [name, q] of Object.entries({
      start: '',
      oil: 'car=1&s=36',
      van: 'car=2&s=47',
      coach: 'car=3&s=59',
      station: 'view=platform&s=34',
      cab: 'view=cab&s=57',
      bridge: 'view=bridge&s=69',
      west: 's=112',
      bend: 's=154',
      mill: 's=210',
      river: 's=190',
      east: 's=305',
      plan: 'view=layout',
      dusk: 'dusk',
      macro: 'cam=0,4.2,40,9,3,33',
      verge: 'cam=-1,1.3,42,4,0.42,37.5',
      spruce: 'cam=-48,6.7,37,-40.5,5.85,26',
      path: 'cam=6,5,13,22,3.8,11',
    })) {
      await load('still&' + q);
      await capture(name);
    }
    await load('s=20');
    await p.waitForTimeout(1300);
    await capture('run');
  }
  for (const [w, h] of [
    [1440, 900],
    [1024, 768],
    [800, 600],
    [844, 390],
    [667, 375],
    [390, 844],
    [360, 740],
    [320, 640],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(240);
    const bad = await p.evaluate(() => {
      const all = [
        ...document.querySelectorAll('#top .layout-name,#top .switch,#top .bar-tools,#subject,.panel'),
      ]
        .map((e) => e.getBoundingClientRect())
        .filter((b) => b.width > 0);
      return all.some(
        (a, i) =>
          a.left < -0.01 ||
          a.top < -0.01 ||
          a.right > innerWidth + 0.01 ||
          a.bottom > innerHeight + 0.01 ||
          all
            .slice(i + 1)
            .some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
      );
    });
    assert.equal(bad, false, 'Controls overlap at ' + w + '×' + h);
    if (w === 390 || w === 844) await capture('mobile' + w);
    if (w === 390 || w === 320) {
      await openView(p);
      await p.waitForSelector('#graphics-detail');
      assert.ok(await p.locator('#view-menu .segments button').evaluateAll((buttons) =>
        buttons.every((button) => button.scrollWidth <= button.clientWidth)));
      await p.waitForTimeout(210);
      await capture('graphics-' + w);
      await closeView(p);
    }
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  const attempted = [];
  await p.route(/^https?:/, (route) => {
    attempted.push(route.request().url());
    return route.abort();
  });
  await p.goto(pathToFileURL('dist/falkenried.html').href + '?still&view=follow&car=3');
  await settled();
  assert.equal(await p.textContent('#carname'), 'Coach');
  const offlineStart = await pos();
  await p.keyboard.press('Space');
  await p.waitForTimeout(300);
  assert.notEqual(await pos(), offlineStart);
  if (process.argv.includes('--lap')) {
    // Read the same four vehicle markers that the user sees on the route map.
    await p.keyboard.press('2');
    await p.focus('#slider input');
    await p.keyboard.press('End');
    assert.equal(await p.textContent('#speed'), '60');
    await p.keyboard.press('KeyH');
    const lap = await p.evaluate(async () => {
      const dots = [0, 1, 2, 3].map((i) => document.getElementById('dot' + i));
      const read = () =>
        dots.map((dot) => dot.getAttribute('transform').slice(10, -1).trim().split(' ').map(Number));
      const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);
      const canvas = document.getElementById('railway');
      const sizes = new Set();
      let previous = read(),
        total = 0,
        frames = 0,
        longestStep = 0,
        largestGap = 0;
      const start = performance.now();
      let stamp = start;
      while (total < 364 && stamp - start < 42000) {
        stamp = await new Promise(requestAnimationFrame);
        sizes.add(canvas.width + '×' + canvas.height);
        const now = read();
        for (let i = 0; i < now.length; i++) {
          const step = distance(now[i], previous[i]);
          longestStep = Math.max(longestStep, step);
          if (i === 0) total += step;
          else largestGap = Math.max(largestGap, distance(now[i], now[i - 1]));
        }
        previous = now;
        frames++;
      }
      return {
        total,
        longestStep,
        largestGap,
        renderSizes: [...sizes],
        meanFPS: (1000 * frames) / (stamp - start),
      };
    });
    console.log('Offline lap', lap);
    assert.ok(lap.total >= 364, 'A complete lap should include both straights and both turns');
    // Simulation caps one time step at 100 ms. Allow for marker rounding.
    assert.ok(lap.longestStep < 1.8);
    assert.ok(lap.largestGap < 11.7);
    for (const size of lap.renderSizes) {
      const [width, height] = size.split('×').map(Number);
      assert.ok(width >= 1152 && width <= 2498 && Math.abs(width / height - 1.6) < 0.003, size);
    }
  }
  assert.deepEqual(attempted, [], 'Portable HTML must make no network requests');
  await p.close();
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  touch.on('pageerror', (err) => failures.push(err.message));
  touch.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text());
  });
  await touch.goto(url + '?still');
  await touch.waitForSelector('#railway[data-settled]', { state: 'attached' });
  await touch.tap('#next');
  assert.equal(await touch.textContent('#carname'), 'Tank wagon');
  await touch.tap('[data-cam="bridge"]');
  await touch.tap('#bring');
  await touch.tap('#play');
  const start = await touch.getAttribute('#dot0', 'transform');
  await touch.waitForTimeout(330);
  assert.notEqual(await touch.getAttribute('#dot0', 'transform'), start);
  await touch.close();
  if (shots) {
    // Match the exact single frame of each moving vehicle. Never use a
    // simulated clock in the performance run or paused refinement here.
    const starts = [27, 37.3, 47.4, 58.8];
    for (const [i, s] of starts.entries()) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      page.on('pageerror', (err) => failures.push(err.message));
      page.on('console', (m) => {
        if (m.type() === 'error') failures.push(m.text());
      });
      const time = new Date('2026-03-15T12:00:00Z');
      await page.clock.install({ time });
      await page.clock.pauseAt(new Date(time.getTime() + 1000));
      await page.goto(pathToFileURL('dist/falkenried.html').href + '?clean&car=' + i + '&s=' + s);
      await page.clock.runFor(960);
      assert.equal(await page.evaluate(() => performance.getEntriesByName('railway-ready').length), 1);
      assert.equal(await page.getAttribute('#railway', 'data-settled'), null);
      assert.equal(await page.getAttribute('#railway', 'width'), '1600');
      const x = parseFloat((await page.getAttribute('#dot0', 'transform')).slice(10));
      assert.ok(
        Math.abs(39 - s - x - 5.16) < 0.1,
        'The locomotive should have advanced by about 5.16 m',
      );
      await page.screenshot({ path: dir + '/running-' + i + '.png', animations: 'disabled' });
      await page.close();
    }
  }
  assert.deepEqual(failures, []);
  console.log('Browser checks passed');
} finally {
  await browser?.close();
  await server.close();
}
