import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'festive', name: 'Elf', about: 'Helper with a pointed hat and a lantern', color: 0x2f6a3f };
export default function (kit) {
  const b = joined(kit, 'Elf');
  folk(kit, b, { size: 0.74, coat: 0x2f6a3f, trousers: 0xb3261f, boots: 0x7a4a2c, hat: 0x2f6a3f, hatKind: 'elf', belt: 0x3a241a, scarf: 0xe7c35c, hair: 0xb4622c, mitts: 0xb3261f, hem: 0.76, handL: [0.42, 1.72, 0.1], handR: [-0.32, 0.92, 0.2] });
  b.cyl(0x24211e, [-0.25, 0.62, 0.17], 0.06, 0.04, 'y', kit.finish.blackIron, 6, 0.02);
  b.cyl(0xffffff, [-0.25, 0.53, 0.17], 0.045, 0.14, 'y', kit.glow(0xffb45e, 3.4, 0.8), 6);
}
