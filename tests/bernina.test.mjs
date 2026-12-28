import test from 'node:test';
import assert from 'node:assert/strict';
import { builtIn, catalog, swiss, isEngine, modelIds, isScenery } from '../src/railway/catalog.ts';
import { Workshop, original, initialLayout, readTrains, trainLength } from '../src/railway/layout.ts';
import { track, railTop, consist, offsets, pose, truckPose } from '../src/railway/line.ts';
import { activeProject, projects, startingTrain } from '../src/railway/projects.ts';
import { Drive, bufferMargin, mm } from '../src/track/drive.ts';
import { runs, routeNames, onLink, makeRoute } from '../src/track/plan.ts';
import {
  RouteService,
  unit,
  singleLoop,
  trackOf,
  trackHeight,
  world,
  configure,
  setStart,
  extent,
} from '../src/track/running.ts';
import { Snowfield, inside, homeSites, platformY, stream, piste } from '../src/alps/terrain.ts';
import { MountainPlots } from '../src/alps/plots.ts';
import { followShot } from '../src/alps/follow.ts';

const near = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, a + ' should be within ' + tol + ' of ' + b);
const cars = startingTrain('bernina');
const field = new Snowfield();
const plots = new MountainPlots(field);

test('the two starters keep different trains, finishes and scenery in browser storage', () => {
  const db = new Map();
  const store = { getItem: (k) => db.get(k) ?? null, setItem: (k, value) => db.set(k, value) };
  const open = (id) => {
    const project = projects[id];
    return new Workshop(
      initialLayout([], project.service),
      store,
      id === 'bernina' ? plots.validate : undefined,
      project.rules,
    );
  };
  const a = open('falkenried'),
    b = open('bernina');
  assert.equal(activeProject(new URLSearchParams()), 'falkenried');
  assert.deepEqual(
    b.current.trains[0].cars.map((c) => c.model),
    ['allegra', 'allegraCentre', 'allegraTail', 'berninaFirst', 'berninaSecond'],
  );
  assert.equal(Object.keys(swiss).filter(isEngine).length, 3);
  assert.equal(Object.keys(swiss).filter((id) => !isEngine(id)).length, 6);
  a.commit({ type: 'replace', id: 'car-1', item: original('re460') });
  b.commit({ type: 'replace', id: 'car-1', item: original('albula') });
  b.commit({ type: 'insert', train: 'train-1', item: original('regio'), at: 3 });
  b.commit({
    type: 'finish',
    id: 'car-4',
    item: { ...original('berninaFirst'), color: 0xaf3913, number: 'Api 1302' },
  });
  const skier = original('skier');
  b.commit({ type: 'place', item: skier, pose: plots.suggest(skier, []).pose });
  assert.equal(db.size, 2);
  for (const id of ['falkenried', 'bernina']) {
    const app = id === 'bernina' ? b : a,
      project = projects[id];
    const loaded = open(id);
    assert.ok(!loaded.warning);
    assert.deepEqual(loaded.current, app.current);
    const defaultLayout = initialLayout([], project.service);
    const saved = db.get(project.rules.key);
    assert.deepEqual(readTrains(saved, defaultLayout, project.rules), app.current.trains);
    for (const bad of ['{', '{"train":[]}', '{"trains":[]}', JSON.stringify({ train: [original('skier')] })]) {
      assert.deepEqual(readTrains(bad, defaultLayout, project.rules), defaultLayout.trains);
    }
  }
});

const oval = trackOf(singleLoop);
test('Single Loop uses the same rail path and engine position in metres and table millimetres', () => {
  const drive = new Drive(oval);
  for (let s = -760; s < 700; s += 0.35) {
    const p = track(s),
      q = world(drive.route.at(s * mm));
    for (const k of ['x', 'z', 'dx', 'dz']) near(p[k], q[k]);
    near(drive.route.at(s * mm).y * unit + trackHeight(drive), railTop);
  }
  drive.select('short');
  assert.equal(drive.route, oval.route('station'));
  assert.equal(drive.pending, undefined);
});

test('front buffer position, selected route, wait for a free turnout and travel direction survive the handoff', () => {
  for (const route of Object.keys(routeNames)) {
    const query = new URLSearchParams({
      route,
      front: String(runs.pass.length + 50),
      speed: '31',
      reverse: '',
      still: '',
      pending: 'transfer',
    });
    const bare = new Drive();
    configure(bare, cars);
    setStart(bare, query);
    const scene = new RouteService(cars, query);
    assert.equal(scene.drive.route.name, route);
    near(scene.drive.front, bare.front);
    near(scene.drive.size, trainLength(cars) * mm);
    assert.equal(scene.speed, 31);
    assert.equal(scene.direction, -1);
    assert.equal(scene.paused, true);
    assert.equal(scene.drive.pending, route === 'transfer' ? undefined : 'transfer');
    const expected = world(bare.route.at(bare.front - (catalog.allegra.length * mm) / 2));
    const rendered = scene.path(scene.distance);
    for (const key of ['x', 'z', 'y', 'dx', 'dz', 'pitch']) near(expected[key], rendered[key]);
    scene.advance(1);
    near(scene.drive.front, bare.front);
    scene.paused = false;
    for (let i = 0; i < 60; i++) scene.advance(0.05);
    assert.equal(scene.drive.route.name, 'transfer');
    assert.equal(scene.drive.pending, undefined);
  }
});

test('both sidings stop at their own buffers, then reverse all five cars together', () => {
  for (const route of ['high', 'short']) {
    const scene = new RouteService(cars, new URLSearchParams({ route }));
    let stopped = false,
      reverse = false;
    for (let i = 0; i < 900; i++) {
      scene.advance(1 / 30);
      const d = scene.drive;
      assert.ok(d.front >= d.size + 5 && d.front <= d.route.length - bufferMargin + 1e-6);
      if (d.wait && d.direction === 1) {
        near(d.front, d.route.length - bufferMargin);
        stopped = true;
      }
      if (d.direction < 0 && d.front < d.route.length - 150) {
        reverse = true;
        d.select('bypass');
        assert.equal(d.route.name, route);
        break;
      }
    }
    assert.ok(stopped && reverse);
    for (let j = 0; j < 800 && scene.drive.pending; j++) scene.advance(0.05);
    assert.equal(scene.drive.route.name, 'bypass');
    assert.ok(scene.drive.clear);
  }
});

test('a long train can always clear the points, including after a restart', () => {
  const w = new Workshop(
    initialLayout([], projects.bernina.service),
    undefined,
    undefined,
    projects.bernina.rules,
  );
  const append = () =>
    w.commit({ type: 'insert', train: 'train-1', item: original('intercity'), at: w.current.trains[0].cars.length });
  for (let i = 0; i < 24; i++) append();
  assert.throws(append, /junction/);
  const drive = new Drive();
  configure(drive, w.current.trains[0].cars);
  drive.select('short');
  drive.restart();
  assert.ok(drive.clear);
  assert.equal(drive.route.name, 'short');
  drive.seek(0);
  near(drive.front, drive.size + 5);
});
test('all Swiss vehicles remain on their trucks through curves, grade transitions and crossovers', () => {
  const stock = Object.values(swiss),
    distance = offsets(stock);
  for (const name of ['station', 'transfer', 'bypass']) {
    const route = makeRoute(name),
      path = (s) => world(route.at(s * mm));
    let climb = false,
      descent = false;
    for (let s = 0; s < route.length * unit; s += 0.765) {
      const frames = consist(s, stock, distance, path);
      for (const [i, p] of frames.entries()) {
        const spec = stock[i];
        if (p.pitch > 0.02) climb = true;
        if (p.pitch < -0.02) descent = true;
        assert.ok(Math.abs(p.pitch) < 0.05);
        near(Math.hypot(p.dx, p.dz), 1);
        for (const sign of [-1, 1]) {
          const pivot = (sign * spec.wheelbase) / 2;
          const truck = truckPose(s - distance[i], p, pivot, spec.truckSpan);
          assert.ok(Math.abs(truck.x - pivot) < 0.111);
          assert.ok(Math.abs(truck.y) < 0.035);
          assert.ok(Math.abs(truck.z) < 0.078);
          assert.ok(Math.abs(truck.yaw) < 0.274);
        }
      }
    }
    assert.ok(climb && descent);
  }
});
test('the L-shaped alpine table excludes the cutout, stream and rail cuts from placement', () => {
  near(extent.x, projects.bernina.rules.x);
  near(extent.z, projects.bernina.rules.z);
  assert.ok(!inside(20, 54));
  const item = original('skier');
  assert.match(plots.inspect(item, [], 20, 54, 0).issue, /table/);
  assert.match(plots.inspect(item, [], stream(27), 27, 0).issue, /river/);
  assert.match(plots.inspect(item, [], 0, 3.37, 0).issue, /track/);
  near(plots.level(-2, 8.2), platformY);
  for (const [x, z, r, h] of homeSites) {
    near(plots.level(x, z), h, 0.055);
    assert.equal(plots.inspect(original('chalet'), [], x, z, r).issue, '');
  }
  for (const id of modelIds.filter(isScenery)) {
    const survey = plots.suggest(original(id), []);
    // The mountain leaves no room for some large buildings from other layouts.
    if (builtIn.has(id)) assert.ok(!survey.issue, id + ' ' + survey.issue);
    else assert.ok(!survey.issue || /no clear spot/.test(survey.issue), id + ' ' + survey.issue);
  }
  for (const z of [21, 29, 39, 47])
    assert.ok(plots.level(piste(z), z) > plots.level(piste(z + 2), z + 2));
});

test('snow stays below the sleepers along every route, including the lower deck of each crossing', () => {
  for (const run of Object.values(runs))
    for (let s = 0; s <= run.length; s += 5) {
      const p = world(onLink(run, s));
      for (const d of [-1.6, 0, 1.6]) {
        const x = p.x - d * p.dz,
          z = p.z + d * p.dx;
        assert.ok(inside(x, z));
        assert.ok(field.at(x, z).y < p.y - 0.46, run.id + ' at ' + s);
      }
    }
});

test('Follow eases through the pass with bounded tilt, even at 60 km/h', () => {
  const hz = 60,
    step = 60 / 3.6 / hz,
    degrees = 180 / Math.PI;
  for (const id of Object.keys(routeNames)) {
    const route = makeRoute(id);
    for (const lead of [true, false]) {
      const shot = (s) => followShot(route, s, lead);
      assert.ok(shot(124).tilt * degrees < 16, 'low view on the viaduct');
      near(shot(240).tilt, shot(467).tilt);
      let prev = shot(0),
        lastRate,
        travel = 0;
      for (let s = step; s < route.length * unit; s += step) {
        const next = shot(s);
        const delta = (next.tilt - prev.tilt) * degrees;
        const rate = delta * hz;
        travel += Math.abs(delta);
        assert.ok(Math.abs(rate) < 8, id + ' tilt at ' + s);
        if (lastRate !== undefined)
          assert.ok(Math.abs(rate - lastRate) * hz < 7, id + ' tilt acceleration at ' + s);
        const turn = next.bearing - next.heading - (prev.bearing - prev.heading);
        assert.ok(
          Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * degrees * hz < 50,
          id + ' turn at ' + s,
        );
        prev = next;
        lastRate = rate;
      }
      assert.ok(travel < 145, id + ' repeatedly tilts up and down');
    }
  }
});

test('queued routes and trailing cars across the lap boundary preserve the Follow angle', () => {
  const station = makeRoute('station');
  function same(a, b) {
    for (const key of ['heading', 'bearing', 'tilt', 'trail', 'range']) near(a[key], b[key]);
  }
  for (const id of Object.keys(routeNames)) {
    const route = makeRoute(id);
    for (const s of [0, 5, 15, runs.pass.length * unit - 8, runs.pass.length * unit])
      same(followShot(route, s, true), followShot(station, s, true));
    if (route.closed)
      for (const s of [-152, -47, -38, -1, 0, 7])
        same(followShot(route, s, false), followShot(route, s + route.length * unit, false));
  }
});

test('the default view of the locomotive and panorama coach clears the mountains', () => {
  for (const id of Object.keys(routeNames)) {
    const route = makeRoute(id);
    const path = (s) => world(route.at(s * mm));
    for (const lead of [true, false]) {
      const stock = catalog[cars[lead ? 0 : 3].model];
      for (
        let s = 0;
        s < route.length * unit - (route.closed ? 0 : stock.length / 2 + bufferMargin * unit);
        s += 1
      ) {
        const p = pose(s, stock.wheelbase, path);
        const { heading, bearing, tilt, trail, range } = followShot(route, s, lead);
        const dx = Math.cos(bearing - heading) * Math.cos(tilt),
          dz = Math.sin(bearing - heading) * Math.cos(tilt);
        for (let d = range; d > 0; d -= 1) {
          const x = p.x - p.dx * trail + d * dx,
            z = p.z - p.dz * trail + d * dz;
          if (!inside(x, z)) continue;
          const clearance = p.y + 2.192 + d * Math.sin(tilt) - plots.level(x, z);
          assert.ok(clearance > (d === range ? 0.49 : 0), id + ' obstruction at ' + s);
        }
      }
    }
  }
});
