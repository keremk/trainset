// Compare complete moving laps in one browser. Supply a saved portable build
// with --before to alternate the order and avoid favouring a warmed-up GPU.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { measureLap, stats } from './lap.mjs';
import { projects } from '../src/railway/projects.ts';
import { unit } from '../src/track/running.ts';
import { opened } from './controls.mjs';

const { values } = parseArgs({
  options: {
    layout: { type: 'string', default: 'falkenried' },
    before: { type: 'string' },
    after: { type: 'string', default: 'dist/falkenried.html' },
    passes: { type: 'string', default: '1' },
    speed: { type: 'string', default: '60' },
    views: { type: 'string', default: 'follow' },
    fullres: { type: 'boolean', default: false },
    retina: { type: 'boolean', default: false },
  },
});
const passes = Number(values.passes),
  speed = Number(values.speed);
assert.ok(Object.hasOwn(projects, values.layout), 'Choose a starter: ' + Object.keys(projects).join(', '));
const project = projects[values.layout],
  route = project.line.route(project.line.routes[0].id),
  length = route.length * unit,
  views = ['follow', 'cab', 'layout', ...project.look.cameras.shots.map(({ id }) => id)];
assert.ok(route.closed, 'A complete lap needs a closed starting route');
// Keep the original URL for comparisons with builds predating the layout picker.
const layout = values.layout === 'falkenried' ? '' : '&layout=' + encodeURIComponent(values.layout);
console.log(project.title, route.name, length.toFixed(1) + ' m');
assert.ok(Number.isInteger(passes) && passes > 0);
assert.ok(Number.isInteger(speed) && speed >= 1 && speed <= 60);
const builds = values.before ? ['before', 'after'] : ['after'];
const samples = new Map();
const expectedSize = values.fullres ? '2497x1561' : values.retina ? '1939x1211' : '1600x1000';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: values.retina ? 2 : 1,
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  let gpu;
  for (const view of values.views.split(',')) {
    assert.ok(views.includes(view), 'Choose a camera: ' + views.join(', '));
    for (let i = 0; i < passes; i++)
      for (const tag of i % 2 ? [...builds].reverse() : builds) {
        const params = '?clean&benchmark&view=' + view + '&s=18' + layout + (values.fullres ? '&fullres' : '');
        await page.goto(pathToFileURL(values[tag]).href + params);
        await opened(page);
        assert.equal(await page.getAttribute('[data-cam][aria-pressed=true]', 'data-cam'), view);
        const run = await measureLap(page, speed, length);
        assert.deepEqual(errors, []);
        assert.equal(Number(run.speed), speed);
        assert.ok(run.distance >= length, 'Failed to travel a complete lap');
        assert.deepEqual(run.sizes, [expectedSize]);
        if (!gpu) {
          gpu = run.gpu;
          console.log('Chrome', browser.version(), gpu, run.sizes[0], speed + ' km/h');
        }
        assert.equal(run.gpu, gpu);
        const key = view + ' ' + tag;
        if (!samples.has(key)) samples.set(key, { frames: [], ready: [] });
        const sample = samples.get(key);
        for (const ms of run.ms) sample.frames.push(ms);
        sample.ready.push(run.readyMs);
        console.log(key, 'lap', i + 1, stats(run.ms), 'scene submitted in', run.readyMs + ' ms');
      }
  }
  console.table(Object.fromEntries([...samples].map(([key, { frames, ready }]) => {
    ready.sort((a, b) => a - b);
    const middle = Math.floor(ready.length / 2);
    const readyMs = ready.length % 2 ? ready[middle] : (ready[middle - 1] + ready[middle]) / 2;
    return [key, { ...stats(frames), readyMs }];
  })));
} finally {
  await browser.close();
}
