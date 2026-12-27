import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'sport', name: 'Fast skater', about: 'Pushes off with a long stride', color: 0x2f5f8a };
export default function (kit) {
  folk(kit, joined(kit, 'Skater'), { skates: true, lean: 0.55, drop: 0.08, coat: 0x2f5f8a, trousers: 0x2a2c33, boots: 0x24262b, hat: 0xb3261f, scarf: 0xf1ece0, mitts: 0x24262b, hem: 0.72, footL: [0.1, 0.04, 0.2], footR: [-0.34, 0.12, -0.6], handL: [0.26, 1.05, -0.32], handR: [-0.28, 1.2, 0.42] });
}
