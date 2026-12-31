import { house } from '../shared/ruin.js';
export const info = {
  kind: 'building', type: 'home', name: 'House without a front', about: 'The front lies in the street, so you look into the rooms', color: 0xbfae8a,
  paints: [{ name: 'Roof', color: 0x6d3a28 }],
};
export default function (kit) {
  const b = kit.batch('Collapsed house'), f = kit.finish;
  const { S, Y } = house(kit, b, {
    w: 10.5, d: 9, floors: 3, fh: 2.9, rise: 4.2, seed: 11, glass: 0.3, color: 0xbfae8a, roof: 0x6d3a28, soot: 0.45, bare: 0.02,
    bites: [{ x: -1.2, y: 10.2, z: 6.4, r: 6.6 }, { x: 4.8, y: 12.5, z: -3, r: 3 }], heaps: [[-1, 5.3, 3.4, 1.5, 1.5]], chimney: [3.2, -1.2],
  });
  // Rooms that nobody had time to clear
  b.box(0x6e4a30, [-3.4, Y + 3.35, -2.4], [0.9, 0.5, 2], f.boards);
  b.box(0xd8d2c2, [-3.4, Y + 3.68, -2.3], [0.88, 0.2, 1.8], f.matte);
  b.box(0x5b3c28, [-1.2, Y + 3.95, -3.8], [1.1, 1.8, 0.5], f.boards);
  b.box(0x5b3c28, [2.4, Y + 3.3, -1.8], [1.3, 0.08, 0.8], f.boards, [0, 0.3, 0.1]);
  b.box(0x6e4a30, [-2.8, Y + 6.2, -3.4], [1.4, 0.9, 0.5], f.boards, [0, 0, 0.06]);
  b.rod(0x3a3633, [3.6, Y + 5.6, -4], [3.6, Y + 6.4, -2.6], 0.05, S.wood, 6);
}
