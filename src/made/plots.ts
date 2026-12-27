// Where the owner can put buildings and people on a layout that an AI model made.
import { paving } from '../box/ground.ts';
import type { TrackView } from '../box/track.ts';
import type { Pack } from '../box/wire.ts';
import { tableTop } from '../project/draft.ts';
import { catalog } from '../railway/catalog.ts';
import { modelName } from '../railway/choices.ts';
import type { Copy, Item } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { Plots, contains, footprint, onPlot, overlaps, rectangle, type Plot, type Survey } from '../world/plots.ts';

// The land that came out of the box, in scene metres
export function landOf(pack: Pack | undefined, half: { x: number; z: number }) {
  const ground = pack?.ground;
  if (!ground) return () => tableTop;
  const { heights, cell, columns, rows } = ground,
    stride = columns + 1;
  if (
    !(heights instanceof Float32Array) ||
    !Number.isInteger(columns) ||
    !Number.isInteger(rows) ||
    columns < 1 ||
    rows < 1 ||
    heights.length !== stride * (rows + 1) ||
    !(Math.abs(cell * columns - 2 * half.x) < 0.1) ||
    heights.some((y) => !(y > -20 && y < 100))
  )
    throw Error('The scenery has bad ground.');
  return (x: number, z: number) => {
    const a = Math.min(columns - 1e-6, Math.max(0, (x + half.x) / cell)),
      b = Math.min(rows - 1e-6, Math.max(0, (z + half.z) / cell));
    const i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j,
      k = j * stride + i;
    const p = heights[k],
      q = heights[k + 1],
      r = heights[k + stride],
      s = heights[k + stride + 1];
    return tableTop + (u + v < 1 ? p + (q - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q - s) * (1 - v));
  };
}
function inside(outline: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i],
      [bx, bz] = outline[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

export class MadePlots extends Plots {
  readonly base = tableTop;
  readonly surfaces: ReadonlyArray<readonly [Plot, number]>;
  private view: TrackView;
  private water: { outline: [number, number][]; y: number }[];
  private fixtures: Pack['fixtures'];
  // How far a road lies above the land
  private road: (x: number, z: number) => number;
  constructor(view: TrackView, at: (x: number, z: number) => number, pack?: Pack) {
    super({ at: (x, z) => ({ y: at(x, z) }), roots: pack?.trunks ?? [] });
    this.view = view;
    this.surfaces = (pack?.decks ?? []).map((d) => [rectangle(d.x, d.z, d.width, d.depth, d.turn), d.y + tableTop]);
    this.water = (pack?.water ?? []).map(({ outline, y }) => ({ outline, y: y + tableTop }));
    this.fixtures = pack?.fixtures ?? [];
    this.road = paving(pack?.roads ?? []);
  }
  private deck(x: number, z: number) {
    return this.surfaces.find(([plot]) => contains(plot, x, z));
  }
  level(x: number, z: number) {
    return this.deck(x, z)?.[1] ?? this.ground.at(x, z).y;
  }
  // Where somebody's feet are: people stand on top of a road.
  foot(x: number, z: number) {
    return this.level(x, z) + (this.deck(x, z) ? 0 : this.road(x, z));
  }
  inspect(item: Item, others: Copy[], x: number, z: number, yaw: number, ignore?: string): Survey {
    const person = catalog[item.model].kind === 'People',
      pose = { x, y: this.level(x, z), z, yaw },
      plot = footprint(item, pose),
      report = (issue: string) => ({ pose, plot, issue });
    const surface = this.deck(x, z)?.[0];
    let min = pose.y,
      max = pose.y;
    const nx = Math.ceil(plot.w * 2),
      nz = Math.ceil(plot.d * 2);
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const p = onPlot(plot, ((2 * i) / nx - 1) * plot.w, ((2 * j) / nz - 1) * plot.d);
        if (this.view.edge(p.x, p.z) < (person ? 0.08 : 0.72)) return report('Outside the table');
        const y = this.level(p.x, p.z);
        // A line in a tunnel below or on a bridge high above leaves the place free.
        let close = false;
        this.view.around(p.x, p.z, person ? 1.83 : 2.55, (dot) => {
          const rail = dot.y + tableTop;
          if (rail > y - 5 && rail < y + (person ? 3.4 : 11)) close = true;
        });
        if (close) return report('Too close to the track');
        if (surface && !contains(surface, p.x, p.z, 0.02)) return report('Over the platform edge');
        if (this.water.some((w) => y < w.y + 0.05 && inside(w.outline, p.x, p.z)))
          return report('Too close to the water');
        if (surface) continue;
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    if (!surface && this.surfaces.some(([deck]) => overlaps(plot, deck))) return report('Over the platform edge');
    if (max - min > (person ? 0.4 : 3.1)) return report('Ground too steep');
    // A house stands on the land beside the road. A person stands on top of the road.
    if (person) pose.y = this.foot(x, z);
    else if (!surface) pose.y = max + 0.02;
    for (const c of others) {
      if (c.id === ignore || !c.pose) continue;
      const clearance = !person && catalog[c.model].kind === 'Buildings' ? 0.6 : 0.05;
      if (overlaps(plot, footprint(c, c.pose), clearance)) return report('Overlaps ' + modelName(c).toLowerCase());
    }
    if (this.fixtures.some((p) => contains(plot, p.x, p.z, p.r))) return report('Too close to a fixture');
    if (person && this.ground.roots.some((t) => contains(plot, t.x, t.z, 0.3))) return report('Too close to a tree');
    return report('');
  }
  suggest(item: Item, others: Copy[], center?: Point, yaw = 0): Survey {
    if (center) return super.suggest(item, others, center, yaw);
    // People like a platform. A building goes near the middle of the largest free part.
    const [deck] = this.surfaces[0] ?? [];
    if (deck && catalog[item.model].kind === 'People') return super.suggest(item, others, deck, yaw);
    const { x: w, z: d } = this.view.half;
    let best = { x: 0, z: 0 },
      room = 0;
    for (let i = -7; i <= 7; i++)
      for (let j = -5; j <= 5; j++) {
        const x = (i / 8) * w,
          z = (j / 6) * d,
          free = Math.min(this.view.edge(x, z), this.view.near(x, z, 40)?.distance ?? 40, 22);
        if (free + z / d > room) [best, room] = [{ x, z }, free + z / d];
      }
    return super.suggest(item, others, best, yaw);
  }
}
