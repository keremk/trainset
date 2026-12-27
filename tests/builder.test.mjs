import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Workshop,
  initialLayout,
  millimetres,
  original,
  preview,
  trainLength,
} from '../src/railway/layout.ts';
import { builtIn, catalog, isEngine, isVehicle, modelIds } from '../src/railway/catalog.ts';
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

test('previews use the committed ID and deleted or undone copies do not steal camera focus', () => {
  const app = new Workshop(base);
  app.commit({ type: 'remove', id: 'car-4' });
  const add = { type: 'insert', at: 2, item: tank };
  const candidate = app.preview(add).train[2].id;
  app.commit(add);
  assert.equal(app.current.train[2].id, candidate);
  assert.notEqual(candidate, 'car-4');
  app.undo();
  app.commit(add);
  assert.notEqual(app.current.train[2].id, candidate);
});

test('same model, separate identity and finish through insert, move, replace, delete, undo and redo', () => {
  const app = new Workshop(base);
  app.commit({ type: 'insert', item: tank, at: 2 });
  const id = app.current.train[2].id;
  assert.notEqual(id, app.current.train[1].id);
  app.commit({ type: 'finish', id, item: cream });
  app.commit({ type: 'move', id, to: 4 });
  assert.deepEqual(app.current.train[4], { ...cream, id });
  assert.deepEqual(app.current.train[1], base.train[1]);
  app.commit({ type: 'replace', id: 'car-1', item: original('shunter') });
  assert.deepEqual(
    app.current.train.map((c) => c.model),
    ['shunter', 'tank', 'van', 'coach', 'tank'],
  );
  app.commit({ type: 'remove', id });
  app.undo();
  assert.deepEqual(app.current.train[4], { ...cream, id });
  app.redo();
  assert.equal(app.current.train.length, 4);
  app.undo();
  app.commit({ type: 'reset' });
  assert.equal(app.canRedo, false);
  assert.deepEqual(app.current, base);
});

test('preview never mutates the current train and invalid compositions are rejected', () => {
  const app = new Workshop(base);
  const proposed = preview(base, { type: 'replace', id: 'car-2', item: original('coach') }, base);
  assert.equal(proposed.train[1].model, 'coach');
  assert.equal(app.current.train[1].model, 'tank');
  for (const cmd of [
    { type: 'insert', at: 0, item: tank },
    { type: 'insert', at: 1, item: original('electric') },
    { type: 'replace', id: 'car-1', item: tank },
    { type: 'remove', id: 'car-1' },
    { type: 'move', id: 'car-3', to: 0 },
    { type: 'insert', at: 1, item: original('cottage') },
    { type: 'finish', id: 'car-2', item: { ...cream, weather: -1 } },
  ])
    assert.throws(() => app.commit(cmd));
  assert.equal(app.canUndo, false);
  for (const id of ['car-2', 'car-3', 'car-4']) app.commit({ type: 'remove', id });
  assert.equal(app.current.train.length, 1);
  assert.equal(millimetres(trainLength(app.current.train)), '115 mm');
  for (let i = 0; i < 28; i++) app.commit({ type: 'insert', at: 1, item: original('coach') });
  assert.throws(() => app.commit({ type: 'insert', at: 1, item: original('coach') }), /overlap/);
});

test('saved variants are templates and a saved layout round trips, including scenery', () => {
  let content = '';
  const storage = {
    getItem: () => content,
    setItem: (_, s) => {
      content = s;
    },
  };
  const app = new Workshop(base, storage);
  app.commit({ type: 'save', item: cream, name: 'Dairy' });
  app.commit({ type: 'insert', at: 1, item: app.current.variants[0] });
  app.commit({ type: 'finish', id: 'person-1', item: { ...original('master'), color: 0x101010 } });
  const other = new Workshop(base, storage);
  assert.deepEqual(other.current, app.current);
  other.commit({ type: 'forget', id: app.current.variants[0].id });
  assert.equal(other.current.variants.length, 0);
  assert.equal(other.current.train[1].color, cream.color);
  assert.equal(other.current.train[1].name, undefined);
  assert.equal(base.scenery[0].color, catalog.master.color);
  for (const bad of [
    '{',
    JSON.stringify({ ...base, train: [] }),
    JSON.stringify({ ...base, train: [{ ...base.train[0], model: 'toString' }] }),
  ]) {
    content = bad;
    const fallback = new Workshop(base, storage);
    assert.deepEqual(fallback.current, base);
    assert.ok(fallback.warning);
  }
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
