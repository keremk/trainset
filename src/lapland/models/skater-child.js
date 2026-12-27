import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'sport', name: 'Child learning to skate', about: 'Holds on to a penguin on runners', color: 0xe08a2a };
export default function (kit) {
  const b = joined(kit, 'Child on skates'), { satin, enamel, chrome } = kit.finish;
  folk(kit, b, { size: 0.66, skates: true, lean: 0.3, coat: 0xe08a2a, trousers: 0x2f4f7d, boots: 0xf1ece0, hat: 0x2f7a5a, scarf: 0xb3261f, mitts: 0xb3261f, hem: 0.76, footL: [0.16, 0.04, 0.05], footR: [-0.16, 0.04, -0.2], handL: [0.2, 1.06, 0.62], handR: [-0.2, 1.06, 0.62] });
  b.ball(0x22262d, [0, 0.46, 0.62], [0.17, 0.34, 0.15], enamel);
  b.ball(0xf4f1ea, [0, 0.42, 0.69], [0.12, 0.26, 0.11], enamel);
  b.ball(0x22262d, [0, 0.84, 0.62], [0.12, 0.12, 0.12], enamel);
  b.cyl(0xe39a2e, [0, 0.83, 0.76], 0.03, 0.1, 'z', satin, 6, 0.005);
  for (const s of [-1, 1]) { b.stone(0xffffff, [0.05 * s, 0.88, 0.72], [0.02, 0.025, 0.02], satin); b.rod(0x22262d, [0.12 * s, 0.7, 0.6], [0.16 * s, 0.7, 0.44], 0.022, satin, 5); b.box(0xd3d8dc, [0.12 * s, 0.05, 0.62], [0.02, 0.05, 0.5], chrome); b.ball(0xe39a2e, [0.09 * s, 0.11, 0.7], [0.07, 0.04, 0.1], satin); }
}
