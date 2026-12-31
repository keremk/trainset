import { facing, pak } from '../shared/trucks.js';
export const info = { kind: 'building', type: 'wagon', name: 'PaK 40 anti-tank gun', about: '75 mm gun with three men', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Pak'); facing(b, () => pak(kit, b)); }
