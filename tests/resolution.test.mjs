import test from 'node:test';
import assert from 'node:assert/strict';
import { Resolution } from '../src/render/resolution.ts';

test('motion adapts to sustained frame drops and paused inspection restores detail', () => {
  const r = new Resolution(),
    size = () => r.ratio(1440, 900, 2, false);
  const initial = size();
  assert.ok(Math.abs(initial * initial * 1440 * 900 - 2190000) < 0.1);
  for (let i = 0; i < 60; i++) r.observe(i % 9 === 0 ? 0.033 : 1 / 60);
  assert.equal(size(), initial);
  for (let i = 0; i < 800; i++) r.observe(1 / 30);
  const slow = size();
  assert.ok(slow < initial && slow > 0.63 * initial);
  assert.equal(r.ratio(1440, 900, 2, true), initial);
  for (let i = 0; i < 2300; i++) r.observe(1 / 60);
  assert.equal(size(), initial);
});
test('a resize resets adaptive settings and obeys the display pixel ratio', () => {
  const r = new Resolution();
  for (let i = 0; i < 100; i++) r.observe(0.033);
  assert.ok(r.ratio(1280, 800, 1, false) < 1);
  r.resize();
  assert.equal(r.ratio(1280, 800, 1, false), 1);
  assert.equal(r.ratio(390, 844, 3, false), 1.8);
});
