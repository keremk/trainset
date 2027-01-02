import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.741, 3.324], name: 'US rifleman, kneeling', about: 'Covers the others', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'kneel' }); }
