import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'sport', name: 'Skating couple', about: 'Glide along hand in hand', color: 0xa8332b };
export default function (kit) {
  const b = joined(kit, 'Skating couple');
  folk(kit, b, { at: [0.42, 0, 0], skates: true, lean: 0.16, tilt: 0.05, coat: 0xa8332b, trousers: 0x23252c, boots: 0xf1ece0, hat: 0xf1ece0, scarf: 0xf1ece0, hair: 0x8a5a2c, longHair: true, hem: 0.5, footL: [0.1, 0.04, 0.12], footR: [-0.12, 0.16, -0.34], handR: [-0.42, 0.98, 0.1], handL: [0.6, 1.15, 0.05] });
  folk(kit, b, { at: [-0.42, 0, 0], size: 1.04, skates: true, lean: 0.16, tilt: -0.05, coat: 0x2f4a3a, trousers: 0x2a2c33, boots: 0x24262b, hat: 0x2b2d33, hatKind: 'fur', scarf: 0xb3261f, footL: [0.12, 0.16, -0.34], footR: [-0.1, 0.04, 0.12], handL: [0.4, 0.96, 0.1], handR: [-0.56, 1.1, 0.05] });
}
