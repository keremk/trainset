import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { modelIds } from '../src/railway/catalog.ts';
import { limits, reserved } from '../src/project/draft.ts';
import { format } from '../src/project/format.ts';
import { projects, starters } from '../src/railway/projects.ts';
import { shopping } from '../src/track/shopping.ts';

const made = Object.values(projects).filter(({ scene }) => scene.kind === 'made');
const read = (dir) => readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.js'));

test('every starter has a save of its own, and no draft can take its name', () => {
  const all = Object.values(starters);
  assert.deepEqual(Object.keys(starters).slice(0, 5), ['lapland', 'falkenried', 'bernina', 'kyoto', 'montana']);
  assert.equal(new Set(all.map((p) => p.save)).size, all.length);
  for (const [id, project] of Object.entries(starters)) {
    assert.equal(project.id, id);
    assert.equal(project.format, format);
    assert.ok(reserved(id));
    for (const name of ['window.jpg', 'run.mp4', 'top.webp', 'thumb.webp', 'turn-00.webp', 'turn-24.webp'])
      assert.ok(existsSync(`src/start/media/${id}-${name}`), id + ' has no ' + name);
  }
});

for (const layout of made) {
  test(`the track of ${layout.title} has no gaps and comes with a parts list`, () => {
    const { routes, circuits = [] } = layout.track;
    for (const { id } of [...routes, ...circuits]) {
      const route = layout.line.route(id);
      if (!route.closed) continue;
      const [a, b] = [route.at(0), route.at(route.length)];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1, id + ' has a gap of more than 1 mm');
    }
    const list = shopping(layout.line.runs);
    assert.ok(list.pieces > 20);
    assert.ok(list.items.every((item) => item.cost > 0 && item.buy.length));
  });

  test(`the scenery of ${layout.title} has every file its trains need, within the limits for everyone`, () => {
    const dir = 'src/' + layout.id + '/',
      files = read(dir);
    assert.ok(files.includes('landscape.js') && files.length <= limits.files);
    assert.ok(files.every((name) => readFileSync(dir + name, 'utf8').length <= limits.file));
    for (const id of [layout, ...(layout.others ?? [])].flatMap((train) => train.service ?? []))
      if (id.startsWith(layout.id + '/')) assert.ok(files.includes('models/' + id.slice(layout.id.length + 1) + '.js'), id);
      else assert.ok(modelIds.includes(id), id);
  });
}
