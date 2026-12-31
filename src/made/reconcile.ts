// The owner changes a layout in Build while an AI model goes on designing it. A new version
// of the scenery must keep what the owner did, and still bring everything that is new.
import type { Copy, Formation, Layout, LayoutRules, Pose } from '../railway/layout.ts';
import { checkedSave, isEarlier, readSave, readTable, sameSpot, widen } from '../railway/layout.ts';
import { catalog } from '../railway/catalog.ts';
import { footprint, overlaps, type Plots } from '../world/plots.ts';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const plainCopy = (c: Copy) => JSON.stringify({ ...c, pose: undefined });
const same = (a: Copy, b: Copy) => plainCopy(a) === plainCopy(b) && sameSpot(a, b);
// Cars are numbered through all trains, so another car in one train renames those of the next.
const sameTrain = (a: Formation, b: Formation) =>
  a.cars.length === b.cars.length && a.cars.every((car, i) => plainCopy({ ...car, id: '' }) === plainCopy({ ...b.cars[i], id: '' }));

// The owner's trains stay, as long as they can run here. Those that nobody touched follow the design.
function mergeTrains(saved: Formation[], before: readonly Formation[], base: readonly Formation[], fits: (train: Formation) => boolean) {
  const trains: Formation[] = [],
    find = (list: readonly Formation[], id: string) => list.find((t) => t.id === id);
  for (const now of base) {
    const was = find(before, now.id),
      kept = find(saved, now.id);
    if (!was) trains.push(now);
    // The owner took it away.
    else if (!kept) continue;
    else if (sameTrain(kept, was)) trains.push(now);
    else {
      const own: Formation = { ...now, cars: kept.cars };
      trains.push(fits(own) ? own : now);
    }
  }
  let train = Math.max(...[...saved, ...base].map(({ id }) => Number(id.slice(6))));
  for (const own of saved)
    if (!find(before, own.id) && fits(own)) trains.push(find(trains, own.id) ? { ...own, id: 'train-' + ++train } : own);
  if (!trains.length) return base.slice();
  const taken = new Set<string>();
  let car = Math.max(...[...trains, ...base].flatMap(({ cars }) => cars.map(({ id }) => Number(id.slice(4)))));
  return trains.map((t) => ({
    ...t,
    cars: t.cars.map((c) => {
      const id = taken.has(c.id) ? 'car-' + ++car : c.id;
      taken.add(id);
      return id === c.id ? c : { ...c, id };
    }),
  }));
}

// The scenery numbers its models in the order they are placed. A new one at the start would
// shift the numbers, so a model on the same spot as before keeps the name it had.
export function align(scenery: Copy[], before: readonly Copy[]) {
  const free = new Set(before),
    names = new Map<Copy, string>();
  // What can't be moved, such as a parked wagon, has no place on the plan and keeps its name.
  const near = ({ pose: a, id }: Copy, { pose: b, id: name }: Copy) => (a && b ? Math.hypot(a.x - b.x, a.z - b.z) < 0.6 : !a && !b && id === name);
  for (const item of scenery)
    for (const old of free)
      if (old.model === item.model && near(old, item)) {
        names.set(item, old.id);
        free.delete(old);
        break;
      }
  const taken = new Set([...before].filter((old) => !free.has(old)).map((old) => old.id));
  for (const item of scenery) {
    if (names.has(item)) continue;
    let id = item.id;
    for (let n = scenery.length; taken.has(id); n++) id = item.id.replace(/\d+$/, String(n));
    taken.add(id);
    names.set(item, id);
  }
  for (const [item, id] of names) item.id = id;
}

export function merge(
  saved: Layout,
  // What the saved changes were made to
  before: Pick<Layout, 'trains' | 'scenery'>,
  base: Layout,
  known: (model: string) => boolean,
  // A place on the new land, or nothing if there is no room any more
  settle: (item: Copy, others: Copy[]) => Pose | undefined,
  rules: LayoutRules,
): Layout {
  const old = new Map(before.scenery.map((c) => [c.id, c])),
    mine = new Map(saved.scenery.map((c) => [c.id, c]));
  const scenery: Copy[] = [],
    loose: Copy[] = [];
  const own = saved.scenery.filter((c) => c.pose && known(c.model) && (!old.has(c.id) || !sameSpot(c, old.get(c.id)!))).map((c) => footprint(c, c.pose!));
  // Somebody new doesn't push away what the owner has put there.
  const crowded = (item: Copy) => catalog[item.model].kind === 'People' && own.some((plot) => overlaps(plot, footprint(item, item.pose!)));
  for (const now of base.scenery) {
    const was = old.get(now.id),
      kept = mine.get(now.id);
    // Something new, or another model under the same name
    if (!was || was.model !== now.model) {
      if (!crowded(now)) scenery.push(now);
    }
    // The owner took it away.
    else if (!kept) continue;
    else if (same(kept, was)) scenery.push(now);
    else if (sameSpot(kept, was)) scenery.push({ ...kept, pose: now.pose, ...(now.style ? { style: now.style } : {}) });
    else loose.push({ ...kept, ...(now.style ? { style: now.style } : {}) });
  }
  for (const item of saved.scenery)
    if (item.id.startsWith('piece-') && known(item.model)) loose.push(item);
  for (const item of loose) {
    const others = [...scenery, ...loose.filter((o) => o.id > item.id)];
    const pose = settle(item, others);
    if (pose) scenery.push({ ...item, pose });
    else {
      const now = base.scenery.find((c) => c.id === item.id);
      if (now) scenery.push({ ...item, pose: now.pose });
    }
  }
  const trains = mergeTrains(
    saved.trains,
    before.trains,
    base.trains,
    ({ cars, stand }) => cars.every((c) => known(c.model)) && (!stand || Object.hasOwn(rules.tracks, stand.on)),
  );
  // On another track there may be less room. The train that came last goes first.
  for (;; trains.pop()) {
    const layout: Layout = { version: 3, trains, scenery, ...(saved.season ? { season: saved.season } : {}) };
    try {
      checkedSave({ ...layout, scenery: base.scenery }, base, rules);
      return layout;
    } catch (e) {
      if (trains.length < 2) return { ...layout, trains: base.trains };
      console.warn('A train had to leave', e);
    }
  }
}

export function reconcile(
  storage: Store,
  rules: LayoutRules,
  base: Layout,
  plots: Plots,
  known: (model: string) => boolean,
  // Whether an item was there before the app kept a note of what the changes were made to
  always?: (item: Copy) => boolean,
) {
  const name = rules.key + '.base',
    read = (key: string) => {
      const text = storage.getItem(key);
      return text && readSave(text, rules);
    },
    noted = read(name),
    saved = read(rules.key),
    before = noted ?? (always && saved ? JSON.stringify({ trains: base.trains, scenery: base.scenery.filter(always) }) : null);
  // The first releases had one train that could be changed.
  const read3 = (text: string, baseline = false): Layout => {
    const data = readTable(text, baseline);
    return isEarlier(data) ? widen(data, base) : data;
  };
  let earlier: Layout | undefined;
  if (before)
    try {
      earlier = read3(before, true);
      align(base.scenery, earlier.scenery);
    } catch (e) {
      console.warn('Could not read the earlier version', e);
    }
  const now = JSON.stringify({ trains: base.trains, scenery: base.scenery });
  let arrangement = saved;
  // The oldest saves hold only colors, without a version. Workshop knows how to read them.
  if (saved?.includes('"version":') && earlier && before !== now)
    try {
      const next = merge(read3(saved), earlier, base, known, (item, others) => {
        const { x, z, yaw } = item.pose!;
        const survey = plots.inspect(item, others, x, z, yaw, item.id);
        if (!survey.issue) return survey.pose;
        const near = plots.suggest(item, others, { x, z }, yaw);
        return near.issue ? undefined : near.pose;
      }, rules);
      arrangement = JSON.stringify(next);
    } catch (e) {
      console.warn('Could not carry changes over', e);
    }
  // Let Workshop validate and draw the result before changing either key.
  let ready = false;
  return {
    getItem: () => arrangement,
    setItem(key: string, value: string) {
      if (ready) storage.setItem(key, value);
    },
    commit() {
      const changed = arrangement !== saved;
      if (changed) storage.setItem(rules.key, arrangement!);
      try {
        if (noted !== now) storage.setItem(name, now);
      } catch (error) {
        // If a larger baseline filled storage, keep the old pair together.
        if (changed) storage.setItem(rules.key, saved!);
        throw error;
      }
      ready = true;
    },
  };
}
