import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Winter stroller', about: 'Walks round the market until the lights go out', color: 0x9c3b2e, paints: [{ name: 'Hat', colors: knit(0xb3261f) }, { name: 'Scarf', color: 0xf1ece0 }, { name: 'Trousers', color: 0x23252c }] };
export default (kit) => folk(kit, joined(kit, 'Winter stroller'), { walk: true, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.84, 0.05], handR: [-0.3, 0.84, 0.05], hem: 0.68, coat: 0x9c3b2e, hat: 0xb3261f, scarf: 0xf1ece0, trousers: 0x23252c, hair: 0x6a4527 });
