import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Two friends', about: 'Chat over a hot drink', color: 0x2f6a72 };
export default function (kit) {
  const b = joined(kit, 'Friends');
  folk(kit, b, { at: [-0.46, 0, 0], turn: 1.25, size: 0.95, coat: 0x2f6a72, trousers: 0x2b2a2e, hat: 0x24304a, scarf: 0xf1ece0, hair: 0xb4622c, longHair: true, mitts: 0x24304a, hem: 0.48, handL: [0.12, 1.26, 0.3], handR: [-0.36, 1.12, 0.24] });
  folk(kit, b, { at: [0.46, 0, 0], turn: -1.25, coat: 0xe7dcc6, trousers: 0x3a3a44, hat: 0x2f6a3f, scarf: 0x8f2a24, hair: 0x2b2019, skin: 0xd9a27e, mitts: 0x8f2a24, handL: [0.32, 0.88, 0.06], handR: [-0.12, 1.24, 0.3] });
  b.cyl(0xf1ece0, [-0.12, 1.24, -0.02], 0.045, 0.11, 'y', kit.finish.enamel, 10);
  b.cyl(0xb3231d, [0.13, 1.31, 0.0], 0.045, 0.11, 'y', kit.finish.enamel, 10);
}
