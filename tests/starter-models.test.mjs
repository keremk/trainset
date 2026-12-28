import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { catalog, modelIds } from '../src/railway/catalog.ts';
import { dimensions } from '../src/world/plots.ts';
import { openingLayout, projects, starters } from '../src/railway/projects.ts';

// Copies that people made of a starter share its models. They keep their own land, trains and places, so
// a model that is gone, or that grew, would leave a hole or stand in a house. After adding models, write
// the list again with LIST=1 node --test tests/starter-models.test.mjs
const file = new URL('./starter-models.json', import.meta.url);
const facts = (id) => {
  const { kind, length } = catalog[id];
  return [kind, ...(length ? [length] : dimensions(id)).map((n) => Math.round(n * 100) / 100)];
};
const now = Object.fromEntries(modelIds.map((id) => [id, facts(id)]));
if (process.env.LIST) writeFileSync(file, '{\n' + Object.entries(now).map(([id, f]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(f)).join(',\n') + '\n}\n');
const known = JSON.parse(readFileSync(file, 'utf8'));

test('the models that copies of the starters use are all there, in the size they had', () => {
  for (const [id, before] of Object.entries(known)) {
    assert.ok(now[id], `${id} is gone. Copies of the starters use it. Keep it.`);
    assert.deepEqual(now[id], before, `${id} has another size. Copies of the starters use it. Keep it, and give the new one a name of its own.`);
  }
  assert.deepEqual(Object.keys(now).filter((id) => !known[id]), [], 'New models have to be in tests/starter-models.json. The start of this file says how.');
});
test('every starter opens with models from that list', () => {
  for (const id of Object.keys(starters)) for (const { model } of openingLayout(projects[id]).trains.flatMap((t) => t.cars)) assert.ok(known[model], model);
});
