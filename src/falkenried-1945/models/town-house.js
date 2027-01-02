import { house } from '../shared/ruin.js';
export const info = {
  kind: 'building', footprint: [14.658, 13.12], type: 'home', name: 'Town house with a hit corner', about: 'Three floors, a boarded shop and white sheets at the windows', color: 0xcdb98e,
  paints: [{ name: 'Roof', color: 0x7d3f2a }, { name: 'Shutters', color: 0x4b5a48 }],
};
export default function (kit) {
  const b = kit.batch('Town house');
  house(kit, b, {
    w: 11, d: 9.5, floors: 3, fh: 3, rise: 4.4, seed: 2, glass: 0.55, shop: true, soot: 0.35,
    bites: [{ x: 5.6, y: 10.6, z: 4.2, r: 4.6 }], blasts: { left: [{ x: -1.8, y: 5.2, r: 0.95 }], back: [{ x: 2.2, y: 4.8, r: 1.2 }] },
    sheets: [['front', 1, 1], ['front', 0, 2]],
  });
}
