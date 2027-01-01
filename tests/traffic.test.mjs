import assert from 'node:assert/strict';
import test from 'node:test';
import { itemOf, railway } from './railway-table.mjs';
import { catalog } from '../src/railway/catalog.ts';
import { leadOf } from '../src/railway/layout.ts';
import { separateLoops, unit } from '../src/track/network.ts';
import { Dispatcher } from '../src/play/dispatcher.ts';
import { mm } from '../src/track/drive.ts';

const starters = ['falkenried', 'bernina', 'lapland', 'kyoto', 'montana'];
// With a roundhouse, whose engines have a timetable of their own
const all = [...starters, 'falkenried-1945'];
const engineOf = ({ trains }) => trains[0].cars[leadOf(trains[0].cars)].model;
const wagonOf = ({ trains }) => trains[0].cars.find((c) => catalog[c.model].kind === 'Wagons').model;
// Numbers that look random and are the same in every run
const dice = (seed) => () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;

test('starters run as they came: one train on the timetable, one on every other loop', () => {
  for (const id of starters) {
    const table = railway(id),
      { traffic, line } = table;
    assert.equal(traffic.drivers.length, 1 + separateLoops(line).length, id);
    assert.equal(traffic.drivers[0], traffic.main, id);
    assert.ok(table.moved(20).every((far) => far > 10), id);
    assert.ok(traffic.drivers.every((d) => !d.together && !d.parked), id);
  }
});

test('trains that are added to any loop keep moving and never touch', () => {
  for (const id of all)
    for (const party of railway(id).parties.filter((p) => !p.startsWith('line:')))
      for (const more of [1, 3]) {
        const table = railway(id),
          at = `${id}, ${party}, ${more} more`;
        for (let i = 0; i < more; i++) table.add([engineOf(table.base)], party, 0.2 + 0.23 * i);
        const { drivers } = table.traffic;
        assert.equal(drivers.length, table.base.trains.length + more, at);
        assert.equal(table.contact(), undefined, at);
        table.moved(60);
        let touched;
        const far = drivers.map(() => 0);
        table.run(240, () => {
          touched ??= table.contact();
          drivers.forEach((d, i) => (far[i] += d.now / 3.6 / 30));
        });
        assert.equal(touched, undefined, at);
        far.forEach((m, i) => assert.ok(drivers[i].home || m > 240, `${at}: ${drivers[i].name} went ${m.toFixed()} m`));
      }
});

// The app refuses a car that has no room, and changes nothing.
const full = /would touch|overlap|too short|must fit/;
test('trains keep apart whatever their drivers do', () => {
  for (const [n, id] of all.entries())
    for (const seed of [77, 1131, 2310, 2883]) {
      const table = railway(id),
        { traffic } = table,
        roll = dice(seed + n * 7),
        pick = (list) => list[Math.floor(roll() * list.length)];
      for (let round = 0; round < 60; round++) {
        const d = pick(traffic.drivers),
          what = Math.floor(roll() * 9);
        try {
          if (what < 2 && traffic.drivers.length < 7)
            table.add(roll() < 0.8 ? [engineOf(table.base), wagonOf(table.base)] : [wagonOf(table.base)], pick(table.parties), roll() * 0.99);
          else if (what === 2 && table.layout.trains.length > 1) table.edit({ type: 'scrap', id: pick(table.layout.trains).id });
          else if (what === 3) d.running = !d.running;
          else if (what === 4) d.direction = -d.direction;
          else if (what === 5) d.speed = 5 + roll() * 90;
          else if (what === 6 && table.yard.points.length) traffic.choose(pick(table.yard.points));
          else if (what === 7) d.seek(roll() * 900);
          else table.edit({ type: 'insert', train: pick(table.layout.trains).id, at: 1, item: itemOf(wagonOf(table.base)) });
        } catch (error) {
          assert.match(error.message, full);
        }
        let touched = table.contact();
        const where = `${id}, seed ${seed}, round ${round}, after ${what}`;
        assert.equal(touched, undefined, where);
        table.run(4, () => (touched ??= table.contact()));
        assert.equal(touched, undefined, where + ', later');
      }
    }
});

test('a train on a siding stands clear of the points, also when it grows', () => {
  const table = railway('lapland'),
    { box } = table.traffic;
  const id = table.add(['tank'], 'line:down', 0);
  for (let i = 0; i < 12; i++) {
    try {
      table.edit({ type: 'insert', train: id, at: 1, item: itemOf('coach') });
    } catch (error) {
      assert.match(error.message, full);
      break;
    }
    assert.equal(box.fouls(box.runners.at(-1), box.loops), false, i + 2 + ' cars');
  }
  assert.ok(table.layout.trains.at(-1).cars.length > 2);
});

test('trains on a full loop close up when one of them grows', () => {
  const table = railway('falkenried'),
    { traffic } = table;
  let cars = 0;
  while (table.add([wagonOf(table.base)], 'main', 0.5));
  for (;;)
    try {
      table.edit({ type: 'insert', train: table.layout.trains[cars++ % table.layout.trains.length].id, at: 1, item: itemOf(wagonOf(table.base)) });
      assert.equal(table.contact(), undefined, 'after car ' + cars);
    } catch (error) {
      assert.match(error.message, full);
      break;
    }
  assert.ok(traffic.trains.length > 3 && cars > 3, traffic.trains.length + ' trains, ' + cars + ' cars');
});

test('trains on one loop go the same way round, and turn together', () => {
  const table = railway('bernina');
  table.add([engineOf(table.base)], 'main');
  const { drivers } = table.traffic;
  assert.ok(drivers.every((d) => d.together && d.direction === 1));
  drivers[1].direction = -1;
  assert.deepEqual(drivers.map((d) => d.direction), [-1, -1]);
  assert.ok(table.moved(40).every((far) => far > 50));
});

test('pausing one train leaves the others to the signals', () => {
  const table = railway('bernina');
  table.add([engineOf(table.base)], 'main');
  const [first, second] = table.traffic.drivers;
  second.running = false;
  table.moved(12);
  assert.ok(table.moved(4)[1] < 0.5);
  assert.equal(second.note, '');
  // The first one comes up behind it and waits there.
  table.moved(200);
  assert.ok(table.moved(10)[0] < 1);
  assert.ok(['Red signal', 'Track taken'].includes(first.note), first.note);
  assert.equal(table.contact(), undefined);
  second.running = true;
  table.moved(30);
  assert.ok(table.moved(30).every((far) => far > 50));
});

test('a table that stands still starts with one train, and paused trains stay where they are', () => {
  for (const chosen of [0, 1]) {
    const table = railway('lapland', { still: true }),
      { drivers } = table.traffic;
    assert.deepEqual(drivers.map((d) => [d.running, d.now]), drivers.map(() => [false, 0]));
    drivers[chosen].running = true;
    assert.equal(table.table.still, false);
    assert.ok(table.moved(3).every((far) => far > 1));
  }
  const table = railway('lapland'),
    { drivers } = table.traffic;
  drivers[0].running = false;
  // Build stops the table and lets it go again.
  table.table.still = true;
  assert.ok(drivers.every((d) => !d.now));
  table.table.still = false;
  const [first, second] = table.moved(3);
  assert.ok(first === 0 && second > 1);
});

test('a train without an engine stays parked and says why', () => {
  const table = railway('falkenried');
  table.add([wagonOf(table.base)], 'main');
  const [first, cars] = table.traffic.drivers;
  assert.match(cars.parked, /engine/);
  assert.equal(cars.note, 'No engine');
  cars.running = true;
  assert.equal(cars.running, false);
  // The other one goes to and fro in front of it.
  let turns = 0,
    way = first.direction;
  const before = cars.distance;
  table.run(120, () => {
    if (first.direction !== way) turns++;
    way = first.direction;
  });
  assert.ok(turns >= 2, String(turns));
  assert.equal(cars.distance, before);
  assert.equal(table.contact(), undefined);
});

test('a train keeps its place, speed and pause when others come and go', () => {
  const table = railway('montana'),
    { traffic } = table;
  table.moved(20);
  const main = traffic.drivers[0],
    [{ x, z }] = main.train.frames;
  main.speed = 21;
  main.paused = true;
  const near = (d, what) => {
    const [f] = d.train.frames;
    assert.ok(Math.hypot(f.x - x, f.z - z) < 0.3, what);
    assert.deepEqual([d.speed, d.paused], [21, true], what);
  };
  const added = table.add([engineOf(table.base)], 'main');
  assert.notEqual(traffic.drivers[0], main);
  near(traffic.drivers[0], 'with another one');
  table.edit({ type: 'scrap', id: added });
  assert.equal(traffic.drivers[0], traffic.main);
  near(traffic.drivers[0], 'alone again');
});

test('coupling a car behind the engine leaves the engine where it is', () => {
  for (const id of ['falkenried', 'montana']) {
    const table = railway(id),
      { train } = table.traffic.drivers[0],
      [{ x, z }] = train.frames;
    table.edit({ type: 'insert', train: 'train-1', at: 1, item: itemOf(wagonOf(table.base)) });
    assert.ok(Math.hypot(train.frames[0].x - x, train.frames[0].z - z) < 0.05, id);
    // Another engine in front of it: the first one still doesn't move.
    table.edit({ type: 'insert', train: 'train-1', at: 0, item: itemOf(engineOf(table.base)) });
    assert.ok(Math.hypot(train.frames[1].x - x, train.frames[1].z - z) < 0.05, id);
  }
});

test('a train on a siding stays there on Automatic and leaves the points free', () => {
  const table = railway('montana'),
    siding = table.room([engineOf(table.base)], 'main').filter(({ run }) => run.id === 'yard2');
  assert.ok(siding.length > 0);
  table.edit({ type: 'add', item: itemOf(engineOf(table.base)), stand: siding[0].stand });
  const parked = table.traffic.drivers.at(-1);
  assert.equal(parked.note, 'Parked');
  assert.match(parked.parked, /siding/);
  // The timetable still has the main line for itself.
  assert.equal(table.traffic.drivers[0], table.traffic.main);
  assert.ok(table.moved(60)[0] > 200);
  // Its own track is taken.
  const over = table.yard.points.map((p) => table.traffic.choose(p));
  assert.ok(over.some(({ refused }) => refused?.includes('stands on the other track')), JSON.stringify(over));
});

test('every place that is offered for a new train is free', () => {
  for (const id of starters) {
    const table = railway(id),
      models = [engineOf(table.base)],
      berths = table.room(models);
    assert.ok(berths.length > 20, id);
    for (const part of [0, 0.13, 0.5, 0.77, 0.999]) {
      const one = railway(id);
      one.add(models, undefined, part);
      const { x, z } = berths[Math.floor(berths.length * part)].at,
        [f] = one.traffic.drivers.at(-1).train.frames;
      assert.ok(Math.hypot(f.x - x, f.z - z) < 1.5, `${id} at ${part}`);
      assert.equal(one.contact(), undefined, id);
    }
  }
});

test('the points follow a route once the trains are clear of them', () => {
  const table = railway('bernina'),
    { traffic, yard } = table;
  table.add([engineOf(table.base)], 'main');
  const before = traffic.route.name,
    points = yard.points.find((p) => p.legs.some((run) => run.id === 'bypass'));
  const { route, refused } = traffic.choose(points);
  assert.equal(refused, undefined);
  assert.equal(route, 'bypass');
  let touched;
  table.run(90, () => (touched ??= table.contact()));
  assert.equal(touched, undefined);
  assert.notEqual(traffic.route.name, before);
  assert.equal(traffic.route.next, undefined);
  assert.ok(table.moved(60).every((far) => far > 100));
  assert.ok(unit > 0);
});

// What Manual does with the trains: every one goes on as it was, on a dispatcher of its own.
function manual({ traffic, yard }) {
  const box = new Dispatcher(yard, traffic.box.scene),
    hands = traffic.give();
  const trains = hands.map(({ train, runner: from, speed, running }) => {
    const runner = box.add(train.stock);
    runner.take(from);
    Object.assign(runner, { running, target: speed });
    box.fit(runner);
    return runner;
  });
  return { box, trains, back: () => traffic.take(hands.map((hand, i) => ({ ...hand, runner: trains[i], running: trains[i].running }))) };
}
// Where the middle of every train is
const middles = (box) => box.runners.map((runner) => box.scene(runner.at(runner.low + runner.size / 2)));
const apart = (a, b) => a.map((p, i) => Math.hypot(p.x - b[i].x, p.z - b[i].z));

test('no train jumps when the signals change to Manual and back', () => {
  for (const id of all)
    for (const seconds of [0.5, 17, 64]) {
      const table = railway(id),
        { box } = table.traffic;
      table.run(seconds);
      const before = middles(box),
        speeds = table.traffic.drivers.map((d) => Math.abs(d.now)),
        { box: own, trains, back } = manual(table);
      assert.ok(apart(before, middles(own)).every((far) => far < 0.01), id + ' to Manual after ' + seconds);
      trains.forEach((r, i) => assert.ok(Math.abs((r.speed / mm) * 3.6 - speeds[i]) < 0.5, id + ' ' + i + ' keeps its speed'));
      back();
      assert.ok(apart(before, middles(box)).every((far) => far < 0.01), id + ' to Automatic after ' + seconds);
    }
});

test('the signals take the trains over wherever the player has left them', () => {
  for (const id of all)
    for (const seed of [3, 11, 29]) {
      const table = railway(id),
        { yard, traffic } = table,
        random = dice(seed);
      table.run(5 + 20 * random());
      const { box, trains, back } = manual(table);
      // This player turns points and trains all the time, and the signals help so that none of them crash.
      box.auto = true;
      for (let t = 0; t < 90; t += 1 / 30) {
        box.step(1 / 30);
        if (random() < 0.02 && yard.points.length) {
          const points = yard.points[Math.floor(random() * yard.points.length)];
          if (!box.busy(points)) yard.turn(points);
        }
        if (random() < 0.004) trains[Math.floor(random() * trains.length)].gear *= -1;
      }
      back();
      assert.equal(table.contact(), undefined, id + ' ' + seed);
      for (let t = 0; t < 120; t += 5) {
        table.run(5);
        assert.equal(table.contact(), undefined, id + ' ' + seed + ' after ' + t);
      }
      const far = table.moved(60);
      assert.ok(traffic.drivers.every((d, i) => d.parked || d.together || table.project.line.turntables?.length || far[i] > 30), id + ' ' + seed + ': ' + far.map(Math.round));
    }
});

const touching = (box) => box.runners.some((a, i) => box.runners.some((b, j) => j > i && box.contact(a, b)));
test('the train goes on from where somebody left it on the plan', () => {
  for (const id of all) {
    const { traffic, run, project } = railway(id),
      { box } = traffic,
      random = dice(7);
    for (const { id: route } of project.line.routes)
      for (const direction of [1, -1]) {
        run(3 + 9 * random());
        const { length, closed } = project.line.route(route),
          front = length * (closed ? random() : 0.9),
          others = middles(box).slice(1);
        if (!traffic.meet({ route, front, direction })) {
          assert.ok(traffic.drivers.length > 1, id + ' ' + route + ' is refused only for another train');
          continue;
        }
        const { place, direction: now } = traffic.main;
        assert.equal(place.route.name, route);
        assert.ok(Math.abs(place.front - front) < 1, id + ' ' + route + ' stands where the plan had it');
        assert.equal(Math.sign(now), direction);
        assert.ok(apart(others, middles(box).slice(1)).every((far) => far < 0.01), 'the others stay');
        assert.ok(!touching(box), id + ' ' + route + ' touches nobody');
      }
    run(40);
    assert.ok(!touching(box), id + ' runs on');
  }
});
test('a restart keeps the route that somebody chose', () => {
  let tried = 0;
  for (const id of all) {
    const { traffic, run, project } = railway(id),
      { service } = traffic;
    if (!traffic.main || !service) continue;
    for (const { id: route } of project.line.routes) {
      run(7);
      service.drive.select(route);
      const chosen = service.drive.pending ?? service.drive.route.name;
      assert.equal(chosen, route);
      traffic.home();
      assert.equal(service.drive.pending ?? service.drive.route.name, route, id + ' ' + route);
      assert.equal(traffic.main.place.front, service.drive.front);
      assert.ok(Math.abs(traffic.main.distance + service.half - service.drive.front * unit) < 0.01, id + ' stands where its timetable has it');
      assert.ok(!touching(traffic.box));
      tried++;
    }
  }
  assert.ok(tried > 4, 'Bernina has a choice of routes');
});
