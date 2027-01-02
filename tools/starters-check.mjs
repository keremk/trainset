// The starters that were designed with an AI model, on the built site with its production headers:
// from the start page to a changed train, the track plan, the parts list and the offline file.
//   node tools/starters-check.mjs [lapland|kyoto|montana|falkenried-1945]      Pictures: .local/starters
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { starters } from '../src/railway/projects.ts';
import { act, chosenPiece, onTable, overOpenGround, ownKey, savedLayout, opened } from './controls.mjs';
import { serveSite } from './site.mjs';

// What the pages must say
const expected = {
  lapland: { engine: 'Santa Express engine', parts: [/98 pieces/, /Nordic night train/], table: ['Red cabin', 'Reindeer', 'Skater', 'Winter stroller'] },
  kyoto: { engine: 'Shinkansen N700S', parts: [/53 pieces/, /Doctor Yellow/], table: ['Townhouse', 'Bell tower', 'Lady in kimono', 'Passer-by'] },
  montana: { engine: 'Ten-wheeler No. 328', parts: [/103 pieces/, /Slatted cattle car/], table: ['Silver Spur Saloon', 'Stagecoach', 'Grazing Hereford', 'Cowboy on horseback'] },
  'falkenried-1945': { engine: 'Class 52 war locomotive', parts: [/99 pieces/, /Turntable with digital drive/, /Shelled town/], table: ['Half-timbered house', 'M4 Sherman tank', 'Opel Blitz truck', 'US rifleman, kneeling'] },
};
const made = Object.keys(starters).filter((id) => starters[id].scene.kind === 'made');
assert.deepEqual(Object.keys(expected), made, 'Say here what the pages of every such starter must show');
const asked = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const chosen = made.filter((id) => !asked.length || asked.includes(id));
assert.ok(chosen.length, 'Choose from ' + made.join(', '));
const dir = '.local/starters';
await mkdir(dir, { recursive: true });
const { origin, close } = await serveSite();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const failures = [];
async function open(address, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1360, height: 850 }, ...options }),
    p = await context.newPage();
  p.setDefaultTimeout(25_000);
  p.on('pageerror', (e) => failures.push(e.stack));
  p.on('console', (m) => m.type() === 'error' && failures.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && failures.push(r.status() + ' ' + r.url()));
  await p.goto(address);
  return p;
}
const ready = (p) => opened(p);
const shot = (p, name) => p.screenshot({ path: dir + '/' + name + '.png' });
async function moving(p) {
  const at = () => p.getAttribute('#dot0', 'transform'),
    first = await at();
  await p.waitForFunction((was) => document.getElementById('dot0').getAttribute('transform') !== was, first);
}

const parts = (id, layout = starters[id]) => ({
  // Start page, Play, every camera
  async ride(open) {
    const p = await open(origin + '/#' + id);
    await p.waitForSelector(`[data-coach=${id}] video.playing`);
    await shot(p, id + '-start');
    await p.click(`[data-coach=${id}] .go .main`);
    await ready(p);
    assert.equal(await p.title(), layout.title + ' — Layout Yard');
    assert.equal(await p.textContent('#carname'), expected[id].engine);
    await moving(p);
    const names = await p.locator('[data-cam]').allTextContents();
    for (const { name, id, follow } of layout.look.cameras.shots) {
      assert.ok(names.some((n) => n.trim() === name), 'No camera for ' + name);
      await p.locator('[data-cam]', { hasText: name }).first().click();
      await p.waitForTimeout(300);
      if (follow) assert.equal(await p.getAttribute(`[data-cam="${id}"]`, 'aria-pressed'), 'true', 'Missing camera subject ' + follow);
    }
    await shot(p, id + '-ride');
  },
  // The first change in Build makes a copy, and it stays.
  async build(open) {
    const p = await open(origin + `/?layout=${id}&build`);
    await ready(p);
    await p.waitForSelector('#workshop #line');
    const saved = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    await p.click('#line [data-kind=Trains]');
    await p.waitForTimeout(800);
    await p.locator('#coupled .car').nth(1).click();
    await p.keyboard.press('Delete');
    await p.waitForURL(/layout=copy-/);
    const after = await saved();
    // The starter has no entry, and the copy may have a second one with the models at hand.
    const name = await ownKey(p);
    assert.ok(Object.keys(after).every((key) => [name, name + '.models'].includes(key)), Object.keys(after).join());
    assert.equal(await p.textContent('#top .layout-name b'), 'My ' + layout.title);
    const cars = JSON.parse(after[name]).trains[0].cars.map((c) => c.model);
    assert.equal(cars.length, layout.service.length - 1);
    await p.reload();
    await ready(p);
    await p.waitForTimeout(500);
    assert.deepEqual((await savedLayout(p)).trains[0].cars.map((c) => c.model), cars);
    // Its land and its models are there without the starter.
    assert.equal(await p.isVisible('#storage-warning'), false);
    await shot(p, id + '-build');
  },
  // Whatever came with the layout is chosen by a click, and moves only after "Move".
  async table(open) {
    const p = await open(origin + `/?layout=${id}&build`);
    await ready(p);
    await p.waitForSelector('#workshop #line');
    await p.waitForTimeout(1200);
    // A copy to look at: only a change makes one.
    await p.click('#line [data-kind=Trains]');
    await p.locator('#coupled .car').first().click();
    await p.keyboard.press('Delete');
    await p.waitForURL(/layout=copy-/);
    await p.click('#undo');
    await p.keyboard.press('Escape');
    // The table as it was: the train in front takes some of its room.
    await p.click('#line [data-kind=Buildings]');
    await p.keyboard.press('0');
    await p.waitForTimeout(1200);
    const poses = async () => JSON.stringify((await savedLayout(p)).scenery.map((s) => [s.id, s.pose]).sort());
    for (const name of expected[id].table) {
      const start = await poses();
      await onTable(p, name);
      await shot(p, `${id}-${name.toLowerCase().replace(/\W+/g, '-')}`);
      // A drag on it only looks around.
      const at = await chosenPiece(p);
      await p.mouse.move(at.x, at.y);
      await p.mouse.down();
      await p.mouse.move(at.x + 70, at.y + 6, { steps: 8 });
      await p.mouse.up();
      assert.equal(await p.textContent('#tag b'), name);
      assert.equal(await poses(), start, name + ' stays in its place');
      await p.keyboard.press('0');
      await p.waitForTimeout(900);
      // Up, and back again
      await p.keyboard.press('m');
      await p.waitForSelector('#workshop.carrying');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('#workshop.carrying').count(), 0);
      assert.equal(await poses(), start, name + ' went back');
      // Up, and down somewhere else
      await act(p, 'Move').click();
      await p.waitForFunction(() => document.querySelector('#say').innerText.includes('should stand'));
      await p.waitForTimeout(900);
      const ground = await overOpenGround(p, { x: 0.45, y: 0.5 });
      await p.mouse.click(ground.x, ground.y);
      assert.equal(await p.locator('#workshop.carrying').count(), 0, name + ' was put down');
      assert.equal(await p.textContent('#tag b'), name);
      assert.notEqual(await poses(), start, name + ' has moved');
      await shot(p, `${id}-${name.toLowerCase().replace(/\W+/g, '-')}-moved`);
      await p.click('#undo');
      assert.equal(await poses(), start, name + ' is where it was');
      await p.keyboard.press('Escape');
      await p.keyboard.press('0');
      await p.waitForTimeout(900);
    }
  },
  async track(open) {
    const p = await open(origin + `/?layout=${id}&track`);
    await ready(p);
    assert.equal(await p.textContent('#track-plan-name'), layout.track.title);
    await p.goto(origin + `/?layout=${id}&parts`);
    await ready(p);
    await p.waitForSelector('#parts table, #parts li');
    const text = await p.textContent('#parts');
    for (const words of expected[id].parts) assert.match(text, words);
    await shot(p, id + '-parts');
  },
  async phone(open) {
    const p = await open(origin + `/?layout=${id}&view=layout`, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    await ready(p);
    const bar = await p.locator('.cameras').boundingBox();
    assert.ok(bar.x >= 0 && bar.x + bar.width <= 390, 'The cameras reach past the screen');
    // Behind the table is the dark workshop. Something bright there is the fog past the far clip plane.
    const wall = await p.screenshot({ clip: { x: 60, y: 120, width: 240, height: 40 } });
    const brightness = await p.evaluate(async (bytes) => {
      const picture = await createImageBitmap(new Blob([new Uint8Array(bytes)])),
        c = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
      c.drawImage(picture, 0, 0);
      const { data } = c.getImageData(0, 0, picture.width, picture.height);
      return data.reduce((sum, v, i) => sum + (i % 4 < 3 ? v : 0), 0) / (data.length * 0.75);
    }, [...wall]);
    assert.ok(brightness < 110, 'No room behind the table: brightness ' + brightness.toFixed());
    // The board with the points opens from a button.
    await p.tap('#board-toggle');
    assert.ok(await p.isVisible('#map'));
    await p.tap('#board-toggle');
    await p.waitForTimeout(700);
    await shot(p, id + '-phone');
  },
  async offline(open) {
    const p = await open(pathToFileURL('dist/falkenried.html').href + `?layout=${id}&view=follow`);
    await ready(p);
    await moving(p);
  },
});
const broken = {
  // Scenery that can't be built needs an answer instead of an empty table.
  async broken() {
    const context = await browser.newContext(),
      p = await context.newPage();
    await p.route('**/assets/files-*.js', async (route) => {
      const body = await (await route.fetch()).text();
      await route.fulfill({ body: body.replace(/export default function ?\(kit\) ?\{/, (start) => start + ' throw 7;'), contentType: 'text/javascript' });
    });
    await p.goto(origin + '/?layout=kyoto');
    await p.waitForFunction(() => /could not be built/.test(document.getElementById('boot').textContent), null, { timeout: 25_000 });
    await context.close();
  },
};
try {
  // Two at a time. More would only wait for each other's graphics, and so would pages left open.
  const queue = [...chosen.flatMap((id) => Object.entries(parts(id)).map(([name, run]) => [id + ' ' + name, run])), ...Object.entries(broken)];
  await Promise.all(
    [0, 1].map(async () => {
      for (let next; (next = queue.shift()); ) {
        const pages = [];
        await next[1](async (...page) => {
          pages.push(await open(...page));
          return pages.at(-1);
        });
        await Promise.all(pages.map((p) => p.context().close()));
        console.log('✓ ' + next[0]);
      }
    }),
  );
  assert.deepEqual(failures, []);
  console.log(chosen.map((id) => starters[id].title).join(' and ') + ' opened from the start page, kept a change and worked offline.');
} finally {
  await browser.close();
  close();
}
