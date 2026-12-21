// Compare the actual WebGL canvas while turning it. Use a fixed clock for
// image comparisons, and real browser timestamps (no readbacks) for timing.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { catalogChoices } from '../src/railway/choices.ts';
import { stats } from './lap.mjs';

const { values } = parseArgs({
  options: {
    before: { type: 'string' },
    after: { type: 'string', default: 'dist/falkenried.html' },
    views: { type: 'string', default: 'tank,engine,cottage,layout,far' },
    shots: { type: 'boolean' },
    timing: { type: 'boolean' },
  },
});
const dir = '.local/orbit';
if (values.shots) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const failures = [];
const measured = new Map();

async function open(page, file, view, layout) {
  await page.goto(
    pathToFileURL(file).href + (layout ? '?clean&view=layout&s=25' : '?model=' + view + '&still'),
  );
  await page.waitForFunction(() => getComputedStyle(document.getElementById('boot')).opacity === '0');
  if (!layout) {
    // An inspector redesign should have no effect on the sample dimensions.
    await page.addStyleTag({ content: '#workshop.viewing { --side: 320px !important; }' });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.waitForFunction(() => document.getElementById('railway').dataset.settled === 'true');
    await page.click('#spin-model');
  } else {
    await page.mouse.move(640, 420);
    if (view === 'far') {
      await page.mouse.wheel(0, 1220);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
    }
    await page.mouse.down();
  }
}

async function sample(page, layout, fast, tag) {
  const result = await page.evaluate(
    async ({ layout, fast, shots }) => {
      const canvas = document.getElementById('railway'),
        w = canvas.width,
        h = canvas.height;
      const frame = document.createElement('canvas');
      frame.width = w;
      frame.height = h;
      const ctx = frame.getContext('2d', { willReadFrequently: true });
      const step = fast ? 16.667 : 0.45;
      window.fixedStep = step;
      const hot = new Uint8ClampedArray(w * h);
      const loX = Math.floor(0.06 * w),
        hiX = w - loX,
        loY = Math.floor(0.07 * h),
        hiY = h - loY;
      let count = 0,
        jumps = 0,
        total = 0,
        diff = 0,
        first;
      let previous, older;
      for (let i = 0; i < 26; i++) {
        if (layout) window.dragFrame(fast ? 1 : 0.035);
        await new Promise(requestAnimationFrame);
        if (i < 6) continue;
        ctx.drawImage(canvas, 0, 0);
        if (i === 6 && shots) first = frame.toDataURL();
        const raw = ctx.getImageData(0, 0, w, h).data;
        const current = new Uint8Array(w * h);
        for (let y = loY; y < hiY; y++)
          for (let x = loX; x < hiX; x++) {
            const k = y * w + x,
              j = k * 4;
            current[k] = (raw[j] * 3 + raw[j + 1] * 6 + raw[j + 2]) / 10;
            if (!older) continue;
            // A steady ramp scores zero. A one-frame flash scores highly.
            // Moving silhouettes also contribute, particularly in the fast run.
            const delta = Math.abs(current[k] + older[k] - 2 * previous[k]) * 0.5;
            hot[k] = Math.max(hot[k], delta);
            count++;
            if (delta > 12) jumps++;
            total += delta;
            diff += Math.abs(current[k] - previous[k]);
          }
        older = previous;
        previous = current;
      }
      let heat;
      if (shots) {
        const image = ctx.createImageData(w, h);
        for (let i = 0; i < w * h; i++) {
          image.data[4 * i] = hot[i] * 7;
          image.data[4 * i + 1] = hot[i] * 4;
          image.data[4 * i + 2] = hot[i] * 2;
          image.data[4 * i + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        heat = frame.toDataURL();
      }
      return {
        size: w + 'x' + h,
        change: diff / count,
        mean: total / count,
        perMillion: (jumps * 1e6) / count,
        first,
        heat,
      };
    },
    { layout, fast, shots: values.shots },
  );
  const { first, heat, ...metrics } = result;
  if (first)
    for (const [label, png] of Object.entries({ first, heat }))
      await writeFile(dir + '/' + tag + '-' + label + '.png', Buffer.from(png.split(',')[1], 'base64'));
  assert.ok(metrics.change > 0.0001, tag + ' produced no visible motion');
  return metrics;
}

try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  p.on('pageerror', (err) => failures.push(err.message));
  p.on('console', (message) => {
    if (message.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|shader error/i.test(message.text()))
      failures.push(message.text());
  });
  await p.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window);
    let stamp = 1,
      last,
      x = 640;
    window.fixedStep = 0;
    window.requestAnimationFrame = (cb) =>
      native((t) => {
        if (last !== t) {
          stamp += window.fixedStep;
          last = t;
        }
        cb(window.fixedStep === null ? t : stamp);
      });
    window.dragFrame = (dx) =>
      document.getElementById('railway').dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 1,
          pointerType: 'mouse',
          buttons: 1,
          clientX: (x += dx),
          clientY: 420,
          bubbles: true,
        }),
      );
  });
  for (const view of values.views.split(',')) {
    const layout = view === 'layout' || view === 'far';
    assert.ok(layout || catalogChoices().some((c) => c.id === view), 'Unknown model or view ' + view);
    for (const build of values.before ? ['before', 'after'] : ['after']) {
      await open(p, values[build], view, layout);
      for (const fast of [false, true]) {
        const key = view + '-' + (fast ? 'normal' : 'slow'),
          tag = key + '-' + build;
        const reading = await sample(p, layout, fast, tag);
        const base = measured.get(key);
        if (base) assert.equal(reading.size, base.size);
        measured.set(key, reading);
        const change = base?.perMillion ? (100 * reading.perMillion) / base.perMillion - 100 : undefined;
        const reduction =
          change !== undefined
            ? ' · ' + Math.abs(change).toFixed(1) + (change > 0 ? '% more' : '% fewer')
            : '';
        console.log(
          tag,
          reading.size,
          'mean',
          reading.mean.toFixed(4),
          'jumps/M',
          reading.perMillion.toFixed(1) + reduction,
        );
      }
      if (values.timing) {
        const ms = await p.evaluate(async (layout) => {
          window.fixedStep = null;
          const frame = () => new Promise(requestAnimationFrame);
          const intervals = [];
          let last = await frame();
          for (let i = 0; i < 330; i++) {
            if (layout) window.dragFrame(1);
            const now = await frame();
            if (i >= 30) intervals.push(now - last);
            last = now;
          }
          return intervals;
        }, layout);
        console.log(view, build, stats(ms));
      }
      if (layout) await p.mouse.up();
      assert.deepEqual(failures, []);
    }
  }
} finally {
  await browser.close();
}
