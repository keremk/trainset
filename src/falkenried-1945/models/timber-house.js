import { house } from '../shared/ruin.js';
export const info = {
  kind: 'building', type: 'home', name: 'Half-timbered house', about: 'Old timber frame with a shell hole through the roof', color: 0xd8cbaa,
  paints: [{ name: 'Roof', color: 0x84452d }],
};
export default function (kit) {
  const b = kit.batch('Timber house');
  house(kit, b, {
    w: 9.5, d: 8.6, floors: 2, fh: 2.9, rise: 5, seed: 5, timber: true, glass: 0.6, color: 0xd8cbaa, roof: 0x84452d, soot: 0.25, bare: -0.08,
    bites: [{ x: -2.2, y: 11.6, z: 2.4, r: 3.1 }], blasts: { right: [{ x: 1.6, y: 2.4, r: 0.9 }] }, chimney: [2.6, -0.6], heaps: [[-3.4, 5.4, 2, 1.2, 0.7]],
    sheets: [['front', 2, 1]],
  });
}
