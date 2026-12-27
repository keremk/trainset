import { winter, garland, present } from '../shared/winter.js';
export const info = { kind: 'wagon', type: 'service', name: 'Present tender', about: 'Tender full of presents instead of coal', color: 0xa31d1a, paints: [{ name: 'Gold', color: 0xd9a63a }], length: 6.6, axles: 2, axleSpan: 3.0, wheel: 0.46 };
export default function (kit) {
  const b = kit.batch('Present tender'), F = winter(kit), { paint, metal, blackIron, steel } = kit.finish, red = 0xa31d1a, gold = 0xd9a63a;
  b.box(0x1d1e20, [0, 0.86, 0], [5.9, 0.34, 1.9], blackIron);
  b.box(0x1f3d2c, [0, 1.1, 0], [6.0, 0.14, 2.7], paint);
  b.box(0x4a2a1c, [0, 1.5, 0], [5.5, 0.5, 2.4], kit.finish.boards);
  for (const s of [-1, 1]) {
    b.round(red, [0, 1.85, s * 1.27], [5.7, 1.4, 0.12], 0.04, paint);
    b.round(red, [s * 2.8, 1.85, 0], [0.12, 1.4, 2.6], 0.04, paint);
    b.rod(gold, [-2.85, 2.58, s * 1.29], [2.85, 2.58, s * 1.29], 0.05, metal, 8);
    b.rod(gold, [s * 2.82, 2.58, -1.29], [s * 2.82, 2.58, 1.29], 0.05, metal, 8);
    for (const y of [1.3, 2.4]) b.box(gold, [0, y, s * 1.34], [5.3, 0.03, 0.02], metal);
    for (const x of [-2.65, 2.65]) b.box(gold, [x, 1.85, s * 1.34], [0.03, 1.1, 0.02], metal);
    kit.sign(b, 'SANTA EXPRESS', [0, 1.86, s * 1.345], [4.4, 0.55], { ink: '#f0c865', back: 'none', turn: s > 0 ? 0 : kit.PI });
    garland(kit, b, F, [-2.8, 2.62, s * 1.36], [0, 2.62, s * 1.36], { sag: 0.14 });
    garland(kit, b, F, [0, 2.62, s * 1.36], [2.8, 2.62, s * 1.36], { sag: 0.14 });
    for (const z of [-0.87, 0.87]) { b.cyl(0x1d1e20, [s * 3.08, 1.05, z], 0.09, 0.32, 'x', blackIron, 10); b.cyl(0x6f7478, [s * 3.26, 1.05, z], 0.21, 0.06, 'x', steel, 18); }
  }
  const r = kit.random(3);
  for (let i = 0; i < 58; i++) {
    const lvl = i < 26 ? 0 : i < 46 ? 1 : 2, q = 1 - lvl * 0.22, s = 0.42 + r() * 0.34;
    present(kit, b, [(r() - 0.5) * 4.7 * q, 1.75 + lvl * 0.42, (r() - 0.5) * 1.75 * q], [s, s * (0.7 + r() * 0.4), s], i, r() * 3);
  }
  // A teddy bear on top
  b.ball(0x9b6a3d, [0.3, 3.2, 0], [0.3, 0.34, 0.3], kit.finish.matte);
  b.ball(0x9b6a3d, [0.38, 3.62, 0], [0.24, 0.23, 0.24], kit.finish.matte);
  b.ball(0xd9b98a, [0.58, 3.57, 0], [0.1, 0.09, 0.11], kit.finish.matte);
  for (const s of [-1, 1]) { b.ball(0x9b6a3d, [0.34, 3.8, s * 0.18], [0.09, 0.09, 0.07], kit.finish.matte); b.ball(0x9b6a3d, [0.55, 3.0, s * 0.2], [0.2, 0.12, 0.12], kit.finish.matte); b.ball(0x9b6a3d, [0.42, 3.3, s * 0.3], [0.13, 0.1, 0.1], kit.finish.matte); b.stone(0x1d1512, [0.58, 3.68, s * 0.08], [0.025, 0.03, 0.025], kit.finish.satin); }
  b.ring(0xb3261f, [0.35, 3.43, 0], 0.17, 0.05, 'y', kit.finish.satin);
}
