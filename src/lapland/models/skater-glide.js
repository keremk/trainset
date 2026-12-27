import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'sport', name: 'Gliding skater', about: 'Leans into a long glide with both arms out', color: 0x7a2f58 };
export default function (kit) {
  folk(kit, joined(kit, 'Skater'), { skates: true, lean: 0.42, tilt: 0.08, coat: 0x7a2f58, trousers: 0x23252c, boots: 0xf1ece0, hat: 0xf1ece0, scarf: 0xe7c35c, mitts: 0xf1ece0, hair: 0x6a4527, longHair: true, hem: 0.66, footL: [0.08, 0.04, 0.05], footR: [-0.14, 0.5, -0.72], handL: [0.72, 1.32, -0.02], handR: [-0.7, 1.4, 0.08] });
}
