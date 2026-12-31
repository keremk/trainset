// What to buy for a track, and what it costs. Märklin sells most C Track in packs, so the
// pieces on the table and the pieces in the basket differ.
import { countPieces, type Track } from './network.ts';
import { curves, straights, turntable } from './parts.ts';

// Manufacturer's list prices in Germany, with VAT. Shops may charge less.
export const priced = { date: '2026-12-22', source: 'maerklin.de', currency: 'EUR' };
export const productPage = (article: number) =>
  'https://www.maerklin.de/de/produkte/details/article/' + article;

interface Offer {
  article: number;
  // Pieces in the smallest unit that can be ordered
  pieces: number;
  // For that whole unit
  price: number;
}
const pack = (article: number, pieces: number, each: number): Offer => ({
  article,
  pieces,
  price: Math.round(pieces * each * 100) / 100,
});
const tens: Record<number, number> = {
  24064: 5.19,
  24071: 5.19,
  24077: 4.09,
  24094: 4.09,
  24172: 3.69,
  24188: 3.69,
  24229: 5.69,
  24236: 5.69,
  24360: 6.99,
};
const sixes: Record<number, number> = {
  24107: 4.29,
  24115: 4.49,
  24130: 4.09,
  24206: 4.29,
  24207: 4.29,
  24215: 4.29,
  24224: 5.29,
  24230: 5.29,
  24315: 5.59,
  24330: 5.99,
  24430: 6.69,
  24530: 7.29,
  24912: 7.19,
};
const singles: Record<number, number> = {
  24611: 26.99,
  24612: 26.99,
  24671: 28.99,
  24672: 28.99,
  24711: 44.99,
  24712: 44.99,
  24977: 8.99,
  // Read on 2026-12-31
  [turntable.sku]: 549,
};
// Tracks for more connections of a turntable
const threes: Record<number, number> = { [turntable.connection]: 44.99 / 3 };
// The same pieces in small packs
const small: Record<number, Offer> = {
  24130: { article: 20130, pieces: 3, price: 11.99 },
  24172: { article: 20172, pieces: 4, price: 14.39 },
  24188: { article: 20188, pieces: 4, price: 14.39 },
  24224: { article: 20224, pieces: 1, price: 5.19 },
  24230: { article: 20230, pieces: 3, price: 15.49 },
  24330: { article: 20330, pieces: 3, price: 17.99 },
  24360: { article: 20360, pieces: 2, price: 13.99 },
};
const offers = (sku: number): Offer[] => {
  const list: Offer[] = [];
  if (tens[sku]) list.push(pack(sku, 10, tens[sku]));
  if (sixes[sku]) list.push(pack(sku, 6, sixes[sku]));
  if (threes[sku]) list.push(pack(sku, 3, threes[sku]));
  if (singles[sku]) list.push(pack(sku, 1, singles[sku]));
  if (small[sku]) list.push(small[sku]);
  return list;
};
// One way to power and drive a digital layout, for 230 volts. Each page names the next part.
export const control = [
  { article: 60657, name: 'Mobile Station', price: 125, note: 'Hand controller for trains and turnouts' },
  { article: 60116, name: 'Digital connector box', price: 68.99, note: 'Joins the controller and the power supply to the track' },
  { article: 66360, name: 'Power supply, 36 VA', price: 69.99, note: 'For 230 volts' },
] as const;
export const priceOf = (sku: number) => tens[sku] ?? sixes[sku] ?? threes[sku] ?? singles[sku];

const names: Record<number, string> = {
  24611: 'Turnout, left',
  24612: 'Turnout, right',
  24671: 'Curved turnout, left',
  24672: 'Curved turnout, right',
  24711: 'Wide turnout, left',
  24712: 'Wide turnout, right',
  24977: 'Track end with buffer stop',
  [turntable.sku]: 'Turntable with digital drive',
  [turntable.connection]: 'Turntable track, ' + straights[turntable.connection] + ' mm',
  74491: 'Electric turnout motor',
  74462: 'Digital turnout decoder',
};
export function pieceName(sku: number) {
  if (names[sku]) return names[sku];
  if (straights[sku]) return `Straight, ${straights[sku]} mm`;
  if (curves[sku]) return `Curve, ${curves[sku][0]} mm radius, ${curves[sku][1]}°`;
  return 'Track piece ' + sku;
}

export interface Item {
  sku: number;
  name: string;
  need: number;
  buy: { article: number; packs: number; pieces: number; price: number }[];
  cost: number;
  spare: number;
  // Pieces that come in the box of a turntable
  included?: number;
}
// The cheapest mix of packs for one piece
export function basket(sku: number, need: number): Item {
  const list = offers(sku);
  if (!list.length || need <= 0) return { sku, name: pieceName(sku), need, buy: [], cost: 0, spare: 0 };
  const [big, little] = [...list].sort((a, b) => b.pieces - a.pieces);
  let best: { cost: number; pieces: number; a: number; b: number } | undefined;
  for (let a = 0; a <= Math.ceil(need / big.pieces); a++) {
    const rest = Math.max(0, need - a * big.pieces);
    if (rest && !little) continue;
    const b = rest ? Math.ceil(rest / little.pieces) : 0;
    const cost = a * big.price + b * (little?.price ?? 0),
      pieces = a * big.pieces + b * (little?.pieces ?? 0);
    // At the same price take the bigger packs.
    if (!best || cost < best.cost - 0.004 || (cost < best.cost + 0.004 && pieces > best.pieces))
      best = { cost, pieces, a, b };
  }
  const { a, b, cost, pieces } = best!;
  const buy = [
    { ...big, packs: a },
    ...(little ? [{ ...little, packs: b }] : []),
  ].filter((o) => o.packs);
  return { sku, name: pieceName(sku), need, buy, cost: Math.round(cost * 100) / 100, spare: pieces - need };
}

export interface Shopping {
  items: Item[];
  pieces: number;
  // The pieces on the table alone, and the packs they come in
  exact: number;
  cost: number;
  // To work the turnouts from a controller
  motors: Item;
  decoders: Item;
}
const group = (sku: number) => (sku === turntable.sku || sku === turntable.connection ? 4 : straights[sku] && sku !== 24977 ? 0 : curves[sku] ? 1 : sku === 24977 ? 3 : 2);
export function shopping({ runs, turntables }: Pick<Track, 'runs' | 'turntables'>): Shopping {
  const { counts, total } = countPieces(runs),
    boxed = turntables.length * turntable.included;
  if (turntables.length) counts[turntable.sku] = turntables.length;
  const items = Object.entries(counts)
    .map(([sku, n]): Item => {
      if (+sku !== turntable.connection) return basket(+sku, n);
      const included = Math.min(n, boxed);
      return { ...basket(+sku, n - included), need: n, included };
    })
    .sort((a, b) => group(a.sku) - group(b.sku) || a.sku - b.sku);
  const sum = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) * 100) / 100;
  const turnouts = items.filter((i) => group(i.sku) === 2).reduce((n, i) => n + i.need, 0);
  const extra = (sku: number, each: number, pieces: number): Item => {
    const packs = Math.ceil(turnouts / pieces),
      price = Math.round(each * pieces * 100) / 100;
    return {
      sku,
      name: names[sku],
      need: turnouts,
      buy: packs ? [{ article: sku, packs, pieces, price }] : [],
      cost: sum([packs * price]),
      spare: packs * pieces - turnouts,
    };
  };
  return {
    items,
    pieces: total + turntables.length,
    exact: sum(items.map((i) => (i.need - (i.included ?? 0)) * priceOf(i.sku))),
    cost: sum(items.map((i) => i.cost)),
    motors: extra(74491, 26.99, 5),
    decoders: extra(74462, 44.99, 1),
  };
}
