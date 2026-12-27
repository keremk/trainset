import { catalog, isEngine, isVehicle, originalTrain, type ModelId, type VehicleId } from './catalog.ts';
import { figures } from './figures.ts';
import { board, gap, length, scale } from './line.ts';
import { drafted } from '../catalog/sets.ts';
import { validPaint, isColor, type Paints, type Patina } from './finish.ts';

export interface Finish {
  color: number;
  weather: number;
  number: string;
  paints?: Paints;
  patina?: Patina;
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
}
export interface Variant extends Copy {
  name: string;
}
export interface Layout {
  version: 2;
  train: Vehicle[];
  scenery: Copy[];
  variants: Variant[];
}

export function original<K extends ModelId>(model: K): Item & { model: K } {
  const part = catalog[model];
  return { model, color: part.color, weather: 0, number: 'number' in part ? part.number : '' };
}
export function initialLayout(
  scenery: Copy[] = [],
  models: readonly VehicleId[] = originalTrain,
): Layout {
  return {
    version: 2,
    train: models.map((model, i) => ({ ...original(model), id: 'car-' + (i + 1) })),
    scenery,
    variants: [],
  };
}
export function trainLength(cars: readonly Vehicle[]) {
  return cars.reduce((sum, item) => sum + catalog[item.model].length + gap, -gap);
}
export function millimetres(metres: number) {
  return Math.round((metres * 1000) / scale) + ' mm';
}

export type Edit =
  | { type: 'insert'; at: number; item: Item }
  | { type: 'replace'; id: string; item: Item }
  | { type: 'finish'; id: string; item: Item }
  | { type: 'move'; id: string; to: number }
  | { type: 'remove'; id: string }
  | { type: 'place'; item: Item; pose: Pose }
  | { type: 'relocate'; id: string; pose: Pose }
  | { type: 'save'; name: string; item: Item }
  | { type: 'forget'; id: string }
  | { type: 'reset' };

export const storageKey = 'falkenried.layout.v1';

function validFinish(c: Copy) {
  return (
    c &&
    typeof c.id === 'string' &&
    /^[a-z]+-[1-9]\d{0,14}$/.test(c.id) &&
    typeof c.model === 'string' &&
    Object.hasOwn(catalog, c.model) &&
    isColor(c.color) &&
    (c.style === undefined || typeof c.style === 'string') &&
    validPaint(c) &&
    Number.isInteger(c.weather) &&
    c.weather >= 0 &&
    c.weather <= 100 &&
    typeof c.number === 'string' &&
    c.number.length <= 12
  );
}

export interface LayoutRules {
  key: string;
  // The set in the catalog that was made for this layout
  set: string;
  x: number;
  z: number;
  // The longest train. On a loop its tail must not reach its own engine.
  length: number;
  loop: boolean;
}
const defaultRules: LayoutRules = { key: storageKey, set: 'falkenried', ...board, length, loop: true };
function validPose(p: Pose | undefined, rules: LayoutRules) {
  return (
    p &&
    [p.x, p.y, p.z, p.yaw].every(Number.isFinite) &&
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
  const lists = [data?.train, data?.scenery, data?.variants];
  if (!lists.every(Array.isArray) || !lists.flat().some(gone)) return data;
  const [engine, ...cars] = data.train;
  return {
    ...data,
    // A train needs something to pull it.
    train: [gone(engine) ? { ...original('branch'), id: engine.id } : engine, ...cars.filter((c) => !gone(c))],
    scenery: data.scenery.filter((c) => !gone(c)),
    variants: data.variants.filter((c) => !gone(c)),
  };
}

// Before placement, saves held only the finishes of the fixed objects. Join them
// by ID to the original positions, including any subsequently catalogued model.
function migrate(saved: Layout, base: Layout): Layout {
  if (saved?.version !== undefined || !Array.isArray(saved?.scenery)) return saved;
  const paints = new Map(saved.scenery.map((c) => [c.id, c]));
  if (
    paints.size !== saved.scenery.length ||
    saved.scenery.some((c) => !base.scenery.some((s) => s.id === c.id && s.model === c.model))
  )
    throw Error('Invalid original scenery.');
  return {
    ...saved,
    version: 2,
    scenery: base.scenery.map((site) => {
      const paint = paints.get(site.id);
      return paint ? { ...site, ...values(paint) } : site;
    }),
  };
}

function check(data: Layout, base: Layout, rules: LayoutRules): void {
  if (
    !data ||
    !Array.isArray(data.train) ||
    !Array.isArray(data.scenery) ||
    !Array.isArray(data.variants) ||
    data.version !== 2 ||
    !data.train.length
  )
    throw Error('Invalid layout.');
  const all = [...data.train, ...data.scenery, ...data.variants];
  if (
    !all.every(validFinish) ||
    new Set(all.map((c) => c.id)).size !== all.length ||
    data.variants.some(
      (c) =>
        c.pose !== undefined ||
        !c.id.startsWith('variant-') ||
        typeof c.name !== 'string' ||
        !c.name.trim() ||
        c.name.length > 32,
    ) ||
    all.some(
      (c) =>
        c.style !== undefined &&
        !(
          Object.hasOwn(figures, c.style) && figures[c.style as keyof typeof figures].model === c.model
        ) &&
        !base.scenery.some((s) => s.id === c.style && s.model === c.model),
    ) ||
    data.scenery.some((c) => {
      const fixed = base.scenery.find((s) => s.id === c.id);
      if (fixed && !fixed.pose) return c.model !== fixed.model || c.pose !== undefined;
      return (
        isVehicle(c.model) ||
        !validPose(c.pose, rules) ||
        (fixed ? c.model !== fixed.model || c.style !== fixed.style : !c.id.startsWith('piece-'))
      );
    }) ||
    base.scenery.some((c) => !c.pose && !data.scenery.some((s) => s.id === c.id))
  )
    throw Error('Invalid saved model.');
  if (
    data.train.some(
      (c, i) =>
        c.pose !== undefined ||
        !c.id.startsWith('car-') ||
        !isVehicle(c.model) ||
        isEngine(c.model) !== (i === 0),
    )
  )
    throw Error('A locomotive must lead the train, followed only by wagons.');
  if (trainLength(data.train) + gap > rules.length)
    throw Error(
      rules.loop
        ? 'This train would overlap its own tail. Remove a wagon first.'
        : 'The train must fit before the junction. Remove a wagon first.',
    );
}

// A bare track view can restore a consist without loading scenery models or
// performing a new terrain survey. It never writes to the project save.
export function readTrain(data: string | null, base: Layout, rules: LayoutRules): Vehicle[] {
  if (!data) return base.train;
  try {
    const { train } = without({ ...base, ...JSON.parse(readSave(data, rules)) });
    check({ ...base, train }, base, rules);
    return train;
  } catch {
    return base.train;
  }
}

function nextId(prefix: string, items: Copy[], first = 1) {
  const ids = new Set(items.map((item) => item.id));
  let i = first;
  while (ids.has(prefix + i)) i++;
  return prefix + i;
}

export function copyItem({ model, color, number, weather, style, paints, patina }: Item): Item {
  return {
    model,
    color,
    number,
    weather,
    ...(style ? { style } : {}),
    ...(paints !== undefined ? { paints: structuredClone(paints) } : {}),
    ...(patina !== undefined ? { patina } : {}),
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
): Layout {
  const train = layout.train.slice(),
    scenery = layout.scenery.slice(),
    variants = layout.variants.slice();
  const i = 'id' in edit ? train.findIndex((c) => c.id === edit.id) : -1;
  switch (edit.type) {
    case 'insert': {
      const item = values(edit.item);
      if (
        !isVehicle(item.model) ||
        isEngine(item.model) ||
        !Number.isInteger(edit.at) ||
        edit.at < 1 ||
        edit.at > train.length
      )
        throw Error('Choose a wagon and a gap after the engine.');
      train.splice(edit.at, 0, { ...item, model: item.model, id: nextId('car-', train, firstId) });
      break;
    }
    case 'replace':
      if (i < 0 || !isVehicle(edit.item.model)) throw Error('Choose a vehicle.');
      train[i] = { ...values(edit.item), model: edit.item.model, id: edit.id };
      break;
    case 'finish': {
      const j = scenery.findIndex((c) => c.id === edit.id);
      if ((train[i] ?? scenery[j])?.model !== edit.item.model) throw Error('The model has changed.');
      if (i >= 0) train[i] = { ...values(edit.item), model: train[i].model, id: edit.id };
      else {
        const { id, pose, style } = scenery[j];
        scenery[j] = {
          ...values(edit.item),
          id,
          ...(pose ? { pose } : {}),
          ...(style ? { style } : {}),
        };
      }
      break;
    }
    case 'move':
      if (i < 1 || edit.to < 1 || edit.to >= train.length || !Number.isInteger(edit.to))
        throw Error('Keep the locomotive at the front.');
      train.splice(edit.to, 0, train.splice(i, 1)[0]);
      break;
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
      if (i === 0) throw Error('Replace the locomotive to change engines.');
      if (i > 0) train.splice(i, 1);
      else {
        const j = scenery.findIndex((c) => c.id === edit.id);
        if (!scenery[j]?.pose) throw Error('Choose a vehicle, building or person.');
        scenery.splice(j, 1);
      }
      break;
    }
    case 'save': {
      const name = edit.name.trim();
      if (!name || name.length > 32) throw Error('Enter a name of up to 32 characters.');
      if (variants.some((v) => v.name.toLowerCase() === name.toLowerCase()))
        throw Error('Give this variant a different name.');
      variants.push({ ...values(edit.item), id: nextId('variant-', variants, firstId), name });
      break;
    }
    case 'forget': {
      const v = variants.findIndex((c) => c.id === edit.id);
      if (v < 0) throw Error('Unknown variant.');
      variants.splice(v, 1);
      break;
    }
    case 'reset':
      return { ...base, variants };
  }
  const same = <C extends Copy>(next: C[], previous: C[]) =>
    next.length === previous.length && next.every((v, i) => previous[i] === v) ? previous : next;
  const changed: Layout = {
    version: 2,
    train: same(train, layout.train),
    scenery: same(scenery, layout.scenery),
    variants: same(variants, layout.variants),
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
  private nextVariant = 1;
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
          data = without(all);
        check(data, base, rules);
        if (data !== all) this.warning = 'Some models belonged to a layout that is gone. They were left out.';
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
    for (const car of this.current.train)
      this.nextCar = Math.max(this.nextCar, Number(car.id.slice(4)) + 1);
    for (const variant of this.current.variants)
      this.nextVariant = Math.max(this.nextVariant, Number(variant.id.slice(8)) + 1);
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
      this.storage?.setItem(this.rules.key, JSON.stringify(layout));
    } catch {
      this.warning = 'Browser storage is full or unavailable. Changes last for this session.';
    }
  }

  preview(command: Edit) {
    const next = preview(
      this.current,
      command,
      this.base,
      command.type === 'save'
        ? this.nextVariant
        : command.type === 'place'
          ? this.nextPiece
          : this.nextCar,
      this.rules,
    );
    if (this.validateSite && (command.type === 'place' || command.type === 'relocate')) {
      const item =
        command.type === 'place' ? next.scenery.at(-1)! : next.scenery.find((c) => c.id === command.id)!;
      const error = this.validateSite(item, this.current.scenery);
      if (error) throw Error(error);
    }
    return next;
  }
  commit(command: Edit) {
    const next = this.preview(command);
    if (JSON.stringify(this.current) === JSON.stringify(next)) return;
    if (command.type === 'insert') this.nextCar = Number(next.train[command.at].id.slice(4)) + 1;
    if (command.type === 'save') this.nextVariant++;
    if (command.type === 'place') this.nextPiece++;
    this.past.push(this.current);
    if (this.past.length > 80) this.past.shift();
    this.future = [];
    this.open(next);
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
