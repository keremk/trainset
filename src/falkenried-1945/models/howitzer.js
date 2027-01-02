import { facing } from '../shared/trucks.js';
import { howitzer } from '../shared/guns.js';
export const info = { kind: 'building', footprint: [5.305, 8.302], type: 'wagon', name: '105 mm howitzer', about: 'US field gun with four men', color: 0x575b3c };
export default function (kit) { const b = kit.batch('Howitzer'); facing(b, () => howitzer(kit, b)); }
