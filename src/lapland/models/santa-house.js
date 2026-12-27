import { cabin } from '../shared/cabin.js';
import { candyCane, present, star } from '../shared/winter.js';
export const info = { kind: 'building', type: 'home', name: "Santa's house", about: 'Log house with candy canes and a letterbox for wish lists', color: 0xa8683c, paints: [{ name: 'Frames', color: 0xb3261f }] };
export default (kit) => {
  cabin(kit, {
    seed: 9, w: 9.6, d: 7.6, h: 3.1, rise: 4.4, log: 0xa8683c, trim: 0xb3261f, door: 0xb3261f, roof: 0x7d241e, name: 'JOULUPUKKI',
    extra(b, F, { w, top, rise, gf, d }) {
      const { enamel, boards, metal, satin } = kit.finish;
      for (const x of [-w / 2 - 0.1, -w * 0.02, w * 0.42 + 0.7]) candyCane(kit, b, [x, 0.7, d / 2 + 1.75], 2.6, 0.1, x > 0 ? -1 : 1);
      star(kit, b, [0, top + rise - 0.75, gf + 0.3], 0.5, F.lights);
      // Letterbox for the wish lists
      b.box(0x5c3d29, [-w / 2 - 1.3, 0.55, d / 2 + 2.4], [0.14, 1.1, 0.14], boards);
      b.round(0xb3261f, [-w / 2 - 1.3, 1.3, d / 2 + 2.4], [0.62, 0.6, 0.45], 0.08, enamel);
      b.box(0x2a1512, [-w / 2 - 1.3, 1.42, d / 2 + 2.64], [0.42, 0.05, 0.02], satin);
      b.box(0xe9c25a, [-w / 2 - 1.3, 1.22, d / 2 + 2.64], [0.3, 0.18, 0.02], metal);
      b.ball(0xf4f7fb, [-w / 2 - 1.3, 1.62, d / 2 + 2.4], [0.34, 0.1, 0.25], F.snow);
      for (let i = 0; i < 5; i++) b.box(0xf6f1e4, [-w / 2 - 1.15 + i * 0.07, 0.03 + i * 0.012, d / 2 + 2.95 + (i % 2) * 0.12], [0.26, 0.012, 0.18], satin, [0, i, 0]);
      for (let i = 0; i < 7; i++) present(kit, b, [-w * 0.42 + i * 0.52, 0.75, d / 2 + 0.75 + (i % 2) * 0.35], [0.42, 0.34 + (i % 3) * 0.1, 0.4], i, i);
    },
  });
};
