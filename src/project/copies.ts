// The owner's own copies of the layouts that come with the app. The first change in Build makes one.
// It keeps the track, the trains, the look and the land as they were, so later versions of the
// starter don't reach it. Its models are the ones of the catalog that all layouts share.
import { creations } from '../catalog/creations.ts';
import { LayoutModels } from '../catalog/layout-models.ts';
import { drafted } from '../catalog/sets.ts';
import { variantsIn, type Layout, type LayoutRules } from '../railway/layout.ts';
import { projects, starters } from '../railway/projects.ts';
import { plain, plainDeep, saveName } from './draft.ts';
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

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
// Whatever the starter also has must be the same kind of value.
function alike(value: unknown, model: unknown): boolean {
  if (model === undefined || value === undefined) return true;
  if (Array.isArray(model)) return Array.isArray(value) && value.length < 5000 && value.every((v, i) => alike(v, model[i]));
  if (isObject(model)) return isObject(value) && Object.keys(value).every((key) => !Object.hasOwn(model, key) || alike(value[key], model[key]));
  return typeof value === typeof model;
}
const landFile = /^(landscape|land\/[a-z][a-z\d-]{0,39})\.js$/;
// Check a copy from a file before anything uses it.
export function readCopy(value: unknown): Copied {
  const damaged = Error('This layout file is damaged.');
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
    if (!files['landscape.js'] || all.length > 100 || all.some(([name, text]) => !landFile.test(name) || typeof text !== 'string') || all.reduce((n, [, text]) => n + text.length, 0) > 1_500_000)
      throw damaged;
  }
  const { files: _, ...place } = scene as { files?: unknown },
    checked = plainDeep({ ...rest, scene: place }) as unknown as Project;
  if (!alike(checked, { ...model, line: undefined, rules: undefined }) || !Object.values(checked.theme ?? {}).every((color) => /^#[\da-f]{3,8}$/i.test(color))) throw damaged;
  const items = start && plainDeep(start);
  if (items && !(Array.isArray(items.trains) && items.trains.length && Array.isArray(items.scenery))) throw damaged;
  return {
    from,
    title: (typeof title === 'string' && plain(title.slice(0, 80)).trim()) || 'My ' + model.title,
    // Everything that this version of the app needs and the file doesn't have comes from the starter.
    project: { ...strip(model), ...checked, scene: { ...checked.scene, ...(files ? { files } : {}) } as Project['scene'] },
    ...(items ? { start: items } : {}),
  };
}
const strip = ({ line: _, rules: __, ...project }: (typeof projects)[string]): Project => project;
