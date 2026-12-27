import { roof, tiles } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { bracket, renji, railing, steps, lantern } from '../shared/temple.js';
export const info = { kind: 'building', type: 'worship', name: 'Temple gate', about: 'Two-story vermilion gate with a tiled hip-and-gable roof', color: ink.red, paints: [{ name: 'Roof tiles', colors: tiles(ink.tile) }, { name: 'Walls', color: ink.plaster }] };
export default function (kit) {
  const b = kit.batch('Gate'), S = skins(kit), red = ink.red, w = 9, d = 4.6, h1 = 4.1, h2 = 2.3;
  kit.wall(b, ink.stone, [0, 0.2, 0], [w + 2, 0.4, d + 2.2], S.granite);
  for (const s of [-1, 1]) b.stamp([0, 0, 0], [0, s > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => steps(kit, b, [0, 0, d / 2 + 1.55], 3.6, 0.42, 2, 0.32));
  const xs = [-w / 2, -1.65, 1.65, w / 2];
  for (const x of xs) for (const z of [-d / 2, 0, d / 2]) { b.cyl(red, [x, 0.4 + h1 / 2, z], 0.23, h1, 'y', S.lacquer, 14); b.cyl(0x8a8272, [x, 0.46, z], 0.36, 0.14, 'y', S.granite, 12); }
  // Side bays hold the guardian figures behind bars
  for (const s of [-1, 1]) {
    const x = s * 3.08;
    b.box(ink.plaster, [x, 0.4 + h1 / 2, 0], [2.4, h1 - 0.3, 0.12], S.clay);
    for (const z of [-1, 1]) {
      b.stamp([x, 0, (z * d) / 2], [0, z > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => {
        for (let i = -5; i <= 5; i++) b.box(red, [i * 0.22, 2.0, -0.05], [0.07, 2.3, 0.07], S.lacquer);
        for (const y of [0.9, 1.9, 3.15]) b.box(red, [0, y, 0], [2.5, 0.16, 0.14], S.lacquer);
        b.box(0x6d2a1e, [0, 0.66, -0.02], [2.4, 0.4, 0.08], S.lacquer);
      });
      // Nio
      const c = z > 0 ? 0x7d4a32 : 0x4f6152, k = (z * d) / 4;
      b.stone(0x6d6a60, [x, 0.7, k], [0.6, 0.35, 0.5], S.granite);
      b.ball(c, [x, 1.75, k], [0.42, 0.75, 0.34], S.wood); b.ball(c, [x, 2.72, k], [0.24, 0.28, 0.24], S.wood);
      b.rod(c, [x - 0.3, 2.3, k], [x - 0.75, 2.75, k + 0.1], 0.11, S.wood, 6); b.rod(c, [x + 0.3, 2.2, k], [x + 0.66, 1.7, k + 0.25 * z], 0.11, S.wood, 6);
    }
  }
  for (const z of [-d / 2, 0, d / 2]) { b.box(red, [0, h1 - 0.15, z], [w + 0.5, 0.3, 0.24], S.lacquer); b.box(red, [0, h1 + 0.28, z], [w + 1, 0.2, 0.3], S.lacquer); }
  for (const x of xs) b.box(red, [x, h1 - 0.15, 0], [0.22, 0.28, d + 0.6], S.lacquer);
  for (const z of [-1, 1]) b.stamp([0, h1 + 0.35, 0], [0, z > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => { for (const x of [...xs, 0]) bracket(kit, b, x, 0, d / 2, red, 0.85); });
  // Upper storey with a gallery
  const y = h1 + 1.0, W = w + 0.2, D = d + 0.1;
  b.box(0x7a3a28, [0, y, 0], [W + 2.2, 0.14, D + 2.2], S.wood);
  b.box(red, [0, y - 0.14, 0], [W + 2, 0.16, D + 2], S.lacquer);
  const e = [W / 2 + 1, D / 2 + 1];
  railing(kit, b, [[-e[0], y + 0.07, e[1]], [e[0], y + 0.07, e[1]], [e[0], y + 0.07, -e[1]], [-e[0], y + 0.07, -e[1]], [-e[0], y + 0.07, e[1]]], 0.8, red, { step: 1.2 });
  b.box(ink.plaster, [0, y + h2 / 2, 0], [W - 0.5, h2, D - 0.5], S.clay);
  for (const z of [-1, 1]) b.stamp([0, y, 0], [0, z > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => {
    const f = D / 2 - 0.25;
    for (const x of [-W / 2 + 0.25, -1.6, 1.6, W / 2 - 0.25]) b.cyl(red, [x, h2 / 2, f], 0.17, h2, 'y', S.lacquer, 12);
    for (const t of [0.12, h2 * 0.5, h2 - 0.1]) b.box(red, [0, t, f], [W - 0.3, 0.16, 0.2], S.lacquer);
    for (const x of [-3, 3]) renji(kit, b, [x, h2 * 0.74, f + 0.02], [1.5, 0.6], red);
    b.box(0x8f3021, [0, h2 * 0.5, f + 0.03], [1.8, h2 - 0.3, 0.08], S.lacquer);
    for (const x of [-W / 2 + 0.25, -1.6, 0, 1.6, W / 2 - 0.25]) bracket(kit, b, x, h2 - 0.05, f + 0.1, red, 0.8);
  });
  for (const s of [-1, 1]) b.stamp([0, y, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { const f = W / 2 - 0.25; for (const t of [0.12, h2 * 0.5, h2 - 0.1]) b.box(red, [0, t, f], [D - 0.3, 0.16, 0.2], S.lacquer); renji(kit, b, [0, h2 * 0.74, f + 0.02], [1.7, 0.6], red); for (const x of [-1.2, 1.2]) bracket(kit, b, x, h2 - 0.05, f + 0.1, red, 0.8); });
  b.stamp([0, y + h2 + 0.4, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: W, d: D, over: 2.1, rise: 3.7, gable: 0.42, lift: 0.75, rafters: 0.34, under: 0x8f3021, trim: red, ridge: 0.5, tail: 0.5, bend: 0.52 }));
  // Name board and two big lanterns
  b.box(0x1d2b3f, [0, h1 + 0.95, d / 2 + 1.2], [1.0, 1.35, 0.1], S.wood, [0.16, 0, 0]);
  for (const s of [-1, 1]) b.box(0xb8923e, [s * 0.52, h1 + 0.95, d / 2 + 1.22], [0.09, 1.45, 0.12], S.gold, [0.16, 0, 0]);
  kit.sign(b, '東', [0, h1 + 1.26, d / 2 + 1.33], [0.6, 0.55], { ink: '#e6c76a', back: 'none' });
  kit.sign(b, '山', [0, h1 + 0.72, d / 2 + 1.27], [0.6, 0.55], { ink: '#e6c76a', back: 'none' });
  for (const s of [-1, 1]) lantern(kit, b, s * 1.02, h1 - 0.35, d / 2, 0.42, 1.25, { text: '奉' });
}
