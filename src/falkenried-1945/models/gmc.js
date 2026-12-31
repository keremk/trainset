import { facing, gmc } from '../shared/trucks.js';
export const info = { kind: 'building', type: 'wagon', name: 'GMC truck', about: 'US six-wheel truck with a canvas top', color: 0x575b3c };
export default function (kit) { const b = kit.batch('GMC'); facing(b, () => gmc(kit, b)); }
