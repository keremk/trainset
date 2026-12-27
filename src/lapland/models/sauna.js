import { cabin } from '../shared/cabin.js';
export const info = { kind: 'building', type: 'fun', name: 'Hot spring sauna', about: 'Log sauna with towels, birch whisks and a terrace', color: 0x6b4a34, paints: [{ name: 'Frames', color: 0x2f7f86 }] };
export default (kit) => {
  cabin(kit, {
    seed: 12, w: 8.8, d: 5.8, h: 2.7, rise: 2.8, log: 0x6b4a34, trim: 0x2f7f86, door: 0x2f7f86, roof: 0x3a3e45, balcony: false, name: 'SAUNA',
    extra(b, F, { w, d }) {
      const { boards, matte } = kit.finish, z = d / 2 + 3.6;
      b.box(0xa27850, [0, 0.32, z], [w + 1.6, 0.3, 3.4], boards);
      for (let i = 0; i < 12; i++) b.box(0x6d4a31, [-w / 2 - 0.7 + i * ((w + 1.4) / 11), 0.12, z + 1.6], [0.14, 0.4, 0.14], boards);
      for (const x of [-3.4, -1.9]) {
        b.box(0xb98a5c, [x, 0.75, z + 0.2], [0.8, 0.08, 1.7], boards);
        b.box(0xb98a5c, [x, 1.05, z - 0.85], [0.8, 0.08, 0.8], boards, [0.75, 0, 0]);
        for (const s of [-0.32, 0.32]) for (const q of [-0.4, 0.9]) b.box(0x7d5a3c, [x + s, 0.6, z + q], [0.07, 0.3, 0.07], boards);
        b.round(x < -3 ? 0xe9e2d2 : 0x2f9aa3, [x, 0.82, z + 0.3], [0.68, 0.06, 1.2], 0.02, matte);
      }
      for (const x of [2.4, 4.2]) b.rod(0x6d4a31, [x, 0.4, z + 0.4], [x, 1.75, z + 0.4], 0.05, boards, 6);
      b.rod(0x6d4a31, [2.4, 1.7, z + 0.4], [4.2, 1.7, z + 0.4], 0.035, boards, 6);
      [0xf1ece0, 0x2f9aa3, 0xc0563c, 0xf1ece0].forEach((c, i) => b.round(c, [2.62 + i * 0.44, 1.38, z + 0.4], [0.36, 0.66, 0.09], 0.02, matte));
      b.cyl(0x8a5f3f, [0.2, 0.75, z + 0.9], 0.3, 0.55, 'y', boards, 14, 0.34);
      for (let i = 0; i < 7; i++) b.stone(0x55784a, [0.2 + Math.cos(i) * 0.14, 1.15 + (i % 3) * 0.1, z + 0.9 + Math.sin(i) * 0.14], [0.13, 0.18, 0.13], matte, [i, i, 0]);
    },
  });
};
