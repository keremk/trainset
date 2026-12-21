import test from 'node:test';
import assert from 'node:assert/strict';
import { figures } from '../src/railway/figures.ts';
import { armPose, legPose } from '../src/world/poses.ts';

const length = (a, b) => Math.hypot(...a.map((p, i) => p - b[i]));

test('the supporting ankle is under the body, with room for both shoes and the free knee', () => {
  for (const [style, person] of Object.entries(figures)) {
    const side = Math.sign(person.stance[2]);
    const support = legPose(person, side);
    const free = legPose(person, -side);
    assert.ok(side * support.x > 0 && side * free.x < 0, style + ' crosses its legs');
    assert.ok(Math.abs(support.x) < Math.abs(free.x), style + ' leans away from its weight');
    assert.ok(Math.abs(support.x - free.x) > 0.14, style + ' shoes overlap');
    assert.ok(free.bend > support.bend && free.bend < 0.07, style + ' knee flexion');
    for (const leg of [support, free]) {
      assert.ok(leg.toe * leg.x > 0 && leg.knee * leg.x > 0, style + ' reversed knee or toe');
    }
  }
});

test('both arms of each static figure bend toward the front of the coat', () => {
  for (const [style, person] of Object.entries(figures)) {
    for (const side of [-1, 1]) {
      const { shoulder, elbow, wrist, action } = armPose(person, side);
      const label = style + ' ' + action;
      // +Z is the direction the buttons and toes face. From the side, a
      // reverse elbow puts the wrist behind the line from shoulder to elbow.
      const bend =
        (shoulder[1] - elbow[1]) * (wrist[2] - elbow[2]) -
        (elbow[1] - wrist[1]) * (elbow[2] - shoulder[2]);
      assert.ok(bend > 0, label + ' bends backward');
      assert.ok(wrist[2] > elbow[2], label + ' forearm points behind the body');
      assert.ok(wrist[0] * side > 0, label + ' crosses the center seam');
      const upper = length(shoulder, elbow),
        fore = length(elbow, wrist);
      assert.ok(upper > 0.25 && upper < 0.32, label + ' upper sleeve length');
      assert.ok(fore > 0.21 && fore < 0.28, label + ' forearm length');
    }
  }
});

test('the Visitor supports the cane with his right hand and rests his left in front of his thigh', () => {
  const visitor = figures['person-6'];
  const right = armPose(visitor, -1),
    left = armPose(visitor, 1);
  assert.equal(right.action, 'cane');
  assert.equal(left.action, 'relaxed');
  assert.ok(right.wrist[2] > left.wrist[2] && left.wrist[2] > 0);
  assert.ok(left.wrist[1] < right.wrist[1]);
});
