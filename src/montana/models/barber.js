import { wood, falseFront, thing } from '../shared/western.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Barber and bath house',
  about: 'Hot baths 25 cents, with a striped pole and a steaming tub out back',
  color: 0x5f7a70,
  paints: [{ name: 'Trim', color: 0xe6dcc4 }],
};

export default function (kit) {
  const b = kit.batch('Barber'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 6.8, d = 10;
  const { F, front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 3.7, top: 5.9, color: 0x5f7a70, sides: 0x6f6a58, trim: 0xe6dcc4, crown: 'arch', walk: 2.4,
    sign: 'BARBER · BATHS', signW: 5.4, signY: 5.2, ink: '#7a2a22', back: '#efe5c9', seed: 2, chimney: false, doorColor: 0x7a2a22,
  });
  b.cyl(0xf1ead8, [1.05, F + 1.65, fz + 0.28], 0.1, 1.2, 'y', satin, 12);
  b.move({ does: 'turn', at: [1.05, F, fz + 0.28], axis: 'y', seconds: 3.6 }, () => {
    for (let i = 0; i < 8; i++) b.box(i % 2 ? 0xa8322c : 0x2f4c78, [1.05, F + 1.15 + i * 0.145, fz + 0.28], [0.155, 0.045, 0.155], satin, [0.35, i * 0.4, 0.3]);
  });
  for (const y of [1.0, 2.3]) b.ball(0xc9a24e, [1.05, F + y, fz + 0.28], [0.12, 0.09, 0.12], satin);
  // Rain barrel and a tub at the back
  thing.barrel(b, kit, w / 2 + 0.45, 0, -2, 1.15);
  b.cyl(0x7a5c3d, [-0.6, 0.38, -d / 2 - 1.4], 0.75, 0.76, 'y', kit.finish.boards, 18, 0.85);
  b.cyl(0xc8d3cf, [-0.6, 0.72, -d / 2 - 1.4], 0.78, 0.04, 'y', satin, 18);
  thing.bench(b, kit, -2.1, F, front + 0.62, 1.8);
  b.stamp([-2.4, F + 0.46, front + 0.72], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', hat: 0x7a5b3a, shirt: 0xa39a7c, left: 'rest', right: 'rest', beard: 0x5a3a22 }));
  b.stamp([-1.75, F + 0.46, front + 0.72], [0, 0.2, 0], 1, () => cowboy(kit, b, { legs: 'sit', hat: 0x4a3a2c, shirt: 0x6f4a3a, left: 'hold', right: 'rest', moustache: 0x8a8178, hair: 0x8a8178 }));
  b.stamp([0.3, F, front + 1.3], [0, 0.2, 0], 1, () => cowboy(kit, b, { hat: 0, shirt: 0xf1ece0, vest: 0, apron: 0xf4f0e6, gun: false, bandana: 0, moustache: 0x2a1b12, left: 'hip', right: 'hip', trousers: 0x33302e }));
}
