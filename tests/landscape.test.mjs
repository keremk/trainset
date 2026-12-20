import test from 'node:test';
import assert from 'node:assert/strict';
import { board, length, track, siding } from '../src/railway/line.ts';
import { bank, channel, cottages, height, path, riverY } from '../src/world/fields.ts';
import { Ground, cell, builtUp, plantWoodland, railwayDistance, stride } from '../src/world/habitat.ts';

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
}

test('soil heights and slopes follow the rendered diagonal on both sides of a cell', () => {
  const ground = new Ground();
  // Set a non-planar square at the lower corner to distinguish the two
  // triangles from a bilinear interpolation that could leave roots floating.
  ground.levels[0] = 2;
  ground.levels[1] = 3;
  ground.levels[stride] = 5;
  ground.levels[stride + 1] = 8;
  const sample = (u, v) => ground.at(u / 2 - board.x, v / 2 - board.z);
  const a = sample(0.75, 0.25);
  near(a.y, 4);
  near(a.dx, 2);
  near(a.dz, 10);
  const b = sample(0.25, 0.75);
  near(b.y, 5);
  near(b.dx, 6);
  near(b.dz, 6);
  near(sample(0.5, 0.5).y, 5);
  near(sample(-1, -1).y, 2);
  near(ground.at(board.x, board.z).y, height(board.x, board.z));
});

test('the riverbed stays submerged and the railway stays level away from the viaducts', () => {
  const ground = new Ground();
  for (let z = -board.z; z <= board.z; z += 0.25) {
    assert.ok(ground.at(channel(z), z).y < riverY);
  }
  for (const [line, span] of [
    [track, length],
    [siding, 46],
  ]) {
    for (let d = 0; d <= span; d += 0.25) {
      const { x, z } = line(d);
      near(railwayDistance(x, z), 0);
      if (bank(x, z) > 7.4) near(ground.at(x, z).y, -0.02);
    }
  }
});

test('seeded woods occupy dry land and respect paths, buildings and rail clearances', () => {
  const ground = new Ground();
  const woodland = plantWoodland(ground);
  assert.deepEqual(plantWoodland(new Ground()), woodland);
  for (const { x, z } of cottages) assert.ok(builtUp(x, z));
  for (const [plants, clearance] of [
    [woodland.trees, 4.8],
    [woodland.bushes, 2.2],
  ]) {
    assert.ok(plants.length > 0);
    for (const { x, y, z, h, w } of plants) {
      const site = ground.at(x, z);
      near(y, site.y);
      assert.ok(y > riverY && w > 0 && h > 0);
      assert.ok(Math.abs(x) < board.x && Math.abs(z) < board.z);
      assert.ok(!builtUp(x, z) && path(x, z) > 1.2);
      assert.ok(railwayDistance(x, z) > clearance);
      for (const amount of [site.contact, site.cover, site.moisture, site.rock]) {
        assert.ok(amount >= 0 && amount <= 1);
      }
    }
  }
  for (const { x, z } of woodland.trees) {
    assert.ok(ground.at(x, z).cover > 0.5);
  }
});

test('a partial last row cannot merge opposite ends of a grass patch', () => {
  for (const width of [11, 19, 24, 27, 39]) {
    const seen = new Set();
    for (let x = -board.x; x <= board.x; x += width) {
      for (let z = -board.z; z <= board.z; z += width) {
        const key = cell(x, z, width);
        assert.ok(!seen.has(key));
        seen.add(key);
      }
    }
  }
});
