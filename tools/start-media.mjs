// Regenerate the start page artwork from the real scenes after a build:
//   node tools/start-media.mjs [lapland|falkenried|bernina|kyoto|montana|falkenried-1945] [tables|clips|upright]
//   Add --frames for fixed time steps when the live recording drops frames.
// Uses a fresh browser profile, so saved edits never enter the pictures.
// The window clips also need ffmpeg on the PATH.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { projects } from '../src/railway/projects.ts';
import { films } from '../src/start/films.ts';

const args = process.argv.slice(2);
const only = (list) => list.filter((item) => args.includes(item));
const pick = (list) => (only(list).length ? only(list) : list);
const ids = pick(Object.keys(projects)),
  jobs = pick(['tables', 'clips', 'upright']);
const dir = 'src/start/media/';
await mkdir(dir, { recursive: true });
const bytes = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

// Frames from 48 degrees left to 48 degrees right, 4 degrees apart.
async function tables(browser, id, url) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  page.on('pageerror', (error) => console.error(error.stack));
  await page.goto(url + 'tools/start-media/index.html?id=' + id);
  await page.waitForFunction(() => window.studio, null, { timeout: 60000 });
  let total = 0;
  const save = async (name, data) => {
    total += data.length;
    await writeFile(dir + id + '-' + name + '.webp', data);
  };
  for (let i = 0; i < 25; i++)
    await save(
      'turn-' + String(i).padStart(2, '0'),
      bytes(await page.evaluate((yaw) => window.studio.turned(yaw, 1296, 900), i * 4 - 48)),
    );
  await save('top', bytes(await page.evaluate(() => window.studio.above(6.4, 0.82))));
  await save('thumb', bytes(await page.evaluate(() => window.studio.above(1.3, 0.86))));
  console.log(id, 'pictures', Math.round(total / 1000) + ' kB');
  await page.close();
}

// Ten seconds of the Follow camera, cross-faded into a seven second loop.
// The loop opens on the best view, which is also the still picture. A phone that is held upright
// has a film of its own.
const shapes = {
  clips: { viewport: { width: 1440, height: 760 }, film: 'run', still: 'window', wide: 1440, at: 'at' },
  upright: { viewport: { width: 390, height: 714 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, film: 'up', still: 'up', wide: 780, at: 'up' },
};
async function record(page, temp) {
  await page.waitForTimeout(600);
  const { place, data } = await page.evaluate(async () => {
    const canvas = document.querySelector('#railway'),
      parts = [];
    const recorder = new MediaRecorder(canvas.captureStream(30), {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 26e6,
    });
    recorder.ondataavailable = (e) => parts.push(e.data);
    const stopped = new Promise((resolve) => (recorder.onstop = resolve));
    const place = Number(canvas.dataset.place);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, 10000));
    recorder.stop();
    await stopped;
    const reader = new FileReader();
    reader.readAsDataURL(new Blob(parts));
    await new Promise((resolve) => (reader.onload = resolve));
    return { place, data: reader.result };
  });
  const raw = join(temp, 'raw.webm');
  await writeFile(raw, bytes(data));
  return { place, input: ['-i', raw] };
}

// For a busy scene, step the railway clock by one frame, regardless of
// the time it takes Chrome to draw and save the picture. This is local to
// this recording page. Loading and the animation of the menu run normally.
async function frames(page, temp, wide, speed, opens, known) {
  const place = await page.evaluate(async ({ wide, speed, opens, known }) => {
    const canvas = document.querySelector('#railway'),
      capture = document.createElement('canvas'),
      tick = window.requestAnimationFrame.bind(window);
    capture.width = wide;
    capture.height = 2 * Math.round((wide * canvas.height) / (2 * canvas.width));
    const ctx = capture.getContext('2d', { alpha: false });
    ctx.imageSmoothingQuality = 'high';
    let clock;
    window.requestAnimationFrame = (draw) => tick(() => draw(clock));
    // The railway has already requested its next frame. Join that clock.
    await new Promise((resolve) => tick((now) => { clock = now; resolve(); }));
    const advance = (dt) => {
      clock += dt * 1000;
      return new Promise((resolve) => tick(resolve));
    };
    // Match the entry position of the train in films.ts. The first 0.4 s
    // are trimmed and the loop then rotates to the chosen opening.
    const lead = (known - Number(canvas.dataset.place)) * 3.6 / speed - opens - 0.4;
    const steps = Math.ceil(lead * 30);
    for (let i = 0; i < steps; i++) await advance(lead / steps);
    window.picture = async (frame) => {
      await advance(frame ? 1 / 30 : 0);
      // Read the drawing buffer in the same animation frame as the render.
      ctx.drawImage(canvas, 0, 0, capture.width, capture.height);
      return capture.toDataURL('image/jpeg', 0.98);
    };
    return Number(canvas.dataset.place);
  }, { wide, speed, opens, known });
  for (let i = 0; i < 8.4 * 30; i++) {
    const data = await page.evaluate((i) => window.picture(i), i);
    await writeFile(join(temp, i + '.jpg'), bytes(data));
  }
  return { place, input: ['-framerate', '30', '-i', join(temp, '%d.jpg')] };
}

async function clips(browser, id, shape) {
  const { s, speed = projects[id].speed, opens, [shape.at]: known } = films[id];
  const temp = await mkdtemp(join(tmpdir(), 'layout-yard-'));
  try {
    const { film: name, still, wide, at, ...device } = shape,
      page = await browser.newPage(device);
    const fixed = args.includes('--frames');
    const options = fixed ? '&benchmark&motion=full' : '';
    await page.goto(pathToFileURL('dist/falkenried.html').href + `?layout=${id}&play&view=follow&clean&fullres&s=${s}&speed=${speed}${options}`);
    await page.waitForFunction(
      () => performance.getEntriesByName('railway-ready').length && !document.getElementById('boot'),
      null,
      { timeout: 120000 },
    );
    const { place, input } = fixed
      ? await frames(page, temp, wide, speed, opens, known)
      : await record(page, temp);
    await page.close();
    const clip = dir + id + `-${name}.mp4`;
    const ffmpeg = (...options) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...options]);
    const start = 'setpts=PTS-STARTPTS';
    ffmpeg(
      ...input,
      '-filter_complex',
      `[0:v]fps=30,trim=0.4:8.4,${start},split[a][b];[a]trim=0:7,${start}[a1];[b]trim=7:8,${start}[b1];` +
        `[a1]split[m][h];[h]trim=0:1,${start}[h1];[m]trim=1:7,${start}[m1];` +
        `[b1][h1]xfade=transition=fade:duration=0.96:offset=0,fps=30[x];[x][m1]concat=n=2:v=1,split[p][q];` +
        `[p]trim=${opens}:7,${start}[p1];[q]trim=0:${opens},${start}[q1];[p1][q1]concat=n=2:v=1,scale=${wide}:-2[v]`,
      '-map',
      '[v]',
      '-an',
      ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p'],
      ...['-movflags', '+faststart', clip],
    );
    // The still under the clip is its first frame, so playback starts without a jump.
    ffmpeg('-i', clip, '-frames:v', '1', '-q:v', '4', dir + id + `-${still}.jpg`);
    console.log(id, `clip saved. Its train starts at ${(place + (speed / 3.6) * (0.4 + opens)).toFixed(1)}. src/start/films.ts has ${at}: ${known}.`);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

const server = await createServer({ cacheDir: 'node_modules/.vite-media', server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await server.listen();
  // Record one clip at a time. A busy GPU drops frames.
  for (const [job, shape] of Object.entries(shapes)) if (jobs.includes(job)) for (const id of ids) await clips(browser, id, shape);
  if (jobs.includes('tables'))
    await Promise.all(ids.map((id) => tables(browser, id, server.resolvedUrls.local[0])));
} finally {
  await browser.close();
  await server.close();
}
