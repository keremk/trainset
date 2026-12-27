import { tenWheeler } from '../shared/engines.js';
export const info = {
  kind: 'locomotive', type: 'steam',
  sound: 'freight',
  name: 'Ten-wheeler No. 41',
  about: 'Passenger engine in green with a slender capped stack',
  color: 0x2f4638,
  paints: [{ name: 'Cab', color: 0x6b3a22 }, { name: 'Wheels', color: 0x8a3226 }],
  length: 11.2, pivots: 5.6, axles: 2, axleSpan: 1.7, wheel: 0.79, cab: [-3.2, 3.0, -0.9, 0], headlight: 5.2, chimney: [4.1, 4.3], number: '41', gear: false,
};
export default function (kit) {
  tenWheeler(kit, { jacket: 0x2f4638, cab: 0x6b3a22, wheels: 0x8a3226, number: '41', stack: 'cap' });
}
