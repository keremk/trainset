import { house, flames } from '../shared/ruin.js';
export const info = { kind: 'building', footprint: [13.794, 14.128], type: 'home', name: 'Burnt-out house', about: 'Only walls and charred beams are left, and it still burns', color: 0xb7a98c };
export default function (kit) {
  const b = kit.batch('Burnt house');
  house(kit, b, {
    w: 11, d: 10, floors: 3, fh: 3, rise: 4, seed: 7, glass: 0, gut: 0.52, soot: 1, color: 0xb7a98c, roof: 0x4a3a33, shutters: 0x2c2a26, bare: 0.03,
    bites: [{ x: -5, y: 8.4, z: 5, r: 4.4 }], blasts: { right: [{ x: 1, y: 4.2, r: 1.1 }] }, chimney: [2.2, -1.2],
  });
  flames(kit, b, [1.6, 1.6, 0.6], 1.7, 3);
  flames(kit, b, [-1.8, 1.7, -1.6], 1.2, 5);
  kit.sparks([1.4, 3, 0.4], { height: 9, amount: 26 });
  kit.smoke([0.8, 6, 0], { size: 2.6, height: 30, drift: 13, seconds: 13, puffs: 46, color: 0x1f1d1c });
}
