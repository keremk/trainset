import { caboose } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'service', name: 'Red caboose', about: 'Lookout cupola, a stove and the conductor on the back platform', color: 0x9a3226,
  paints: [{ name: 'Trim', color: 0xe6dcc4 }],
  length: 9.5, pivots: 5, axles: 4, axleSpan: 1.45, wheel: 0.42, cab: [0.9, 4.2, 0, 0],
};
export default function (kit) {
  caboose(kit);
}
