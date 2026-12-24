import test from 'node:test';
import assert from 'node:assert/strict';
import { graphics, Resolution } from '../src/render/resolution.ts';

const sample = (r, n, dt) => {
  for (let i = 0; i < n; i++) r.observe(dt);
};

test('Auto starts from screen size and ignores loading and occasional stalls', () => {
  for (const [w, h, dpr] of [[1280, 800, 1], [750, 1246, 2], [390, 844, 3], [3840, 2160, 1]]) {
    const r = new Resolution();
    const initial = r.ratio(w, h, dpr, false);
    assert.ok(initial * initial * w * h <= 2350000.1);
    assert.ok(initial <= 2);
    sample(r, 16, 0.1);
    for (let i = 0; i < 96; i++) r.observe(i % 9 === 0 ? 0.1 : 1 / 60);
    assert.equal(r.ratio(w, h, dpr, false), initial);
    assert.equal(r.ratio(w, h, dpr, true), initial);
  }
  assert.equal(new Resolution().ratio(1280, 800, 1, false), 1.25);
});

test('Auto responds to sustained stalls, restores detail at rest and scales up with headroom', () => {
  const r = new Resolution();
  const size = () => r.ratio(1440, 900, 2, false);
  const initial = size();
  sample(r, 80, 0.1);
  const first = size();
  assert.ok(first < initial && r.distance(false) < 1);
  sample(r, 300, 1 / 30);
  assert.ok(size() < first && size() > 0);
  assert.equal(r.ratio(1440, 900, 2, true), initial);
  assert.equal(r.distance(true), 1);
  sample(r, 3400, 1 / 60);
  assert.ok(size() > initial && r.distance(false) > 1);
  r.resize();
  assert.equal(size(), initial);
});

test('manual choices apply while paused and remain in effect regardless of frame time', () => {
  const r = new Resolution();
  const size = (paused) => r.ratio(1920, 1080, 1, paused);
  const normal = size(false);
  r.choose('smoother');
  const low = size(true);
  sample(r, 3000, 1 / 60);
  assert.equal(size(false), low);
  assert.ok(low < normal && r.distance(true) < 1);
  r.choose('detail');
  const high = size(true);
  sample(r, 300, 0.1);
  assert.equal(size(false), high);
  assert.ok(high > normal && r.distance(true) > 1);
  assert.equal(r.ratio(3840, 2160, 1, true), 1);
  r.choose('auto');
  assert.equal(size(false), normal);
  assert.equal(graphics(new URLSearchParams('fullres')), 'detail');
  assert.equal(graphics(new URLSearchParams('adaptive')), 'auto');
});
