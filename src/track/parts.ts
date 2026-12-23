// Märklin C Track. Geometry in millimetres and degrees, as printed in the manufacturer's
// track book. A list price is per piece in euros and belongs to the date in "catalog".
export const straights: Record<number, number> = {
  24064: 64.3,
  24071: 70.8,
  24077: 77.5,
  24094: 94.2,
  24172: 171.7,
  24188: 188.3,
  24229: 229.3,
  24236: 236.1,
  24360: 360,
  24977: 77.5,
};
export const curves: Record<number, readonly [radius: number, degrees: number]> = {
  24107: [360, 7.5],
  24115: [360, 15],
  24130: [360, 30],
  24206: [437.5, 5.7],
  24207: [437.5, 7.5],
  24215: [437.5, 15],
  24224: [437.5, 24.3],
  24230: [437.5, 30],
  24315: [515, 15],
  24330: [515, 30],
  24430: [579.3, 30],
  24530: [643.6, 30],
  24912: [1114.6, 12.1],
};
// Seen from the points. Each path is a list of straight lengths and [radius, degrees] arcs.
export type Leg = number | readonly [radius: number, degrees: number];
export const turnouts: Record<number, { through: readonly Leg[]; branch: readonly Leg[] }> = {
  24611: { through: [188.3], branch: [[437.5, -24.3]] },
  24612: { through: [188.3], branch: [[437.5, 24.3]] },
  24671: { through: [77.5, [360, -30]], branch: [[360, -30]] },
  24672: { through: [77.5, [360, 30]], branch: [[360, 30]] },
  24711: { through: [236.1], branch: [[1114.6, -12.1]] },
  24712: { through: [236.1], branch: [[1114.6, 12.1]] },
};
