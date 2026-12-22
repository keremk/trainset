import { catalog } from '../railway/catalog.ts';
import { modelName } from '../railway/choices.ts';
import type { Copy, Item } from '../railway/layout.ts';
import type { Point } from '../railway/line.ts';
import { Plots, rectangle, footprint, contains, onPlot, overlaps, type Survey } from '../world/plots.ts';
import { Snowfield, inside, stationDeck, platformY, riverBank } from './terrain.ts';

export const apron = rectangle(stationDeck.x, stationDeck.z, stationDeck.w, stationDeck.d);
export class MountainPlots extends Plots {
  readonly mountain = true;
  readonly surfaces = [[apron, platformY]] as const;
  field: Snowfield;
  constructor(field: Snowfield) {
    super(field);
    this.field = field;
  }
  level(x: number, z: number) {
    return contains(apron, x, z) ? platformY : this.field.at(x, z).y;
  }
  inspect(item: Item, others: Copy[], x: number, z: number, yaw: number, ignore?: string): Survey {
    const pose = { x, y: this.level(x, z), z, yaw };
    const plot = footprint(item, pose);
    const report = (issue: string) => ({ pose, plot, issue });
    const human = catalog[item.model].kind === 'People',
      ski = item.model === 'skier';
    const raised = contains(apron, x, z);
    let min = pose.y,
      max = pose.y;
    const cols = Math.ceil(plot.w * 2),
      rows = Math.ceil(plot.d * 2);
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) {
        const p = onPlot(plot, ((i / cols) * 2 - 1) * plot.w, ((j / rows) * 2 - 1) * plot.d);
        if (!inside(p.x, p.z, human ? 0.15 : 1.04)) return report('Outside the table');
        const h = this.field.at(p.x, p.z);
        if (h.distance < (human ? 2.16 : 3.26)) return report('Too close to the track');
        if (raised && !contains(apron, p.x, p.z, 0.01)) return report('Over the platform edge');
        if (raised) continue;
        if (p.z > 13 && p.x > 5 && riverBank(p.x, p.z) < 0.57) return report('Too close to the river');
        min = Math.min(min, h.y);
        max = Math.max(max, h.y);
      }
    if (!raised && overlaps(plot, apron)) return report('Over the platform edge');
    if (max - min > (ski ? 0.986 : human ? 0.32 : 2.88)) return report('Ground too steep');
    if (!human && !raised) pose.y = max + 0.015;
    for (const c of others) {
      if (c.id === ignore || !c.pose) continue;
      if (
        overlaps(
          plot,
          footprint(c, c.pose),
          !human && catalog[c.model].kind === 'Buildings' ? 1.68 : 0.065,
        )
      )
        return report('Overlaps ' + modelName(c).toLowerCase());
    }
    if (this.field.fixtures.some((p) => contains(plot, p.x, p.z, p.r)))
      return report('Too close to a fixture');
    if (human && this.field.roots.some((t) => contains(plot, t.x, t.z, 0.36)))
      return report('Too close to a tree');
    return report('');
  }
  suggest(item: Item, others: Copy[], center?: Point, yaw = 0) {
    const suggested =
      item.model === 'skier'
        ? { x: -54, z: 25 }
        : catalog[item.model].kind === 'People'
          ? { x: -3, z: 7.18 }
          : { x: -26, z: 11 };
    return super.suggest(item, others, center ?? suggested, yaw);
  }
}
