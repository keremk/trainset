import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { buildingModels, peopleModels, modelIds, isScenery } from '../src/railway/catalog.ts';
import { initialLayout, original, storageKey, variantsIn, Workshop } from '../src/railway/layout.ts';
import { Creations } from '../src/catalog/creations.ts';
import { board } from '../src/railway/line.ts';
import { Ground, plantWoodland, railwayDistance, stride } from '../src/world/habitat.ts';
import { channel } from '../src/world/fields.ts';
import { OpenGround } from '../src/render/open-ground.ts';
import {
  Plots,
  dimensions,
  rectangle,
  footprint,
  contains,
  onPlot,
  overlaps,
} from '../src/world/plots.ts';
import { embankments, terraces } from '../src/world/terraces.ts';

const ground = new Ground();
plantWoodland(ground);
const plots = new Plots(ground);
const home = original('cottage');
const person = original('master');
const step = Math.PI / 12;
const starter = (id, model, x, y, z, yaw = 0) => ({
  ...original(model),
  id,
  style: id,
  pose: { x, y, z, yaw },
});
const base = initialLayout([
  starter('station-1', 'station', 6, 1.018, 20.78),
  starter('person-1', 'master', 2.77, 1.026, 29.051, 0.613),
  starter('mill-1', 'mill', 15, 1.186, -19.94),
  { ...original('timber'), id: 'siding-1' },
]);

function memory(data) {
  return {
    value: data && JSON.stringify(data),
    writes: 0,
    getItem(key) {
      assert.equal(key, storageKey);
      return this.value;
    },
    setItem(key, json) {
      assert.equal(key, storageKey);
      this.writes++;
      this.value = json;
    },
  };
}

test('every scenery model has a measured footprint, a usable starting location and a free duplicate', () => {
  const models = [...buildingModels, ...peopleModels];
  assert.deepEqual(models.slice().sort(), modelIds.filter(isScenery).sort());
  assert.throws(() => dimensions('engine'));
  for (const id of models) {
    const item = original(id);
    assert.ok(dimensions(id).every((n) => n > 0));
    const a = plots.suggest(item, base.scenery);
    // A station that is 43 metres long, or a town hall 20 metres deep, was made for a much larger table.
    if (a.issue && (Math.max(...dimensions(id)) > 30 || Math.min(...dimensions(id)) > 20)) {
      assert.match(a.issue, /no clear spot/);
      continue;
    }
    assert.equal(a.issue, '', id);
    const copy = { ...item, id: 'piece-1', pose: a.pose };
    assert.equal(plots.validate(copy, base.scenery), '');
    const others = [...base.scenery, copy];
    const b = plots.suggest(item, others, a.pose, step);
    // Two of the largest don't always fit side by side, or only at another angle.
    if (Math.min(...dimensions(id)) < 12) assert.equal(b.issue, '', id);
    if (b.issue) continue;
    const turned = (b.pose.yaw - step) / (Math.PI / 4);
    assert.ok(Math.abs(turned - Math.round(turned)) < 1e-9 && (turned === 0 || Math.max(...dimensions(id)) > 12), id);
    assert.ok(!overlaps(a.plot, b.plot));
    assert.deepEqual(plots.suggest(item, others, a.pose, step), b);
  }
  for (const item of [home, person]) {
    const { x, z } = plots.suggest(item, base.scenery).pose;
    for (let i = 0; i < 24; i++)
      assert.equal(plots.inspect(item, base.scenery, x, z, i * step).issue, '');
  }
});

test('a model in the hand slides along the free ground without turning or leaving the pointer', async () => {
  const open = new OpenGround(plots, board);
  const search = (yaw, anyway) => new Promise((done) => open.search(home, base.scenery, yaw, anyway, done));
  const [w, d] = dimensions('cottage'),
    reach = Math.min(w, d) / 2 + open.step * 0.75;
  for (const yaw of [0, step * 2]) {
    const spots = await search(yaw, false);
    assert.ok(spots.length > 20 && spots.every((s) => s.yaw === yaw));
    let slid = 0,
      refused = 0;
    for (let x = -board.x + 1; x < board.x; x += 3.1)
      for (let z = -board.z + 1; z < board.z; z += 3.3) {
        const at = open.near(home, base.scenery, spots, { x, z }, yaw),
          there = plots.inspect(home, base.scenery, x, z, yaw);
        if (!there.issue) assert.deepEqual(at, { x, z, yaw });
        else if (!at) refused++;
        else {
          slid++;
          assert.equal(at.yaw, yaw);
          assert.equal(plots.inspect(home, base.scenery, at.x, at.z, yaw).issue, '');
          assert.ok(Math.hypot(at.x - x, at.z - z) <= reach);
        }
      }
    assert.ok(slid > 10 && refused > 10);
  }
  // What fits only at an angle starts at that angle, but only when it's new.
  const narrow = { inspect: (item, others, x, z, yaw) => ({ issue: yaw === Math.PI / 2 && Math.abs(x) < 9 ? '' : 'Too narrow' }) },
    tight = new OpenGround(narrow, { x: 20, z: 20 });
  const first = (anyway) => new Promise((done) => tight.search(home, [], 0, anyway, done));
  assert.equal((await first(false)).length, 0);
  const [spot] = await first(true);
  assert.equal(spot.yaw, Math.PI / 2);
});

test('rotated clearance tests use all four axes including thin, crossing shapes', () => {
  const a = rectangle(5, -3, 13, 0.4, Math.PI / 4);
  const b = rectangle(5, -3, 13, 0.4, -Math.PI / 4);
  assert.ok(overlaps(a, b) && overlaps(b, a));
  const edge = onPlot(a, 6.1, 0);
  assert.ok(contains(a, edge.x, edge.z));
  const miss = onPlot(a, -2, 0.7);
  assert.ok(!contains(a, miss.x, miss.z));
  const c = rectangle(miss.x, miss.z, 2, 0.4, Math.PI / 4);
  assert.ok(!overlaps(c, a) && !overlaps(a, c));
  const near = rectangle(5, 2, 6, 6),
    next = rectangle(11.02, 2, 6, 6);
  assert.ok(overlaps(near, next));
  assert.ok(!overlaps(near, next, 0));
});

test('the full plot must clear tracks, siding, water, table, fixtures, other models and steep terrain', () => {
  const inspect = (x, z, item = person) => plots.inspect(item, base.scenery, x, z, 0);
  assert.match(inspect(5, 33).issue, /track/);
  assert.match(inspect(16, -27.5).issue, /track/);
  assert.match(inspect(channel(5), 5).issue, /river/);
  assert.match(inspect(board.x - 0.05, 0).issue, /table/);
  assert.match(inspect(20.07, 27.176).issue, /fixture/);
  assert.match(inspect(6, 20.78).issue, /station/);
  assert.match(inspect(43, -6, home).issue, /steep/);
  assert.match(inspect(21.86, 23).issue, /edge/);
  assert.match(inspect(2.77, 29.051).issue, /stationmaster/);
  // Centre on clear ground, but the far side of the house extends into the line.
  assert.ok(railwayDistance(0, 38.2) > 5);
  assert.match(inspect(0, 38.2, home).issue, /track/);
  const a = plots.inspect(home, [], 4, 40, 0);
  const existing = [{ ...home, id: 'piece-1', pose: a.pose }];
  const b = plots.inspect(home, existing, 13, 40, 0);
  assert.ok(!overlaps(a.plot, b.plot), 'the foundations are separate');
  assert.match(b.issue, /cottage/, 'the roofs need additional room');
  assert.equal(plots.inspect(home, existing, 15, 40, 0).issue, '');
  assert.equal(inspect(6.25, 28.62).pose.y, 1.026);
  assert.equal(inspect(15, -24.12).pose.y, 1.186);
  const field = inspect(11, 39);
  assert.equal(field.issue, '');
  assert.equal(field.pose.y, ground.at(11, 39).y);
});

test('place, paint, turn, relocate, undo, redo and remove edit just the requested copy', () => {
  const store = memory();
  const app = new Workshop(base, store, plots.validate);
  const pose = plots.suggest(home, base.scenery).pose;
  const command = { type: 'place', item: home, pose };
  const proposed = app.preview(command);
  assert.equal(store.writes, 0);
  assert.equal(app.current, base);
  app.commit(command);
  const a = app.current.scenery.at(-1);
  assert.deepEqual(a, proposed.scenery.at(-1));
  assert.notEqual(a.pose, pose);
  assert.equal(app.current.trains, base.trains);
  const second = plots.suggest(home, app.current.scenery, pose, step);
  app.commit({ type: 'place', item: a, pose: second.pose });
  const b = app.current.scenery.at(-1);
  assert.notEqual(a.id, b.id);
  const painted = { ...home, color: 0x852341, weather: 61 };
  app.commit({ type: 'finish', id: b.id, item: painted });
  assert.equal(app.current.scenery.at(-1).pose, b.pose);
  const moved = plots.inspect(home, app.current.scenery, 10, 40, 0, b.id);
  assert.equal(moved.issue, '');
  app.commit({ type: 'relocate', id: b.id, pose: moved.pose });
  const changed = app.current;
  assert.deepEqual(changed.scenery.at(-1), { ...painted, id: b.id, pose: moved.pose });
  assert.equal(changed.scenery.at(-2), a);
  app.commit({ type: 'remove', id: a.id });
  app.undo();
  assert.equal(app.current, changed);
  app.undo();
  assert.deepEqual(app.current.scenery.at(-1).pose, second.pose);
  app.redo();
  app.redo();
  const reload = new Workshop(base, store, plots.validate);
  assert.equal(reload.warning, '');
  assert.deepEqual(reload.current, app.current);
  assert.ok(!reload.current.scenery.some((c) => c.id === a.id));
  reload.commit(command);
  assert.notEqual(reload.current.scenery.at(-1).id, a.id);
  reload.commit({ type: 'reset' });
  assert.deepEqual(reload.current, base);
});
test('an original may be removed, saved in the catalog, painted independently, and used again', () => {
  const store = memory();
  const app = new Workshop(base, store, plots.validate);
  const item = base.scenery[1];
  const shelf = new Creations(),
    here = { set: 'falkenried', home: 'falkenried' };
  shelf.save({ ...item, color: 0x882235 }, 'Off-duty', here);
  app.commit({ type: 'remove', id: item.id });
  const restored = new Workshop(base, store, plots.validate);
  assert.equal(
    restored.current.scenery.some((c) => c.id === item.id),
    false,
  );
  const [variant] = shelf.list(here, base);
  assert.equal(variant.pose, undefined);
  assert.equal(variant.style, item.id);
  const add = { type: 'place', item: variant, pose: item.pose };
  restored.commit(add);
  const copy = restored.current.scenery.at(-1);
  assert.equal(copy.color, variant.color);
  assert.equal(copy.style, item.id);
  restored.undo();
  restored.commit(add);
  assert.notEqual(restored.current.scenery.at(-1).id, copy.id);
  assert.equal(restored.canRedo, false);
  restored.commit({ type: 'reset' });
  assert.equal(shelf.list(here, base).length, 1);
  assert.equal(restored.current.scenery[1].color, person.color);
});

test('older local saves keep the train and custom finishes while gaining starter positions', () => {
  const { trains, scenery } = structuredClone(base),
    saved = { train: trains[0].cars, scenery };
  saved.train[0] = { id: 'car-1', ...original('electric'), number: 'E 12' };
  saved.scenery = saved.scenery.filter((s) => s.id !== 'mill-1').map(({ style, pose, ...c }) => c);
  saved.scenery[1].color = 0x535933;
  saved.variants = [{ ...person, id: 'variant-1', name: 'My figure', weather: 25 }];
  const store = memory(saved);
  const app = new Workshop(base, store, plots.validate);
  assert.equal(app.warning, '');
  assert.equal(app.current.version, 3);
  assert.equal(store.writes, 0);
  assert.deepEqual(app.current.trains[0].cars, saved.train);
  assert.deepEqual(variantsIn(JSON.stringify(saved), { set: 'falkenried' }), saved.variants);
  assert.deepEqual(app.current.scenery[1], { ...base.scenery[1], color: 0x535933 });
  assert.deepEqual(app.current.scenery[2], base.scenery[2]);
  app.commit({ type: 'remove', id: 'station-1' });
  assert.deepEqual(new Workshop(base, store, plots.validate).current, app.current);
});

test('invalid attempts leave storage and history alone and malformed saves cannot overwrite a layout', () => {
  const pose = plots.suggest(person, base.scenery).pose;
  const store = memory();
  const app = new Workshop(base, store, plots.validate);
  for (const command of [
    { type: 'place', item: original('engine'), pose },
    { type: 'place', item: { ...home, style: 'person-1' }, pose },
    { type: 'place', item: person, pose: { ...pose, y: 3 } },
    { type: 'place', item: person, pose: { ...pose, x: NaN } },
    { type: 'place', item: person, pose: { ...pose, yaw: Infinity } },
    { type: 'relocate', id: 'missing', pose },
    { type: 'relocate', id: 'siding-1', pose },
    { type: 'remove', id: 'siding-1' },
    { type: 'relocate', id: 'person-1', pose: { ...pose, z: 33 } },
  ])
    assert.throws(() => app.commit(command));
  assert.equal(app.canUndo, false);
  assert.equal(store.writes, 0);
  for (const bad of [
    { version: 99 },
    { scenery: [] },
    ...[undefined, { ...pose, z: 33 }, { ...pose, x: board.x }, { ...pose, y: 11 }].map((pose) => ({
      scenery: [...base.scenery, { ...person, id: 'piece-1', pose }],
    })),
  ]) {
    const corrupt = memory({ ...base, ...bad });
    const fallback = new Workshop(base, corrupt, plots.validate);
    assert.ok(fallback.warning);
    assert.equal(fallback.current, base);
    fallback.commit({ type: 'place', item: person, pose });
    assert.equal(corrupt.writes, 0);
  }
});

test('a hillside fills beneath the building and returns exactly to its original shape on cancellation', () => {
  const { pose } = plots.suggest(home, base.scenery);
  const piece = { ...home, id: 'piece-1', pose };
  const plotsHere = [{ plot: footprint(piece, pose), pose, person: false }];
  const geometry = new BufferGeometry();
  const points = new Float32Array(ground.levels.length * 3);
  const levels = ground.levels.slice();
  for (let k = 0; k < levels.length; k++) points[k * 3 + 1] = levels[k];
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex([]);
  const adjust = terraces(ground, geometry);
  const all = [...base.scenery, piece];
  const changes = embankments(ground, plotsHere, all);
  assert.ok(changes.size > 40);
  adjust(plotsHere, all);
  for (const [k, h] of changes) {
    const x = (k % stride) * 0.5 - board.x,
      z = Math.floor(k / stride) * 0.5 - board.z;
    assert.ok(railwayDistance(x, z) > 2);
    assert.ok(h > levels[k] && h < pose.y);
    assert.equal(geometry.attributes.position.getY(k), Math.fround(h));
  }
  assert.deepEqual(ground.levels, levels);
  adjust([], base.scenery);
  assert.deepEqual(geometry.attributes.position.array, points);
});
