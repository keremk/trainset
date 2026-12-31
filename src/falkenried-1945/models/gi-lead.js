import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', name: 'US squad leader', about: 'Points the way', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'point' }); }
