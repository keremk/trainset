import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Visitor with bags', about: 'Strolls along with presents in paper bags', color: 0x9a3b34 };
export default function (kit) {
  const b = joined(kit, 'Visitor');
  folk(kit, b, { size: 0.96, coat: 0x9a3b34, trousers: 0x3a3a44, hat: 0xece4d2, scarf: 0xece4d2, hair: 0x8a5a2c, longHair: true, hem: 0.44, mitts: 0xece4d2, handL: [0.32, 0.86, 0.1], handR: [-0.32, 0.86, 0.02], footL: [0.1, 0, 0.26], footR: [-0.1, 0.02, -0.24] });
  for (const [x, z, c] of [[0.33, 0.12, 0xb89058], [-0.33, 0.02, 0x2f6a45]]) {
    b.box(c, [x, 0.5, z], [0.12, 0.34, 0.27], kit.finish.satin);
    b.box(0xf1ece0, [x, 0.7, z], [0.09, 0.08, 0.2], kit.finish.matte, [0.1, 0.1, 0.1]);
    b.rod(0x4a3a2c, [x, 0.66, z - 0.08], [x, 0.8, z], 0.008, kit.finish.matte, 3);
    b.rod(0x4a3a2c, [x, 0.66, z + 0.08], [x, 0.8, z], 0.008, kit.finish.matte, 3);
  }
}
