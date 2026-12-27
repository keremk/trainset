import { coach } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'coach', name: 'Wooden day coach', about: 'Open platforms and a clerestory roof', color: 0x3d4b38,
  paints: [{ name: 'Trim', color: 0xd9c999 }],
  length: 13.9, pivots: 8.8, axles: 4, axleSpan: 1.7, wheel: 0.44, cab: [0, 2.6, 0, 0],
};
export default function (kit) {
  coach(kit);
}
