import { roof } from './roof.js';
import { skins, ink } from './skin.js';
import { shoji, lattice, railing, lantern } from './temple.js';
import { blind, noren, pots } from './machiya.js';
// Open timber terrace on posts, y is the floor, facing +z
export function terrace(kit, b, w, d, drop) {
  const S = skins(kit), wood = 0x6d5138;
  b.box(0x8a6c4c, [0, -0.05, 0], [w, 0.1, d], S.planks);
  for (let i = 0; i <= Math.round(d / 0.24); i++) b.box(0x5d4631, [0, 0.004, -d / 2 + i * 0.24], [w, 0.012, 0.02], S.wood);
  for (const z of [-0.42, 0, 0.42]) b.box(wood, [0, -0.2, z * d], [w, 0.2, 0.18], S.wood);
  const n = Math.round(w / 2.2);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.15 + (i * (w - 0.3)) / n; b.box(wood, [x, -0.32, 0], [0.16, 0.16, d], S.wood); for (const z of [-0.42, 0.44]) { b.cyl(wood, [x, -drop / 2, z * d], 0.11, drop, 'y', S.wood, 8); b.stone(0x837d71, [x, -drop + 0.05, z * d], [0.25, 0.16, 0.25], S.granite); } }
  for (let i = 0; i < n; i++) { const x0 = -w / 2 + 0.15 + (i * (w - 0.3)) / n, x1 = x0 + (w - 0.3) / n; b.rod(wood, [x0, -0.5, 0.44 * d], [x1, -drop * 0.75, 0.44 * d], 0.035, S.wood, 4); }
  railing(kit, b, [[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2]], 0.7, wood, { skin: S.wood, caps: false, step: 1 });
  // Low tables, cushions, paper lamps
  for (let i = 0; i < n; i++) for (const z of d > 5 ? [-0.22, 0.22] : [0]) {
    const x = -w / 2 + ((i + 0.5) * w) / n, c = i % 2 ? 0x9c3b34 : 0x35507a;
    b.box(0x3c2a1c, [x, 0.32, z * d], [1.15, 0.05, 0.75], S.lacquer); for (const k of [-0.5, 0.5]) for (const m of [-0.3, 0.3]) b.box(0x3c2a1c, [x + k, 0.15, z * d + m], [0.05, 0.3, 0.05], S.wood);
    for (const m of [-0.7, 0.7]) for (const k of [-0.3, 0.3]) b.round(c, [x + k, 0.06, z * d + m], [0.48, 0.09, 0.48], 0.03, S.cloth);
    for (const k of [-0.25, 0.1, 0.32]) b.cyl(0xe9e4d6, [x + k, 0.38, z * d + k * 0.5], 0.05, 0.07, 'y', kit.finish.enamel, 8);
  }
  for (let i = 0; i <= n; i++) lantern(kit, b, -w / 2 + (i * w) / n, 1.62, d / 2, 0.15, 0.42, { skin: S.red });
  b.rod(0x2a211a, [-w / 2, 1.66, d / 2], [w / 2, 1.66, d / 2], 0.014, S.wood, 4);
  for (const x of [-w / 2, w / 2]) b.rod(wood, [x, 0, d / 2], [x, 1.75, d / 2], 0.045, S.wood, 6);
}
export function teahouse(kit, b, o = {}) {
  const S = skins(kit), { w = 11, d = 7.6, wood = 0x503626, wall = 0xc7a366, tile = ink.tile, name = '茶寮' } = o, h = 3.1, f = d / 2, y = 0.5;
  kit.wall(b, ink.stone, [0, 0.16, 0], [w + 2.4, 0.32, d + 2.4], S.granite);
  b.box(0x7a5f47, [0, y - 0.05, 0.4], [w + 1.6, 0.1, d + 1.6], S.planks);
  for (let i = 0; i <= 8; i++) b.box(wood, [-w / 2 - 0.6 + (i * (w + 1.2)) / 8, 0.3, f + 1.05], [0.14, 0.4, 0.14], S.wood);
  b.box(wall, [0, y + h / 2, 0], [w - 0.1, h, d - 0.1], S.clay);
  for (let i = 0; i <= 5; i++) for (const z of [-1, 1]) b.box(wood, [-w / 2 + (i * w) / 5, y + h / 2, z * f], [0.17, h, 0.17], S.wood);
  for (const x of [-1, 1]) for (const z of [-0.5, 0]) b.box(wood, [(x * w) / 2, y + h / 2, z * d], [0.17, h, 0.17], S.wood);
  for (const t of [0.08, 2.15, h - 0.08]) b.box(wood, [0, y + t, 0], [w + 0.12, 0.15, d + 0.12], S.wood);
  for (let i = 0; i < 5; i++) { const x = -w / 2 + ((i + 0.5) * w) / 5; shoji(kit, b, [x, y + 0.14, f + 0.02], [w / 5 - 0.2, 1.95], { frame: 0x33241a, low: 0.4 }); lattice(kit, b, [x, y + 2.3, f + 0.02], [w / 5 - 0.24, 0.62], { color: wood, step: 0.16 }); if (i !== 2) blind(kit, b, [x, y + h - 0.2, f + 1.0], [w / 5 - 0.3, 1 + 0.25 * (i % 2)]); }
  for (const s of [-1, 1]) b.stamp([0, y, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { shoji(kit, b, [s * 1.5, 0.7, w / 2 + 0.02], [1.8, 1.3], { low: 0, frame: 0x33241a }); b.cyl(0xf3ead6, [-s * 1.7, 1.5, w / 2 + 0.02], 0.62, 0.05, 'z', S.paper, 28); b.ring(wood, [-s * 1.7, 1.5, w / 2 + 0.05], 0.64, 0.06, 'z', S.wood); for (const k of [-0.3, 0, 0.3]) { b.box(wood, [-s * 1.7 + k, 1.5, w / 2 + 0.05], [0.03, 1.15, 0.03], S.wood); b.box(wood, [-s * 1.7, 1.5 + k, w / 2 + 0.05], [1.15, 0.03, 0.03], S.wood); } });
  // Back entrance on the street side
  b.stamp([0, 0, 0], [0, kit.PI, 0], [1, 1, 1], () => { shoji(kit, b, [0, y, f + 0.02], [2.2, 2.05], { frame: wood }); noren(kit, b, [0, y + 2.2, f + 0.28], [2.2, 0.8], 0x3e5a48, name); lantern(kit, b, -1.6, y + 2.5, f + 0.5, 0.24, 0.75, { text: '茶' }); lantern(kit, b, 1.6, y + 2.5, f + 0.5, 0.24, 0.75, { text: '茶' }); b.box(0x8f8a7e, [0, 0.3, f + 0.75], [2, 0.3, 0.7], S.granite); lattice(kit, b, [-3.5, y + 0.6, f + 0.05], [2.6, 1.7], { color: wood }); lattice(kit, b, [3.5, y + 0.6, f + 0.05], [2.6, 1.7], { color: wood }); pots(kit, b, 2.6, f + 0.7, 4, 9); });
  b.stamp([0, y + h, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d, over: 1.35, rise: 3.5, gable: 0.4, lift: 0.32, color: tile, under: wood, rafters: 0.4, trim: wood, ends: wall, ridge: 0.42 }));
}
