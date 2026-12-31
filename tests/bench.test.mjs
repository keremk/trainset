import test from 'node:test';
import assert from 'node:assert/strict';
import { benchLimits, chosen, readBench, readHandover, readThings, wishProblem } from '../src/project/bench.ts';
import { grant, hasPlate, sameCoat, thingOf, weatheringFor } from '../src/railway/wishes.ts';
import { catalog, isVehicle, listed, modelIds } from '../src/railway/catalog.ts';
import { coatsOf, partsFor, repaint, validFinish, weathered } from '../src/railway/finish.ts';
import { layered, storyOf, tell } from '../src/railway/stories.ts';
import { figures } from '../src/railway/figures.ts';
import { initialLayout, original, preview, Workshop } from '../src/railway/layout.ts';

const wagon = modelIds.find((id) => listed.has(id) && catalog[id].kind === 'Wagons'),
  house = modelIds.find((id) => listed.has(id) && catalog[id].kind === 'Buildings'),
  other = modelIds.filter((id) => listed.has(id) && catalog[id].kind === 'Buildings')[1],
  man = modelIds.find((id) => catalog[id].kind === 'People');
const handover = (items) => ({
  scope: items.length === 1 ? 'model' : 'table',
  layout: 'Test',
  things: items.map((item, i) => thingOf(item, items.length === 1 ? 'model' : 'piece-' + (i + 1), catalog[item.model].name)),
  weathering: weatheringFor(items.map((i) => i.model)),
});

test('every model of the catalog can go to an AI app and comes back the same', () => {
  const all = modelIds.map((id) => original(id));
  for (let i = 0; i < all.length; i += benchLimits.things) {
    const bench = handover(all.slice(i, i + benchLimits.things));
    assert.deepEqual(readHandover(JSON.parse(JSON.stringify(bench))), JSON.parse(JSON.stringify(bench)));
  }
  for (const item of all) {
    const thing = thingOf(item, 'model', 'x');
    assert.equal(thing.parts.length, partsFor(item).length, item.model);
    assert.equal(thing.number !== undefined, hasPlate(item.model));
  }
});

test('what a wish names changes, and nothing else', () => {
  const item = weathered(original(wagon), tell(storyOf(wagon, 'By the sea'), 40)),
    [part, second] = partsFor(item);
  const red = grant(item, { paints: [{ part: part.id, color: '#7d2c24', sheen: 'Matte' }] });
  assert.equal(thingOf(red, 'model', 'x').parts[0].color, '#7d2c24');
  assert.equal(thingOf(red, 'model', 'x').parts[0].sheen, 'Matte');
  assert.deepEqual(red.wear, item.wear);
  if (second) assert.deepEqual(thingOf(red, 'model', 'x').parts[1], thingOf(item, 'model', 'x').parts[1]);
  const auto = grant(red, { paints: [{ part: part.id, sheen: 'Auto' }] });
  assert.equal(thingOf(auto, 'model', 'x').parts[0].sheen, undefined);
  assert.equal(thingOf(auto, 'model', 'x').parts[0].color, '#7d2c24');

  const older = grant(red, { age: 90 });
  assert.equal(older.wear.story, 'By the sea');
  assert.ok(older.wear.coats.Rust > red.wear.coats.Rust);
  const rusty = grant(older, { layers: { Rust: 12, Moss: 0 } });
  assert.equal(rusty.wear.coats.Rust, 12);
  assert.equal(grant(rusty, { age: 60 }).wear.coats.Rust, 12, 'a layer set on its own stays when the age changes');
  assert.notEqual(grant(rusty, { story: 'Forgotten' }).wear.coats.Rust, 12, 'another story starts again');
  assert.equal(grant(rusty, { story: 'Clean' }).wear, undefined);
  assert.notEqual(grant(rusty, { stains: true }).wear.seed ?? -1, rusty.wear.seed ?? -1);
  assert.ok(validFinish(rusty));
});

test('a model without a story gets one from an age, and layers alone work too', () => {
  const item = original(house);
  assert.ok(grant(item, { age: 70 }).wear.story);
  assert.deepEqual(coatsOf(grant(item, { layers: { Moss: 40 } })), { Moss: 40 });
  assert.deepEqual(grant(original(man), { layers: { Rust: 40 } }), original(man), 'nobody rusts');
  assert.equal(grant(original('tank'), { number: '24 789' }).number, '24 789');
  assert.equal(grant(item, { number: '24 789' }).number, item.number);
});

test('a wrong wish is refused with the names that would work', () => {
  const bench = handover([original(wagon), original(house), original(man)]);
  const says = (wish, pattern) => assert.match(wishProblem(bench, [wish]) ?? '', pattern);
  says({ ids: ['piece-9'], age: 5 }, /There is no “piece-9”.*“piece-1”/);
  says({ ids: ['piece-1'], paints: [{ part: 'hull', color: '#ffffff' }] }, /no part “hull”.*“body”/);
  says({ ids: ['piece-3'], story: 'Forgotten' }, /“Clean”.*“Old coat”/);
  says({ ids: ['piece-3'], layers: { Rust: 5 } }, /“Fading”/);
  says({ ids: ['piece-2'], number: '7' }, /no number plate/);
  says({ ids: ['piece-1'] }, /at least one/);
  says({ ids: [], age: 5 }, /Name the models/);
  says({ ids: ['piece-1'], paints: [{ part: 'body', sheen: 'Chrome' }] }, /“Gloss”/);
  assert.equal(wishProblem(bench, [{ ids: ['all'], story: 'Clean' }, { ids: ['piece-1'], age: 80 }]), undefined);
  assert.equal(chosen(bench.things, ['piece-2', 'piece-3']).length, 2);
});

test('what the connector sends is checked before the page uses it', () => {
  const bench = { ...handover([original(wagon)]), strokes: [{ ids: ['model'], age: 50, revision: 2 }], joined: true };
  assert.deepEqual(readBench(JSON.parse(JSON.stringify(bench))), JSON.parse(JSON.stringify(bench)));
  const bad = (change) => assert.throws(() => readBench({ ...JSON.parse(JSON.stringify(bench)), ...change }));
  bad({ scope: 'world' });
  bad({ strokes: [{ ids: ['model'], age: 500, revision: 2 }] });
  bad({ strokes: [{ ids: ['../x'], revision: 2 }] });
  bad({ strokes: [{ ids: ['model'], paints: [{ part: 'body', color: 'url(x)' }], revision: 2 }] });
  bad({ file: '../secrets.js' });
  bad({ things: Array(benchLimits.things + 1).fill(bench.things[0]) });
  assert.throws(() => readThings([bench.things[0], bench.things[0]]), 'the same id twice');
  const marked = readThings([{ ...bench.things[0], name: '<img src=x onerror=alert(1)>' }]);
  assert.ok(!/[<>]/.test(marked[0].name));
});

test('another shape keeps the paint and the weather of the model it replaces', () => {
  const red = repaint(weathered(original(house), tell(storyOf(house, 'Abandoned'), 60, {}, 12)), partsFor(original(house))[0], { color: 0x7d2c24 });
  const next = sameCoat(red, original(other));
  assert.equal(next.model, other);
  assert.equal(thingOf(next, 'model', 'x').parts[0].color, '#7d2c24');
  assert.deepEqual(next.wear, red.wear);
  // Colors that nobody has changed are those of the new shape.
  assert.deepEqual(thingOf(sameCoat(original(house), original(other)), 'model', 'x').parts, thingOf(original(other), 'model', 'x').parts);
  assert.ok(validFinish(sameCoat(red, original(man))));
  const rusty = weathered(original(house), layered(original(house), 'Rust', 60));
  assert.equal(sameCoat(rusty, original(man)).wear, undefined, 'and people take no rust from a house');
});

test('one edit takes over everything that an AI app did, and one undo brings it back', () => {
  const pose = { x: 5, y: 1, z: 25, yaw: 0.5 },
    base = initialLayout([
      { ...original(house), id: 'piece-1', pose },
      { ...original(figures['person-3'].model), id: 'person-1', style: 'person-3' },
      { ...original(house), id: 'house-1' },
    ]),
    app = new Workshop(base),
    before = app.current,
    [engine, car] = before.trains[0].cars;
  const items = {
    [engine.id]: { item: grant(engine, { age: 80 }) },
    [car.id]: { item: { ...original(wagon) } },
    'piece-1': { item: { ...original(other) }, pose: { ...pose, y: 2 } },
    'person-1': { item: grant(before.scenery[1], { story: 'Old coat', age: 50 }) },
  };
  app.commit({ type: 'remake', items });
  const [first, next] = app.current.trains[0].cars;
  assert.equal(first.wear.age, 80);
  assert.deepEqual([next.id, next.model], [car.id, wagon]);
  assert.equal(app.current.scenery[0].model, other);
  assert.match(app.current.scenery[0].id, /^piece-[2-9]$/, 'an original piece keeps its name for the starting layout');
  assert.deepEqual(app.current.scenery[0].pose, { ...pose, y: 2 });
  assert.equal(app.current.scenery[1].style, 'person-3');
  assert.equal(app.current.scenery[1].wear.story, 'Old coat');
  app.undo();
  assert.deepEqual(app.current, before);

  const refuse = (change, pattern) => assert.throws(() => preview(before, { type: 'remake', items: change }, base), pattern);
  refuse({}, /Nothing/);
  refuse({ 'house-1': { item: original(other) } }, /part of the landscape/);
  refuse({ [car.id]: { item: original(house) } }, /locomotives and wagons/);
  refuse({ 'piece-1': { item: original(wagon) } }, /building or a person/);
  refuse({ 'piece-77': { item: original(house) } }, /no longer/);
  assert.ok(isVehicle(wagon));
});

test('a new shape has to fit where the old one stood', () => {
  const base = initialLayout([{ ...original(house), id: 'piece-1', pose: { x: 5, y: 1, z: 25, yaw: 0 } }]),
    app = new Workshop(base);
  app.validateSite = (item) => (item.model === other ? 'Too close to the track' : '');
  assert.throws(() => app.commit({ type: 'remake', items: { 'piece-1': { item: original(other) } } }), /Too close/);
  assert.equal(app.current.scenery[0].model, house);
  app.commit({ type: 'remake', items: { 'piece-1': { item: grant(original(house), { age: 30 }) } } });
  assert.equal(app.current.scenery[0].wear.age, 30);
});
