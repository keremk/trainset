import { folk, knit } from '../shared/folk.js';
import { centered, joined } from '../shared/joined.js';
import { sledge } from '../shared/street.js';
export const info = { kind: 'person', type: 'sport', name: 'Child pulling a sledge', about: 'Once more up the hill', color: 0x2f7a8a, paints: [{ name: 'Hat', colors: knit(0xb3261f) }, { name: 'Scarf', color: 0xf1ece0 }, { name: 'Trousers', color: 0x2f4f7d }] };
// The sledge follows on its line.
export default (kit) => centered(joined(kit, 'Child pulling a sledge', [kit.finish.boards]), (b) => {
  folk(kit, b, { walk: true, size: 0.64, lean: 0.3, hem: 0.72, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.82, 0.08], handR: [-0.24, 0.95, -0.2], coat: 0x2f7a8a, trousers: 0x2f4f7d, hat: 0xb3261f, scarf: 0xf1ece0 });
  b.stamp([0, 0, -1.15], 0, 1, () => {
    sledge(kit, b);
    b.rod(0xd9cba8, [0, 0.24, 0.5], [-0.1, 0.62, 1.05], 0.01, kit.finish.matte, 4);
  });
}, -0.7);
