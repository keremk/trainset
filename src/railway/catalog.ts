// All dimensions here are visual estimates in full-size metres, never manufacturer specs.
// The asset key identifies a reusable model. A running number identifies its painted lettering.
export const drivingAxles = [-2.22, -0.49, 1.24] as const;
export const pilot = { x: 3.88, radius: 0.389 };
const steamGear = {
  length: 10,
  wheelbase: drivingAxles[2] - drivingAxles[0],
  axleCenter: drivingAxles[1],
  wheelRadius: 0.76,
  chimney: [3.23, 4.347],
  cab: [-0.639, 4.997, 1.572, 0.23],
  headlight: 4.42,
} as const;
const freightGear = { length: 9.5, wheelbase: 5.2, wheelRadius: 0.49 };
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
    description: 'Two storeys · Half-timbered facade',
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
    description: 'Two storeys · Flowered balcony and striped terrace awnings',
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
} as const;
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
export const buildingShelf: SceneryId[] = [
  'cottage',
  'shed',
  'signal',
  'tower',
  'inn',
  'chapel',
  'station',
  'house',
  'mill',
];
export const peopleShelf: SceneryId[] = ['master', 'passenger', 'porter'];
export function isScenery(id: ModelId): id is SceneryId {
  return !isVehicle(id);
}
export type Car = (typeof catalog)[VehicleId];
export const modelIds = Object.keys(catalog) as ModelId[];
export const originalTrain: VehicleId[] = ['engine', 'tank', 'van', 'coach'];
export const stock = originalTrain.map((id) => catalog[id]);
export function isVehicle(id: ModelId): id is VehicleId {
  return 'length' in catalog[id];
}
export function isEngine(id: ModelId): id is EngineId {
  return catalog[id].kind === 'Locomotives';
}
