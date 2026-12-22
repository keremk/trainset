import { catalog } from '../railway/catalog.ts';
import type { Copy } from '../railway/layout.ts';
import { extent } from '../track/running.ts';
import { footprint } from '../world/plots.ts';
import { cell, nx, nz, stride, type Snowfield } from './terrain.ts';

// Only builder selections use the obstacle map. The moving camera can let
// an individual tree or bridge pass in front without reacting to it.
export class Sightline {
  private readonly skyline: Float32Array;
  private field: Snowfield;
  constructor(field: Snowfield) {
    this.field = field;
    this.skyline = new Float32Array(field.y);
  }
  private mark(x: number, z: number, r: number, roof: (u: number, v: number) => number) {
    const a = (x + extent.x) / cell,
      b = (z + extent.z) / cell;
    const d = r / cell;
    for (let j = Math.max(0, Math.ceil(b - d)); j <= Math.min(nz, b + d); j++)
      for (let i = Math.max(0, Math.ceil(a - d)); i <= Math.min(nx, a + d); i++) {
        const k = j * stride + i;
        this.skyline[k] = Math.max(this.skyline[k], roof((i - a) * cell, (j - b) * cell));
      }
  }
  update(items: Copy[]) {
    this.skyline.set(this.field.y);
    for (const t of this.field.roots) {
      const r = t.w * 0.206 + 0.178;
      this.mark(t.x, t.z, r, (u, v) => t.y + t.h * (1 - (Math.hypot(u, v) * 0.728) / r));
    }
    for (const item of items) {
      if (!item.pose || catalog[item.model].kind !== 'Buildings') continue;
      const p = footprint(item, item.pose);
      const roof = item.pose.y + 9.7;
      this.mark(p.x, p.z, Math.hypot(p.w, p.d) + 0.7, (x, z) =>
        Math.abs(x * p.c - z * p.s) < p.w + 0.5 && Math.abs(x * p.s + z * p.c) < p.d + 0.5 ? roof : -10,
      );
    }
  }
  // Check the line of sight to the selected vehicle when the builder opens on a grade.
  // The camera is static here so one ray is sufficient, even in a tight bend.
  angle = (x: number, y: number, z: number, u: number, v: number, range: number) => {
    let incline = 0;
    for (let j = 2.24; j <= range; j += 0.55) {
      const a = Math.round((extent.x + x + u * j) / cell),
        b = Math.round((extent.z + z + v * j) / cell);
      if (a < 0 || a > nx || b < 0 || b > nz) continue;
      incline = Math.max(incline, (this.skyline[b * stride + a] - y + 1.25) / j);
    }
    return Math.min(1.13, Math.atan(incline) + 0.07);
  };
}
