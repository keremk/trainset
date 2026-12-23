import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { railTop } from '../src/railway/line.ts';
import { clearSeat } from '../src/vehicles/sight.ts';
import { Skyline, follower } from '../src/made/follow.ts';
import { projects } from '../src/railway/projects.ts';
import { placed, unit } from '../src/track/running.ts';

const engine = (boxes) => {
  const root = new T.Group();
  for (const [size, at] of boxes) {
    const mesh = new T.Mesh(new T.BoxGeometry(...size));
    mesh.position.set(...at);
    root.add(mesh);
  }
  // Somewhere on a curve and a slope
  root.position.set(30, 4, -12);
  root.rotation.set(0, 2.1, 0.03, 'YXZ');
  return root;
};
const boiler = [[7, 1.7, 1.7], [1.5, 2.4, 0]],
  front = [[0.1, 2.4, 2.7], [-2.1, 2.6, 0]],
  walls = [-1.33, 1.33].map((z) => [[2.2, 2.4, 0.07], [-3.2, 2.6, z]]),
  roof = [[2.8, 0.1, 3.1], [-3.2, 3.9, 0]];

test('a driver behind the firebox looks along the boiler from their own side', () => {
  const root = engine([boiler, front, ...walls, roof]);
  for (const left of [0.9, -0.9]) {
    const [x, y, z] = clearSeat(root, [-3.2, 3 + railTop, left, 0], 11, true);
    assert.ok(x > -2.05 && x < -1.4, 'ahead of the cab, not at ' + x);
    assert.ok(z * left > 0 && Math.abs(z) > 1, 'beside the boiler, not at ' + z);
    assert.ok(y > 3 + railTop && y < 4.5 + railTop);
  }
});
test('a driver inside a closed nose moves to the windscreen', () => {
  const [x, y, z] = clearSeat(engine([[[20, 3, 2.8], [0, 2, 0]]]), [4, 2.9 + railTop, 0, 0], 20, false);
  // The shell can't be seen from inside, so only something in it is in the way
  assert.deepEqual([x, y, z], [4, 2.9 + railTop, 0]);
  const [ahead] = clearSeat(engine([[[20, 3, 2.8], [0, 2, 0]], [[0.2, 2.8, 2.6], [6, 2, 0]]]), [4, 2.9 + railTop, 0, 0], 20, false);
  assert.ok(ahead > 10 && ahead < 10.3, 'at the windscreen, not at ' + ahead);
});
test('a good place stays as the author chose it', () => {
  const seat = [-1.8, 4.2 + railTop, 1.6, 0.2];
  assert.equal(clearSeat(engine([boiler, front, ...walls, roof]), seat, 11, true), seat);
});

test('the Follow camera is never inside a mountain with a tunnel', () => {
  const { line, track } = projects.montana,
    route = line.route(track.routes[0].id),
    scene = placed(line);
  // A steep peak over the line, higher than the camera's usual distance
  const peak = scene(route.at(420 / unit));
  const land = (x, z) => 60 * Math.max(0, 1 - Math.hypot(x - peak.x, z - peak.z) / 45);
  const follow = follower(line, new Skyline(line.extent, land, []));
  let last;
  for (let s = 300; s < 560; s += 2) {
    const at = scene(route.at(s / unit)),
      shot = follow(route, s, true),
      turn = shot.bearing - shot.heading,
      out = shot.range * Math.cos(shot.tilt);
    const x = at.x + out * Math.cos(turn),
      z = at.z + out * Math.sin(turn),
      y = at.y + 2 + shot.range * Math.sin(shot.tilt);
    assert.ok(y > land(x, z) + 2, 'inside the rock at ' + s + ' m');
    if (last) assert.ok(Math.abs(shot.range / last - 1) < 0.08, 'a jump at ' + s + ' m');
    last = shot.range;
  }
  const flat = follower(line, new Skyline(line.extent, () => 0, []));
  for (let s = 0; s < 1000; s += 50) assert.equal(flat(route, s, true).range, 41);
});
