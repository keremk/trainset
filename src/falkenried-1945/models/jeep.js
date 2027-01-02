import { facing, jeep } from '../shared/trucks.js';
export const info = { kind: 'building', footprint: [1.54, 3.68], type: 'wagon', name: 'Jeep', about: 'US quarter-ton car with two men aboard', color: 0x575b3c };
export default function (kit) { const b = kit.batch('Jeep'); facing(b, () => jeep(kit, b)); }
