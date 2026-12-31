import { facing, halftrack } from '../shared/trucks.js';
export const info = { kind: 'building', type: 'wagon', name: 'M3 half-track', about: 'US armoured half-track with a squad aboard', color: 0x575b3c };
export default function (kit) { const b = kit.batch('Halftrack'); facing(b, () => halftrack(kit, b)); }
