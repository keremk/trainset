import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { skis } from '../shared/motion.js';
export const info = { kind: 'person', type: 'sport', name: 'Cross-country skier', about: 'Long strides along the trail round the lake', color: 0x2f6a8a, paints: [{ name: 'Hat', colors: knit(0xf1ece0) }, { name: 'Trousers', color: 0x23252c }, { name: 'Skis', color: 0xd8d2c4 }] };
export default function (kit) {
  const b = joined(kit, 'Cross-country skier');
  folk(kit, b, { lean: 0.4, drop: 0.06, hem: 0.8, coat: 0x2f6a8a, trousers: 0x23252c, hat: 0xf1ece0, scarf: 0xe7c35c, footL: [0.12, 0.05, 0.3], footR: [-0.12, 0.05, -0.3], handL: [0.3, 1.1, -0.35], handR: [-0.3, 1.15, 0.45] });
  skis(kit, b, 0xd8d2c4, [0.3, -0.3], [-0.35, 0.45]);
}
