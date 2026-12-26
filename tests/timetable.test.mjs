import assert from 'node:assert/strict';
import test from 'node:test';
import { projects } from '../src/railway/projects.ts';
import { initialLayout } from '../src/railway/layout.ts';
import { runOthers, timetable } from '../src/railway/timetable.ts';
import { RouteService } from '../src/track/running.ts';
import { separateLoops, unit } from '../src/track/network.ts';

// Two trains on the track of Christmas in Lapland, without their models
function railway({ still = false } = {}) {
  const project = projects.lapland,
    { train: items } = initialLayout([], ['shunter', 'tank', 'van']),
    motion = new RouteService(items, new URLSearchParams(), project.line, project.speed),
    table = { still },
    updates = [];
  const others = separateLoops(project.line).map((loop) => {
    const plan = project.line.route(loop.id);
    return {
      train: { items, update: (s, _time, dt) => updates.push([s, dt]) },
      front: 20,
      length: plan.length * unit,
      speed: 40,
      direction: 1,
      paused: false,
      route: plan,
      plan,
      backwards: false,
    };
  });
  const trains = timetable(project, table, motion, { items }, others);
  const run = (seconds) => {
    if (table.still) return;
    for (let t = 0; t < seconds; t += 0.05) {
      motion.advance(0.05);
      runOthers(others, 0.05, t);
    }
  };
  // How far each train goes in this time
  const moved = (seconds) => {
    const before = trains.map((t) => t.distance);
    run(seconds);
    return trains.map((t, i) => Math.abs(t.distance - before[i]) > 0.5);
  };
  return { table, trains, moved, updates };
}

test('pausing a train stops that train only', () => {
  const { table, trains, moved, updates } = railway();
  assert.equal(trains.length, 2);
  assert.deepEqual(moved(1), [true, true]);
  for (const chosen of [0, 1]) {
    trains[chosen].running = false;
    assert.deepEqual(trains.map((t) => t.running), [chosen !== 0, chosen !== 1]);
    assert.equal(trains[chosen].now, 0);
    assert.ok(trains[1 - chosen].now > 1);
    assert.deepEqual(moved(1), [chosen !== 0, chosen !== 1]);
    assert.equal(table.still, false, 'The table goes on');
    trains[chosen].running = true;
    assert.deepEqual(moved(1), [true, true]);
  }
  // The steam of a waiting engine still rises.
  trains[1].running = false;
  updates.length = 0;
  moved(0.2);
  assert.ok(updates.length && updates.every(([s, dt]) => s === trains[1].distance && dt > 0));
});

test('a table that stands still starts with the first train, except for trains that were paused', () => {
  for (const chosen of [0, 1]) {
    const { table, trains, moved } = railway({ still: true });
    assert.deepEqual(trains.map((t) => [t.running, t.now]), [[false, 0], [false, 0]]);
    assert.deepEqual(moved(1), [false, false]);
    trains[chosen].running = true;
    assert.equal(table.still, false);
    assert.deepEqual(moved(1), [true, true]);
  }
  const { table, trains, moved } = railway();
  trains[0].running = false;
  // Build stops the table and lets it go again.
  table.still = true;
  assert.deepEqual(moved(1), [false, false]);
  table.still = false;
  assert.deepEqual(moved(1), [false, true]);
});
