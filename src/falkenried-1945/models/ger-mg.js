import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.755, 4.075], name: 'German machine gunner, lying', about: 'With an MG 42', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'prone', weapon: 'mg' }); }
