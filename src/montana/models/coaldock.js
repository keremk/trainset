import { wood, thing } from '../shared/western.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'railway',
  name: 'Coal dock',
  about: 'Raised bins, a jib crane and iron buckets to fill the tenders',
  color: 0x6d5a45,
};

export default function (kit) {
  const b = kit.batch('Coal dock'), m = wood(kit), { matte, satin, blackIron } = kit.finish, c = 0x6d5a45, w = 11, d = 4, h = 2.1, r = kit.random(4);
  for (let i = 0; i < 6; i++) for (const z of [-1.8, 0, 1.8]) b.box(c, [-w / 2 + 0.2 + i * 2.12, h / 2, z], [0.28, h, 0.28], kit.finish.boards);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.rod(c, [-w / 2 + 0.2 + i * 2.12, 0.2, s * 1.95], [-w / 2 + 0.2 + (i + 1) * 2.12, h - 0.2, s * 1.95], 0.06, matte, 4);
  b.box(0x857058, [0, h + 0.05, 0], [w, 0.12, d], m.deck);
  // Bins of boards, heaped with coal
  for (const x of [-3.7, -0.6]) {
    b.box(c, [x, h + 0.75, -1.85], [2.9, 1.3, 0.12], m.planks);
    b.box(c, [x, h + 0.55, 0.55], [2.9, 0.9, 0.12], m.planks);
    for (const s of [-1, 1]) b.box(c, [x + s * 1.45, h + 0.7, -0.65], [0.12, 1.2, 2.4], m.planks);
    b.box(0x17171a, [x, h + 0.4, -0.65], [2.7, 0.7, 2.2], matte);
    for (let i = 0; i < 90; i++) {
      const u = r() - 0.5, v = r() - 0.5;
      b.stone(r() > 0.5 ? 0x18181b : 0x26262a, [x + u * 2.6, h + 0.75 + 0.65 * (1 - 4 * u * u) * (1 - 4 * v * v) + r() * 0.06, -0.65 + v * 2.1], [0.1 + r() * 0.14, 0.09 + r() * 0.08, 0.1 + r() * 0.12], satin, [r() * 3, r() * 3, 0]);
    }
  }
  // Jib crane with a bucket
  b.box(0x5b4838, [3.2, h + 2.2, 0.9], [0.3, 4.4, 0.3], kit.finish.boards);
  b.rod(0x5b4838, [3.2, h + 4.1, 0.9], [2.4, h + 4.6, 2.4], 0.12, matte, 6);
  b.rod(0x5b4838, [3.2, h + 2.4, 0.9], [2.55, h + 4.4, 2.1], 0.08, matte, 6);
  b.rod(0x2a2622, [2.4, h + 4.6, 2.4], [2.4, h + 1.6, 2.4], 0.018, blackIron, 4);
  for (const [x, y, z] of [[2.4, h + 1.1, 2.4], [4.4, h + 0.5, -0.6], [4.5, h + 0.5, 0.7], [1.9, h + 0.5, -1.2]]) {
    b.cyl(0x3b3936, [x, y, z], 0.36, 0.78, 'y', satin, 14, 0.44);
    b.cyl(0x18181b, [x, y + 0.36, z], 0.4, 0.1, 'y', matte, 12);
    b.ring(0x2a2622, [x, y + 0.42, z], 0.42, 0.02, 'z', blackIron);
  }
  // Steps, a railing and the coalman
  for (let i = 0; i < 9; i++) b.box(0x857058, [w / 2 + 0.2 + i * 0.27, h - 0.1 - i * 0.23, -1], [0.3, 0.06, 1.0], m.deck);
  for (const z of [-1.5, -0.5]) b.rod(c, [w / 2, h + 0.95, z], [w / 2 + 2.5, 0.95, z], 0.04, matte, 5);
  for (let i = 0; i < 4; i++) b.box(c, [w / 2 - 0.1 - i * 1.2, h + 0.6, -1.92], [0.1, 1.05, 0.1], matte);
  b.box(c, [w / 2 - 1.9, h + 1.08, -1.92], [3.8, 0.09, 0.09], matte);
  b.stamp([1.6, h + 0.11, 1.1], [0, -1.4, 0], 1, () => cowboy(kit, b, { hat: 0, cap: 0x2d2b29, shirt: 0x6b6458, vest: 0, trousers: 0x3a3f4a, bandana: 0xa3302a, gun: false, left: 'hold', right: 'hold', skin: 0x8a6a54 }));
  b.rod(0x9a7c54, [1.2, h + 0.35, 0.95], [1.55, h + 1.5, 1.3], 0.02, matte, 5);
  thing.barrel(b, kit, -w / 2 - 0.5, 0, 1.2);
}
