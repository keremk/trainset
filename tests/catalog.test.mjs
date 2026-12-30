// One catalog has everything. Every layout has models of its own at hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { digests, models } from '../src/catalog/models.ts';
import { arrange, entryOf, facets, find, noFilter, options, typeOf, wordsMatch } from '../src/catalog/facets.ts';
import { brandOf, drafted, makers, membersOf, origins, ownerSets, setOf, setOrder } from '../src/catalog/sets.ts';
import { enlistOwners } from '../src/catalog/owners.ts';
import { LayoutModels, modelsName, readNote } from '../src/catalog/layout-models.ts';
import { stillName } from '../src/catalog/stills.ts';
import { readType, types } from '../src/catalog/types.ts';
import { products } from '../src/maerklin/products.ts';
import { builtIn, catalog, enlist, isEngine, isVehicle, modelIds } from '../src/railway/catalog.ts';
import { catalogChoices, choiceList, layoutChoices } from '../src/railway/choices.ts';
import { hasEngine, initialLayout, original, readSave, Workshop } from '../src/railway/layout.ts';
import { openingTrain, projects, setTitle, starters } from '../src/railway/projects.ts';
import { digest, sets } from '../tools/catalog.mjs';

const memory = (value) => ({ value, getItem: () => value, setItem(_, json) { this.value = value = json; } });
const shop = (id, saved) => {
  const { rules } = projects[id];
  return new Workshop(initialLayout([], openingTrain(projects[id])), memory(saved && JSON.stringify(saved)), undefined, rules);
};

test('the catalog of every layout has every model, with its own models first in each kind', () => {
  const all = catalogChoices().map((c) => c.id).sort();
  for (const id of Object.keys(starters)) {
    const list = choiceList(shop(id));
    assert.deepEqual(list.map((c) => c.id).sort(), all, id);
    for (const kind of ['Locomotives', 'Wagons', 'Buildings', 'People']) {
      const from = list.filter((c) => catalog[c.model].kind === kind).map((c) => setOf(c.model));
      const own = from.filter((set) => set === id).length;
      assert.ok(own, id + ' has no ' + kind);
      assert.ok(from.slice(0, own).every((set) => set === id), id + ' ' + kind);
      // A set is never split into two groups.
      const runs = from.filter((set, i) => set !== from[i - 1]);
      assert.equal(runs.length, new Set(runs).size, id + ' ' + kind);
    }
  }
});

test('every model belongs to a set with a name, and starts with a finished picture', () => {
  for (const id of modelIds) {
    const set = setOf(id);
    assert.ok(setOrder().includes(set), id);
    assert.notEqual(setTitle(set), 'Other layouts', id);
  }
  for (const choice of catalogChoices())
    for (const side of isVehicle(choice.model) ? [false, true] : [false])
      assert.ok(existsSync('src/catalog/pictures/' + stillName(choice, side) + '.webp'), 'Run pnpm catalog: no picture of ' + choice.id);
});

test('the table of models matches the model files', () => {
  assert.deepEqual(Object.keys(digests).sort(), sets().sort());
  for (const set of sets()) {
    assert.equal(digests[set], digest(set), `Run pnpm catalog ${set}: its model files have changed`);
    const names = readdirSync(`src/${set}/models`).map((name) => set + '/' + name.replace('.js', ''));
    assert.deepEqual(membersOf(set).sort(), names.sort());
    assert.ok(names.every((id) => id in models && !builtIn.has(id)));
  }
});

test('a save from before the shared catalog keeps its models', () => {
  const { rules } = projects.kyoto,
    now = initialLayout([{ ...original('kyoto/pagoda'), id: 'a', pose: { x: 1, y: 0, z: 2, yaw: 0 } }], openingTrain(projects.kyoto));
  const old = JSON.stringify(now).replaceAll('"kyoto/', '"made/');
  assert.ok(old.includes('"made/pagoda"'));
  assert.deepEqual(JSON.parse(readSave(old, rules)), now);
  assert.deepEqual(shop('kyoto', JSON.parse(old)).current.trains, now.trains);
  // An owner's own layout still calls its models this.
  assert.equal(readSave(old, { set: 'made' }), old);
});

test('a layout can use models of any other layout, and does without one that is gone', () => {
  const office = shop('falkenried');
  office.commit({ type: 'replace', id: office.current.trains[0].cars[0].id, item: original('montana/tenwheeler') });
  office.commit({ type: 'insert', train: 'train-1', at: 1, item: original('kyoto/n700-mid') });
  office.commit({ type: 'place', item: original('lapland/christmas-tree'), pose: { x: 5, y: 0, z: 5, yaw: 0 } });
  const again = shop('falkenried', office.current);
  assert.deepEqual(again.current, office.current);
  assert.ok(!again.warning);

  const saved = structuredClone(office.current);
  saved.trains[0].cars[1].model = 'my-old-layout/railcar';
  saved.scenery.at(-1).model = 'my-old-layout/barn';
  const rest = shop('falkenried', saved);
  assert.match(rest.warning, /left out/);
  assert.deepEqual(rest.current.trains[0].cars.map((c) => c.id), saved.trains[0].cars.filter((_, i) => i !== 1).map((c) => c.id));
  assert.ok(!rest.current.scenery.some((c) => c.model.startsWith('my-old-layout/')));
  saved.trains[0].cars[0].model = 'my-old-layout/engine';
  // Its cars wait for another engine.
  assert.ok(!hasEngine(shop('falkenried', saved).current.trains[0].cars));
});

test('the Märklin models follow products with a source', () => {
  assert.deepEqual(Object.keys(products).sort(), membersOf('maerklin').sort());
  assert.ok(makers.maerklin);
  for (const [id, { article, length, page, railway, era }] of Object.entries(products)) {
    assert.ok(isVehicle(id) && page.startsWith('https://www.maerklin.de/') && page.endsWith('/' + article), id);
    assert.ok(railway && era);
    // The length over buffers at full size
    assert.ok(Math.abs(catalog[id].length - length * 0.87) < 0.15, id + ' is ' + catalog[id].length + ' m long, not ' + length * 0.87);
  }
});

test('models of an owner’s layout join the catalog under its name', () => {
  enlist('my-valley/railcar', { ...models['kyoto/n700-mid'], name: 'Valley <b>railcar</b>' }, 'Made for My valley');
  ownerSets.set('my-valley', 'My valley');
  assert.equal(setTitle(setOf('my-valley/railcar')), 'My valley');
  assert.ok(!catalog['my-valley/railcar'].name.includes('<'));
  assert.ok(choiceList(shop('kyoto')).some((c) => c.id === 'my-valley/railcar'));
  assert.throws(() => enlist('my-valley/../x', models['kyoto/n700-mid']));
});

test('every model has a type of its kind', () => {
  for (const choice of catalogChoices().filter((c) => setOf(c.model) !== 'my-valley')) {
    const { kind } = catalog[choice.model];
    assert.ok(Object.hasOwn(types[kind], typeOf(choice)), choice.id + ' is a ' + typeOf(choice));
  }
  // Files of owners can say anything, or nothing.
  assert.equal(readType('Buildings', 'station'), 'station');
  assert.equal(readType('Buildings', 'steam'), 'other');
  assert.equal(readType('People', 'constructor'), 'other');
  assert.equal(readType('Locomotives', undefined, 'diesel'), 'diesel');
});

test('a layout has the models that were made for it, that it uses and that were added, each once', () => {
  const store = new Map();
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => void store.set(key, value) };
  const { rules } = projects.bernina,
    office = shop('bernina');
  const open = () => {
    const own = new LayoutModels(rules.key, 'bernina', storage);
    own.count(office.current);
    return own;
  };
  const own = open(),
    ids = () => layoutChoices(office, own).map((c) => c.id);
  assert.deepEqual(ids().sort(), membersOf('bernina').sort());
  assert.equal(store.size, 0, 'Looking at the models leaves nothing in the browser');

  const tree = { type: 'place', item: original('lapland/christmas-tree') };
  for (const x of [5, 9, 13]) office.commit({ ...tree, pose: { x, y: 0, z: 5, yaw: 0 } });
  own.count(office.current);
  own.keepUsed();
  assert.equal(ids().filter((id) => id === 'lapland/christmas-tree').length, 1);
  assert.equal(own.copies('lapland/christmas-tree'), 3);
  assert.equal(own.remove('lapland/christmas-tree'), false, 'What stands on the layout stays at hand');

  assert.ok(own.add('kyoto/pagoda', 'maerklin/br-218'));
  assert.ok(open().has('kyoto/pagoda') && open().has('maerklin/br-218'));
  assert.ok(own.remove('kyoto/pagoda'));
  // A model made for the layout can go, too, and come back from the catalog.
  assert.ok(own.remove('re460'));
  assert.ok(!open().has('kyoto/pagoda') && !open().has('re460') && open().has('maerklin/br-218'));
  own.add('re460');
  assert.ok(open().has('re460'));
  for (const { id } of office.current.scenery.filter((c) => c.model === 'lapland/christmas-tree')) office.commit({ type: 'remove', id });
  assert.ok(open().has('lapland/christmas-tree'), 'It stays when the last copy leaves the table');
  // Another layout has other models.
  assert.ok(!new LayoutModels(projects.kyoto.rules.key, 'kyoto', storage).has('maerklin/br-218'));
});

test('the page and Build call the models of an owner’s layout the same', () => {
  const store = new Map();
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => void store.set(key, value) };
  ownerSets.set('my-hill', 'My hill');
  const page = new LayoutModels('layoutyard.my-hill', 'my-hill', storage),
    build = new LayoutModels('layoutyard.my-hill', drafted, storage);
  assert.ok(page.has('my-hill/barn') && build.has(drafted + '/barn'));
  page.remove('my-hill/barn');
  build.read();
  assert.ok(!build.has(drafted + '/barn'));
  ownerSets.delete('my-hill');
});

test('a damaged note of the models is an empty one, and a full browser is told', () => {
  for (const text of [null, '', '{', '[]', '7', 'null', '{"added":7}']) assert.deepEqual(readNote(text), { added: [], removed: [] }, String(text));
  assert.deepEqual(readNote('{"added":["tank","kyoto/pagoda","tank",3,"<b>","a/b/c"]}').added, ['tank', 'kyoto/pagoda']);
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
  assert.equal(new LayoutModels('x', 'bernina', full).add('tank'), false);
  assert.equal(modelsName('x'), 'x.models');
});

test('models are found by words, and the index says how many each choice would leave', () => {
  const entries = catalogChoices().filter((c) => setOf(c.model) !== 'my-valley').map(entryOf);
  const look = (change) => ({ ...noFilter(), ...change });
  const ids = (change) => find(entries, look(change)).map((e) => e.id);
  assert.equal(ids({}).length, entries.length);
  assert.ok(ids({ text: 'märklin 36218' }).includes('maerklin/br-218'));
  assert.ok(ids({ text: 'marklin' }).includes('maerklin/br-218'), 'It can be typed without the umlaut');
  assert.ok(ids({ text: 'PAGODA kyoto' }).includes('kyoto/pagoda'));
  assert.deepEqual(ids({ text: 'pagoda montana' }), []);
  // A word is found by its start, and by another name for the same thing.
  assert.ok(ids({ text: 'steam eng', kind: 'Locomotives' }).length > 3);
  assert.ok(ids({ text: 'freight car' }).includes('timber'));
  assert.ok(!ids({ text: 'car' }).some((id) => catalog[id]?.kind === 'People'), 'Nobody who carries something is a car');
  assert.ok(wordsMatch({ ...original('kyoto/pagoda'), id: 'kyoto/pagoda', name: 'Pagoda' }, 'temple'));

  // Two choices narrow each other.
  assert.ok(ids({ kind: 'Buildings', set: 'kyoto' }).every((id) => id.startsWith('kyoto/')));
  for (const facet of facets.filter((f) => f !== 'kind'))
    for (const { value, count } of options(entries, look({ kind: 'Wagons' }), facet))
      assert.equal(ids({ kind: 'Wagons', [facet]: value }).length, count, facet + ' ' + value);
  assert.equal(options(entries, look({ kind: 'People' }), 'kind').reduce((sum, { count }) => sum + count, 0), entries.length);

  // Every model is in one group, and what has the word in its name comes first.
  for (const kind of ['', 'Locomotives', 'People']) {
    const found = find(entries, look({ kind })),
      groups = arrange(found);
    assert.deepEqual(groups.flatMap((g) => g.entries.map((e) => e.id)).sort(), found.map((e) => e.id).sort());
    assert.equal(new Set(groups.map((g) => g.key)).size, groups.length);
  }
});

test('every starter has a country, and every maker is a brand of its own', () => {
  for (const id of Object.keys(starters)) {
    assert.ok(origins[id].country, id);
    assert.equal(brandOf(id), brandOf('falkenried'));
  }
  assert.equal(new Set([brandOf('falkenried'), brandOf('maerklin'), brandOf('my-valley'), brandOf(drafted)]).size, 3);
});

test('a later sound edit does not make another layout lose its painted borrowed wagon at startup', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  const id = 'wagon-maker';
  const info = { kind: 'wagon', color: 0x112233, name: 'Covered wagon' };
  const draft = {
    id, title: 'The yard', revision: 5, approved: 1, track: { revision: 1 },
    files: { 'models/wagon.js': { revision: 2, text: '' }, 'models/changed.js': { revision: 5, text: '' } },
  };
  const models = { revision: 4, facts: { wagon: info, removed: info, changed: info } };
  const kept = { id, draft, models, saved: 1 };
  try {
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
      open() {
        const request = { result: {
          close() {},
          transaction() {
            const tx = { objectStore: () => ({ getAll: () => ({ result: [kept] }) }) };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          },
        } };
        queueMicrotask(() => request.onsuccess());
        return request;
      },
    } });
    // The catalog measures models in the background only after Workshop reads the arrangement.
    await enlistOwners('another-yard');
    assert.ok(Object.hasOwn(catalog, 'wagon-maker/wagon'));
    assert.ok(!Object.hasOwn(catalog, 'wagon-maker/removed'));
    assert.ok(!Object.hasOwn(catalog, 'wagon-maker/changed'));
    const layout = initialLayout([], ['engine', 'wagon-maker/wagon']);
    layout.trains[0].cars[1].color = 0x556677;
    const office = shop('falkenried', layout);
    assert.equal(office.warning, '');
    assert.equal(office.current.trains[0].cars[1].color, 0x556677);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'indexedDB', descriptor);
    else delete globalThis.indexedDB;
  }
});
