import { facing, kubel } from '../shared/trucks.js';
export const info = { kind: 'building', footprint: [1.59, 3.5], type: 'wagon', name: 'Kübelwagen', about: 'German light staff car', color: 0xa28f5e };
export default function (kit) { const b = kit.batch('Kubel'); facing(b, () => kubel(kit, b)); }
