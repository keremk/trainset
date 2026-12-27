import { roof } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { shoji, railing, lattice } from '../shared/temple.js';
export const info = { kind: 'building', type: 'worship', name: 'Golden pavilion', about: 'Three-story garden pavilion in gold leaf with a bronze phoenix', color: 0xc9952e, paints: [{ name: 'Timber', color: 0x4b3323 }, { name: 'Bark roof', color: 0x5f5140 }] };
export default function (kit) {
  const b = kit.batch('Pavilion'), S = skins(kit), gold = 0xc9952e, wood = 0x4b3323, white = 0xece5d4;
  const leaf = kit.material({ roughness: 0.36, metalness: 0.55, dress: { color: 'diffuseColor.rgb *= .86 + .24 * kNoise(floor(kPos.xy * 7. + kPos.zz * 7.)) * kSeen(.1) + .1 * kFbm(kPos.xy);', glow: 'totalEmissiveRadiance += diffuseColor.rgb * kNight * .2;' } });
  kit.wall(b, ink.stone, [0, 0.1, 0], [12.4, 1.2, 10.4], kit.finish.stone);
  b.box(0x7a5f47, [0, 0.82, 0.3], [11.4, 0.12, 9.6], S.planks);
  const level = (y, w, d, h, m, c, bays) => {
    b.box(m === leaf ? gold : white, [0, y + h / 2, 0], [w - 0.2, h, d - 0.2], m === leaf ? leaf : S.clay);
    const post = (x, z) => b.box(c, [x, y + h / 2, z], [0.2, h, 0.2], m);
    for (let i = 0; i <= bays; i++) for (const z of [-1, 1]) post(-w / 2 + (i * w) / bays, (z * d) / 2);
    for (let i = 1; i < 3; i++) for (const x of [-1, 1]) post((x * w) / 2, -d / 2 + (i * d) / 3);
    for (const t of [0.08, h * 0.72, h - 0.08]) b.box(c, [0, y + t, 0], [w + 0.14, 0.15, d + 0.14], m);
  };
  level(0.88, 9, 7.2, 2.9, S.wood, wood, 5);
  for (let i = 0; i < 5; i++) shoji(kit, b, [-3.6 + i * 1.8, 0.98, 3.62], [1.55, 1.9], { frame: 0x33241a, cols: 1 });
  for (const s of [-1, 1]) b.stamp([0, 0, 0], [0, (s * kit.PI) / 2, 0], [1, 1, 1], () => { for (const x of [-2.3, 0, 2.3]) x ? shoji(kit, b, [x, 0.98, 4.52], [1.7, 1.9], { frame: 0x33241a }) : lattice(kit, b, [x, 0.98, 4.52], [1.7, 1.9], { color: wood, step: 0.2 }); });
  railing(kit, b, [[-5.6, 0.88, 5.0], [5.6, 0.88, 5.0]], 0.6, wood, { skin: S.wood, caps: false });
  // First floor balcony in gold
  const y2 = 3.95;
  b.box(gold, [0, y2, 0], [11.2, 0.14, 9.4], leaf); b.box(0x8c6a24, [0, y2 - 0.14, 0], [10.9, 0.14, 9.1], leaf);
  for (let i = 0; i <= 12; i++) for (const z of [-1, 1]) b.rod(gold, [-5 + i * 0.83, y2 - 0.6, z * 3.7], [-5 + i * 0.83, y2 - 0.12, z * 4.5], 0.05, leaf, 4);
  railing(kit, b, [[-5.5, y2, 4.6], [5.5, y2, 4.6], [5.5, y2, -4.6], [-5.5, y2, -4.6], [-5.5, y2, 4.6]], 0.68, gold, { skin: leaf, caps: false });
  level(y2 + 0.06, 9, 7.2, 2.7, leaf, gold, 5);
  for (const z of [0, kit.PI]) b.stamp([0, y2, 0], [0, z, 0], [1, 1, 1], () => { for (let i = 0; i < 5; i++) { const x = -3.6 + i * 1.8; b.box(0x8c6a24, [x, 1.15, 3.6], [1.4, 1.7, 0.04], leaf); for (let k = 0; k < 6; k++) b.box(gold, [x - 0.6 + k * 0.24, 1.15, 3.63], [0.04, 1.7, 0.04], leaf); b.box(gold, [x, 1.15, 3.63], [1.4, 0.06, 0.04], leaf); } });
  b.stamp([0, y2 + 2.8, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 9, d: 7.2, over: 1.9, rise: 4.2, gable: 1, lift: 0.5, rows: false, thick: 0.24, color: 0x5f5140, skin: S.bark, under: gold, rafters: 0.3, ridge: 0.3, ridgeSkin: S.bark }));
  const y3 = y2 + 4.05;
  b.box(gold, [0, y3, 0], [7.4, 0.14, 7.0], leaf);
  railing(kit, b, [[-3.6, y3, 3.4], [3.6, y3, 3.4], [3.6, y3, -3.4], [-3.6, y3, -3.4], [-3.6, y3, 3.4]], 0.62, gold, { skin: leaf, caps: false });
  level(y3 + 0.05, 5.4, 5.2, 2.4, leaf, gold, 3);
  for (let k = 0; k < 4; k++) b.stamp([0, y3, 0], [0, (k * kit.PI) / 2, 0], [1, 1, 1], () => { const z = k % 2 ? 2.7 : 2.6; b.box(0x8c6a24, [0, 1.05, z + 0.01], [1.3, 1.7, 0.04], leaf); for (const s of [-1, 1]) { b.round(0xf3ead6, [s * 1.75, 1.2, z + 0.02], [0.75, 1.2, 0.05], 0.3, S.paper); b.ring(gold, [s * 1.75, 1.5, z + 0.05], 0.36, 0.05, 'z', leaf); for (const m of [-0.2, 0, 0.2]) b.box(gold, [s * 1.75 + m, 1.2, z + 0.05], [0.025, 1.2, 0.02], leaf); } });
  b.stamp([0, y3 + 2.45, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 5.4, d: 5.4, over: 1.6, rise: 2.7, gable: 1, lift: 0.5, rows: false, thick: 0.24, color: 0x5f5140, skin: S.bark, under: gold, rafters: 0.28, ridge: 0.28, ridgeSkin: S.bark }));
  const t = y3 + 5.1;
  b.box(gold, [0, t + 0.1, 0], [0.7, 0.4, 0.7], leaf); b.ball(gold, [0, t + 0.42, 0], [0.26, 0.2, 0.26], leaf);
  for (const s of [-1, 1]) { b.rod(gold, [s * 0.07, t + 0.55, 0], [s * 0.07, t + 0.95, 0], 0.025, leaf, 5); b.box(gold, [s * 0.36, t + 1.32, -0.05], [0.62, 0.05, 0.3], leaf, [0, 0, s * 0.75]); }
  b.ball(gold, [0, t + 1.12, 0], [0.13, 0.2, 0.26], leaf); b.rod(gold, [0, t + 1.2, 0.16], [0, t + 1.62, 0.26], 0.05, leaf, 6); b.ball(gold, [0, t + 1.66, 0.29], [0.07, 0.08, 0.1], leaf);
  for (const k of [-0.12, 0, 0.12]) b.rod(gold, [k, t + 1.1, -0.2], [k * 2.4, t + 1.75, -0.6], 0.035, leaf, 4);
}
