import { roof, tiles } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { bracket, shoji, lattice, railing, steps, lantern, planks } from '../shared/temple.js';
export const info = { kind: 'building', type: 'worship', name: 'Temple hall', about: 'Main hall of dark cedar with a veranda, paper doors and a sweeping tiled roof', color: 0x55402f, paints: [{ name: 'Roof tiles', colors: tiles(ink.tileDark) }, { name: 'Walls', color: ink.plaster }] };
export default function (kit) {
  const b = kit.batch('Hall'), S = skins(kit), wood = 0x55402f, w = 13, d = 10, h = 4.2, f0 = 1.25;
  kit.wall(b, ink.stone, [0, 0.12, 0], [w + 5, 0.24, d + 5], S.granite);
  // Veranda on posts
  const e = [w / 2 + 1.7, d / 2 + 1.7];
  b.box(0x7a5f47, [0, f0 - 0.06, 0], [e[0] * 2, 0.12, e[1] * 2], S.planks);
  b.box(wood, [0, f0 - 0.2, 0], [e[0] * 2 - 0.1, 0.18, e[1] * 2 - 0.1], S.wood);
  b.box(0x1a1613, [0, 0.6, 0], [w - 0.4, 0.8, d - 0.4], S.wood);
  for (let i = 0; i <= 8; i++) for (const z of [-1, 1]) { const x = -e[0] + 0.2 + (i * (e[0] * 2 - 0.4)) / 8; b.box(wood, [x, 0.65, z * (e[1] - 0.2)], [0.2, 0.95, 0.2], S.wood); b.stone(0x8a8272, [x, 0.24, z * (e[1] - 0.2)], [0.22, 0.1, 0.22], S.granite); }
  for (let i = 1; i < 6; i++) for (const x of [-1, 1]) b.box(wood, [x * (e[0] - 0.2), 0.65, -e[1] + (i * e[1] * 2) / 6], [0.2, 0.95, 0.2], S.wood);
  const R = [e[0] - 0.12, e[1] - 0.12];
  railing(kit, b, [[-2.2, f0, R[1]], [-R[0], f0, R[1]], [-R[0], f0, -R[1]], [R[0], f0, -R[1]], [R[0], f0, R[1]], [2.2, f0, R[1]]], 0.85, wood, { skin: S.wood });
  for (let i = 0; i < 6; i++) b.box(0x7a5f47, [0, f0 - 0.1 - i * 0.2, e[1] + 0.16 + i * 0.3], [4, 0.09, 0.36], S.wood);
  for (const s of [-1, 1]) b.box(wood, [s * 2.05, f0 / 2 + 0.05, e[1] + 0.95], [0.12, 0.3, 2.3], S.wood, [Math.atan2(1.2, 1.9), 0, 0]);
  // Walls with posts, paper doors at the front, plaster and boards elsewhere
  b.box(ink.plaster, [0, f0 + h / 2, 0], [w - 0.2, h, d - 0.2], S.clay);
  const cols = 5, bay = w / cols;
  for (let i = 0; i <= cols; i++) for (const z of [-1, 1]) b.cyl(wood, [-w / 2 + i * bay, f0 + h / 2, (z * d) / 2], 0.2, h, 'y', S.wood, 14);
  for (let i = 1; i < 4; i++) for (const x of [-1, 1]) b.cyl(wood, [(x * w) / 2, f0 + h / 2, -d / 2 + (i * d) / 4], 0.2, h, 'y', S.wood, 14);
  for (const t of [0.1, 2.55, h - 0.12]) { b.box(wood, [0, f0 + t, 0], [w + 0.24, 0.2, d + 0.24], S.wood); }
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + (i + 0.5) * bay;
    i === 2 ? planks(kit, b, [x, f0 + 0.18, d / 2 + 0.02], [bay - 0.75, 2.2], 0x46301f, wood) : shoji(kit, b, [x, f0 + 0.2, d / 2 + 0.02], [bay - 0.45, 2.25], { frame: 0x33241a });
    lattice(kit, b, [x, f0 + 2.72, d / 2 + 0.02], [bay - 0.5, 1.2], { color: wood, step: 0.2 });
    i % 2 ? shoji(kit, b, [x, 0, 0], [0.01, 0.6], { cols: 1, low: 0 }) : 0;
  }
  for (const s of [-1, 1]) b.stamp([0, 0, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { for (let i = 0; i < 4; i++) { const x = -d / 2 + ((i + 0.5) * d) / 4; i % 3 ? shoji(kit, b, [x, f0 + 0.2, w / 2 + 0.02], [d / 4 - 0.45, 2.25], { frame: 0x33241a }) : b.box(0x5c4635, [x, f0 + 1.35, w / 2 - 0.05], [d / 4 - 0.4, 2.2, 0.08], S.planks); } });
  for (const z of [-1, 1]) b.stamp([0, f0 + h - 0.05, 0], [0, z > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => { for (let i = 0; i <= cols * 2; i++) bracket(kit, b, -w / 2 + (i * bay) / 2, 0, d / 2 + 0.08, wood, 0.86); });
  for (const s of [-1, 1]) b.stamp([0, f0 + h - 0.05, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { for (let i = 1; i < 8; i++) bracket(kit, b, -d / 2 + (i * d) / 8, 0, w / 2 + 0.08, wood, 0.86); });
  b.stamp([0, f0 + h + 0.42, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d, over: 2.7, rise: 6.4, gable: 0.42, lift: 0.95, rafters: 0.36, under: wood, trim: 0x46301f, color: ink.tileDark, ridge: 0.66, tail: 0.6, bend: 0.46, pitch: 0.4 }));
  // Canopy over the steps, offertory chest, bell rope, lanterns
  const zc = e[1] + 1.7;
  for (const s of [-1, 1]) { b.box(wood, [s * 2.3, 1.95, zc], [0.28, 3.7, 0.28], S.wood); b.stone(0x8a8272, [s * 2.3, 0.26, zc], [0.34, 0.16, 0.34], S.granite); b.box(wood, [s * 2.3, 3.75, (zc + d / 2) / 2], [0.2, 0.3, zc - d / 2], S.wood); }
  b.box(wood, [0, 3.7, zc], [5.6, 0.34, 0.3], S.wood);
  for (const x of [-2.3, 0, 2.3]) bracket(kit, b, x, 3.85, zc, wood, 0.7);
  b.stamp([0, 4.35, zc - 0.9], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 5.6, d: 1.6, over: 1.1, side: 0.7, rise: 1.5, gable: 0, lift: 0.3, color: ink.tileDark, under: wood, rafters: 0.4, ridge: 0.36, trim: 0x46301f, ends: ink.plaster }));
  b.box(0x5e4330, [0, f0 + 0.4, d / 2 + 1.0], [1.8, 0.75, 0.7], S.planks);
  for (let i = -6; i <= 6; i++) b.box(0x46301f, [i * 0.14, f0 + 0.8, d / 2 + 1], [0.05, 0.06, 0.66], S.wood);
  b.pipe(0xc23b2c, [[0, 3.4, zc - 0.7], [0.03, 2.6, zc - 0.68], [-0.02, 1.9, zc - 0.7]], 0.05, S.cloth);
  b.ball(0xb8923e, [0, 3.45, zc - 0.7], [0.22, 0.2, 0.22], S.gold);
  for (const x of [-5.2, -2.6, 2.6, 5.2]) lantern(kit, b, x, f0 + h - 0.35, d / 2 + 1.1, 0.3, 0.9, { text: '寺' });
}
