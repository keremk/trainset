import { facing, howitzer } from '../shared/trucks.js';
export const info = { kind: 'building', type: 'wagon', name: '105 mm howitzer', about: 'US field gun with four men', color: 0x575b3c };
export default function (kit) { const b = kit.batch('Howitzer'); facing(b, () => howitzer(kit, b)); }
