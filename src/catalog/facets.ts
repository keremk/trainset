// Finding a model among thousands: what every entry of the catalog can be searched and filtered by.
import { productOf } from '../maerklin/products.ts';
import { catalog, type Category } from '../railway/catalog.ts';
import { modelDescription, type Choice } from '../railway/choices.ts';
import { setTitle } from '../railway/projects.ts';
import { isCreation } from './creations.ts';
import { brandName, brandOf, brandRank, eras, mine, origins, setOf, setOrder, yard } from './sets.ts';
import { builtInTypes, typeName, typeRank } from './types.ts';

export const kinds = ['Locomotives', 'Wagons', 'Buildings', 'People'] as const satisfies readonly Category[];
// What the index of the catalog lists. "set" is the layout that a model was made for.
export const facets = ['kind', 'type', 'brand', 'set'] as const;
export type Facet = (typeof facets)[number];

export interface Entry {
  id: string;
  choice: Choice;
  kind: Category;
  // The models of a real maker belong to no layout.
  values: Record<Facet, string>;
  // Its names and kinds, and what is said about it
  words: string;
  about: string;
}
// Nothing chosen: an empty text
export type Filter = Record<Facet, string> & { text: string };
export const noFilter = (): Filter => ({ kind: '', type: '', brand: '', set: '', text: '' });

const numerals = Object.keys(eras);
// "I–V" stands for all eras from the first to the fifth
function erasOf(text = '') {
  const [from, to = from] = text.split('–').map((era) => numerals.indexOf(era));
  return from < 0 ? [] : numerals.slice(from, to + 1);
}
export const typeOf = ({ id, model }: Pick<Choice, 'id' | 'model'>) =>
  builtInTypes[id] ?? builtInTypes[model] ?? ((catalog[model] as { type?: string }).type ?? 'other');

export function entryOf(choice: Choice): Entry {
  const { id, model } = choice,
    { kind } = catalog[model],
    set = setOf(model),
    painted = isCreation(id),
    brand = painted ? mine : brandOf(set),
    product = productOf(model),
    type = typeOf(choice);
  const country = product ? product.country : origins[set]?.country,
    era = erasOf(product?.era ?? origins[set]?.era);
  const values = { kind, type: kind + '/' + type, brand, set: !painted && (brand === yard || brand === mine) ? set : '' };
  const words = [
    choice.name,
    kind,
    typeName(kind, type),
    brandName(brand),
    setTitle(set),
    choice.number,
    country,
    era.map((e) => 'era ' + e).join(' '),
    product?.article,
    product?.title,
    product?.railway,
    painted ? 'painted variant ' + catalog[model].name : '',
  ]
    .join(' ')
    .toLocaleLowerCase();
  return { id, choice, kind, values, words, about: modelDescription(choice).toLocaleLowerCase() };
}

export function facetLabel(facet: Facet, value: string) {
  if (facet === 'type') {
    const [kind, type] = value.split('/') as [Category, string];
    return typeName(kind, type);
  }
  return facet === 'brand' ? brandName(value) : facet === 'set' ? setTitle(value) : value;
}
const rankIn = (facet: Facet, value: string) => {
  if (facet === 'kind') return kinds.indexOf(value as Category);
  if (facet === 'brand') return brandRank(value);
  if (facet === 'set') return setOrder().indexOf(value);
  const [kind, type] = value.split('/') as [Category, string];
  return kinds.indexOf(kind) * 100 + typeRank(kind, type);
};

// A term has to start a word: "car" finds freight cars, but not a scarf. In a description it has to
// be the whole word, so nobody finds what is only carved. Some terms have another word in the catalog.
const synonyms: Record<string, string> = {
  train: 'locomotives wagons',
  engine: 'locomotives',
  loco: 'locomotives',
  car: 'wagons',
  carriage: 'coaches',
  house: 'homes',
  shrine: 'temples',
  church: 'churches',
  shop: 'shops',
  figure: 'people',
  person: 'people',
  man: 'people',
  men: 'people',
  woman: 'people',
  women: 'people',
  children: 'child',
  traveller: 'traveler',
  marklin: 'märklin',
  maerklin: 'märklin',
};
const termsOf = (text: string) => text.toLocaleLowerCase().split(/\s+/).filter(Boolean);
const starts = (words: string, term: string) => {
  for (let at = words.indexOf(term); at >= 0; at = words.indexOf(term, at + 1)) if (!at || !/[\p{L}\p{N}]/u.test(words[at - 1])) return true;
  return false;
};
const single = (word: string) => word.replace(/s$/, '');
// While a word is being typed, its beginning is enough.
const others = (term: string) =>
  Object.entries(synonyms)
    .filter(([word]) => word === term || word === single(term) || (term.length > 2 && word.startsWith(term)))
    .flatMap(([, words]) => words.split(' '));
const hits = ({ words, about }: Pick<Entry, 'words' | 'about'>, terms: readonly string[]) =>
  terms.every(
    (term) =>
      starts(words, term) ||
      others(term).some((word) => starts(words, word)) ||
      about.split(/[^\p{L}\p{N}]+/u).some((word) => single(word) === single(term)),
  );
export const wordsMatch = (choice: Choice, text: string) => hits(entryOf(choice), termsOf(text));

const matches = (entry: Entry, filter: Filter, terms: readonly string[], except?: Facet) =>
  facets.every((facet) => facet === except || !filter[facet] || entry.values[facet] === filter[facet]) && hits(entry, terms);

export function find(entries: readonly Entry[], filter: Filter) {
  const terms = termsOf(filter.text);
  return entries.filter((e) => matches(e, filter, terms));
}
// Every value of a facet, and how many models it would show with the rest of the filter
export function options(entries: readonly Entry[], filter: Filter, facet: Facet) {
  const terms = termsOf(filter.text),
    counts = new Map<string, number>();
  // A type belongs to one kind. The other kinds count as if none was picked.
  const rest = facet === 'kind' ? { ...filter, type: '' } : filter;
  for (const e of entries) {
    const value = e.values[facet];
    if (value) counts.set(value, (counts.get(value) ?? 0) + (matches(e, rest, terms, facet) ? 1 : 0));
  }
  return [...counts]
    .map(([value, count]) => ({ value, count, label: facetLabel(facet, value) }))
    .sort((a, b) => rankIn(facet, a.value) - rankIn(facet, b.value) || a.label.localeCompare(b.label));
}

export interface Group {
  key: string;
  title: string;
  entries: Entry[];
}
// The found models under the names of their types. What fits a search by its name comes first.
export function arrange(found: readonly Entry[], text = ''): Group[] {
  const [start] = termsOf(text),
    near = (e: Entry) => (start && !starts(e.choice.name.toLocaleLowerCase(), start) ? 1 : 0);
  const sorted = [...found].sort((a, b) => near(a) - near(b)),
    groups = new Map<string, Group>();
  for (const e of sorted) {
    const { type } = e.values;
    if (!groups.has(type)) groups.set(type, { key: type, title: facetLabel('type', type), entries: [] });
    groups.get(type)!.entries.push(e);
  }
  const all = [...groups.values()].sort((a, b) => rankIn('type', a.key) - rankIn('type', b.key));
  for (const g of all) {
    const [kind, type] = g.key.split('/') as [Category, string];
    g.title = typeName(kind, type, !all.some((o) => o !== g && o.entries[0].kind === kind));
  }
  return all;
}
