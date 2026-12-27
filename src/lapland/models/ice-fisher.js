import { folk } from '../shared/folk.js';
import { centered, joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Ice fisher', about: 'Has not said a word since this morning', color: 0x4c5b3a, paints: [{ name: 'Hat', color: 0x5a4636 }, { name: 'Scarf', color: 0xb3261f }, { name: 'Bucket', color: 0x2f5f8a }] };
// He sits in front of the hole in the ice.
export default (kit) => centered(joined(kit, 'Ice fisher', [kit.finish.boards]), (b) => {
  const { satin, matte, boards } = kit.finish;
  b.cyl(0x143642, [0, 0.01, 1.15], 0.32, 0.03, 'y', satin, 16);
  for (let k = 0; k < 9; k++) b.ball(0xf4f7fb, [Math.cos(k * 0.7) * 0.45, 0.03, 1.15 + Math.sin(k * 0.7) * 0.45], [0.16, 0.09, 0.16], matte);
  b.cyl(0x8a5f3f, [0, 0.2, 0], 0.2, 0.4, 'y', boards, 10);
  folk(kit, b, { at: [0, -0.42, 0], coat: 0x4c5b3a, trousers: 0x2b2a2e, hatKind: 'fur', hat: 0x5a4636, scarf: 0xb3261f, hem: 0.7, footL: [0.13, 0.42, 0.62], footR: [-0.13, 0.42, 0.62], handL: [0.1, 1.15, 0.45], handR: [-0.08, 1.12, 0.42] });
  b.rod(0x8a6444, [0, 0.7, 0.4], [0, 1.15, 1.15], 0.014, satin, 5);
  b.rod(0xd8dde0, [0, 1.15, 1.15], [0, 0, 1.15], 0.005, satin, 3);
  b.cyl(0x2f5f8a, [0.62, 0.17, 0.2], 0.17, 0.34, 'y', satin, 12, 0.2);
}, 0.6, 0.15);
