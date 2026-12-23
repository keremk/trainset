// Design a layout from start to finish, as an AI app and its owner would: over MCP, and in
// Chrome on the built site. The site is served with its production headers, so the check
// also shows that scenery code can run in its box, and that it can't get out.
//   node tools/connector-check.mjs          the built site and a local connector
//   node tools/connector-check.mjs --live   https://layoutyard.com
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { request as forward } from 'node:http';
import { resolve } from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { chromium } from 'playwright-core';
import { card } from './card.mjs';
import { chat } from './chat.mjs';
import { serveSite } from './site.mjs';

const live = process.argv.includes('--live');
const dir = '.local/connector';
await mkdir(dir, { recursive: true });

// ---- The site and the connector under one address, as in production
async function local() {
  const { createServer: vite } = await import('vite');
  const { cloudflare } = await import('@cloudflare/vite-plugin');
  const connector = await vite({
    configFile: false,
    root: resolve('connector'),
    publicDir: false,
    cacheDir: resolve('node_modules/.vite-connector-check'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    plugins: [card(), cloudflare({ inspectorPort: false, persistState: false })],
    logLevel: 'error',
  });
  await connector.listen();
  const port = connector.httpServer.address().port;
  const { site, origin, close } = await serveSite((path, request, response) => {
    if (path !== '/mcp' && !path.startsWith('/connect/')) return false;
    const onward = forward({ host: '127.0.0.1', port, path: request.url, method: request.method, headers: request.headers }, (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    });
    onward.on('error', () => response.writeHead(502).end());
    request.pipe(onward);
    return true;
  });
  site.on('upgrade', (request, socket, head) => {
    const onward = forward({ host: '127.0.0.1', port, path: request.url, headers: request.headers });
    onward.on('upgrade', (answer, other, rest) => {
      const lines = Object.entries(answer.headers).map(([k, v]) => k + ': ' + v);
      socket.write('HTTP/1.1 101 Switching Protocols\r\n' + lines.join('\r\n') + '\r\n\r\n');
      if (rest.length) socket.write(rest);
      if (head.length) other.write(head);
      other.pipe(socket).pipe(other);
      for (const s of [socket, other]) s.on('error', () => (socket.destroy(), other.destroy()));
    });
    onward.on('response', (answer) => socket.end('HTTP/1.1 ' + answer.statusCode + ' Refused\r\n\r\n'));
    onward.on('error', () => socket.destroy());
    onward.end();
  });
  return {
    origin,
    close: async () => {
      close();
      await connector.close();
    },
  };
}
const { origin, close } = live ? { origin: 'https://layoutyard.com', close: async () => {} } : await local();

// ---- The AI app
const client = new Client({ name: 'layout-yard-check', version: '1' });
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
const files = [...(await guide('scenery')).matchAll(/```js\n\/\/ (\S+\.js)\n([\s\S]*?)```/g)].map(([, file, code]) => ({ file, code }));
assert.ok(files.some((f) => f.file === 'landscape.js') && files.length >= 3);

const errors = [];
let browser;
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(origin + '/mcp')));
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((t) => t.name).sort(),
    ['ask_owner', 'card_state', 'check_scenery', 'get_status', 'list_parts', 'look', 'open_project', 'propose_track', 'read_guide', 'start_scenery', 'try_track', 'update_project', 'write_scenery'],
  );
  // One tool with this label is enough to stop a build that runs while its owner is away.
  assert.deepEqual(tools.filter((t) => t.annotations?.destructiveHint !== false).map((t) => t.name), []);
  for (const topic of ['track', 'colours', 'models', 'scenery', 'kit', 'look'])
    assert.ok((await good('read_guide', { topic })).text.length > 800, topic);
  const opened = JSON.parse((await good('open_project', { title: 'Check' })).text);
  const { project } = opened,
    link = opened.link.replace(/^https?:\/\/[^/]+/, origin);

  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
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
  for (const said of [/no vehicle \\"tanker/, /models\/railcar\.js/, /main\\" is not a separate loop/]) assert.match(odd.text, said);
  const set = await good('update_project', { project, others: [], train: ['engine', 'coach', 'coach'], era: 'Around 1960', place: 'Norway' });
  assert.doesNotMatch(set.text, /problems/);
  const write = (more) => ({ project, about: 'Adds a part of the fjord', ...more });
  assert.match((await tool('write_scenery', write(files[0]))).text, /start_scenery/);
  assert.match((await good('list_parts', { project })).text, /24\d\d\d/);
  // The page has nothing to press. It follows what was said in the conversation.
  await page.getByText('Do you like it? Say so in your chat').waitFor();
  assert.equal(await page.locator('#proposal button').count(), 1, 'Only the download');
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
  await page.waitForURL((url) => url.searchParams.get('view') === 'follow');
  await page.waitForSelector('#notice', { state: 'attached' });
  const checked = JSON.parse((await good('check_scenery', { project })).text);
  assert.ok(checked.ok, JSON.stringify(checked));
  assert.ok(!checked.problems?.length, JSON.stringify(checked.problems));
  for (const [name, wish] of Object.entries({ table: { view: 'table' }, evening: { view: 'station', evening: true }, parked: { view: 'layout', train: 'station' }, model: { model: 'boathouse' } })) {
    const { image } = await good('look', { project, ...wish });
    const picture = Buffer.from(image.data, 'base64');
    assert.ok(picture.length > 15_000, name + ' is an empty picture');
    await writeFile(dir + '/' + name + '.jpg', picture);
  }
  console.log('A layout went from the guide examples to a finished landscape over MCP.');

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
  // The blocked attempts themselves are written to the page's console.
  errors.splice(0);
  // Back to the version before it
  const [earlier] = JSON.parse((await good('get_status', { project, detail: 'landscape.js' })).text).earlierRevisions;
  await good('write_scenery', write({ file: 'landscape.js', restore: earlier }));
  assert.ok(JSON.parse((await good('check_scenery', { project })).text).ok);

  // It stays in this browser, without the connector.
  const id = await page.evaluate(() => new URL(location.href).searchParams.get('layout'));
  const alone = await context.newPage();
  alone.on('pageerror', (e) => errors.push(e.message));
  await alone.routeWebSocket(/\/connect\//, (socket) => socket.close());
  await alone.goto(origin + '/?layout=' + id + '&view=layout');
  await alone.waitForSelector('#boot.ready', { state: 'attached' });
  assert.match(await alone.title(), /Check|Station loop/);
  // A finished landscape fills the picture with detail. An empty table doesn't.
  assert.ok((await alone.screenshot({ path: dir + '/alone.png' })).length > 700_000, 'The saved layout has no scenery');
  // A layout file can't take the place of a starter, and its own vehicles are in the parts list.
  const saved = await alone.evaluate(
    (id) =>
      new Promise((done, no) => {
        const opening = indexedDB.open('layoutyard');
        opening.onerror = no;
        opening.onsuccess = () => {
          const reading = opening.result.transaction('layouts').objectStore('layouts').get(id);
          reading.onsuccess = () => done(reading.result.draft);
          reading.onerror = no;
        };
      }),
    id,
  );
  const railcar = { text: "export default (kit) => kit.vehicle({ name: 'Blue railcar' });", revision: 1 };
  const other = { ...saved, id: 'falkenried', title: 'From a file', setting: { ...saved.setting, train: ['made/railcar'] }, files: { ...saved.files, 'models/railcar.js': railcar } };
  const pick = (draft) =>
    alone.setInputFiles('#layout-file', { name: 'x.layout.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(draft)) });
  await alone.goto(origin + '/');
  await pick({ ...other, track: { ...other.track, plan: { ...other.track.plan, outline: 'round' } } });
  await alone.waitForFunction(() => /damaged/.test(document.querySelector('#file-reply').textContent));
  await pick(other);
  await alone.waitForURL(/layout=falkenried-2/);
  await alone.goto(origin + '/?layout=falkenried-2&parts');
  await alone.getByText('Blue railcar').first().waitFor({ state: 'attached' });
  await alone.goto(origin + '/');
  assert.doesNotMatch(await alone.locator('[data-coach=falkenried] h2').textContent(), /From a file/);
  assert.match(await alone.locator('[data-coach=falkenried-2] h2').textContent(), /From a file/);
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
