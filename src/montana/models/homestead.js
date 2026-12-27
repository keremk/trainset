import { wood, porchPost, railing, thing } from '../shared/western.js';
import { lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'home',
  name: 'Frame house',
  about: 'Clapboard town house with a porch, a wash line and a kitchen garden',
  color: 0xa7a08a,
  paints: [{ name: 'Trim', color: 0xefe8d6 }],
};

export default function (kit) {
  const b = kit.batch('House'), m = wood(kit), { matte, satin } = kit.finish;
  const w = 8.2, d = 7, h = 5.1, F = 0.5, z = d / 2, c = 0xa7a08a, trim = 0xefe8d6;
  kit.wall(b, 0x827a6c, [0, F / 2, 0], [w + 0.1, F, d + 0.1], kit.finish.stone);
  b.box(c, [0, F + h / 2, 0], [w, h, d], m.siding);
  kit.gableRoof(b, { at: [0, F + h, 0], width: w, depth: d, rise: 2.9, over: 0.5, gableOver: 0.45, color: 0x64554a, skin: m.shingle, gable: c, gableSkin: m.siding });
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [(s * w) / 2, F + h / 2, k * z], [0.18, h, 0.18], satin);
  // Front gable, kitchen wing
  kit.wall(b, 0x87503a, [2.6, F + h + 2.4, 0], [0.62, 2.0, 0.62], kit.finish.brick);
  b.box(c, [w / 2 + 1.4, F + 1.4, -0.8], [2.8, 2.8, 4.4], m.siding);
  b.box(0x64554a, [w / 2 + 1.55, F + 3.1, -0.8], [3.4, 0.09, 5.0], m.shingle, [0, 0, -0.24]);
  kit.window(b, [w / 2 + 1.4, F + 1.6, 1.42], [0.9, 1.2], { panes: [2, 2], frame: trim, sill: true, curtains: true });
  thing.stovepipe(b, kit, w / 2 + 1.9, F + 2.7, -1.6, 1.8);
  for (const k of [1, -1]) {
    const turn = k > 0 ? 0 : Math.PI;
    for (const x of [-2.6, 0, 2.6]) kit.window(b, [x, F + 4.0, k * (z + 0.01)], [0.85, 1.4], { turn, panes: [2, 2], frame: trim, sill: true, curtains: true });
    for (const x of [-2.6, 2.6]) kit.window(b, [x, F + 1.65, k * (z + 0.01)], [0.95, 1.6], { turn, panes: [2, 2], frame: trim, sill: true, curtains: true });
  }
  for (const y of [1.65, 4.0]) kit.window(b, [-w / 2 - 0.01, F + y, 0], [0.9, 1.45], { turn: -Math.PI / 2, panes: [2, 2], frame: trim, sill: true, curtains: true });
  kit.door(b, [0, F, z + 0.02], [1.05, 2.15], { color: 0x4c5e52, glazed: true });
  // Porch
  b.box(0x8a7760, [0, F - 0.05, z + 1.05], [w - 0.4, 0.1, 2.1], m.deck);
  b.box(0x5a4b3b, [0, F / 2 - 0.08, z + 1.0], [w - 0.6, F - 0.14, 1.9], m.planks);
  for (const x of [-3.7, -1.1, 1.1, 3.7]) porchPost(b, kit, x, z + 1.95, F, F + 2.5, trim);
  for (const s of [-1, 1]) railing(b, kit, [s * 1.18, z + 1.95], [s * 3.62, z + 1.95], F, { color: trim, height: 0.85 }), railing(b, kit, [s * 3.7, z + 0.1], [s * 3.7, z + 1.88], F, { color: trim, height: 0.85 });
  b.box(trim, [0, F + 2.56, z + 1.95], [w - 0.4, 0.15, 0.13], satin);
  b.box(0x64554a, [0, F + 2.92, z + 1.18], [w, 0.08, 2.5], m.shingle, [0.22, 0, 0]);
  for (const k of [0, 1]) b.box(0x8a7760, [0, 0.16 * (2 - k) - 0.02, z + 2.25 + k * 0.3], [1.6, 0.16, 0.32], m.deck);
  thing.rocker(b, kit, -2.6, F, z + 1.0, 0.2);
  for (const x of [-3.3, 3.3, 2.7]) {
    b.cyl(0xa3603c, [x, F + 0.13, z + 1.7], 0.11, 0.26, 'y', matte, 10, 0.15);
    for (let i = 0; i < 6; i++) b.stone([0xb8433a, 0xd98a94, 0x6c7f3c][i % 3], [x + 0.1 * Math.cos(i * 1.7), F + 0.34 + (i % 3) * 0.05, z + 1.7 + 0.1 * Math.sin(i * 1.7)], [0.06, 0.06, 0.06], matte);
  }
  b.stamp([1.9, F, z + 1.05], [0, 0.2, 0], 1, () => lady(kit, b, { dress: 0x8a6f52, trim: 0xefe8d6, apron: 0xf0e9da, bonnet: 0xe9dfc8, left: 'basket', right: 'hip' }));
}
