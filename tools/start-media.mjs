// Regenerate the start page artwork from the real scenes after a build:
//   node tools/start-media.mjs [lapland|falkenried|bernina|kyoto|montana|falkenried-1945] [tables|clips]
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

const args = process.argv.slice(2);
const only = (list) => list.filter((item) => args.includes(item));
const pick = (list) => (only(list).length ? only(list) : list);
const ids = pick(Object.keys(projects)),
  jobs = pick(['tables', 'clips']);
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
// The loop opens on the best view, which is also the still picture.
const views = {
  lapland: { query: '&s=66&speed=20', opens: 2 },
  falkenried: { query: '&s=36.5', opens: 1.1 },
  bernina: { query: '&s=70&speed=12', opens: 2 },
  kyoto: { query: '&s=55&speed=20', opens: 2 },
  montana: { query: '&s=466&speed=20', opens: 2 },
  'falkenried-1945': { query: '&s=60&speed=20', opens: 2 },
};
async function clips(browser, id) {
  const temp = await mkdtemp(join(tmpdir(), 'layout-yard-'));
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 760 } });
    await page.goto(
      pathToFileURL('dist/falkenried.html').href +
        '?layout=' +
        id +
        '&view=follow&clean&fullres' +
        views[id].query,
    );
    await page.waitForFunction(
      () => getComputedStyle(document.getElementById('boot')).opacity === '0',
      null,
      { timeout: 60000 },
    );
    await page.waitForTimeout(600);
    const film = await page.evaluate(async () => {
      const canvas = document.querySelector('#railway'),
        parts = [];
      const recorder = new MediaRecorder(canvas.captureStream(30), {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 26e6,
      });
      recorder.ondataavailable = (e) => parts.push(e.data);
      const stopped = new Promise((resolve) => (recorder.onstop = resolve));
      recorder.start();
      await new Promise((resolve) => setTimeout(resolve, 10000));
      recorder.stop();
      await stopped;
      const reader = new FileReader();
      reader.readAsDataURL(new Blob(parts));
      await new Promise((resolve) => (reader.onload = resolve));
      return reader.result;
    });
    await page.close();
    const raw = join(temp, 'raw.webm'),
      clip = dir + id + '-run.mp4';
    await writeFile(raw, bytes(film));
    const ffmpeg = (...options) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...options]);
    const start = 'setpts=PTS-STARTPTS',
      { opens } = views[id];
    ffmpeg(
      '-i',
      raw,
      '-filter_complex',
      `[0:v]fps=30,trim=0.4:8.4,${start},split[a][b];[a]trim=0:7,${start}[a1];[b]trim=7:8,${start}[b1];` +
        `[a1]split[m][h];[h]trim=0:1,${start}[h1];[m]trim=1:7,${start}[m1];` +
        `[b1][h1]xfade=transition=fade:duration=0.96:offset=0,fps=30[x];[x][m1]concat=n=2:v=1,split[p][q];` +
        `[p]trim=${opens}:7,${start}[p1];[q]trim=0:${opens},${start}[q1];[p1][q1]concat=n=2:v=1,scale=1440:-2[v]`,
      '-map',
      '[v]',
      '-an',
      ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p'],
      ...['-movflags', '+faststart', clip],
    );
    // The still under the clip is its first frame, so playback starts without a jump.
    ffmpeg('-i', clip, '-frames:v', '1', '-q:v', '4', dir + id + '-window.jpg');
    console.log(id, 'clip saved');
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

const server = await createServer({ cacheDir: 'node_modules/.vite-media', server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await server.listen();
  // Record one clip at a time. A busy GPU drops frames.
  if (jobs.includes('clips')) for (const id of ids) await clips(browser, id);
  if (jobs.includes('tables'))
    await Promise.all(ids.map((id) => tables(browser, id, server.resolvedUrls.local[0])));
} finally {
  await browser.close();
  await server.close();
}
