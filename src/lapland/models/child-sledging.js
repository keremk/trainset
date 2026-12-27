import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { sledge } from '../shared/street.js';
export const info = { kind: 'person', type: 'sport', name: 'Child on a sledge', about: 'Both hands up, all the way down', color: 0xd0502c, paints: [{ name: 'Hat', colors: knit(0x2f4f7d) }, { name: 'Scarf', color: 0xf1ece0 }, { name: 'Trousers', color: 0x3a4f86 }] };
export default function (kit) {
  const b = joined(kit, 'Child on a sledge', [kit.finish.boards]);
  sledge(kit, b);
  folk(kit, b, { at: [0, -0.2, -0.1], size: 0.62, hem: 0.72, footL: [0.13, 0.62, 0.62], footR: [-0.13, 0.62, 0.62], handL: [0.4, 1.6, 0.1], handR: [-0.36, 1.5, 0.2], coat: 0xd0502c, trousers: 0x3a4f86, hat: 0x2f4f7d, scarf: 0xf1ece0 });
}
