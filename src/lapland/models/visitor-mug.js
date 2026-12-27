import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Visitor with a mug', about: 'Warms both hands on a mug of glögi', color: 0x34506b };
export default function (kit) {
  const b = joined(kit, 'Visitor');
  folk(kit, b, { coat: 0x34506b, trousers: 0x2b2a2e, hat: 0x8f2a24, scarf: 0xd9b45c, mitts: 0x8f2a24, handL: [0.09, 1.24, 0.28], handR: [-0.1, 1.22, 0.28] });
  b.cyl(0xb3231d, [0, 1.29, 0.33], 0.045, 0.11, 'y', kit.finish.enamel, 10);
}
