import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { saveName } from '../src/project/draft.ts';
import { nameOf, pack, readLayout, unwrap } from '../src/project/transfer.ts';
import { isZip, unzip, zip } from '../src/project/zip.ts';
import { design } from '../src/track/design.ts';
import { newDraft } from '../src/project/draft.ts';

const bytes = async (blob) => new Uint8Array(await blob.arrayBuffer());
const files = { 'landscape.js': { text: 'export default (kit) => kit.ground({ height: () => 0 });', revision: 4 } };
function example(change = {}) {
  const { plan, places, crossings, findings } = design({
    title: 'A loop',
    tracks: [{ id: 'main', kind: 'loop', points: [[0, 0], [2000, 0], [2000, 1200], [0, 1200]] }],
  });
  const draft = Object.assign(newDraft('a-loop-1234', 'Zürich – 京都 / 1900'), {
    revision: 4,
    approved: 3,
    track: { revision: 3, plan, places, crossings, findings },
    files,
    sounds: { horn: { text: readFileSync('src/sound/media/whistle.mp3').toString('base64'), revision: 4 } },
  });
  return JSON.parse(JSON.stringify(Object.assign(draft, change)));
}
const pictures = { window: 'data:image/webp;base64,AAAA', table: 'data:image/png;base64,AAA=', top: 'data:image/webp;base64,AA==', revision: 4 };
const arrangement = JSON.stringify({ version: 2, train: [], scenery: [], variants: [] });
const baseline = JSON.stringify({ train: [], scenery: [{ id: 'made-1', model: 'cottage' }] });
const models = JSON.stringify({ added: ['kyoto/pagoda'], removed: ['made/barn'] });
const storage = (id) => ({ getItem: (key) => ({ [saveName(id)]: arrangement, [saveName(id) + '.base']: baseline, [saveName(id) + '.models']: models })[key] ?? null });

test('an exported layout comes back whole', async () => {
  const draft = example();
  const working = { track: 3, revision: 2, files };
  const zipped = await bytes(await pack({ id: draft.id, key: 'secret-key', sketch: 'data:image/jpeg;base64,AAAA', draft, pictures, working }, storage(draft.id)));
  assert.ok(isZip(zipped));
  const value = await unwrap(zipped);
  // The way into the owner's AI chat and their drawing are not for anybody else.
  assert.ok(!JSON.stringify(value).includes('secret-key') && !('sketch' in value));
  assert.deepEqual(JSON.parse(JSON.stringify(readLayout(value))), { draft, arrangement, baseline, models, pictures, working });
  // The file that was in the zip works without it, and so do files from before there was a zip.
  const plain = new TextEncoder().encode(JSON.stringify({ ...draft, arrangement }));
  assert.deepEqual(JSON.parse(JSON.stringify(readLayout(await unwrap(plain)))), { draft, arrangement });
});

test('scenery that works is not in the file twice', async () => {
  const draft = example();
  const value = await unwrap(await bytes(await pack({ id: draft.id, draft, working: { track: 3, revision: 4, files } })));
  assert.deepEqual(value, draft);
});

test('the name of a file keeps letters of any language and nothing else', () => {
  assert.equal(nameOf({ title: 'Zürich – 京都 / 1900' }), 'Zürich 京都 1900');
  assert.equal(nameOf({ title: '../..\\con:*?' }), 'con');
  assert.equal(nameOf({ title: '…' }), 'Layout');
});

test('other programs open the zip, and what they pack can be imported', { skip: process.platform === 'win32' }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'layout-'));
  try {
    // The command-line unzip of macOS can't write other letters. Finder can.
    const draft = example({ title: 'Canyon, 1900' }),
      name = nameOf(draft) + '.layout.json';
    writeFileSync(join(folder, 'a.zip'), await bytes(await pack({ id: draft.id, draft })));
    execFileSync('unzip', ['-q', 'a.zip', '-d', 'out'], { cwd: folder });
    assert.deepEqual(readdirSync(join(folder, 'out')), ['Canyon 1900.layout.json']);
    assert.deepEqual(JSON.parse(readFileSync(join(folder, 'out', name), 'utf8')), draft);
    // Packed again by hand, in a folder, with another file in front, compressed or not
    writeFileSync(join(folder, 'out', '.first'), 'x');
    for (const [file, level] of [['deflated.zip', '-9'], ['stored.zip', '-0']]) {
      execFileSync('zip', ['-q', '-r', level, file, 'out'], { cwd: folder });
      assert.deepEqual(await unwrap(new Uint8Array(readFileSync(join(folder, file)))), draft);
    }
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('a damaged or foreign file is refused with a reason', async () => {
  const good = await bytes(await pack({ id: 'a-loop-1234', draft: example() }));
  const changed = good.slice();
  changed[200] ^= 255;
  for (const bad of [changed, good.slice(0, -30), good.slice(0, 40)]) await assert.rejects(unwrap(bad), /damaged/);
  await assert.rejects(unwrap(await bytes(await zip('notes.txt', 'hello'))), /no layout in this zip/);
  await assert.rejects(unwrap(new TextEncoder().encode('hello')), /not a Layout Yard layout/);
  // A small file can't fill the memory, whether it admits its size or not.
  const large = await bytes(await zip('x.layout.json', ' '.repeat(3_000_000)));
  assert.ok(large.length < 5000);
  await assert.rejects(unzip(large, '.layout.json', 1_000_000), /damaged/);
  const lying = large.slice();
  const entry = large.length - 22 - 46 - 'x.layout.json'.length;
  new DataView(lying.buffer).setUint32(entry + 24, 1000, true);
  await assert.rejects(unzip(lying, '.layout.json', 1_000_000), /damaged/);
});

test('extras from a file can’t bring markup or an address', () => {
  const read = (extras) => readLayout({ ...example(), ...extras });
  for (const table of ['https://example.com/a.png', 'data:image/webp;base64,AA"onerror="x', 'data:image/svg+xml;base64,AAAA', undefined])
    assert.equal(read({ pictures: { ...pictures, table } }).pictures, undefined);
  assert.equal(read({ arrangement, baseline: JSON.stringify({ scenery: [{ id: '"><img>' }] }) }).baseline, undefined);
  assert.equal(read({ working: { track: 3, revision: 2, files: { '../x.js': { text: '' } } } }).working, undefined);
  assert.equal(read({ arrangement: { a: 1 }, baseline }).arrangement, undefined);
  assert.throws(() => readLayout(null), /not a Layout Yard layout/);
});
