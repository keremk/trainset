// The catalog is shared by all layouts. Every model belongs to a set: the layout it was made for, or
// the maker whose product it follows. Each set has a brand: a real maker, this app or the owner. The first part of its id names the set. Only the
// models that were here first have plain ids, because saved layouts already use those.
import { catalog, modelIds, swiss, type ModelId, type SceneryId } from '../railway/catalog.ts';

const bernina: ReadonlySet<string> = new Set([...Object.keys(swiss), 'chalet', 'alpineStation', 'skier', 'skiGuest']);
// The models that an AI app writes for the layout it is working on. The page knows no more about them.
export const drafted = 'made';

// Models that the owner made with an AI app from the paint bench. Each version has a set of its own,
// "shop-" and its name, so a copy on a table always finds the shape that it had.
export const fromShop = (id: string) => id.startsWith('shop-');
// Where the files of a model are
export const homeOf = (model: string) => (fromShop(model) ? model.slice(0, model.indexOf('/')) : setOf(model));
export function setOf(model: string) {
  const at = model.indexOf('/');
  // What the owner painted or made on the bench belongs to no layout.
  if (model.startsWith('variant-') || fromShop(model)) return mine;
  return at > 0 ? model.slice(0, at) : bernina.has(model) ? 'bernina' : 'falkenried';
}

// Models after real products
export interface Maker {
  title: string;
  about: string;
}
export const makers: Record<string, Maker> = {
  maerklin: { title: 'Märklin', about: 'Models after products in the Märklin H0 catalog' },
};
export const yard = 'yard',
  mine = 'mine';
export const brandOf = (set: string) => (Object.hasOwn(makers, set) ? set : (starterSets as readonly string[]).includes(set) ? yard : mine);
export const brandName = (brand: string) =>
  makers[brand]?.title ?? (brand === yard ? 'Layout Yard Originals' : 'My creations');
export const brandAbout = (brand: string) =>
  makers[brand]?.about ?? (brand === yard ? 'Imagined for the layouts that come with the app' : 'Made for your own layouts');
// Real makers in the order of the alphabet, then what the app and the owner made up
export const brandRank = (brand: string) => (brand === yard ? 1 : brand === mine ? 2 : 0);
// Where and when the models of a starter are at home. A product says so itself.
export const origins: Record<string, { country: string; era?: string }> = {
  falkenried: { country: 'Germany', era: 'III' },
  bernina: { country: 'Switzerland', era: 'VI' },
  kyoto: { country: 'Japan', era: 'VI' },
  lapland: { country: 'Finland' },
  montana: { country: 'United States', era: 'I' },
  'falkenried-1945': { country: 'Germany', era: 'II' },
};
// The usual eras of model railways. The years differ a little from country to country.
export const eras: Record<string, string> = {
  I: 'before 1920',
  II: '1920 to 1950',
  III: '1950 to 1970',
  IV: '1970 to 1990',
  V: '1990 to 2005',
  VI: 'since 2005',
};
// Layouts in the order of the start page
export const starterSets = ['lapland', 'falkenried', 'bernina', 'kyoto', 'montana', 'falkenried-1945'] as const;
// Layouts that the owner made, with their titles. The page adds them when it opens.
export const ownerSets = new Map<string, string>();
// Where their model files come from
export type Files = Record<string, string>;
export const ownerFiles = new Map<string, () => Promise<Files>>();

// What this layout brought along comes first, then models after real products, then the other layouts.
export function setOrder(own?: string) {
  const all = [...Object.keys(makers), ...ownerSets.keys(), ...starterSets];
  return own ? [own, ...all.filter((id) => id !== own)] : all;
}
export function ranking(own?: string) {
  const rank = new Map(setOrder(own).map((id, i) => [id, i]));
  return (model: string) => rank.get(setOf(model)) ?? rank.size;
}
export const membersOf = (set: string) => modelIds.filter((id) => setOf(id) === set);
export const firstOf = (set: string) =>
  (membersOf(set).find((id) => catalog[id].kind === 'Buildings') ?? 'cottage') as SceneryId & ModelId;
