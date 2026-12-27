import { wood, falseFront, thing } from '../shared/western.js';
import { cowboy, lady, child } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'General store',
  about: 'Flour, nails, seed and calico, with half the stock out on the walk',
  color: 0x9a8f6b,
  paints: [{ name: 'Trim', color: 0x5c3324 }],
};

export default function (kit) {
  const b = kit.batch('General store'), m = wood(kit), { matte, satin, boards } = kit.finish;
  const w = 11, d = 12.5;
  const { F, front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 4.1, top: 6.9, color: 0x9a8f6b, sides: 0x7d7055, trim: 0x5c3324, crown: 'flat', walk: 2.8,
    sign: 'GENERAL STORE', signW: 8.4, signY: 6.15, ink: '#f2e4bd', back: '#5c3324', seed: 8, tinRoof: true,
  });
  kit.sign(b, 'J. HARLAN & SONS · DRY GOODS · HARDWARE · FEED', [0, 5.25, fz + 0.03], [8.2, 0.42], { ink: '#4a2a1c', back: 'none' });
  // Stock on the walk
  thing.barrel(b, kit, -4.9, F, front + 0.8);
  thing.barrel(b, kit, -4.25, F, front + 0.72, 0.95);
  thing.barrel(b, kit, -4.6, F, front + 1.4, 0.9, 0x6d4d2e);
  b.cyl(0xb23a2b, [-4.6, F + 0.8, front + 1.4], 0.22, 0.06, 'y', matte, 12);
  for (let i = 0; i < 9; i++) b.stone([0xb23a2b, 0xc2502f, 0x9fa23f][i % 3], [-4.6 + 0.16 * Math.cos(i * 2.4), F + 0.86, front + 1.4 + 0.16 * Math.sin(i * 2.4)], [0.055, 0.05, 0.055], matte);
  for (const [i, x] of [-3.3, -2.75, -2.2].entries()) {
    thing.sack(b, kit, x, F, front + 0.6, i * 0.2);
    thing.sack(b, kit, x + 0.2, F + 0.24, front + 0.62, -0.1);
  }
  thing.sack(b, kit, -2.75, F + 0.48, front + 0.6, 0.3, 0xc7b48c);
  for (const [x, y, c] of [[2.3, 0, 0x9a7a4e], [3.05, 0, 0x8a6a42], [2.6, 0.5, 0xa88758], [4.9, 0, 0x9a7a4e]]) thing.crate(b, kit, x, F + y, front + 0.6, 0.7, 0.5, 0.5, x * 0.3, c);
  // Brooms, spades and washtubs
  for (let i = 0; i < 5; i++) {
    b.rod(0xa98a5c, [3.7 + i * 0.13, F + 0.05, front + 0.75], [3.75 + i * 0.14, F + 1.55, front + 0.34], 0.016, matte, 5);
    if (i % 2) b.box(0xc3a25a, [3.7 + i * 0.13, F + 0.2, front + 0.72], [0.12, 0.36, 0.07], matte, [-0.26, 0, 0]);
    else b.box(0x55585a, [3.7 + i * 0.13, F + 0.17, front + 0.73], [0.17, 0.3, 0.02], kit.finish.steel, [-0.26, 0, 0]);
  }
  for (const [x, y] of [[-1.35, 2.25], [1.3, 2.1]]) b.cyl(0x9aa0a0, [x, F + y, front + 0.42], 0.3, 0.2, 'z', kit.finish.steel, 18, 0.36);
  for (const x of [-3.6, -3.1, 3.2]) b.ring(0xb99a68, [x, F + 2.3, front + 1.5], 0.17, 0.05, 'z', matte);
  thing.wheel(b, kit, [5.15, F + 0.6, front + 1.0], 0.6, 'x', 0x7b3b26);
  thing.bench(b, kit, 1.35 + 0.35, F, front + 0.62, 1.1);
  // A shelf of cloth in the window
  for (let i = 0; i < 6; i++) b.cyl([0x8c2f39, 0x31506e, 0xb8862f, 0x4c6b4a, 0xc9b28a, 0x6d3f55][i], [-4.4 + i * 0.36, F + 0.98, fz + 0.08], 0.09, 0.5, 'y', matte, 8);
  // People
  b.stamp([-1.1, F, front + 1.55], [0, 0.4, 0], 1, () => cowboy(kit, b, { hat: 0, bowler: 0, apron: 0xd8cfb8, vest: 0x3c342c, shirt: 0xe2dac8, gun: false, bandana: 0, beard: 0x8a8178, hair: 0x8a8178, left: 'hip', right: 'stand' }));
  b.stamp([0.2, F, front + 1.95], [0, -1.9, 0], 1, () => lady(kit, b, { dress: 0x5a7391, trim: 0xf0e8d6, bonnet: 0xefe7d2, apron: 0xf0e8d6, left: 'basket', right: 'down', hair: 0x6e4527 }));
  b.stamp([0.95, F, front + 2.2], [0, -1.2, 0], 1, () => child(kit, b, { girl: true, color: 0xb0605a, hair: 0xb98a4a }));
}
