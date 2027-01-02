import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { starter } from '../tools/starter.mjs';
import { compose, draftFormat, limits, newDraft, plain, readDraft } from '../src/project/draft.ts';
import { contrast, themeOf } from '../src/project/colors.ts';
import { recovery } from '../src/made/recovery.ts';
import { align, merge, reconcile } from '../src/made/reconcile.ts';
import { design } from '../src/track/design.ts';
import { initialLayout, original } from '../src/railway/layout.ts';
import { openingLayout, projects } from '../src/railway/projects.ts';

const ring = (inset, w = 2800, h = 1500) => [
  [inset, inset],
  [w - inset, inset],
  [w - inset, h - inset],
  [inset, h - inset],
];
const wish = {
  title: 'Two loops',
  tracks: [
    { id: 'outer', kind: 'loop', points: ring(0) },
    { id: 'inner', kind: 'loop', points: ring(200) },
  ],
  places: [{ id: 'station', name: 'Station', kind: 'station', track: 'outer', near: [1400, 1500], length: 500 }],
};
const result = design(wish);
function example(change = {}) {
  const draft = newDraft('two-loops-1234', 'Two loops');
  const { plan, places, crossings, findings } = result;
  draft.track = { revision: 3, plan, design: wish, places, crossings, findings };
  draft.files = { 'landscape.js': { text: 'export default () => {}', revision: 4 }, 'models/tram.js': { text: '', revision: 4 } };
  return Object.assign(draft, change);
}

test('a draft survives being saved as a file', () => {
  const draft = example({ approved: 3 });
  assert.deepEqual(readDraft(JSON.parse(JSON.stringify(draft))), JSON.parse(JSON.stringify(draft)));
});

test('a starter inherits the chosen ambience and ships recordings separately from scenery code', () => {
  assert.equal(compose(example()).ambience, 'meadow', 'Older drafts have a background too');
  const horn = { text: readFileSync('src/sound/media/whistle.mp3').toString('base64'), revision: 5 };
  const draft = example({ approved: 3, revision: 5, setting: { ambience: 'river' }, sounds: { horn } });
  const imported = starter(draft, 'canals');
  assert.equal(imported.project.ambience, 'river');
  assert.deepEqual(imported.sounds, { horn });
  assert.deepEqual(Object.keys(imported.files), Object.keys(draft.files));
  assert.ok(!imported.code.includes(horn.text));
  assert.equal(compose(example({ setting: { ambience: 'none' } })).ambience, 'none');
});

test('a file from somewhere else can’t bring markup, odd names or broken track', () => {
  const read = (change) => readDraft({ ...JSON.parse(JSON.stringify(example())), ...change });
  const draft = read({ title: '<img src=x onerror="alert(1)">', setting: { place: 'A & B &lt;b&gt;', views: [{ id: 'x', name: '<b>' }] } });
  assert.ok(!/[<>"`]/.test(JSON.stringify([draft.title, draft.setting.place, draft.setting.views[0].name]).slice(1, -1).replaceAll('"', '')));
  assert.equal(plain('Tom & Jerry'), 'Tom & Jerry');
  assert.ok(!plain('&lt;b&gt;').includes('&lt;'));
  assert.ok(!plain('abc\u202edcb').includes('\u202e'));
  assert.throws(() => read({ format: 'something-else' }), /not a Layout Yard layout/);
  assert.throws(() => read({ id: '../escape' }), /name/);
  assert.throws(() => read({ files: { '../main.js': { text: '' } } }), /Unknown scenery file/);
  assert.throws(() => read({ files: { 'models/__proto__.js': { text: '' } } }), /Unknown scenery file/);
  assert.throws(() => read({ files: { 'landscape.js': { text: 'x'.repeat(limits.total + 1) } } }), /too much/);
  const broken = structuredClone(result.plan);
  broken.lines[0].pieces = [...broken.lines[0].pieces, 'nothing'];
  assert.throws(() => read({ track: { ...example().track, plan: broken } }));
  assert.equal(draftFormat, 'layoutyard/draft@1');
});

test('scenery and its vehicles count only once the owner approved this track', () => {
  const setting = { train: ['made/tram', 'coach', 'cottage', 'no-such-thing'] };
  const waiting = compose(example({ setting }));
  assert.equal(waiting.scene.kind, 'bare');
  assert.deepEqual(waiting.service, ['coach']);
  // Approval of an earlier version doesn't carry over to a new track.
  assert.equal(compose(example({ setting, approved: 2 })).scene.kind, 'bare');
  const ready = compose(example({ setting, approved: 3 }));
  assert.equal(ready.scene.kind, 'made');
  assert.deepEqual(ready.service, ['made/tram', 'coach']);
});

test('the train on a separate loop follows the wish, or the main train', () => {
  assert.deepEqual(compose(example()).others, [{ loop: 'inner-loop' }]);
  const setting = { others: [{ track: 'inner', train: ['shunter', 'coach'], speed: 900, backwards: false }] };
  assert.deepEqual(compose(example({ setting })).others, [
    { loop: 'inner-loop', service: ['shunter', 'coach'], speed: 200, backwards: false },
  ]);
});

test('a train list from a damaged file loses only what is wrong', () => {
  const setting = { train: ['engine', 7, null, { id: 'coach' }, 'coach', 'no-such-coach'] };
  assert.deepEqual(compose(example({ setting })).service, ['engine', 'coach']);
});

test('light, views and speed stay within what the renderer can show', () => {
  const setting = {
    speed: 5000,
    light: { from: 90, height: 2, day: { sun: 'red', strength: 99, brightness: -4, mist: 9 } },
    views: [
      { id: 'gate', name: 'Gate', look: [0, 3, 0], from: [9e9, 5, 0], angle: 400 },
      { id: 'cab', name: 'Taken', look: [0, 3, 0], from: [5, 5, 0] },
      { id: 'bad', name: 'Bad', look: [0, 'x', 0], from: [5, 5, 0] },
    ],
  };
  const project = compose(example({ setting }));
  assert.equal(project.speed, 200);
  assert.deepEqual(project.look.cameras.shots.map((s) => s.id), ['gate']);
  assert.ok(project.look.cameras.shots[0].fov[0] <= 70);
  assert.ok(JSON.stringify(project.look).match(/-?\d+(\.\d+)?(e\d+)?/g).every((n) => Number.isFinite(+n)));
  assert.ok(project.look.light.sun[1] > 0);
  // A layout without views of its own shows its station.
  assert.deepEqual(compose(example()).look.cameras.shots.map((s) => s.id), ['station']);
});

test('tracking shots keep local offsets when a draft is saved and promoted to a starter', () => {
  const relative = { id: 'fly', name: 'Fly', look: [0, 0, 1], from: [2, 4, -15], follow: 'blue-1' };
  const views = [relative, { id: 'field', name: 'Field', look: relative.look, from: relative.from }];
  const draft = readDraft(JSON.parse(JSON.stringify(example({ approved: 3, setting: { views } }))));
  for (const project of [compose(draft), starter(draft, 'test-field').project]) {
    const [flight, field] = project.look.cameras.shots;
    assert.equal(flight.follow, relative.follow);
    assert.deepEqual(flight.from, relative.from);
    assert.deepEqual(flight.target, relative.look);
    assert.equal(field.follow, undefined);
    assert.equal(field.target[1], -5.4);
  }
});

test('text can be read in any colors a model picks', () => {
  let seed = 7;
  const next = () => '#' + (seed = (seed * 48271) % 2147483647).toString(16).padStart(8, '0').slice(-6);
  for (let i = 0; i < 400; i++) {
    const colors = { bar: next(), accent: next(), ...(i % 2 ? { panel: next() } : {}), ...(i % 3 ? {} : { backdrop: next() }) };
    const t = themeOf(colors);
    for (const [text, ground, least] of [
      [t.letter, t.body, 4.5],
      [t.soft, t.body, 4.4],
      [t.ink, t.panel, 7],
      [t.mute, t.panel, 4.4],
      [t.on, t.act, 4.4],
      [t['sel-on'], t.sel, 4.5],
    ])
      assert.ok(contrast(text, ground) >= least, JSON.stringify({ colors, text, ground, contrast: contrast(text, ground) }));
  }
});

const copy = (id, model, x, z, more = {}) => ({ id, model, pose: { x, y: 0, z, yaw: 0 }, ...more });
test('a model that stays in its place keeps its name when others are added before it', () => {
  const before = [copy('house-0', 'cottage', 0, 0), copy('house-1', 'station', 30, 0)];
  const now = [copy('house-0', 'shop', -20, 0), copy('house-1', 'cottage', 0.2, 0), copy('house-2', 'station', 30, 0)];
  align(now, before);
  assert.deepEqual(now.map((c) => [c.model, c.id]).slice(1), [['cottage', 'house-0'], ['station', 'house-1']]);
  assert.equal(new Set(now.map((c) => c.id)).size, 3);
});

test('new scenery keeps what the owner moved, painted and removed', () => {
  const { trains } = initialLayout([], ['engine', 'coach']),
    { rules } = projects.falkenried;
  const before = { trains, scenery: [copy('a', 'cottage', 0, 0), copy('b', 'station', 30, 0), copy('c', 'shop', 60, 0), copy('d', 'house', 90, 0)] };
  const saved = {
    version: 3,
    trains,
    scenery: [copy('a', 'cottage', 5, 5), copy('b', 'station', 30, 0, { color: 123 }), copy('d', 'house', 90, 0), copy('piece-1', 'cottage', -40, 0)],
  };
  const base = {
    ...before,
    version: 3,
    scenery: [copy('a', 'cottage', 0, 0), copy('b', 'station', 32, 1), copy('c', 'shop', 60, 0), copy('d', 'house', 91, 0), copy('e', 'mill', 120, 0)],
  };
  const next = merge(saved, before, base, () => true, (item) => item.pose, rules);
  const at = Object.fromEntries(next.scenery.map((c) => [c.id, c]));
  assert.deepEqual([at.a.pose.x, at.a.pose.z], [5, 5], 'moved by the owner');
  assert.deepEqual([at.b.color, at.b.pose.x], [123, 32], 'painted by the owner, moved by the model');
  assert.ok(!at.c, 'removed by the owner');
  assert.equal(at.d.pose.x, 91, 'left alone, so it follows the model');
  assert.ok(at.e && at['piece-1'], 'new on either side');
  assert.ok(!('season' in next));
  assert.equal(merge({ ...saved, season: 'autumn' }, before, base, () => true, (item) => item.pose, rules).season, 'autumn', 'the season is the choice of the owner');
});

test('a new design keeps the trains that the owner changed, added and took off', () => {
  const { rules } = projects.lapland,
    start = openingLayout(projects.lapland),
    [first, second] = start.trains,
    engine = (id, model = 'shunter') => ({ ...original(model), id }),
    on = second.stand.on;
  const design = { ...start, trains: [{ ...first, cars: [engine('car-1', 'electric'), engine('car-2', 'coach')] }, { ...second, cars: [engine('car-3', 'branch')] }] };
  const go = (trains, base = design) => merge({ ...start, trains }, start, base, (model) => model !== 'timber', () => undefined, rules).trains;
  const models = (trains) => trains.map((t) => [t.id, ...t.cars.map((c) => c.model)]);
  assert.deepEqual(models(go(start.trains)), models(design.trains), 'untouched trains follow the design');
  // A longer first train renames the cars of the next one. That is no change.
  const longer = [{ ...first, cars: [...first.cars, engine('car-40', 'coach')] }, { ...second, cars: second.cars.map((c, i) => ({ ...c, id: 'car-' + (50 + i) })) }];
  assert.deepEqual(models(go(longer)), [['train-1', ...longer[0].cars.map((c) => c.model)], ['train-2', 'branch']]);
  // One of the owner's own, and none on the loop that they cleared
  const own = { id: 'train-3', cars: [engine('car-1')], stand: { on, front: 500, facing: -1 } };
  const kept = go([first, own]);
  assert.deepEqual(models(kept), [['train-1', 'electric', 'coach'], ['train-3', 'shunter']]);
  assert.equal(new Set(kept.flatMap((t) => t.cars.map((c) => c.id))).size, 3);
  // A loop or a model that is gone takes its train along.
  assert.equal(go([...start.trains, { ...own, stand: { ...own.stand, on: 'old-loop' } }]).length, 2);
  assert.equal(go([...start.trains, { ...own, cars: [engine('car-90', 'timber')] }]).length, 2);
});

test('values of the wrong kind can’t stop the start page or hang a drawing', () => {
  const again = (change) => {
    const draft = JSON.parse(JSON.stringify(example()));
    change(draft);
    return readDraft(draft);
  };
  const odd = { toString: 1, valueOf: 1 };
  const draft = again((d) => {
    d.setting = { place: odd, era: 7, description: ['x'], light: { day: null }, views: [null, { id: 'gate', name: odd }], suggestions: 'none' };
    d.track.places = [null, { id: 'gate', name: odd, kind: 'station', x: 0, z: 0, height: 34, degrees: 0, length: 400 }, { id: 'lost', x: 'left' }];
    d.latest = odd;
    d.by = odd;
  });
  assert.equal(draft.setting.place, undefined);
  assert.deepEqual(draft.track.places.map((p) => p.name), ['gate']);
  const { place, era, description, title } = compose(draft);
  for (const value of [place, era, description, title, draft.track.places[0].name]) assert.equal(typeof value, 'string');

  const plan = (change) => () => again((d) => change(d.track.plan));
  assert.throws(plan((p) => (p.turnouts = { x: { sku: 24611, drawn: [1e4, 360] } })), /damaged/);
  assert.throws(plan((p) => (p.outline = [[-1e9, 0], [1e9, 0], [0, 1e9]])), /damaged/);
  assert.throws(plan((p) => (p.lines[0].pieces = Array(70_000).fill(24360))), /damaged/);
  assert.throws(plan((p) => (p.bridges = [{ line: p.lines[0].id, from: 0, to: 100, bays: 1e4 }])), /damaged/);
  assert.throws(plan((p) => (p.title = odd)), /damaged/);
});

test('a multiline starter title remains data inside the generated TypeScript', () => {
  const title = 'North Yard\nSouth Yard';
  const { code, project } = starter(example({ approved: 3, title }), 'north');
  assert.equal(project.title, title);
  assert.ok(code.includes('North Yard\\nSouth Yard'));
  assert.ok(!code.includes(title));
});

test('a parked wagon without a place of its own keeps its name', () => {
  const parked = () => ({ ...copy('siding', 'timber', 0, 0), pose: undefined }),
    scenery = [copy('station-2', 'station', 0, 0.2), parked()];
  align(scenery, [parked(), copy('station-1', 'station', 0, 0)]);
  assert.deepEqual(scenery.map((s) => s.id), ['station-1', 'siding']);
});

test('a preview and a failed baseline write both leave the previous arrangement intact', () => {
  const base = initialLayout([], ['engine']);
  // The baseline of an earlier version of the app
  const before = { train: base.trains[0].cars, scenery: [copy('station-1', 'station', 0, 0)] };
  const saved = { ...base, scenery: [copy('station-1', 'station', 0, 0, { color: 123 })] };
  const entries = { railway: JSON.stringify(saved), 'railway.base': JSON.stringify(before) };
  const original = { ...entries };
  const store = {
    getItem: (key) => entries[key],
    setItem(key, value) {
      if (key.endsWith('.base')) throw Error('Storage full');
      entries[key] = value;
    },
  };
  const next = reconcile(store, { ...projects.falkenried.rules, key: 'railway' }, base, {}, () => true);
  next.setItem('railway', 'a preview edit');
  assert.deepEqual(entries, original);
  assert.throws(next.commit, /Storage full/);
  assert.deepEqual(entries, original);
});

test('renderer recovery tries the previous scenery only on the same track and stops after the bare view', () => {
  const draft = example({ revision: 6, approved: 3 });
  const working = { track: 3, revision: 5, files: draft.files };
  const kept = { id: draft.id, draft, working };
  let reloads = 0;
  const store = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => store.get(key),
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  };
  globalThis.location = { reload: () => reloads++ };
  try {
    assert.equal(recovery(kept).skip, false);
    assert.ok(recovery(kept).retry());
    assert.equal(recovery(kept).skip, true);
    assert.equal(recovery(kept).previous, working.files);
    assert.ok(recovery(kept).retry());
    assert.equal(recovery(kept).previous, undefined);
    assert.equal(recovery(kept).retry(), false);
    assert.equal(reloads, 2);
    draft.revision++;
    draft.track.revision++;
    assert.equal(recovery(kept).skip, false);
    assert.equal(recovery(kept).previous, undefined);
    recovery(kept).ready();
    assert.equal(store.size, 0);
  } finally {
    delete globalThis.sessionStorage;
    delete globalThis.location;
  }
});

test('only unusable station hints are skipped when the track itself is sound', () => {
  const draft = structuredClone(example());
  const station = draft.track.places[0];
  draft.track.places.push({ ...station, length: 10_000 }, { ...station, id: ['station'] }, { ...station, length: -1 });
  assert.deepEqual(readDraft(draft).track.places, [station]);
  draft.track.plan.outline[0] = ['left', 2];
  assert.throws(() => readDraft(draft), /track.*damaged/);
});

test('a damaged stored baseline cannot rename pieces on a fresh table', () => {
  const base = initialLayout([copy('station-1', 'station', 0, 0)], ['engine']);
  const before = structuredClone(base);
  before.scenery[0].id = ['station-8'];
  const store = { getItem: (key) => JSON.stringify(key.endsWith('.base') ? before : base), setItem() {} };
  const changes = reconcile(store, projects.falkenried.rules, base, {}, () => true);
  assert.equal(base.scenery[0].id, 'station-1');
  assert.deepEqual(JSON.parse(changes.getItem()), base);
});
