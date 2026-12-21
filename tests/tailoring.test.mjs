import test from 'node:test';
import assert from 'node:assert/strict';
import { frontOf, shirtFront } from '../src/world/tailoring.ts';

// A sloped jacket with a narrower band that comes forward at the throat.
// The shirts must still fit if the underlying chest changes.
function swatch(width, bottom, top, depth) {
  const points = [bottom, top].flatMap((y) => [-width, width].flatMap((x) => [x, y, depth(x, y)]));
  return { points, indexes: [0, 1, 2, 2, 1, 3] };
}

test('the fitted surface follows the nearest garment and skips back faces', () => {
  const slope = (x, y) => 0.145 - (y - 1.3) * 0.32 + x * 0.1;
  const coat = swatch(0.18, 1.2, 1.51, slope);
  const band = swatch(0.075, 1.45, 1.52, () => 0.093);
  const back = swatch(0.18, 1.2, 1.51, () => 0.2);
  back.indexes.reverse();
  for (const depth of [frontOf(coat, band, back), frontOf(back, band, coat)]) {
    // Both sides of the diagonal, the shared edge and the neckband overlap.
    for (const [x, y] of [
      [-0.085, 1.3],
      [0.12, 1.43],
      [0, 1.355],
      [0, 1.45],
    ]) {
      assert.ok(Math.abs(depth(x, y) - slope(x, y)) < 1e-9);
    }
    assert.ok(Math.abs(depth(0, 1.49) - 0.093) < 1e-9);
    assert.throws(() => depth(0.14, 1.52), /supporting surface/);
  }
});

for (const short of [false, true]) {
  test('the collar, tie and lapels stay on the ' + (short ? 'short' : 'long') + ' jacket', () => {
    const depth = (x, y) => (short ? 0.16 : 0.14) - 0.34 * (y - 1.3) - 2 * x * x;
    const { opening, shirt, lapels, collars, blade, knot } = shirtFront(depth, short);
    for (const piece of [shirt, ...lapels, ...collars, blade, knot]) {
      // Check the cut edges turn back into the cloth. A floating plate can
      // look right from the front while missing the body completely in profile.
      const offsets = [];
      for (let i = 0; i < piece.points.length; i += 3) {
        const [x, y, z] = piece.points.slice(i, i + 3);
        offsets.push(z - depth(x, y));
      }
      assert.ok(Math.min(...offsets) < 0 && Math.max(...offsets) > 0);
      assert.ok(offsets.every((value) => value >= -0.003 && value < 0.019));
    }
    // Trace the centre line from the fastening through the knot and check
    // both collar points where they turn over the shirt.
    const linen = frontOf(shirt),
      tie = frontOf(blade, knot);
    for (let y = opening + 0.002; y < 1.485; y += 0.002) {
      assert.ok(tie(0, y) > linen(0, y), 'tie behind shirt at ' + y);
    }
    assert.ok(tie(0, 1.494) > depth(0, 1.494));
    for (const [i, side] of [-1, 1].entries()) {
      const x = side * 0.04;
      assert.ok(frontOf(collars[i])(x, 1.44) > linen(x, 1.44));
      assert.ok(frontOf(lapels[i])(side * 0.06, 1.36) > linen(side * 0.06, 1.36));
    }
  });
}
