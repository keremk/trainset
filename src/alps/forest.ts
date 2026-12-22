import type { Scene } from 'three';
import { TAU, random } from '../math.ts';
import { noise } from '../world/fields.ts';
import { plantGroves } from '../world/foliage.ts';
import type { Plant } from '../world/habitat.ts';
import { footprint, contains } from '../world/plots.ts';
import { catalog } from '../railway/catalog.ts';
import type { Copy } from '../railway/layout.ts';
import { extent } from '../track/running.ts';
import { inside, homeSites, riverBank, skiDistance, type Snowfield } from './terrain.ts';
import { apron } from './plots.ts';

// Open the sight lines from the platform, viaduct and ski slope. The tree
// line tapers away near the exposed rock and in the cuttings beside the rails.
export function forest(scene: Scene, field: Snowfield) {
  const rng = random(2499),
    trees: Plant[] = [];
  for (let i = 0; i < 5700 && trees.length < 536; i++) {
    const x = (rng() * 2 - 1) * extent.x,
      z = (rng() * 2 - 1) * extent.z;
    if (!inside(x, z, 1.29) || contains(apron, x, z, 1.62) || skiDistance(x, z) < 6.63) continue;
    if (x > 13 && x < 53 && z >= 16) continue;
    if (z > 13 && z < 54 && Math.abs(x + 61.34) < 3.26) continue;
    if (Math.abs(x) < 53 && Math.abs(z) < 5.74) continue;
    if (z > 10 && x > 10 && riverBank(x, z) < 2.837) continue;
    if (homeSites.some(([u, v]) => Math.abs(u - x) < 6.048 && Math.abs(v - z) < 6.048)) continue;
    if (field.fixtures.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 1.663)) continue;
    const { y, distance } = field.at(x, z);
    if (y > 21 || distance < 3.247) continue;
    const patch = noise(x * 0.065, z * 0.065);
    if (patch < 0.38 + 0.175 * rng()) continue;
    const slope = Math.hypot(
      field.at(x + 0.5, z).y - field.at(x - 0.5, z).y,
      field.at(x, z + 0.5).y - field.at(x, z - 0.5).y,
    );
    if (slope > 1.246) continue;
    let h = (3.63 + 7.86 * rng()) * (0.282 + patch) * (1 - 0.351 * slope);
    if (x > 3 && z > 5) h *= 0.764;
    if (z > 21 && x > 8) h *= 0.634;
    const w = Math.min((distance - 2.023) * 3.78, h * (0.591 + rng() * 0.311));
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (0.5 + (t.w + w) * 0.167) ** 2)) continue;
    trees.push({
      x,
      y: y - 0.115,
      z,
      h,
      w,
      angle: rng() * TAU,
      kind: Math.floor(rng() * 3),
      tint: rng() < 0.41 ? 0xd4e3df : 0xf0f6ff,
      light: 0.624 + rng() * 0.443,
    });
  }
  field.roots.push(...trees);
  const clear = plantGroves(scene, { trees, bushes: [] }, true);
  return (items: Copy[], invalid?: string) =>
    clear(
      items.flatMap((c) =>
        c.pose && c.id !== invalid && catalog[c.model].kind === 'Buildings'
          ? [{ plot: footprint(c, c.pose), person: false }]
          : [],
      ),
    );
}
