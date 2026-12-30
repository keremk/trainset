// The owner's own copies of the layouts that come with the app. The first change in Build makes one.
// It keeps the track, the trains, the look and the land as they were, so later versions of the
// starter don't reach it. Its models are the ones of the catalog that all layouts share.
import { creations } from '../catalog/creations.ts';
import { LayoutModels } from '../catalog/layout-models.ts';
import { drafted } from '../catalog/sets.ts';
import { catalog, isVehicle } from '../railway/catalog.ts';
import { startingTable, variantsIn, type Layout, type LayoutRules } from '../railway/layout.ts';
import { open, projects, starters } from '../railway/projects.ts';
import { isObject, limits, plain, plainDeep, readPlaces, saveName, soundPlan } from './draft.ts';
import { themeWithDefaults } from './theme.ts';
import type { Project } from './format.ts';
import { add, copyId, list, type Kept } from './store.ts';

export interface Copied {
  // The starter that it was made from
  from: string;
  title: string;
  project: Project;
  // Everything on the table before the first change. A copy that was made from an earlier save
  // learns it when it opens for the first time.
  start?: Pick<Layout, 'trains' | 'scenery'>;
}
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Copy = Kept & { copy: Copied };
export const isCopy = (kept: Kept | undefined): kept is Copy => !!kept?.copy;

export const projectOf = ({ id, copy }: Copy): Project => ({ ...copy.project, id, title: copy.title, from: copy.from, save: saveName(id) });

const isLand = /^(landscape\.js|shared\/.+)$/;
// The landscape and everything that it imports go to a folder of their own. The models of the
// starter have files of the same names, and those get better over time.
export const landOf = (files: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(files)
      .filter(([name]) => isLand.test(name))
      .map(([name, text]) => (name === 'landscape.js' ? [name, text.replace(/(['"])\.\/shared\//g, '$1./land/')] : ['land/' + name.slice(7), text])),
  );
// The files of a copy in the box: its own land, and the models of today
export const withModels = (land: Readonly<Record<string, string>>, files: Readonly<Record<string, string>>) => ({
  ...Object.fromEntries(Object.entries(files).filter(([name]) => name !== 'landscape.js')),
  ...land,
});

async function snapshot(from: string): Promise<Project> {
  const project = strip(projects[from]),
    { scene } = project;
  if (scene.kind !== 'made') return project;
  const { filesOf } = await import('../catalog/texts.ts');
  return { ...project, scene: { ...scene, files: landOf(await filesOf(from)) } };
}
export const copiesOf = async (from: string) => (await list()).filter(isCopy).filter(({ copy }) => copy.from === from);

const parts = ['', '.base', '.models'];
function carry(storage: Store, from: string, to: string) {
  for (const part of parts) {
    const value = storage.getItem(from + part);
    if (value !== null) storage.setItem(to + part, value);
  }
}
const clear = (storage: Store, name: string) => parts.forEach((part) => storage.removeItem(name + part));

// Everything that was changed on the starter goes to the new copy, and the starter is as it came again.
export async function makeCopy(from: string, storage: Store, start?: Copied['start']): Promise<Copy> {
  const project = await snapshot(from),
    taken = new Set((await list()).map(({ draft, copy }) => (draft ?? copy)?.title)),
    mine = 'My ' + project.title;
  let title = mine;
  for (let n = 2; taken.has(title); n++) title = mine + ' ' + n;
  const id = copyId(),
    kept = { id, copy: { from, title, project, ...(start ? { start } : {}) } };
  try {
    carry(storage, project.save, saveName(id));
    await add(kept);
    // The owner may have gone on building meanwhile.
    carry(storage, project.save, saveName(id));
  } catch (e) {
    clear(storage, saveName(id));
    throw e;
  }
  clear(storage, project.save);
  return { ...kept, saved: Date.now() };
}

// What a starter's page writes to. The first change begins a copy, and once that is there,
// everything goes to it.
export class FirstChange {
  private from: string;
  private storage: Store;
  private start: Copied['start'];
  private to?: string;
  private begun = false;
  private hooks: { made: (kept: Copy) => void; failed: (error: unknown) => void };
  constructor(from: string, storage: Store, start: Copied['start'], hooks: FirstChange['hooks']) {
    this.from = from;
    this.storage = storage;
    this.start = start;
    this.hooks = hooks;
  }
  // Where this is kept now
  name(key: string) {
    const { save } = projects[this.from];
    return this.to && key.startsWith(save) ? this.to + key.slice(save.length) : key;
  }
  getItem(key: string) {
    return this.storage.getItem(this.name(key));
  }
  setItem(key: string, value: string) {
    this.storage.setItem(this.name(key), value);
    if (this.begun || key !== projects[this.from].save) return;
    this.begun = true;
    makeCopy(this.from, this.storage, this.start).then((kept) => {
      this.to = saveName(kept.id);
      this.hooks.made(kept);
    }, this.hooks.failed);
  }
}

// ---- What earlier versions of the app have left

const read = (text: string | null) => {
  try {
    const { train, trains, scenery } = JSON.parse(text ?? '');
    return JSON.stringify([trains ?? train, scenery]);
  } catch {
    return undefined;
  }
};
// Saved paint belonged to a layout once. Now the catalog has it, for all of them.
function adoptPaint(storage: Storage) {
  const saves: [key: string, rules: Pick<LayoutRules, 'set' | 'home'>][] = Object.keys(starters).map((id) => [projects[id].rules.key, projects[id].rules]);
  for (let i = 0; i < storage.length; i++) {
    const [key, id] = /^layoutyard\.project\.([a-z\d-]+)$/.exec(storage.key(i)!) ?? [];
    if (key) saves.push([key, { set: drafted, home: id }]);
  }
  for (const [key, rules] of saves)
    try {
      const text = storage.getItem(key);
      if (!text?.includes('"variants":[{')) continue;
      const ids = creations.adopt(key, () => variantsIn(text, rules), rules);
      new LayoutModels(key, rules.set === drafted ? rules.home : rules.set, storage).add(...ids);
      storage.setItem(key, JSON.stringify({ ...JSON.parse(text), variants: [] }));
    } catch (e) {
      console.warn('Could not move saved paint to the catalog', e);
    }
}
// Changes were kept with the starter itself once. They become the owner's own copy. Returns the
// copies by the name of their starter.
export async function adoptEdits(storage: Storage) {
  adoptPaint(storage);
  const made = new Map<string, Copy>();
  for (const from of Object.keys(starters)) {
    const { save } = projects[from],
      text = storage.getItem(save);
    if (text === null) continue;
    try {
      const now = read(text);
      if (!now) {
        // Nobody can read this. It must not stand in the way of the next copy.
        storage.setItem(save + '.damaged', text);
        clear(storage, save);
      } else if (now === read(storage.getItem(save + '.base'))) for (const part of ['', '.base']) storage.removeItem(save + part);
      else made.set(from, await makeCopy(from, storage));
    } catch (e) {
      console.warn('Could not make a copy of ' + from, e);
    }
  }
  return made;
}

// ---- Files

// Fill in settings added since a copy was made. Lists (shots, trains, etc.) belong to
// the copy, so never merge them by their position in today's starter.
function withDefaults<T>(value: T, model: T): T {
  if (Array.isArray(model)) {
    if (!Array.isArray(value)) return model;
    // Vectors and color tuples are passed straight to the renderer.
    if (typeof model[0] === 'number' && (value.length !== model.length || !value.every(Number.isFinite))) return model;
    return value;
  }
  if (!isObject(model)) return typeof value === typeof model ? value : model;
  if (!isObject(value)) return model;
  return { ...value, ...Object.fromEntries(Object.entries(model).map(([k, v]) => [k, withDefaults(value[k], v)])) };
}
function settingsOf(checked: Project, { track: _, theme, ...defaults }: Project): Project {
  const loaded: Project = {
    ...withDefaults(checked, defaults),
    track: checked.track,
    theme: themeWithDefaults(checked.theme, theme),
  };
  // Drop only unusable views, trains and suggestions. A copy can still have more or fewer
  // than the starter it was made from.
  const vector = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  const { cameras, shade } = loaded.look;
  const shots = cameras.shots.filter((shot) => shot && typeof shot.id === 'string' && typeof shot.name === 'string' &&
    vector(shot.target) && (vector(shot.from) || vector(shot.offset)));
  const shape = checked.look?.shade?.shape ?? shade.shape;
  loaded.look = {
    ...loaded.look,
    cameras: { ...cameras, shots: shots.length || !cameras.shots.length ? shots : defaults.look.cameras.shots },
    shade: Array.isArray(shape) && (
      (shape.length === 4 && shape.every(Number.isFinite)) ||
      (shape.length >= 3 && shape.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))
    ) ? { ...shade, shape } : defaults.look.shade,
  };
  const service = (list: Project['service'] | undefined) =>
    Array.isArray(list) && list.length && list.every((id: Project['service'][number]) => typeof id === 'string' && Object.hasOwn(catalog, id) && isVehicle(id));
  if (!service(loaded.service)) loaded.service = defaults.service;
  if (loaded.visitor && !service(loaded.visitor.service)) delete loaded.visitor;
  if (loaded.others) loaded.others = Array.isArray(loaded.others) ? loaded.others.filter((o) => o && (!o.service || service(o.service))) : [];
  if (loaded.suggestions) loaded.suggestions = Array.isArray(loaded.suggestions) ? loaded.suggestions.filter((v) => typeof v?.name === 'string') : [];
  return loaded;
}

const landFile = /^(landscape|land\/[a-z][a-z\d-]{0,39})\.js$/;
// Check a copy from a file before anything uses it.
export function readCopy(value: unknown): Copied {
  const damaged = Error('This layout file looks damaged. Try another copy.');
  if (!isObject(value)) throw damaged;
  const { from, title, project, start } = value as unknown as Copied;
  if (typeof from !== 'string' || !Object.hasOwn(starters, from) || !isObject(project) || !isObject(project.scene)) throw damaged;
  const { scene, ...rest } = project,
    model = projects[from],
    files = scene.kind === 'made' ? scene.files : undefined;
  if (scene.kind !== model.scene.kind) throw damaged;
  if (scene.kind === 'made' && !isObject(files)) throw damaged;
  if (files) {
    const all = Object.entries(files);
    if (!files['landscape.js'] || all.length > limits.files ||
        all.some(([name, text]) => !landFile.test(name) || typeof text !== 'string') ||
        all.reduce((n, [, text]) => n + text.length, 0) > limits.total)
      throw damaged;
  }
  const { files: _, ...place } = scene as { files?: unknown };
  const checked = plainDeep({ ...rest, scene: place }) as unknown as Project;
  const defaults = strip(model);
  const loaded = settingsOf(checked, defaults);
  if (loaded.scene.kind === 'made') loaded.scene = { ...loaded.scene, files };
  let rules: LayoutRules;
  try {
    const { track } = loaded;
    if (track.system === 'drawn') {
      if (model.track.system !== 'drawn' || typeof track.title !== 'string') throw damaged;
    } else {
      if (!soundPlan(track, true)) throw damaged;
      if (loaded.scene.kind === 'made') loaded.scene.places = readPlaces(loaded.scene.places, track);
    }
    rules = open({ ...loaded, from }).rules;
  } catch (cause) {
    throw Error('The track in this layout file is damaged. Try another copy.', { cause });
  }
  let items: Copied['start'];
  try {
    const saved = plainDeep(start);
    // Keep the original finish for re-export. The running game reads the displayable parts.
    if (startingTable(saved, rules)) items = saved;
  } catch {
    // An older copy can also open without a starting table.
  }
  return {
    from,
    title: (typeof title === 'string' && plain(title.slice(0, 80)).trim()) || 'My ' + model.title,
    project: loaded,
    ...(items ? { start: { trains: items.trains, scenery: items.scenery } } : {}),
  };
}
const strip = ({ line: _, rules: __, ...project }: (typeof projects)[string]): Project => project;
