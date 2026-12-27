import { stockcar } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Slatted cattle car', about: 'Montana beef on the way to Chicago', color: 0x86553a,
  paints: [{ name: 'Name board', color: 0xe4d9bf }],
  length: 10.5, pivots: 6.4, axles: 4, axleSpan: 1.55, wheel: 0.42, cab: [0, 4.2, 0, 0],
};
export default function (kit) {
  stockcar(kit);
}
