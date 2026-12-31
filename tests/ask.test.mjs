import test from 'node:test';
import assert from 'node:assert/strict';
import { aiApps, appOf, place } from '../src/ai/apps.ts';

const wide = { left: 0, top: 25, width: 2560, height: 1415 };

test('the AI app opens in the free space beside the window', () => {
  // On the right, on the left when there is only room there, and as high as the window
  assert.deepEqual(place(wide, { left: 0, top: 25, width: 1500, height: 1415 }), { left: 1500, top: 25, width: 620, height: 1415, covered: 0 });
  assert.deepEqual(place(wide, { left: 1100, top: 60, width: 1460, height: 1000 }), { left: 480, top: 60, width: 620, height: 1000, covered: 0 });
});

test('without free space it covers the right side, where the paint panel is', () => {
  const small = { left: 0, top: 25, width: 1440, height: 875 },
    { left, width, covered } = place(small, small);
  assert.equal(left + width, 1440);
  assert.equal(covered, width);
  assert.ok(width >= 430 && width < 1440 / 2, 'The model on the left stays in sight');
  // A second screen can lie to the left of the first.
  const second = place({ left: -1920, top: 0, width: 1920, height: 1080 }, { left: -1920, top: 0, width: 1920, height: 1080 });
  assert.equal(second.left + second.width, 0);
});

test('a window that sticks out at the bottom doesn’t push the other one out, too', () => {
  const { top, height } = place(wide, { left: 0, top: 400, width: 1500, height: 1300 });
  assert.equal(top + height, 25 + 1415);
});

test('every AI app opens with the request', () => {
  for (const app of aiApps) {
    assert.equal(appOf(app.id), app);
    assert.match(app.open, /[?&](q|prompt)=$/, app.name);
  }
});
