import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', name: 'US rifleman, standing', about: 'Aims his rifle', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'stand' }); }
