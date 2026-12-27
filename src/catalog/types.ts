// The types of models within each kind, as a shopper would look for them. A model file names its own
// type in "info". The models that are written in code are listed here.
import type { Category } from '../railway/catalog.ts';

export const types = {
  Locomotives: { steam: 'Steam', diesel: 'Diesel', electric: 'Electric', unit: 'Train sets' },
  Wagons: { coach: 'Passenger coaches', freight: 'Freight cars', unit: 'Train set cars', service: 'Tenders and service' },
  Buildings: {
    station: 'Stations',
    railway: 'Railway buildings',
    home: 'Homes',
    town: 'Shops and town',
    worship: 'Churches and temples',
    work: 'Farms and industry',
    fun: 'Sights and fun',
    wagon: 'Carts and wagons',
  },
  People: { staff: 'Railway staff', traveler: 'Travelers', local: 'Townspeople', sport: 'Winter sports', festive: 'Christmas', animal: 'Animals' },
} as const satisfies Record<Category, Record<string, string>>;

const other = 'other';
const rest = { Locomotives: 'Other engines', Wagons: 'Other cars', Buildings: 'Other buildings', People: 'Other people' } satisfies Record<Category, string>;
// Models from older layouts have no type. Where they aren't beside any that do, the kind says it all.
export const typeName = (kind: Category, type: string, alone = false) =>
  (types[kind] as Record<string, string>)[type] ?? (alone ? kind : rest[kind]);
export const typeRank = (kind: Category, type: string) => {
  const at = Object.keys(types[kind]).indexOf(type);
  return at < 0 ? 99 : at;
};
// What a file says about itself, if it's a type of its kind. An engine without one goes by its sound.
export function readType(kind: Category, type: unknown, sound?: string) {
  if (typeof type === 'string' && Object.hasOwn(types[kind], type)) return type;
  if (kind !== 'Locomotives') return other;
  return sound === 'steam' || sound === 'freight' ? 'steam' : sound === 'diesel' ? 'diesel' : 'electric';
}

// By the id of the entry in the catalog. Some figures are other poses of the same model.
export const builtInTypes: Record<string, string> = {
  engine: 'steam',
  branch: 'steam',
  shunter: 'diesel',
  electric: 'electric',
  albula: 'electric',
  re460: 'electric',
  allegra: 'unit',
  coach: 'coach',
  berninaFirst: 'coach',
  berninaSecond: 'coach',
  intercity: 'coach',
  regio: 'coach',
  allegraCentre: 'unit',
  allegraTail: 'unit',
  tank: 'freight',
  van: 'freight',
  timber: 'freight',
  station: 'station',
  alpineStation: 'station',
  shed: 'railway',
  signal: 'railway',
  tower: 'railway',
  cottage: 'home',
  house: 'home',
  chalet: 'home',
  inn: 'town',
  chapel: 'worship',
  mill: 'work',
  master: 'staff',
  porter: 'staff',
  attendant: 'staff',
  passenger: 'traveler',
  traveler: 'traveler',
  commuter: 'traveler',
  visitor: 'traveler',
  skiGuest: 'sport',
  skier: 'sport',
  cyclist: 'local',
  sheep: 'animal',
  grazingSheep: 'animal',
  lamb: 'animal',
};
