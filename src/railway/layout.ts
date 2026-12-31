import { catalog, isEngine, isVehicle, originalTrain, type ModelId, type VehicleId } from './catalog.ts';
import { figures } from './figures.ts';
import { board, gap, length, scale } from './line.ts';
import { drafted } from '../catalog/sets.ts';
import { isSeason, type Season } from './season.ts';
import { paintForStorage, readPaint, validFinish, weathered, type Paints, type Patina, type Wear } from './finish.ts';

export interface Finish {
  color: number;
  weather: number;
  number: string;
  paints?: Paints;
  // One effect, in finishes from before there were layers. "weather" is how much of it.
  patina?: Patina;
  wear?: Wear;
}
export interface Item extends Finish {
  model: ModelId;
  style?: string;
}
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface Copy extends Item {
  id: string;
  pose?: Pose;
}
export function sameSpot(a: Copy, b: Copy) {
  const x = a.pose,
    y = b.pose;
  return x === y || (!!x && !!y && x.x === y.x && x.z === y.z && x.y === y.y && x.yaw === y.yaw);
}

export interface Vehicle extends Copy {
  model: VehicleId;
  // Its front looks to the end of the train.
  turned?: true;
}
// Where a train stands: a route or a loop of the track, or one line of it, how far along it the
// front buffers are in table millimetres, and which way they look.
export interface Stand {
  on: string;
  front: number;
  facing: 1 | -1;
}
export interface Formation {
  id: string;
  cars: Vehicle[];
  // The first train of a layout has none. It begins where the track plan says.
  stand?: Stand;
}
// A finish that the owner saved. It belongs to the catalog and not to one layout.
export interface Variant extends Copy {
  name: string;
}
export interface Layout {
  version: 3;
  trains: Formation[];
  scenery: Copy[];
  // Nothing here means the season that the landscape was built in.
  season?: Season;
}

export function original<K extends ModelId>(model: K): Item & { model: K } {
  const part = catalog[model];
  return { model, color: part.color, weather: 0, number: 'number' in part ? part.number : '' };
}
// Vehicles in their first finish, numbered from "first". An engine at the back faces back.
export const vehicles = (models: readonly VehicleId[], first = 1): Vehicle[] =>
  models.map((model, i) => ({
    ...original(model),
    id: 'car-' + (first + i),
    ...(i && i === models.length - 1 && isEngine(model) ? { turned: true } : {}),
  }));
// What a train is made of before anybody changes it
export interface Consist {
  models: readonly VehicleId[];
  stand: Stand;
}
export function initialLayout(
  scenery: Copy[] = [],
  models: readonly VehicleId[] = originalTrain,
  others: readonly Consist[] = [],
): Layout {
  let first = 1;
  const trains = [{ models, stand: undefined }, ...others].map(({ models, stand }, i): Formation => {
    const cars = vehicles(models, first);
    first += cars.length;
    return { id: 'train-' + (i + 1), cars, ...(stand ? { stand } : {}) };
  });
  return { version: 3, trains, scenery };
}
export const allCars = ({ trains }: Pick<Layout, 'trains'>) => trains.flatMap((train) => train.cars);
// The train that a car belongs to
export const trainOf = ({ trains }: Pick<Layout, 'trains'>, car: string) => trains.find((t) => t.cars.some((c) => c.id === car));
export const hasEngine = (cars: readonly Vehicle[]) => cars.some((c) => isEngine(c.model));
// The engine that the driver sits in: the first one that looks ahead, or else the last one, which pushes.
export function leadOf(cars: readonly Vehicle[]) {
  const ahead = cars.findIndex((c) => isEngine(c.model) && !c.turned);
  return ahead < 0 ? cars.findLastIndex((c) => isEngine(c.model)) : ahead;
}
export function trainLength(cars: readonly Vehicle[]) {
  return cars.reduce((sum, item) => sum + catalog[item.model].length + gap, -gap);
}
export function millimetres(metres: number) {
  return Math.round((metres * 1000) / scale) + ' mm';
}

export type Edit =
  | { type: 'insert'; train: string; at: number; item: Item; turned?: boolean }
  | { type: 'replace'; id: string; item: Item }
  // "others" get a weathering along with it. Their paint and numbers stay.
  | { type: 'finish'; id: string; item: Item; others?: Record<string, Wear | null> }
  // What an AI app has changed, on as many models as it likes: new paint, or another model in the same
  // place. A building of another size may need another height or a step to the side, so it says where.
  | { type: 'remake'; items: Record<string, { item: Item; pose?: Pose }> }
  | { type: 'move'; id: string; to: number }
  | { type: 'turn'; id: string }
  | { type: 'remove'; id: string }
  // A new train with one vehicle, and a whole train off the table
  | { type: 'add'; item: Item; stand: Stand; turned?: boolean }
  | { type: 'scrap'; id: string }
  | { type: 'place'; item: Item; pose: Pose }
  | { type: 'relocate'; id: string; pose: Pose }
  // For the whole table. Without one it goes back to the season that the landscape was built in.
  | { type: 'season'; season?: Season }
  | { type: 'reset' };

export const storageKey = 'falkenried.layout.v1';

const itemId = (id: string) => typeof id === 'string' && /^[a-z]+-[1-9]\d{0,14}$/.test(id);
function validCopy(c: Copy) {
  return (
    c &&
    itemId(c.id) &&
    typeof c.model === 'string' &&
    Object.hasOwn(catalog, c.model) &&
    (c.style === undefined || typeof c.style === 'string') &&
    validFinish(c)
  );
}

export interface LayoutRules {
  key: string;
  // The set in the catalog that was made for this layout, and the name that others know it by
  set: string;
  home: string;
  x: number;
  z: number;
  // The longest train. On a loop its tail must not reach its own engine.
  length: number;
  loop: boolean;
  tracks: Record<string, Rails>;
}
// Rails that a train can stand on, in scene metres
export interface Rails {
  length: number;
  closed: boolean;
  // Trains with the same name here share rails and have to leave room for each other.
  share: string;
  // The longest loop among the rails they share. Without one there is only an open line.
  loop: number;
}
// Between two trains on one loop, in scene metres
export const spacing = 14;
const defaultRules: LayoutRules = {
  key: storageKey,
  set: 'falkenried',
  home: 'falkenried',
  ...board,
  length,
  loop: true,
  tracks: { station: { length, closed: true, share: 'main', loop: length } },
};
const finitePose = (p: Pose) => [p.x, p.y, p.z, p.yaw].every(Number.isFinite);
function validPose(p: Pose | undefined, rules: LayoutRules) {
  return (
    p &&
    finitePose(p) &&
    Math.abs(p.x) < rules.x &&
    Math.abs(p.z) < rules.z &&
    p.y >= -9 &&
    p.y < 45 &&
    Math.abs(p.yaw) <= Math.PI * 2
  );
}

// Before the layouts shared one catalog, the models of a starter had names that meant something else
// in every layout. They got a name for good when the others could use them too.
export function readSave(saved: string, { set }: Pick<LayoutRules, 'set'>) {
  return set === drafted ? saved : saved.replaceAll('"model":"made/', '"model":"' + set + '/');
}
// Models of a layout that the owner has deleted since are left out. The rest of the save stays.
const gone = (c: Copy) => typeof c?.model === 'string' && c.model.includes('/') && !Object.hasOwn(catalog, c.model);
function without(data: Layout): Layout {
  if (!Array.isArray(data?.trains) || !Array.isArray(data.scenery)) return data;
  const lists = [...data.trains.map((t) => t?.cars), data.scenery];
  if (!lists.every(Array.isArray) || !lists.flat().some(gone)) return data;
  const trains = data.trains.map((t) => ({ ...t, cars: t.cars.filter((c) => !gone(c)) })).filter((t) => t.cars.length);
  return {
    ...data,
    // Something has to stand on the rails.
    trains: trains.length ? trains : [{ id: data.trains[0].id, cars: vehicles(['branch']) }],
    scenery: data.scenery.filter((c) => !gone(c)),
  };
}

// Saves from when Build knew one train only, and kept the owner's finishes with the layout
interface Earlier {
  version?: 2;
  train: Vehicle[];
  scenery: Copy[];
  variants?: Variant[];
}

function validTrains(trains: readonly Formation[]) {
  return Array.isArray(trains) && trains.length > 0 &&
    trains.every((t) => t && itemId(t.id) && t.id.startsWith('train-') && Array.isArray(t.cars) && t.cars.length) &&
    new Set(trains.map((t) => t.id)).size === trains.length;
}
const validStand = (s: Stand) => s && typeof s.on === 'string' && Number.isFinite(s.front) && (s.facing === 1 || s.facing === -1);

// Before scenery has been built we don't know all the models. Check what the catalog and
// reconciliation need first. Workshop will check the finishes and the fit on this particular table.
export function readTable(text: string, baseline = false): Layout | Earlier {
  const data: Layout | Earlier = JSON.parse(text);
  const trains = isEarlier(data) ? [{ id: 'train-1', cars: data.train }] : data.trains;
  const seen = new Set<string>();
  const valid = (c: Copy) => {
    if (!c || !itemId(c.id) || seen.has(c.id) || typeof c.model !== 'string' || !c.model) return false;
    seen.add(c.id);
    return c.pose === undefined || (c.pose && finitePose(c.pose));
  };
  if (
    (!baseline && !isEarlier(data) && data.version !== 3) ||
    !validTrains(trains) || !Array.isArray(data.scenery) ||
    !trains.every(({ cars, stand }) =>
      (stand === undefined || validStand(stand)) && cars.every((c) => valid(c) && c.id.startsWith('car-'))
    ) ||
    !data.scenery.every(valid)
  ) throw Error('Could not read the changes to this layout.');
  return data;
}

// Numbers for cars that are not taken yet
function renumber(trains: readonly Formation[], taken: readonly Copy[]) {
  let free = Math.max(0, ...taken.map((c) => Number(c?.id?.slice(4)) || 0)) + 1;
  return trains.map((t) => ({ ...t, cars: t.cars.map((c) => ({ ...c, id: 'car-' + free++ })) }));
}
export function widen(saved: Earlier, base: Pick<Layout, 'trains'>): Layout {
  const { train, scenery } = saved;
  if (!Array.isArray(train) || !Array.isArray(scenery)) throw Error('Invalid layout.');
  const [first, ...others] = base.trains;
  return { version: 3, trains: [{ id: first.id, cars: train }, ...renumber(others, train)], scenery };
}
export const isEarlier = (saved: unknown): saved is Earlier => !!saved && typeof saved === 'object' && 'train' in saved;
// The finishes that an earlier save still has. They go to the catalog.
export function variantsIn(text: string | null | undefined, rules: Pick<LayoutRules, 'set'>): Variant[] {
  try {
    const saved: unknown = JSON.parse(readSave(text ?? '', rules));
    return isEarlier(saved) && Array.isArray(saved.variants) ? saved.variants.map(readPaint).filter(validVariant) : [];
  } catch {
    return [];
  }
}
export const validVariant = (v: Variant) =>
  validCopy(v) && v.pose === undefined && v.id.startsWith('variant-') && typeof v.name === 'string' && !!v.name.trim() && v.name.length <= 32;

// Before placement, saves held only the finishes of the fixed objects. Join them
// by ID to the original positions, including any subsequently catalogued model.
function migrate(saved: Layout | Earlier, base: Layout): Layout {
  if (!isEarlier(saved)) return saved;
  if (saved.version !== undefined || !Array.isArray(saved.scenery)) return widen(saved, base);
  const paints = new Map(saved.scenery.map((c) => [c.id, c]));
  if (
    paints.size !== saved.scenery.length ||
    saved.scenery.some((c) => !base.scenery.some((s) => s.id === c.id && s.model === c.model))
  )
    throw Error('Invalid original scenery.');
  return widen(
    {
      ...saved,
      scenery: base.scenery.map((site) => {
        const paint = paints.get(site.id);
        return paint ? { ...site, ...values(paint) } : site;
      }),
    },
    base,
  );
}

function checkTrains(trains: readonly Formation[], base: Layout, rules: LayoutRules) {
  const shared = new Map<string, { loop: number; length: number; count: number }>();
  const main = Object.values(rules.tracks)[0], first = base.trains.find((t) => !t.stand)?.id;
  for (const { id, cars, stand } of trains) {
    if (cars.some((c) => c.pose !== undefined || !c.id.startsWith('car-') || !isVehicle(c.model) || ![undefined, true].includes(c.turned)))
      throw Error('A train is made of locomotives and wagons only.');
    const rails = stand
      ? validStand(stand) && Object.hasOwn(rules.tracks, stand.on) && rules.tracks[stand.on]
      : id === first && main;
    if (!rails) throw Error('This train has no place on the track.');
    const size = trainLength(cars);
    if (rails.share === main.share && size + gap > rules.length)
      throw Error(
        rules.loop
          ? 'This train would overlap its own tail. Remove a wagon first.'
          : 'The train must fit before the junction. Remove a wagon first.',
      );
    if (stand && size + gap > rails.length * (rails.closed ? 0.8 : 1))
      throw Error(rails.closed ? 'This loop is too short for a longer train. Remove a car first.' : 'This track is too short for a longer train. Remove a car first.');
    const all = shared.get(rails.share) ?? { loop: rails.loop, length: 0, count: 0 };
    all.length += size + spacing;
    all.count++;
    shared.set(rails.share, all);
  }
  for (const { loop, length, count } of shared.values())
    if (count > 1 && loop && length > loop) throw Error('The trains on this loop would touch each other. Remove a car first.');
}

export function check(data: Layout, base: Layout, rules: LayoutRules): void {
  if (!data || data.version !== 3 || !validTrains(data.trains) || !Array.isArray(data.scenery) || (data.season !== undefined && !isSeason(data.season)))
    throw Error('Invalid layout.');
  const all: Copy[] = [...allCars(data), ...data.scenery];
  const originals = new Map(base.scenery.map((c) => [c.id, c]));
  const present = new Set(data.scenery.map((c) => c?.id));
  if (
    !all.every(validCopy) ||
    new Set(all.map((c) => c.id)).size !== all.length ||
    all.some(
      (c) =>
        c.style !== undefined &&
        !(
          Object.hasOwn(figures, c.style) && figures[c.style as keyof typeof figures].model === c.model
        ) &&
        originals.get(c.style)?.model !== c.model,
    ) ||
    data.scenery.some((c) => {
      const fixed = originals.get(c.id);
      if (fixed && !fixed.pose) return c.model !== fixed.model || c.pose !== undefined;
      return (
        isVehicle(c.model) ||
        !validPose(c.pose, rules) ||
        (fixed ? c.model !== fixed.model || c.style !== fixed.style : !c.id.startsWith('piece-'))
      );
    }) ||
    base.scenery.some((c) => !c.pose && !present.has(c.id))
  )
    throw Error('Invalid saved model.');
  checkTrains(data.trains, base, rules);
}

function withFinishes(layout: Layout, convert: <T extends Copy>(item: T) => T): Layout {
  return {
    ...layout,
    trains: layout.trains.map((train) => ({ ...train, cars: train.cars.map(convert) })),
    scenery: layout.scenery.map(convert),
  };
}

// Read an existing table with today's paint options. New edits still go through check directly.
export function checkedSave(data: Layout, base: Layout, rules: LayoutRules) {
  const shown = withFinishes(data, readPaint);
  check(shown, base, rules);
  return shown;
}

// The frozen starting table of a copy is optional. Treat an unreadable one just like an older
// copy without a snapshot, including when it was saved by an earlier version of the importer.
export function startingTable(start: Pick<Layout, 'trains' | 'scenery'> | undefined, rules: LayoutRules): Layout | undefined {
  if (!start) return;
  const { trains, scenery } = start;
  const layout: Layout = { version: 3, trains, scenery };
  try {
    return checkedSave(layout, layout, rules);
  } catch {
    // The starter will supply the original table.
  }
}

// A bare track view can restore the trains without loading scenery models or
// performing a new terrain survey. It never writes to the project save.
export function readTrains(data: string | null, base: Layout, rules: LayoutRules): Formation[] {
  if (!data) return base.trains;
  try {
    const saved: Layout | Earlier = JSON.parse(readSave(data, rules)),
      { trains } = without({ ...(isEarlier(saved) ? widen(saved, base) : saved), scenery: base.scenery });
    return checkedSave({ ...base, trains }, base, rules).trains;
  } catch {
    return base.trains;
  }
}

function nextId(prefix: string, items: readonly { id: string }[], first = 1) {
  const ids = new Set(items.map((item) => item.id));
  let i = first;
  while (ids.has(prefix + i)) i++;
  return prefix + i;
}

export function copyItem({ model, color, number, weather, style, paints, patina, wear }: Item): Item {
  return {
    model,
    color,
    number,
    weather,
    ...(style ? { style } : {}),
    ...(paints !== undefined ? { paints: structuredClone(paints) } : {}),
    ...(patina !== undefined ? { patina } : {}),
    ...(wear !== undefined ? { wear: structuredClone(wear) } : {}),
  };
}
function values(item: Item) {
  const copy = copyItem(item);
  copy.number = copy.number.trim();
  return copy;
}

// Commands never modify an existing copy. Previews, edits and undo all use the same validation.
export function preview(
  layout: Layout,
  edit: Edit,
  base: Layout,
  firstId = 1,
  rules = defaultRules,
  firstTrain = 1,
): Layout {
  const scenery = layout.scenery.slice(),
    trains = layout.trains.slice();
  let { season } = layout;
  // The train of a car, ready to be changed, and where the car is in it
  function open(id: string) {
    const t = trains.findIndex((train) => train.cars.some((c) => c.id === id));
    if (t < 0) return;
    const cars = trains[t].cars.slice();
    trains[t] = { ...trains[t], cars };
    return { t, cars, i: cars.findIndex((c) => c.id === id) };
  }
  const vehicle = (item: Item, turned?: boolean): Vehicle => {
    const copy = values(item);
    if (!isVehicle(copy.model)) throw Error('Choose a vehicle.');
    return { ...copy, model: copy.model, id: nextId('car-', allCars(layout), firstId), ...(turned ? { turned } : {}) };
  };
  switch (edit.type) {
    case 'insert': {
      const t = trains.findIndex((train) => train.id === edit.train);
      if (t < 0 || !Number.isInteger(edit.at) || edit.at < 0 || edit.at > trains[t].cars.length)
        throw Error('Choose a gap in a train.');
      const cars = trains[t].cars.slice(),
        // At the end of a train an engine looks back, ready to pull it the other way.
        turned = edit.turned ?? (isEngine(edit.item.model) && edit.at === cars.length);
      cars.splice(edit.at, 0, vehicle(edit.item, turned));
      trains[t] = { ...trains[t], cars };
      break;
    }
    case 'add':
      trains.push({
        id: nextId('train-', [...base.trains, ...trains], firstTrain),
        cars: [vehicle(edit.item, edit.turned)],
        stand: { ...edit.stand },
      });
      break;
    case 'scrap': {
      const t = trains.findIndex((train) => train.id === edit.id);
      if (t < 0) throw Error('Choose a train.');
      if (trains.length < 2) throw Error('This is the only train. Add another one first.');
      trains.splice(t, 1);
      break;
    }
    case 'replace': {
      const at = open(edit.id);
      if (!at || !isVehicle(edit.item.model)) throw Error('Choose a vehicle.');
      const { turned } = at.cars[at.i];
      at.cars[at.i] = { ...values(edit.item), model: edit.item.model, id: edit.id, ...(turned ? { turned } : {}) };
      break;
    }
    case 'finish': {
      const at = open(edit.id),
        j = scenery.findIndex((c) => c.id === edit.id);
      if ((at?.cars[at.i] ?? scenery[j])?.model !== edit.item.model) throw Error('The model has changed.');
      if (at) {
        const { model, turned } = at.cars[at.i];
        at.cars[at.i] = { ...values(edit.item), model, id: edit.id, ...(turned ? { turned } : {}) };
      } else {
        const { id, pose, style } = scenery[j];
        scenery[j] = {
          ...values(edit.item),
          id,
          ...(pose ? { pose } : {}),
          ...(style ? { style } : {}),
        };
      }
      const { others } = edit;
      if (others) {
        const age = <T extends Copy>(c: T): T =>
          c.id !== edit.id && Object.hasOwn(others, c.id) ? weathered(c, structuredClone(others[c.id]) ?? undefined) : c;
        trains.forEach((train, t) => (trains[t] = { ...train, cars: train.cars.map(age) }));
        scenery.forEach((c, i) => (scenery[i] = age(c)));
      }
      break;
    }
    case 'remake': {
      const all = Object.entries(edit.items);
      if (!all.length) throw Error('Nothing has changed.');
      for (const [id, { item, pose }] of all) {
        const at = open(id);
        if (at) {
          if (!isVehicle(item.model)) throw Error('A train is made of locomotives and wagons only.');
          const { turned } = at.cars[at.i];
          at.cars[at.i] = { ...values(item), model: item.model, id, ...(turned ? { turned } : {}) };
          continue;
        }
        const j = scenery.findIndex((c) => c.id === id),
          old = scenery[j];
        if (!old) throw Error('One of these models is no longer on the table.');
        if (old.model === item.model) {
          const { pose: at, style } = old;
          scenery[j] = { ...values({ ...item, style }), id, ...(at ? { pose: at } : {}) };
          continue;
        }
        if (!old.pose) throw Error('This model is part of the landscape. It can be painted, but not replaced.');
        if (isVehicle(item.model)) throw Error('Choose a building or a person.');
        // An original piece keeps its name for "Restore starting layout". What takes its place is new.
        const free = base.scenery.some((c) => c.id === id) ? nextId('piece-', [...base.scenery, ...layout.scenery, ...scenery], firstId) : id;
        scenery[j] = { ...values(item), id: free, pose: { ...(pose ?? old.pose) } };
      }
      break;
    }
    case 'turn': {
      const at = open(edit.id);
      if (!at) throw Error('Choose a vehicle.');
      const { turned, ...car } = at.cars[at.i];
      at.cars[at.i] = turned ? car : { ...car, turned: true };
      break;
    }
    case 'move': {
      const at = open(edit.id);
      if (!at || !Number.isInteger(edit.to) || edit.to < 0 || edit.to >= at.cars.length)
        throw Error('Choose a gap in this train.');
      const [{ turned, ...car }] = at.cars.splice(at.i, 1);
      // An engine looks away from the train at either end, whichever end it goes to.
      const last = edit.to === at.cars.length,
        back = isEngine(car.model) && at.i !== edit.to && (last || !edit.to) ? last : turned;
      at.cars.splice(edit.to, 0, { ...car, ...(back ? { turned: true } : {}) });
      break;
    }
    case 'place':
      if (isVehicle(edit.item.model)) throw Error('Choose a building or a person.');
      scenery.push({
        ...values(edit.item),
        id: nextId('piece-', scenery, firstId),
        pose: { ...edit.pose },
      });
      break;
    case 'relocate': {
      const j = scenery.findIndex((c) => c.id === edit.id);
      if (!scenery[j]?.pose) throw Error('Choose a movable building or person.');
      scenery[j] = { ...scenery[j], pose: { ...edit.pose } };
      break;
    }
    case 'remove': {
      const at = open(edit.id);
      if (at) {
        at.cars.splice(at.i, 1);
        // The last car takes its train along.
        if (!at.cars.length) {
          if (trains.length < 2) throw Error('This is the last vehicle on the table. Add another one first.');
          trains.splice(at.t, 1);
        }
      } else {
        const j = scenery.findIndex((c) => c.id === edit.id);
        if (!scenery[j]?.pose) throw Error('Choose a vehicle, building or person.');
        scenery.splice(j, 1);
      }
      break;
    }
    case 'season':
      season = edit.season;
      break;
    case 'reset':
      return base;
  }
  const same = <C>(next: C[], previous: C[]) =>
    next.length === previous.length && next.every((v, i) => previous[i] === v) ? previous : next;
  const changed: Layout = {
    version: 3,
    trains: same(trains, layout.trains),
    scenery: same(scenery, layout.scenery),
    ...(season ? { season } : {}),
  };
  check(changed, base, rules);
  return changed;
}

export class Workshop {
  current: Layout;
  readonly base: Layout;
  readonly rules: LayoutRules;
  private past: Layout[] = [];
  private future: Layout[] = [];
  // Avoid reassigning the camera target to a different copy after a removal or undo.
  private nextCar = 1;
  private nextTrain = 1;
  private nextPiece = 1;
  private validateSite?: (item: Copy, others: Copy[]) => string;
  private storage?: Pick<Storage, 'getItem' | 'setItem'>;
  warning = '';

  constructor(
    base: Layout,
    storage?: Pick<Storage, 'getItem' | 'setItem'>,
    validateSite?: (item: Copy, others: Copy[]) => string,
    rules = defaultRules,
  ) {
    this.rules = rules;
    this.base = this.current = base;
    this.validateSite = validateSite;
    this.storage = storage;
    try {
      const saved = storage?.getItem(rules.key);
      if (saved) {
        const all = migrate(JSON.parse(readSave(saved, rules)), base),
          kept = without(all),
          data = checkedSave(kept, base, rules);
        if (kept !== all) this.warning = 'Some models belonged to a layout that is gone. They were left out.';
        // Original scenery has hand-fitted foundations. Validate user placements
        // against the same survey used for previews, including other saved copies.
        if (validateSite)
          for (const item of data.scenery) {
            if (!item.pose || base.scenery.some((c) => c.id === item.id && sameSpot(c, item))) continue;
            const issue = validateSite(item, data.scenery);
            if (issue) throw Error(issue);
          }
        this.current = data;
      }
    } catch {
      this.warning = 'Could not load this layout. A fresh copy is open for this session.';
      this.storage = undefined;
    }
    for (const car of allCars(this.current))
      this.nextCar = Math.max(this.nextCar, Number(car.id.slice(4)) + 1);
    for (const train of [...base.trains, ...this.current.trains])
      this.nextTrain = Math.max(this.nextTrain, Number(train.id.slice(6)) + 1);
    for (const item of this.current.scenery)
      if (item.id.startsWith('piece-'))
        this.nextPiece = Math.max(this.nextPiece, Number(item.id.slice(6)) + 1);
  }

  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  private open(layout: Layout) {
    this.current = layout;
    try {
      this.storage?.setItem(this.rules.key, JSON.stringify(withFinishes(layout, paintForStorage)));
    } catch {
      this.warning = 'Browser storage is full or unavailable. Changes last for this session.';
    }
  }

  preview(command: Edit) {
    const next = preview(
      this.current,
      command,
      this.base,
      command.type === 'place' || command.type === 'remake' ? this.nextPiece : this.nextCar,
      this.rules,
      this.nextTrain,
    );
    if (this.validateSite && (command.type === 'place' || command.type === 'relocate')) {
      const item =
        command.type === 'place' ? next.scenery.at(-1)! : next.scenery.find((c) => c.id === command.id)!;
      const error = this.validateSite(item, this.current.scenery);
      if (error) throw Error(error);
    }
    if (this.validateSite && command.type === 'remake')
      for (const [i, item] of next.scenery.entries()) {
        if (item.model === this.current.scenery[i].model) continue;
        const error = this.validateSite(item, next.scenery);
        if (error) throw Error(error);
      }
    return next;
  }
  commit(command: Edit) {
    const next = this.preview(command);
    if (JSON.stringify(this.current) === JSON.stringify(next)) return;
    if (command.type === 'insert' || command.type === 'add')
      this.nextCar = Math.max(...allCars(next).map((c) => Number(c.id.slice(4)))) + 1;
    if (command.type === 'add') this.nextTrain++;
    if (command.type === 'place') this.nextPiece++;
    if (command.type === 'remake')
      for (const { id } of next.scenery) if (id.startsWith('piece-')) this.nextPiece = Math.max(this.nextPiece, Number(id.slice(6)) + 1);
    this.past.push(this.current);
    if (this.past.length > 80) this.past.shift();
    this.future = [];
    this.open(next);
  }
  // Whether one of these stands on the table, or would after an undo
  remembers(model: string) {
    return [this.current, ...this.past, ...this.future].some((l) => l.scenery.some((c) => c.model === model) || allCars(l).some((c) => c.model === model));
  }
  undo() {
    const last = this.past.pop();
    if (!last) return;
    this.future.push(this.current);
    this.open(last);
  }
  redo() {
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.current);
    this.open(next);
  }
}
