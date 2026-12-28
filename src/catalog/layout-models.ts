// The models of one layout: what stands in front of its table while building. Each is there once,
// however many copies stand on the table. It's what was made for the layout, what the layout uses
// and what the owner added from the catalog.
import { allCars, type Item, type Layout, type LayoutRules, type Variant } from '../railway/layout.ts';
import { catalogKey } from '../railway/choices.ts';
import { sameFinish } from '../railway/finish.ts';
import { creations } from './creations.ts';
import { drafted, ownerSets, setOf } from './sets.ts';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export interface Note {
  added: string[];
  removed: string[];
}
// Kept beside the changes from Build, so the catalog page can read and write it on its own
export const modelsName = (save: string) => save + '.models';

const most = 5000;
const names = (list: unknown) =>
  Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === 'string' && /^[\w-]{1,80}(\/[a-z\d-]{1,40})?$/.test(id)))].slice(0, most) : [];
export function readNote(text: string | null | undefined): Note {
  try {
    const { added, removed } = JSON.parse(text ?? '') ?? {};
    return { added: names(added), removed: names(removed) };
  } catch {
    return { added: [], removed: [] };
  }
}

export class LayoutModels {
  private added = new Set<string>();
  private removed = new Set<string>();
  private counts = new Map<string, number>();
  private storage?: Store;
  // The name of the layout's changes in storage, and the set of models that was made for it
  readonly save: string;
  readonly own: string;
  readonly rules?: Pick<LayoutRules, 'set' | 'home'>;
  constructor(save: string, own: string, storage?: Store, rules?: Pick<LayoutRules, 'set' | 'home'>) {
    this.save = save;
    this.own = own;
    this.rules = rules;
    this.storage = storage;
    this.read();
  }
  read() {
    let text: string | null | undefined;
    try {
      text = this.storage?.getItem(modelsName(this.save));
    } catch {
      /* private mode */
    }
    const note = readNote(text);
    this.added = new Set(note.added);
    this.removed = new Set(note.removed);
  }
  // A layout calls its own models "made/…". To the rest of the app they have the name of the layout.
  name(id: string) {
    return ownerSets.has(this.own) && setOf(id) === this.own ? drafted + id.slice(this.own.length) : id;
  }
  private write() {
    const note: Note = { added: [...this.added], removed: [...this.removed] };
    try {
      this.storage?.setItem(modelsName(this.save), JSON.stringify(note));
      return true;
    } catch {
      return false;
    }
  }

  // What stands on the layout now. A copy with a finish that the owner saved counts for that one, whatever
  // its number, so the model that was painted doesn't turn up beside it.
  count(layout: Pick<Layout, 'trains' | 'scenery'>, saved: readonly Variant[] = creations.list(this.rules)) {
    this.counts.clear();
    for (const item of [...(allCars(layout) as Item[]), ...layout.scenery]) {
      const painted = saved.find((c) => sameFinish({ ...c, number: item.number, style: item.style }, item)),
        id = painted?.id ?? this.name(catalogKey(item));
      this.counts.set(id, (this.counts.get(id) ?? 0) + 1);
    }
  }
  copies(id: string) {
    return this.counts.get(this.name(id)) ?? 0;
  }
  has(id: string) {
    const name = this.name(id);
    return this.counts.has(name) || (!this.removed.has(name) && (setOf(id) === this.own || this.added.has(name)));
  }
  add(...ids: string[]) {
    let changed = false;
    for (const id of ids) {
      const name = this.name(id);
      if (this.removed.delete(name)) changed = true;
      if (setOf(id) === this.own || this.added.has(name)) continue;
      this.added.add(name);
      changed = true;
    }
    return !changed || this.write();
  }
  // A model stays for as long as a copy of it stands on the layout.
  remove(id: string) {
    if (this.copies(id)) return false;
    const name = this.name(id);
    this.added.delete(name);
    if (setOf(id) === this.own) this.removed.add(name);
    this.write();
    return true;
  }
  // Whatever the layout uses stays at hand when the last copy leaves the table.
  keepUsed() {
    const news = [...this.counts.keys()].filter((id) => setOf(id) !== this.own && !this.added.has(id));
    if (news.length) this.add(...news);
  }
}
