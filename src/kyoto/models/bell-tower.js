import { roof, tiles } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { bracket } from '../shared/temple.js';
export const info = { kind: 'building', type: 'worship', name: 'Bell tower', about: 'Bronze temple bell with its striking log under a heavy tiled roof', color: 0x5a4431, paints: [{ name: 'Roof tiles', colors: tiles(ink.tileDark) }] };
export default function (kit) {
  const b = kit.batch('Bell tower'), S = skins(kit), wood = 0x5a4431;
  kit.wall(b, ink.stone, [0, 0.5, 0], [5.2, 1, 5.2], kit.finish.stone);
  kit.wall(b, 0xaaa496, [0, 1.04, 0], [5.4, 0.12, 5.4], S.granite);
  for (let i = 0; i < 4; i++) b.box(ink.stone, [0, 0.14 + i * 0.26, 3.4 - i * 0.28], [1.6, 0.26, 0.4], S.granite);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.rod(wood, [x * 1.85, 1.1, z * 1.85], [x * 1.6, 4.4, z * 1.6], 0.19, S.wood, 12);
  for (const y of [1.9, 3.6, 4.35]) for (const s of [-1, 1]) { const r = 1.85 - ((y - 1.1) / 3.3) * 0.25; b.box(wood, [0, y, s * r], [r * 2 + 0.7, 0.2, 0.14], S.wood); b.box(wood, [s * r, y, 0], [0.14, 0.2, r * 2 + 0.7], S.wood); }
  for (let k = 0; k < 4; k++) b.stamp([0, 4.4, 0], [0, (k * kit.PI) / 2, 0], [1, 1, 1], () => { for (const x of [-1.6, 0, 1.6]) bracket(kit, b, x, 0, 1.62, wood, 0.66); });
  b.box(wood, [0, 4.5, 0], [3.6, 0.3, 0.3], S.wood);
  const ring = (y, r) => Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * kit.TAU) * r, y, -Math.sin((i / 24) * kit.TAU) * r]);
  b.add(kit.loft([ring(2.1, 0.74), ring(2.2, 0.76), ring(2.3, 0.7), ring(3, 0.64), ring(3.5, 0.56), ring(3.78, 0.36), ring(3.86, 0.05)], 0xffffff), 0x54705f, [0, 0, 0], [1, 1, 1], S.gold);
  for (const y of [2.5, 2.95, 3.3]) b.ring(0x6a8a74, [0, y, 0], 0.72 - (y - 2.2) * 0.11, 0.022, 'y', S.gold);
  b.ring(0x54705f, [0, 4.02, 0], 0.17, 0.05, 'z', S.gold);
  b.cyl(0x8a6a48, [1.95, 2.55, 0], 0.13, 2.3, 'x', S.wood, 12);
  for (const x of [1.3, 2.6]) b.rod(0x3a3029, [x, 2.68, 0], [x, 4.3, 0], 0.02, S.wood, 4);
  b.stamp([0, 4.85, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 3.5, d: 3.4, over: 1.6, rise: 3.3, gable: 0.45, lift: 0.6, rafters: 0.3, under: wood, trim: 0x46301f, color: ink.tileDark, ridge: 0.42, tail: 0.4 }));
}
