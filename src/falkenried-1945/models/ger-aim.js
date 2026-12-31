import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', name: 'German rifleman, standing', about: 'Aims his rifle', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'stand' }); }
