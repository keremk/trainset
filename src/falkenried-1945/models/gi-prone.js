import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.755, 4.075], name: 'US machine gunner, lying', about: 'Fires from the grass', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'prone', weapon: 'mg' }); }
