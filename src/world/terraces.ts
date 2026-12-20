import type { BufferGeometry } from 'three';
import { smooth } from '../math.ts';
import { board } from '../railway/line.ts';
import type { Copy, Pose } from '../railway/layout.ts';
import { type Ground, nx, nz, stride, railwayDistance } from './habitat.ts';
import { bank } from './fields.ts';
import { contains, dock, footprint, platform, type Plot } from './plots.ts';

export interface Clearing {
  plot: Plot;
  person: boolean;
  pose: Pose;
}

// The original survey remains immutable. Compute just the lattice points
// needed to blend the raised footing back into the existing hillside.
export function embankments(ground: Ground, clearings: Clearing[], scenery: Copy[]) {
  const raised = new Map<number, number>();
  for (const { plot, person, pose } of clearings) {
    if (person || contains(platform, plot.x, plot.z) || contains(dock, plot.x, plot.z)) continue;
    const run = 2.84;
    const radius = Math.hypot(plot.w + run, plot.d + run);
    const nearby = scenery
      .filter(
        (c) =>
          c.pose && c.pose !== pose && Math.hypot(c.pose.x - plot.x, c.pose.z - plot.z) < radius + 10,
      )
      .map((c) => footprint(c, c.pose!));
    const col = (board.x + plot.x) * 2,
      row = (board.z + plot.z) * 2;
    for (let j = Math.max(0, Math.ceil(row - radius * 2)); j <= Math.min(nz, row + radius * 2); j++)
      for (let i = Math.max(0, Math.ceil(col - radius * 2)); i <= Math.min(nx, col + radius * 2); i++) {
        const k = j * stride + i;
        const y = ground.levels[k];
        const rise = pose.y - 0.15 - y;
        if (rise < 0.015 || rise > 5.6) continue;
        const x = i * 0.5 - board.x,
          z = j * 0.5 - board.z,
          dx = x - plot.x,
          dz = z - plot.z;
        const u = Math.max(0, Math.abs(plot.c * dx - plot.s * dz) - plot.w);
        const v = Math.max(0, Math.abs(plot.s * dx + plot.c * dz) - plot.d);
        const distance = Math.hypot(u, v);
        if (distance > run || contains(platform, x, z, 0.4) || contains(dock, x, z, 0.4)) continue;
        if (nearby.some((other) => contains(other, x, z, 0.6))) continue;
        const blend =
          smooth(run, 0.64, distance) *
          smooth(2.07, 3.98, railwayDistance(x, z)) *
          smooth(0, 1.4, bank(x, z)) *
          smooth(0, 1.35, Math.min(board.x - Math.abs(x), board.z - Math.abs(z)));
        if (blend > 0) raised.set(k, Math.max(raised.get(k) ?? y, y + rise * blend));
      }
  }
  return raised;
}

// Every terrain tile references these same attributes. Restoring previous
// vertices first avoids permanently stamping an edit or accumulating error.
export function terraces(ground: Ground, geometry: BufferGeometry) {
  const { position } = geometry.attributes;
  let previous = new Map<number, number>();
  return (plots: Clearing[], scenery: Copy[]) => {
    const raised = embankments(ground, plots, scenery);
    if (raised.size === previous.size && [...raised].every(([k, h]) => h === previous.get(k))) return;
    for (const k of previous.keys()) position.setY(k, ground.levels[k]);
    for (const [k, h] of raised) position.setY(k, h);
    previous = raised;
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
