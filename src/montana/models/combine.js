import { coach } from '../shared/cars.js';
export const info = {
  kind: 'wagon', type: 'coach', name: 'Baggage and mail coach', about: 'Half baggage room, half smoking car', color: 0x3d4b38,
  paints: [{ name: 'Trim', color: 0xd9c999 }],
  length: 13.9, pivots: 8.8, axles: 4, axleSpan: 1.7, wheel: 0.44, cab: [0, 2.6, 0, 0],
};
export default function (kit) {
  coach(kit, { baggage: true, title: 'U.S. MAIL' });
}
