// The connector's own rules, with stand-ins for Cloudflare: keys before work, daily limits, and
// strangers who can't disturb an owner. The complete path is in tools/connector-check.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

registerHooks({
  resolve: (name, context, next) =>
    name === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx) { this.ctx = ctx; } }', shortCircuit: true }
      : next(name, context),
  load(url, context, next) {
    const file = url.split('?')[0];
    if (!/\.(md|js)$/.test(file) || (file.endsWith('.js') && !url.includes('?raw'))) return next(url, context);
    return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(readFileSync(fileURLToPath(file), 'utf8')) };
  },
});
globalThis.WebSocketPair = class {
  0 = {};
  1 = page();
};
globalThis.WebSocketRequestResponsePair = class {};
crypto.subtle.timingSafeEqual ??= (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const { register } = await import('../connector/tools.ts');
const { Room, digest } = await import('../connector/room.ts');
const { Meter } = await import('../connector/meter.ts');
const { perDay, perMinute, sockets, strangers } = await import('../connector/limits.ts');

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
    pages = [];
  return {
    pages,
    kv,
    storage: {
      kv: { get: (k) => structuredClone(kv.get(k)), put: (k, v) => kv.set(k, structuredClone(v)) },
      sql: { exec: () => ({ toArray: () => [], one: () => ({ count: 0, size: 0 }) }) },
      setAlarm: async () => {},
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
    tools = {};
  const answer = { success: true };
  register(
    { registerTool: (name, _, run) => (tools[name] = run), server: { getClientVersion: () => undefined } },
    {
      env: { CALLS: { limit: async ({ key }) => (asked.push(key), answer) }, NEW: { limit: async () => answer } },
      rooms: { Room: { getByName: () => it }, Meter: { getByName: () => ({ take: async () => true }) } },
      site: 'https://layoutyard.com',
      address: '1.2.3.4',
      agent: '',
    },
  );
  return { tools, asked, answer };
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
  await tools.propose_track({ project: 'test-room.tool', design: loop, trial: true });
  assert.ok(ctx.kv.get('calls').steps > 1000);
  await it.charge(key, perDay.steps);
  assert.match(text(await tools.propose_track({ project: 'test-room.tool', design: loop, trial: true })), /tomorrow/);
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

test('only the owner’s page can approve a track', async () => {
  const { it, ctx, key } = await room(),
    { tools } = connector(it);
  await tools.propose_track({ project: 'test-room.tool', design: loop });
  const [tool, silent, owner] = [page(), page(), page()];
  ctx.pages.push(tool, silent, owner);
  await it.webSocketMessage(tool, JSON.stringify({ type: 'hello', key: 'tool' }));
  assert.equal(tool.closed, 4001);
  await it.webSocketMessage(silent, JSON.stringify({ type: 'approve', track: 1 }));
  assert.equal((await it.read(key)).draft.approved, undefined);
  assert.match(text(await tools.write_scenery({ project: 'test-room.tool', file: 'landscape.js', code: 'export default () => {}' })), /not approved/);
  await it.webSocketMessage(owner, JSON.stringify({ type: 'hello', key: 'app' }));
  await it.webSocketMessage(owner, JSON.stringify({ type: 'approve', track: 1 }));
  assert.equal((await it.read(key)).draft.approved, 1);
});

test('one address can’t use up everyone’s new projects', async () => {
  const meter = new Meter(context());
  for (let i = 0; i < perDay.share; i++) assert.ok(await meter.take(perDay.projects, perDay.share, 'a'));
  assert.equal(await meter.take(perDay.projects, perDay.share, 'a'), false);
  assert.equal(await meter.take(perDay.projects, perDay.share, 'b'), true);
});
