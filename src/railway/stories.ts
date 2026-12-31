// What happened to a model. Together with its age a story gives layers of weather that belong together.
import { catalog, isVehicle, type ModelId } from './catalog.ts';
import { coatsFor, coatsOf, seedOf, type Coat, type Coats, type Wear } from './finish.ts';
import type { Copy, Item } from './layout.ts';

// Each layer starts at an age, is complete at another, and then has this much.
type Recipe = Partial<Record<Coat, readonly [from: number, to: number, most: number]>>;
export interface Story {
  name: string;
  about: string;
  layers: Recipe;
}

const vehicles: Story[] = [
  {
    name: 'Daily service',
    about: 'Works every day: road dust, oil on the wheels and soot from the engine.',
    layers: { Dust: [0, 40, 34], Oil: [0, 50, 55], Soot: [5, 60, 48], Rain: [10, 70, 34], Fading: [25, 100, 30], Chips: [45, 100, 34], Rust: [60, 100, 34] },
  },
  {
    name: 'Dirt road',
    about: 'Loads at muddy sidings: dust, and mud thrown up from below.',
    layers: { Dust: [0, 35, 48], Mud: [5, 60, 56], Rain: [15, 80, 38], Fading: [20, 100, 30], Chips: [30, 100, 36], Rust: [55, 100, 34] },
  },
  {
    name: 'Forgotten',
    about: 'Left in a siding: pale paint, rust that runs, and moss in the end.',
    layers: { Fading: [0, 50, 62], Rain: [5, 55, 50], Chips: [15, 85, 60], Rust: [20, 95, 74], Moss: [40, 100, 44], Dust: [10, 60, 22] },
  },
  {
    name: 'By the sea',
    about: 'Salt and sun: chalky paint and early rust.',
    layers: { Fading: [0, 55, 58], Rust: [5, 80, 70], Rain: [10, 60, 46], Chips: [25, 100, 46] },
  },
];
const buildings: Story[] = [
  {
    name: 'Lived in',
    about: 'Looked after for years: rain marks below the eaves and a little moss.',
    layers: { Rain: [0, 60, 44], Fading: [10, 90, 28], Soot: [20, 90, 20], Moss: [45, 100, 26], Chips: [60, 100, 34] },
  },
  {
    name: 'By the tracks',
    about: 'Next to the trains: soot from above and dust from below.',
    layers: { Soot: [0, 70, 54], Dust: [0, 50, 30], Rain: [10, 80, 50], Fading: [10, 80, 22], Chips: [40, 100, 44] },
  },
  {
    name: 'Abandoned',
    about: 'Nobody has painted it for a long time: damp walls and fallen plaster.',
    layers: { Fading: [0, 50, 46], Rain: [0, 60, 60], Damp: [5, 60, 60], Chips: [10, 100, 78], Moss: [25, 100, 48] },
  },
  {
    name: 'Forest edge',
    about: 'In the shade: damp from the ground and moss on the roof.',
    layers: { Damp: [0, 60, 62], Rain: [0, 70, 50], Moss: [10, 90, 58], Chips: [55, 100, 40] },
  },
];
const people: Story[] = [
  { name: 'Working day', about: 'Dusty boots and cuffs.', layers: { Dust: [0, 60, 46], Mud: [30, 100, 34], Fading: [30, 100, 24] } },
  { name: 'Old coat', about: 'Worn in the sun for years.', layers: { Fading: [0, 80, 66], Dust: [20, 100, 26] } },
];
export const storiesFor = (model: ModelId) =>
  isVehicle(model) ? vehicles : catalog[model].kind === 'People' ? people : buildings;
export const storyOf = (model: ModelId, name?: string) => storiesFor(model).find((s) => s.name === name);

export function layersAt({ layers }: Story, age: number): Coats {
  const result: Coats = {};
  for (const [name, [from, to, most]] of Object.entries(layers) as [Coat, [number, number, number]][]) {
    const t = Math.min(1, Math.max(0, (age - from) / (to - from))),
      n = Math.round(most * t * t * (3 - 2 * t));
    if (n) result[name] = n;
  }
  return result;
}
export const defaultAge = 55;

// The layers that somebody set by hand on top of the story. 0 is a layer of the story that was removed.
export function ownLayers({ model, wear }: Item): Coats {
  if (!wear) return {};
  const story = storyOf(model, wear.story),
    told = story && wear.age !== undefined ? layersAt(story, wear.age) : {},
    own: Coats = {};
  for (const name of coatsFor(model)) if ((wear.coats[name] ?? 0) !== (told[name] ?? 0)) own[name] = wear.coats[name] ?? 0;
  return own;
}
// The story at an age, with the layers that were set by hand as they are
export function tell(story: Story, age: number, own: Coats = {}, seed?: number): Wear {
  const layers = { ...layersAt(story, age), ...own };
  for (const [name, n] of Object.entries(layers) as [Coat, number][]) if (!n) delete layers[name];
  return { coats: layers, story: story.name, age, ...(seed === undefined ? {} : { seed }) };
}
// One layer more, less or gone
export function layered(item: Item, name: Coat, n: number): Wear {
  const { story, age, seed } = item.wear ?? {},
    layers = { ...coatsOf(item), [name]: n };
  if (!n) delete layers[name];
  return { coats: layers, ...(story ? { story, age } : {}), ...(seed === undefined ? {} : { seed }) };
}

// The same life for something else: a wagon in the siding goes with a house that nobody lives in.
export function sameLife(name: string | undefined, model: ModelId): Story {
  const list = storiesFor(model),
    known = list.find((s) => s.name === name);
  if (known) return known;
  const at = [vehicles, buildings].map((l) => l.findIndex((s) => s.name === name)).find((i) => i >= 0) ?? 0;
  return list[Math.min(at, list.length - 1)];
}
// A weathering for many at once. They are not all equally old, so a street doesn't look stamped.
export function ageAll(items: readonly Copy[], from: Item): Record<string, Wear | null> {
  const { wear } = from;
  return Object.fromEntries(
    items.map((item) => {
      if (!wear) return [item.id, null];
      if (wear.age === undefined || !wear.story) {
        const known = coatsFor(item.model),
          layers = Object.fromEntries(Object.entries(wear.coats).filter(([name]) => known.includes(name as Coat)));
        return [item.id, Object.keys(layers).length ? { coats: layers } : null];
      }
      const { seed: _, ...own } = item.wear ?? { coats: {} },
        spread = (seedOf({ ...item, wear: own }) % 21) - 10,
        age = Math.round(Math.min(100, Math.max(1, wear.age + (item.model === from.model ? spread * 0.6 : spread))));
      return [item.id, tell(sameLife(wear.story, item.model), age, item.model === from.model ? ownLayers(from) : {})];
    }),
  );
}
