import { boxcar } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Wooden boxcar', about: 'Upright boards, truss rods and a roof walk', color: 0x7a3a2a,
  paints: [{ name: 'Roof', color: 0x4b3a30 }],
  length: 10.5, pivots: 6.4, axles: 4, axleSpan: 1.55, wheel: 0.42, cab: [0, 4.2, 0, 0],
};
export default function (kit) {
  boxcar(kit);
}
