import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.901, 1.35], name: 'US squad leader', about: 'Points the way', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'point' }); }
