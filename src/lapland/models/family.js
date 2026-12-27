import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Family with a sledge', about: 'A parent pulls a child on a wooden sledge', color: 0x3f6b52 };
export default function (kit) {
  const b = joined(kit, 'Family'), { satin, boards } = kit.finish;
  folk(kit, b, { at: [0, 0, 0.75], lean: 0.12, coat: 0x3f6b52, trousers: 0x2b2a2e, hat: 0xd9b45c, scarf: 0x8f2a24, handL: [0.3, 0.86, 0.05], handR: [-0.28, 0.95, -0.24], footL: [0.1, 0, 0.27], footR: [-0.1, 0.03, -0.25] });
  for (const s of [-0.18, 0.18]) { b.rod(0x8a5a34, [s, 0.05, -1.35], [s, 0.05, -0.4], 0.022, satin, 5); b.rod(0x8a5a34, [s, 0.05, -0.4], [s, 0.24, -0.26], 0.022, satin, 5); }
  for (let i = 0; i < 5; i++) b.box(0xb58556, [0, 0.21, -1.3 + i * 0.19], [0.46, 0.03, 0.14], boards);
  for (const z of [-1.2, -0.6]) for (const s of [-0.18, 0.18]) b.rod(0x8a5a34, [s, 0.05, z], [s, 0.2, z], 0.018, satin, 4);
  b.rod(0xd9cba8, [0, 0.2, -0.28], [-0.27, 0.93, 0.5], 0.01, satin, 4);
  folk(kit, b, { at: [0, -0.22, -0.95], size: 0.62, coat: 0xd0502c, trousers: 0x2f4f7d, hat: 0x2f4f7d, scarf: 0xf1ece0, hem: 0.72, footL: [0.13, 0.62, 0.62], footR: [-0.13, 0.62, 0.62], handL: [0.24, 1.0, 0.3], handR: [-0.24, 1.0, 0.3] });
}
