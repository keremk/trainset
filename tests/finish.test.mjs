import test from 'node:test';
import assert from 'node:assert/strict';
import { builtIn, catalog, modelIds } from '../src/railway/catalog.ts';
import { catalogChoices, catalogKey, modelName } from '../src/railway/choices.ts';
import { figures } from '../src/railway/figures.ts';
import {
  coats,
  coatsFor,
  coatsOf,
  paintColor,
  partsFor,
  repaint,
  sameFinish,
  treatments,
  validPaint,
  weathered,
} from '../src/railway/finish.ts';
import { ageAll, layered, layersAt, ownLayers, sameLife, storiesFor, tell } from '../src/railway/stories.ts';
import { presetsFor } from '../src/railway/presets.ts';
import { allCars, copyItem, initialLayout, original, readTrains, startingTable, Workshop } from '../src/railway/layout.ts';
import { projects } from '../src/railway/projects.ts';
import { Creations } from '../src/catalog/creations.ts';

const here = { set: 'falkenried', home: 'falkenried' };

function memory() {
  let data;
  return {
    getItem: () => data,
    setItem: (_, json) => {
      data = json;
    },
  };
}
const pose = { x: 5, y: 1, z: 25, yaw: 0.52 };

test('the platform and winter figures are reusable from the catalog, even after the last one is removed', () => {
  const models = catalogChoices();
  assert.equal(new Set(models.map((m) => m.id)).size, models.length);
  const people = models.filter((c) => catalog[c.model].kind === 'People' && builtIn.has(c.model));
  const single = ['skier', 'skiGuest', 'cyclist', 'sheep', 'grazingSheep', 'lamb'];
  assert.equal(people.filter((c) => !single.includes(c.model)).length, Object.keys(figures).length);
  for (const id of single) assert.equal(people.filter((c) => c.model === id).length, 1);
  const platform = Object.entries(figures).map(([id, f]) => ({
    ...original(f.model),
    id,
    style: id,
    pose,
    color: f.coat,
  }));
  for (const entry of people) {
    const storage = memory(),
      base = initialLayout(platform),
      app = new Workshop(base, storage);
    for (const placed of platform) app.commit({ type: 'remove', id: placed.id });
    app.commit({ type: 'place', item: entry, pose });
    const placed = new Workshop(base, storage).current.scenery.at(-1);
    assert.equal(catalogKey(placed), entry.id);
    assert.equal(modelName(placed), entry.name);
    assert.equal(placed.color, partsFor(entry)[0].color);
    const part = partsFor(entry)[2],
      custom = repaint(placed, part, { color: 0x328055, sheen: 'Satin' });
    app.commit({ type: 'finish', id: placed.id, item: custom });
    app.commit({ type: 'place', item: app.current.scenery.at(-1), pose: { ...pose, x: 7 } });
    app.commit({ type: 'remove', id: placed.id });
    const reloaded = new Workshop(base, storage).current.scenery.at(-1);
    assert.deepEqual(reloaded.paints[part.id], { color: 0x328055, sheen: 'Satin' });
    assert.equal(catalogKey(reloaded), entry.id);
    assert.equal(reloaded.pose.x, 7);
    assert.ok(catalogChoices().some((m) => m.id === entry.id));
  }
});

test('factory reset and repainting in a different order do not trigger discarded edits', () => {
  const item = original('tank');
  assert.ok(sameFinish(item, copyItem(item)));
  const a = { ...item, paints: { trim: { color: 0xab00, sheen: 'Satin' }, gear: { color: 0 } } };
  const b = { ...item, paints: { gear: { color: 0 }, trim: { sheen: 'Satin', color: 0xab00 } } };
  assert.ok(sameFinish(a, b));
  assert.ok(!sameFinish(a, item));
  assert.ok(!sameFinish(a, { ...b, weather: 12 }));
  assert.ok(!sameFinish(a, { ...b, paints: { ...b.paints, gear: { color: 1 } } }));
});

test('every mask maps a source color to at most one editable region', () => {
  const models = modelIds.map(original);
  for (const [style, person] of Object.entries(figures)) {
    const item = { ...original(person.model), color: person.coat, style };
    const parts = partsFor(item);
    assert.deepEqual(
      parts.map((p) => p.color),
      [person.coat, person.trousers, person.hat, person.skin],
    );
    assert.equal(parts[1].label, person.skirt ? 'Skirt' : 'Trousers');
    models.push(item);
  }
  for (const model of models) {
    const parts = partsFor(model);
    assert.equal(parts[0].id, 'body');
    // A model that comes as a file names its own parts, up to three besides the main color.
    assert.ok(parts.length >= (builtIn.has(model.model) ? 3 : 1) && parts.length <= 4);
    assert.equal(new Set(parts.map((p) => p.id)).size, parts.length);
    const colors = parts.flatMap((p) => p.sources);
    if (builtIn.has(model.model)) assert.equal(new Set(colors).size, colors.length, model.style ?? model.model);
    assert.ok(treatments(model.model).length >= 2);
  }
});

test('each override is independent and factory colors and sheen remove it cleanly', () => {
  const house = original('house'),
    [walls, roof, , shutters] = partsFor(house);
  const ochre = repaint(house, walls, { color: 0xc4913a, sheen: 'Matte' });
  assert.equal(ochre.color, 0xc4913a);
  assert.deepEqual(ochre.paints, { body: { sheen: 'Matte' } });
  assert.equal(validPaint(ochre), true);
  const blue = repaint(house, roof, { color: 0x1234, sheen: 'Satin' });
  const red = repaint(blue, shutters, { color: 0xa04432 });
  const black = repaint(red, walls, { color: 0 });
  assert.equal(paintColor(black, walls), 0);
  assert.equal(paintColor(black, roof), 0x1234);
  assert.equal(paintColor(black, shutters), 0xa04432);
  assert.deepEqual(blue.paints, { roof: { color: 0x1234, sheen: 'Satin' } });
  assert.deepEqual(house, original('house'));
  const satin = repaint(blue, roof, { color: roof.color });
  assert.deepEqual(satin.paints, { roof: { sheen: 'Satin' } });
  assert.deepEqual(repaint(satin, roof, { sheen: undefined }), house);
});

test('a saved variant, two wagons and the original have independent finishes after undo, redo and reload', () => {
  const storage = memory(),
    base = initialLayout(),
    app = new Workshop(base, storage);
  const item = {
    ...original('tank'),
    number: '51 116',
    paints: { body: { sheen: 'Gloss' }, trim: { color: 0xf9eac5, sheen: 'Satin' } },
    patina: 'Rust',
    weather: 37,
  };
  const shelf = new Creations(memory());
  shelf.save(item, 'Private owner', here);
  const [variant] = shelf.list(here);
  app.commit({ type: 'insert', train: 'train-1', at: 2, item: variant });
  const id = app.current.trains[0].cars[2].id;
  item.paints.trim.color = 0;
  assert.equal(app.current.trains[0].cars[2].paints.trim.color, 0xf9eac5);
  assert.notEqual(app.current.trains[0].cars[2].paints.trim, variant.paints.trim);
  app.commit({ type: 'finish', id, item });
  app.undo();
  assert.equal(app.current.trains[0].cars[2].paints.trim.color, 0xf9eac5);
  app.redo();
  const next = new Workshop(base, storage);
  assert.equal(next.warning, '');
  assert.deepEqual(copyItem(next.current.trains[0].cars[2]), item);
  assert.equal(shelf.list(here)[0].paints.trim.color, 0xf9eac5);
  assert.deepEqual(next.current.trains[0].cars[1], base.trains[0].cars[1]);
  app.commit({
    type: 'replace',
    id: 'car-1',
    item: presetsFor(original('electric'), partsFor(original('electric')))[2].item,
  });
  assert.equal(app.current.trains[0].cars[0].wear.story, 'Dirt road');
  assert.equal(app.current.trains[0].cars[0].paints.body.sheen, 'Matte');
});

test('changing or resetting paint retains a starter pose and style and leaves its duplicate unchanged', () => {
  const starter = {
    ...original('passenger'),
    id: 'person-3',
    style: 'person-3',
    pose,
    color: figures['person-3'].coat,
  };
  const base = initialLayout([starter]),
    storage = memory(),
    app = new Workshop(base, storage);
  const style = {
    ...starter,
    paints: { trousers: { color: 0x13474b }, skin: { color: 0x804d35 } },
    patina: 'Fading',
    weather: 22,
  };
  app.commit({ type: 'finish', id: starter.id, item: style });
  app.commit({ type: 'place', item: app.current.scenery[0], pose: { ...pose, x: 7 } });
  app.commit({ type: 'finish', id: starter.id, item: starter });
  const [reset, duplicate] = new Workshop(base, storage).current.scenery;
  assert.deepEqual(reset, starter);
  assert.equal(duplicate.style, starter.style);
  assert.deepEqual(duplicate.paints, style.paints);
  assert.equal(duplicate.patina, 'Fading');
  assert.equal(duplicate.pose.x, 7);
  assert.equal(partsFor(duplicate)[1].label, 'Skirt');
});

test('presets keep identifying details and produce ordinary, validated, independently editable items', () => {
  for (const id of modelIds) {
    const person = catalog[id].kind === 'People';
    const skin = person && partsFor(original(id)).some((p) => p.id === 'skin');
    const item = skin ? { ...original(id), paints: { skin: { color: 0x9f6b4a } } } : original(id);
    if (item.number) item.number = '01 456';
    const before = structuredClone(item),
      parts = partsFor(item);
    const list = presetsFor(item, parts);
    assert.equal(new Set(list.map((p) => p.name)).size, 3);
    for (const preset of list) {
      assert.ok(validPaint(preset.item), id + ' / ' + preset.name);
      assert.equal(preset.item.number, before.number);
      if (skin) assert.deepEqual(preset.item.paints.skin, before.paints.skin);
      assert.equal(preset.item.weather, 0);
      assert.deepEqual(item, before);
    }
  }
});

test('unusable saved paint is ignored independently, without weakening checks for new edits', () => {
  const base = initialLayout(),
    storage = memory();
  base.trains[0].cars[1].weather = 46;
  storage.setItem('', JSON.stringify(base));
  assert.deepEqual(new Workshop(base, storage).current, base);
  for (const change of [
    { number: 'Longer than twelve' },
    { color: -1 },
    { paints: [] },
    { paints: null },
    { patina: 'Moss' },
    { paints: { hat: { color: 0x53453a } } },
    { paints: { trim: { color: 0x1000000 } } },
    { paints: { body: { sheen: 'Silk' } } },
    { paints: { trim: { color: -1 } } },
    { paints: { trim: { extra: 'field' } } },
    { paints: { body: { color: 1 } } },
  ]) {
    const save = structuredClone(base);
    Object.assign(save.trains[0].cars[1], change);
    const raw = JSON.stringify(save);
    storage.setItem('', raw);
    const app = new Workshop(base, storage);
    assert.equal(app.warning, '');
    assert.equal(storage.getItem(), raw, 'Opening a save must not rewrite it');
    const wagon = app.current.trains[0].cars[1];
    assert.ok(validPaint(wagon));
    if (change.number) assert.equal(wagon.number, change.number.slice(0, 12));
    if (change.color) assert.equal(wagon.color, original(wagon.model).color);
    assert.equal(wagon.weather, change.patina ? 0 : 46);
    assert.throws(() => app.commit({ type: 'finish', id: wagon.id, item: save.trains[0].cars[1] }));
    app.commit({ type: 'remove', id: 'car-3' });
    assert.deepEqual(JSON.parse(storage.getItem()).trains[0].cars[1], save.trains[0].cars[1]);
  }
  assert.equal(validPaint({ ...original('master'), paints: { skin: { sheen: 'Gloss' } } }), false);
});

test('unfamiliar weather and paint layers survive unrelated edits, undo and reload', () => {
  const base = initialLayout(), storage = memory(), saved = structuredClone(base);
  const wagon = saved.trains[0].cars[1];
  Object.assign(wagon, {
    color: 0x3271ab, number: 'Old 53', patina: 'Layered rust', weather: 60,
    paints: {
      trim: { color: 0x991133, sheen: 'Satin', layers: [{ rust: 25 }, { dust: 5 }] },
      body: { sheen: 'Pearl' }, newRegion: { color: 0x112233 },
    },
  });
  const raw = JSON.stringify(saved);
  storage.setItem('', raw);
  const app = new Workshop(base, storage);
  assert.equal(app.warning, '');
  const shown = app.current.trains[0].cars[1];
  assert.equal(shown.color, wagon.color);
  assert.equal(shown.number, wagon.number);
  assert.equal(shown.patina, undefined);
  assert.equal(shown.weather, 0);
  assert.deepEqual(shown.paints, { trim: { color: 0x991133, sheen: 'Satin' } });
  assert.equal(storage.getItem(), raw);
  const rules = projects.falkenried.rules;
  assert.equal(readTrains(raw, base, rules)[0].cars[1].number, wagon.number);
  assert.equal(startingTable(saved, rules).trains[0].cars[1].number, wagon.number);
  app.commit({ type: 'turn', id: wagon.id });
  assert.deepEqual(JSON.parse(storage.getItem()).trains[0].cars[1], { ...wagon, turned: true });
  const reopened = new Workshop(base, storage);
  reopened.commit({ type: 'finish', id: wagon.id, item: { ...original('tank'), weather: 32, patina: 'Rust' } });
  assert.equal(JSON.parse(storage.getItem()).trains[0].cars[1].patina, 'Rust');
  reopened.undo();
  assert.deepEqual(JSON.parse(storage.getItem()).trains[0].cars[1], { ...wagon, turned: true });
  reopened.redo();
  assert.equal(new Workshop(base, storage).current.trains[0].cars[1].weather, 32);
});

test('scenery and My creations keep supported paint when individual options change', () => {
  const base = initialLayout([{ ...original('house'), id: 'house-1', pose }]);
  const storage = memory(), saved = structuredClone(base);
  const house = saved.scenery[0];
  Object.assign(house, {
    weather: 37, patina: 'Moss',
    paints: { roof: { color: 0x4f619b, sheen: 'Pearl' }, trim: { sheen: 'Gloss', color: -1 } },
  });
  storage.setItem('', JSON.stringify(saved));
  const app = new Workshop(base, storage);
  assert.equal(app.warning, '');
  const expected = { roof: { color: 0x4f619b }, trim: { sheen: 'Gloss' } };
  assert.deepEqual(app.current.scenery[0].paints, expected);
  assert.equal(app.current.scenery[0].weather, 37);
  assert.equal(app.current.scenery[0].patina, 'Moss');
  app.commit({ type: 'relocate', id: house.id, pose: { ...pose, x: 8 } });
  assert.deepEqual(JSON.parse(storage.getItem()).scenery[0], { ...house, pose: { ...pose, x: 8 } });
  const shelf = new Creations(memory());
  shelf.save(house, 'Blue roof', here);
  assert.deepEqual(shelf.list(here)[0].paints, expected);
});

test('every story grows with its age, and never uses a layer that the model cannot show', () => {
  for (const id of modelIds) {
    const known = coatsFor(id);
    assert.deepEqual(known, coats.filter((name) => known.includes(name)), 'Layers are named in the order in which they lie');
    for (const effect of treatments(id)) assert.ok(known.includes(effect), id + ' has lost ' + effect);
    for (const story of storiesFor(id)) {
      let before = {};
      for (let age = 0; age <= 100; age++) {
        const now = layersAt(story, age);
        for (const name of coats) assert.ok((now[name] ?? 0) >= (before[name] ?? 0), story.name + ' ' + name);
        assert.ok(Object.keys(now).every((name) => known.includes(name)));
        const item = weathered(original(id), tell(story, age));
        assert.ok(validPaint(item), id + ' ' + story.name + ' ' + age);
        before = now;
      }
      assert.ok(Object.keys(before).length >= 2);
      assert.deepEqual(layersAt(story, 0), {});
    }
  }
});

test('a layer that was set by hand stays while the age changes, and a removed one stays away', () => {
  const [story] = storiesFor('tank');
  let item = weathered(original('tank'), tell(story, 60));
  assert.deepEqual(ownLayers(item), {});
  item = weathered(item, layered(item, 'Rust', 81));
  item = weathered(item, layered(item, 'Oil', 0));
  assert.deepEqual(ownLayers(item), { Rust: 81, Oil: 0 });
  const older = tell(story, 90, ownLayers(item));
  assert.equal(older.coats.Rust, 81);
  assert.ok(!('Oil' in older.coats));
  assert.ok(older.coats.Fading > item.wear.coats.Fading);
  // Without any layer it is simply clean.
  assert.deepEqual(weathered(item, layered(weathered(original('tank'), { coats: { Mud: 4 } }), 'Mud', 0)), original('tank'));
});

test('an earlier finish with one effect keeps it until a layer is changed', () => {
  const old = { ...original('tank'), weather: 40, patina: 'Rust' };
  assert.deepEqual(coatsOf(old), { Rust: 40 });
  assert.ok(validPaint(old) && !('wear' in copyItem(old)));
  const now = weathered(old, layered(old, 'Dust', 20));
  assert.deepEqual(now.wear, { coats: { Rust: 40, Dust: 20 } });
  assert.deepEqual([now.weather, now.patina], [0, undefined]);
  assert.ok(!sameFinish(old, now));
});

test('one edit weathers a whole table, leaves the paint, and one undo brings all of it back', () => {
  const storage = memory(),
    houses = ['house', 'inn', 'mill'].map((model, i) => ({ ...original(model), id: model + '-1', pose: { ...pose, x: i * 20 - 20 } })),
    app = new Workshop(initialLayout([...houses, { ...original('master'), id: 'master-1', pose }]), storage),
    before = app.current,
    car = before.trains[0].cars[1],
    draft = { ...weathered(car, layered(weathered(car, tell(storiesFor('tank')[2], 70)), 'Mud', 33)), color: 0x224466 },
    others = [...allCars(before), ...houses].filter((c) => c.id !== car.id);
  app.commit({ type: 'finish', id: car.id, item: draft, others: ageAll(others, draft) });
  const all = [...allCars(app.current), ...app.current.scenery],
    find = (id) => all.find((c) => c.id === id);
  assert.deepEqual(copyItem(find(car.id)), copyItem(draft));
  for (const was of others) {
    const now = find(was.id);
    assert.equal(now.wear.story, was.pose ? 'Abandoned' : 'Forgotten');
    assert.ok(Math.abs(now.wear.age - 70) <= 10);
    assert.deepEqual({ ...now, wear: undefined }, { ...was, wear: undefined });
  }
  assert.ok(new Set(others.map((c) => find(c.id).wear.age)).size > 2, 'They are not all equally old');
  assert.equal(find('master-1'), before.scenery.at(-1));
  assert.deepEqual(new Workshop(app.base, storage).current, app.current);
  app.undo();
  assert.equal(app.current, before);
  // Clean paint can go to everyone as well.
  app.redo();
  app.commit({ type: 'finish', id: car.id, item: car, others: ageAll(others, car) });
  assert.deepEqual(app.current, before);
  assert.equal(sameLife('Dirt road', 'house').name, 'By the tracks');
  assert.equal(sameLife('Lived in', 'engine').name, 'Daily service');
});

test('layers from a later version, or damaged ones, leave what can still be shown', () => {
  const base = initialLayout(), storage = memory(), saved = structuredClone(base),
    wagon = saved.trains[0].cars[1];
  wagon.wear = { coats: { Rust: 40, Glitter: 12, Dust: 400, Mud: -3 }, story: 'Dirt road', age: 60, seed: 900, more: true };
  const raw = JSON.stringify(saved);
  storage.setItem('', raw);
  const app = new Workshop(base, storage);
  assert.equal(app.warning, '');
  assert.deepEqual(app.current.trains[0].cars[1].wear, { coats: { Rust: 40, Dust: 100 }, story: 'Dirt road', age: 60 });
  app.commit({ type: 'turn', id: wagon.id });
  assert.deepEqual(JSON.parse(storage.getItem()).trains[0].cars[1], { ...wagon, turned: true });
  for (const wear of [null, [], 'Rust', { coats: {} }, { coats: { Rust: 0 } }, { coats: { Rust: 12.5 } }, { coats: { Rust: 4 }, seed: 97 }, { coats: { Rust: 4 }, age: 101 }])
    assert.ok(!validPaint({ ...original('tank'), wear }), JSON.stringify(wear));
  assert.ok(!validPaint({ ...original('master'), wear: { coats: { Rust: 4 } } }));
  const shelf = new Creations(memory());
  shelf.save(weathered(original('tank'), tell(storiesFor('tank')[0], 50, {}, 12)), 'Workhorse', here);
  assert.equal(shelf.list(here)[0].wear.seed, 12);
});

test('the season belongs to the whole table, and choosing it is an edit like any other', () => {
  const storage = memory(),
    app = new Workshop(initialLayout(), storage),
    before = app.current;
  assert.equal(before.season, undefined, 'a layout starts in the season that it was built in');
  app.commit({ type: 'season', season: 'snow' });
  assert.equal(app.current.season, 'snow');
  assert.equal(app.current.trains, before.trains, 'no model changes');
  assert.equal(app.current.scenery, before.scenery);
  assert.equal(new Workshop(initialLayout(), storage).current.season, 'snow', 'it is still there after a reload');
  // Snow goes, rust stays.
  const [wagon] = allCars(app.current).filter((c) => c.model === 'tank');
  app.commit({ type: 'finish', id: wagon.id, item: weathered(copyItem(wagon), { coats: { Rust: 60 } }) });
  app.commit({ type: 'season' });
  assert.ok(!('season' in app.current));
  assert.deepEqual(coatsOf(allCars(app.current).find((c) => c.id === wagon.id)), { Rust: 60 });
  app.undo();
  assert.equal(app.current.season, 'snow');
  app.undo();
  app.undo();
  assert.equal(app.current.season, undefined);
  app.redo();
  assert.equal(app.current.season, 'snow');
  app.commit({ type: 'reset' });
  assert.equal(app.current.season, undefined, 'the layout is as it came');
  assert.throws(() => app.commit({ type: 'season', season: 'monsoon' }));
  assert.equal(app.current.season, undefined);
});
