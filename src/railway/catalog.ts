import { describe, type Facts, type Listed } from '../catalog/info.ts';
import { models } from '../catalog/models.ts';

// All dimensions here are visual estimates in full-size meters, never manufacturer specs.
// The asset key identifies a reusable model. A running number identifies its painted lettering.
export const drivingAxles = [-2.22, -0.49, 1.24] as const;
export const pilot = { x: 3.88, radius: 0.389 };
const steamGear = {
  sound: 'steam',
  length: 10,
  wheelbase: drivingAxles[2] - drivingAxles[0],
  axleCenter: drivingAxles[1],
  wheelRadius: 0.76,
  chimney: [3.23, 4.347],
  cab: [-0.639, 4.997, 1.572, 0.23],
  headlight: 4.42,
} as const;
const freightGear = { length: 9.5, wheelbase: 5.2, wheelRadius: 0.49 };
// Shortened H0 display models, including a common wheel gauge. The three
// Allegra vehicles are independent so the train can be rearranged in Build.
const rhbGear = { wheelbase: 10.1, wheelRadius: 0.405, truckSpan: 2.14 };
export const swiss = {
  allegra: {
    kind: 'Locomotives',
    sound: 'electric',
    name: 'Allegra ABe 8/12',
    number: '3507',
    color: 0xcf1426,
    description: 'RhB · Bernina Express lead motor car · Dual voltage',
    ...rhbGear,
    length: 16.15,
    cab: [7.85, 3.48, 0, 0],
    headlight: 7.6,
  },
  berninaFirst: {
    kind: 'Wagons',
    name: 'Bernina Panorama 1',
    number: 'Api 1301',
    color: 0xce1125,
    description: 'Bernina Express · First class · Panoramic roof glazing',
    ...rhbGear,
    length: 16.8,
    wheelbase: 11.28,
  },
  berninaSecond: {
    kind: 'Wagons',
    name: 'Bernina Panorama 2',
    number: 'Bp 2504',
    color: 0xce1125,
    description: 'Bernina Express · Second class · Wide picture windows',
    ...rhbGear,
    length: 16.8,
    wheelbase: 11.28,
  },
  albula: {
    kind: 'Locomotives',
    sound: 'electric',
    name: 'RhB Ge 4/4 III',
    number: '642',
    color: 0xb61824,
    description: 'Albula line · Electric locomotive · Ribbed sides and twin cabs',
    ...rhbGear,
    length: 15.4,
    wheelbase: 9.5,
    wheelRadius: 0.49,
    cab: [7.54, 3.57, 0, 0],
    headlight: 7.2,
  },
  re460: {
    kind: 'Locomotives',
    sound: 'electric',
    name: 'SBB Re 460',
    number: '460 033-4',
    color: 0xdb1626,
    description: 'Swiss Federal Railways · InterCity locomotive · Streamlined nose',
    length: 17.65,
    wheelbase: 11.79,
    wheelRadius: 0.535,
    truckSpan: 2.78,
    cab: [8.6, 3.65, 0, 0],
    headlight: 8.29,
  },
  intercity: {
    kind: 'Wagons',
    name: 'SBB IC2000',
    number: 'B 26-94',
    color: 0xe9ebea,
    description: 'InterCity double-decker · Two decks and red vestibules',
    length: 20.25,
    wheelbase: 15.26,
    wheelRadius: 0.449,
    truckSpan: 2.35,
  },
  allegraCentre: {
    kind: 'Wagons',
    name: 'Allegra center car',
    number: '35607',
    color: 0xcf1426,
    description: 'RhB · Low-floor intermediate coach · Accessible double doors',
    ...rhbGear,
    length: 14.45,
    wheelbase: 9.35,
  },
  allegraTail: {
    kind: 'Wagons',
    name: 'Allegra driving car',
    number: '35107',
    color: 0xcf1426,
    description: 'RhB · Rear driving cab · Pair with the Allegra motor car',
    ...rhbGear,
    length: 16.15,
  },
  regio: {
    kind: 'Wagons',
    name: 'RhB Regio',
    number: 'B 2467',
    color: 0xbb1422,
    description: 'Regional passenger coach · Silver roof and divided windows',
    ...rhbGear,
    length: 16.55,
    wheelbase: 10.955,
  },
} as const;
export type SwissId = keyof typeof swiss;
export function isSwiss(id: string): id is SwissId {
  return Object.hasOwn(swiss, id);
}
export const catalog = {
  engine: {
    kind: 'Locomotives',
    name: 'Tank engine',
    color: 0x21432d,
    number: '98 307',
    description: 'Steam · Three coupled axles and a leading truck',
    ...steamGear,
  },
  shunter: {
    kind: 'Locomotives',
    sound: 'diesel',
    name: 'Shunter',
    color: 0x303436,
    number: 'V 20 18',
    description: 'Diesel · Two driven axles',
    length: 7.4,
    wheelbase: 3.24,
    wheelRadius: 0.56,
    cab: [-1.064, 3.742, 0.936, 0.128],
    headlight: 3.12,
  },
  tank: {
    kind: 'Wagons',
    name: 'Tank wagon',
    color: 0xa23d21,
    number: '24 136',
    description: 'Two-axle oil tank · Top walkway and discharge valve',
    ...freightGear,
  },
  van: {
    kind: 'Wagons',
    name: 'Goods van',
    color: 0x8c462d,
    number: 'G  4021',
    description: 'Covered freight · Timber siding and sliding doors',
    ...freightGear,
    wheelbase: 5,
  },
  coach: {
    kind: 'Wagons',
    name: 'Coach',
    color: 0x203f30,
    number: 'BCi  1127',
    description: 'Passenger · Open balconies and upholstered benches',
    length: 12,
    wheelbase: 7.5,
    wheelRadius: 0.49,
  },
  timber: {
    kind: 'Wagons',
    name: 'Timber wagon',
    color: 0x62402a,
    number: 'S 7302',
    description: 'Stake wagon · Stacked timber with tie-down chains',
    ...freightGear,
  },
  cottage: {
    kind: 'Buildings',
    name: 'Cottage',
    color: 0xe9bc83,
    description: 'Village cottage · Tiled roof, wooden shutters and stone foundation',
  },
  master: {
    kind: 'People',
    name: 'Stationmaster',
    color: 0x233d57,
    description: 'Painted figure · Checking a pocket watch',
  },
  branch: {
    kind: 'Locomotives',
    name: 'Branch engine',
    color: 0x803124,
    number: '97 014',
    description: 'Steam · Branch-line tank engine with extended side tanks',
    ...steamGear,
    chimney: [3.23, 4.55],
  },
  electric: {
    kind: 'Locomotives',
    sound: 'electric',
    name: 'Electric',
    color: 0x203d59,
    number: 'E 71 22',
    description: 'Electric · Twin pantographs and two swivelling trucks',
    length: 11.6,
    wheelbase: 6.5,
    wheelRadius: 0.554,
    truckSpan: 2.45,
    cab: [4.57, 3.8, 0, 0],
    headlight: 5.11,
  },
  station: {
    kind: 'Buildings',
    name: 'Station',
    color: 0xffedc9,
    description: 'Falkenried · Booking hall and canopy',
  },
  house: {
    kind: 'Buildings',
    name: 'Village house',
    color: 0xf0dda8,
    description: 'Two stories · Half-timbered facade',
  },
  passenger: {
    kind: 'People',
    name: 'Passenger',
    color: 0xb06831,
    description: 'Painted figure · Waiting with a leather suitcase',
  },
  porter: {
    kind: 'People',
    name: 'Porter',
    color: 0x29466a,
    description: 'Painted figure · Luggage and shoulder satchel',
  },
  shed: {
    kind: 'Buildings',
    name: 'Goods shed',
    color: 0x855033,
    description: 'Boarded freight depot · Open loading bay with a timber deck',
  },
  signal: {
    kind: 'Buildings',
    name: 'Signal box',
    color: 0x556147,
    description: 'Glazed lever room · Outside staircase and stone base',
  },
  tower: {
    kind: 'Buildings',
    name: 'Water tower',
    color: 0x855136,
    description: 'Timber-clad tank · Octagonal masonry base and filling pipe',
  },
  inn: {
    kind: 'Buildings',
    name: 'Village inn',
    color: 0xf1d6a5,
    description: 'Two stories · Flowered balcony and striped terrace awnings',
  },
  chapel: {
    kind: 'Buildings',
    name: 'Chapel',
    color: 0xf5dfb9,
    description: 'Country chapel · Arched windows, bell tower and copper spire',
  },
  mill: {
    kind: 'Buildings',
    name: 'Timber mill',
    color: 0x74452a,
    description: 'Sawmill · Sliding doors and horizontal timber cladding',
  },
  ...swiss,
  chalet: {
    kind: 'Buildings',
    name: 'Engadin chalet',
    color: 0x965132,
    description: 'Swiss Alps · Carved balconies, shutters and a snow-covered roof',
  },
  alpineStation: {
    kind: 'Buildings',
    name: 'Alpine station',
    color: 0xd8b892,
    description: 'Alp Grüm · Mountain station with a clock and timber canopy',
  },
  skiGuest: {
    kind: 'People',
    name: 'Ski passenger',
    color: 0x148484,
    description: 'At the station · Quilted jacket, knit cap, backpack and skis',
  },
  skier: {
    kind: 'People',
    name: 'Skier',
    color: 0xe54926,
    description: 'On the piste · Carving skis, poles and mirrored goggles',
  },
  cyclist: {
    kind: 'People',
    name: 'Cyclist',
    color: 0x4f6f52,
    description: 'On the lane · Steel bicycle with a satchel and fresh bread in the basket',
  },
  sheep: {
    kind: 'People',
    name: 'Sheep',
    color: 0xc7b99d,
    description: 'In the meadow · Curly fleece, and an eye on everything that passes',
  },
  grazingSheep: {
    kind: 'People',
    name: 'Grazing sheep',
    color: 0xc7b99d,
    description: 'In the meadow · Lifts its head when a train comes',
  },
  lamb: {
    kind: 'People',
    name: 'Lamb',
    color: 0xc7b99d,
    description: 'In the meadow · Keeps close to its mother',
  },
} as const;
// The models written for this app in code. The catalog also has those that come as files: see enlist().
export type ModelId = keyof typeof catalog;
export type Model = (typeof catalog)[ModelId];
export type Category = Model['kind'];
export type VehicleId = {
  [K in ModelId]: (typeof catalog)[K] extends { length: number } ? K : never;
}[ModelId];
export type EngineId = {
  [K in VehicleId]: (typeof catalog)[K]['kind'] extends 'Locomotives' ? K : never;
}[VehicleId];
export type WagonId = Exclude<VehicleId, EngineId>;
export type SceneryId = Exclude<ModelId, VehicleId>;
export const buildingModels: SceneryId[] = [
  'cottage',
  'shed',
  'signal',
  'tower',
  'inn',
  'chapel',
  'station',
  'house',
  'mill',
  'chalet',
  'alpineStation',
];
export const peopleModels: SceneryId[] = ['master', 'passenger', 'porter', 'skier', 'skiGuest', 'cyclist', 'sheep', 'grazingSheep', 'lamb'];
export function isScenery(id: ModelId): id is SceneryId {
  return !isVehicle(id);
}
export type Car = (typeof catalog)[VehicleId];
export const originalTrain: VehicleId[] = ['engine', 'tank', 'van', 'coach'];
export const stock = originalTrain.map((id) => catalog[id]);
export function isVehicle(id: ModelId): id is VehicleId {
  return 'length' in catalog[id];
}
export function isEngine(id: ModelId): id is EngineId {
  return catalog[id].kind === 'Locomotives';
}

export const modelIds = Object.keys(catalog) as ModelId[];
export const builtIn: ReadonlySet<string> = new Set(modelIds);

// Models that come as files, written with the building kit. Their shapes are built when a page needs
// them (src/catalog/bodies.ts), but every page knows from the start what there is.
export const listed = new Map<string, Listed>();
// A model that is still being made can be shown, but no list has it before the owner keeps it.
export function enlist(id: string, facts: Facts, about?: string, unfinished = false) {
  const model = describe(id.slice(id.indexOf('/') + 1), facts, about),
    known = modelIds.includes(id as ModelId);
  listed.set(id, model);
  Object.assign(catalog, { [id]: model.entry });
  if (known || unfinished) return id as ModelId;
  modelIds.push(id as ModelId);
  if (facts.kind === 'building') buildingModels.push(id as SceneryId);
  if (facts.kind === 'person') peopleModels.push(id as SceneryId);
  return id as ModelId;
}
export function delist(id: string) {
  for (const list of [modelIds, buildingModels, peopleModels] as string[][]) {
    const at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1);
  }
}
for (const [id, facts] of Object.entries(models)) enlist(id, facts);
