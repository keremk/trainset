import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Stroller in a long coat', about: 'Out for fresh air and the smell of roasted almonds', color: 0x2f6a72, paints: [{ name: 'Hat', colors: knit(0xf1ece0) }, { name: 'Scarf', color: 0xb3261f }, { name: 'Trousers', color: 0x3a3f4a }] };
export default (kit) => folk(kit, joined(kit, 'Stroller in a long coat'), { walk: true, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.84, 0.05], handR: [-0.3, 0.84, 0.05], hem: 0.5, coat: 0x2f6a72, hat: 0xf1ece0, scarf: 0xb3261f, trousers: 0x3a3f4a, hair: 0x2b2019, longHair: true });
