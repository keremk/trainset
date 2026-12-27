import { folk } from '../shared/folk.js';
import { present } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'festive', name: 'Elf with presents', about: 'Carries a wobbly stack to the train', color: 0xb3261f };
export default function (kit) {
  const b = joined(kit, 'Elf with presents');
  folk(kit, b, { size: 0.74, lean: -0.1, coat: 0xb3261f, trousers: 0x2f6a3f, boots: 0x7a4a2c, hat: 0xb3261f, hatKind: 'elf', belt: 0x3a241a, scarf: 0xf1ece0, hair: 0x7a4a2c, mitts: 0xf1ece0, hem: 0.76, handL: [0.2, 0.98, 0.36], handR: [-0.2, 0.98, 0.36], footL: [0.11, 0, 0.26], footR: [-0.11, 0.03, -0.24] });
  present(kit, b, [0, 0.68, 0.34], [0.42, 0.26, 0.34], 3, 0.1);
  present(kit, b, [0.02, 0.95, 0.33], [0.33, 0.24, 0.28], 2, -0.2);
  present(kit, b, [-0.02, 1.2, 0.34], [0.22, 0.2, 0.2], 4, 0.4);
}
