import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LayoutModels } from '../src/catalog/layout-models.ts';
import { merge } from '../src/made/reconcile.ts';
import { openingLayout, open } from '../src/railway/projects.ts';
import { vehicles, Workshop } from '../src/railway/layout.ts';
import { compose, limits, newDraft, saveName } from '../src/project/draft.ts';
import { importLayout, nameOf, pack, readLayout, unwrap } from '../src/project/transfer.ts';
import { isZip, unzip, zip } from '../src/project/zip.ts';
import { design } from '../src/track/design.ts';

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
const webp = 'data:image/webp;base64,' + readFileSync('src/start/media/lapland-turn-00.webp').toString('base64');
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const pictures = { window: webp, table: png, top: webp, revision: 4 };
const arrangement = JSON.stringify({ version: 2, train: vehicles(['engine']), scenery: [], variants: [] });
const baseline = JSON.stringify({ train: vehicles(['engine']), scenery: [{ id: 'made-1', model: 'cottage' }] });
const models = JSON.stringify({ added: ['kyoto/pagoda'], removed: ['made/barn'] });
const storage = (id) => ({ getItem: (key) => ({ [saveName(id)]: arrangement, [saveName(id) + '.base']: baseline, [saveName(id) + '.models']: models })[key] ?? null });

// The first ZIP exporter (b921bef) saved just one train and kept paint in the arrangement.
// Use its actual file so a change to both our writer and reader can't mask a regression.
test('a zip from the first exporter restores the edited train and its saved paint', async () => {
  const zip = new Uint8Array(readFileSync('tests/fixtures/harbour-branch.zip'));
  const { draft, arrangement, baseline, models } = readLayout(await unwrap(zip));
  const project = open(compose(draft));
  const workshop = new Workshop(openingLayout(project), { getItem: () => arrangement }, undefined, project.rules);
  assert.equal(workshop.warning, '');
  assert.deepEqual(workshop.current.trains[0].cars.map((c) => c.model), ['engine', 'van']);
  assert.deepEqual(JSON.parse(baseline).train.map((c) => c.model), ['engine', 'tank']);
  assert.equal(JSON.parse(models).paint[0].name, 'Dairy');
});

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
    writeFileSync(join(folder, 'out', '._' + name), 'Mac metadata');
    for (const [file, level] of [['deflated.zip', '-9'], ['stored.zip', '-0']]) {
      execFileSync('zip', ['-q', '-r', level, file, 'out'], { cwd: folder });
      assert.deepEqual(await unwrap(new Uint8Array(readFileSync(join(folder, file)))), draft);
    }
    writeFileSync(join(folder, 'out', 'second.layout.json'), '{}');
    execFileSync('zip', ['-q', '-r', 'several.zip', 'out'], { cwd: folder });
    await assert.rejects(unwrap(new Uint8Array(readFileSync(join(folder, 'several.zip')))), /choose the layout/);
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
  new DataView(lying.buffer).setUint32(22, 1000, true);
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

test('zip headers must agree, including in archives with comments and streaming writers', async () => {
  const data = await bytes(await zip('a.layout.json', '{}'));
  const directory = new DataView(data.buffer).getUint32(data.length - 6, true);
  for (const offset of [0, 8, 14, 18, 22, 30, directory + 46]) {
    const changed = data.slice();
    changed[offset] ^= 1;
    await assert.rejects(unzip(changed, '.layout.json', 100), /damaged|format/);
  }
  for (const offset of [8, 6]) {
    const changed = data.slice();
    changed[offset] |= 1;
    changed[directory + offset + 2] |= 1;
    await assert.rejects(unwrap(changed), /Unzip it/);
  }
  // With the data descriptor bit, CRC and sizes are given after the compressed bytes.
  const comment = new TextEncoder().encode('Packed for a friend');
  const streamed = new Uint8Array([...data.slice(0, directory), ...data.slice(14, 26), ...data.slice(directory), ...comment]);
  const view = new DataView(streamed.buffer);
  streamed[6] |= 8;
  streamed[directory + 12 + 8] |= 8;
  streamed.fill(0, 14, 26);
  view.setUint32(data.length + 12 - 6, directory + 12, true);
  view.setUint16(data.length + 12 - 2, comment.length, true);
  assert.deepEqual(await unwrap(streamed), {});
  const signed = new Uint8Array([...streamed.slice(0, directory), 0x50, 0x4b, 7, 8, ...streamed.slice(directory)]);
  new DataView(signed.buffer).setUint32(data.length + 16 - 6, directory + 16, true);
  assert.deepEqual(await unwrap(signed), {});
  streamed[directory] ^= 1;
  await assert.rejects(unwrap(streamed), /damaged/);
});

test('older scenery is kept only for the same approved track', async () => {
  const draft = example();
  for (const [track, revision, approved] of [[1, 2, 3], [3, 2, undefined], [3, 4, 3], [3, 5, 3]]) {
    const working = { track, revision, files };
    assert.equal(readLayout({ ...draft, approved, working }).working, undefined);
    const file = await unwrap(await bytes(await pack({ id: draft.id, draft: { ...draft, approved }, working })));
    assert.equal(file.working, undefined);
  }
});

test('current and backup scenery use the same file limits, and a bad backup is optional', () => {
  const draft = example();
  for (const bad of [null, { 'landscape.js': { text: 'x'.repeat(limits.total + 1) } }]) {
    assert.throws(() => readLayout({ ...draft, files: bad }), /scenery/);
    const restored = readLayout({ ...draft, working: { track: 3, revision: 2, files: bad } });
    assert.equal(restored.working, undefined);
    assert.deepEqual(restored.draft.files, draft.files);
    assert.deepEqual(restored.draft.sounds, draft.sounds);
  }
});

test('missing or unreadable extras do not cost a player the rest of the layout', () => {
  const draft = example();
  const invalid = JSON.stringify({ train: vehicles(['engine']), scenery: [{ id: ['made-1'], model: 'cottage' }] });
  for (const bad of [invalid, '[1]', 'not JSON', '{"version":3,"trains":[{}],"scenery":[]}']) {
    assert.equal(readLayout({ ...draft, arrangement: bad, baseline }).arrangement, undefined);
    const read = readLayout({ ...draft, arrangement, baseline: bad });
    assert.equal(read.baseline, undefined);
    assert.equal(read.arrangement, arrangement);
  }
  const header = Buffer.from(png.split(',')[1], 'base64');
  header.writeUInt32BE(50000, 16);
  for (const changes of [{ revision: 5 }, { window: [webp] }, { table: 'data:image/webp;base64,AAAA' },
    { top: 'data:image/png;base64,' + header.toString('base64') }]) {
    const read = readLayout({ ...draft, pictures: { ...pictures, ...changes }, arrangement });
    assert.equal(read.pictures, undefined);
    assert.equal(read.arrangement, arrangement);
  }
  const older = JSON.stringify({ train: vehicles(['engine']), scenery: [] });
  assert.equal(readLayout({ ...draft, arrangement: older }).arrangement, older);
});

test('a failed import rolls back only its own saves, even when the last write fails', async () => {
  const before = new Map([['layoutyard.project.already-here', 'keep me']]);
  const previous = ['indexedDB', 'localStorage'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  const file = new File([JSON.stringify({ ...example(), baseline, arrangement, models })], 'old.layout.json');
  try {
    for (const fail of [1, 2, 3, 4]) {
      const entries = new Map(before);
      let writes = 0;
      const write = () => {
        if (++writes === fail) throw Error('Storage full');
      };
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        setItem(key, value) { write(); entries.set(key, value); },
        removeItem(key) { entries.delete(key); },
      } });
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open: write } });
      await assert.rejects(importLayout(file), /save the layout.*unchanged/);
      assert.equal(writes, fail);
      assert.deepEqual(entries, before);
    }
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('the first exporter’s train and saved finishes survive changes to the paint options', async () => {
  const value = await unwrap(new Uint8Array(readFileSync('tests/fixtures/harbour-branch.zip')));
  const old = JSON.parse(value.arrangement);
  const layered = {
    color: 0x983412, patina: 'Rust', weather: 53,
    paints: { body: { sheen: 'Satin', layers: [{ rust: 0.1 }] } },
    effects: [{ type: 'dust', amount: 0.2 }, { type: 'rain', amount: 0.4 }],
  };
  Object.assign(old.train[1], layered);
  Object.assign(old.variants[0], layered, { style: 'retired-1' });
  const result = readLayout({ ...value, arrangement: JSON.stringify(old) });
  const project = open(compose(result.draft));
  const base = openingLayout(project);
  const workshop = new Workshop(base, { getItem: () => result.arrangement }, undefined, project.rules);
  assert.equal(workshop.warning, '');
  const wagon = workshop.current.trains[0].cars[1];
  assert.equal(wagon.model, 'van');
  assert.equal(wagon.patina, 'Rust');
  assert.equal(wagon.weather, 53);
  assert.deepEqual(wagon.paints, { body: { sheen: 'Satin' } });
  const shelf = new LayoutModels('key', 'yard', { getItem: () => result.models });
  const [finish] = shelf.paintFor(base);
  assert.equal(finish.name, 'Dairy');
  assert.equal(finish.color, layered.color);
  assert.equal(finish.style, undefined);
  assert.equal(finish.effects, undefined);
  assert.deepEqual(finish.paints, wagon.paints);
  // A new landscape should not send this wagon away because of a finish it cannot draw.
  const before = { ...base, trains: [{ id: 'train-1', cars: JSON.parse(result.baseline).train }] };
  const saved = { version: 3, trains: [{ id: 'train-1', cars: old.train }], scenery: [] };
  const merged = merge(saved, before, base, () => true, () => undefined, project.rules);
  assert.deepEqual(merged.trains[0].cars[1], old.train[1]);
  const storage = { getItem: (key) => key.endsWith('.models') ? result.models : key === project.save ? JSON.stringify(merged) : null };
  const file = await pack({ id: result.draft.id, draft: result.draft }, storage);
  const back = readLayout(await unwrap(await bytes(file)));
  assert.deepEqual(JSON.parse(back.arrangement).trains[0].cars[1], old.train[1]);
  assert.deepEqual(JSON.parse(back.models).paint[0], old.variants[0]);
});
