import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.772, 3.364], name: 'German rifleman, standing', about: 'Aims his rifle', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'stand' }); }
