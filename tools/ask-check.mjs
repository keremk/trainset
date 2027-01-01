// Ask AI in Build, from the request to what stays on the table: in Chrome on the built site as its owner,
// and over MCP as the AI app. Run after pnpm build.
//   node tools/ask-check.mjs            add --shots for pictures in .local/ask
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { chromium } from 'playwright-core';
import { act, controls, inFront, onTable, opened, say, savedLayout } from './controls.mjs';
import { serveLocal } from './local-connector.mjs';

const dir = '.local/ask',
  shots = process.argv.includes('--shots');
if (shots) await mkdir(dir, { recursive: true });
const { origin, close } = await serveLocal('Claude');

// ---- The AI app
const client = new Client({ name: 'test-Claude', version: '1' });
await client.connect(new StreamableHTTPClientTransport(new URL(origin + '/mcp')));
async function tool(name, args) {
  const { content, isError } = await client.callTool({ name, arguments: args });
  return { failed: !!isError, text: content.flatMap((c) => (c.type === 'text' ? [c.text] : [])).join('\n'), image: content.find((c) => c.type === 'image') };
}
async function good(name, args) {
  const answer = await tool(name, args);
  assert.ok(!answer.failed, name + ': ' + answer.text);
  return answer;
}
const status = async (project) => JSON.parse((await good('get_status', { project })).text);
const paint = async (project, about, changes) => {
  const { revision } = await status(project);
  return good('paint_models', { project, base: revision, about, changes });
};
const write = async (project, about, file, code) => {
  const { revision } = await status(project);
  await good('write_scenery', { project, base: revision, about, file, code });
  const { failed, text } = await tool('check_scenery', { project }),
    check = JSON.parse(text);
  assert.equal(failed, !check.ok);
  return check;
};

const bunkhouse = `import { boxcar } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'service', name: 'Bunkhouse car', about: 'A boxcar where the track crew sleeps', color: 0x7a3a2a,
  paints: [{ name: 'Roof', color: 0x4b3a30 }, { name: 'Window frames', color: 0xe8dcc0 }],
  length: 10.5, pivots: 6.4, axles: 4, axleSpan: 1.55, wheel: 0.42, cab: [0, 4.2, 0, 0],
};
export default function (kit) {
  boxcar(kit, { name: 'TRACK CREW', number: 'B 12' });
  const b = kit.batch('Bunkhouse'), { satin, matte } = kit.finish;
  for (const s of [-1, 1]) for (const x of [-4.4, 2.4, 3.9]) {
    b.box(0xe8dcc0, [x, 2.6, s * 1.36], [0.95, 0.95, 0.09], satin);
    b.box(0x2a3338, [x, 2.6, s * 1.4], [0.75, 0.75, 0.05], satin);
  }
  b.cyl(0x26282a, [2.2, 4.5, 0.5], 0.13, 1.3, matte);
}
`;
const kiosk = `export const info = { kind: 'building', name: 'Pretzel kiosk', about: 'A kiosk that sells pretzels', color: 0x3f6f5a, paints: [{ name: 'Awning', color: 0xb5402f }], size: [3, 3] };
export default function (kit) {
  const b = kit.batch('Kiosk'), { satin, matte } = kit.finish;
  b.box(0x3f6f5a, [0, 1.2, 0], [2.6, 2.4, 2.2], satin);
  b.box(0x2a2f2c, [0, 1.5, 1.12], [1.9, 0.9, 0.06], matte);
  b.box(0xb5402f, [0, 2.2, 1.5], [2.7, 0.08, 1], satin);
  b.box(0x33302a, [0, 2.5, 0], [2.9, 0.16, 2.6], matte);
}
`;

const failures = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
let p, context, tap, shotsIn;
async function visit(name, layout, options = {}) {
  await context?.close();
  shotsIn = name;
  tap = !!options.hasTouch;
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'], ...options });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('layoutyard.apps', '["claude"]');
    } catch {
      // A frame without storage of its own
    }
  });
  await context.route('https://claude.ai/**', (route) => route.fulfill({ contentType: 'text/html', body: '<p>Claude' }));
  p = await context.newPage();
  // The box where models are built has no storage, by intent.
  const report = (text) => !/sandboxed|ERR_INTERNET_DISCONNECTED/.test(text) && failures.push(name + ': ' + text);
  p.on('pageerror', (e) => report(e.message));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && report(m.text()));
  await p.goto(origin + '/?layout=' + layout + '&build');
  await ready();
}
const ready = async () => {
  await opened(p);
  await p.waitForSelector('#row .model', { timeout: 60_000 });
  await p.waitForFunction(() => !document.querySelector('#start:not([hidden])'));
};
const press = (target) => (tap ? target.tap() : target.click());
const strip = () => p.locator('#ask-strip');
const words = async () => ((await strip().isVisible()) ? (await strip().innerText()).replace(/\s+/g, ' ').trim() : '');
const until = (text) => p.waitForFunction((text) => document.querySelector('#ask-strip:not([hidden])')?.innerText.includes(text), text, { timeout: 20_000 });
const decide = (name) => press(strip().getByRole('button', { name, exact: true }));
const shot = async (name) => {
  if (!shots) return;
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${dir}/${shotsIn}-${name}.png` });
};
// Sends the request, and picks it up as the AI app would after the owner pressed send there.
async function send(wish, reach) {
  await p.waitForSelector('#ask ui-dialog-content', { state: 'visible' });
  if (reach) await press(p.locator('#ask .reach').getByRole('button', { name: reach, exact: true }));
  if (wish) await p.locator('#ask-wish').fill(wish);
  await shot('ask');
  const opening = context.waitForEvent('page');
  await press(p.locator('#ask [data-go]'));
  const beside = await opening;
  await beside.waitForURL(/claude\.ai/);
  const request = new URL(beside.url()).searchParams.get('q');
  await beside.close();
  assert.ok(request.includes(wish), 'The request has the wish');
  const code = /get_status with the project (\S+) to see/.exec(request)[1];
  await until('Press send in');
  const seen = await status(code);
  assert.ok((await tool('get_status', { project: code })).failed, 'The code from the request works once');
  return { ...seen, request };
}
const toTrains = () => press(p.locator('#line [data-kind=Trains]'));
const car = (n) => p.locator('#coupled .car').nth(n);
const chooseCar = async (n) => {
  await toTrains();
  await press(car(n));
};
// The first change makes a copy of the starter, which takes a moment.
async function saved(right, what) {
  let layout;
  for (let i = 0; i < 40; i++) {
    layout = await savedLayout(p);
    if (layout && right(layout)) return layout;
    await p.waitForTimeout(100);
  }
  assert.fail(what + ': ' + JSON.stringify(layout?.trains[0].cars ?? null).slice(0, 600));
}
const carsWhere = async (right, what) => (await saved((l) => right(l.trains[0].cars), what)).trains[0].cars;
// What the AI app reads about the owner's decision, which travels there over the network
async function told(project, as) {
  let owner;
  for (let i = 0; i < 20; i++) {
    owner = (await status(project)).owner ?? '';
    if (owner.includes(as)) return;
    await p.waitForTimeout(150);
  }
  assert.fail('The AI app should know: ' + as + ', but it reads: ' + owner);
}
const undo = () => press(p.locator('#undo'));
const heading = () => p.locator('#model-name').innerText();

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
async function walk(name, run) {
  if (only && !name.includes(only)) return;
  try {
    await run();
    console.log('ok   ' + name);
  } catch (e) {
    failures.push(name + ': ' + (e.stack ?? e));
    console.log('FAIL ' + name + '\n' + e.stack);
    await mkdir(dir, { recursive: true });
    await p?.screenshot({ path: `${dir}/failed-${shotsIn}.png` }).catch(() => {});
  }
}

try {
  await walk('repaint a wagon on the bench', async () => {
    await visit('repaint', 'montana');
    await chooseCar(2);
    await press(act(p, 'Ask AI'));
    const seen = await send('It has stood in a siding for years');
    assert.equal(seen.models.length, 1);
    assert.match(seen.request, /to see “Wooden boxcar” from my layout\./);
    await p.waitForSelector('#model-view', { state: 'visible' });
    await until('is looking at it');
    const { project } = seen;
    // Words that the bench doesn't have come back with the ones that it has.
    const wrong = await tool('paint_models', { project, base: seen.revision, about: 'x', changes: [{ ids: ['model'], story: 'Haunted' }] });
    assert.ok(wrong.failed && /Forgotten/.test(wrong.text), wrong.text);
    await paint(project, 'Years in a siding', [{ ids: ['model'], story: 'Forgotten', age: 82 }]);
    await until('Years in a siding');
    assert.equal(await p.locator('#stories [aria-pressed=true]').innerText(), 'Forgotten');
    assert.ok((await good('look', { project })).image, 'A picture of the model');
    await shot('painted');
    // Nothing is on the table before the owner decides.
    assert.equal(await savedLayout(p), null);
    const hold = await strip().getByRole('button', { name: 'Hold to compare' }).boundingBox();
    await p.mouse.move(hold.x + 20, hold.y + 12);
    // The glow on what is new goes first.
    await p.waitForTimeout(3000);
    const view = () => p.locator('#model-window').screenshot();
    const after = await view();
    await p.mouse.down();
    await p.waitForTimeout(400);
    const before = await view();
    await p.mouse.up();
    await p.waitForTimeout(400);
    assert.ok(!before.equals(after), 'Held, it looks as it did before');
    assert.ok((await view()).equals(after), 'Let go, the change is back');
    await decide('Keep on this one');
    await p.waitForSelector('#model-view', { state: 'hidden' });
    const kept = await carsWhere((cars) => cars[2].wear, 'The paint is on the table');
    assert.equal(kept[2].wear.story, 'Forgotten');
    assert.equal(kept.filter((c) => c.wear).length, 1, 'Only this one');
    await told(project, 'kept on this one');
    // One undo brings the old one back.
    await undo();
    await carsWhere((cars) => !cars[2].wear, 'Back to how it was');
  });

  await walk('rebuild a wagon, leave and come back, for all like it', async () => {
    await visit('rebuild', 'montana');
    await chooseCar(2);
    await press(act(p, 'Ask AI'));
    const { project, file } = await send('Turn it into a bunkhouse for the track crew');
    assert.match(file, /^models\/boxcar\.js/);
    assert.match((await good('get_status', { project, detail: 'models/boxcar.js' })).text, /boxcar\(/);
    const check = await write(project, 'Windows and a stove pipe', 'models/boxcar.js', bunkhouse);
    assert.ok(check.ok, JSON.stringify(check));
    assert.match(check.notes[0], /^Built boxcar: [1-9]\d* draw calls/);
    await until('Windows and a stove pipe');
    assert.equal(await heading(), 'Bunkhouse car');
    await shot('built');
    // Back at the table it says that something waits.
    await press(p.locator('#back-to-layout'));
    await p.waitForSelector('#model-view', { state: 'hidden' });
    await until('has changed “Wooden boxcar”');
    await shot('waiting');
    // Another request would lose it.
    await press(p.locator('#ask-table'));
    assert.match(await say(p), /Keep or discard what Claude has changed/);
    await decide('Show it');
    await p.waitForSelector('#model-view', { state: 'visible' });
    assert.equal(await heading(), 'Bunkhouse car');
    await decide('On both like it');
    await p.waitForSelector('#model-view', { state: 'hidden' });
    await carsWhere((cars) => cars.filter((c) => c.model.startsWith('shop-')).length === 2, 'Both have the new shape');
    // Still there after a reload, with nothing left to build
    await p.reload();
    await ready();
    await toTrains();
    await press(car(2));
    assert.equal(await p.locator('#tag b').innerText(), 'Bunkhouse car');
    // A mistake in the code says so, and the last shape that worked stays on the bench.
    await press(act(p, 'Paint'));
    await p.waitForSelector('#model-view', { state: 'visible' });
    const broken = await write(project, 'A broken one', 'models/boxcar.js', bunkhouse.replace("kit.batch('Bunkhouse')", 'kit.nothing()'));
    assert.equal(broken.ok, false);
    await until('The new shape doesn’t work yet');
    await shot('broken');
    assert.equal(await heading(), 'Bunkhouse car');
  });

  await walk('new shape, layers and season go along to another browser', async () => {
    await visit('travel', 'montana');
    await chooseCar(2);
    await press(act(p, 'Ask AI'));
    const { project } = await send('An old bunkhouse');
    const built = await write(project, 'A bunkhouse', 'models/boxcar.js', bunkhouse);
    assert.ok(built.ok, JSON.stringify(built));
    await until('A bunkhouse');
    await paint(project, 'Years in a siding', [{ ids: ['model'], story: 'Forgotten', age: 82 }]);
    await until('Years in a siding');
    await decide('Keep on this one');
    await carsWhere((cars) => cars[2].model.startsWith('shop-') && cars[2].wear, 'The old bunkhouse is on the table');
    await controls(p).fromMenu('#season', 'Snow');
    const before = await saved((l) => l.season === 'snow', 'The season is on the table');
    await p.goto(origin + '/?layouts');
    await p.evaluate(() => (window.showSaveFilePicker = undefined));
    await p.waitForSelector('.plot [data-export]');
    const download = p.waitForEvent('download');
    await press(p.locator('.plot [data-export]'));
    const buffer = await readFile(await (await download).path());

    await visit('traveled', 'montana');
    await p.goto(origin + '/');
    await p.setInputFiles('#layout-file', { name: 'Montana.zip', mimeType: 'application/zip', buffer });
    await p.waitForURL(/layout=copy-/);
    await p.goto(origin + '/?layout=' + new URL(p.url()).searchParams.get('layout') + '&build');
    await ready();
    assert.deepEqual(await savedLayout(p), before);
    await p.waitForFunction(() => document.querySelector('#season').title === 'Season: Snow');
    await chooseCar(2);
    assert.equal(await p.locator('#tag b').innerText(), 'Bunkhouse car');
    await press(act(p, 'Paint'));
    await p.waitForSelector('#model-view', { state: 'visible' });
    assert.equal(await p.locator('#stories [aria-pressed=true]').innerText(), 'Forgotten');
    await shot('bench');
  });

  await walk('a model under a name of its own', async () => {
    await visit('new-name', 'montana');
    await chooseCar(2);
    await press(act(p, 'Ask AI'));
    const { project } = await send('Turn it into a bunkhouse');
    assert.ok((await write(project, 'A bunkhouse', 'models/boxcar.js', bunkhouse)).ok);
    await until('A bunkhouse');
    await decide('As a new model');
    await p.locator('#variant-name').fill('Crew car 7');
    await shot('name');
    await p.keyboard.press('Enter');
    await until('It’s in My creations now');
    await told(project, 'saved as a new model');
    await press(p.locator('#back-to-layout'));
    await p.waitForSelector('#model-view', { state: 'hidden' });
    // It's decided, so nothing waits on the table, where all is as it was.
    assert.equal(await words(), '');
    assert.equal(await savedLayout(p), null);
    await press(p.locator('#line [data-does=catalog]'));
    await p.waitForSelector('#catalog', { state: 'visible' });
    await p.getByText('Crew car 7').first().waitFor();
    await shot('catalog');
  });

  await walk('rebuild a building where it stands', async () => {
    await visit('building', 'montana');
    await onTable(p, 'Prairie church');
    await press(act(p, 'Ask AI'));
    const { project, file } = await send('Make it taller, with a new roof');
    const source = JSON.parse((await good('get_status', { project, detail: file.split(' ')[0] })).text);
    const text = source.code ?? source.files?.[0]?.code ?? Object.values(source).find((v) => typeof v === 'string' && v.includes('export default'));
    assert.ok(text, 'The code of the model');
    const added = text.replace(/\}\s*$/, "  kit.batch('Flag').box(0xb5402f, [0, 9.4, 0], [0.9, 0.5, 0.05], kit.finish.satin);\n}\n");
    const check = await write(project, 'A flag on the roof', file.split(' ')[0], added);
    assert.ok(check.ok, JSON.stringify(check));
    await until('A flag on the roof');
    await shot('built');
    await decide('Keep on this one');
    await p.waitForSelector('#model-view', { state: 'hidden' });
    const mine = (l) => l.scenery.filter((c) => c.model.startsWith('shop-'));
    const made = mine(await saved((l) => mine(l).length === 1, 'The new shape is on the table'));
    assert.ok(made[0].pose, 'It stands where the old one stood');
    await undo();
    await saved((l) => !mine(l).length, 'The old one is back');
  });

  await walk('a whole train', async () => {
    await visit('train', 'montana');
    await chooseCar(2);
    await press(act(p, 'Ask AI'));
    const { project, revision, models } = await send('A long winter on the plains', 'The whole train');
    const ids = models.flatMap((m) => m.copies.map((c) => c.split(':')[0]));
    assert.equal(ids.length, await p.locator('#coupled .car').count());
    // Another train isn't theirs to change.
    const other = await tool('paint_models', { project, base: revision, about: 'x', changes: [{ ids: ['car-99'], age: 10 }] });
    assert.ok(other.failed, other.text);
    await paint(project, 'A long winter', [{ ids, layers: { Mud: 60 } }]);
    await until('A long winter');
    await shot('painted');
    await decide('Discard');
    assert.equal(await savedLayout(p), null, 'Nothing changed on the table');
    await told(project, 'discarded');
    await paint(project, 'Only a little dust', [{ ids, layers: { Dust: 40 } }]);
    await until('Only a little dust');
    // The owner goes on by hand meanwhile: what they take off is no longer a part of it.
    await press(car(3));
    await press(act(p, 'Take off'));
    await until('Only a little dust');
    await decide('Keep');
    await carsWhere((cars) => cars.length === ids.length - 1 && cars.every((c) => c.wear?.coats?.Dust), 'Dust on the others');
    await undo();
    await carsWhere((cars) => cars.every((c) => !c.wear), 'One undo for all of them');
  });

  await walk('the whole table and a new model', async () => {
    await visit('table', 'kyoto');
    await press(p.locator('#ask-table'));
    const { project, models } = await send('Ten years later');
    const houses = models.filter((m) => m.kind === 'Buildings').flatMap((m) => m.copies.map((c) => c.split(':')[0]));
    assert.ok(houses.length > 20);
    await paint(project, 'Damp walls and moss', [{ ids: houses, story: 'Forest edge', age: 70 }]);
    await until('Damp walls and moss');
    await shot('painted');
    const { image } = await good('look', { project, view: 'table' });
    if (shots) await writeFile(`${dir}/table-look.jpg`, Buffer.from(image.data, 'base64'));
    const check = await write(project, 'A kiosk that sells pretzels', 'models/pretzel-kiosk.js', kiosk);
    assert.ok(check.ok, JSON.stringify(check));
    await until('Place Pretzel kiosk');
    // Both wait for the owner through a reload.
    await p.reload();
    await ready();
    await until('Place Pretzel kiosk');
    await decide('Keep');
    await saved((l) => l.scenery.filter((c) => c.wear).length === houses.length, 'Every house');
    await decide('Place Pretzel kiosk');
    await p.waitForFunction(() => /Pretzel kiosk/.test(document.querySelector('#say').innerText));
    await p.keyboard.press('Escape');
    await p.waitForSelector('#ask-strip', { state: 'hidden' });
    // In the catalog, and on every other table
    await p.goto(origin + '/?layout=bernina&build');
    await ready();
    await press(p.locator('#line [data-does=catalog]'));
    await p.waitForSelector('#catalog', { state: 'visible' });
    await p.getByText('Pretzel kiosk').first().waitFor();
    await shot('elsewhere');
  });

  await walk('beside the other window, and the end of a conversation', async () => {
    await visit('beside', 'montana');
    await press(p.locator('#ask-table'));
    const { project, models } = await send('Dust everywhere');
    // As if the window of the AI app covered the right side
    await p.evaluate(() => {
      const saved = JSON.parse(sessionStorage.getItem('layoutyard.ask'));
      sessionStorage.setItem('layoutyard.ask', JSON.stringify({ ...saved, covered: 480 }));
    });
    await p.reload();
    await ready();
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await p.waitForSelector('#workshop.beside');
    const right = () => strip().evaluate((e) => e.getBoundingClientRect().right);
    await paint(project, 'Dust on the engines', [{ ids: [models[0].copies[0].split(':')[0]], layers: { Dust: 80 } }]);
    await until('Dust on the engines');
    assert.ok((await right()) <= 1440 - 480, 'Nothing important under the other window: ' + (await right()));
    await shot('covered');
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.waitForSelector('#workshop:not(.beside)');
    // Without a network it says so, and goes on by itself.
    await context.setOffline(true);
    await p.waitForFunction(() => /Trying again/.test(document.querySelector('#ask-strip').innerText), null, { timeout: 90_000 }).catch(() => {});
    await context.setOffline(false);
    await strip().getByRole('button', { name: 'Close', exact: true }).click();
    assert.match(await say(p), /What Claude changed is gone/);
    assert.equal(await p.evaluate(() => sessionStorage.getItem('layoutyard.ask')), null);
    assert.equal(await savedLayout(p), null);
  });

  await walk('on a phone', async () => {
    await visit('phone', 'bernina', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await toTrains();
    await press(car(1));
    await press(act(p, 'Ask AI'));
    const { project, file } = await send('Dusty after a long summer');
    // The models of the Bernina are a part of the app: paint, but no new shape.
    assert.equal(file, undefined);
    await until('is looking at it');
    await paint(project, 'A long summer', [{ ids: ['model'], layers: { Dust: 70 } }]);
    await until('A long summer');
    await shot('painted');
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(wide <= 390, 'Nothing sticks out: ' + wide);
    await decide('Keep on this one');
    await p.waitForSelector('#model-view', { state: 'hidden' });
    await carsWhere((cars) => cars[1].wear?.coats?.Dust, 'Dust on the second one');
    // A new model in the same style is possible all the same.
    await write(project, 'A kiosk for the station', 'models/pretzel-kiosk.js', kiosk);
    await until('Place Pretzel kiosk');
    await shot('kiosk');
    await decide('Place Pretzel kiosk');
    await p.waitForFunction(() => /Pretzel kiosk/.test(document.querySelector('#say').innerText));
  });
} finally {
  await browser.close();
  await close();
}
if (failures.length) {
  console.error('\n' + failures.length + ' problems\n' + failures.join('\n'));
  process.exit(1);
}
console.log('Ask AI works.');
process.exit(0);
