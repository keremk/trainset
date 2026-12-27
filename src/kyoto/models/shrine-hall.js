import { roof } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { bracket, lattice, railing, lantern, renji } from '../shared/temple.js';
export const info = { kind: 'building', type: 'worship', name: 'Inari shrine', about: 'Vermilion shrine with a cypress bark roof, gilt fittings and two stone foxes', color: ink.red, paints: [{ name: 'Bark roof', color: 0x4d3b2c }, { name: 'Walls', color: 0xeee6d4 }] };
export default function (kit) {
  const b = kit.batch('Shrine'), S = skins(kit), red = ink.red, w = 6.6, d = 5, h = 3, y = 1.2;
  kit.wall(b, ink.stone, [0, 0.35, 0.6], [w + 3.6, 0.7, d + 5], kit.finish.stone);
  for (let i = 0; i < 4; i++) b.box(0xa39d8f, [0, 0.1 + i * 0.18, d / 2 + 4.1 - i * 0.32], [3, 0.2, 0.42], S.granite);
  b.box(0x7a3a28, [0, y - 0.07, 0.3], [w + 2, 0.14, d + 2.2], S.wood);
  for (const x of [-1, -0.33, 0.33, 1]) for (const z of [-1, 1]) b.cyl(red, [x * (w / 2 + 0.8), 0.9, 0.3 + z * (d / 2 + 0.9)], 0.12, 0.6, 'y', S.lacquer, 8);
  const R = [w / 2 + 0.9, d / 2 + 1.3];
  railing(kit, b, [[-1.5, y, R[1]], [-R[0], y, R[1]], [-R[0], y, -d / 2 - 0.7], [R[0], y, -d / 2 - 0.7], [R[0], y, R[1]], [1.5, y, R[1]]], 0.75, red);
  b.box(0xeee6d4, [0, y + h / 2, 0], [w - 0.2, h, d - 0.2], S.clay);
  for (const x of [-1, -0.34, 0.34, 1]) for (const z of [-1, 1]) b.cyl(red, [(x * w) / 2, y + h / 2, (z * d) / 2], 0.17, h, 'y', S.lacquer, 14);
  for (const x of [-1, 1]) b.cyl(red, [(x * w) / 2, y + h / 2, 0], 0.17, h, 'y', S.lacquer, 14);
  for (const t of [0.1, 2.1, h - 0.1]) b.box(red, [0, y + t, 0], [w + 0.2, 0.18, d + 0.2], S.lacquer);
  lattice(kit, b, [0, y + 0.2, d / 2 + 0.02], [w * 0.32, 1.8], { color: 0x3a2a1e, step: 0.12 });
  for (const s of [-1, 1]) { renji(kit, b, [s * w * 0.335, y + 1.25, d / 2 + 0.02], [1.5, 1.1], red); b.stamp([0, 0, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { for (const x of [-1.2, 1.2]) renji(kit, b, [x, y + 1.25, w / 2 + 0.02], [1.5, 1.1], red); }); }
  for (const z of [-1, 1]) b.stamp([0, y + h - 0.05, 0], [0, z > 0 ? 0 : kit.PI, 0], [1, 1, 1], () => { for (const x of [-1, -0.34, 0.34, 1]) { bracket(kit, b, (x * w) / 2, 0, d / 2 + 0.06, red, 0.75); b.box(0xb8923e, [(x * w) / 2, 0.02, d / 2 + 0.19], [0.36, 0.16, 0.03], S.gold); } });
  // Nagare style: the front slope sweeps out over the steps
  b.stamp([0, y + h + 0.4, 0.1], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d, over: 1.7, side: 1.1, rise: 3.4, gable: 0, lift: 0.4, rows: false, thick: 0.34, color: 0x4d3b2c, skin: S.bark, under: 0x8f3021, rafters: 0.28, trim: red, ends: 0xeee6d4, ridge: 0.4, ridgeSkin: S.lacquer, bend: 0.4 }));
  const zc = d / 2 + 2.6;
  for (const s of [-1, 1]) { b.box(red, [s * 1.75, 2.3, zc], [0.24, 3.2, 0.24], S.lacquer); b.box(red, [s * 1.75, 3.7, (zc + d / 2) / 2], [0.18, 0.24, zc - d / 2], S.lacquer); }
  b.box(red, [0, 3.72, zc], [4.6, 0.28, 0.26], S.lacquer);
  b.stamp([0, 4.0, zc - 0.55], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 4.2, d: 1.5, over: 0.9, side: 0.7, rise: 1.3, gable: 0, lift: 0.28, rows: false, thick: 0.26, color: 0x4d3b2c, skin: S.bark, under: 0x8f3021, rafters: 0.28, trim: red, ends: 0xeee6d4, ridge: 0.3, ridgeSkin: S.lacquer }));
  for (const s of [-1, 1]) { b.rod(0xb8923e, [s * (w / 2 + 0.8), y + h + 3.7, 0.1], [s * (w / 2 + 1.35), y + h + 5, 0.1], 0.08, S.lacquer, 4); b.rod(red, [s * (w / 2 + 0.72), y + h + 3.4, -0.5], [s * (w / 2 + 0.95), y + h + 5, 0.75], 0.075, S.lacquer, 4); b.rod(red, [s * (w / 2 + 0.72), y + h + 3.4, 0.7], [s * (w / 2 + 0.95), y + h + 5, -0.55], 0.075, S.lacquer, 4); }
  for (let i = -2; i <= 2; i++) b.cyl(0x7a2e20, [i * 1.25, y + h + 4.42, 0.1], 0.13, 1.1, 'z', S.lacquer, 10);
  // Sacred rope with paper streamers, chest, lanterns
  b.pipe(0xc9b27a, [[-1.7, 3.35, zc + 0.16], [-0.8, 3.12, zc + 0.18], [0, 3.05, zc + 0.18], [0.8, 3.12, zc + 0.18], [1.7, 3.35, zc + 0.16]], 0.09, S.wood);
  for (const x of [-1.1, -0.4, 0.4, 1.1]) for (let i = 0; i < 3; i++) b.box(0xf6f2e6, [x + (i % 2 ? 0.05 : -0.03), 2.9 - i * 0.16, zc + 0.2], [0.13, 0.17, 0.01], S.paper);
  b.box(0x5e4330, [0, 1.1, zc - 0.9], [1.5, 0.75, 0.65], S.planks);
  for (const x of [-2.6, 2.6]) lantern(kit, b, x, y + h - 0.2, d / 2 + 0.9, 0.24, 0.72, { skin: S.red });
  // Foxes with red bibs
  for (const s of [-1, 1]) {
    const x = s * 2.7, z = d / 2 + 2.9;
    b.box(0x8f897b, [x, 1.0, z], [0.75, 0.7, 0.95], S.granite); b.box(0xa39d8f, [x, 1.39, z], [0.9, 0.1, 1.1], S.granite);
    b.ball(0xc9c5b8, [x, 1.75, z - 0.1], [0.17, 0.36, 0.26], S.granite); b.rod(0xc9c5b8, [x, 1.5, z + 0.22], [x, 1.95, z + 0.1], 0.07, S.granite, 6);
    b.ball(0xc9c5b8, [x, 2.16, z + 0.08], [0.13, 0.15, 0.17], S.granite); b.cyl(0xc9c5b8, [x, 2.12, z + 0.25], 0.07, 0.18, 'z', S.granite, 8, 0.03);
    for (const k of [-0.07, 0.07]) b.cyl(0xc9c5b8, [x + k, 2.35, z + 0.03], 0.045, 0.18, 'y', S.granite, 6, 0.005);
    b.rod(0xc9c5b8, [x, 1.55, z - 0.35], [x, 2.2, z - 0.5], 0.09, S.granite, 6); b.box(0xb8322a, [x, 1.88, z + 0.19], [0.24, 0.24, 0.03], S.cloth, [-0.25, 0, 0]);
  }
}
