import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from '../src/railway/catalog.ts';
import { projects } from '../src/railway/projects.ts';
import { placed, unit } from '../src/track/running.ts';
import { Yard, legOf, otherRoute, placeSignals, reversedRoute } from '../src/play/yard.ts';
import { Dispatcher } from '../src/play/dispatcher.ts';
import { Rails, postRoom } from '../src/play/rails.ts';
import { Pileup } from '../src/play/pileup.ts';

const cars = (...ids) => ids.map((id) => catalog[id]);
const freight = cars('shunter', 'tank', 'van', 'timber');
function play(id) {
  const { line } = projects[id],
    yard = new Yard(line),
    scene = placed(line),
    rails = new Rails(line, scene);
  placeSignals(yard, (run, s, side) => postRoom(rails, scene(line.sample(run, s)), side, { run, s }));
  return { line, yard, box: new Dispatcher(yard, scene), rails };
}
function run(box, seconds, each = () => {}) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    box.step(1 / 60);
    each(t);
  }
}
const types = (box) => box.events.map((e) => e.type);

test('Signals stand beside every layout, clear of all tracks', () => {
  for (const id of Object.keys(projects)) {
    const { yard, rails, line } = play(id);
    assert.ok(yard.signals.length >= 2, id + ' has ' + yard.signals.length + ' signals');
    for (const { run, s, side } of yard.signals) {
      const p = rails.beside(placed(line)(line.sample(run, s)), side, 2.5);
      assert.ok(rails.near(p.x, p.z, 9).distance > 2.2, id);
    }
  }
});

const oval = () => {
  const at = play('falkenried'),
    route = at.yard.route(at.line.runs[0]);
  const a = at.box.add(freight),
    b = at.box.add(cars('branch', 'coach', 'coach'));
  a.settle(route, 300, 1);
  b.settle(route, 2300, 1);
  for (const train of [a, b]) Object.assign(train, { target: 50, running: true });
  return { ...at, route, a, b };
};

test('A driver starts, changes speed, brakes before reversing and stops', () => {
  const { box, a, b } = oval();
  b.running = false;
  run(box, 1);
  assert.ok(a.kmh > 5 && a.kmh < 50, 'It speeds up gradually');
  run(box, 9);
  assert.equal(Math.round(a.kmh), 50);
  const before = a.low;
  a.gear = -1;
  run(box, 0.5);
  assert.ok(a.low > before && a.kmh < 50, 'It rolls on while it brakes');
  run(box, 8);
  assert.equal(a.moving, -1);
  assert.equal(Math.round(a.kmh), 50);
  a.running = false;
  run(box, 6);
  assert.equal(a.speed, 0);
  assert.equal(a.state, 'stopped');
  assert.equal(b.low, 2300);
});

test('A train waits at a red signal and goes on when it clears', () => {
  const { box, yard, a, b } = oval();
  b.running = false;
  b.place(yard.route(yard.track.runs[0]), 3700, 1);
  const signal = yard.signals[0];
  signal.held = true;
  run(box, 12);
  assert.equal(a.state, 'signal');
  assert.ok(signal.s - a.high > 40 && signal.s - a.high < 100, 'It stops right in front of it');
  signal.held = false;
  run(box, 4);
  assert.ok(a.high > signal.s);
  // Too late to stop
  const next = yard.signals[1];
  while (a.high < next.s - 60) box.step(1 / 60);
  next.held = true;
  run(box, 1);
  assert.ok(a.high > next.s);
  assert.ok(types(box).includes('overrun'));
});

test('Two trains that meet head-on collide, and only touch when they creep', () => {
  const { box, a, b } = oval();
  b.gear = -1;
  let t = 0;
  while (!box.events.length && t < 60) {
    box.step(1 / 60);
    t += 1 / 60;
  }
  const [crash] = box.events;
  assert.equal(crash.type, 'crash');
  assert.ok(crash.closing > 95 && crash.closing < 101, 'closing at ' + crash.closing);
  assert.equal(crash.a.car, 0);
  assert.equal(crash.b.car, 2);
  assert.equal(a.state, 'wreck');
  assert.ok(Math.abs(crash.a.speed - 50 / 3.6) < 0.01 && Math.abs(crash.b.speed + 50 / 3.6) < 0.01);
  // Home again, standing still and apart
  for (const train of [a, b]) box.goHome(train);
  assert.equal(a.low, 300);
  assert.equal(b.low, 2300);
  box.events = [];
  a.running = true;
  a.target = 5;
  run(box, 200);
  assert.deepEqual(types(box), ['bump']);
  assert.equal(a.state, 'stopped');
  // It can leave again the way it came.
  Object.assign(a, { running: true, gear: -1 });
  run(box, 5);
  assert.ok(a.speed > 0);
  assert.deepEqual(types(box), ['bump']);
});

test('Automatic signals keep trains apart on every layout', () => {
  for (const id of Object.keys(projects)) {
    const { box, yard, line } = play(id);
    const main = line.route(line.routes[0].id);
    const loops = line.circuits.map((loop) => line.route(loop.id));
    const starts = [[main, 1], [loops[0] ?? main, 1], [loops[0] ?? main, -1], [main, -1]];
    yard.arrange(line.routes[0].over, main.closed);
    const room = line.runs.reduce((sum, r) => sum + r.length, 0) / 2000;
    starts.slice(0, room).forEach(([route, facing], i) => {
      const train = box.add(i % 2 ? cars('shunter', 'van', 'van') : freight);
      const low = box.findRoom(train, route, (route.length * (i + 0.5)) / 4, facing);
      if (low === undefined) box.runners.pop();
      else Object.assign(train, { target: 40 + 25 * i, running: true });
    });
    box.auto = true;
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    let moved = 0;
    for (let t = 0; t < 400; t += 1 / 30) {
      const before = box.runners.map((train) => train.low);
      box.step(1 / 30);
      box.runners.forEach((train, i) => (moved += Math.abs(train.low - before[i])));
      // The player keeps changing points and directions.
      if (random(90) === 0 && yard.points.length) {
        const points = yard.points[random(yard.points.length)];
        if (!box.busy(points)) yard.turn(points);
      }
      if (random(300) === 0) box.runners[random(box.runners.length)].gear *= -1;
    }
    assert.deepEqual(
      box.events.filter((e) => e.type === 'crash' || e.type === 'bump').map((e) => [e.type, e.a.runner.id, e.b.runner.id, e.closing]),
      [],
      id,
    );
    assert.ok(moved > 8000, id + ' moved ' + Math.round(moved));
  }
});

test('Trains take the way that the points show, and push over those they come from behind', () => {
  const { box, yard, line } = play('lapland');
  const inner = line.route('inner');
  yard.arrange(line.routes[0].over, true);
  const train = box.add(freight);
  train.settle(inner, 1200, 1);
  Object.assign(train, { target: 60, running: true });
  const joint = yard.points.find((p) => p.legs.some((run) => run.id === 'gift2'));
  yard.turn(joint, joint.legs.findIndex((run) => run.id === 'gift2'));
  let on = false;
  run(box, 25, () => (on ||= train.chain.some(({ run }) => run.id === 'gift2')));
  assert.ok(on, 'It leaves the loop for the siding');
  assert.equal(train.state, 'buffers');
  assert.equal(train.running, true);
  // A train on the points locks them.
  train.gear = -1;
  let locked = false;
  run(box, 12, () => (locked ||= !!box.busy(joint)?.on));
  assert.ok(locked);
  assert.equal(types(box).filter((type) => type === 'crash').length, 0);
});

test('A route for the cameras is the same line of rails as the train', () => {
  for (const id of Object.keys(projects)) {
    const { yard } = play(id);
    for (const run of yard.track.runs) {
      const route = yard.route(run),
        back = reversedRoute(route);
      const before = route.path.slice(0, route.path.indexOf(run)).reduce((sum, r) => sum + r.length, 0);
      const p = yard.track.sample(run, 50),
        q = route.at(before + 50),
        r = back.at(route.length - before - 50);
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-6 && Math.hypot(p.x - r.x, p.z - r.z) < 1e-6, id);
      assert.ok(Math.abs(Math.cos(r.yaw - p.yaw) + 1) < 1e-9);
    }
  }
  assert.ok(unit > 0);
});

test('Tapping points on Automatic reaches every route of the timetable', () => {
  for (const id of Object.keys(projects)) {
    const { line } = projects[id];
    if (line.single || line.routes.length < 2) continue;
    const seen = new Set([line.routes[0].id]);
    for (const now of seen) {
      const yard = new Yard(line),
        { over } = line.routes.find((r) => r.id === now);
      yard.arrange(over, line.route(now).closed);
      for (const points of yard.points) {
        const next = otherRoute(line, now, points);
        if (!next) continue;
        assert.notEqual(next, now);
        assert.notEqual(legOf(points, line.routes.find((r) => r.id === next).over), legOf(points, over), id + ': the points must change');
        seen.add(next);
      }
    }
    assert.deepEqual([...seen].sort(), line.routes.map((r) => r.id).sort(), id);
  }
});

function crash(speed, seed = 3, bank = -0.7) {
  const { box, a, b, rails, line } = oval(),
    ground = placed(line)(line.sample(line.runs[0], 10)).y + bank;
  a.target = b.target = speed;
  b.gear = -1;
  for (let t = 0; t < 120 && !box.events.length; t += 1 / 60) box.step(1 / 60);
  const event = box.events[0];
  assert.equal(event.type, 'crash');
  const pile = new Pileup({ rails, height: () => ground, inside: () => true, floor: -10.2 }, seed);
  for (const { runner, car, speed: v } of [event.a, event.b])
    pile.join(runner.id, runner.stock, runner.path, runner.distance, v, car, event.closing);
  const start = pile.cars.map((car) => pile.lying(car));
  while (pile.advance(1 / 60)) assert.ok(pile.time < 9, 'A wreck has to come to rest');
  return { pile, start, end: pile.cars.map((car) => pile.lying(car)) };
}

test('A crash comes to rest on the table, and a faster one throws more cars off the rails', () => {
  const slow = crash(14),
    fast = crash(60);
  assert.ok(slow.pile.derailed < fast.pile.derailed, slow.pile.derailed + ' and ' + fast.pile.derailed);
  for (const { start, end } of [slow, fast])
    end.forEach((p, i) => {
      for (const value of Object.values(p)) assert.ok(typeof value !== 'number' || Number.isFinite(value));
      assert.ok(p.y > start[i].y - 3 && p.y < start[i].y + 6, 'No car sinks into the ground or stays in the air');
      assert.ok(Math.hypot(p.x - start[i].x, p.z - start[i].z) < 70);
    });
  // In a tight cutting cars land on top of each other, and may not spin there for ever.
  for (const seed of [1, 2, 3, 4]) crash(60, seed, 2.3);
  // The same crash looks the same every time.
  assert.deepEqual(crash(60).end, fast.end);
});
