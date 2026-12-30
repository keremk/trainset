// Finishes that the owner saved from the paint bench. They belong to the catalog, so every layout can
// use them. They stay in this browser.
import { catalog } from '../railway/catalog.ts';
import { readPaint } from '../railway/finish.ts';
import { figures } from '../railway/figures.ts';
import { copyItem, validVariant, type Item, type Layout, type LayoutRules, type Variant } from '../railway/layout.ts';
import { drafted, setOf } from './sets.ts';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const creationsKey = 'layoutyard.creations.v1';
interface Creation extends Variant {
  // The layout that it was painted in. Hand-made pieces of its table have a shape that only it knows.
  home: string;
}
interface Shelf {
  version: 1;
  // Never used twice, because layouts remember the models they have at hand by their ids.
  next: number;
  // Layouts whose earlier saves gave their finishes away already
  from: string[];
  items: Creation[];
}
type Here = Pick<LayoutRules, 'set' | 'home'>;
const most = 32;

export const isCreation = (id: string) => id.startsWith('variant-');
// While a layout is open, its own models are called "made/…". The other layouts know them by its name.
const out = (model: string, { set, home }: Here) => (set === drafted && setOf(model) === drafted ? home + model.slice(drafted.length) : model);
const into = (model: string, here?: Here) => (here?.set === drafted && setOf(model) === here.home ? drafted + model.slice(here.home.length) : model);

// An export may be made on the start page, before a layout's own models have loaded.
export function finishesFor(storage: Pick<Storage, 'getItem'>, home: string, added: readonly string[]): Variant[] {
  const ids = new Set(added.filter(isCreation));
  if (!ids.size) return [];
  try {
    const { items }: Shelf = JSON.parse(storage.getItem(creationsKey) ?? '');
    return items.filter((c) => ids.has(c.id)).map((c) => ({
      ...copyItem(c),
      model: into(c.model, { set: drafted, home }) as Variant['model'],
      id: c.id,
      name: c.name,
    }));
  } catch {
    return [];
  }
}

// A custom shape may be missing on the receiving table. The finish still works on the
// regular version of that model.
export function availableFinish(creation: Variant, base?: Pick<Layout, 'scenery'>) {
  const { style, ...plain } = creation;
  const known = typeof style === 'string' && (
    (Object.hasOwn(figures, style) && figures[style as keyof typeof figures].model === creation.model) ||
    base?.scenery.some((s) => s.id === style && s.model === creation.model)
  );
  const item = readPaint(known ? creation : plain);
  return validVariant(item) ? [item] : [];
}

export class Creations {
  private storage?: Store;
  // For a browser that keeps nothing
  private text: string | null = null;
  constructor(storage?: Store) {
    this.storage = storage;
  }
  private read(): Shelf {
    const shelf: Shelf = { version: 1, next: 1, from: [], items: [] };
    try {
      const saved = JSON.parse((this.storage ? this.storage.getItem(creationsKey) : this.text) ?? '') as Partial<Shelf>;
      if (Array.isArray(saved.from)) shelf.from = saved.from.filter((name) => typeof name === 'string');
      if (Array.isArray(saved.items)) shelf.items = saved.items.filter((c) => c && typeof c.id === 'string' && isCreation(c.id) && typeof c.home === 'string');
      shelf.next = Math.max(Number.isSafeInteger(saved.next) ? saved.next! : 1, 1, ...shelf.items.map((c) => Number(c.id.slice(8)) + 1 || 1));
    } catch {
      /* Nothing was saved yet. */
    }
    return shelf;
  }
  private write(shelf: Shelf) {
    this.text = JSON.stringify(shelf);
    try {
      this.storage?.setItem(creationsKey, this.text);
    } catch {
      throw Error('Browser storage is full. Delete something first.');
    }
  }
  // What can be used now, as this layout calls it. The models of a layout that was deleted are left
  // out, and so is the special shape of a piece that another layout doesn't have.
  list(here?: Here, base?: Pick<Layout, 'scenery'>): Variant[] {
    return this.read().items.flatMap(({ home, ...creation }) => {
      const model = into(creation.model, here) as Variant['model'];
      if (!Object.hasOwn(catalog, model)) return [];
      return availableFinish({ ...creation, model }, here?.home === home ? base : undefined);
    });
  }
  save(item: Item, name: string, here: Here) {
    const shelf = this.read();
    name = name.trim();
    if (!name || name.length > most) throw Error('Enter a name of up to ' + most + ' characters.');
    if (shelf.items.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw Error('Give this variant a different name.');
    return this.put(shelf, item, name, here);
  }
  private put(shelf: Shelf, item: Item, name: string, here: Here) {
    const copy = copyItem(item),
      creation = { ...copy, number: copy.number.trim(), model: out(copy.model, here) as Item['model'], id: 'variant-' + shelf.next, name, home: here.home };
    this.write({ ...shelf, next: shelf.next + 1, items: [...shelf.items, creation] });
    return creation.id;
  }
  // Returns the way back.
  forget(id: string) {
    const shelf = this.read(),
      at = shelf.items.findIndex((c) => c.id === id);
    if (at < 0) return;
    const [creation] = shelf.items.splice(at, 1);
    this.write(shelf);
    return () => {
      const now = this.read();
      if (!now.items.some((c) => c.id === id)) this.write({ ...now, items: [...now.items.slice(0, at), creation, ...now.items.slice(at)] });
    };
  }
  // Earlier each layout kept its own finishes. Returns the new ids, once for every save.
  adopt(save: string, variants: () => readonly Variant[], here: Here): string[] {
    const shelf = this.read();
    if (shelf.from.includes(save)) return [];
    const found = variants();
    if (!found.length) return [];
    const ids: string[] = [];
    for (const { name, ...item } of found) {
      const now = this.read(),
        taken = (text: string) => now.items.some((c) => c.name.toLowerCase() === text.toLowerCase());
      let free = name.trim().slice(0, most);
      for (let n = 2; taken(free); n++) free = name.trim().slice(0, most - 3) + ' ' + n;
      ids.push(this.put(now, item, free, here));
    }
    const now = this.read();
    this.write({ ...now, from: [...now.from, save] });
    return ids;
  }
}

const local = () => {
  try {
    return localStorage;
  } catch {
    return undefined; // private mode
  }
};
export const creations = new Creations(local());
