// Exercise the real decoded audio with the production content policy and the portable build.
// Chrome's speakers stay muted. The analyser taps only this page, before the device.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { projects } from '../src/railway/projects.ts';
import { controls, swapEngine } from './controls.mjs';
import { serveSite } from './site.mjs';

const { origin, close } = await serveSite();
const errors = [],
  requests = [];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(20_000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const file = /\/assets\/(\w+)-[^/]+\.mp3$/.exec(r.url());
    if (file) requests.push(file[1]);
  });
  await page.addInitScript(() => {
    const sources = new Set();
    window.startedCues = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      sources.add(this);
      if (!this.loop) window.startedCues.push(this.buffer.duration);
      this.addEventListener('ended', () => sources.delete(this));
      return start.apply(this, args);
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination) {
        const analyser = this.context.createAnalyser();
        connect.call(this, analyser);
        const data = new Float32Array(analyser.fftSize);
        window.soundProbe = () => {
          analyser.getFloatTimeDomainData(data);
          const active = [...sources];
          return {
            state: analyser.context.state,
            peak: Math.max(...data.map(Math.abs)),
            loops: active.filter((s) => s.loop).map((s) => s.playbackRate.value),
            cues: active.filter((s) => !s.loop).map((s) => s.buffer.duration),
          };
        };
      }
      return connect.call(this, node, ...args);
    };
  });
  const keys = (key) => page.keyboard.press(key);
  const shot = async (name) => {
    if (!process.argv.includes('--shots')) return;
    await mkdir('.local/sounds', { recursive: true });
    await page.waitForTimeout(350);
    await page.screenshot({ path: '.local/sounds/' + name + '.png' });
  };
  const audible = (count) =>
    page.waitForFunction((count) => {
      const probe = window.soundProbe?.();
      return probe?.state === 'running' && probe.peak > 0.001 && probe.loops.length === count;
    }, count);
  const silent = () => page.waitForFunction(() => window.soundProbe().state === 'suspended');
  // An analyser still sees samples when an iPhone's Silent Mode mutes the default session.
  const mockSession = (type, writable = true) =>
    page.evaluate(({ type, writable }) => {
      const session = Object.defineProperty({}, 'type', { value: type, writable });
      Object.defineProperty(navigator, 'audioSession', { value: session });
    }, { type, writable });
  const sessionType = () => page.evaluate(() => navigator.audioSession.type);
  const visibility = (hidden) =>
    page.evaluate((hidden) => {
      if (hidden) Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  const heard = (duration) =>
    page.waitForFunction(
      (duration) => window.soundProbe().cues.some((n) => Math.abs(n - duration) < 0.1),
      duration,
    );
  async function load(url) {
    requests.length = 0;
    await page.goto(url);
    await page.waitForSelector('#boot.ready', { state: 'attached' });
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => !!window.soundProbe), false);
    assert.deepEqual(requests, [], 'No audio requests before consent');
  }
  for (const [id, motors, place, signal, duration, count] of [
    ['lapland', 'steam diesel', 'alpine', 'whistle', 1.18, 5],
    ['falkenried', 'steam', 'meadow', 'whistle', 1.18, 3],
    ['bernina', 'electric', 'alpine', 'horn', 2.48, 3],
    ['kyoto', 'express', 'river', 'horn', 2.48, 5],
    ['montana', 'freight', 'prairie', 'western', 3.5, 5],
    // No background, and three engines at the roundhouse
    ['falkenried-1945', 'freight steam diesel', '', 'western', 3.5, 8],
  ]) {
    await load(origin + '/?layout=' + id + '&view=follow');
    if (id === 'falkenried') await mockSession('auto');
    if (id === 'bernina') await mockSession('auto', false);
    await page.click('#sound');
    await audible(count);
    assert.deepEqual(requests.sort(), [...motors.split(' '), place, signal, 'brake', 'wheels'].filter(Boolean).sort());
    await keys('t');
    await heard(duration);
    await shot(id);
    if (id === 'falkenried') {
      assert.equal(await sessionType(), 'playback');
      await visibility(true);
      await silent();
      assert.equal(await sessionType(), 'auto');
      await visibility(false);
      await audible(3);
      assert.equal(await sessionType(), 'playback');
      await page.evaluate(() => {
        document.querySelector('#sound').click();
        document.querySelector('#sound').click();
        document.querySelector('#signal').click();
      });
      await heard(duration);
      await audible(3);
      await controls(page).slide('#slider', 38);
      await page.waitForFunction(() => window.soundProbe().loops.some((rate) => rate > 1.35));
      await keys('r');
      await heard(0.85);
      // A paused train is quiet. The meadow around it isn't, and the whistle still works.
      await keys('Space');
      await page.waitForFunction(() => window.soundProbe().loops.every((rate) => rate <= 1));
      await audible(3);
      assert.equal(await sessionType(), 'playback');
      assert.equal(await page.isDisabled('#signal'), false);
      await keys('Space');
      await audible(3);
      await keys('b');
      await silent();
      await swapEngine(page, 'shunter');
      await page.click('#run-tab');
      await audible(3);
      assert.ok(requests.includes('diesel') && requests.includes('horn'));
      await page.click('#signal');
      await heard(2.48);
      await page.click('#help');
      await controls(page).slide('#train-volume', 0);
      await controls(page).slide('#scenery-volume', 0);
      await page.waitForFunction(() => window.soundProbe().peak < 0.00001);
      await controls(page).slide('#train-volume', 64);
      await controls(page).slide('#scenery-volume', 20);
      await audible(3);
      await shot('volume');
      await keys('Escape');
      assert.deepEqual(
        await page.evaluate(() =>
          ['trains', 'scenery'].map((k) => localStorage.getItem('layoutyard.volume.' + k)),
        ),
        ['64', '20'],
      );
    }
    if (id === 'bernina') {
      await page.click('#help');
      assert.equal(await controls(page).value('#train-volume'), '64');
      await keys('Escape');
      for (const [width, height] of [
        [1024, 768],
        [768, 824],
        [667, 375],
        [390, 844],
        [320, 640],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(300);
        const covered = await page.evaluate(() =>
          [...document.querySelectorAll('#desk header button')]
            .filter(
              (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width,
            )
            .filter((e) => {
              const b = e.getBoundingClientRect();
              return !e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
            })
            .map((e) => e.id || e.className),
        );
        assert.deepEqual(covered, [], 'Controls unavailable at width ' + width);
        await shot('width-' + width);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    await keys('m');
    await silent();
    if (id === 'falkenried') assert.equal(await sessionType(), 'auto');
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false');
    console.log(id, 'plays', count, 'loops and its own signal, then mutes.');
  }
  // A siding ends with a stop, a wait and an automatic reversal. There is only
  // one braking event, even though the direction changes after the wait.
  const front = projects.bernina.line.route('short').length - 260;
  await load(origin + '/?layout=bernina&route=short&view=follow&still&front=' + front);
  await keys('m');
  await keys('Space');
  await audible(3);
  await heard(0.85);
  await page.waitForFunction(() => document.getElementById('direction').textContent === 'Reverse');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.startedCues.length), 1);
  console.log('The shuttle brakes once, waits, then backs out of the siding.');

  const offline = [];
  await page.route(/^https?:/, (route) => {
    offline.push(route.request().url());
    return route.abort();
  });
  await load(pathToFileURL('dist/falkenried.html').href + '?layout=bernina&still');
  await mockSession('ambient');
  await keys('m');
  assert.equal(await sessionType(), 'ambient');
  await keys('Space');
  await audible(3);
  assert.equal(await sessionType(), 'playback');
  await keys('t');
  await heard(2.48);
  await page.click('#sound');
  await silent();
  assert.equal(await sessionType(), 'ambient');
  await page.addInitScript(() => {
    delete window.AudioContext;
  });
  await load(pathToFileURL('dist/falkenried.html').href + '?layout=falkenried');
  await mockSession('auto');
  await page.click('#sound');
  assert.match(await page.textContent('#tip'), /unavailable/);
  assert.equal(await sessionType(), 'auto');
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false');
  assert.equal(await page.isDisabled('#signal'), true);
  await keys('Space');
  assert.match(await page.getAttribute('#play', 'aria-label'), /play|run|resume/i);
  assert.deepEqual(offline, []);
  assert.deepEqual(errors, []);
  console.log(
    'Engine swaps, pause, speed, volume, hidden tabs, controls, offline and unsupported browsers passed.',
  );
} finally {
  await browser?.close();
  close();
}
