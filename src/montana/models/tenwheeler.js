import { tenWheeler } from '../shared/engines.js';
export const info = {
  kind: 'locomotive', type: 'steam',
  sound: 'freight',
  name: 'Ten-wheeler No. 328',
  about: 'Freight engine of the Montana Central with a diamond stack and cowcatcher',
  color: 0x46525b,
  paints: [{ name: 'Cab', color: 0x5e2a20 }, { name: 'Wheels', color: 0x742a22 }],
  length: 11.2, pivots: 5.6, axles: 2, axleSpan: 1.7, wheel: 0.79, cab: [-3.2, 3.0, -0.9, 0], headlight: 5.2, chimney: [4.1, 4.5], number: '328', gear: false,
};
export default function (kit) {
  tenWheeler(kit);
}
