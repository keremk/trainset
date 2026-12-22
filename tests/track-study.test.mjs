import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bridge,
  closure,
  inventory,
  levels,
  links,
  makeRoute,
  onLink,
  previewYaw,
  routeNames,
  runs,
  table,
} from '../src/track/plan.ts';
import { Drive, bufferMargin, freight, trainLength, mm } from '../src/track/drive.ts';
import { world, unit } from '../src/track/running.ts';
import { catalog } from '../src/railway/catalog.ts';
import { consist } from '../src/railway/line.ts';

// Measure the same body frames used by both renderers, in model millimetres.
const stock = freight.map((id) => catalog[id]);
function trainPoses(state) {
  const centre = state.front * unit - stock[0].length / 2;
  const path = (s) => world(state.route.at(s * mm));
  return consist(centre, stock, undefined, path).map(({ x, y, z, pitch }) => ({
    x: x * mm,
    y: y * mm,
    z: z * mm,
    pitch,
  }));
}

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, a + ' expected near ' + b);

test('the trace and the proposed crossover have different inventories, with each switch counted once', () => {
  const ref = inventory(true);
  const study = inventory();
  assert.equal(ref.total, 86);
  assert.equal(ref.counts[24107], 4);
  assert.equal(study.total, 88);
  assert.equal(study.counts[24977], 2);
  assert.equal(study.counts[24672], 2);
  assert.equal(study.counts[24612], 1);
  assert.equal(study.counts[24611], 3);
  assert.deepEqual(study.counts, { ...ref.counts, 24360: 2, 24172: 4, 24611: 3 });
  // A continuous preview must never erase the reported nominal mismatch.
  near(closure.gap, 4.888, 0.001);
  assert.ok(previewYaw > 0 && previewYaw < 0.033);
});

test('each permitted route connects at rail height and heading, including the crossover in reverse', () => {
  for (const id of Object.keys(routeNames)) {
    const route = makeRoute(id);
    const next = route.closed ? route.path.concat(route.path[0]) : route.path;
    for (let i = 1; i < next.length; i++) {
      const a = next[i - 1],
        b = next[i];
      assert.equal(links[a.id].to, links[b.id].from);
      const end = onLink(a, a.length),
        start = onLink(b, 0);
      for (const k of ['x', 'y', 'z', 'yaw', 'grade']) near(end[k], start[k]);
    }
    assert.equal(route.closed, !['high', 'short'].includes(id));
    if (route.closed) assert.deepEqual(route.at(-10), route.at(route.length - 10));
    else assert.deepEqual(route.at(route.length + 10), route.at(route.length));
  }
  const transfer = runs.transfer;
  near(onLink(transfer, 0).x - transfer.end.x, 360);
  near(transfer.end.z - onLink(transfer, 0).z, 77.5);
  assert.equal(makeRoute('transfer').path.includes(runs.outerBend), true);
  assert.equal(makeRoute('transfer').path.includes(runs.innerBend), false);
});

test('at the X, two instances of the same straight have different heights and no shared port', () => {
  let nearest = Infinity,
    s = 0,
    t = 0;
  for (let i = 3520; i <= 3600; i++) {
    for (let j = 445; j < 520; j++) {
      const p = onLink(runs.pass, i),
        q = onLink(runs.high, j);
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d < nearest) {
        nearest = d;
        s = i;
        t = j;
      }
    }
  }
  assert.ok(nearest < 1);
  const part = (run, offset) => run.parts.find((p) => p.s + p.length > offset);
  assert.equal(part(runs.high, t).sku, 24236);
  assert.equal(part(runs.pass, s).sku, 24236);
  assert.notEqual(part(runs.pass, s).id, part(runs.high, t).id);
  near(onLink(runs.high, t).y - onLink(runs.pass, s).y, 96);
  assert.ok(![links.pass.from, links.pass.to].includes(links.high.from));
  assert.ok(![links.pass.from, links.pass.to].includes(links.high.to));
});

test('all three raised stretches retain headroom across the width of the deck', () => {
  // Two 27 mm half-widths plus a sampling allowance. This deliberately
  // includes near misses where the centrelines do not actually intersect.
  const step = 2;
  const reach = 54 + step;
  const points = Object.values(runs)
    .flatMap((run) => {
      const count = Math.ceil(run.length / step);
      return Array.from({ length: count + 1 }, (_, i) => ({
        ...onLink(run, (run.length * i) / count),
        id: run.id,
      }));
    })
    .sort((a, b) => a.x - b.x);
  const lowest = new Map();
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    for (let j = i + 1; j < points.length && points[j].x - a.x <= reach; j++) {
      const b = points[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) > reach) continue;
      const rise = Math.abs(a.y - b.y);
      // Neighbours along one ramp and the two legs of a turnout are at the same level.
      if (rise < 10) continue;
      const id = a.y > b.y ? a.id + '/' + b.id : b.id + '/' + a.id;
      lowest.set(id, Math.min(lowest.get(id) ?? Infinity, rise - 18));
    }
  }
  assert.deepEqual([...lowest.keys()].sort(), ['high/pass', 'innerBend/pass', 'pass/pass']);
  near(lowest.get('high/pass'), 78);
  // Regression bound for this preview only, not a physical clearance standard.
  for (const [id, mm] of lowest) assert.ok(mm >= 76, id + ' has ' + mm + ' mm of headroom');
});

test('the 54 mm track decks stay inside the L and the bridge is level', () => {
  let steepest = 0;
  for (const run of Object.values(runs)) {
    for (let i = 0; i < run.length; i += 2) {
      const p = onLink(run, i);
      const edge = Math.min(
        p.x - table.left,
        table.right - p.x,
        p.z - table.back,
        table.front - p.z,
        Math.hypot(Math.max(0, table.elbow - p.x), Math.max(0, table.inset - p.z)),
      );
      assert.ok(edge > 27);
      steepest = Math.max(steepest, Math.abs(p.grade));
      if (run === runs.pass && i >= bridge.start && i < bridge.end) {
        near(p.y, levels.middle);
        near(p.grade, 0);
      }
    }
  }
  near(steepest, 0.04);
});

test('both sidings stop the entire train past the last switch and back out along the same path', () => {
  for (const name of ['short', 'high']) {
    const drive = new Drive();
    drive.select(name);
    drive.restart();
    const route = drive.route;
    const tailOfSwitch = route.length - runs[name].length + runs[name].parts[0].length;
    const stops = [];
    let prior = false,
      direction = 1;
    for (let i = 0; i < 2500 && stops.length < 2; i++) {
      drive.step(1 / 60);
      assert.ok(drive.front <= route.length - bufferMargin + 1e-8);
      assert.ok(drive.front >= trainLength);
      if (drive.wait && !prior) {
        stops.push(drive.front);
        assert.equal(drive.speed, 0);
      }
      if (drive.direction !== direction) assert.equal(drive.speed, 0);
      prior = !!drive.wait;
      direction = drive.direction;
    }
    assert.equal(stops.length, 2);
    near(stops[0], route.length - bufferMargin);
    assert.ok(stops[0] - trainLength > tailOfSwitch);
    assert.ok(stops[1] < runs.pass.length);
    assert.equal(drive.route, route);
  }
});

test('scrubbing to the end of a loop holds the slider until playback wraps the train', () => {
  for (const id of ['station', 'bypass', 'transfer']) {
    const drive = new Drive();
    drive.select(id);
    drive.playing = false;
    drive.seek(1);
    drive.step(1 / 60);
    assert.equal(drive.front, drive.route.length);
    assert.deepEqual(drive.route.at(drive.front), drive.route.at(0));
    drive.playing = true;
    drive.step(1 / 60);
    assert.ok(drive.front > 0 && drive.front < 5);
  }
});

test('a queued route cannot split the train at the switch, including during a reversal', () => {
  for (const id of ['station', 'bypass', 'transfer']) {
    const drive = new Drive();
    drive.select(id);
    drive.front = runs.pass.length + trainLength / 2;
    const before = trainPoses(drive);
    drive.select('high');
    assert.equal(drive.route.name, id);
    assert.deepEqual(trainPoses(drive), before);
    drive.reverse();
    for (let i = 0; i < 180 && drive.pending; i++) {
      drive.step(1 / 60);
      if (!drive.clear) assert.equal(drive.route.name, id);
    }
    assert.equal(drive.route.name, 'high');
    assert.ok(drive.clear);
  }
});

test('all vehicle bodies pitch on the climb and traverse a whole lap without jumping at a join', () => {
  for (const id of ['station', 'bypass', 'transfer']) {
    const drive = new Drive();
    drive.select(id);
    let poses = trainPoses(drive),
      climbed = false,
      laps = 0;
    for (let i = 0; i < 2400; i++) {
      const lastFront = drive.front;
      drive.step(1 / 60);
      if (lastFront > drive.front) laps++;
      const next = trainPoses(drive);
      climbed ||= next.every((p) => p.pitch > 0.025);
      next.forEach((p, index) => {
        const last = poses[index];
        assert.ok(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < 5);
      });
      poses = next;
    }
    assert.ok(climbed);
    assert.equal(laps, 1);
  }
});
