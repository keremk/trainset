import { reindeer } from '../shared/reindeer.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'festive', name: 'Reindeer', about: 'Lapland reindeer with full antlers', color: 0x7a5a42 };
export default (kit) => { reindeer(kit, joined(kit, 'Reindeer'), {}); };
