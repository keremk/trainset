import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { checkPaths } from '../src/box/paths.ts';
import { along, stand, travel } from '../src/motion/motions.ts';
import { flights } from '../src/falkenried-1945/shared/flight.js';
import { falkenried1945 } from '../src/project/falkenried-1945.ts';

const position = (t, seconds) => along(t, t.start * t.length + seconds * t.speed, {});
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const degrees = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI;

test('the patrol banks smoothly through a whole lap, including the join', () => {
  const planes = flights().map(({ motion }) => travel(motion));
  const shot = falkenried1945.look.cameras.shots.find((s) => s.id === 'flight');
  assert.equal(planes.filter((o) => o.tag === shot.follow).length, 1);
  assert.equal(planes.length, 4);
  for (const [i, t] of planes.entries()) {
    const period = t.length / t.speed;
    const lead = planes[i - i % 2];
    assert.ok(Math.abs(period - lead.length / lead.speed) < 1e-8);
    let at = position(t, 0), bank = 0;
    for (let frame = 1; frame <= Math.ceil(period * 60) + 1; frame++) {
      const next = position(t, frame / 60);
      const metres = separation(at, next);
      assert.ok(Math.abs(metres - t.speed / 60) < 0.001, 'No skips or stalls');
      assert.ok(degrees(next.roll - at.roll) < 0.4, 'No sudden change of bank');
      assert.ok(degrees(next.yaw - at.yaw) < 1, 'No sudden change of heading');
      assert.ok(degrees(next.pitch - at.pitch) < 0.3, 'No sudden change of pitch');
      if (i % 2) {
        const space = separation(position(lead, frame / 60), next);
        assert.ok(space > 12 && space < 26, 'The wingman stays in formation');
      }
      bank = Math.max(bank, degrees(next.roll));
      at = next;
    }
    assert.ok(bank > 25 && bank < 54, 'There is a visible bank in the turns');
  }
});

test('the patrol camera holds both aircraft above the controls on desktop and phone', () => {
  const { from, portrait, target, fov } = falkenried1945.look.cameras.shots.find((shot) => shot.id === 'flight');
  const pair = flights().slice(0, 2).map(({ motion }) => travel(motion));
  // Wing tips, top of the tail, propeller and spinner, in the fighter's local axes.
  const landmarks = [[0, 1.81, -4.7], [0, 0.03, 4.52]];
  for (const s of [-1, 1]) landmarks.push([s * 5.64, 0.124, 0.34], [s * 5.64, 0.124, -0.43],
    [s * 1.66, 0.03, 3.97], [0, s * 1.66 + 0.03, 3.97]);
  const pose = [], matrix = new T.Matrix4(), point = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  for (const [i, aspect] of [1.6, 0.46].entries()) {
    const camera = new T.PerspectiveCamera(fov[i], aspect, 0.1, 1000);
    for (let frame = 0; frame < 240; frame++) {
      const time = frame / 240 * pair[0].length / pair[0].speed;
      const [lead, wing] = pair.map((t) => position(t, time));
      const origin = new T.Vector3(lead.x, lead.y, lead.z);
      camera.position.fromArray(from);
      if (i) camera.position.add(point.fromArray(portrait));
      camera.position.applyAxisAngle(up, lead.yaw).add(origin);
      camera.lookAt(point.fromArray(target).applyAxisAngle(up, lead.yaw).add(origin));
      camera.updateMatrixWorld();
      for (const aircraft of [lead, wing]) {
        stand(aircraft, pose);
        matrix.set(...pose, 0, 0, 0, 1);
        for (const landmark of landmarks) {
          point.fromArray(landmark).applyMatrix4(matrix).project(camera);
          assert.ok(Math.abs(point.x) < 0.94 && point.y < 0.86 && point.y > (i ? -0.43 : -0.62),
            `Keep the pair in frame at aspect ${aspect}, t=${time}`);
        }
      }
    }
  }
});

test('older, sparsely sampled flight paths also get a speed-dependent turn', () => {
  const path = Array.from({ length: 36 }, (_, i) => {
    const angle = 2 * Math.PI * i / 36;
    return [88 * Math.cos(angle), 50, 55 * Math.sin(angle)];
  });
  const sparse = travel({ path, speed: 26, lean: 0.8, closed: true });
  assert.equal(sparse.look, 14.3);
  assert.equal(travel({ path, speed: 26, look: 3.5, lean: 0.8, closed: true }).look, 3.5);
  for (let frame = 0; frame < sparse.length / sparse.speed * 60; frame++)
    assert.ok(degrees(position(sparse, frame / 60).roll - position(sparse, (frame + 1) / 60).roll) < 1.5);
});

test('scenery checks flag abrupt turns and ambiguous camera subjects without penalizing smooth banks', () => {
  const problems = [], notes = new Set();
  checkPaths(flights().map(({ motion }) => travel(motion)), notes, problems);
  assert.deepEqual(problems, []);
  assert.equal(notes.size, 1);
  assert.match([...notes][0], /red-leader/);
  const path = [[0, 0], [0, 30], [30, 30], [30, 0]];
  const sharp = travel({ path, speed: 26, lean: 0.8, look: 0.7, closed: true, tag: 'plane' });
  checkPaths([sharp, sharp], notes, problems);
  assert.match(problems[0], /unique/);
  assert.ok([...notes].some((text) => /Sharp .*plane.*° in one frame/.test(text)));
});
