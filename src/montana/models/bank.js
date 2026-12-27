import { wood, falseFront, thing } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: "Cattlemen's Bank",
  about: 'Gray-blue clapboard, a gabled front and a clock',
  color: 0x71828a,
  paints: [{ name: 'Trim', color: 0xeae2cc }],
};

export default function (kit) {
  const b = kit.batch('Bank'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 8.8, d = 11.5, trim = 0xeae2cc;
  const { F, front, fz, Y } = falseFront(kit, b, {
    wood: m, w, d, h: 4.2, top: 6.3, color: 0x71828a, sides: 0x687679, trim, crown: 'peak', porch: 'awning', awning: 0x2f4a5a, walk: 2.6,
    sign: "CATTLEMEN'S BANK", signW: 6.9, signY: 5.55, ink: '#e9d9a4', back: '#2c3b44', doorColor: 0x4a2f1f, seed: 6, curtains: true,
  });
  // Pilasters and a clock on a bracket
  for (const x of [-w / 2 + 0.12, -1.25, 1.25, w / 2 - 0.12]) {
    b.box(trim, [x, F + 1.9, fz + 0.1], [0.3, 3.8, 0.16], satin);
    b.box(trim, [x, F + 0.2, fz + 0.12], [0.42, 0.4, 0.22], satin);
    b.box(trim, [x, F + 3.78, fz + 0.12], [0.44, 0.18, 0.24], satin);
  }
  b.rod(0x23282a, [w / 2 - 0.2, F + 4.1, fz], [w / 2 - 0.2, F + 4.1, fz + 1.1], 0.035, kit.finish.blackIron, 6);
  b.cyl(0x23282a, [w / 2 - 0.2, F + 3.55, fz + 0.95], 0.46, 0.24, 'x', satin, 24);
  for (const s of [-1, 1]) {
    b.cyl(0xf3ecd8, [w / 2 - 0.2 + s * 0.125, F + 3.55, fz + 0.95], 0.39, 0.02, 'x', satin, 24);
    b.rod(0x1a1a1a, [w / 2 - 0.2 + s * 0.14, F + 3.55, fz + 0.95], [w / 2 - 0.2 + s * 0.14, F + 3.82, fz + 0.95], 0.014, matte, 4);
    b.rod(0x1a1a1a, [w / 2 - 0.2 + s * 0.14, F + 3.55, fz + 0.95], [w / 2 - 0.2 + s * 0.14, F + 3.5, fz + 1.15], 0.018, matte, 4);
  }
  b.cyl(0xb9973f, [0, Y + 0.67, fz + 0.06], 0.2, 0.05, 'z', kit.finish.chrome, 18);
  b.stamp([-1.8, F, front + 1.7], [0, 0.8, 0], 1, () => cowboy(kit, b, { hat: 0, bowler: 0x1f1c1b, coat: 0x2b2d33, vest: 0x8a7a50, shirt: 0xeee7d8, trousers: 0x2b2d33, bandana: 0, gun: false, left: 'belt', right: 'hold', moustache: 0x2a1c14 }));
  b.stamp([-0.75, F, front + 1.9], [0, -1.1, 0], 1, () => lady(kit, b, { dress: 0x44302f, trim: 0xd9c49a, hat: 0x2b2220, plume: 0xd8c8a0, left: 'clasp', right: 'clasp', hair: 0x2f1e16 }));
  b.stamp([3.3, F, front + 1.6], [0, 0.1, 0], 1, () => cowboy(kit, b, { legs: 'cross', left: 'belt', right: 'belt', shirt: 0x6b4a34, vest: 0x2e2a26, hat: 0x5c4733, moustache: 0x3a281b }));
  b.box(0x5a3a24, [2.2, F + 0.18, front + 0.7], [0.55, 0.36, 0.2], satin);
  thing.bench(b, kit, -3.1, F, front + 0.62, 1.6);
}
