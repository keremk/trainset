import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Creations, isCreation } from '../src/catalog/creations.ts';
import { landOf, projectOf, readCopy, withModels } from '../src/project/copies.ts';
import { pack, readLayout, unwrap } from '../src/project/transfer.ts';
import { saveName } from '../src/project/draft.ts';
import { enlist } from '../src/railway/catalog.ts';
import { copyItem, original } from '../src/railway/layout.ts';
import { LayoutModels } from '../src/catalog/layout-models.ts';
import { open, openingLayout, projects, starters } from '../src/railway/projects.ts';
import { resolve } from '../src/box/modules.ts';

const memory = (entries = {}) => {
  const map = new Map(Object.entries(entries));
  return { map, getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
};
const filesIn = (set) => {
  const files = { 'landscape.js': readFileSync(`src/${set}/landscape.js`, 'utf8') };
  for (const folder of ['models', 'shared']) for (const name of readdirSync(`src/${set}/${folder}`)) files[folder + '/' + name] = readFileSync(`src/${set}/${folder}/${name}`, 'utf8');
  return files;
};
// Everything that a file needs, like the box finds it
function reach(files, name, seen = new Set()) {
  if (seen.has(name)) return seen;
  seen.add(name);
  assert.ok(Object.hasOwn(files, name), name + ' is missing');
  for (const [, target] of files[name].matchAll(/^import\b[^'"\n]*['"]([^'"\n]+)['"]/gm)) reach(files, resolve(name, target), seen);
  return seen;
}
const made = Object.keys(starters).filter((id) => projects[id].scene.kind === 'made');
const copy = (from, start = undefined) => {
  const { line, rules, ...project } = projects[from];
  if (project.scene.kind === 'made') project.scene = { ...project.scene, files: landOf(filesIn(from)) };
  return { id: 'copy-0123456789abcdef', saved: 1, copy: { from, title: 'My ' + project.title, project, ...(start ? { start } : {}) } };
};

test('the land of a copy stays, and its models follow the starter', () => {
  assert.equal(made.length, 4);
  for (const from of made) {
    const files = filesIn(from),
      land = landOf(files);
    assert.ok(Object.keys(land).every((name) => name === 'landscape.js' || name.startsWith('land/')));
    // The next version of the app has other files of the same names.
    const later = Object.fromEntries(Object.entries(files).map(([name, text]) => [name, text + '\n// new']));
    const all = withModels(land, later);
    for (const name of reach(all, 'landscape.js')) assert.ok(!all[name].endsWith('// new'), from + ' ' + name);
    for (const model of Object.keys(files).filter((name) => name.startsWith('models/')))
      for (const name of reach(all, model)) assert.ok(all[name].endsWith('// new'), from + ' ' + name);
  }
});

test('a copy opens with the rules, models and sounds of its starter, under its own name', () => {
  for (const from of Object.keys(starters)) {
    const kept = copy(from),
      project = open(projectOf(kept)),
      starter = projects[from];
    assert.equal(project.id, kept.id);
    assert.equal(project.title, 'My ' + starter.title);
    assert.deepEqual([project.rules.set, project.rules.home, project.rules.key], [starter.rules.set, starter.rules.home, saveName(kept.id)]);
    assert.deepEqual(openingLayout(project), openingLayout(starter));
    assert.deepEqual(project.rules.tracks, starter.rules.tracks);
  }
});

test('a copy goes through a file, and a damaged or hostile file is refused or made harmless', async () => {
  for (const from of Object.keys(starters)) {
    const layout = openingLayout(projects[from]),
      kept = copy(from, { trains: layout.trains, scenery: layout.scenery }),
      arrangement = JSON.stringify(layout),
      storage = { getItem: (key) => (key === saveName(kept.id) ? arrangement : null) };
    const value = await unwrap(new Uint8Array(await (await pack(kept, storage)).arrayBuffer())),
      back = readLayout(value);
    assert.deepEqual(JSON.parse(JSON.stringify(back.copy)), JSON.parse(JSON.stringify(kept.copy)), from);
    assert.equal(back.arrangement, arrangement);
    assert.equal(back.draft, undefined);
  }
  const { copy: good } = copy('kyoto'),
    change = (edit) => {
      const value = JSON.parse(JSON.stringify(good));
      edit(value);
      return () => readCopy(value);
    };
  assert.doesNotThrow(change(() => {}));
  for (const edit of [
    (c) => (c.from = 'atlantis'),
    (c) => (c.from = 'toString'),
    (c) => delete c.project,
    (c) => (c.project.scene.kind = 'alps'),
    (c) => delete c.project.scene.files,
    (c) => (c.project.scene.files['../main.js'] = ''),
    (c) => (c.project.scene.files['landscape.js'] = 7),
    (c) => (c.project.track.lines = 'none'),
    (c) => delete c.project.track.routes,
    (c) => (c.project.track.lines[0].pieces = []),
  ])
    assert.throws(change(edit), /damaged/);
  const recovered = change((c) => {
    c.project.look.light.sun = 'bright';
    c.project.theme.body = 'red;}body{display:none';
    c.project.theme['extra:0}body{display'] = '#aaa';
    c.project.theme.ink = '#123456';
    delete c.project.look.cameras.table;
    c.start = { trains: [{ id: 'train-1' }], scenery: [] };
  })();
  assert.equal(recovered.start, undefined);
  assert.deepEqual(recovered.project.look, good.project.look);
  assert.deepEqual(recovered.project.theme, { ...good.project.theme, ink: '#123456' });
  assert.equal(change((c) => (c.start = { trains: [], scenery: [] }))().start, undefined);
  const marked = change((c) => {
    c.title = '<img src=x onerror=alert(1)>';
    c.project.description = '"><script>';
    c.project.place = '&lt;b&gt;';
  })();
  for (const text of [marked.title, marked.project.description]) assert.ok(!/[<>"]/.test(text), text);
});

test('saved paint is there for every layout, by the names that each layout uses', () => {
  const storage = memory(),
    shelf = new Creations(storage),
    here = { set: 'made', home: 'my-yard' };
  enlist('my-yard/barn', { kind: 'building', color: 0x884422, size: [10, 8, 9] }, 'Made for My yard');
  // While its layout is open, the barn has another name.
  const barn = { ...original('my-yard/barn'), model: 'made/barn' },
    green = shelf.save({ ...barn, color: 0x228844 }, 'Green barn', here);
  assert.equal(shelf.list().find((c) => c.id === green).model, 'my-yard/barn');
  shelf.forget(green);
  const red = shelf.save({ ...original('tank'), color: 0xaa2020 }, 'Red tank', { set: 'kyoto', home: 'kyoto' });
  assert.ok(isCreation(red));
  assert.throws(() => shelf.save(original('tank'), ' red TANK ', here), /different name/);
  assert.throws(() => shelf.save(original('tank'), '  ', here), /name/);
  assert.deepEqual(new Creations(storage).list().map((c) => [c.name, c.model, c.color]), [['Red tank', 'tank', 0xaa2020]]);
  const back = shelf.forget(red);
  assert.equal(shelf.list().length, 0);
  back();
  assert.deepEqual(shelf.list().map((c) => c.id), [red]);
  // An id is never used twice: layouts remember what they have at hand by it.
  shelf.forget(red);
  assert.notEqual(shelf.save(original('van'), 'Van', here), red);
});

test('a painted model is at hand where it was added or stands, without the one it was painted from', () => {
  const shelf = new Creations(memory()),
    here = { set: 'falkenried', home: 'falkenried' },
    red = shelf.save({ ...original('kyoto/pagoda'), color: 0xaa2020 }, 'Red pagoda', here),
    [variant] = shelf.list();
  for (const own of ['falkenried', 'kyoto', 'bernina']) assert.equal(new LayoutModels('x', own).has(red), false, own);
  const models = new LayoutModels('x', 'falkenried', memory()),
    { trains } = openingLayout(projects.falkenried);
  const stands = { ...copyItem(variant), id: 'piece-1', number: 'other', pose: { x: 0, y: 0, z: 0, yaw: 0 } };
  models.count({ trains, scenery: [stands] }, shelf.list());
  assert.equal(models.copies(red), 1);
  assert.equal(models.has('kyoto/pagoda'), false);
  assert.equal(models.remove(red), false, 'What stands on the layout stays at hand');
  // Without the saved finish, it's a painted pagoda again.
  models.count({ trains, scenery: [stands] }, []);
  assert.ok(models.has('kyoto/pagoda') && !models.has(red));
  models.add(red);
  assert.ok(models.has(red));
  assert.ok(models.remove(red) && !models.has(red));
});

test('the paint that an earlier save kept moves to the catalog once', () => {
  const storage = memory(),
    shelf = new Creations(storage),
    here = { set: 'kyoto', home: 'kyoto' },
    old = [
      { ...original('tank'), id: 'variant-1', name: 'Dairy' },
      { ...original('van'), id: 'variant-2', name: 'Dairy' },
    ];
  shelf.save(original('coach'), 'dairy', here);
  const ids = shelf.adopt('layoutyard.kyoto.v1', () => old, here);
  assert.equal(ids.length, 2);
  assert.deepEqual(shelf.adopt('layoutyard.kyoto.v1', () => old, here), []);
  const names = shelf.list().map((c) => c.name.toLowerCase());
  assert.equal(names.length, 3);
  assert.equal(new Set(names).size, 3);
});

test('older starters keep their own track and views, and recover damaged starting tables', () => {
  // Falkenried has always had a fixed, parked wagon among the scenery.
  const table = openingLayout(projects.falkenried, [{ ...original('timber'), id: 'siding-1' }]);
  assert.deepEqual(readCopy(copy('falkenried', table).copy).start.scenery, table.scenery);
  const { copy: old } = copy('bernina', openingLayout(projects.bernina));
  const file = JSON.parse(JSON.stringify(old));
  file.project.look.cameras.shots = file.project.look.cameras.shots.slice(0, 1);
  file.project.futureOption = { enabled: true };
  file.project.track.appearance = { color: 0xffaa44 };
  delete file.project.look.light.day;
  const restored = readCopy(file);
  assert.equal(restored.project.look.cameras.shots.length, 1);
  assert.deepEqual(restored.project.look.light.day, old.project.look.light.day);
  assert.deepEqual(restored.project.futureOption, { enabled: true });
  assert.deepEqual(restored.project.track.appearance, file.project.track.appearance);
  assert.deepEqual(restored.start.trains, old.start.trains);
  for (const change of [
    (f) => delete f.start.trains[0].cars,
    (f) => (f.start.trains[0].cars[0].id = ['car-1']),
    (f) => (f.start.trains[0].stand = { on: ['loop'], front: 5, facing: 1 }),
    (f) => f.start.scenery.push({ id: 'piece-1' }),
  ]) {
    const bad = structuredClone(file);
    change(bad);
    assert.equal(readCopy(bad).start, undefined);
  }
  delete file.project.track.routes;
  assert.throws(() => readCopy(file), /track.*damaged/);
});

test('a finish travels with the layout without borrowing or changing another browser’s paint', async () => {
  const kept = copy('falkenried');
  const save = saveName(kept.id);
  const a = memory(), b = memory();
  const here = projects.falkenried.rules;
  const red = new Creations(a).save({ ...original('tank'), color: 0xaa0022 }, 'Red tank', here);
  new Creations(a).save(original('van'), 'Private van', here);
  const blue = new Creations(b).save(original('coach'), 'Blue coach', here);
  assert.equal(red, blue, 'Both browsers assigned the first number');
  new LayoutModels(save, 'falkenried', a).add(red, 'kyoto/pagoda');
  const transport = async (storage) => readLayout(await unwrap(new Uint8Array(await (await pack(kept, storage)).arrayBuffer())));
  const received = await transport(a);
  assert.ok(!received.models.includes('Private van'));
  b.setItem(save + '.models', received.models);
  const own = new LayoutModels(save, 'falkenried', b);
  assert.equal(own.has(blue), false);
  assert.equal(own.has('kyoto/pagoda'), true);
  assert.equal(own.paintFor()[0].name, 'Red tank');
  assert.equal(own.paintFor()[0].color, 0xaa0022);
  assert.ok(own.has(own.paintFor()[0].id));
  own.add('van');
  assert.equal(JSON.parse((await transport(b)).models).paint[0].model, 'tank');
  const restore = own.forgetPaint(own.paintFor()[0].id);
  assert.deepEqual(own.paintFor(), []);
  restore();
  assert.equal(own.paintFor()[0].name, 'Red tank');
  assert.deepEqual(new Creations(b).list().map((c) => c.name), ['Blue coach']);
  const older = readLayout({ format: 'layoutyard/copy@1', ...kept.copy, models: a.getItem(save + '.models') });
  assert.deepEqual(JSON.parse(older.models).added, ['kyoto/pagoda']);
});

test('the original one-train format keeps its paint local to the imported layout', () => {
  const variant = { ...original('tank'), id: 'variant-1', name: 'Dairy' };
  const old = { version: 2, train: openingLayout(projects.falkenried).trains[0].cars, scenery: [], variants: [variant] };
  const result = readLayout({ format: 'layoutyard/copy@1', ...copy('falkenried').copy, arrangement: JSON.stringify(old) });
  assert.deepEqual(JSON.parse(result.arrangement), { ...old, variants: [] });
  const models = new LayoutModels('here', 'falkenried', memory({ 'here.models': result.models }));
  assert.deepEqual(models.paintFor(), [{ ...variant, id: 'variant-local-1' }]);
});
