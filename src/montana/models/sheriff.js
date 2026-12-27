import { wood, falseFront, thing } from '../shared/western.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Sheriff and jail',
  about: 'Barred windows, wanted posters and a sheriff on the porch',
  color: 0x7c6a52,
  paints: [{ name: 'Trim', color: 0xcbbd9a }],
};

export default function (kit) {
  const b = kit.batch('Sheriff'), m = wood(kit), { matte, satin, blackIron } = kit.finish;
  const w = 8, d = 10.5, trim = 0xcbbd9a;
  const { F, front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 3.7, top: 5.6, color: 0x7c6a52, sides: 0x6f604c, trim, crown: 'flat', shop: false, side: false, rear: false, chimney: false, walk: 2.5,
    sign: 'SHERIFF', signW: 5.4, signY: 5.05, ink: '#2a1a10', back: '#d8c69c', doorColor: 0x3d3026, glazed: false, seed: 3,
  });
  for (const s of [-1, 1]) {
    kit.window(b, [s * 2.45, F + 1.65, fz], [1.25, 1.35], { panes: [2, 2], frame: trim, sill: true });
    if (s > 0) for (let i = 0; i < 6; i++) b.rod(0x2c2a28, [1.95 + i * 0.2, F + 0.98, fz + 0.12], [1.95 + i * 0.2, F + 2.32, fz + 0.12], 0.018, blackIron, 5);
    // Stone cells at the back
    kit.wall(b, 0x8a8172, [s * (w / 2 + 0.06), F + 1.4, -d * 0.24], [0.24, 2.9, d * 0.48], kit.finish.stone);
    b.box(0x15120f, [s * (w / 2 + 0.19), F + 2.1, -d * 0.24], [0.03, 0.6, 1.1], matte);
    for (let i = 0; i < 7; i++) b.rod(0x2c2a28, [s * (w / 2 + 0.22), F + 1.75, -d * 0.24 - 0.48 + i * 0.16], [s * (w / 2 + 0.22), F + 2.45, -d * 0.24 - 0.48 + i * 0.16], 0.02, blackIron, 5);
  }
  kit.wall(b, 0x8a8172, [0, F + 1.4, -d / 2 - 0.08], [w + 0.35, 2.9, 0.24], kit.finish.stone);
  // Star and posters
  for (const t of [0, 0.785]) b.box(0xc9a24e, [0, F + 3.0, fz + 0.06], [0.42, 0.42, 0.05], satin, [0, 0, t]);
  for (const [x, y, t] of [[-1.35, 1.75, 0.03], [-1.35, 1.05, -0.04], [1.32, 1.7, -0.03]]) {
    b.box(0xe2d2a6, [x, F + y, fz + 0.035], [0.46, 0.6, 0.015], matte, [0, 0, t]);
    kit.sign(b, 'WANTED', [x, F + y + 0.2, fz + 0.05], [0.4, 0.13], { ink: '#3a2415', back: 'none' });
    b.box(0x6b543c, [x, F + y - 0.04, fz + 0.046], [0.2, 0.24, 0.006], matte, [0, 0, t]);
  }
  thing.bench(b, kit, 2.6, F, front + 0.62, 1.9);
  thing.barrel(b, kit, -3.5, F, front + 0.7, 0.9);
  b.rod(0x4a3020, [-1.0, F, front + 0.7], [-1.05, F + 1.15, front + 0.36], 0.028, satin, 6);
  b.rod(0x33363a, [-1.02, F + 0.5, front + 0.55], [-1.05, F + 1.3, front + 0.32], 0.014, kit.finish.steel, 6);
  b.stamp([-1.9, F, front + 1.7], [0, 0.35, 0], 1, () => cowboy(kit, b, { star: true, coat: 0x2f2c2a, vest: 0x5b3a26, shirt: 0xe1d8c4, trousers: 0x4a453e, hat: 0x2a2420, moustache: 0x6b5a4a, hair: 0x6b5a4a, bandana: 0x23201e, left: 'belt', right: 'belt' }));
  b.stamp([2.2, F + 0.46, front + 0.72], [0, 0.1, 0], 1, () => cowboy(kit, b, { legs: 'sit', star: true, shirt: 0x7d6b4f, vest: 0x33291f, hat: 0x9a7b50, left: 'rest', right: 'hold' }));
}
