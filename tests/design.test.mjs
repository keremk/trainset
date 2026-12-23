import test from 'node:test';
import assert from 'node:assert/strict';
import { design, clearHeight, deck, steep } from '../src/track/design.ts';
import { fit } from '../src/track/fit.ts';
import { countPieces, steepestGrade } from '../src/track/network.ts';
import { Drive } from '../src/track/drive.ts';
import { network } from '../src/track/plan.ts';
import { separateLoops } from '../src/track/network.ts';
import { basket, priceOf, shopping } from '../src/track/shopping.ts';

const rectangle = (w, h) => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
];
const errors = (result) => result.findings.filter((f) => f.level === 'error').map((f) => f.text);

// Walk a route in small steps. A train must never jump, drop or turn sharply.
function smooth(track, id) {
  const route = track.route(id);
  let last = route.at(0);
  for (let s = 5; s < route.length; s += 5) {
    const p = route.at(s);
    assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 6.2, `${id} jumps at ${s}`);
    assert.ok(Math.abs(p.y - last.y) < 0.3, `${id} drops at ${s}`);
    const turn = Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw));
    assert.ok(Math.abs(turn) < 0.03, `${id} kinks at ${s}`);
    last = p;
  }
  if (route.closed) {
    const [a, b] = [route.at(0), route.at(route.length - 0.001)];
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1, `${id} does not close`);
  }
}
// Send a train over every route without lifting it off the track.
function tour(track) {
  const drive = new Drive(track);
  drive.size = Math.min(700, track.capacity);
  drive.front = track.start;
  const todo = new Set(track.routes.map((r) => r.id));
  let last = drive.route.at(drive.front);
  for (let i = 0; i < 80000 && todo.size; i++) {
    todo.delete(drive.route.name);
    const [next] = todo;
    if (next && drive.pending !== next) drive.select(next);
    drive.step(0.05);
    const now = drive.route.at(drive.front);
    assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 40, 'the train jumps');
    last = now;
  }
  assert.deepEqual([...todo], [], 'some routes cannot be reached');
}

test('a drawn loop becomes catalog pieces that close', () => {
  const [best] = fit({ outline: rectangle(2400, 1100), closed: true, radii: [515, 437.5, 360] });
  assert.ok(best.gap <= 0.6);
  assert.ok(best.drift < 60);
});

test('a station with a siding', () => {
  const result = design({
    title: 'Oval',
    tracks: [
      { id: 'main', kind: 'loop', points: rectangle(2400, 1100) },
      { id: 'two', name: 'Platform 2', kind: 'siding', beside: 'main', side: 'inside', near: [1200, 1100] },
    ],
    places: [{ id: 'st', name: 'Station', kind: 'station', track: 'main', near: [1200, 1100], length: 700 }],
  });
  assert.deepEqual(errors(result), []);
  const { network: track, places } = result;
  assert.deepEqual(track.routes.map((r) => r.name), ['main', 'Platform 2']);
  assert.equal(steepestGrade(track), 0);
  assert.ok(places[0].length >= 640 && Math.abs(places[0].z - 1100) < 80);
  for (const { id } of track.routes) smooth(track, id);
  tour(track);
  const { counts } = countPieces(track.runs);
  // The points face the train on one side only: one turnout of each hand.
  assert.equal(counts[24611], 1);
  assert.equal(counts[24612], 1);
});

test('two loops with crossovers and a third platform', () => {
  const result = design({
    title: 'Double track',
    tracks: [
      { id: 'outer', kind: 'loop', points: rectangle(2900, 1200) },
      { id: 'inner', kind: 'parallel', beside: 'outer', side: 'inside' },
      { id: 'three', kind: 'siding', beside: 'inner', side: 'inside', near: [1450, 1120] },
    ],
    crossovers: [
      { from: 'outer', to: 'inner', near: [900, 0] },
      { from: 'inner', to: 'outer', near: [2000, 0] },
    ],
  });
  assert.deepEqual(errors(result), []);
  const { network: track } = result;
  assert.equal(track.circuits.length, 1);
  smooth(track, track.circuits[0].id);
  for (const { id } of track.routes) smooth(track, id);
  tour(track);
  const gaps = Object.values(track.closures).map((c) => c.gap);
  assert.ok(Math.max(...gaps) < 0.7);
});

test('a figure eight passes over itself with enough height', () => {
  const result = design({
    title: 'Figure eight',
    tracks: [
      {
        id: 'main',
        kind: 'loop',
        points: [
          [500, 0],
          [1000, 0],
          [2200, 1100],
          [2700, 1100],
          [3200, 900],
          [3200, 200],
          [2700, 0],
          [2200, 0],
          [1000, 1100],
          [500, 1100],
          [0, 900],
          [0, 100],
        ],
      },
    ],
  });
  assert.deepEqual(errors(result), []);
  assert.equal(result.crossings.length, 1);
  assert.ok(result.crossings[0].clear >= clearHeight - 0.5);
  assert.ok(steepestGrade(result.network) * 100 <= steep);
  smooth(result.network, 'main');
  // Measure it once more here: every place where the loop meets itself.
  const [run] = result.network.runs;
  for (let s = 0; s < run.length; s += 10)
    for (let t = s + 400; t < Math.min(run.length, s + run.length - 400); t += 10) {
      const a = result.network.sample(run, s),
        b = result.network.sample(run, t);
      if (Math.hypot(a.x - b.x, a.z - b.z) < 45) assert.ok(Math.abs(a.y - b.y) - deck >= clearHeight - 0.6);
    }
});

test('a fan of sidings and a branch are all reachable', () => {
  const result = design({
    title: 'Yard',
    tracks: [
      { id: 'main', kind: 'loop', points: rectangle(3200, 1400) },
      { id: 'a', kind: 'siding', beside: 'main', side: 'inside', near: [1600, 1400], length: 1900 },
      { id: 'b', kind: 'spur', from: 'a', near: [1700, 1320], side: 'right', length: 500 },
      {
        id: 'mine',
        kind: 'spur',
        from: 'main',
        near: [800, 0],
        points: [
          [1400, 350],
          [2000, 700],
          [2500, 700],
        ],
      },
    ],
  });
  assert.deepEqual(errors(result), []);
  assert.equal(result.network.routes.length, 4);
  for (const { id } of result.network.routes) smooth(result.network, id);
  tour(result.network);
});

test('a mountain line climbs away and comes back', () => {
  const link = {
    id: 'pass',
    kind: 'link',
    from: 'main',
    near: [600, 0],
    to: 'main',
    end: [600, 1800],
    points: [
      [1500, 500],
      [2700, 500],
      [2700, 1200],
      [1500, 1350],
    ],
  };
  const base = { title: 'Pass', heights: [{ track: 'pass', near: [2700, 850], height: 60 }] };
  const main = { id: 'main', kind: 'loop', points: rectangle(3400, 1800) };
  const result = design({ ...base, tracks: [main, link] });
  assert.deepEqual(errors(result), []);
  const top = Math.max(...result.network.byId.pass.parts.map((p) => result.network.sample(result.network.byId.pass, p.s).y));
  assert.ok(Math.abs(top - 94) < 1);
  tour(result.network);
  // Drawn the other way round it still works, and says so.
  const back = { ...link, near: link.end, end: link.near, points: link.points.slice().reverse() };
  const turned = design({ ...base, tracks: [main, back] });
  assert.deepEqual(errors(turned), []);
  assert.ok(turned.findings.some((f) => f.text.includes('trains run that way round')));
});

test('a line between two buffer stops', () => {
  const result = design({
    title: 'Shelf',
    board: { width: 3600 },
    tracks: [
      {
        id: 'main',
        kind: 'line',
        points: [
          [0, 0],
          [1600, 0],
          [2400, 300],
          [3500, 300],
        ],
      },
      { id: 'pass', kind: 'siding', beside: 'main', side: 'right', near: [800, 0], length: 1100 },
    ],
  });
  assert.deepEqual(errors(result), []);
  assert.equal(countPieces(result.network.runs).counts[24977], 2);
  tour(result.network);
});

test('a large drawing shrinks to the table, and an impossible one says what it needs', () => {
  const track = (w, h) => ({ id: 'main', kind: 'loop', points: rectangle(w, h) });
  const small = design({ title: 'Small', board: { width: 2000, depth: 1200 }, tracks: [track(4000, 2400)] });
  assert.deepEqual(errors(small), []);
  const { box } = small.network;
  assert.ok(box.right - box.left <= 2000.01 && box.front - box.back <= 1200.01);
  const tiny = design({ title: 'Tiny', board: { width: 600, depth: 500 }, tracks: [track(4000, 2400)] });
  assert.match(errors(tiny)[0], /needs at least \d+ × \d+ mm/);
});

test('mistakes are explained in plain words', () => {
  const main = { id: 'main', name: 'Main line', kind: 'loop', points: rectangle(2600, 1200) };
  const say = (tracks, more = {}) => errors(design({ title: 'x', tracks, ...more }))[0];
  assert.match(say([{ id: 's', kind: 'siding', beside: 'main', side: 'inside', near: [0, 0] }]), /first track/);
  assert.match(say([main, { id: 's', kind: 'siding', beside: 'nowhere', side: 'inside', near: [0, 0] }]), /does not exist/);
  assert.match(
    say([
      main,
      { id: 'inner', name: 'Inner line', kind: 'parallel', beside: 'main', side: 'inside' },
      { id: 's', name: 'Yard', kind: 'siding', beside: 'main', side: 'inside', near: [1300, 0] },
    ]),
    /same place/,
  );
  assert.match(
    say([
      main,
      { id: 'inner', name: 'Inner line', kind: 'parallel', beside: 'main', side: 'inside' },
      { id: 'mine', name: 'Mine', kind: 'spur', from: 'main', near: [800, 0], points: [[1500, 600]] },
    ]),
    /cut across “Inner line”/,
  );
});

test('random designs either work completely or are rejected with a reason', () => {
  let seed = 20261222;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  let good = 0;
  for (let k = 0; k < 24; k++) {
    const n = 4 + Math.floor(rnd() * 4),
      w = 1100 + rnd() * 600,
      h = 650 + rnd() * 350;
    const points = Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5 + (rnd() - 0.5) * 0.4) / n) * Math.PI * 2,
        f = 0.85 + rnd() * 0.25;
      return [w * f * Math.cos(a), h * f * Math.sin(a)];
    });
    const on = (i) => [(points[i][0] + points[(i + 1) % n][0]) / 2, (points[i][1] + points[(i + 1) % n][1]) / 2];
    const result = design({
      title: 'Random',
      tracks: [
        { id: 'main', kind: 'loop', points },
        { id: 's', kind: 'siding', beside: 'main', side: rnd() < 0.5 ? 'inside' : 'outside', near: on(0), length: 1000 },
        { id: 'y', kind: 'spur', from: 'main', side: 'inside', near: on(2), length: 500 },
      ],
    });
    if (errors(result).length) continue;
    good++;
    for (const { id } of result.network.routes) smooth(result.network, id);
    tour(result.network);
  }
  assert.ok(good >= 20, `only ${good} of 24 worked`);
});

test('the shopping list counts packs, not only pieces', () => {
  const list = shopping(network.runs);
  assert.equal(list.pieces, 88);
  assert.equal(list.exact, 534.52);
  assert.equal(list.cost, 747.11);
  assert.equal(list.motors.need, 6);
  assert.equal(list.motors.buy[0].packs, 2);
  for (const item of list.items) {
    const bought = item.buy.reduce((n, o) => n + o.packs * o.pieces, 0);
    assert.equal(bought - item.need, item.spare);
    assert.ok(item.spare >= 0);
    assert.ok(priceOf(item.sku) > 0, 'no price for ' + item.sku);
  }
  // Two straights of 360 mm come in one small pack, not in a pack of ten.
  assert.deepEqual(basket(24360, 2).buy.map((o) => o.article), [20360]);
  assert.deepEqual(basket(24360, 8).buy.map((o) => o.article), [20360]);
  assert.deepEqual(basket(24360, 10).buy.map((o) => o.article), [24360]);
});

test('a loop that nothing connects gets a train of its own', () => {
  const apart = design({
    title: 'Two loops',
    board: { width: 3200, depth: 1900 },
    tracks: [
      { id: 'outer', kind: 'loop', points: rectangle(2800, 1500) },
      { id: 'inner', kind: 'loop', points: rectangle(2400, 1100).map(([x, y]) => [x + 200, y + 200]) },
    ],
  });
  assert.deepEqual(errors(apart), []);
  assert.deepEqual(separateLoops(apart.network).map((l) => l.id), ['inner-loop']);
  smooth(apart.network, 'inner-loop');
});

test('a bridge drawn where the track crosses itself is that crossing', () => {
  const points = [[0, 0], [700, 0], [1900, 1000], [2600, 1000], [2600, 0], [1900, 0], [700, 1000], [0, 1000]];
  const gorge = { id: 'gorge', name: 'Gorge', kind: 'bridge', track: 'main', near: [1300, 500], length: 300 };
  const { findings, crossings, places } = design({ title: 'Gorge', tracks: [{ id: 'main', kind: 'loop', points }], places: [gorge] });
  assert.deepEqual(findings, []);
  assert.equal(crossings.length, 1);
  assert.ok(Math.hypot(places[0].x - crossings[0].x, places[0].z - crossings[0].z) < 1);
  assert.ok(places[0].height > 34 + clearHeight, 'The place is on the upper track');
});

test('tracks that run into each other are refused, not lifted over', () => {
  const near = design({
    title: 'Too close',
    tracks: [
      { id: 'a', name: 'Outer', kind: 'loop', points: rectangle(2000, 1000) },
      { id: 'b', name: 'Inner', kind: 'loop', points: rectangle(1960, 960).map(([x, y]) => [x + 20, y + 20]) },
    ],
  });
  assert.match(errors(near)[0], /“Outer” and “Inner” run into each other/);
  assert.equal(errors(near).filter((text) => /run into each other/.test(text)).length, 1, 'Said once');
  assert.equal(near.crossings.length, 0);
});

test('stations and bridges lie where they were drawn, or a note says how far away', () => {
  const place = (id, kind, near, length) => ({ id, name: id, kind, track: 'main', near, length });
  const main = { id: 'main', kind: 'loop', points: rectangle(2800, 1200) };
  const wish = [place('stop', 'station', [1400, 1200], 720), place('river', 'bridge', [1400, 0], 360)];
  const good = design({ title: 'Places', tracks: [main], places: wish });
  assert.deepEqual(good.findings, []);
  for (const p of good.places) {
    const { near } = wish.find((w) => w.id === p.id);
    assert.ok(Math.hypot(p.x - near[0], p.z - near[1]) < 60, p.id + ' moved');
  }
  // The end of a side has no straight rails. Positions in findings are those of the drawing, even
  // when the drawing had to shrink.
  const corner = design({
    title: 'Corner',
    board: { width: 2000, depth: 1200 },
    tracks: [{ ...main, points: rectangle(5600, 2800) }],
    places: [place('stop', 'station', [5400, 2800], 360)],
  });
  const [note] = corner.findings.filter((f) => /from where it was drawn/.test(f.text));
  assert.equal(note.level, 'note');
  assert.ok(note.at[0] > 2500 && Math.abs(note.at[1] - 2800) < 150, 'at ' + note.at);
});

test('wide curves that don’t fit are reported', () => {
  const tight = design({ title: 'Tight', curves: 'wide', tracks: [{ id: 'main', kind: 'loop', points: rectangle(2000, 800) }] });
  assert.deepEqual(errors(tight), []);
  assert.match(tight.findings[0].text, /curves of 437.5 mm, not the wide ones/);
  assert.deepEqual(design({ title: 'Wide', curves: 'wide', tracks: [{ id: 'main', kind: 'loop', points: rectangle(2600, 1400) }] }).findings, []);
});

test('designs that no table could hold end at once with a reason', () => {
  const corners = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
  const circle = (k) => Array.from({ length: 40 }, (_, i) => [1500 + 900 * Math.cos(i * 2.4 + k), 900 + 700 * Math.sin(i * 2.4 + k)]);
  const cases = {
    'far away': [{ tracks: [{ id: 'a', kind: 'loop', points: corners(1e6, 1e6) }] }, /millimetres/],
    'a huge table': [{ board: { width: 1e20, depth: 1e20 }, tracks: [{ id: 'a', kind: 'loop', points: rectangle(2000, 1000) }] }, /millimetres/],
    'a huge siding': [{ tracks: [{ id: 'a', kind: 'loop', points: rectangle(2000, 1000) }, { id: 'b', kind: 'siding', beside: 'a', side: 'inside', near: [1000, 0], length: 1e9 }] }, /millimetres/],
    'back and forth': [{ tracks: [{ id: 'a', kind: 'loop', points: Array.from({ length: 60 }, (_, i) => [(i % 2) * 1000, 0]) }] }, /corners/],
    'a tangle': [{ tracks: [0, 1, 2].map((k) => ({ id: 't' + k, kind: 'loop', points: circle(k) })) }, /cross in \d+ places/],
  };
  for (const [name, [input, expected]] of Object.entries(cases)) {
    const before = performance.now();
    assert.match(errors(design({ title: name, ...input }))[0] ?? 'It was accepted.', expected, name);
    assert.ok(performance.now() - before < 1500, name + ' took ' + Math.round(performance.now() - before) + ' ms');
  }
});
