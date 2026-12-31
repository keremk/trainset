import { catalog, isSwiss, listed, type ModelId } from './catalog.ts';
import { figureFor } from './figures.ts';
import type { Finish, Item } from './layout.ts';

export const sheens = ['Matte', 'Satin', 'Gloss'] as const;
export type Sheen = (typeof sheens)[number];
export type Region =
  | 'body'
  | 'roof'
  | 'trim'
  | 'gear'
  | 'shutters'
  | 'base'
  | 'trousers'
  | 'hat'
  | 'skin';
export type Paint = { color?: number; sheen?: Sheen };
export type Paints = Partial<Record<Region, Paint>>;
export interface Part {
  id: Region;
  label: string;
  color: number;
  sources: number[];
}

// One source palette per model, shared by the picker and the vertex masks.
// Keep running numbers, glass, lamps and cargo separate from painted panels.
const part = (id: Region, label: string, color: number, ...shades: number[]): Part => ({
  id,
  label,
  color,
  sources: [color, ...shades],
});
const roof = (color: number) => part('roof', 'Roof', color);
const wood = () =>
  part(
    'trim',
    'Woodwork',
    0x613a24,
    0x462e21,
    0x493120,
    0x845431,
    0x96623d,
    0x5c3723,
    0x704128,
    0x684431,
    0x755137,
    0x8c6441,
    0x705238,
  );
const gear = () => part('gear', 'Running gear', 0xa9321a, 0x6a140c);
const iron = () => part('gear', 'Ironwork', 0x292928, 0x171719, 0x50443a);
const brass = () => part('trim', 'Brass', 0xd09c4d, 0xaf8142);
// The curls of a fleece, from light to dark
export const fleece = [0xc7b99d, 0xbfb197, 0xb7aa90, 0xaea189, 0xa49881];
const lining = () => part('trim', 'Lining', 0xe7d498, 0xab8b48);
const green = [0x16271c, 0x111914, 0x3e4c36, 0x3c4733, 0x414d39, 0x415340, 0x485240, 0x393e2a, 0x545e48];

export function partsFor(base: Item): Part[] {
  const { model, color, style } = base;
  const own = listed.get(model);
  if (own) return own.parts.map((p) => (p.id === 'body' ? { ...p, color } : p));
  const body = (label: string, ...shades: number[]) => part('body', label, color, ...shades);
  if (isSwiss(model)) return [body('Body'), roof(0x69717a), part('trim', 'Stripe', 0xe8e5db), iron()];
  switch (model) {
    case 'chalet':
    case 'alpineStation':
      return [
        body(model === 'chalet' ? 'Timber' : 'Walls'),
        part('trim', 'Balcony', 0x593320),
        part('shutters', 'Shutters', 0x63302a),
        part('base', 'Stone', 0x968579),
      ];
    case 'skiGuest':
      return [
        body('Jacket'),
        part('trousers', 'Trousers', 0x2a3649),
        part('hat', 'Knit cap', 0xec611f),
        part('skin', 'Skin tone', 0xd6a07a),
      ];
    case 'skier':
      return [
        body('Jacket'),
        part('trousers', 'Ski pants', 0x203951),
        part('hat', 'Helmet', 0x163352),
        part('skin', 'Skin tone', 0xda9565),
      ];
    case 'cyclist':
      return [body('Jacket'), part('trousers', 'Trousers', 0x4a3c2f), part('hat', 'Cap', 0x8a6a45), part('gear', 'Bicycle', 0x2f5d4a)];
    case 'sheep':
    case 'grazingSheep':
    case 'lamb':
      return [body('Fleece', ...fleece.slice(1)), part('skin', 'Face', 0x3b322c), part('trousers', 'Legs', 0x41372f)];
    case 'engine':
    case 'branch': {
      const enamel = body('Body', ...green);
      // The branch engine is built from the green tank engine castings.
      enamel.sources[0] = catalog.engine.color;
      return [enamel, roof(0x22221f), gear(), brass()];
    }
    case 'shunter':
      return [body('Body'), roof(0x413d37), gear(), brass()];
    case 'electric':
      return [body('Body'), roof(0x756e63), gear(), lining()];
    case 'coach':
      return [body('Body', 0x192f21, 0x21432d), roof(0x948a78), iron(), lining()];
    case 'tank':
      return [
        body('Tank', 0x8c321f, 0xb5522d, 0x753120, 0x99381f, 0xa84626, 0x732f1e),
        part('trim', 'Bands', 0x43332a),
        iron(),
        part('base', 'Walkway', 0x705644, 0x5c4c3b),
      ];
    case 'van':
      return [
        body('Boards', 0x94492f, 0x964b31, 0x87432c, 0x82412c, 0x794832, 0x553a2a),
        roof(0x756859),
        part('trim', 'Bracing', 0x43312b, 0x554038),
        iron(),
      ];
    case 'timber':
      return [body('Stakes'), part('base', 'Deck', 0x765034, 0x67452b), iron()];
    case 'station':
    case 'cottage':
    case 'house':
    case 'inn': {
      const starter = style?.startsWith('house-') ? Number(style.slice(6)) - 1 : -1;
      const tiled =
        [0x99502d, 0x56514c, 0x9d4621, 0x693625][starter] ??
        { station: 0xb74922, cottage: 0x9f4928, house: 0x56514c, inn: 0x964625 }[model];
      const shutter =
        starter >= 0
          ? 0x405336
          : { station: 0x254338, cottage: 0x485437, house: 0x405336, inn: 0x3d4836 }[model];
      return [body('Walls'), roof(tiled), wood(), part('shutters', 'Shutters', shutter, 0x404c32)];
    }
    case 'tower':
      return [
        body('Cladding', 0x78442c, 0x995835),
        roof(0x736357),
        wood(),
        part('base', 'Stone', 0xb7926c, 0xa18562, 0x9d8d71),
      ];
    case 'signal':
      return [body('Siding'), roof(0x806344), wood(), part('base', 'Stone', 0xb39271, 0xb7a080)];
    case 'mill':
      return [body('Boards', 0x73432a, 0x5c3522), roof(0x6d6456), wood()];
    case 'shed':
      return [body('Boards', 0x69402c, 0x956443, 0x71412d), roof(0x71604c), wood()];
    case 'chapel':
      return [body('Walls'), roof(0xb4522e), wood(), part('gear', 'Spire', 0x49574f, 0x4c5d51)];
    case 'porter':
    case 'passenger':
    case 'master': {
      const look = figureFor(model, style);
      return [
        body('Coat'),
        part('trousers', look.skirt ? 'Skirt' : 'Trousers', look.trousers),
        part('hat', 'Hat', look.hat),
        part('skin', 'Skin tone', look.skin),
      ];
    }
  }
}

export const patinas = ['Dust', 'Soot', 'Rust', 'Rain', 'Moss', 'Fading'] as const;
export type Patina = (typeof patinas)[number];
export function treatments(id: ModelId): Patina[] {
  switch (catalog[id].kind) {
    case 'People':
      return ['Dust', 'Fading'];
    case 'Buildings':
      return ['Rain', 'Moss', 'Fading', 'Soot'];
    default:
      return ['Dust', 'Soot', 'Rust', 'Fading'];
  }
}
export const isColor = (c: unknown): c is number =>
  typeof c === 'number' && Number.isInteger(c) && c >= 0 && c <= 0xffffff;

// Layers of weather, in the order in which they lie on a model: the sun and the years first, then
// water and growth, then the dirt of work. The shader has them in the same order.
export const coats = ['Fading', 'Chips', 'Rust', 'Rain', 'Damp', 'Moss', 'Soot', 'Dust', 'Mud', 'Oil'] as const;
export type Coat = (typeof coats)[number];
export type Coats = Partial<Record<Coat, number>>;
export interface Wear {
  // How much there is of each layer, from 1 to 100. Always the concrete amounts, so changing a story
  // in a later release never silently repaints someone's layout.
  coats: Coats;
  // The story and the age that the amounts came from, for the slider on the bench
  story?: string;
  age?: number;
  // Which stains it has. Without it every copy on the table has its own, by its id.
  seed?: number;
}
export const seeds = 97;
const amount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 100;
export function coatsFor(id: ModelId): Coat[] {
  switch (catalog[id].kind) {
    case 'People':
      return ['Fading', 'Dust', 'Mud'];
    case 'Buildings':
      return ['Fading', 'Chips', 'Rust', 'Rain', 'Damp', 'Moss', 'Soot', 'Dust', 'Mud'];
    default:
      return [...coats];
  }
}
// What comes out where the paint is gone. Bricks are only under the plaster of houses that have some.
export function surfaceOf(model: ModelId): 'metal' | 'wood' | 'plaster' {
  if (['station', 'cottage', 'house', 'inn', 'chapel', 'alpineStation'].includes(model)) return 'plaster';
  if (catalog[model].kind === 'Buildings') return 'wood';
  return /van|boxcar|stockcar|shedcar/.test(model) ? 'wood' : 'metal';
}
// The layers that a model shows. Finishes from before the layers have one effect, which keeps its look.
export const coatsOf = (item: Item): Coats =>
  item.wear?.coats ?? (item.weather > 0 ? { [item.patina ?? treatments(item.model)[0]]: item.weather } : {});
export const isWorn = (item: Item) => item.weather > 0 || !!item.wear;
export const seedOf = (item: Item & { id?: string }) =>
  item.wear?.seed ?? [...(item.id ?? '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % seeds, 0);
// Another weathering for the same paint
export function weathered<I extends Item>(item: I, wear?: Wear): I {
  const { patina: _, wear: __, ...rest } = item,
    next = { ...rest, weather: 0 } as I;
  if (wear && Object.keys(wear.coats).length) next.wear = wear;
  return next;
}
const validWear = ({ model, wear, weather }: Item) => {
  if (wear === undefined) return true;
  if (!wear || typeof wear !== 'object' || weather || !wear.coats || typeof wear.coats !== 'object' || Array.isArray(wear.coats)) return false;
  const layers = Object.entries(wear.coats),
    known: string[] = coatsFor(model);
  return (
    layers.length > 0 &&
    layers.every(([name, n]) => known.includes(name) && amount(n)) &&
    Object.keys(wear).every((k) => k === 'coats' || k === 'story' || k === 'age' || k === 'seed') &&
    (wear.story === undefined || (typeof wear.story === 'string' && wear.story.length <= 24)) &&
    (wear.age === undefined || wear.age === 0 || amount(wear.age)) &&
    (wear.seed === undefined || (Number.isInteger(wear.seed) && wear.seed >= 0 && wear.seed < seeds))
  );
};
// What this version understands of a weathering
function readWear({ model, wear }: Item): Wear | undefined {
  if (!wear || typeof wear !== 'object' || !wear.coats || typeof wear.coats !== 'object') return;
  const layers = coatsFor(model).flatMap((name) => {
    const n = Math.round(Number(wear.coats[name]));
    return n >= 1 ? [[name, Math.min(100, n)] as const] : [];
  });
  if (!layers.length) return;
  const { story, age, seed } = wear;
  return {
    coats: Object.fromEntries(layers),
    ...(typeof story === 'string' && story.length <= 24 ? { story } : {}),
    ...(age === 0 || amount(age) ? { age } : {}),
    ...(Number.isInteger(seed) && seed! >= 0 && seed! < seeds ? { seed } : {}),
  };
}

const validPatina = ({ model, patina }: Item) => patina === undefined || treatments(model).includes(patina);
const partColor = (id: string, color: unknown) => id !== 'body' && isColor(color);
const partSheen = (id: string, sheen: Sheen) => id !== 'skin' && sheens.includes(sheen);

// The editor may only produce a finish the current renderer understands.
export function validPaint(item: Item) {
  if (!validPatina(item) || !validWear(item)) return false;
  const { paints } = item;
  if (paints === undefined) return true;
  if (!paints || typeof paints !== 'object' || Array.isArray(paints)) return false;
  const parts = partsFor(item);
  return Object.entries(paints).every(
    ([key, p]) =>
      parts.some((part) => part.id === key) &&
      !!p &&
      typeof p === 'object' &&
      !Array.isArray(p) &&
      Object.keys(p).every((k) => k === 'color' || k === 'sheen') &&
      (p.color === undefined || partColor(key, p.color)) &&
      (p.sheen === undefined || partSheen(key, p.sheen)),
  );
}

const numberLength = 12;
export function validFinish(item: Item) {
  return isColor(item.color) && Number.isInteger(item.weather) && item.weather >= 0 && item.weather <= 100 &&
    typeof item.number === 'string' && item.number.length <= numberLength && validPaint(item);
}

// The original travels with a moved or turned piece. Repainting goes through copyItem
// and replaces it. The symbol never adds a field to the saved format.
const savedFinish = Symbol('original finish');
export function paintForStorage<T extends Item>(item: T & { [savedFinish]?: Finish }): T {
  return item[savedFinish] ? { ...item, ...item[savedFinish] } : item;
}

// Recover each setting independently, once the model has joined the catalog.
export function readPaint<T extends Item>(item: T): T {
  if (!item || typeof item.model !== 'string' || !Object.hasOwn(catalog, item.model)) return item;
  if (validFinish(item)) return item;
  const { model, color, number, weather, patina, paints, wear } = item;

  const result = { ...item, [savedFinish]: { color, number, weather, patina, paints, ...(wear === undefined ? {} : { wear }) } };
  if (!isColor(color)) result.color = catalog[model].color;
  result.number = typeof number === 'string' ? number.slice(0, numberLength) : '';
  result.weather = Number.isFinite(weather) ? Math.round(Math.min(100, Math.max(0, weather))) : 0;
  if (!validPatina(item)) {
    // Don't turn an unrecognized effect into a heavy coat of the default effect.
    delete result.patina;
    result.weather = 0;
  }
  delete result.wear;
  const layers = readWear(item);
  if (layers) {
    result.wear = layers;
    result.weather = 0;
  }
  delete result.paints;
  if (paints && typeof paints === 'object' && !Array.isArray(paints)) {
    for (const { id } of partsFor(result)) {
      const part = paints[id];
      if (!part || typeof part !== 'object') continue;
      const paint: Paint = {};
      if (partColor(id, part.color)) paint.color = part.color;
      if (part.sheen !== undefined && partSheen(id, part.sheen)) paint.sheen = part.sheen;
      if (paint.color !== undefined || paint.sheen !== undefined) (result.paints ??= {})[id] = paint;
    }
  }
  return result;
}

export function paintColor(item: Item, part: Part) {
  return part.id === 'body' ? item.color : (item.paints?.[part.id]?.color ?? part.color);
}

const sameWear = (a?: Wear, b?: Wear) =>
  a === b ||
  (!!a && !!b && a.story === b.story && a.age === b.age && a.seed === b.seed && coats.every((name) => a.coats[name] === b.coats[name]));

// Two drafts may have been painted in opposite orders. Compare settings,
// ignoring property insertion order and copy-only fields such as the pose.
export function sameFinish(a: Item, b: Item) {
  if (a === b) return true;
  if (
    a.model !== b.model ||
    a.style !== b.style ||
    a.color !== b.color ||
    a.number !== b.number ||
    a.weather !== b.weather ||
    a.patina !== b.patina ||
    !sameWear(a.wear, b.wear)
  )
    return false;
  if (a.paints === b.paints) return true;
  const keys = Object.keys(a.paints ?? {}) as Region[];
  return (
    keys.length === Object.keys(b.paints ?? {}).length &&
    keys.every((id) => {
      const x = a.paints![id]!,
        y = b.paints?.[id];
      return y !== undefined && x.color === y.color && x.sheen === y.sheen;
    })
  );
}

// Remove overrides that return to factory values. Never mutate the saved
// variant or another copy sharing its original paint data.
export function repaint<I extends Item>(item: I, part: Part, change: Paint): I {
  const next = { ...item };
  const paints = { ...item.paints };
  const paint = { ...paints[part.id], ...change };
  if (part.id === 'body' && paint.color !== undefined) next.color = paint.color;
  if (part.id === 'body' || paint.color === part.color || paint.color === undefined) delete paint.color;
  if (paint.sheen === undefined) delete paint.sheen;
  if (Object.keys(paint).length) paints[part.id] = paint;
  else delete paints[part.id];
  if (Object.keys(paints).length) next.paints = paints;
  else delete next.paints;
  return next;
}
