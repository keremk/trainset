import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', footprint: [0.901, 1.35], name: 'German officer', about: 'Gives orders in the market square', color: 0x59614f };
export default function (kit) { still(kit, { side: 'de', pose: 'point', cap: true }); }
