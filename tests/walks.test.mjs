// The ways of those who walk: taken along to another place, and ended by whatever is built on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { original } from '../src/railway/layout.ts';
import { rectangle } from '../src/world/plots.ts';
import { Walks } from '../src/world/walks.ts';

const way = { path: new Float32Array([0, 1, 0, 0, 1, 2, 0, 1, 4]), length: 4, start: 0, speed: 1 };
const base = { ...original('passenger'), id: 'person-1', pose: { x: 0, y: 1, z: 0, yaw: 0 } };
const at = (x, z, yaw = 0) => ({ ...base, pose: { x, y: 2, z, yaw } });
const plots = (issue = () => '') => ({ foot: (x) => x / 10, inspect: (_item, _others, x, z) => ({ issue: issue(x, z) }) });
const walks = (issue) => new Walks(new Map([['person-1', way]]), plots(issue));

test('a walker keeps its way, and takes it along to another place on the table', () => {
  const all = walks();
  assert.equal(all.of(base, base, []), way);
  assert.equal(all.of({ ...base, id: 'person-2' }, base, []), undefined);
  const there = all.of(base, at(10, 5, Math.PI / 2), []);
  assert.deepEqual([...there.path].map((v) => Math.round(v * 100) / 100), [10, 1, 5, 12, 1.2, 5, 14, 1.4, 5]);
  assert.equal(there.speed, 1);
  // The same way as long as nobody moves it, or it would start over with every change.
  assert.equal(all.of(base, at(10, 5, Math.PI / 2), []), there);
  assert.equal(all.of(base, base, []), way);
});

test('without room for the way someone stands still', () => {
  assert.equal(walks((x) => (x > 11 ? 'Too close to the track' : '')).of(base, at(10, 5, Math.PI / 2), []), undefined);
  const all = walks(),
    house = rectangle(0, 3, 4, 3);
  assert.equal(all.of(base, base, [house]), undefined);
  assert.equal(all.of(base, base, [rectangle(5, 3, 4, 3)]), way);
  // The house is gone again.
  assert.equal(all.of(base, base, []), way);
});
