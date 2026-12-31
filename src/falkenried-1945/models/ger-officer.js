import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', name: 'German officer', about: 'Gives orders in the market square', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'point', cap: true }); }
