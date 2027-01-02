// Design a layout from start to finish, as an AI app and its owner would: over MCP, and in
// Chrome on the built site. The site is served with its production headers, so the check
// also shows that scenery code can run in its box, and that it can't get out.
//   node tools/connector-check.mjs          the built site and a local connector
//   node tools/connector-check.mjs --live   https://layoutyard.com
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { chromium } from 'playwright-core';
import { chat } from './chat.mjs';
import { serveLocal } from './local-connector.mjs';
import { unwrap } from '../src/project/transfer.ts';
import { attachSound } from '../plugin/skills/layout-yard/scripts/attach-sound.mjs';
import { opened as layoutOpened } from './controls.mjs';

const live = process.argv.includes('--live');
// The local HTTP handler is stateless, so send the test client name with each request.
const host = live ? undefined : process.argv.includes('--codex') ? 'Codex' : 'Claude';
const dir = '.local/connector';
await mkdir(dir, { recursive: true });

const { origin, close } = live ? { origin: 'https://layoutyard.com', close: async () => {} } : await serveLocal(host);

// ---- The AI app
const client = new Client({ name: host ? 'test-' + host : 'layout-yard-check', version: '1' });
async function tool(name, args) {
  const answer = await client.callTool({ name, arguments: args });
  const text = answer.content.flatMap((c) => (c.type === 'text' ? [c.text] : [])).join('\n');
  return { failed: !!answer.isError, text, image: answer.content.find((c) => c.type === 'image'), answer };
}
async function good(name, args) {
  const answer = await tool(name, args);
  assert.ok(!answer.failed, name + ': ' + answer.text);
  return answer;
}

// The examples in the guides, so that they always work
const guide = (name) => readFile('plugin/skills/layout-yard/references/' + name + '.md', 'utf8');
const design = JSON.parse(/Station loop:\s+```json\n([\s\S]*?)```/.exec(await guide('track'))[1]);
const depot = JSON.parse(/An engine depot[^\n]*\n+```json\n([\s\S]*?)```/.exec(await guide('track'))[1]);
const patrol = JSON.parse(/\`\`\`json\n(\{ "id": "patrol".*\})/.exec(await guide('colours'))[1]);
const shed = /```js\n(const stalls = kit\.roundhouse[\s\S]*?)```/.exec(await guide('kit'))[1];
const files = [...(await guide('scenery')).matchAll(/```js\n\/\/ (\S+\.js)\n([\s\S]*?)```/g)].map(([, file, code]) => ({ file, code }));
assert.ok(files.some((f) => f.file === 'landscape.js') && files.length >= 3);

const errors = [];
let browser;
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(origin + '/mcp')));
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((t) => t.name).sort(),
    ['ask_owner', 'card_state', 'check_scenery', 'get_status', 'list_parts', 'look', 'open_project', 'paint_models', 'propose_track', 'read_guide', 'start_scenery', 'try_track', 'update_project', 'write_scenery', 'write_sound'],
  );
  // One tool with this label is enough to stop a build that runs while its owner is away.
  assert.deepEqual(tools.filter((t) => t.annotations?.destructiveHint !== false).map((t) => t.name), []);
  for (const topic of ['track', 'colours', 'models', 'scenery', 'kit', 'motion', 'look', 'sounds', 'bench'])
    assert.ok((await good('read_guide', { topic })).text.length > 800, topic);
  const opened = JSON.parse((await good('open_project', { title: 'Check' })).text);
  const { project } = opened,
    link = opened.link.replace(/^https?:\/\/[^/]+/, origin);

  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const probe = () => {
    const start = AudioBufferSourceNode.prototype.start;
    window.signals = [];
    window.loops = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      (this.loop ? window.loops : window.signals).push(this.buffer.duration);
      return start.apply(this, args);
    };
  };
  await context.addInitScript(probe);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const stored = (id) => new Promise((resolve, reject) => {
    const opening = indexedDB.open('layoutyard');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const read = opening.result.transaction('layouts').objectStore('layouts').get(id);
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      opening.result.close();
    };
  });
  const prompts = [];
  page.on('dialog', (dialog) => {
    prompts.push(dialog.message());
    void dialog.dismiss();
  });
  await page.goto(link);
  await page.waitForFunction(() => !location.hash.includes('draft='));

  // Earlier forms of these calls still work, but the list shows only today's.
  const schema = (name) => tools.find((t) => t.name === name).inputSchema;
  assert.ok(schema('write_scenery').type === 'object' && schema('write_scenery').required.includes('about'));
  assert.deepEqual(Object.keys(schema('get_status').properties), ['project', 'detail']);

  // The questions, answered in the conversation
  const talk = await chat(context, client);
  const questions = {
    project,
    understood: 'A loop with a station at the front.',
    table: { width: 2400, depth: 1200 },
    questions: [
      { id: 'season', question: 'Which season?', options: [{ label: 'Summer' }, { label: 'Winter' }], suggested: ['Summer'] },
      { id: 'must', question: 'What must be there?', several: true, options: [{ label: 'A boathouse', note: 'Red, on stilts' }, { label: 'A lighthouse' }], suggested: ['A boathouse'] },
    ],
  };
  const asked = await good('ask_owner', questions);
  await talk.show('ask_owner', questions, asked.answer);
  await talk.page.screenshot({ path: dir + '/questions.png', fullPage: true });
  await talk.card.getByRole('button', { name: 'Large' }).click();
  await talk.card.getByLabel('Width').press('ArrowRight');
  await talk.card.getByRole('button', { name: 'Winter' }).click();
  await talk.card.getByRole('button', { name: 'Something else' }).last().click();
  await talk.card.getByRole('textbox').last().fill('My grandfather’s kiosk');
  await talk.card.getByRole('button', { name: 'Design my track' }).click();
  await talk.card.getByText('Sent to the chat').waitFor();
  assert.deepEqual(talk.said.splice(0), [
    'My answers for Check:\n- Table: 3.05 × 1.50 m\n- Which season? Winter\n- What must be there? A boathouse, My grandfather’s kiosk',
  ]);
  assert.match((await good('get_status', { project })).text, /3\.05 × 1\.50 m[\s\S]*kiosk/);
  // The conversation is opened again later.
  await talk.show('ask_owner', questions, asked.answer);
  await talk.card.getByText('You have answered').waitFor();
  assert.equal(await talk.card.getByRole('textbox').last().inputValue(), 'My grandfather’s kiosk');
  assert.equal(await talk.card.getByRole('button', { name: 'Winter' }).getAttribute('aria-pressed'), 'true');

  // The track, up to the owner's yes
  const lost = { ...design, tracks: [design.tracks[0], { ...design.tracks[1], beside: 'nothing' }] };
  assert.match((await tool('try_track', { project, design: lost })).text, /nothing/);
  const before = JSON.parse((await good('get_status', { project })).text).revision;
  const trial = await good('try_track', { project, design });
  assert.ok(trial.image);
  assert.equal(JSON.parse((await good('get_status', { project })).text).revision, before, 'A trial must change nothing');
  const track = await good('propose_track', { project, design });
  assert.ok(track.image, 'The track should come with a picture');
  await talk.show('propose_track', { project, design }, track.answer, 'dark');
  await talk.page.screenshot({ path: dir + '/track.png', fullPage: true });
  await talk.card.getByRole('button', { name: 'Open in 3D' }).click();
  await talk.page.waitForTimeout(300);
  assert.deepEqual(talk.opened, [opened.link]);
  talk.refuse(true);
  await talk.card.getByRole('button', { name: 'Build the scenery' }).click();
  await talk.card.getByText('Write it in the chat instead').waitFor();
  talk.refuse(false);
  await talk.card.getByRole('button', { name: 'Build the scenery' }).click();
  await talk.card.getByText('Sent to the chat').waitFor();
  assert.deepEqual(talk.said, ['I like track version 1. Go ahead and build the scenery.']);
  // A name that the app doesn't know is not left out in silence.
  const odd = await good('update_project', { project, train: ['engine', 'tanker', 'made/railcar'], others: [{ track: 'main' }] });
  for (const said of [/no vehicle \\"tanker/, /models\/railcar\.js/, /main\\" is neither a separate loop/]) assert.match(odd.text, said);
  const set = await good('update_project', { project, others: [], train: ['engine', 'coach', 'coach'], ambience: 'alpine', era: 'Around 1960', place: 'Norway', views: [patrol, { id: 'walk', name: 'Quayside', follow: 'traveler', from: [-2.4, 1.75, 2.4], look: [0, 1, 0] }] });
  assert.doesNotMatch(set.text, /problems/);
  const write = (more) => ({ project, about: 'Adds a part of the fjord', ...more });
  assert.match((await tool('write_scenery', write(files[0]))).text, /start_scenery/);
  assert.match((await good('list_parts', { project })).text, /24\d\d\d/);
  // The page has nothing to press. It follows what was said in the conversation.
  await page.getByText('Do you like it? Say so in your chat').waitFor();
  assert.equal(await page.locator('#proposal button').count(), 1, 'Only the export');
  await good('start_scenery', { project, track: 1 });
  await page.waitForSelector('#show-made');
  await talk.show('propose_track', { project, design }, track.answer);
  await talk.card.getByText('You agreed to this track').waitFor();
  assert.deepEqual(talk.errors, []);
  await talk.page.close();

  // The scenery, from a mistake to a finished layout
  assert.match((await tool('write_scenery', write({ file: 'landscape.js', code: 'export default (kit) => {\n  const a = ;\n}' }))).text, /\(2:12\)/);
  for (const file of files) await good('write_scenery', write(file));
  // As the first release of the connector was called
  await good('write_scenery', { project, ...files.find((f) => f.file === 'landscape.js') });
  await good('get_status', { project, wait: 0 });
  // The page goes from the plan to the landscape by itself.
  await page.waitForURL((url) => url.searchParams.has('play'));
  await page.waitForSelector('#notice', { state: 'attached' });
  const checked = JSON.parse((await good('check_scenery', { project })).text);
  assert.ok(checked.ok, JSON.stringify(checked));
  assert.ok(!checked.problems?.length, JSON.stringify(checked.problems));
  assert.match(checked.notes.join(), /Camera subjects .*gull/);
  assert.match(checked.notes.join(), /Camera subjects .*traveler/);
  for (const [name, wish] of Object.entries({
    patrol: { view: patrol.id, moments: 6, seconds: 0.25 }, walk: { view: 'walk', moments: 4, seconds: 1 },
    table: { view: 'table' }, evening: { view: 'station', evening: true }, parked: { view: 'layout', train: 'station' }, model: { model: 'boathouse' }, film: { view: 'station', moments: 4, seconds: 2 }, crossing: { from: [0, 14, 58], look: [0, 2, 26], train: 'here', moments: 6, seconds: 1.5 }, alone: { model: 'boathouse', moments: 4 } })) {
    const { image } = await good('look', { project, ...wish });
    const picture = Buffer.from(image.data, 'base64');
    assert.ok(picture.length > 15_000, name + ' is an empty picture');
    await writeFile(dir + '/' + name + '.jpg', picture);
  }
  console.log('A layout went from the guide examples to a finished landscape over MCP.');

  // An engine depot, by the same guides: the owner turns the bridge and drives the engines.
  if (!live) {
    const other = JSON.parse((await good('open_project', { title: 'Depot' })).text),
      yard = { project: other.project },
      visit = await browser.newContext({ viewport: { width: 1280, height: 800 } }),
      owner = await visit.newPage();
    owner.setDefaultTimeout(30_000);
    owner.on('pageerror', (e) => errors.push(e.message));
    await owner.goto(other.link.replace(/^https?:\/\/[^/]+/, origin));
    await owner.waitForFunction(() => !location.hash.includes('draft='));
    const proposal = await good('propose_track', { ...yard, design: depot });
    await writeFile(dir + '/depot-track.jpg', Buffer.from(proposal.image.data, 'base64'));
    for (const said of [/turntables/, /stall 4/, /digital/]) assert.match(proposal.text, said);
    const parts = (await good('list_parts', yard)).text;
    assert.match(parts, /74862/);
    // Only engines that fit, and only one in a stall
    const wrong = await good('update_project', { ...yard, others: [{ track: 'stall 3', train: ['engine', 'coach', 'coach'] }, { track: 'stall 9', train: ['engine'] }, { track: 'stall 4', train: ['engine'] }, { track: 'stall 4', train: ['shunter'] }] });
    for (const said of [/stall 3/, /stall 9/, /stall 4/]) assert.match(JSON.parse(wrong.text).problems.join('\n'), said);
    const right = await good('update_project', { ...yard, train: ['engine', 'coach'], others: [{ track: 'stall 3', train: ['shunter'], backwards: true }, { track: 'open 7', train: ['engine'] }] });
    assert.doesNotMatch(right.text, /problems/);
    await good('start_scenery', { ...yard, track: 1 });
    const code = `export default function (kit) {
  kit.ground({ height: () => 1.5 });
  kit.rails({ turntable: { lining: 'brick' } });
  ${shed}
}`;
    await good('write_scenery', { ...yard, about: 'Adds the engine shed', file: 'landscape.js', code });
    await owner.waitForURL((url) => url.searchParams.has('play'));
    const depotCheck = JSON.parse((await good('check_scenery', yard)).text);
    assert.ok(depotCheck.ok && !depotCheck.problems?.length, JSON.stringify(depotCheck));
    await writeFile(dir + '/depot.jpg', Buffer.from((await good('look', { ...yard, view: 'shed' })).image.data, 'base64'));
    await owner.goto(origin + '/?layout=' + new URL(owner.url()).searchParams.get('layout') + '&play&signals=manual&view=shed');
    await layoutOpened(owner);
    assert.deepEqual(await owner.locator('#trains button b').allTextContents().then((all) => all.length), 3);
    assert.deepEqual(await owner.locator('#turntable .spoke text').allTextContents(), ['1', '2', '3', '4', '5', '6', '7', '8']);
    await owner.locator('#turntable .spoke').nth(2).click();
    await owner.waitForFunction(() => /^At .*Stall 3/.test(document.querySelector('.table-state').textContent));
    await owner.locator('#trains button').nth(1).click();
    await owner.keyboard.press('Space');
    await owner.waitForFunction(() => /On the turntable/.test(document.querySelector('#trains').textContent));
    await owner.keyboard.press('KeyU');
    await owner.waitForFunction(() => /^Turning/.test(document.querySelector('.table-state').textContent));
    await owner.waitForFunction(() => /^At/.test(document.querySelector('.table-state').textContent));
    await owner.screenshot({ path: dir + '/depot-play.png' });
    await visit.close();
    console.log('An AI app built an engine depot, and its owner drove an engine onto the turntable and turned it.');
  }

  // The owner's paint and the baseline must outlive a broken intermediate build.
  const id = new URL(page.url()).searchParams.get('layout');
  const storage = 'layoutyard.project.' + id;
  const painted = await page.evaluate((name) => {
    const baseline = localStorage.getItem(name + '.base');
    const base = JSON.parse(baseline);
    base.scenery[0].color = 0x1432cd;
    const saved = JSON.stringify(base);
    localStorage.setItem(name, saved);
    return [saved, baseline];
  }, storage);
  const arrangement = () => page.evaluate((name) =>
    [localStorage.getItem(name), localStorage.getItem(name + '.base')], storage);
  const current = await page.evaluate(stored, id);
  if (host) assert.equal(current.draft.by, host);
  // The start page then knows that this app is connected.
  if (host) assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('layoutyard.apps'))), [host.toLowerCase()]);
  assert.ok(current.working.files['landscape.js']);
  // Scenery code can't reach the network, the site or its storage.
  const spy = `export default async function (kit) {
    const out = {};
    const t = async (k, f) => { try { await f(); out[k] = 'open'; } catch { out[k] = 'shut'; } };
    await t('site', () => fetch('${origin}/third-party.txt'));
    await t('net', () => fetch('https://example.com/', { mode: 'no-cors' }));
    await t('module', () => import('https://example.com/x.js'));
    await t('script', () => importScripts('https://example.com/x.js'));
    await t('store', () => new Promise((ok, no) => { const r = indexedDB.open('layoutyard'); r.onsuccess = ok; r.onerror = no; }));
    await t('socket', () => new Promise((ok, no) => { const w = new WebSocket('wss://example.com/'); w.onopen = ok; w.onerror = no; }));
    await t('page', () => self.document.querySelector('body').innerHTML);
    kit.ground({ height: () => 0 });
    throw Error('SPY ' + JSON.stringify(out));
  }`;
  await good('write_scenery', write({ file: 'landscape.js', code: spy }));
  const spied = (await tool('check_scenery', { project })).text;
  assert.match(spied, /SPY/);
  assert.ok(!spied.includes('open'), spied);
  assert.deepEqual(await arrangement(), painted);
  assert.match(await page.textContent('#notice'), /last working scenery/);
  const failed = await page.evaluate(stored, id);
  assert.equal(failed.draft.files['landscape.js'].text, spy);
  assert.notEqual(failed.working.files['landscape.js'].text, spy);
  // The blocked attempts themselves are written to the page's console.
  errors.splice(0);
  // Back to the version before it
  const [earlier] = JSON.parse((await good('get_status', { project, detail: 'landscape.js' })).text).earlierRevisions;
  await good('write_scenery', write({ file: 'landscape.js', restore: earlier }));
  assert.ok(JSON.parse((await good('check_scenery', { project })).text).ok);

  assert.deepEqual(await arrangement(), painted);
  assert.deepEqual(prompts, []);
  assert.ok((await good('look', { project, view: 'table' })).image);
  console.log('The failed edit showed the previous scenery, kept the repaint and recovered without a dialog.');
  // Change the whistle in the open page. The new one is 3.5 s, the default is 1.18 s.
  const whistle = 'src/sound/media/western.mp3';
  const mp3 = (await readFile(whistle)).toString('base64');
  const hear = async (target, seconds) => {
    await target.click('#signal');
    await target.waitForFunction((n) => Math.abs(window.signals.at(-1) - n) < 0.1, seconds);
  };
  await page.click('#sound');
  await hear(page, 1.18);
  await page.waitForFunction(() => window.loops.length === 3);
  const attached = await attachSound(project, 'horn', whistle, origin);
  assert.equal(attached.file, 'sounds/horn.mp3');
  assert.ok(JSON.parse((await good('get_status', { project })).text).files.includes(attached.file));
  async function waitForSave(revision, pictures = false) {
    const until = Date.now() + 20_000;
    for (;;) {
      const current = await page.evaluate(stored, id);
      if (current.draft.revision === revision && (!pictures || current.pictures)) return current;
      assert.ok(Date.now() < until, 'The recording and preview images never reached browser storage.');
      await page.waitForTimeout(250);
    }
  }
  await waitForSave(attached.revision);
  await hear(page, 3.5);
  assert.equal(await page.evaluate(() => window.loops.length), 3, 'A whistle change interrupted the train');
  if (!live) {
    // Replace every loop, including a near-limit stereo MP3. Only the changed
    // sound should start each time. The others should keep their place.
    let count = 3;
    for (const [slot, name, seconds] of [
      ['ambience', 'meadow', 17.7],
      ['engine', 'freight', 6.15],
      ['wheels', 'wheels', 9.95],
    ]) {
      const clip = await attachSound(project, slot, 'src/sound/media/' + name + '.mp3', origin);
      await waitForSave(clip.revision);
      await page.waitForFunction((n) => window.loops.length >= n, ++count);
      const loops = await page.evaluate(() => window.loops);
      assert.equal(loops.length, count);
      assert.ok(Math.abs(loops.at(-1) - seconds) < 0.1, slot);
    }
    for (const slot of ['ambience', 'engine', 'wheels']) {
      const answer = await good('write_sound', { project, slot, remove: true });
      await waitForSave(JSON.parse(answer.text).revision);
    }
    await page.waitForFunction(() => window.loops.length === 9);
    console.log('The four recording slots can change independently while the train runs.');
  }

  // A track tab can be saving the owner's drawing while a sound changes and the
  // Play tab finishes its start-page pictures. All three belong to the same record.
  const plan = await context.newPage();
  await plan.goto(origin + '/?layout=' + id + '&track');
  await plan.waitForSelector('#sketch input', { state: 'attached' });
  await page.bringToFront();
  const [removed] = await Promise.all([
    good('write_sound', { project, slot: 'horn', remove: true }),
    plan.setInputFiles('#sketch input', dir + '/table.jpg'),
  ]);
  await plan.waitForSelector('#sketch img', { state: 'attached' });
  assert.equal((await waitForSave(JSON.parse(removed.text).revision)).draft.sounds, undefined);
  await hear(page, 1.18);
  // Open the start page while the whistle is missing. Its download should include
  // the change made in the other tab after this page loaded.
  const start = await context.newPage();
  await start.goto(origin + '/#' + id);
  await start.waitForSelector('.coach [data-export="' + id + '"]');
  await page.bringToFront();
  const restored = await good('write_sound', { project, slot: 'horn', restore: attached.revision });
  const all = await waitForSave(JSON.parse(restored.text).revision, true);
  assert.equal(all.draft.sounds.horn.text, mp3);
  assert.match(all.sketch, /^data:image\/jpeg/);
  for (const kind of ['table', 'window', 'top']) assert.ok(all.pictures[kind].length > 1000, kind);
  await hear(page, 3.5);
  await plan.close();

  if (!live) {
    // Simulate an interrupted write. Keep the last complete copy and make the failed
    // local save visible. A subsequent successful edit should clear the warning.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, ...args) {
        if (this.name === 'layouts' && !value.draft.sounds) {
          IDBObjectStore.prototype.put = put;
          this.transaction.abort();
          return;
        }
        return put.call(this, value, ...args);
      };
    });
    await good('write_sound', { project, slot: 'horn', remove: true });
    await page.waitForSelector('#save-warning');
    assert.equal((await page.evaluate(stored, id)).draft.sounds.horn.text, mp3);
    const retry = await good('write_sound', { project, slot: 'horn', restore: attached.revision });
    await waitForSave(JSON.parse(retry.text).revision);
    await page.waitForSelector('#save-warning', { state: 'detached' });
    console.log('An aborted save kept the previous recording and the following edit recovered.');
  }
  await page.click('#sound');

  // It stays in this browser, without the connector.
  const alone = await context.newPage();
  alone.on('pageerror', (e) => errors.push(e.message));
  await alone.routeWebSocket(/\/connect\//, (socket) => socket.close());
  await alone.goto(origin + '/?layout=' + id + '&view=layout');
  await layoutOpened(alone);
  assert.match(await alone.title(), /Check|Station loop/);
  // A finished landscape fills the picture with detail. An empty table doesn't.
  assert.ok((await alone.screenshot({ path: dir + '/alone.png' })).length > 700_000, 'The saved layout has no scenery');
  // A layout file can't take the place of a starter, and its own vehicles are in the parts list.
  const { draft: saved } = await alone.evaluate(stored, id);
  assert.equal(saved.sounds.horn.text, mp3);
  await alone.click('#sound');
  await hear(alone, 3.5);
  // Nobody can answer the save dialog of the system here.
  await start.evaluate(() => (window.showSaveFilePicker = undefined));
  const download = start.waitForEvent('download');
  await start.click('.coach [data-export="' + id + '"]');
  const zipped = await readFile(await (await download).path());
  const backup = await unwrap(new Uint8Array(zipped));
  assert.equal(backup.sounds.horn.text, mp3);
  assert.equal(backup.key, undefined);
  assert.equal(backup.working, undefined);
  assert.equal(backup.graphics, undefined);
  await start.close();
  const layoutFile = (draft) => ({
    name: 'x.layout.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(draft)),
  });
  const imported = async (target) => {
    await target.waitForURL((url) => url.searchParams.get('layout')?.startsWith('copy-'));
    const copy = new URL(target.url()).searchParams.get('layout');
    assert.notEqual(copy, id);
    assert.equal((await target.evaluate(stored, copy)).key, undefined);
    return copy;
  };
  if (!live) {
    // Simulate moving a download to another computer with an empty browser and no network.
    const fresh = await browser.newContext({ offline: true });
    await fresh.addInitScript(probe);
    const portable = await fresh.newPage(), requests = [];
    portable.on('pageerror', (e) => errors.push(e.message));
    portable.on('request', (request) => {
      if (/^https?:/.test(request.url())) requests.push(request.url());
    });
    await portable.goto(pathToFileURL('dist/falkenried.html').href);
    await portable.setInputFiles('#layout-file', { name: 'x.zip', mimeType: 'application/zip', buffer: zipped });
    const offline = await imported(portable);
    // Its own track, not that of a starter
    await layoutOpened(portable);
    const falkenried = '-90 -51 180 102';
    assert.notEqual(await portable.getAttribute('#map', 'viewBox'), falkenried, 'The offline file showed Falkenried');
    await portable.screenshot({ path: dir + '/offline.png' });
    await portable.click('#sound');
    await hear(portable, 3.5);
    assert.equal((await portable.evaluate(stored, offline)).draft.sounds.horn.text, mp3);
    assert.deepEqual(requests, []);
    await fresh.close();
    console.log('The exported railway and its whistle also worked in a clean browser entirely offline.');
  }
  await alone.goto(origin + '/#' + id);
  const railcar = { text: "export default (kit) => kit.vehicle({ name: 'Blue railcar' });", revision: 1 };
  const other = { ...saved, id: 'falkenried', title: 'From a file', setting: { ...saved.setting, train: ['made/railcar'] }, files: { ...saved.files, 'models/railcar.js': railcar } };
  const pick = (draft) => alone.setInputFiles('#layout-file', layoutFile(draft));
  await pick(backup);
  const copy = await imported(alone);
  await alone.click('#sound');
  await hear(alone, 3.5);
  const name = 'layoutyard.project.' + copy;
  assert.ok(await alone.evaluate((name) => localStorage.getItem(name + '.base'), name));
  const otherTab = await context.newPage();
  await otherTab.goto(origin + '/?layout=' + copy + '&track');
  await otherTab.waitForSelector('#proposal');
  await alone.goto(origin + '/#' + copy);
  await alone.click('.coach [data-delete="' + copy + '"]');
  await alone.click('#delete-it');
  await alone.waitForURL(origin + '/');
  await otherTab.waitForURL(origin + '/');
  await otherTab.close();
  assert.equal(await alone.evaluate(stored, copy), undefined);
  assert.deepEqual(await alone.evaluate((name) => [localStorage.getItem(name), localStorage.getItem(name + '.base')], name), [null, null]);
  assert.equal((await alone.evaluate(stored, id)).draft.sounds.horn.text, mp3);
  console.log('A whistle was added, removed and restored across tabs. The sketch, pictures and whistle survived together.');
  console.log('The whistle played live, from browser storage and from a downloaded layout copy.');
  await pick({ ...other, track: { ...other.track, plan: { ...other.track.plan, outline: 'round' } } });
  await alone.waitForFunction(() => /damaged/.test(document.querySelector('#file-reply').textContent));
  await pick({ ...backup, sounds: { horn: { text: 'https://example.com/horn.mp3', revision: 1 } } });
  await alone.waitForFunction(() => /invalid or oversized sound/.test(document.querySelector('#file-reply').textContent));
  // A file can have an MP3 header but no playable frames. It cannot silence the original whistle.
  const truncated = Buffer.from(mp3, 'base64').subarray(0, 160).toString('base64');
  await pick({ ...backup, id: 'broken-horn', sounds: { horn: { text: truncated, revision: 1 } } });
  await imported(alone);
  await alone.click('#sound');
  await alone.waitForFunction(() => document.getElementById('tip').textContent.includes('built-in sound'));
  await hear(alone, 1.18);
  await alone.goto(origin + '/');
  console.log('A damaged recording fell back to the built-in whistle.');
  await pick(other);
  const railcarLayout = await imported(alone);
  await alone.goto(origin + '/?layout=' + railcarLayout + '&parts');
  await alone.getByText('Blue railcar').first().waitFor({ state: 'attached' });
  await alone.goto(origin + '/');
  assert.doesNotMatch(await alone.locator('[data-coach=falkenried] h2').textContent(), /From a file/);
  assert.match(await alone.locator('[data-coach=' + railcarLayout + '] h2').textContent(), /From a file/);
  if (!live) {
    const fresh = await browser.newContext();
    const owner = await fresh.newPage();
    await owner.goto(origin + '/');
    await owner.setInputFiles('#layout-file', layoutFile(backup));
    const detached = await imported(owner);
    // A bad key cannot create a record or block a valid link.
    await owner.goto(link.replace(/.$/, (c) => c === 'a' ? 'b' : 'a'));
    await owner.getByText('This link has expired').waitFor();
    assert.equal(await owner.evaluate(stored, id), undefined);
    await owner.goto(link);
    await owner.waitForSelector('#proposal');
    assert.ok((await owner.evaluate(stored, id)).key);
    await good('write_sound', { project, slot: 'horn', remove: true });
    await waitForSave(backup.revision + 1);
    const still = await owner.evaluate(stored, detached);
    assert.equal(still.draft.revision, backup.revision);
    assert.equal(still.key, undefined);
    assert.equal(still.draft.sounds.horn.text, mp3);
    const until = Date.now() + 10_000;
    while ((await owner.evaluate(stored, id)).draft.revision !== backup.revision + 1) {
      assert.ok(Date.now() < until, 'The connected record did not receive the edit');
      await owner.waitForTimeout(100);
    }
    await owner.routeWebSocket(/\/connect\//, (socket) => socket.close({ code: 4004, reason: 'Expired' }));
    await owner.reload();
    await owner.waitForSelector('#proposal');
    const before = Date.now();
    while ((await owner.evaluate(stored, id)).key) {
      assert.ok(Date.now() - before < 10_000, 'The expired key was not forgotten');
      await owner.waitForTimeout(100);
    }
    assert.equal((await owner.evaluate(stored, id)).draft.revision, backup.revision + 1);
    await fresh.close();
    console.log('A fresh import stayed independent when the original link reconnected, and expiry kept the connected copy.');
  }
  // A stranger who guesses the address sees nothing.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(origin + '/');
  const code = await stranger.evaluate(
    (id) =>
      new Promise((done) => {
        const s = new WebSocket(location.origin.replace('http', 'ws') + '/connect/' + id);
        s.onopen = () => s.send(JSON.stringify({ type: 'hello', key: 'guess', visible: true, have: {} }));
        s.onmessage = () => done('answered');
        s.onclose = (e) => done(e.code);
      }),
    id,
  );
  assert.equal(code, 4001);
  assert.ok((await tool('get_status', { project: project.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')) })).failed);
  assert.deepEqual(errors, []);
  console.log('Its code stayed in the box, the layout stayed in the browser, and strangers stayed out.');
} finally {
  await browser?.close();
  await client.close();
  await close();
}
