import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { limits, reserved } from '../src/project/draft.ts';
import { format } from '../src/project/format.ts';
import { projects, starters } from '../src/railway/projects.ts';
import { shopping } from '../src/track/shopping.ts';

const { kyoto } = projects;
const read = (dir) => readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.js'));

test('every starter has a save of its own, and no draft can take its name', () => {
  const all = Object.values(starters);
  assert.deepEqual(Object.keys(starters), ['falkenried', 'bernina', 'kyoto']);
  assert.equal(new Set(all.map((p) => p.save)).size, all.length);
  for (const [id, project] of Object.entries(starters)) {
    assert.equal(project.id, id);
    assert.equal(project.format, format);
    assert.ok(reserved(id));
    for (const name of ['window.jpg', 'run.mp4', 'top.webp', 'thumb.webp', 'turn-00.webp', 'turn-24.webp'])
      assert.ok(existsSync(`src/start/media/${id}-${name}`), id + ' has no ' + name);
  }
});

test('the Kyoto track closes and comes with a parts list', () => {
  for (const id of ['outer', 'inner-loop']) {
    const route = kyoto.line.route(id),
      [a, b] = [route.at(0), route.at(route.length)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1, id + ' has a gap of more than 1 mm');
  }
  const list = shopping(kyoto.line.runs);
  assert.equal(list.pieces, 53);
  assert.ok(list.items.every((item) => item.cost > 0 && item.buy.length));
});

test('the Kyoto scenery has every file its trains need, within the limits for everyone', () => {
  const files = read('src/kyoto');
  assert.ok(files.includes('landscape.js') && files.length <= limits.files);
  assert.ok(files.every((name) => readFileSync('src/kyoto/' + name, 'utf8').length <= limits.file));
  for (const id of [kyoto, ...kyoto.others].flatMap((train) => train.service))
    assert.ok(files.includes('models/' + id.slice(5) + '.js'), id);
});
