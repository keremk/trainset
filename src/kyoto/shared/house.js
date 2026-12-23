// Today's houses round the old town: siding, tiled hip roof, balcony with laundry, carport and block wall.
import { roof } from './roof.js';
import { skins, ink } from './skin.js';
import { city } from './city.js';
import { pots } from './machiya.js';
import { cushion } from './leaf.js';
export function house(kit, b, o) {
  const S = skins(kit), C = city(kit), { satin, metal, matte } = kit.finish;
  const { w = 8.6, d = 7.4, wall = 0xd9d0bd, low = 0x9a8468, tile = 0x50565b, seed = 1, gable = 1, car = 0xe5e6e2, side = 1 } = o, r = kit.random(seed), h = 5.7, f = d / 2;
  kit.wall(b, 0x8f8c85, [0, 0.2, 0], [w + 0.1, 0.4, d + 0.1], S.granite);
  b.box(low, [0, 1.75, 0], [w, 2.7, d], o.brick ? C.tile : C.siding);
  b.box(wall, [0, 4.45, 0], [w, 2.7, d], C.siding);
  b.box(0xefece4, [0, 3.1, 0], [w + 0.08, 0.14, d + 0.08], satin);
  b.stamp([0, h, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d, over: 0.62, rise: 2.1, gable, lift: 0, color: tile, bend: 1, pitch: 0.3, thick: 0.18, under: 0xe4e0d6, trim: 0xe4e0d6, ends: wall, ridge: 0.26, tail: 0.02 }));
  const al = { frame: 0x54575a, sill: false, curtains: true };
  // Porch
  const px = side * (w / 2 - 1.4);
  kit.door(b, [px, 0.32, f + 0.03], [1.0, 2.2], { color: 0x5b3a26, glazed: true, frame: 0x44474a });
  b.box(0xb9b4a9, [px, 0.16, f + 0.7], [1.9, 0.3, 1.3], S.granite);
  b.box(tile, [px, 2.85, f + 0.62], [2.2, 0.14, 1.4], S.kawara);
  b.box(0x44474a, [px + side * 0.95, 1.5, f + 1.15], [0.12, 2.7, 0.12], metal);
  b.box(0xb33a2e, [px - side * 0.85, 1.35, f + 0.06], [0.34, 0.26, 0.1], satin);
  kit.window(b, [-side * w * 0.18, 1.55, f + 0.03], [2.6, 2.0], { ...al, panes: [2, 1] });
  kit.window(b, [px, 4.6, f + 0.03], [1.5, 1.1], { ...al, panes: [2, 1] });
  // Balcony with futons and laundry
  const bx = -side * w * 0.18, bw = 4.2;
  b.box(0xc9c5ba, [bx, 3.18, f + 0.6], [bw, 0.16, 1.2], satin);
  b.box(wall, [bx, 3.68, f + 1.17], [bw, 0.9, 0.08], C.siding);
  for (const s of [-1, 1]) b.box(wall, [bx + (s * bw) / 2, 3.68, f + 0.6], [0.08, 0.9, 1.2], C.siding);
  b.rod(0xb7babc, [bx - bw / 2, 4.22, f + 1.17], [bx + bw / 2, 4.22, f + 1.17], 0.035, metal, 6);
  kit.window(b, [bx, 4.35, f + 0.03], [2.6, 1.9], { ...al, panes: [2, 1] });
  b.rod(0xdadcdc, [bx - bw / 2 + 0.2, 5.1, f + 0.8], [bx + bw / 2 - 0.2, 5.1, f + 0.8], 0.02, metal, 5);
  for (let i = 0; i < 6; i++) if (r() > 0.2) b.box([0xe9e6dc, 0x6f8fb0, 0xd9a6a0, 0x8fa58c, 0xf0dca8][Math.floor(r() * 5)], [bx - bw / 2 + 0.5 + i * 0.62, 4.75 - r() * 0.1, f + 0.8], [0.44, 0.66, 0.03], S.cloth);
  if (seed % 2) b.box(0xe7d3d6, [bx + 0.9, 3.8, f + 1.24], [1.3, 0.95, 0.07], S.cloth);
  for (const s of [-1, 1]) for (const [y, z] of [[1.8, -1.6], [4.5, -1.6], [4.5, 1.5]]) kit.window(b, [s * (w / 2 + 0.03), y, z], [1.3, 1.0], { ...al, turn: (s * kit.PI) / 2, panes: [2, 1] });
  for (const x of [-2.4, 0.6]) for (const y of [1.8, 4.5]) kit.window(b, [x, y, -f - 0.03], [1.5, 1.0], { ...al, turn: kit.PI, panes: [2, 1] });
  // Air conditioners, pipes, meter, aerial
  for (const [x, y] of [[w / 2 - 0.8, 0.75], [-w / 2 + 1.1, 0.75]]) { b.round(0xe4e2da, [x, y, -f - 0.3], [0.85, 0.65, 0.32], 0.03, satin); b.cyl(0x8b8d8c, [x - 0.12, y, -f - 0.47], 0.23, 0.03, 'z', metal, 14); b.rod(0xd9d6cb, [x + 0.36, y + 0.2, -f - 0.1], [x + 0.36, 4.6, -f - 0.1], 0.045, satin, 6); }
  b.rod(0xe4e0d6, [-w / 2 - 0.06, 5.5, f - 0.1], [-w / 2 - 0.06, 0.3, f - 0.1], 0.045, satin, 6);
  b.rod(0xc4c6c6, [w * 0.2, 7.2, 0], [w * 0.2, 9.4, 0], 0.025, metal, 5);
  for (let i = 0; i < 5; i++) b.box(0xc4c6c6, [w * 0.2, 9.1 - i * 0.12, -0.5 + i * 0.25], [0.7 - i * 0.06, 0.02, 0.02], metal);
  // Block wall, hedge and small car in front
  const zf = f + 4.2;
  b.box(0xa8a398, [-side * 1.9, 0.55, zf], [w - 4.4, 1.1, 0.16], C.tile);
  b.box(0x8f8b81, [-side * 1.9, 1.13, zf], [w - 4.3, 0.08, 0.24], S.granite);
  for (let i = 0; i < 8; i++) cushion(kit, b, [-side * 1.9 - (w - 4.8) / 2 + (i * (w - 4.8)) / 7, 0.85 + r() * 0.12, zf - 0.55], [0.5, 0.75, 0.45], [[0x4f6a3a, 0x47603a][i % 2], 0x6b8547], { n: 60, size: 0.17, seed: i % 3 });
  pots(kit, b, px - side * 1.9, f + 0.6, 3, seed + 3);
  if (car) b.stamp([side * (w / 2 - 1.2), 0.02, f + 3.1], [0, kit.PI / 2, 0], [1, 1, 1], () => minicar(kit, b, car));
}
// Boxy kei car, 3.4 m, facing +x
export function minicar(kit, b, color, o = {}) {
  const C = city(kit), { paint, tinted, satin, blackIron } = kit.finish, { l = 3.4, w = 1.48, h = 1.72, taxi } = o;
  kit.hull(b, color, [[0.28, -l / 2, l / 2, w / 2 - 0.03, 0.3], [0.5, -l / 2 - 0.03, l / 2 + 0.04, w / 2, 0.32], [0.9, -l / 2 - 0.02, l / 2 + 0.02, w / 2, 0.3], [1.0, -l / 2, l / 2 - 0.12, w / 2 - 0.03, 0.26]], paint);
  kit.hull(b, 0x1c2226, [[1.0, -l / 2 + 0.04, l / 2 - 0.72, w / 2 - 0.05, 0.22], [h - 0.12, -l / 2 + 0.16, l / 2 - 1.18, w / 2 - 0.17, 0.2]], tinted);
  kit.hull(b, color, [[h - 0.13, -l / 2 + 0.14, l / 2 - 1.16, w / 2 - 0.15, 0.2], [h, -l / 2 + 0.3, l / 2 - 1.36, w / 2 - 0.26, 0.2]], paint);
  for (const s of [-1, 1]) {
    for (const x of [-l * 0.3, l * 0.31]) { b.cyl(0x17181a, [x, 0.29, s * (w / 2 - 0.1)], 0.29, 0.2, 'z', satin, 18); b.cyl(0xb9bcbd, [x, 0.29, s * (w / 2 + 0.005)], 0.17, 0.02, 'z', kit.finish.metal, 12); }
    b.box(color, [-0.1, (1 + h) / 2 - 0.05, s * (w / 2 - 0.09)], [0.08, h - 1.05, 0.05], paint);
    b.round(0xffffff, [l / 2 + 0.0, 0.78, s * (w / 2 - 0.27)], [0.06, 0.17, 0.3], 0.03, C.head);
    b.box(0xffffff, [-l / 2 - 0.02, 0.86, s * (w / 2 - 0.16)], [0.05, 0.3, 0.13], C.tail);
    b.round(color, [l * 0.17, 1.12, s * (w / 2 + 0.08)], [0.1, 0.14, 0.16], 0.03, paint);
  }
  b.box(0x26292b, [l / 2 + 0.02, 0.5, 0], [0.05, 0.16, w * 0.7], blackIron);
  b.box(0xf2f2ea, [l / 2 + 0.05, 0.52, 0], [0.02, 0.15, 0.32], satin); b.box(0xf2f2ea, [-l / 2 - 0.04, 0.6, 0], [0.02, 0.15, 0.32], satin);
  if (taxi) b.round(0xffffff, [-0.35, h + 0.1, 0], [0.22, 0.17, 0.5], 0.04, C.lamp);
}
