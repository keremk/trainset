import * as T from 'three';
import {
  catalog,
  isEngine,
  isSwiss,
  isVehicle,
  type EngineId,
  type SwissId,
  type VehicleId,
} from '../railway/catalog.ts';
import { original, type Copy, type Item, type Vehicle } from '../railway/layout.ts';
import { track, type Frame } from '../railway/line.ts';
import type { Site } from '../world/sites.ts';
import { Settlement } from '../world/settlement.ts';
import { Batch, PI, shadow } from '../render/kit.ts';
import { Appearance } from './appearance.ts';
import { locomotive } from './locomotive.ts';
import { branchEngine } from './branch.ts';
import { electric } from './electric.ts';
import { shunter } from './shunter.ts';
import { swissVehicle } from './swiss.ts';
import { rollSwiss } from './swiss-gear.ts';
import { wagon } from './wagons.ts';

type Motion = (s: number, frame: Frame) => void;
const engines: Record<Exclude<EngineId, SwissId>, (group: T.Group) => Motion> = {
  engine: locomotive,
  shunter,
  branch: branchEngine,
  electric,
};
interface Kit {
  sample: T.Group;
  runner: T.Group;
  spin?: Motion;
}
export interface RunningModel {
  root: T.Group;
  finish: Appearance;
  spin: Motion;
}

// Create each geometry once. The sample is independent of the animated rig and
// remains at wheel phase zero, even when the owner edits a moving vehicle.
export class ModelLibrary {
  private kits = new Map<VehicleId, Kit>();
  readonly village: Settlement;
  get sites() {
    return this.village.sites;
  }
  constructor(sites: Site[], scene?: T.Scene, originals?: () => Settlement) {
    this.village = new Settlement(sites, scene, originals);
  }

  private kit(id: VehicleId) {
    let kit = this.kits.get(id);
    if (!kit) {
      const car = catalog[id],
        runner = new T.Group();
      runner.name = car.name;
      let spin: Motion | undefined;
      if (isSwiss(id)) swissVehicle(runner, id);
      else if (isEngine(id)) {
        spin = engines[id](runner);
        spin(0, track(0));
      } else wagon(runner, id);
      const sample = runner.clone();
      const b = new Batch();
      b.plane(0x000000, [0, -0.045, 0], car.length * 1.35, 4.7, shadow, [-PI / 2, 0, 0]);
      b.build(runner, 'Contact', false, false);
      kit = { sample, runner, spin };
      this.kits.set(id, kit);
    }
    return kit;
  }

  // This prototype has one locomotive. Its valve gear is bound to the rig.
  // Wagons may repeat, each with its own wheel transforms and body finish.
  running(item: Vehicle): RunningModel {
    const kit = this.kit(item.model);
    const root = kit.spin ? kit.runner : kit.runner.clone();
    const axles = root.children.filter((node) => node.userData.axle);
    const r = catalog[item.model].wheelRadius;
    const spin = isSwiss(item.model)
      ? rollSwiss(root, item.model)
      : (kit.spin ??
        ((distance: number) => {
          for (const axle of axles) axle.rotation.z = -distance / r;
        }));
    const finish = new Appearance(root, original(item.model));
    finish.set(item);
    return { root, spin, finish };
  }

  display(item: Item, siteId?: string) {
    const site =
      !isVehicle(item.model) || this.sites.some((s) => s.base.id === siteId)
        ? this.village.pattern(item, siteId)
        : undefined;
    const sample = site?.sample ?? (isVehicle(item.model) ? this.kit(item.model).sample : undefined);
    if (!sample) throw Error('Missing model ' + item.model);
    const root = sample.clone();
    const finish = new Appearance(root, site?.base ?? original(item.model));
    finish.set(item);
    return { root, finish };
  }

  repaint(items: Copy[]) {
    return this.village.sync(items);
  }
}
