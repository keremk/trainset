import { still } from '../shared/men.js';
export const info = { kind: 'person', type: 'staff', name: 'US bazooka man', about: 'Kneels with a rocket launcher', color: 0x6d6747 };
export default function (kit) { still(kit, { side: 'us', pose: 'kneel', weapon: 'tube' }); }
