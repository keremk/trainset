import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { figures } from '../src/railway/figures.ts';
import { headPose, headSections } from '../src/world/head.ts';

// Sample the same cross-sections as loft(), including the first row
// above the join. Compare them in the coat's frame after the head turns.
const jaw = headSections.findIndex(([height]) => height > 0);
function profile(figure) {
  const { position, rotation, shape } = headPose(figure);
  return (angle) =>
    headSections.slice(0, jaw + 2).map(([y, w, d, x = 0, z = 0], i) => {
      const point = new Vector3(x + w * Math.sin(angle), y, z + d * Math.cos(angle));
      shape(point, angle, i);
      return point.applyEuler(rotation).add(position);
    });
}

test('the neck stays inside the shirt and joins the jaw smoothly on every figure', () => {
  for (const [style, figure] of Object.entries(figures)) {
    const sample = profile(figure);
    const seam = sample(-Math.PI);
    for (let j = 0; j <= 48; j++) {
      const points = sample(2 * Math.PI * (j / 48 - 0.5));
      const [base] = points;
      // The scaled shirt band has an opening about 9 cm across and an
      // outer width of 12 cm. The neck should overlap it on all sides.
      const radius = Math.hypot(base.x, base.z - 0.016);
      assert.ok(radius > 0.046 && radius < 0.06 && base.y < 1.454, style + ' leaves its collar');
      let previous;
      for (let i = 1; i < points.length; i++) {
        const step = points[i].clone().sub(points[i - 1]);
        assert.ok(step.length() > 0.001 && step.length() < 0.033, style + ' breaks at the jaw');
        step.normalize();
        // Adjacent segments must turn less than 60 degrees, even under the chin.
        if (previous) assert.ok(step.dot(previous) > 0.5, style + ' creases at the jaw');
        previous = step;
        if (j === 48) assert.ok(points[i].distanceTo(seam[i]) < 1e-8, style + ' opens at the back');
      }
    }
  }
});

test('the newspaper and watch poses lean forward without a flat ledge below the hair', () => {
  for (const style of ['person-4', 'person-1']) {
    const sample = profile(figures[style]);
    for (const angle of [-Math.PI, (-5 * Math.PI) / 6, (5 * Math.PI) / 6]) {
      const back = sample(angle);
      for (let i = 1; i < back.length; i++) {
        const rise = back[i].y - back[i - 1].y;
        assert.ok(rise > 0.5 * back[i].distanceTo(back[i - 1]), style + ' has a ledge at the nape');
      }
    }
    const nape = sample(Math.PI);
    assert.ok(nape[jaw].z > nape[0].z + 0.012, style + ' neck is still upright');
  }
});
