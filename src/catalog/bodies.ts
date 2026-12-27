// The shapes of models that come as files. The catalog knows every model from the start. Its shape
// is built in the box the first time that a page shows it, which takes about 0.2 seconds, so a
// layout loads nothing that it doesn't use.
import * as T from 'three';
import { build } from '../made/box.ts';
import { Budget, unpack, type Lit, type Unpacked } from '../made/unpack.ts';
import { night, time, trains, wind } from '../motion/air.ts';
import { vent, type Drift, type Vent } from '../motion/drift.ts';
import type { PiecePlan } from '../project/format.ts';
import { builtIn, listed, type VehicleId } from '../railway/catalog.ts';
import { projects } from '../railway/projects.ts';
import { Batch } from '../render/kit.ts';
import { driven, guests } from '../vehicles/library.ts';
import { plainAxles } from '../vehicles/plain-axles.ts';
import { trucks } from '../vehicles/swiss-gear.ts';
import { village } from '../world/village.ts';
import { ownerFiles, setOf, type Files } from './sets.ts';

export const live = { time, night, wind, trains };
const bodies = new Map<string, Unpacked>();
const building = new Map<string, Promise<void>>();

// The model files of a set, as text. Those of a layout that the owner made come from this browser's storage.
const texts = import.meta.glob<{ files: Files }>('../*/files.ts');
export async function filesOf(set: string): Promise<Files> {
  const load = texts[`../${set}/files.ts`];
  if (load) return (await load()).files;
  return (await ownerFiles.get(set)?.()) ?? {};
}

export const isReady = (id: string) => builtIn.has(id) || bodies.has(id);
export const bodyOf = (id: string) => bodies.get(id);

// Windows and lamps of these models, whichever scene they are in
const lit: Lit[] = [];
let evening = false;
export function light(on: boolean) {
  evening = on;
  night.value = on ? 1 : 0;
  shine(lit);
}
function shine(list: Lit[]) {
  for (const { material, day, evening: strong } of list) material.emissiveIntensity = evening ? strong : day;
}
// Smoke and steam from a model. The app's own houses know their chimneys.
export const airOf = ({ group, current }: { group: T.Object3D; current: { model: string } }): readonly Drift[] | undefined =>
  bodies.get(current.model)?.drifts ?? (group.userData.vents as Vent[] | undefined)?.map(vent);

// From here on the table, the train and the paint bench can draw the model.
export function attach(id: string, body: Unpacked) {
  const model = listed.get(id);
  if (!model) throw Error('Unknown model ' + id);
  bodies.set(id, body);
  lit.push(...body.lit);
  shine(body.lit);
  const { wheels } = model;
  if (!wheels) {
    Object.assign(village, { [id]: () => body.root });
    return;
  }
  const swivels = wheels.on === 'trucks' || body.root.children.some((mesh) => mesh.userData.carrier);
  guests.set(id as VehicleId, {
    build(root) {
      if (wheels.on === 'trucks') trucks(root, wheels);
      if (wheels.on === 'axles') plainAxles(root, wheels.wheelbase, wheels.wheelRadius);
      for (const mesh of body.root.children) {
        const part = mesh.clone(),
          { carrier, moving } = part.userData;
        if (!carrier) {
          root.add(part);
          continue;
        }
        // Drawn where it is on the vehicle, but turns around the middle of its truck
        const middle = (carrier * wheels.wheelbase) / 2;
        part.position.x -= middle;
        if (moving) moving.x -= middle;
        else part.updateMatrix();
        truckOf(root, carrier, middle).add(part);
      }
      driven(root)?.(0);
    },
    ...(swivels ? { gear: wheels } : {}),
  });
}
function truckOf(root: T.Group, side: number, middle: number) {
  let truck = root.children.find((o) => o.userData.truck === side);
  if (!truck) {
    truck = new T.Group();
    truck.name = 'Truck';
    truck.userData.truck = side;
    truck.position.x = middle;
    root.add(truck);
  }
  return truck;
}

// A plain block of the right size, so that one broken file never stops a layout.
function block(id: string): Unpacked {
  const { entry, size, wheels } = listed.get(id)!,
    b = new Batch();
  const [w, d] = size ?? [entry.length as number, 2.6],
    h = wheels ? 2.6 : entry.kind === 'People' ? 1.7 : 4;
  b.box(entry.color, [0, h / 2 + (wheels ? 0.9 : 0), 0], [w, h, d]);
  const root = new T.Group();
  b.build(root, 'Unfinished model');
  return { root, lit: [], plants: [], fading: [], drifts: [] };
}

async function make(set: string, ids: string[]) {
  const files = await filesOf(set),
    name = (id: string) => 'models/' + id.slice(id.indexOf('/') + 1) + '.js';
  const wanted = ids.filter((id) => files[name(id)] !== undefined);
  const together = async (some: string[]): Promise<void> => {
    if (!some.length) return;
    // Everything that models share, but no other models and no landscape
    const order = Object.fromEntries(
      Object.entries(files).filter(([file]) => file !== 'landscape.js' && (!file.startsWith('models/') || some.some((id) => name(id) === file))),
    );
    try {
      const outcome = await build({ plan: projects.kyoto.track as PiecePlan, places: [], files: order, unchecked: true });
      if ('error' in outcome) throw Error((outcome.file ? outcome.file + ': ' : '') + outcome.error);
      const budget = new Budget();
      for (const id of some) attach(id, unpack(outcome.pack.models[name(id).slice(7, -3)].body, live, budget));
    } catch (e) {
      if (some.length === 1) return console.warn('Could not build ' + some[0], e);
      // One of them is broken. The others are fine on their own.
      for (const id of some) if (!bodies.has(id)) await together([id]);
    }
  };
  await together(wanted);
  for (const id of ids) if (!bodies.has(id)) attach(id, block(id));
}

// Models that are asked for at the same moment are built together.
let next: { ids: Set<string>; done: Promise<void> } | undefined;
function soon(id: string) {
  if (!next) {
    const ids = new Set<string>();
    const done = Promise.resolve().then(async () => {
      next = undefined;
      const sets = new Set([...ids].map(setOf));
      await Promise.all([...sets].map((set) => make(set, [...ids].filter((id) => setOf(id) === set))));
      for (const id of ids) building.delete(id);
    });
    next = { ids, done };
  }
  next.ids.add(id);
  return next.done;
}
export async function ensure(ids: Iterable<string>) {
  const wait: Promise<void>[] = [];
  for (const id of new Set(ids)) {
    if (isReady(id) || !listed.has(id)) continue;
    if (!building.has(id)) building.set(id, soon(id));
    wait.push(building.get(id)!);
  }
  await Promise.all(wait);
}
