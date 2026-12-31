// Run after pnpm build. Changes the season of all six tables with the real menu, and looks at what
// it does to the picture, the saved layout and the models in front.
//   node tools/season-check.mjs --shots     Pictures go to .local/season
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { controls, pictured, savedLayout } from './controls.mjs';

const dir = '.local/season',
  shots = process.argv.includes('--shots');
if (shots) await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
const failures = [];
let browser, p;

async function open(address, viewport = { width: 1280, height: 800 }) {
  await p?.context().close();
  p = await (await browser.newContext({ viewport })).newPage();
  p.setDefaultTimeout(40000);
  p.on('pageerror', (err) => failures.push(err.stack));
  p.on('console', (message) => {
    if (message.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|shader error/i.test(message.text())) failures.push(message.text());
  });
  await p.goto(url + address);
  await settle();
}
async function settle() {
  await p.waitForSelector('#boot.ready', { state: 'attached' });
  await p.evaluate(() => new Promise(requestAnimationFrame));
  await p.waitForFunction(() => document.querySelector('#railway').dataset.settled === 'true');
  assert.deepEqual(failures, []);
}
// The average color of the middle of the table, from 0 to 1
async function tone() {
  await p.mouse.move(1, 1);
  const { width, height } = p.viewportSize();
  const png = await p.screenshot({ clip: { x: width * 0.2, y: height * 0.3, width: width * 0.6, height: height * 0.3 } });
  return p.evaluate(async (data) => {
    const picture = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()),
      all = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
    all.drawImage(picture, 0, 0);
    const { data: px } = all.getImageData(0, 0, picture.width, picture.height),
      sum = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += px[i + k];
    return sum.map((v) => v / (px.length / 4) / 255);
  }, png.toString('base64'));
}
const light = ([r, g, b]) => (r + g + b) / 3;
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const shot = async (name) => {
  if (!shots) return;
  await p.mouse.move(1, 1);
  await p.screenshot({ path: `${dir}/${name}.png` });
};
const names = { dry: 'Dry', autumn: 'Autumn', snow: 'Snow', wet: 'Just rained' };
const shown = (season) => p.waitForFunction((title) => document.querySelector('#season').title === title, 'Season: ' + names[season]);
async function choose(season) {
  await controls(p).fromMenu('#season', names[season]);
  await shown(season);
  await changed();
}
// The change takes a second, and at first the page also prepares it.
async function changed() {
  await p.waitForFunction(() => !document.querySelector('#say').textContent.startsWith('The season is changing'));
  await p.waitForTimeout(1300);
  await settle();
}
const saved = async () => (await savedLayout(p)).season;

try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  await open('?layout=falkenried&build');
  await p.waitForFunction(pictured, '#workshop');
  const dry = await tone(),
    front = () => p.locator('#row .model canvas, #row .model img').first().screenshot(),
    station = await front();
  await p.click('#season');
  const items = p.locator('#season-menu [role=menuitemradio]');
  assert.deepEqual(await items.evaluateAll((all) => all.map((n) => n.getAttribute('aria-checked'))), ['true', 'false', 'false', 'false']);
  await shot('menu');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#season-menu', { state: 'hidden' });
  await changed();
  const looked = await tone();
  assert.ok(apart(dry, looked) < 0.004, `Only looking at the menu changed the table: ${dry} → ${looked}`);

  await choose('snow');
  const snow = await tone();
  assert.ok(light(snow) > light(dry) + 0.15, `Snow is not white: ${light(dry)} → ${light(snow)}`);
  assert.equal(await saved(), 'snow');
  assert.match(await p.textContent('#workshop .project-switch'), /My Falkenried/);
  assert.deepEqual(await front(), station, 'The models in front stay dry');
  await shot('falkenried-snow');
  await choose('autumn');
  const autumn = await tone();
  assert.ok(autumn[0] - autumn[1] > dry[0] - dry[1] + 0.01, 'Autumn is not redder than summer');
  assert.equal(await saved(), 'autumn');
  await p.click('#undo');
  await shown('snow');
  await p.click('#undo');
  await shown('dry');
  await changed();
  assert.ok(apart(dry, await tone()) < 0.012, 'After undo the table looks different from before');
  await p.click('#redo');
  await shown('snow');
  await p.reload();
  await settle();
  await shown('snow');
  assert.ok(apart(snow, await tone()) < 0.02, 'The snow is different after a reload');
  // Run and the light keep it.
  await p.click('#run-tab');
  assert.ok(await p.isHidden('#season'), 'The season is chosen in Build');
  await p.click('#enter-build');
  console.log('Menu, undo, reload and the models in front passed');

  // From light to dark, or the other way round, in each world
  for (const [world, built] of [['bernina', 'snow'], ['kyoto', 'dry'], ['montana', 'dry'], ['lapland', 'snow'], ['falkenried-1945', 'dry']]) {
    await open(`?layout=${world}&build`);
    await shown(built);
    const before = await tone(),
      tones = {};
    for (const season of ['snow', 'dry', 'wet', 'autumn'].filter((s) => s !== built)) {
      await choose(season);
      assert.equal(await saved(), season);
      tones[season] = await tone();
      await shot(`${world}-${season}`);
    }
    await choose(built);
    assert.equal(await saved(), undefined, 'The season that it was built in is not an edit');
    assert.ok(apart(before, await tone()) < 0.012, world + ' does not come back');
    tones[built] = before;
    assert.ok(light(tones.snow) > light(tones.dry) + 0.08, world + ' is not whiter in the snow');
    assert.ok(light(tones.wet) < light(tones.dry) - 0.01, world + ' is not darker after rain');
    assert.ok(tones.autumn[0] - tones.autumn[2] > tones.dry[0] - tones.dry[2], world + ' is not warmer in autumn');
    console.log(world, Object.entries(tones).map(([s, t]) => s + ' ' + light(t).toFixed(2)).join(', '));
  }

  // On a phone, and in a link
  await open('?layout=falkenried&build', { width: 390, height: 844 });
  await p.click('#season');
  await p.locator('#season-menu [role=menuitemradio]').last().waitFor();
  const menu = await p.locator('ui-menu-content[data-open]').boundingBox();
  assert.ok(menu.x >= 0 && menu.x + menu.width <= 390, 'The menu leaves the screen of a phone');
  await p.keyboard.press('Escape');
  await choose('wet');
  await shot('phone');
  await open('?layout=montana&season=autumn&clean&still&view=layout');
  await shot('link');
  assert.deepEqual(failures, []);
  console.log('Phone and link passed. No failed requests or WebGL errors.');
} catch (err) {
  if (p && !p.isClosed() && shots) await shot('failed').catch(() => {});
  if (failures.length) console.error(failures);
  throw err;
} finally {
  await browser?.close();
  await server.close();
}
