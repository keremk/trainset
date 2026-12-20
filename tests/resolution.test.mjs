import test from 'node:test';
import assert from 'node:assert/strict';
import { Resolution } from '../src/render/resolution.ts';

test('normal running stays at inspection resolution even after sustained frame drops', () => {
  for (const [w, h, dpr] of [
    [1280, 800, 1],
    [750, 1246, 2],
    [390, 844, 3],
    [3840, 2160, 1],
  ]) {
    const r = new Resolution();
    const initial = r.ratio(w, h, dpr, false);
    assert.ok(initial * initial * w * h <= 2350000.1);
    assert.ok(initial <= 2);
    for (let i = 0; i < 1200; i++) r.observe(1 / 28);
    assert.equal(r.ratio(w, h, dpr, false), initial);
    assert.equal(r.ratio(w, h, dpr, true), initial);
  }
  assert.equal(new Resolution().ratio(1280, 800, 1, false), 1.25);
});

test('only opt-in adaptive mode steps down, then recovers after a sustained run', () => {
  const r = new Resolution('adaptive'),
    size = () => r.ratio(1440, 900, 2, false);
  const initial = size();
  assert.ok(Math.abs(initial * initial * 1440 * 900 - 2350000) < 0.1);
  for (let i = 0; i < 60; i++) r.observe(i % 9 === 0 ? 0.033 : 1 / 60);
  assert.equal(size(), initial);
  for (let i = 0; i < 800; i++) r.observe(1 / 30);
  const slow = size();
  assert.ok(slow < initial && slow >= 0.72 * initial);
  assert.equal(r.ratio(1440, 900, 2, true), initial);
  for (let i = 0; i < 2300; i++) r.observe(1 / 60);
  assert.equal(size(), initial);
});

test('resize resets adaptation and the higher resolution mode keeps its own pixel cap', () => {
  const r = new Resolution('adaptive');
  for (let i = 0; i < 300; i++) r.observe(0.033);
  assert.equal(r.ratio(1280, 800, 1, false), 1);
  r.resize();
  assert.equal(r.ratio(1280, 800, 1, false), 1.25);
  assert.equal(r.ratio(390, 844, 3, false), 2);
  const high = new Resolution('fullres');
  for (let i = 0; i < 300; i++) high.observe(0.05);
  const ratio = high.ratio(1920, 1080, 1, false);
  assert.ok(Math.abs(ratio * ratio * 1920 * 1080 - 3900000) < 0.1);
  assert.equal(high.ratio(800, 600, 1, true), 2);
});
