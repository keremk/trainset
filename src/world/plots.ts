import { catalog, isScenery, listed, type SceneryId } from '../railway/catalog.ts';
import { modelName } from '../railway/choices.ts';
import { board, length, offset, track, type Point } from '../railway/line.ts';
import type { Copy, Item, Pose } from '../railway/layout.ts';
import { bank, height, riverY } from './fields.ts';
import { railwayDistance } from './habitat.ts';

// Ground-level widths and depths, in the same full-size metres as the track.
// A little space for steps is included. High eaves can overhang the pavement.
const sizes: Record<SceneryId, [number, number]> = {
  chalet: [9.18, 7.95],
  alpineStation: [12.4, 6.6],
  skier: [1.08, 1.98],
  skiGuest: [0.879, 0.774],
  cottage: [8.8, 7.2],
  house: [9.1, 7.63],
  station: [13.15, 8.05],
  mill: [12.38, 6.34],
  shed: [11.28, 7.78],
  signal: [7.95, 5.51],
  tower: [5.93, 5.93],
  inn: [12.67, 9.82],
  chapel: [7.68, 10.48],
  master: [0.7, 0.64],
  porter: [0.76, 0.68],
  passenger: [0.72, 0.66],
  cyclist: [0.62, 1.84],
  sheep: [0.66, 1.62],
  grazingSheep: [0.66, 1.72],
  lamb: [0.42, 0.98],
};

export function dimensions(model: Item['model']) {
  if (!isScenery(model)) throw Error('Choose a building or person.');
  return listed.get(model)?.size ?? sizes[model];
}
export interface Plot extends Point {
  w: number;
  d: number;
  s: number;
  c: number;
}
export function rectangle(x: number, z: number, width: number, depth: number, yaw = 0): Plot {
  return { x, z, w: width / 2, d: depth / 2, c: Math.cos(yaw), s: Math.sin(yaw) };
}
export function footprint(item: Item, pose: Pose): Plot {
  if (!isScenery(item.model)) throw Error('This item belongs on the track.');
  return rectangle(pose.x, pose.z, ...dimensions(item.model), pose.yaw);
}
export function onPlot(p: Plot, u: number, v: number) {
  return { x: p.x + p.c * u + p.s * v, z: p.z - p.s * u + p.c * v };
}
export function contains(p: Plot, x: number, z: number, pad = 0) {
  const u = x - p.x,
    v = z - p.z;
  return Math.abs(u * p.c - v * p.s) < p.w + pad && Math.abs(u * p.s + v * p.c) < p.d + pad;
}
// Compare projections onto the two local axes of both rectangles. This also
// detects a long rotated building crossing a narrow platform or trackside sign.
export function overlaps(a: Plot, b: Plot, pad = 0.05) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const cos = Math.abs(a.s * b.s + a.c * b.c),
    sin = Math.abs(a.s * b.c - a.c * b.s);
  return (
    Math.abs(a.c * x - a.s * z) < a.w + b.w * cos + b.d * sin + pad &&
    Math.abs(a.s * x + a.c * z) < a.d + b.d * cos + b.w * sin + pad &&
    Math.abs(b.c * x - b.s * z) < b.w + a.w * cos + a.d * sin + pad &&
    Math.abs(b.s * x + b.c * z) < b.d + a.d * cos + a.w * sin + pad
  );
}

export const platform = rectangle(2, 23.41, 39.76, 14.31);
export const dock = rectangle(15, -20.777, 19, 8.084);
const fixtures: Plot[] = [
  ...[-14.632, -4.73, 0.715, 13.436, 20.07].map((x) => rectangle(x, 27.176, 0.34, 0.34)),
  ...[-7.88, 1.183, 10.049, 16.895].map((x) => rectangle(x, 25.25, 2.38, 0.74)),
  ...[-13.48, 17.509].flatMap((x) => [-1, 1].map((s) => rectangle(x + s * 1.548, 28.314, 0.17, 0.17))),
  rectangle(2.73, 25.59, 1.3, 0.33),
  rectangle(-10.93, 23.66, 3.41, 1.1),
  rectangle(8.17, -22.93, 3.41, 1.1),
  rectangle(20.17, -22.93, 3.41, 1.1),
  rectangle(-2.64, 16.52, 11.86, 0.16),
  rectangle(14.64, 16.52, 11.86, 0.16),
  rectangle(-19.37, 29.626, 0.54, 0.54),
  rectangle(39, -29.4, 0.54, 0.54),
  rectangle(-18.78, 28.6, 1.8, 3.86),
  rectangle(22.78, 28.6, 1.8, 3.86),
  rectangle(6, 15.46, 4.4, 1.73),
];
for (let i = 0; i < 19; ++i) {
  const p = track(90 + i * 13),
    { x, z } = offset(p, 4.3);
  if ((p.z < -24 && x > -40 && x < 36) || height(x, z) < -0.2) continue;
  fixtures.push(rectangle(x, z, 0.4, 0.4));
}
for (let i = 1; i < 32; i += 2) {
  const { x, z } = offset(track((length * i) / 32), -2.841);
  if (height(x, z) >= -0.3) fixtures.push(rectangle(x, z, 0.27, 0.27));
}
export type Survey = { pose: Pose; issue: string; plot: Plot };
export class Plots {
  ground: { at(x: number, z: number): { y: number }; roots: Point[] };
  readonly surfaces: ReadonlyArray<readonly [Plot, number]> = [
    [platform, 1.026],
    [dock, 1.186],
  ];
  // Where a ray lands that misses the modelled land
  readonly base: number = 0;
  constructor(ground: Plots['ground']) {
    this.ground = ground;
  }
  level(x: number, z: number) {
    if (contains(platform, x, z)) return 1.026;
    if (contains(dock, x, z)) return 1.186;
    return Math.max(riverY, this.ground.at(x, z).y);
  }

  // Where somebody's feet are
  foot(x: number, z: number) {
    return this.level(x, z);
  }

  inspect(item: Item, others: Copy[], x: number, z: number, yaw: number, ignore?: string): Survey {
    const person = catalog[item.model].kind === 'People';
    const pose = { x, y: this.level(x, z), z, yaw };
    const plot = footprint(item, pose);
    const result = (issue: string) => ({ pose, plot, issue });
    let min = pose.y,
      max = pose.y;
    const surface = contains(platform, x, z) ? platform : contains(dock, x, z) ? dock : undefined;
    const nx = Math.ceil(plot.w * 2),
      nz = Math.ceil(plot.d * 2);
    // Check edges and the interior at most one metre apart. Testing the centre
    // or just the corners misses a rail passing right through a building.
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const p = onPlot(plot, ((2 * i) / nx - 1) * plot.w, ((2 * j) / nz - 1) * plot.d);
        if (
          Math.abs(p.x) >= board.x - (person ? 0.08 : 0.72) ||
          Math.abs(p.z) >= board.z - (person ? 0.08 : 0.72)
        )
          return result('Outside the table');
        if (railwayDistance(p.x, p.z) < (person ? 1.83 : 2.55)) return result('Too close to the track');
        const h = this.ground.at(p.x, p.z).y;
        if (bank(p.x, p.z) < 0.24 || h < riverY + 0.07) return result('Too close to the river');
        if (surface && !contains(surface, p.x, p.z, 0.02)) return result('Over the platform edge');
        if (surface) continue;
        min = Math.min(min, h);
        max = Math.max(max, h);
      }
    if (!surface && (overlaps(plot, platform) || overlaps(plot, dock)))
      return result('Over the platform edge');
    if (!surface && !person) pose.y = max + 0.025;
    if (max - min > (person ? 0.34 : 3.35)) return result('Ground too steep');
    for (const c of others) {
      if (c.id === ignore || !c.pose) continue;
      // Keep eaves apart, but let a figure stand under a canopy.
      const clearance = !person && catalog[c.model].kind === 'Buildings' ? 1.35 : 0.05;
      if (overlaps(plot, footprint(c, c.pose), clearance))
        return result('Overlaps ' + modelName(c).toLowerCase());
    }
    if (fixtures.some((f) => overlaps(plot, f))) return result('Too close to a fixture');
    if (!person && [-13.48, 17.509].some((s) => overlaps(plot, rectangle(s, 28.314, 4, 0.3))))
      return result('Too close to a station sign');
    if (person && this.ground.roots.some((t) => contains(plot, t.x, t.z, 0.22)))
      return result('Too close to a tree');
    return result('');
  }
  validate = (item: Copy, others: Copy[]) => {
    const p = item.pose!;
    const test = this.inspect(item, others, p.x, p.z, p.yaw, item.id),
      // Before, people on a road stood on the land below its surface.
      off = catalog[item.model].kind === 'People' ? 0.12 : 0.001;
    return test.issue || (Math.abs(test.pose.y - p.y) > off ? 'Choose a spot on the ground' : '');
  };

  // Prefer a free location near the station, near the last placement or beside
  // a duplicate. Never move an existing item just to make space.
  suggest(item: Item, others: Copy[], center?: Point, yaw = 0): Survey {
    const person = catalog[item.model].kind === 'People';
    const start = center ?? (person ? { x: 6.25, z: 28.62 } : { x: 40.72, z: 22.48 });
    const check = (p: Point, turned = yaw) => this.inspect(item, others, p.x, p.z, turned);
    const first = check(start);
    if (!first.issue) return first;
    const step = person ? 0.94 : 2.1;
    for (let r = 1; r <= (person ? 8 : 9); r++) {
      for (let j = 0; j < r * 7; j++) {
        const a = (j / (r * 7)) * Math.PI * 2;
        const test = check({ x: start.x + step * r * Math.cos(a), z: start.z + step * r * Math.sin(a) });
        if (!test.issue) return test;
      }
    }
    // Then anywhere on the table, and a large building also at another angle. The catalog has some
    // from much larger tables.
    for (const turn of person ? [0] : [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4])
      for (let z = 40; z >= -42; z -= turn ? 2 : 4)
        for (let x = 0; x < 78; x += turn ? 2 : 4)
          for (const s of [-1, 1]) {
            const test = check({ x: s * x, z }, yaw + turn);
            if (!test.issue) return test;
          }
    return person ? first : { ...first, issue: 'This table has no clear spot for it' };
  }
}
