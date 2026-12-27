import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { skis } from '../shared/motion.js';
export const info = { kind: 'person', type: 'sport', name: 'Skier with both poles', about: 'Bends down and pushes with all of the back', color: 0xd0502c, paints: [{ name: 'Hat', colors: knit(0x24304a) }, { name: 'Trousers', color: 0x2b2a2e }, { name: 'Skis', color: 0xd9ad45 }] };
export default function (kit) {
  const b = joined(kit, 'Skier with both poles');
  folk(kit, b, { lean: 0.62, drop: 0.12, hem: 0.8, coat: 0xd0502c, trousers: 0x2b2a2e, hat: 0x24304a, scarf: 0xf1ece0, footL: [0.12, 0.05, 0.04], footR: [-0.12, 0.05, -0.04], handL: [0.3, 1.02, 0.2], handR: [-0.3, 1.02, 0.2] });
  skis(kit, b, 0xd9ad45, [0.04, -0.04], [0.56, 0.56]);
}
