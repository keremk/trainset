import { skins } from '../shared/skin.js';
import { city, drinks } from '../shared/city.js';
export const info = { kind: 'building', type: 'town', name: 'Convenience store', about: 'Open day and night, with bicycles and machines at the door', color: 0xe9e8e2, paints: [{ name: 'Stripe', color: 0x2f7d5b }] };
export default function (kit) {
  const b = kit.batch('Store'), S = skins(kit), C = city(kit), { satin, metal, matte } = kit.finish, w = 13, d = 8, f = d / 2;
  kit.wall(b, 0x8f8c85, [0, 0.08, 1], [w + 1, 0.16, d + 3], S.granite);
  b.box(0xe9e8e2, [0, 2.1, -0.1], [w, 4, d - 0.2], C.panel);
  b.box(0xffffff, [-0.8, 1.55, f - 0.05], [w - 2.2, 2.5, 0.2], C.lit);
  for (let i = 0; i <= 8; i++) b.box(0x8f9696, [-0.8 - (w - 2.2) / 2 + (i * (w - 2.2)) / 8, 1.55, f + 0.08], [0.07, 2.6, 0.06], metal);
  for (const y of [0.28, 2.4, 2.82]) b.box(0x8f9696, [-0.8, y, f + 0.08], [w - 2.2, 0.07, 0.06], metal);
  for (const [y, h, c] of [[3.92, 0.34, 0xf4f3ee], [3.62, 0.26, 0x2f7d5b], [3.36, 0.26, 0xe0813a], [3.1, 0.26, 0x2f7d5b]]) b.box(c, [0, y, f + 0.28], [w + 0.2, h, 0.5], y > 3.9 ? C.lamp : satin);
  b.box(0xf4f3ee, [0, 3.55, f + 0.56], [5.4, 0.92, 0.06], C.lamp);
  kit.sign(b, 'みやこマート', [0, 3.55, f + 0.6], [4.8, 0.7], { ink: '#1f5c43', back: 'none' });
  b.box(0x6d7070, [0, 4.15, 0], [w + 0.3, 0.12, d + 0.3], metal);
  for (const x of [-3, 0.5, 3.4]) { b.round(0xb9bbb6, [x, 4.75, -1.6], [1.5, 1.1, 1.2], 0.05, metal); b.cyl(0x4b4f50, [x, 5.32, -1.6], 0.42, 0.06, 'y', metal, 14); }
  for (const [x, c] of [[5.35, 0xc43a32], [6.1, 0x2d62a8]]) { b.round(c, [x, 1.05, f + 0.35], [0.72, 1.85, 0.7], 0.03, satin); b.box(0xffffff, [x, 1.28, f + 0.71], [0.6, 0.9, 0.02], C.vend); drinks(kit, b, [x, 1.28, f + 0.72], [0.56, 0.86]); b.box(0x1b1d1f, [x, 0.42, f + 0.71], [0.5, 0.16, 0.02], satin); }
  for (let i = 0; i < 3; i++) { b.round([0x5a7a92, 0x8a8f90, 0xb7a04a][i], [-6.0 + i * 0.5, 0.55, f + 0.55], [0.44, 0.9, 0.44], 0.04, satin); b.box(0x1b1d1f, [-6 + i * 0.5, 0.86, f + 0.78], [0.3, 0.1, 0.01], matte); }
  for (const x of [-4.2, -1.5, 1.2]) { b.cyl(0xd8b13a, [x, 0.55, f + 1.9], 0.07, 0.8, 'y', satin, 10); b.box(0xc9c7bf, [x + 1.3, 0.2, f + 2.1], [1.6, 0.13, 0.16], S.granite); }
  kit.door(b, [-3, 0.1, -f - 0.22], [0.95, 2.1], { turn: kit.PI, color: 0x8d9290 }); b.cyl(0xc9ccca, [2, 2.2, -f - 0.3], 0.09, 4, 'y', metal, 8);
}
