import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Child on a walk', about: 'Two steps for every one of the grown-ups', color: 0xd9a13a, paints: [{ name: 'Hat', colors: knit(0x2f5f8a) }, { name: 'Scarf', color: 0xe7c35c }, { name: 'Trousers', color: 0x4a3c32 }] };
export default (kit) => folk(kit, joined(kit, 'Child on a walk'), { walk: true, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.84, 0.05], handR: [-0.3, 0.84, 0.05], size: 0.7, hem: 0.68, coat: 0xd9a13a, hat: 0x2f5f8a, scarf: 0xe7c35c, trousers: 0x4a3c32, hair: 0xb4622c });
