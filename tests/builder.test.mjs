import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Workshop,
  hasEngine,
  initialLayout,
  leadOf,
  millimetres,
  original,
  preview,
  trainLength,
} from '../src/railway/layout.ts';
import { builtIn, catalog, isEngine, isVehicle, modelIds } from '../src/railway/catalog.ts';
import { openingLayout, projects } from '../src/railway/projects.ts';
import {
  consist,
  distanceToTrack,
  gap,
  length,
  offsets,
  track,
  truckPose,
} from '../src/railway/line.ts';

test('all four electric axles ride the centreline through truck rotation at both tangent joins', () => {
  const c = catalog.electric;
  for (let s = -length; s < length; s += 0.19) {
    const [frame] = consist(s, [c]);
    for (const sign of [-1, 1]) {
      const t = truckPose(s, frame, (sign * c.wheelbase) / 2, c.truckSpan);
      for (const f of [-1, 1]) {
        const x = t.x + ((f * c.truckSpan) / 2) * Math.cos(t.yaw);
        const z = t.z - ((f * c.truckSpan) / 2) * Math.sin(t.yaw);
        assert.ok(
          distanceToTrack(frame.x + x * frame.dx - z * frame.dz, frame.z + x * frame.dz + z * frame.dx) <
            1e-6,
        );
      }
    }
  }
});

const tank = original('tank');
const cream = { ...tank, color: 0xf0dfbb, number: '24 789', weather: 48 };
const base = initialLayout([{ ...original('master'), id: 'person-1' }]);

const cars = (app, i = 0) => app.current.trains[i].cars;
const first = { train: 'train-1' };

test('previews use the committed ID and deleted or undone copies do not steal camera focus', () => {
  const app = new Workshop(base);
  app.commit({ type: 'remove', id: 'car-4' });
  const add = { type: 'insert', ...first, at: 2, item: tank };
  const candidate = app.preview(add).trains[0].cars[2].id;
  app.commit(add);
  assert.equal(cars(app)[2].id, candidate);
  assert.notEqual(candidate, 'car-4');
  app.undo();
  app.commit(add);
  assert.notEqual(cars(app)[2].id, candidate);
});

test('same model, separate identity and finish through insert, move, replace, delete, undo and redo', () => {
  const app = new Workshop(base);
  app.commit({ type: 'insert', ...first, item: tank, at: 2 });
  const id = cars(app)[2].id;
  assert.notEqual(id, cars(app)[1].id);
  app.commit({ type: 'finish', id, item: cream });
  app.commit({ type: 'move', id, to: 4 });
  assert.deepEqual(cars(app)[4], { ...cream, id });
  assert.deepEqual(cars(app)[1], base.trains[0].cars[1]);
  app.commit({ type: 'replace', id: 'car-1', item: original('shunter') });
  assert.deepEqual(
    cars(app).map((c) => c.model),
    ['shunter', 'tank', 'van', 'coach', 'tank'],
  );
  app.commit({ type: 'remove', id });
  app.undo();
  assert.deepEqual(cars(app)[4], { ...cream, id });
  app.redo();
  assert.equal(cars(app).length, 4);
  app.undo();
  app.commit({ type: 'reset' });
  assert.equal(app.canRedo, false);
  assert.deepEqual(app.current, base);
});

test('preview never mutates the current train and invalid compositions are rejected', () => {
  const app = new Workshop(base);
  const proposed = preview(base, { type: 'replace', id: 'car-2', item: original('coach') }, base);
  assert.equal(proposed.trains[0].cars[1].model, 'coach');
  assert.equal(cars(app)[1].model, 'tank');
  for (const cmd of [
    { type: 'insert', ...first, at: 9, item: tank },
    { type: 'insert', train: 'train-7', at: 0, item: tank },
    { type: 'move', id: 'car-3', to: 9 },
    { type: 'insert', ...first, at: 1, item: original('cottage') },
    { type: 'finish', id: 'car-2', item: { ...cream, weather: -1 } },
    { type: 'scrap', id: 'train-1' },
    { type: 'add', item: tank, stand: { on: 'nowhere', front: 0, facing: 1 } },
  ])
    assert.throws(() => app.commit(cmd), undefined, JSON.stringify(cmd));
  assert.equal(app.canUndo, false);
  for (const id of ['car-2', 'car-3', 'car-4']) app.commit({ type: 'remove', id });
  assert.equal(cars(app).length, 1);
  assert.equal(millimetres(trainLength(cars(app))), '115 mm');
  assert.throws(() => app.commit({ type: 'remove', id: 'car-1' }), /last vehicle/);
  for (let i = 0; i < 28; i++) app.commit({ type: 'insert', ...first, at: 1, item: original('coach') });
  assert.throws(() => app.commit({ type: 'insert', ...first, at: 1, item: original('coach') }), /overlap/);
});

test('engines come off, go anywhere in the train, and can face back', () => {
  const app = new Workshop(base);
  app.commit({ type: 'remove', id: 'car-1' });
  assert.equal(hasEngine(cars(app)), false, 'The cars wait without an engine');
  app.commit({ type: 'insert', ...first, at: 0, item: original('electric') });
  assert.equal(leadOf(cars(app)), 0);
  app.commit({ type: 'insert', ...first, at: 2, item: original('shunter') });
  app.commit({ type: 'insert', ...first, at: cars(app).length, item: original('electric') });
  assert.deepEqual(cars(app).map((c) => c.model), ['electric', 'tank', 'shunter', 'van', 'coach', 'electric']);
  assert.deepEqual(cars(app).map((c) => !!c.turned), [false, false, false, false, false, true], 'An engine at the back faces back');
  const last = cars(app).at(-1).id;
  app.commit({ type: 'turn', id: last });
  assert.ok(!('turned' in cars(app).at(-1)));
  app.commit({ type: 'turn', id: last });
  // It keeps its place and its side when it is painted, moved or swapped.
  app.commit({ type: 'finish', id: last, item: { ...original('electric'), weather: 40 } });
  app.commit({ type: 'replace', id: last, item: original('branch') });
  app.commit({ type: 'move', id: last, to: 1 });
  assert.deepEqual([cars(app)[1].id, cars(app)[1].model, cars(app)[1].turned], [last, 'branch', true]);
});

test('a layout made with AI can push its train or pull it from both ends', () => {
  const go = (service) => {
    const { trains } = openingLayout({ ...projects.falkenried, service });
    return trains[0].cars.map((c) => c.model + (c.turned ? '<' : ''));
  };
  assert.deepEqual(go(['coach', 'coach', 'electric']), ['coach', 'coach', 'electric<']);
  assert.deepEqual(go(['electric', 'coach', 'electric']), ['electric', 'coach', 'electric<']);
  assert.deepEqual(go(['electric', 'shunter', 'coach']), ['electric', 'shunter', 'coach']);
  assert.deepEqual(go(['coach', 'van']), ['electric', 'van'], 'Something has to pull');
  assert.deepEqual(go(['made/unknown', 'made/other']), ['electric', 'regio']);
});

test('trains are added, coupled and taken off one by one', () => {
  const loop = Object.keys(projects.lapland.rules.tracks).find((on) => on !== 'inner' && projects.lapland.rules.tracks[on].closed),
    app = new Workshop(openingLayout(projects.lapland), undefined, undefined, projects.lapland.rules),
    before = app.current.trains;
  const stand = { on: loop, front: 700, facing: 1 };
  app.commit({ type: 'add', item: original('shunter'), stand });
  const added = app.current.trains.at(-1);
  assert.equal(app.current.trains.length, before.length + 1);
  assert.deepEqual(added.stand, stand);
  app.commit({ type: 'insert', train: added.id, at: 1, item: original('coach') });
  assert.equal(app.current.trains.at(-1).cars.length, 2);
  assert.deepEqual(app.current.trains.slice(0, -1), before, 'The others keep their cars');
  const ids = app.current.trains.flatMap((t) => t.cars.map((c) => c.id));
  assert.equal(new Set(ids).size, ids.length);
  // The last car takes the train along.
  for (const { id } of app.current.trains.at(-1).cars) app.commit({ type: 'remove', id });
  assert.deepEqual(app.current.trains, before);
  app.undo();
  assert.equal(app.current.trains.at(-1).id, added.id);
  app.commit({ type: 'scrap', id: added.id });
  app.commit({ type: 'add', item: original('shunter'), stand });
  assert.notEqual(app.current.trains.at(-1).id, added.id, 'A new train gets a name of its own');
  // Any train can go, also the first one, but something has to stand on the rails.
  for (const { id } of app.current.trains.slice(0, -1)) app.commit({ type: 'scrap', id });
  assert.throws(() => app.commit({ type: 'scrap', id: app.current.trains[0].id }));
});

test('a saved layout round trips, and damaged saves are never overwritten', () => {
  let content = '';
  const storage = {
    getItem: () => content,
    setItem: (_, s) => {
      content = s;
    },
  };
  const app = new Workshop(base, storage);
  app.commit({ type: 'insert', ...first, at: 1, item: { ...cream, id: 'variant-1', name: 'Dairy' } });
  app.commit({ type: 'insert', ...first, at: 5, item: original('electric') });
  app.commit({ type: 'finish', id: 'person-1', item: { ...original('master'), color: 0x101010 } });
  const other = new Workshop(base, storage);
  assert.deepEqual(other.current, app.current);
  assert.equal(cars(other)[1].color, cream.color);
  assert.equal(cars(other)[1].name, undefined);
  assert.equal(cars(other)[5].turned, true);
  assert.equal(base.scenery[0].color, catalog.master.color);
  const [train] = base.trains,
    [engine, ...rest] = train.cars;
  for (const bad of [
    '{',
    JSON.stringify({ ...base, trains: [] }),
    JSON.stringify({ ...base, trains: [{ ...train, cars: [] }] }),
    JSON.stringify({ ...base, trains: [train, train] }),
    JSON.stringify({ ...base, trains: [{ ...train, cars: [{ ...engine, model: 'toString' }] }] }),
    JSON.stringify({ ...base, trains: [{ ...train, cars: [{ ...engine, turned: 'yes' }, ...rest] }] }),
    JSON.stringify({ ...base, trains: [{ ...train, stand: { on: 'nowhere', front: 0, facing: 1 } }] }),
  ]) {
    content = bad;
    const fallback = new Workshop(base, storage);
    assert.deepEqual(fallback.current, base, bad);
    assert.ok(fallback.warning);
    fallback.commit({ type: 'remove', id: 'car-2' });
    assert.equal(content, bad);
  }
});

test('a save from before there could be several trains keeps its train, and the loops keep theirs', () => {
  const start = openingLayout(projects.lapland),
    train = [{ ...original('branch'), id: 'car-1' }, { ...original('coach'), id: 'car-9', weather: 30 }],
    content = JSON.stringify({ version: 2, train, scenery: [], variants: [{ ...cream, id: 'variant-1', name: 'Dairy' }] });
  const app = new Workshop(start, { getItem: () => content, setItem() {} }, undefined, projects.lapland.rules);
  assert.equal(app.warning, '');
  assert.deepEqual(cars(app), train);
  assert.deepEqual(app.current.trains.slice(1).map((t) => [t.stand, t.cars.map((c) => c.model)]), start.trains.slice(1).map((t) => [t.stand, t.cars.map((c) => c.model)]));
  const ids = app.current.trains.flatMap((t) => t.cars.map((c) => c.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!('variants' in app.current));
});

test('every locomotive leads any pair of wagons around the loop and the drawbars stay in range', () => {
  const locos = modelIds.filter((id) => isEngine(id) && builtIn.has(id));
  const wagons = modelIds.filter((id) => isVehicle(id) && !isEngine(id) && builtIn.has(id));
  for (const engine of locos)
    for (const first of wagons)
      for (const second of wagons) {
        const cars = [catalog[engine], catalog[first], catalog[second]];
        const d = offsets(cars);
        for (let s = -6; s < length; s += 0.57) {
          const frames = consist(s, cars, d);
          frames.forEach(({ x, z, dx, dz }, i) => {
            const c = cars[i];
            for (const sign of [-1, 1]) {
              const a = (c.axleCenter || 0) + (sign * c.wheelbase) / 2;
              assert.ok(distanceToTrack(x + dx * a, z + dz * a) < 1e-6);
            }
            if (!i) return;
            const prev = frames[i - 1];
            const gapSize = Math.hypot(
              prev.x - x - (prev.dx * cars[i - 1].length) / 2 - (dx * c.length) / 2,
              prev.z - z - (prev.dz * cars[i - 1].length) / 2 - (dz * c.length) / 2,
            );
            assert.ok(
              gapSize > 0.38 && gapSize < 0.92,
              engine + ' ' + first + ' ' + second + ' ' + gapSize,
            );
          });
          if (s > 40 && s < 70) assert.ok(Math.abs(frames[0].x - track(s).x) < 1e-7);
        }
        assert.equal(d[1], cars[0].length / 2 + gap + cars[1].length / 2);
      }
});

test('any two vehicles of the shared catalog run together without touching, even with long cars on the tight curves', () => {
  const vehicles = modelIds.filter(isVehicle);
  for (const front of vehicles)
    for (const back of vehicles.filter((id) => !isEngine(id))) {
      const cars = [catalog[front], catalog[back]],
        d = offsets(cars);
      for (let s = 0; s < length; s += 1.7) {
        const [a, b] = consist(s, cars, d);
        const space = Math.hypot(
          a.x - b.x - (a.dx * cars[0].length + b.dx * cars[1].length) / 2,
          a.z - b.z - (a.dz * cars[0].length + b.dz * cars[1].length) / 2,
        );
        assert.ok(space > 0.38 && space < 1.8, front + ' ' + back + ' ' + space);
      }
    }
});
