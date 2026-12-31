// The connector's own rules, with stand-ins for Cloudflare: keys before work, daily limits, and
// strangers who can't disturb an owner. The complete path is in tools/connector-check.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

registerHooks({
  resolve: (name, context, next) =>
    name === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx) { this.ctx = ctx; } }', shortCircuit: true }
      : name === 'virtual:card'
        ? { url: 'data:text/javascript,export default "<!doctype html>"', shortCircuit: true }
        : next(name, context),
  load(url, context, next) {
    const file = url.split('?')[0];
    if (!/\.(md|m?js)$/.test(file) || (!file.endsWith('.md') && !url.includes('?raw'))) return next(url, context);
    return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(readFileSync(fileURLToPath(file), 'utf8')) };
  },
});
globalThis.WebSocketPair = class {
  0 = {};
  1 = page();
};
globalThis.WebSocketRequestResponsePair = class {};
crypto.subtle.timingSafeEqual ??= (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const { openBench, register } = await import('../connector/tools.ts');
const { Room, digest } = await import('../connector/room.ts');
const { Meter } = await import('../connector/meter.ts');
const { benches, day, earlier, keepDays, perDay, perMinute, sockets, strangers } = await import('../connector/limits.ts');

function page(open = false, seen = Date.now()) {
  let card = { open, seen, visible: true };
  return {
    closed: undefined,
    sent: [],
    close(code) {
      this.closed = code;
    },
    send(text) {
      this.sent.push(JSON.parse(text));
    },
    serializeAttachment: (v) => (card = v),
    deserializeAttachment: () => card,
  };
}
function context() {
  const kv = new Map(),
    pages = [],
    db = new DatabaseSync(':memory:');
  return {
    pages,
    kv,
    storage: {
      kv: { get: (k) => structuredClone(kv.get(k)), put: (k, v) => kv.set(k, structuredClone(v)) },
      sql: {
        exec(query, ...values) {
          const rows = db.prepare(query).all(...values);
          return { toArray: () => rows, one: () => rows[0] };
        },
      },
      setAlarm: async (time) => { kv.set('alarm', time); },
      deleteAll: async () => kv.clear(),
    },
    getWebSockets: () => pages.filter((p) => !p.closed),
    setWebSocketAutoResponse() {},
    acceptWebSocket: (p) => pages.push(p),
  };
}
async function room() {
  const ctx = context(),
    it = new Room(ctx);
  await it.create('test-room', 'Test', { tool: await digest('tool'), app: await digest('app') });
  return { ctx, it, key: await digest('tool') };
}
function connector(it) {
  const asked = [],
    tools = {},
    labels = {};
  const answer = { success: true };
  register(
    {
      registerTool: (name, about, run) => ((tools[name] = run), (labels[name] = about)),
      registerResource() {},
      server: { getClientVersion: () => undefined },
    },
    {
      env: { CALLS: { limit: async ({ key }) => (asked.push(key), answer) }, NEW: { limit: async () => answer } },
      rooms: { Room: { getByName: () => it }, Meter: { getByName: () => ({ take: async () => true }) } },
      site: 'https://layoutyard.com',
      address: '1.2.3.4',
      agent: '',
    },
  );
  return { tools, labels, asked, answer };
}
const loop = { title: 'Loop', tracks: [{ id: 'main', kind: 'loop', points: [[0, 0], [2000, 0], [2000, 1100], [0, 1100]] }] };
const text = (answer) => answer.content[0].text;

test('a track is worked out only for someone with the key', async () => {
  const { it, ctx } = await room(),
    { tools, asked, answer } = connector(it);
  const steps = () => ctx.kv.get('calls')?.steps;
  assert.match(text(await tools.propose_track({ project: 'garbage', design: loop })), /not a project value/);
  assert.match(text(await tools.propose_track({ project: 'test-room.wrong', design: loop })), /No project has this key/);
  assert.equal(steps(), undefined);
  // Someone who guesses at a project uses up their own calls, not the owner's.
  assert.deepEqual(asked, ['test-room1.2.3.4']);
  const good = await tools.propose_track({ project: 'test-room.tool', design: loop });
  assert.ok(!good.isError, text(good));
  assert.ok(steps() > 1000);
  answer.success = false;
  assert.match(text(await tools.propose_track({ project: 'test-room.tool', design: loop })), /Too many calls/);
});

test('trials count towards the day’s work, and the rest goes on when that is used up', async () => {
  const { it, ctx, key } = await room(),
    { tools } = connector(it);
  const trial = await tools.try_track({ project: 'test-room.tool', design: loop });
  assert.equal(trial.content[1].type, 'image');
  assert.equal(ctx.kv.get('head').track, undefined, 'A trial saves nothing');
  assert.ok(ctx.kv.get('calls').steps > 1000);
  await it.charge(key, perDay.steps);
  assert.match(text(await tools.try_track({ project: 'test-room.tool', design: loop })), /tomorrow/);
  assert.ok(!(await tools.get_status({ project: 'test-room.tool' })).isError);
});

test('people who only know the name of a draft can’t keep its owner out', async () => {
  const { it, ctx } = await room();
  // Node has no answer with status 101, so arriving there means that the page was let in.
  const arrive = () => it.fetch().then((r) => r.status, () => 101);
  for (let i = 0; i < strangers + 5; i++) assert.equal(await arrive(), 101);
  assert.ok(ctx.getWebSockets().length <= strangers);
  ctx.pages.push(page(false, Date.now() - 60_000));
  const slow = ctx.pages.at(-1);
  assert.equal(await arrive(), 101);
  assert.equal(slow.closed, 4009);
  const owner = ctx.pages.at(-1),
    stranger = page();
  ctx.pages.push(stranger);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: 'app', visible: true }));
  for (let i = 0; i < perMinute + 1; i++) await it.webSocketMessage(stranger, '{"type":"seen"}');
  await it.webSocketMessage(owner, '{"type":"seen","visible":true}');
  assert.ok(stranger.closed);
  assert.equal(owner.closed, undefined);
  ctx.pages.push(...Array.from({ length: sockets - 1 }, () => page(true)));
  assert.equal((await it.fetch()).status, 429, 'Open pages still have a limit');
});

const land = (n) => `export default () => ${n}`;
const project = 'test-room.tool';
test('scenery starts after a yes in the conversation, for the newest track only', async () => {
  const { it, ctx, key } = await room(),
    { tools } = connector(it);
  const write = () => tools.write_scenery({ about: 'Adds a hill', project, file: 'landscape.js', code: land(1) });
  assert.match(text(await tools.start_scenery({ project, track: 1 })), /no track yet/);
  await tools.propose_track({ project, design: loop });
  assert.match(text(await write()), /has not agreed.*start_scenery/);
  await tools.propose_track({ project, design: loop });
  assert.match(text(await tools.start_scenery({ project, track: 1 })), /newest track is version 2/);
  // An open page follows at once, and it has no way to agree by itself.
  const [stranger, owner] = [page(), page()];
  ctx.pages.push(stranger, owner);
  await it.webSocketMessage(stranger, JSON.stringify({ type: 'hello', key: 'tool' }));
  assert.equal(stranger.closed, 4001);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: 'app' }));
  await it.webSocketMessage(owner, JSON.stringify({ type: 'approve', track: 2 }));
  assert.equal((await it.read(key)).draft.approved, undefined);
  assert.ok(!(await tools.start_scenery({ project, track: 2 })).isError);
  assert.equal(owner.sent.at(-1).draft.approved, 2);
  assert.ok(!(await write()).isError);
  assert.equal(owner.sent.at(-1).draft.latest, 'Adds a hill');
});

test('generation only appends scenery revisions, including restores and removals', async () => {
  const { it, ctx } = await room(),
    { tools, labels } = connector(it);
  // AI apps stop and ask before each call of a tool with this label, also in their automatic mode.
  for (const [name, { annotations, title }] of Object.entries(labels)) {
    assert.equal(annotations.destructiveHint, false, name);
    assert.ok(title, name);
  }
  await tools.propose_track({ project, design: loop });
  await tools.start_scenery({ project, track: 1 });
  const file = 'landscape.js';
  const write = (change) => tools.write_scenery({ about: 'Changes the hill', project, file, ...change });
  const detail = async () => JSON.parse(text(await tools.get_status({ project, detail: file })));
  await write({ code: land(1) });
  await write({ replace: [{ old: '1', new: '2' }] });
  await write({ code: land(3) });
  const [second, first] = (await detail()).earlierRevisions;
  await write({ restore: first });
  assert.equal((await detail()).file, land(1));
  assert.equal((await detail()).earlierRevisions.length, 3, 'Bringing one back keeps the others');
  await write({ remove: true });
  assert.equal((await detail()).file, 'There is no such file.');
  await write({ restore: second });
  assert.equal((await detail()).file, land(2));
  assert.match(text(await write({ restore: 9999 })), /no landscape\.js from revision 9999.*Earlier versions/s);
  assert.match(text(await write({ code: land(1), remove: true })), /exactly one/);
  // A long run does not erase the first revision. Retention runs separately.
  for (let i = 0; i < earlier.versions + 5; i++) await write({ code: land(i) });
  assert.ok((await detail()).earlierRevisions.includes(first));
  assert.equal(ctx.storage.sql.exec('SELECT text FROM edits WHERE revision = ?', first).one().text, land(1));
  assert.equal(ctx.storage.sql.exec('SELECT COUNT(*) AS count FROM edits WHERE text IS NULL').one().count, 1);
  await it.alarm();
  assert.equal((await detail()).earlierRevisions.length, earlier.versions);
  assert.equal(ctx.storage.sql.exec('SELECT COUNT(*) AS count FROM current_files').one().count, 1);
  await write({ remove: true });
  await it.alarm();
  assert.equal((await detail()).file, 'There is no such file.');
  assert.ok(!(await write({ restore: (await detail()).earlierRevisions[0] })).isError);
});

test('a layout that was started before versions were kept goes on', async () => {
  const { it, ctx } = await room(),
    { tools } = connector(it);
  await tools.propose_track({ project, design: loop });
  // What such a room holds: no table for earlier versions, no mark for the link, a list of requests
  ctx.kv.delete('edits');
  ctx.storage.sql.exec('CREATE TABLE files (name TEXT PRIMARY KEY, text TEXT NOT NULL, revision INTEGER NOT NULL)');
  ctx.storage.sql.exec("INSERT INTO files (name, text, revision) VALUES ('landscape.js', 'export default () => 0', 2)");
  const { linked: _, ...locks } = ctx.kv.get('locks');
  ctx.kv.set('locks', locks);
  ctx.kv.set('head', { ...ctx.kv.get('head'), approved: 1, asked: [{ text: 'More trees', revision: 2 }] });
  const status = JSON.parse(text(await tools.get_status({ project, detail: 'landscape.js' })));
  assert.equal(status.file, land(0));
  assert.equal(status.link, undefined, 'Its link can’t be worked out');
  assert.ok(!(await tools.write_scenery({ about: 'Adds trees', project, file: 'landscape.js', code: land(1) })).isError);
  assert.deepEqual(JSON.parse(text(await tools.get_status({ project, detail: 'landscape.js' }))).earlierRevisions, [2]);
});

test('sound attachments use the same key, track approval and history, separately from scenery', async () => {
  const { it, ctx } = await room(), { tools } = connector(it);
  const slot = 'horn', detail = 'sounds/horn.mp3';
  const mp3 = readFileSync('src/sound/media/whistle.mp3').toString('base64');
  const write = (change) => tools.write_sound({ project, slot, ...change });
  const status = async () => JSON.parse(text(await tools.get_status({ project, detail })));
  assert.match(text(await write({ mp3, project: 'test-room.wrong' })), /No project has this key/);
  await tools.propose_track({ project, design: loop });
  assert.match(text(await write({ mp3 })), /start_scenery/);
  await tools.start_scenery({ project, track: 1 });
  const owner = page(true);
  ctx.pages.push(owner);
  const before = (await status()).revision;
  for (const change of [{ mp3: 'https://example.com' }, { mp3: 'A'.repeat(564_000) }, { mp3, remove: true }, { mp3, base: before - 1 }])
    assert.ok((await write(change)).isError);
  assert.equal((await status()).revision, before);
  const first = JSON.parse(text(await write({ mp3 })));
  const sent = owner.sent.at(-1);
  assert.equal(sent.files[detail].text, mp3);
  assert.deepEqual(sent.names, [], 'An audio file must never reach the scenery worker');
  assert.deepEqual(sent.sounds, [[detail, first.revision]]);
  assert.equal(sent.draft.sounds, undefined, 'The draft header stays small');
  await tools.write_scenery({ about: 'Adds land', project, file: 'landscape.js', code: land(1) });
  assert.equal(owner.sent.at(-1).files[detail], undefined, 'A scenery change does not resend a clip');
  assert.deepEqual(owner.sent.at(-1).sounds, sent.sounds);
  assert.ok(!JSON.stringify(await status()).includes(mp3));
  assert.ok(!(await write({ remove: true })).isError);
  assert.deepEqual(owner.sent.at(-1).sounds, []);
  assert.deepEqual((await status()).earlierRevisions, [first.revision]);
  assert.ok(!(await write({ restore: first.revision })).isError);
  assert.equal(owner.sent.at(-1).files[detail].text, mp3);
  const current = (await status()).revision;
  const second = page(true);
  ctx.pages.push(second);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: 'app', have: { [detail]: current } }));
  assert.equal(owner.sent.at(-1).files[detail], undefined);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: 'app' }));
  assert.equal(owner.sent.at(-1).files[detail].text, mp3);
  assert.equal(second.sent.length, 0, 'Reconnecting does not resend audio to other pages');
  await write({ remove: true });
  assert.deepEqual(second.sent.at(-1).sounds, [], 'New edits still reach every page');
});

test('the owner’s answers reach the AI app, and only for the newest questions', async () => {
  const { it } = await room(),
    { tools } = connector(it);
  const form = {
    project,
    understood: 'A loop.',
    table: { width: 2400, depth: 1200 },
    questions: [{ id: 'season', question: 'Which season?', options: [{ label: 'Spring' }, { label: 'Autumn' }], suggested: ['Spring'] }],
  };
  const wrong = (change) => tools.ask_owner({ ...form, questions: [{ ...form.questions[0], ...change }] });
  assert.match(text(await wrong({ suggested: ['Summer'] })), /not one of its options/);
  assert.match(text(await wrong({ suggested: ['Spring', 'Autumn'] })), /takes one answer/);
  const { structuredContent: shown } = await tools.ask_owner(form);
  assert.equal(shown.card, 'questions');
  // Apps that read only one of the two get the same.
  assert.deepEqual(JSON.parse(text(await tools.ask_owner(form))).questions, shown.questions);
  assert.match(text(await tools.get_status({ project })), /not answered/);
  const send = (number) => tools.card_state({ project, answers: { number, table: { width: 3000, depth: 1500 }, choices: { season: ['Autumn'] } } });
  assert.match(text(await send(1)), /newer questions/);
  assert.equal((await send(2)).structuredContent.form, 2);
  assert.deepEqual(JSON.parse(text(await tools.get_status({ project }))).answers, ['Table: 3.00 × 1.50 m', 'Which season? Autumn']);
});

test('the AI app can always repeat the owner’s link', async () => {
  let opened;
  const it = { create: async (id, title, locks) => (opened = { id, locks }), read: async () => ({ draft: { title: 'Test', revision: 1, setting: {} }, files: [], app: 'closed', linked: true }) };
  const { tools } = connector(it);
  const { project: value, link } = JSON.parse(text(await tools.open_project({ title: 'Test' })));
  assert.equal(JSON.parse(text(await tools.get_status({ project: value }))).link, link);
  assert.equal(await digest(link.split('.').at(-1)), opened.locks.app);
  // The link opens the page and not the tools.
  assert.notEqual(value.split('.')[1], link.split('.').at(-1));
});

test('one address can’t use up everyone’s new projects', async () => {
  const meter = new Meter(context());
  for (let i = 0; i < perDay.share; i++) assert.ok(await meter.take(perDay.projects, perDay.share, 'a'));
  assert.equal(await meter.take(perDay.projects, perDay.share, 'a'), false);
  assert.equal(await meter.take(perDay.projects, perDay.share, 'b'), true);
});

test('a late check follows the new revision once and ignores duplicate replies from another tab', async () => {
  const { it, ctx, key } = await room();
  const client = page(true);
  ctx.pages.push(client);
  const pending = it.ask(key, { kind: 'check' });
  const first = client.sent.at(-1);
  const answer = (id, note) =>
    it.webSocketMessage(client, JSON.stringify({ type: 'answer', id, answer: { ok: true, notes: [note], extra: true } }));
  await it.update(key, 'Revised', {});
  await answer(first.id, 'old');
  const second = client.sent.at(-1);
  assert.notEqual(first.id, second.id);
  assert.equal(ctx.kv.get('head').checked, undefined);
  await answer(first.id, 'duplicate');
  await answer(second.id, 'new');
  assert.deepEqual(await pending, { ok: true, notes: ['new'] });
  assert.deepEqual(ctx.kv.get('head').checked, { revision: 2, ok: true, notes: ['new'] });
  assert.equal(ctx.kv.get('calls').count, 2);
});

test('two more edits leave a check pending for a later pass without looping', async () => {
  const { it, ctx, key } = await room();
  const client = page(true);
  ctx.pages.push(client);
  const result = it.ask(key, { kind: 'check' });
  for (const title of ['First', 'Second']) {
    const { id } = client.sent.at(-1);
    await it.update(key, title, {});
    await it.webSocketMessage(client, JSON.stringify({ type: 'answer', id, answer: { ok: true, notes: [] } }));
  }
  assert.match((await result).error, /still changing/);
  assert.equal(ctx.kv.get('head').checked, undefined);
  assert.equal(client.sent.filter((m) => m.type === 'ask').length, 2);
});

test('only the fields needed for the requested report or picture matter', async () => {
  const { it, ctx, key } = await room();
  const client = page(true);
  ctx.pages.push(client);
  const reply = async (kind, answer) => {
    const result = it.ask(key, { kind });
    await it.webSocketMessage(client, JSON.stringify({ type: 'answer', id: client.sent.at(-1).id, answer }));
    return result;
  };
  for (const value of [null, { picture: 'abc', text: '' }, { ok: 'no', notes: [] }, { ok: true, notes: [{}] }])
    assert.match((await reply('check', value)).error, /incomplete report/);
  assert.equal(ctx.kv.get('head').checked, undefined);
  assert.match((await reply('look', { ok: true, notes: [] })).error, /incomplete picture/);
  assert.deepEqual(await reply('look', { text: 'Hill', picture: 'jpg', other: 2 }), { text: 'Hill', picture: 'jpg' });
  assert.deepEqual(await reply('check', { error: 'Still drawing' }), { error: 'Still drawing' });
});

test('an existing draft keeps its latest file and older versions on the first new edit', async () => {
  const { it, ctx, key } = await room();
  ctx.kv.delete('edits');
  ctx.storage.sql.exec('CREATE TABLE files (name TEXT PRIMARY KEY, text TEXT NOT NULL, revision INTEGER NOT NULL)');
  ctx.storage.sql.exec('CREATE TABLE earlier (name TEXT NOT NULL, text TEXT NOT NULL, revision INTEGER NOT NULL)');
  const name = 'landscape.js';
  ctx.storage.sql.exec('INSERT INTO files VALUES (?, ?, ?)', name, land(3), 3);
  ctx.storage.sql.exec('INSERT INTO earlier VALUES (?, ?, ?)', name, land(2), 2);
  ctx.kv.set('head', { ...ctx.kv.get('head'), revision: 3, approved: 1, track: { revision: 1 } });
  await it.write(key, name, land(4), 'Adds a hill');
  assert.deepEqual(await it.file(key, name), { text: land(4), earlier: [3, 2] });
  assert.equal((await it.file(key, name, 2)).text, land(2));
});

test('history maintenance preserves the original 30-day expiry and closes connected and returning pages', async () => {
  const { it, ctx, key } = await room();
  const client = page(true);
  ctx.pages.push(client);
  await it.propose(key, {});
  await it.begin(key, 1);
  await it.write(key, 'landscape.js', land(1), 'A hill');
  const changed = ctx.kv.get('changed');
  assert.ok(Math.abs(ctx.kv.get('alarm') - changed - day) < 1000);
  await it.alarm();
  assert.equal(ctx.kv.get('alarm'), changed + keepDays * day);
  ctx.kv.set('changed', Date.now() - keepDays * day - 1);
  await it.alarm();
  assert.equal(client.closed, 4004);
  const later = page();
  await it.webSocketMessage(later, JSON.stringify({ type: 'hello', key: 'app' }));
  assert.equal(later.closed, 4004);
});

// ---- Ask AI in Build
const thing = (id = 'model') => ({
  id, name: 'Boxcar', model: 'montana/boxcar', kind: 'Wagons',
  parts: [{ id: 'body', label: 'Boards', color: '#7d2c24' }, { id: 'roof', label: 'Roof', color: '#333333' }],
});
const weathering = { Wagons: { stories: [{ name: 'Forgotten', about: 'Left in a siding' }], layers: ['Rust', 'Moss'] } };
async function bench(change = {}) {
  const ctx = context(),
    it = new Room(ctx),
    set = connector(it),
    rooms = { Room: { getByName: () => it }, Meter: { getByName: (name) => ({ take: async () => (assert.equal(name, 'bench'), true) }) } };
  const opened = await openBench(
    { env: { NEW: { limit: async () => set.answer } }, rooms, address: '1.2.3.4' },
    {
      bench: { scope: 'model', layout: 'Montana', things: [thing()], weathering, file: 'models/boxcar.js', ...change },
      files: { 'models/boxcar.js': "import { planks } from '../shared/wood.js';\nexport default () => {};", 'shared/wood.js': 'export const planks = 1;' },
    },
  );
  return { ctx, it, ...set, opened };
}
const json = (answer) => JSON.parse(text(answer));
test('the code from Ask AI works once, for half an hour, and turns into a key of its own', async () => {
  const { ctx, tools, opened } = await bench();
  assert.match(opened.handoff, /^bench-[a-z\d]{16}\.once-[\w-]{32}$/);
  // Nothing that is stored opens the room.
  const locks = JSON.stringify(ctx.kv.get('locks'));
  assert.ok(!locks.includes(opened.key) && !locks.includes(opened.handoff.split('.')[1]));
  assert.equal(Math.round((ctx.kv.get('alarm') - Date.now()) / day), benches.keepDays);
  const first = json(await tools.get_status({ project: opened.handoff }));
  assert.match(first.project, /^bench-[a-z\d]{16}\.[\w-]{40,}$/);
  assert.equal(first.models[0].id, 'model');
  assert.match(first.models[0].parts, /body “Boards” #7d2c24/);
  assert.match(first.next, /paint_models/);
  assert.match(first.next, /models\/boxcar\.js/);
  assert.deepEqual(first.files, ['models/boxcar.js', 'shared/wood.js']);
  assert.equal(ctx.kv.get('head').bench.joined, true);
  assert.match(text(await tools.get_status({ project: opened.handoff })), /already used/);
  assert.match(text(await tools.paint_models({ project: opened.handoff, about: 'x', changes: [{ ids: ['all'], age: 5 }] })), /not a project value|No project/);
  assert.match(json(await tools.get_status({ project: first.project, detail: 'models/boxcar.js' }))['models/boxcar.js'], /planks/);

  const late = await bench();
  const held = late.ctx.kv.get('locks');
  late.ctx.kv.set('locks', { ...held, handoff: { ...held.handoff, until: Date.now() - 1 } });
  assert.match(text(await late.tools.get_status({ project: late.opened.handoff })), /expired/);
});

test('paint arrives at the page as strokes, and only for what is there', async () => {
  const { it, ctx, tools, opened } = await bench();
  const { project } = json(await tools.get_status({ project: opened.handoff }));
  const owner = page();
  ctx.pages.push(owner);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: opened.key }));
  const paint = (...changes) => tools.paint_models({ project, about: 'Paints it red', changes });
  assert.match(text(await paint({ ids: ['model'], paints: [{ part: 'hull', color: '#ffffff' }] })), /no part “hull”.*Nothing was changed/);
  assert.match(text(await paint({ ids: ['model'], layers: { Snow: 4 } })), /“Rust”, “Moss”/);
  const before = ctx.kv.get('head').revision;
  assert.ok(!(await paint({ ids: ['model'], story: 'Forgotten', age: 60 }, { ids: ['model'], layers: { Rust: 80 } })).isError);
  const { draft } = owner.sent.at(-1);
  assert.equal(draft.latest, 'Paints it red');
  assert.deepEqual(draft.bench.strokes.map((s) => s.revision), [before + 1, before + 1]);

  // The owner moves a slider and keeps the result. The next question starts from there.
  const now = { ...thing(), layers: { Rust: 30 } };
  await it.webSocketMessage(owner, JSON.stringify({ type: 'bench', things: [now], settled: { revision: before + 1, as: 'kept on this one' } }));
  assert.equal(ctx.kv.get('head').revision, before + 1, 'looking is no change');
  const status = json(await tools.get_status({ project }));
  assert.match(status.models[0].weathering, /Rust 30/);
  assert.match(status.owner, /kept on this one/);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'bench', things: [{ id: '../x' }] }));
  assert.equal(owner.closed, 4000);
  const stranger = page();
  ctx.pages.push(stranger);
  await it.webSocketMessage(stranger, JSON.stringify({ type: 'bench', things: [] }));
  assert.equal(ctx.kv.get('head').bench.things.length, 1, 'only the owner’s page can say how it looks');
});

test('models from Build have no track and no landscape, and layouts take no paint', async () => {
  const { tools, opened } = await bench();
  const { project } = json(await tools.get_status({ project: opened.handoff }));
  const write = (file, code = land(1)) => tools.write_scenery({ project, about: 'Adds a bunk', file, code });
  assert.ok(!(await write('models/bunkhouse.js')).isError);
  assert.ok(!(await write('shared/wood.js')).isError);
  assert.match(text(await write('landscape.js')), /without a landscape/);
  assert.match(text(await tools.propose_track({ project, design: loop })), /has no track/);
  assert.match(text(await tools.start_scenery({ project, track: 1 })), /track/);
  assert.ok((await tools.start_scenery({ project, track: 1 })).isError);
  const other = connector((await room()).it);
  assert.match(text(await other.tools.paint_models({ project: 'test-room.tool', about: 'x', changes: [{ ids: ['all'], age: 5 }] })), /Ask AI/);
});

test('Ask AI takes only what belongs to a model', async () => {
  const send = (input) => openBench({ env: { NEW: { limit: async () => ({ success: true }) } }, rooms: {}, address: 'x' }, input);
  const good = { scope: 'model', layout: 'Montana', things: [thing()], weathering };
  await assert.rejects(send({}));
  await assert.rejects(send({ bench: { ...good, scope: 'world' } }));
  await assert.rejects(send({ bench: good, files: { 'landscape.js': 'x' } }));
  await assert.rejects(send({ bench: good, files: { '../models/x.js': 'x' } }));
  await assert.rejects(send({ bench: { ...good, file: 'models/gone.js' }, files: {} }));
  await assert.rejects(send({ bench: good, files: Object.fromEntries(Array.from({ length: 41 }, (_, i) => ['models/a' + i + '.js', 'x'])) }));
});
