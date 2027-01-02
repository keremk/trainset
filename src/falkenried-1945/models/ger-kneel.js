import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.741, 3.324], name: 'German rifleman, kneeling', about: 'Behind the rubble', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'kneel' }); }
