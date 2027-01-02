import { facing, opel } from '../shared/trucks.js';
export const info = { kind: 'building', footprint: [2.2, 6.53], type: 'wagon', name: 'Opel Blitz truck', about: 'German three-ton truck in camouflage', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Opel'); facing(b, () => opel(kit, b)); }
