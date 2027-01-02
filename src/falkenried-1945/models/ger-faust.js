import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.741, 2.232], name: 'German with Panzerfaust', about: 'Waits for a tank', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'kneel', weapon: 'tube' }); }
