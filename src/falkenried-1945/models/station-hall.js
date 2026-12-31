import { house, rubble } from '../shared/ruin.js';
import { sandbags } from '../shared/shapes.js';
export const info = {
  kind: 'building', type: 'station', name: 'Falkenried station', about: 'Bombed station building with a broken platform roof', color: 0xb8a37c,
  paints: [{ name: 'Roof', color: 0x5d4037 }],
};
export default function (kit) {
  const b = kit.batch('Station'), f = kit.finish, wood = 0x4a3a2b;
  const look = { color: 0xb8a37c, roof: 0x5d4037, shutters: 0x47543f, soot: 0.45, bare: -0.02 };
  const main = house(kit, b, { ...look, w: 13, d: 9, floors: 2, fh: 3.4, rise: 4.6, seed: 21, glass: 0.5, bites: [{ x: 3.4, y: 13.6, z: 1.6, r: 4.4 }], blasts: { back: [{ x: -3.2, y: 5.6, r: 1.1 }] }, chimney: [-3.6, -1] });
  const S = main.S;
  b.stamp([-11, 0, 0], 0, () => house(kit, b, { ...look, S, w: 8.6, d: 7.6, floors: 1, fh: 3.6, rise: 3, seed: 23, glass: 0.6, chimney: null, lost: 0.05 }));
  b.stamp([11, 0, 0], 0, () => house(kit, b, { ...look, S, w: 8.6, d: 7.6, floors: 1, fh: 3.6, rise: 3, seed: 25, glass: 0.2, chimney: null, bites: [{ x: 2.6, y: 5.6, z: 1.6, r: 4.8 }] }));
  // Platform roof: posts, beams, and what is left of its boards
  const r = kit.random(6);
  for (let i = 0; i < 8; i++) {
    const x = -14 + i * 4, down = i === 6;
    b.stamp([x, 0, 7.6], [0, 0, down ? 0.35 : 0], () => {
      b.box(wood, [0, 1.8, 0], [0.2, 3.6, 0.2], S.wood);
      b.rod(wood, [0, 2.7, 0], [0, 3.5, -0.9], 0.07, S.wood, 5);
      b.rod(wood, [0, 2.7, 0], [0.9, 3.5, 0], 0.07, S.wood, 5);
    });
    if (!down) b.box(wood, [x, 3.75, 6.2], [0.16, 0.22, 4], S.wood, [0.08, 0, 0]);
  }
  b.box(wood, [-4, 3.62, 7.6], [20.4, 0.24, 0.2], S.wood);
  b.box(wood, [9.4, 2.6, 7.6], [6.4, 0.24, 0.2], S.wood, [0, 0, -0.3]);
  for (let i = 0; i < 46; i++) {
    const x = -14.6 + i * 0.63;
    if (x > 7 || r() < 0.24) continue;
    b.box(0x55504a, [x, 3.93, 6.2], [0.58, 0.07, 4.2], S.tiles, [0.08, (r() - 0.5) * 0.04, 0]);
  }
  for (const [z, turn] of [[8.35, 0]]) kit.sign(b, 'FALKENRIED', [-3, 3.1, z - 0.6], [5, 0.8], { ink: '#f0ead8', back: '#26313a', turn, both: true });
  kit.sign(b, 'FALKENRIED', [0, 7.6, 4.72], [4.6, 0.7], { ink: '#2b2622', back: '#b7ad97' });
  // Clock, benches, a luggage cart left behind
  b.cyl(0x23292c, [3.4, 3.1, 7.5], 0.45, 0.16, 'z', f.satin, 22);
  b.cyl(0xd8d3c4, [3.4, 3.1, 7.5], 0.39, 0.19, 'z', f.satin, 22);
  b.box(0x222222, [3.4, 3.22, 7.61], [0.04, 0.26, 0.02], f.matte); b.box(0x222222, [3.48, 3.06, 7.61], [0.2, 0.04, 0.02], f.matte);
  for (const x of [-11, -6.8]) { b.box(0x5c4632, [x, 0.5, 5.3], [2, 0.08, 0.5], f.boards); b.box(0x5c4632, [x, 0.85, 5.06], [2, 0.42, 0.07], f.boards); for (const s of [-0.8, 0.8]) b.box(0x2a2927, [x + s, 0.25, 5.3], [0.08, 0.5, 0.45], f.blackIron); }
  b.box(0x5f4a34, [-1.6, 0.6, 8.7], [2.2, 0.1, 1], f.boards, [0, 0.3, 0]);
  for (const [x, y, z, c] of [[-2, 0.9, 8.7, 0x5b3b27], [-1.2, 0.86, 8.5, 0x3f4a42], [-1.7, 1.3, 8.6, 0x6b5535]]) b.round(c, [x, y, z], [0.7, 0.45, 0.4], 0.05, f.satin, [0, 0.5, 0]);
  for (const x of [-2.4, -0.8]) for (const z of [8.3, 9.1]) b.cyl(0x2c2a27, [x, 0.28, z], 0.28, 0.08, 'z', f.matte, 14);
  sandbags(kit, b, [[4.4, 8.4], [7, 8.6], [8.2, 7.6]], 4, 4);
  rubble(kit, b, S, 12.4, 4.6, 3.6, 2.6, 1.5, 7, 0, 90);
  rubble(kit, b, S, 2.6, -5.6, 2.4, 1.2, 0.8, 9, 0, 40);
}
