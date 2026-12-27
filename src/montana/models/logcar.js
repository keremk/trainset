import { logcar } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Log car', about: 'Flat car stacked with larch and pine', color: 0x7d6a50,
  length: 10.5, pivots: 6.4, axles: 4, axleSpan: 1.55, wheel: 0.42, cab: [0, 3.9, 0, 0],
};
export default function (kit) {
  logcar(kit);
}
