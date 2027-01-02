import * as T from 'three';
import {
  catalog,
  isEngine,
  isSwiss,
  isVehicle,
  swiss,
  type EngineId,
  type SwissId,
  type VehicleId,
} from '../railway/catalog.ts';
import { original, type Copy, type Item, type Vehicle } from '../railway/layout.ts';
import { track, type Frame } from '../railway/line.ts';
import type { Site } from '../world/sites.ts';
import { Settlement } from '../world/settlement.ts';
import type { Copies } from '../render/copies.ts';
import { Batch, PI, shadow } from '../render/kit.ts';
import { Appearance } from './appearance.ts';
import type { Moving } from '../box/wire.ts';
import { locomotive } from './locomotive.ts';
import { branchEngine } from './branch.ts';
import { electric } from './electric.ts';
import { shunter } from './shunter.ts';
import { swissVehicle } from './swiss.ts';
import { rollTrucks, type Gear } from './swiss-gear.ts';
import { wagon } from './wagons.ts';

type Motion = (s: number, frame: Frame) => void;
type SteamId = Exclude<EngineId, SwissId>;
const engines: Record<SteamId, (group: T.Group) => Motion> = {
  engine: locomotive,
  shunter,
  branch: branchEngine,
  electric,
};
// Vehicles that a layout brings along. Without trucks they run on two axles.
export const guests = new Map<string, { build: (root: T.Group) => void; gear?: Gear }>();
interface Kit {
  sample: T.Group;
  runner: T.Group;
  // Engines whose rods and valve gear are bound to one body. Each train needs its own.
  rigs?: Rig[];
}
interface Rig {
  root: T.Group;
  spin: Motion;
}
export interface RunningModel {
  root: T.Group;
  finish: Appearance;
  spin: Motion;
}

// Wheels and rods of a vehicle that a layout brings along. They follow the distance driven.
export function driven(root: T.Object3D) {
  // On an engine that bends in the middle, the trucks carry them.
  const parts = root.children.flatMap((o) => (o.userData.truck ? o.children : o)).filter((o) => o.userData.moving);
  if (!parts.length) return;
  return (s: number) => {
    for (const part of parts) {
      const { does, x, y, radius, crank, phase, length, rise } = part.userData.moving as Moving,
        a = phase - s / radius,
        [across, up] = [crank * Math.cos(a), crank * Math.sin(a)],
        drop = up - rise;
      if (does === 'turn') part.rotation.z = a;
      else if (does === 'slide')
        // The far end of the rod that pushes it, or a plain swing without a rod
        part.position.x = x + across + (length ? Math.sign(length) * Math.sqrt(Math.max(0, length ** 2 - drop ** 2)) - length : 0);
      else {
        part.position.set(x + across, y + up, part.position.z);
        if (does === 'link') part.rotation.z = -Math.asin(Math.max(-1, Math.min(1, drop / length)));
      }
    }
  };
}
function rig(root: T.Group, id: SteamId): Rig {
  const spin = engines[id](root);
  spin(0, track(0));
  return { root, spin };
}
function shade(root: T.Group, length: number) {
  const b = new Batch();
  b.plane(0x000000, [0, -0.045, 0], length * 1.35, 4.7, shadow, [-PI / 2, 0, 0]);
  b.build(root, 'Contact', false, false);
}

// Create each geometry once. The sample is independent of the animated rig and
// remains at wheel phase zero, even when the owner edits a moving vehicle.
export class ModelLibrary {
  private kits = new Map<VehicleId, Kit>();
  readonly village: Settlement;
  // Time-based motions on a running vehicle (crew, fans, etc.) are shared
  // by its copies. The display model stays at rest and the axles, rods
  // and bogies still have their own transforms for each train.
  enlivenVehicle?: (runner: T.Group) => void;
  get sites() {
    return this.village.sites;
  }
  constructor(sites: Site[], scene?: T.Scene, originals?: () => Settlement, copies?: Copies) {
    this.village = new Settlement(sites, scene, originals, copies);
  }

  private kit(id: VehicleId) {
    let kit = this.kits.get(id);
    if (!kit) {
      const car = catalog[id],
        runner = new T.Group();
      runner.name = car.name;
      let rigs: Rig[] | undefined;
      const guest = guests.get(id);
      if (guest) guest.build(runner);
      else if (isSwiss(id)) swissVehicle(runner, id);
      else if (isEngine(id)) rigs = [rig(runner, id)];
      else wagon(runner, id);
      const sample = runner.clone();
      if (guest) this.enlivenVehicle?.(runner);
      shade(runner, car.length);
      kit = { sample, runner, rigs };
      this.kits.set(id, kit);
    }
    return kit;
  }

  // A steam engine that another train is using gets a second rig.
  private engine(id: VehicleId, rigs: Rig[]) {
    let free = rigs.find(({ root }) => !root.parent);
    if (!free) {
      const root = new T.Group();
      root.name = catalog[id].name;
      free = rig(root, id as SteamId);
      shade(root, catalog[id].length);
      rigs.push(free);
    }
    return free;
  }

  // Wagons may repeat, each with its own wheel transforms and body finish.
  running(item: Vehicle): RunningModel {
    const kit = this.kit(item.model);
    const engine = kit.rigs && this.engine(item.model, kit.rigs);
    const root = engine?.root ?? kit.runner.clone();
    const axles = root.children.filter((node) => node.userData.axle);
    const r = catalog[item.model].wheelRadius;
    const drive = driven(root);
    const gear = isSwiss(item.model) ? swiss[item.model] : guests.get(item.model)?.gear;
    const roll = gear
      ? rollTrucks(root, gear)
      : (engine?.spin ??
        ((distance: number) => {
          for (const axle of axles) axle.rotation.z = -distance / r;
        }));
    const spin: Motion = drive
      ? (s, frame) => {
          roll(s, frame);
          drive(s);
        }
      : roll;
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
