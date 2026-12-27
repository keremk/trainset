import { wood, thing } from '../shared/western.js';
import { horse } from '../shared/animals.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'town',
  name: 'Livery stable',
  about: 'Horses by the hour, hay in the loft and a forge in the lean-to',
  color: 0x7d5f43,
  paints: [{ name: 'Trim', color: 0xcfc0a0 }],
};

export default function (kit) {
  const b = kit.batch('Livery'), m = wood(kit), { matte, satin, blackIron } = kit.finish;
  const w = 11, d = 14, h = 4.4, F = 0.2, z = d / 2, c = 0x7d5f43, trim = 0xcfc0a0;
  kit.wall(b, 0x7c7365, [0, F / 2, 0], [w + 0.1, F, d + 0.1], kit.finish.stone);
  b.box(c, [0, F + h / 2, 0], [w, h, d], m.planks);
  kit.gableRoof(b, { at: [0, F + h, 0], width: d, depth: w, rise: 4.0, over: 0.6, gableOver: 0.7, turn: Math.PI / 2, color: 0x66564a, skin: m.shingle, gable: c, gableSkin: m.planks });
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [(s * w) / 2, F + h / 2, k * z], [0.2, h, 0.2], satin);
  // Wide open doors
  b.box(0x16100c, [0, F + 1.75, z + 0.02], [4.0, 3.5, 0.05], matte);
  b.box(trim, [0, F + 3.6, z + 0.08], [4.5, 0.22, 0.14], satin);
  for (const s of [-1, 1]) {
    b.box(trim, [s * 2.1, F + 1.8, z + 0.08], [0.2, 3.6, 0.14], satin);
    b.stamp([s * 2.15, F, z + 0.12], [0, s * -2.45, 0], 1, () => {
      const q = -s * 0.98;
      b.box(0x6d5138, [q, 1.75, 0], [1.96, 3.4, 0.07], m.planks);
      for (const y of [0.25, 1.75, 3.25]) b.box(trim, [q, y, 0.05], [1.96, 0.16, 0.04], satin);
      b.rod(trim, [q - 0.9, 0.3, 0.06], [q + 0.9, 1.7, 0.06], 0.05, satin, 4);
      b.rod(trim, [q - 0.9, 3.2, 0.06], [q + 0.9, 1.8, 0.06], 0.05, satin, 4);
    });
    for (const zz of [-4.2, 0, 4.2]) {
      b.box(0x1a130e, [s * (w / 2 + 0.01), F + 2.2, zz], [0.05, 1.1, 1.1], matte);
      b.box(trim, [s * (w / 2 + 0.05), F + 1.62, zz], [0.08, 0.1, 1.3], satin);
      b.box(trim, [s * (w / 2 + 0.05), F + 2.78, zz], [0.08, 0.1, 1.3], satin);
    }
  }
  // Hay door, beam and a bale on the hook
  b.box(0x1a130e, [0, F + 5.6, z + 0.05], [1.7, 1.7, 0.06], matte);
  for (const s of [-1, 1]) b.box(0x8b7355, [s * 1.45, F + 5.6, z + 0.1], [1.1, 1.75, 0.06], m.planks);
  b.box(0xc9a951, [0, F + 5.15, z + 0.12], [1.5, 0.7, 0.2], matte);
  b.box(0x4b392b, [0, F + 7.55, z + 0.9], [0.22, 0.26, 2.2], matte);
  b.rod(0xb79f70, [0, F + 7.4, z + 1.7], [0, F + 4.5, z + 1.7], 0.02, matte, 4);
  b.box(0xc4a349, [0, F + 4.15, z + 1.7], [0.95, 0.6, 0.6], matte, [0, 0.4, 0]);
  kit.sign(b, 'LIVERY STABLE', [0, F + 4.25, z + 0.08], [7.2, 0.8], { ink: '#efe3c4', back: '#3b2a1f' });
  // Lean-to with the forge
  const lx = w / 2 + 2.3;
  for (const zz of [z - 0.4, z - 5.2]) for (const x of [lx + 2, lx - 0.1]) b.box(0x5b4838, [x, 1.4, zz], [0.2, 2.8, 0.2], matte);
  b.box(0x66564a, [lx - 0.05, 3.15, z - 2.8], [4.9, 0.08, 6.0], m.tin, [0, 0, -0.16]);
  b.box(c, [lx, 1.4, z - 5.3], [4.3, 2.8, 0.12], m.planks);
  kit.wall(b, 0x7a4a36, [lx + 0.4, 0.5, z - 4.3], [1.9, 1.0, 1.3], kit.finish.brick);
  b.cyl(0xffffff, [lx + 0.4, 1.02, z - 4.2], 0.42, 0.08, 'y', kit.glow(0xff6a22, 5, 1.6), 12);
  b.cyl(0x2a2521, [lx + 0.4, 2.0, z - 4.4], 0.9, 1.1, 'y', blackIron, 4, 0.25);
  b.cyl(0x2a2521, [lx + 0.4, 3.6, z - 4.4], 0.2, 2.6, 'y', blackIron, 10);
  b.cyl(0x5b4530, [lx - 0.4, 0.32, z - 2.2], 0.28, 0.64, 'y', kit.finish.boards, 10);
  b.box(0x33363a, [lx - 0.4, 0.73, z - 2.2], [0.55, 0.16, 0.2], kit.finish.steel);
  b.box(0x33363a, [lx - 0.4, 0.86, z - 2.2], [0.75, 0.1, 0.24], kit.finish.steel);
  b.cyl(0x33363a, [lx + 0.06, 0.86, z - 2.2], 0.1, 0.32, 'x', kit.finish.steel, 8, 0.02);
  b.stamp([lx - 0.45, 0, z - 2.95], [0, 0.1, 0], 1, () => cowboy(kit, b, { hat: 0, shirt: 0x9a4a38, vest: 0, apron: 0x6b4529, gun: false, bandana: 0x2b2826, beard: 0x2d2019, left: 'hold', right: 'up', trousers: 0x3d3a38 }));
  b.box(0x33363a, [lx - 0.73, 2.0, z - 2.88], [0.1, 0.12, 0.28], kit.finish.steel);
  // Horses in the doorway and at the trough, hay, wheels
  b.stamp([-0.8, 0, z + 0.6], [0, 0.25, 0], 1, () => horse(kit, b, { coat: 0x8f6a45, mane: 0xe0d3b8, saddle: false, blaze: 0xeee6d6 }));
  b.stamp([-w / 2 - 1.5, 0, 3.6], [0, 1.5, 0], 1, () => horse(kit, b, { coat: 0x3a2a22, saddle: false, graze: true }));
  b.stamp([1.5, 0, z + 1.3], [0, -0.8, 0], 1, () => cowboy(kit, b, { shirt: 0x7a7048, vest: 0, hat: 0x8f7450, left: 'hold', right: 'hip', gun: false, beard: 0xb0a898, hair: 0xb0a898 }));
  thing.trough(b, kit, -w / 2 - 0.4 - 2.6, 3.7, 2.4, Math.PI / 2);
  thing.wheel(b, kit, [w / 2 + 0.16, 0.75, z - 6.4], 0.72, 'x', 0x7b3b26);
  thing.wheel(b, kit, [3.5, 0.7, z + 0.22], 0.68, 'z', 0x54462f);
  for (const [x, y, zz, t] of [[-3.6, 0.3, z + 0.6, 0.1], [-4.6, 0.3, z + 0.7, -0.1], [-4.1, 0.86, z + 0.62, 0.05], [-w / 2 - 0.6, 0.3, -2, 1.5]]) b.box(0xc4a349, [x, y, zz], [0.95, 0.56, 0.56], matte, [0, t, 0]);
  thing.barrel(b, kit, 4.7, 0, z + 0.45);
}
