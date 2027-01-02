import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, body, motion, rows, stride } from '../src/motion/motions.ts';
import { leg, runningStep } from '../src/falkenried-1945/shared/running.js';

test('a running boot rolls from heel to toe, leaves the ground and comes back without slipping', () => {
  const list = [
    motion(runningStep('pelvis')),
    ...Object.entries(leg).map(([joint, yz], i) => motion(runningStep(joint, [0.091, ...yz]), i)),
  ];
  stride(list);
  const b = body(list), length = list[0].stride, boot = 3 * rows;
  const sole = (z) => [4, 8].map((r) =>
    b.out[boot + r + 1] * (leg.ankle[0] - 0.07) + b.out[boot + r + 2] * (leg.ankle[1] + z) + b.out[boot + r + 3]);
  let lift = 0;
  for (let i = 0; i <= 240; i++) {
    const walked = length * i / 240;
    advance(b, { dt: 0, trains: [], walked, pace: 1 });
    const [yHeel, heel] = sole(-0.098), [yToe, toe] = sole(0.196), y = Math.min(yHeel, yToe);
    if (i <= 80) {
      const planted = (i < 20 ? heel + 0.098 : toe - 0.196) + walked;
      assert.ok(Math.abs(y) < 0.004 && Math.abs(planted - 0.247) < 0.002, 'The planted point holds still');
    }
    assert.ok(y > -0.004, 'Boot above ground');
    lift = Math.max(lift, y);
  }
  assert.ok(lift > 0.23 && lift < 0.3, 'A clear flight phase');
});
