// The ways of those who walk, skate or ride. Someone whom the owner puts elsewhere takes the way along.
// Whoever finds it blocked there stands still, and so does everyone whose way somebody builds on.
import type { Travel } from '../motion/motions.ts';
import type { Copy } from '../railway/layout.ts';
import { contains, type Plot, type Plots } from './plots.ts';

export class Walks {
  private ways: ReadonlyMap<string, Travel>;
  private plots: Pick<Plots, 'inspect' | 'foot'>;
  // Where each of them was put last, and the way from there
  private moved = new Map<string, { spot: string; way?: Travel }>();
  constructor(ways: ReadonlyMap<string, Travel>, plots: Pick<Plots, 'inspect' | 'foot'>) {
    this.ways = ways;
    this.plots = plots;
  }
  // "built" is what stands on the table now and didn't at the start.
  of(base: Copy, current: Copy, built: readonly Plot[]): Travel | undefined {
    const start = this.ways.get(base.id),
      { x, z, yaw } = current.pose ?? base.pose!,
      spot = [x, z, yaw].join(' ');
    if (!start) return;
    let last = this.moved.get(base.id);
    if (last?.spot !== spot) this.moved.set(base.id, (last = { spot, way: this.carried(start, base, current) }));
    const { way } = last;
    if (!way) return;
    for (let i = 0; i < way.path.length; i += 3) if (built.some((p) => contains(p, way.path[i], way.path[i + 2], 0.3))) return;
    return way;
  }
  private carried(way: Travel, { pose: from }: Copy, item: Copy): Travel | undefined {
    const to = item.pose;
    if (!from || !to || (Math.hypot(from.x - to.x, from.z - to.z) < 0.01 && Math.abs(from.yaw - to.yaw) < 0.001)) return way;
    const path = way.path.slice(),
      a = to.yaw - from.yaw,
      [c, s] = [Math.cos(a), Math.sin(a)];
    for (let i = 0; i < path.length; i += 3) {
      const [x, z] = [path[i] - from.x, path[i + 2] - from.z];
      path[i] = to.x + c * x + s * z;
      path[i + 2] = to.z - s * x + c * z;
      path[i + 1] = this.plots.foot(path[i], path[i + 2]);
      if (i % 6 === 0 && this.plots.inspect(item, [], path[i], path[i + 2], 0).issue) return;
    }
    return { ...way, path };
  }
}
