import test from 'node:test';
import { crank, pistonY, rodLength } from '../src/railway/gear.ts';
import assert from 'node:assert/strict';
import {
  track,
  wrap,
  length,
  stock,
  distanceToTrack,
  consist,
  Movement,
  offset,
  gauge,
  railHeadWidth,
  railSpacing,
  radius,
  siding,
  scale,
  drivingAxles,
  pilot,
  pilotPose,
} from '../src/railway/line.ts';

test('closed, continuous route with unit tangents, including reverse travel', () => {
  for (let s = -length; s < length; s += 0.1) {
    const p = track(s),
      q = track(s + length),
      r = track(s + 0.001);
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-10);
    assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-12);
    assert.ok(Math.hypot((r.x - p.x) * 1000 - p.dx, (r.z - p.z) * 1000 - p.dz) < 0.00002);
    const a = offset(p, (railSpacing - railHeadWidth) / 2),
      b = offset(p, -(railSpacing - railHeadWidth) / 2);
    assert.ok(Math.abs(railSpacing - gauge - railHeadWidth) < 1e-12);
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) / scale - 0.0165) < 1e-10);
  }
  assert.equal(wrap(-length), 0);
});

test('both outer driving wheelsets stay on the line and adjacent bodies have clearance', () => {
  for (let s = 0; s < length; s += 0.2) {
    let last;
    consist(s).forEach(({ x, z, dx, dz }, i) => {
      const car = stock[i];
      for (const sign of [-1, 1]) {
        const d = (car.wheelbase / 2) * sign + (i === 0 ? drivingAxles[1] : 0);
        assert.ok(distanceToTrack(x + d * dx, z + d * dz) < 1e-6);
      }
      if (i === 0) {
        const { offset, yaw } = pilotPose(s, { x, z, dx, dz });
        assert.ok(
          distanceToTrack(x + pilot.x * dx - dz * offset, z + pilot.x * dz + dx * offset) < 1e-5,
        );
        assert.ok(Math.abs(offset) < 0.26 && Math.abs(yaw) < 0.15);
      }
      if (last) {
        const vx = last.x - x - (dx * car.length) / 2,
          vz = last.z - z - (dz * car.length) / 2;
        assert.ok(Math.hypot(vx, vz) > 0.42 && Math.hypot(vx, vz) < 0.84);
      }
      last = { x: x - (dx * car.length) / 2, z: z - (dz * car.length) / 2 };
    });
  }
});
test('movement is time based, reversible and pausable', () => {
  const m = new Movement(),
    start = m.distance;
  m.speed = 36;
  m.advance(3);
  assert.equal(m.distance, start + 30);
  m.paused = true;
  m.advance(400);
  assert.equal(m.distance, start + 30);
  m.paused = false;
  m.direction = -1;
  m.advance(3);
  assert.equal(m.distance, start);
});
test('siding meets back straight tangentially', () => {
  assert.deepEqual(siding(0), { x: -14, z: -radius, dx: 1, dz: 0 });
  assert.equal(siding(19).dz, 0);
});

test('both connecting rods keep the same length and their crank pins are quartered', () => {
  for (let s = -50; s < 50; s += 0.025) {
    const l = crank(s, -1),
      r = crank(s, 1);
    for (const g of [l, r]) {
      assert.ok(Math.abs(Math.hypot(g.crosshead - g.bigEnd, pistonY - g.y) - rodLength) < 1e-12);
      assert.ok(g.crosshead > 1.5 && g.crosshead < 2.3);
    }
    const y = stock[0].wheelRadius;
    assert.ok(Math.abs(l.x * r.x + (l.y - y) * (r.y - y)) < 1e-12);
  }
});
