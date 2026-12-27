import { cabin } from '../shared/cabin.js';
import { lightString } from '../shared/winter.js';
export const info = { kind: 'building', type: 'town', name: 'Skate hut', about: 'Skate rental and hot chocolate beside the lake', color: 0x38586f, paints: [{ name: 'Frames', color: 0xf1ece0 }] };
export default (kit) => {
  cabin(kit, {
    seed: 14, w: 7.6, d: 5.4, h: 2.6, rise: 2.8, log: 0x38586f, trim: 0xf1ece0, door: 0xb3261f, roof: 0x43474f, balcony: false, name: 'LUISTIMET',
    extra(b, F, { w, d }) {
      const { boards, chrome, satin, blackIron } = kit.finish, z = d / 2 + 2.6;
      // A rack of hire skates
      for (const x of [-3.4, -0.6]) b.box(0x7d5233, [x, 1.0, z - 0.2], [0.09, 1.7, 0.4], boards);
      for (let k = 0; k < 3; k++) {
        b.box(0x9c6b43, [-2, 0.55 + k * 0.52, z - 0.2], [2.8, 0.05, 0.4], boards);
        for (let i = 0; i < 8; i++) {
          const x = -3.2 + i * 0.34, c = [0xf3efe6, 0x24262b, 0xf3efe6, 0xb3261f][(i + k) % 4];
          b.box(0xd3d8dc, [x, 0.6 + k * 0.52, z - 0.18], [0.02, 0.05, 0.32], chrome);
          b.round(c, [x, 0.68 + k * 0.52, z - 0.15], [0.1, 0.09, 0.26], 0.03, satin);
          b.round(c, [x, 0.78 + k * 0.52, z - 0.24], [0.1, 0.2, 0.11], 0.03, satin);
        }
      }
      // Fire basket and stools
      b.cyl(0x2c2a27, [2.6, 0.55, z + 0.9], 0.36, 0.5, 'y', blackIron, 10, 0.46);
      for (let i = 0; i < 3; i++) b.rod(0x2c2a27, [2.6 + Math.cos(i * 2.1) * 0.3, 0.3, z + 0.9 + Math.sin(i * 2.1) * 0.3], [2.6 + Math.cos(i * 2.1) * 0.42, 0, z + 0.9 + Math.sin(i * 2.1) * 0.42], 0.03, blackIron, 5);
      for (let i = 0; i < 9; i++) b.stone(0xffffff, [2.6 + Math.cos(i * 2.4) * 0.2, 0.82 + (i % 4) * 0.13, z + 0.9 + Math.sin(i * 2.4) * 0.2], [0.13 - (i % 4) * 0.02, 0.2, 0.13 - (i % 4) * 0.02], i % 2 ? F.lantern : F.red, [i, i, 0]);
      for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.4; b.cyl(0x9a7048, [2.6 + Math.cos(a) * 1.35, 0.22, z + 0.9 + Math.sin(a) * 1.35], 0.24, 0.44, 'y', boards, 10); }
      lightString(kit, b, F, [-w / 2 - 0.7, 2.9, d / 2 + 1.6], [w / 2 + 0.7, 2.9, d / 2 + 1.6], { sag: 0.12, gap: 0.4, mixed: true });
    },
  });
};
