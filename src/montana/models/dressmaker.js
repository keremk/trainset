import { wood, falseFront, thing } from '../shared/western.js';
import { lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Dressmaker and millinery',
  about: 'Gowns and hats straight from the Chicago catalogue',
  color: 0xa9796a,
  paints: [{ name: 'Trim', color: 0xf0e6d0 }],
};

export default function (kit) {
  const b = kit.batch('Dressmaker'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 7.6, d = 10.5;
  const { F, front, fz } = falseFront(kit, b, {
    wood: m, w, d, h: 6.6, top: 7.9, color: 0xa9796a, sides: 0x94816a, trim: 0xf0e6d0, crown: 'step', walk: 2.5, storeys: 2, upper: 3, porch: 'awning', awning: 0x8a4a4e, curtains: true,
    sign: 'MISS ADA · GOWNS & HATS', signW: 6.6, signY: 7.45, ink: '#5a2430', back: '#f0e3cb', seed: 9, doorColor: 0x5a2f33,
  });
  // Two dress forms and hats on stands in the open
  for (const [x, c, t] of [[-2.6, 0x35566b, 0xeadfc6], [-1.75, 0x8f3550, 0xf2e6d2]]) {
    b.rod(0x3b2719, [x, F, front + 0.72], [x, F + 1.1, front + 0.72], 0.022, satin, 5);
    b.add(kit.loft([[0.1, 0.36], [0.6, 0.24], [1.0, 0.115], [1.22, 0.165], [1.38, 0.13], [1.44, 0.05]].map(([y, r]) => Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * kit.TAU; return [Math.cos(a) * r, y, Math.sin(a) * r * 0.9];
    })), 0xffffff), c, [x, F, front + 0.72], [1, 1, 1], satin);
    b.cyl(t, [x, F + 1.02, front + 0.72], 0.125, 0.05, 'y', satin, 12);
    b.cyl(t, [x, F + 0.16, front + 0.72], 0.37, 0.08, 'y', matte, 14, 0.35);
  }
  for (const [x, c] of [[1.55, 0xd9c08a], [2.05, 0x6d3f55], [2.55, 0x45605a], [3.05, 0xe5d9bf]]) {
    b.rod(0x3b2719, [x, F, front + 0.62], [x, F + 1.15, front + 0.62], 0.016, satin, 5);
    b.cyl(c, [x, F + 1.17, front + 0.62], 0.2, 0.014, 'y', matte, 16);
    b.cyl(c, [x, F + 1.22, front + 0.62], 0.1, 0.09, 'y', matte, 12);
    b.stone(0xf0e6d0, [x + 0.07, F + 1.25, front + 0.58], [0.05, 0.05, 0.03], matte);
  }
  b.stamp([0.1, F, front + 1.15], [0, 0.2, 0], 1, () => lady(kit, b, { dress: 0x5c5470, trim: 0xefe5cf, hair: 0x3a2418, left: 'clasp', right: 'down' }));
  b.stamp([-0.9, F, front + 1.8], [0, 2.4, 0], 1, () => lady(kit, b, { dress: 0xc49a5a, trim: 0x6b3a2a, hat: 0x7a4a30, plume: 0xf3ead6, left: 'hip', right: 'clasp', hair: 0x6b3a1c }));
  thing.crate(b, kit, 3.3, F, front + 1.5, 0.6, 0.4, 0.4, 0.4);
}
