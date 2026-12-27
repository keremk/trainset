import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Stroller in a fur hat', about: 'Warm ears at twenty below', color: 0x3f6b52, paints: [{ name: 'Hat', color: 0x5a4636 }, { name: 'Scarf', color: 0xe7c35c }, { name: 'Trousers', color: 0x4a3c32 }] };
export default (kit) => folk(kit, joined(kit, 'Stroller in a fur hat'), { walk: true, footL: [0.1, 0, 0.02], footR: [-0.1, 0, 0.02], handL: [0.3, 0.84, 0.05], handR: [-0.3, 0.84, 0.05], hem: 0.62, coat: 0x3f6b52, hatKind: 'fur', hat: 0x5a4636, scarf: 0xe7c35c, trousers: 0x4a3c32, hair: 0x6a4527 });
